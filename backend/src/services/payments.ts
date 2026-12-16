import crypto from 'node:crypto';
import type {
  ApiGatewayProvider,
  GatewayPublicConfig,
  OfferCoupon,
  PaymentEnvironment,
  PaymentStatus,
  ProductItem
} from '../../../shared/types.js';
import { DEFAULT_GATEWAY_CONFIG } from '../../../shared/defaults.js';
import { db, getDoc, listDocs, setDoc, writeAuditLog } from '../db/sqlite.js';
import { decryptSecret, encryptSecret, maskCredential, type EncryptedBlob } from '../security/cryptoVault.js';
import { fulfillOrderDelivery } from './delivery.js';

interface StoredProviderSecret {
  keyId: string; // or Cashfree appId
  keySecret: string;
  webhookSecret: string;
  environment: PaymentEnvironment;
}

export function getGatewayPublicConfig(): GatewayPublicConfig {
  return getDoc<GatewayPublicConfig>('paymentConfig', 'default') || DEFAULT_GATEWAY_CONFIG;
}

function saveProviderSecret(provider: ApiGatewayProvider, secret: StoredProviderSecret): void {
  const blob = encryptSecret(JSON.stringify(secret));
  db.prepare(
    `INSERT INTO payment_secrets (provider, environment, encrypted_json, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(provider) DO UPDATE SET environment = excluded.environment, encrypted_json = excluded.encrypted_json, updated_at = excluded.updated_at`
  ).run(provider, secret.environment, JSON.stringify(blob), new Date().toISOString());
}

export function loadProviderSecret(provider: ApiGatewayProvider): StoredProviderSecret | null {
  const row = db.prepare('SELECT encrypted_json FROM payment_secrets WHERE provider = ?').get(provider) as
    | { encrypted_json: string }
    | undefined;
  if (!row) return null;
  try {
    const blob = JSON.parse(row.encrypted_json) as EncryptedBlob;
    return JSON.parse(decryptSecret(blob)) as StoredProviderSecret;
  } catch {
    return null;
  }
}

export async function verifyProviderCredentials(input: {
  provider: ApiGatewayProvider;
  environment: PaymentEnvironment;
  keyId: string;
  keySecret: string;
  webhookSecret?: string;
}): Promise<{
  verified: boolean;
  status: PaymentStatus;
  message: string;
}> {
  const keyId = input.keyId.trim();
  const keySecret = input.keySecret.trim();

  if (!keyId || !keySecret) {
    return { verified: false, status: 'Invalid Credentials', message: 'Key ID and Secret Key are required.' };
  }

  if (input.provider === 'razorpay') {
    if (input.environment === 'test' && !keyId.startsWith('rzp_test_')) {
      return {
        verified: false,
        status: 'Invalid Credentials',
        message: 'Test mode requires a Razorpay Key ID starting with rzp_test_.'
      };
    }
    if (input.environment === 'live' && !keyId.startsWith('rzp_live_')) {
      return {
        verified: false,
        status: 'Invalid Credentials',
        message: 'Live mode requires a Razorpay Key ID starting with rzp_live_.'
      };
    }

    try {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const resp = await fetch('https://api.razorpay.com/v1/orders?count=1', {
        method: 'GET',
        headers: { Authorization: `Basic ${auth}` },
        signal: AbortSignal.timeout(8000)
      });

      if (resp.status === 200) {
        return {
          verified: true,
          status: input.webhookSecret?.trim() ? 'Verification Successful' : 'Webhook Pending',
          message: input.webhookSecret?.trim()
            ? 'Razorpay credentials verified with Razorpay API.'
            : 'Razorpay API credentials verified. Add Webhook Secret for automatic webhook confirmation.'
        };
      }
      if (resp.status === 401 || resp.status === 403) {
        return {
          verified: false,
          status: 'Invalid Credentials',
          message: 'Razorpay rejected the Key ID / Key Secret (HTTP 401).'
        };
      }
      return {
        verified: false,
        status: 'Configuration Error',
        message: `Razorpay returned unexpected HTTP ${resp.status}.`
      };
    } catch (err) {
      return {
        verified: false,
        status: 'Configuration Error',
        message: `Could not reach Razorpay API to verify credentials: ${err instanceof Error ? err.message : 'Network error'}`
      };
    }
  }

  // Cashfree verification
  const endpoint =
    input.environment === 'live'
      ? 'https://api.cashfree.com/pg/orders/nonexistent_probe_id'
      : 'https://sandbox.cashfree.com/pg/orders/nonexistent_probe_id';

  try {
    const resp = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'x-client-id': keyId,
        'x-client-secret': keySecret,
        'x-api-version': '2023-08-01'
      },
      signal: AbortSignal.timeout(8000)
    });

    // Cashfree returns 401/403 on bad keys; 404 (order not found) or 200 proves authentication succeeded
    if (resp.status === 200 || resp.status === 404) {
      return {
        verified: true,
        status: input.webhookSecret?.trim() ? 'Verification Successful' : 'Webhook Pending',
        message: input.webhookSecret?.trim()
          ? 'Cashfree credentials verified with Cashfree PG API.'
          : 'Cashfree API credentials verified. Configure Webhook Secret for automatic webhook updates.'
      };
    }
    if (resp.status === 401 || resp.status === 403) {
      return {
        verified: false,
        status: 'Invalid Credentials',
        message: 'Cashfree rejected the App ID / Secret Key.'
      };
    }
    return {
      verified: false,
      status: 'Configuration Error',
      message: `Cashfree returned HTTP ${resp.status}.`
    };
  } catch (err) {
    return {
      verified: false,
      status: 'Configuration Error',
      message: `Could not reach Cashfree API: ${err instanceof Error ? err.message : 'Network error'}`
    };
  }
}

