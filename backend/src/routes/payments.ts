import express, { Router } from 'express';
import { z } from 'zod';
import type { ButtonConfig } from '../../../shared/types.js';
import { db, listDocs, setDoc, writeAuditLog } from '../db/sqlite.js';
import { rateLimit, requireAuth, requireOwner, requireRecentAuth, type AuthedRequest } from '../security/auth.js';
import { validateHttpUrl } from '../security/sanitize.js';
import { fulfillOrderDelivery } from '../services/delivery.js';
import {
  createServerOrder,
  getGatewayPublicConfig,
  loadProviderSecret,
  saveAndActivateApiGateway,
  verifyAndMarkOrderPaid,
  verifyCashfreeWebhookSignature,
  verifyProviderCredentials,
  verifyRazorpayWebhookSignature
} from '../services/payments.js';

export const paymentsRouter = Router();

// Admin: Get sanitized Gateway config (NEVER returns secrets)
paymentsRouter.get('/admin/config', requireAuth, (_req, res) => {
  res.json({ config: getGatewayPublicConfig() });
});

// Admin: Verify API credentials live with Razorpay / Cashfree
paymentsRouter.post('/admin/verify', requireAuth, requireOwner, async (req: AuthedRequest, res) => {
  const schema = z.object({
    provider: z.enum(['razorpay', 'cashfree']),
    environment: z.enum(['test', 'live']),
    keyId: z.string().min(1),
    keySecret: z.string().min(1),
    webhookSecret: z.string().optional()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ verified: false, status: 'Invalid Credentials', message: 'Provide both Key ID / App ID and Secret Key.' });
    return;
  }
  const result = await verifyProviderCredentials(parsed.data);
  writeAuditLog(req.admin!.email, 'payment_credentials_verified', parsed.data.provider, {
    verified: result.verified,
    status: result.status,
    environment: parsed.data.environment
  });
  res.json(result);
});

// Admin: Verify + Encrypt + Save & Activate API Gateway (requires recent authentication)
paymentsRouter.post(
  '/admin/activate-api',
  requireAuth,
  requireOwner,
  requireRecentAuth(60),
  async (req: AuthedRequest, res) => {
    const schema = z.object({
      provider: z.enum(['razorpay', 'cashfree']),
      environment: z.enum(['test', 'live']),
      keyId: z.string().optional(),
      keySecret: z.string().optional(),
      webhookSecret: z.string().optional()
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: 'Invalid request payload.' });
      return;
    }

    const result = await saveAndActivateApiGateway({
      ...parsed.data,
      actorEmail: req.admin!.email,
      ipAddress: req.ip || ''
    });

    if (!result.ok) {
      res.status(400).json(result);
      return;
    }

    // Connect purchase buttons to checkout action when API mode becomes active
    const buttons = listDocs<ButtonConfig>('buttons');
    for (const btn of buttons) {
      if (btn.role === 'purchase_cta' && !btn.overrideGlobal) {
        btn.action = 'checkout';
        setDoc('buttons', btn.id, btn);
      }
    }

    res.json(result);
  }
);

paymentsRouter.post('/admin/disable-api', requireAuth, requireOwner, (req: AuthedRequest, res) => {
  const provider = req.body?.provider as 'razorpay' | 'cashfree';
  if (provider !== 'razorpay' && provider !== 'cashfree') {
    res.status(400).json({ error: 'Invalid provider.' });
    return;
  }
  const config = getGatewayPublicConfig();
  config.apiGateway[provider].enabled = false;
  config.apiGateway[provider].status = 'Disabled';
  if (config.activeMode === 'api' && config.apiGateway.activeProvider === provider) {
    config.activeMode = 'redirect';
    config.redirectGateway.active = true;
  }
  setDoc('paymentConfig', 'default', config);
  writeAuditLog(req.admin!.email, 'payment_gateway_disabled', provider, {}, req.ip || '');
  res.json({ ok: true, config });
});

paymentsRouter.post('/admin/remove-credentials', requireAuth, requireOwner, requireRecentAuth(60), (req: AuthedRequest, res) => {
  const provider = req.body?.provider as 'razorpay' | 'cashfree';
  if (provider !== 'razorpay' && provider !== 'cashfree') {
    res.status(400).json({ error: 'Invalid provider.' });
    return;
  }
  db.prepare('DELETE FROM payment_secrets WHERE provider = ?').run(provider);
  const config = getGatewayPublicConfig();
  if (provider === 'razorpay') {
    config.apiGateway.razorpay = {
      enabled: false,
      environment: 'test',
      keyIdMasked: '',
      hasKeySecret: false,
      hasWebhookSecret: false,
      status: 'Not Configured',
      lastVerifiedAt: null,
      lastError: null
    };
  } else {
    config.apiGateway.cashfree = {
      enabled: false,
      environment: 'test',
      appIdMasked: '',
      hasSecretKey: false,
      hasWebhookSecret: false,
      status: 'Not Configured',
      lastVerifiedAt: null,
      lastError: null
    };
  }
  if (config.activeMode === 'api' && config.apiGateway.activeProvider === provider) {
    config.activeMode = 'redirect';
    config.redirectGateway.active = true;
  }
  setDoc('paymentConfig', 'default', config);
  writeAuditLog(req.admin!.email, 'payment_credentials_removed', provider, {}, req.ip || '');
  res.json({ ok: true, config });
});