export async function saveAndActivateApiGateway(input: {
  provider: ApiGatewayProvider;
  environment: PaymentEnvironment;
  keyId?: string;
  keySecret?: string;
  webhookSecret?: string;
  actorEmail: string;
  ipAddress: string;
}): Promise<{ ok: boolean; status: PaymentStatus; message: string; config: GatewayPublicConfig }> {
  const existingConfig = getGatewayPublicConfig();
  const existingSecret = loadProviderSecret(input.provider);

  const keyId = (input.keyId || existingSecret?.keyId || '').trim();
  const keySecret = (input.keySecret || existingSecret?.keySecret || '').trim();
  const webhookSecret = (input.webhookSecret !== undefined ? input.webhookSecret : existingSecret?.webhookSecret || '').trim();

  const verification = await verifyProviderCredentials({
    provider: input.provider,
    environment: input.environment,
    keyId,
    keySecret,
    webhookSecret
  });

  if (!verification.verified) {
    // Keep previous working configuration intact, only record error status on attempted update if nothing was working
    const nextConfig: GatewayPublicConfig = structuredClone(existingConfig);
    nextConfig.apiGateway[input.provider].lastError = verification.message;
    if (nextConfig.apiGateway[input.provider].status === 'Not Configured') {
      nextConfig.apiGateway[input.provider].status = verification.status;
    }
    setDoc('paymentConfig', 'default', nextConfig);
    writeAuditLog(input.actorEmail, 'payment_verify_failed', input.provider, { status: verification.status }, input.ipAddress);
    return { ok: false, status: verification.status, message: verification.message, config: nextConfig };
  }

  saveProviderSecret(input.provider, {
    keyId,
    keySecret,
    webhookSecret,
    environment: input.environment
  });

  const activeStatus: PaymentStatus = input.environment === 'live' ? 'Live Active' : 'Sandbox Active';
  const nextConfig: GatewayPublicConfig = structuredClone(existingConfig);
  nextConfig.activeMode = 'api';
  nextConfig.redirectGateway.active = false;
  nextConfig.apiGateway.activeProvider = input.provider;
  if (input.provider === 'razorpay') {
    nextConfig.apiGateway.razorpay = {
      enabled: true,
      environment: input.environment,
      keyIdMasked: maskCredential(keyId),
      hasKeySecret: Boolean(keySecret),
      hasWebhookSecret: Boolean(webhookSecret),
      status: activeStatus,
      lastVerifiedAt: new Date().toISOString(),
      lastError: null
    };
  } else {
    nextConfig.apiGateway.cashfree = {
      enabled: true,
      environment: input.environment,
      appIdMasked: maskCredential(keyId),
      hasSecretKey: Boolean(keySecret),
      hasWebhookSecret: Boolean(webhookSecret),
      status: activeStatus,
      lastVerifiedAt: new Date().toISOString(),
      lastError: null
    };
  }

  setDoc('paymentConfig', 'default', nextConfig);
  writeAuditLog(
    input.actorEmail,
    'payment_gateway_activated',
    input.provider,
    { environment: input.environment, status: activeStatus },
    input.ipAddress
  );

  return { ok: true, status: activeStatus, message: `${input.provider} (${input.environment}) verified and activated.`, config: nextConfig };
}

export function validateCouponForProduct(
  couponCode: string | undefined,
  product: ProductItem,
  customerEmail?: string
): { valid: boolean; discountAmount: number; coupon?: OfferCoupon; reason?: string } {
  const code = (couponCode || '').trim().toUpperCase();
  if (!code) return { valid: true, discountAmount: 0 };

  const offers = listDocs<OfferCoupon>('offers');
  const coupon = offers.find((o) => o.code.toUpperCase() === code && o.active);
  if (!coupon) return { valid: false, discountAmount: 0, reason: 'Invalid or inactive coupon code.' };

  if (coupon.expiresOn && new Date(`${coupon.expiresOn}T23:59:59Z`).getTime() < Date.now()) {
    return { valid: false, discountAmount: 0, reason: 'This coupon has expired.' };
  }
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discountAmount: 0, reason: 'Coupon usage limit reached.' };
  }
  if (coupon.productIds.length > 0 && !coupon.productIds.includes(product.id)) {
    return { valid: false, discountAmount: 0, reason: 'Coupon is not valid for this product.' };
  }
  if (product.sellingPrice < coupon.minPurchaseAmount) {
    return {
      valid: false,
      discountAmount: 0,
      reason: `Minimum purchase amount is ${product.currency} ${coupon.minPurchaseAmount}.`
    };
  }
  if (customerEmail && coupon.perCustomerLimit > 0) {
    const usedByCust = (
      db
        .prepare("SELECT COUNT(*) as c FROM orders WHERE LOWER(customer_email) = ? AND coupon_code = ? AND status = 'paid'")
        .get(customerEmail.toLowerCase(), code) as { c: number }
    ).c;
    if (usedByCust >= coupon.perCustomerLimit) {
      return { valid: false, discountAmount: 0, reason: 'Per-customer coupon limit reached.' };
    }
  }

  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = Math.round((product.sellingPrice * coupon.discountValue) / 100);
    if (coupon.maxDiscountAmount > 0) {
      discount = Math.min(discount, coupon.maxDiscountAmount);
    }
  } else if (coupon.discountType === 'fixed') {
    discount = coupon.discountValue;
  }
  discount = Math.max(0, Math.min(discount, Math.max(0, product.sellingPrice - 1)));
  return { valid: true, discountAmount: discount, coupon };
}