// Admin: Div 02 — Save & Apply Buy Now Redirect URL
paymentsRouter.post('/admin/save-redirect', requireAuth, requireOwner, (req: AuthedRequest, res) => {
  const schema = z.object({
    destinationType: z.enum(['razorpay_link', 'cashfree_form', 'superprofile', 'google_form', 'custom_url']).default('razorpay_link'),
    buttonText: z.string().min(1).max(60),
    redirectUrl: z.string().min(1),
    applyToAllBuyButtons: z.boolean().default(true),
    openInNewTab: z.boolean().default(true),
    embedGoogleForm: z.boolean().default(false),
    googleFormPaymentNote: z.string().max(400).optional(),
    activateMode: z.boolean().default(true)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Button text and valid redirect URL are required.' });
    return;
  }

  const urlCheck = validateHttpUrl(parsed.data.redirectUrl);
  if (!urlCheck.valid) {
    res.status(400).json({ error: urlCheck.error || 'Invalid Redirect URL.' });
    return;
  }

  const config = getGatewayPublicConfig();
  config.redirectGateway = {
    active: parsed.data.activateMode,
    destinationType: parsed.data.destinationType,
    buttonText: parsed.data.buttonText,
    redirectUrl: urlCheck.normalized,
    applyToAllBuyButtons: parsed.data.applyToAllBuyButtons,
    openInNewTab: parsed.data.openInNewTab,
    embedGoogleForm: parsed.data.embedGoogleForm,
    googleFormPaymentNote: parsed.data.googleFormPaymentNote || config.redirectGateway.googleFormPaymentNote,
    lastUpdatedAt: new Date().toISOString()
  };

  if (parsed.data.activateMode) {
    config.activeMode = 'redirect';
  }
  setDoc('paymentConfig', 'default', config);

  let updatedButtonsCount = 0;
  if (parsed.data.applyToAllBuyButtons) {
    const buttons = listDocs<ButtonConfig>('buttons');
    for (const btn of buttons) {
      if (btn.role === 'purchase_cta' && !btn.overrideGlobal) {
        btn.text = parsed.data.buttonText;
        btn.redirectUrl = urlCheck.normalized;
        btn.openInNewTab = parsed.data.openInNewTab;
        btn.action =
          parsed.data.destinationType === 'google_form'
            ? 'google_form'
            : parsed.data.destinationType === 'superprofile'
              ? 'superprofile'
              : 'redirect';
        setDoc('buttons', btn.id, btn);
        updatedButtonsCount += 1;
      }
    }
  }

  writeAuditLog(req.admin!.email, 'payment_redirect_saved', 'paymentConfig', {
    destinationType: parsed.data.destinationType,
    updatedButtonsCount
  });

  res.json({ ok: true, config, updatedButtonsCount });
});

paymentsRouter.post('/admin/switch-mode', requireAuth, requireOwner, (req: AuthedRequest, res) => {
  const mode = req.body?.mode as 'api' | 'redirect';
  const allowMethodChooserModal = Boolean(req.body?.allowMethodChooserModal);
  const config = getGatewayPublicConfig();

  if (mode === 'api') {
    const provider = (req.body?.provider as 'razorpay' | 'cashfree') || config.apiGateway.activeProvider;
    const providerCfg = config.apiGateway[provider];
    if (!providerCfg.enabled || (providerCfg.status !== 'Sandbox Active' && providerCfg.status !== 'Live Active')) {
      res.status(400).json({ error: `${provider} API credentials must be verified and activated before switching to API Mode.` });
      return;
    }
    config.activeMode = 'api';
    config.apiGateway.activeProvider = provider;
    config.redirectGateway.active = false;
  } else {
    config.activeMode = 'redirect';
    config.redirectGateway.active = true;
  }

  config.allowMethodChooserModal = allowMethodChooserModal;
  setDoc('paymentConfig', 'default', config);
  writeAuditLog(req.admin!.email, 'payment_mode_switched', 'paymentConfig', { mode }, req.ip || '');
  res.json({ ok: true, config });
});

// Public guest checkout endpoints
paymentsRouter.post('/create-order', rateLimit('checkout_create', 25, 10 * 60 * 1000), async (req, res) => {
  const schema = z.object({
    productId: z.string().min(1),
    customerName: z.string().min(2).max(100),
    customerEmail: z.string().email(),
    customerPhone: z.string().max(20).optional(),
    couponCode: z.string().max(40).optional(),
    preferredProvider: z.enum(['razorpay', 'cashfree']).optional()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Customer name and valid email are required.' });
    return;
  }

  const result = await createServerOrder(parsed.data);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json(result);
});

paymentsRouter.post('/verify-payment', rateLimit('checkout_verify', 30, 10 * 60 * 1000), async (req, res) => {
  const schema = z.object({
    orderId: z.string().min(1),
    provider: z.enum(['razorpay', 'cashfree']),
    razorpayOrderId: z.string().optional(),
    razorpayPaymentId: z.string().optional(),
    razorpaySignature: z.string().optional(),
    cashfreeOrderId: z.string().optional()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment verification payload.' });
    return;
  }
  const result = await verifyAndMarkOrderPaid(parsed.data);
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

// Idempotent verified webhooks
paymentsRouter.post('/webhooks/razorpay', express.raw({ type: 'application/json' }), async (req, res) => {
  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
  const signature = String(req.headers['x-razorpay-signature'] || '');
  const secret = loadProviderSecret('razorpay');
  if (!secret?.webhookSecret || !verifyRazorpayWebhookSignature(rawBody, signature, secret.webhookSecret)) {
    res.status(401).json({ error: 'Invalid Razorpay webhook signature' });
    return;
  }

  const payload = JSON.parse(rawBody.toString('utf8')) as {
    event?: string;
    payload?: { payment?: { entity?: { id?: string; order_id?: string } } };
  };
  const eventId = String(req.headers['x-razorpay-event-id'] || payload.payload?.payment?.entity?.id || Date.now());
  try {
    db.prepare(
      'INSERT INTO webhook_events (id, provider, event_id, event_type, verified, payload, processed_at) VALUES (?, ?, ?, ?, 1, ?, ?)'
    ).run(`wh_${Date.now()}`, 'razorpay', eventId, payload.event || 'unknown', rawBody.toString('utf8'), new Date().toISOString());
  } catch {
    res.json({ ok: true, duplicate: true });
    return;
  }

  if (payload.event === 'payment.captured' || payload.event === 'order.paid') {
    const gwOrderId = payload.payload?.payment?.entity?.order_id;
    const paymentId = payload.payload?.payment?.entity?.id || '';
    if (gwOrderId) {
      const order = db.prepare('SELECT id, status FROM orders WHERE gateway_order_id = ?').get(gwOrderId) as
        | { id: string; status: string }
        | undefined;
      if (order && order.status !== 'paid') {
        await fulfillOrderDelivery(order.id, paymentId);
      }
    }
  }
  res.json({ ok: true });
});

paymentsRouter.post('/webhooks/cashfree', express.raw({ type: 'application/json' }), async (req, res) => {
  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
  const signature = String(req.headers['x-webhook-signature'] || '');
  const timestamp = String(req.headers['x-webhook-timestamp'] || '');
  const secret = loadProviderSecret('cashfree');
  const verifyKey = secret?.webhookSecret || secret?.keySecret || '';
  if (!verifyKey || !verifyCashfreeWebhookSignature(rawBody, timestamp, signature, verifyKey)) {
    res.status(401).json({ error: 'Invalid Cashfree webhook signature' });
    return;
  }

  const payload = JSON.parse(rawBody.toString('utf8')) as {
    type?: string;
    data?: { order?: { order_id?: string }; payment?: { cf_payment_id?: string } };
  };
  const orderNumber = payload.data?.order?.order_id || '';
  const eventId = `${orderNumber}_${payload.type || 'ev'}`;
  try {
    db.prepare(
      'INSERT INTO webhook_events (id, provider, event_id, event_type, verified, payload, processed_at) VALUES (?, ?, ?, ?, 1, ?, ?)'
    ).run(`wh_${Date.now()}`, 'cashfree', eventId, payload.type || 'unknown', rawBody.toString('utf8'), new Date().toISOString());
  } catch {
    res.json({ ok: true, duplicate: true });
    return;
  }

  if (payload.type === 'PAYMENT_SUCCESS_WEBHOOK' && orderNumber) {
    const order = db.prepare('SELECT id, status FROM orders WHERE order_number = ?').get(orderNumber) as
      | { id: string; status: string }
      | undefined;
    if (order && order.status !== 'paid') {
      await fulfillOrderDelivery(order.id, String(payload.data?.payment?.cf_payment_id || orderNumber));
    }
  }
  res.json({ ok: true });
});