export async function createServerOrder(input: {
  productId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  couponCode?: string;
  preferredProvider?: ApiGatewayProvider;
}): Promise<{
  ok: boolean;
  error?: string;
  order?: {
    id: string;
    orderNumber: string;
    amount: number;
    currency: string;
    provider: ApiGatewayProvider;
    environment: PaymentEnvironment;
    gatewayOrderId: string;
    publicKeyId: string;
    paymentSessionId?: string;
  };
}> {
  const product = getDoc<ProductItem>('products', input.productId);
  if (!product || product.status !== 'published') {
    return { ok: false, error: 'Product is not available for purchase.' };
  }

  const couponCheck = validateCouponForProduct(input.couponCode, product, input.customerEmail);
  if (!couponCheck.valid) {
    return { ok: false, error: couponCheck.reason || 'Invalid coupon.' };
  }

  const config = getGatewayPublicConfig();
  if (config.activeMode !== 'api') {
    return { ok: false, error: 'API checkout mode is currently disabled. Use configured redirect checkout.' };
  }

  const provider = input.preferredProvider || config.apiGateway.activeProvider;
  const providerCfg = config.apiGateway[provider];
  const secret = loadProviderSecret(provider);
  if (!providerCfg.enabled || !secret || (providerCfg.status !== 'Sandbox Active' && providerCfg.status !== 'Live Active')) {
    return { ok: false, error: `${provider} is not verified and active.` };
  }

  // Server-side trusted price calculation (NEVER trust client amounts)
  const finalAmount = Math.max(1, product.sellingPrice - couponCheck.discountAmount);
  const orderId = `ord_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const orderNumber = `FK-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  const now = new Date().toISOString();

  let gatewayOrderId = '';
  let paymentSessionId = '';

  if (provider === 'razorpay') {
    const auth = Buffer.from(`${secret.keyId}:${secret.keySecret}`).toString('base64');
    const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        amount: Math.round(finalAmount * 100),
        currency: product.currency,
        receipt: orderNumber,
        notes: { productId: product.id, customerEmail: input.customerEmail }
      }),
      signal: AbortSignal.timeout(10000)
    });
    const rzpJson = (await rzpResp.json()) as { id?: string; error?: { description?: string } };
    if (!rzpResp.ok || !rzpJson.id) {
      return { ok: false, error: rzpJson.error?.description || 'Failed to create Razorpay order.' };
    }
    gatewayOrderId = rzpJson.id;
  } else {
    const base = secret.environment === 'live' ? 'https://api.cashfree.com/pg/orders' : 'https://sandbox.cashfree.com/pg/orders';
    const cfResp = await fetch(base, {
      method: 'POST',
      headers: {
        'x-client-id': secret.keyId,
        'x-client-secret': secret.keySecret,
        'x-api-version': '2023-08-01',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        order_id: orderNumber,
        order_amount: finalAmount,
        order_currency: product.currency,
        customer_details: {
          customer_id: `cust_${crypto.createHash('sha1').update(input.customerEmail).digest('hex').slice(0, 12)}`,
          customer_name: input.customerName,
          customer_email: input.customerEmail,
          customer_phone: input.customerPhone || '9999999999'
        }
      }),
      signal: AbortSignal.timeout(10000)
    });
    const cfJson = (await cfResp.json()) as { cf_order_id?: string; payment_session_id?: string; message?: string };
    if (!cfResp.ok || !cfJson.payment_session_id) {
      return { ok: false, error: cfJson.message || 'Failed to create Cashfree order.' };
    }
    gatewayOrderId = cfJson.cf_order_id || orderNumber;
    paymentSessionId = cfJson.payment_session_id;
  }

  db.prepare(
    `INSERT INTO orders (id, order_number, product_id, product_name, customer_name, customer_email, customer_phone, amount, discount_amount, coupon_code, currency, gateway, gateway_order_id, gateway_payment_id, environment, status, delivery_status, download_token, metadata, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, 'pending', 'pending', '', '{}', ?, ?)`
  ).run(
    orderId,
    orderNumber,
    product.id,
    product.name,
    input.customerName,
    input.customerEmail,
    input.customerPhone || '',
    finalAmount,
    couponCheck.discountAmount,
    couponCheck.coupon?.code || '',
    product.currency,
    provider,
    gatewayOrderId,
    secret.environment,
    now,
    now
  );

  return {
    ok: true,
    order: {
      id: orderId,
      orderNumber,
      amount: finalAmount,
      currency: product.currency,
      provider,
      environment: secret.environment,
      gatewayOrderId,
      publicKeyId: secret.keyId,
      paymentSessionId
    }
  };
}

export async function verifyAndMarkOrderPaid(input: {
  orderId: string;
  provider: ApiGatewayProvider;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  cashfreeOrderId?: string;
}): Promise<{ ok: boolean; error?: string; downloadToken?: string; orderNumber?: string }> {
  const orderRow = db.prepare('SELECT * FROM orders WHERE id = ? OR order_number = ?').get(input.orderId, input.orderId) as
    | {
        id: string;
        order_number: string;
        product_id: string;
        product_name: string;
        customer_name: string;
        customer_email: string;
        amount: number;
        coupon_code: string;
        gateway_order_id: string;
        status: string;
        download_token: string;
      }
    | undefined;

  if (!orderRow) return { ok: false, error: 'Order not found.' };
  if (orderRow.status === 'paid' && orderRow.download_token) {
    return { ok: true, downloadToken: orderRow.download_token, orderNumber: orderRow.order_number };
  }

  const secret = loadProviderSecret(input.provider);
  if (!secret) return { ok: false, error: 'Payment credentials are not configured.' };

  let paymentId = '';
  if (input.provider === 'razorpay') {
    if (!input.razorpayOrderId || !input.razorpayPaymentId || !input.razorpaySignature) {
      return { ok: false, error: 'Missing Razorpay signature parameters.' };
    }
    if (input.razorpayOrderId !== orderRow.gateway_order_id) {
      return { ok: false, error: 'Order ID mismatch.' };
    }
    const expectedSig = crypto
      .createHmac('sha256', secret.keySecret)
      .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
      .digest('hex');
    const a = Buffer.from(expectedSig, 'utf8');
    const b = Buffer.from(input.razorpaySignature, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { ok: false, error: 'Razorpay payment signature verification failed.' };
    }
    paymentId = input.razorpayPaymentId;
  } else {
    const cfOrderId = input.cashfreeOrderId || orderRow.order_number;
    const url =
      secret.environment === 'live'
        ? `https://api.cashfree.com/pg/orders/${encodeURIComponent(cfOrderId)}`
        : `https://sandbox.cashfree.com/pg/orders/${encodeURIComponent(cfOrderId)}`;
    const cfResp = await fetch(url, {
      headers: {
        'x-client-id': secret.keyId,
        'x-client-secret': secret.keySecret,
        'x-api-version': '2023-08-01'
      },
      signal: AbortSignal.timeout(8000)
    });
    const cfData = (await cfResp.json()) as { order_status?: string; cf_order_id?: string };
    if (!cfResp.ok || cfData.order_status !== 'PAID') {
      return { ok: false, error: `Cashfree order status is ${cfData.order_status || 'UNPAID'}, not PAID.` };
    }
    paymentId = cfData.cf_order_id || cfOrderId;
  }

  const delivery = await fulfillOrderDelivery(orderRow.id, paymentId);
  if (orderRow.coupon_code) {
    const offers = listDocs<OfferCoupon>('offers');
    const matched = offers.find((o) => o.code.toUpperCase() === orderRow.coupon_code.toUpperCase());
    if (matched) {
      matched.usedCount += 1;
      setDoc('offers', matched.id, matched);
    }
  }

  return { ok: true, downloadToken: delivery.token, orderNumber: orderRow.order_number };
}

export function verifyRazorpayWebhookSignature(rawBody: Buffer, signatureHeader: string, webhookSecret: string): boolean {
  if (!signatureHeader || !webhookSecret) return false;
  const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signatureHeader, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyCashfreeWebhookSignature(
  rawBody: Buffer,
  timestampHeader: string,
  signatureHeader: string,
  secretKey: string
): boolean {
  if (!timestampHeader || !signatureHeader || !secretKey) return false;
  const payload = `${timestampHeader}${rawBody.toString('utf8')}`;
  const expected = crypto.createHmac('sha256', secretKey).update(payload).digest('base64');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signatureHeader, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
