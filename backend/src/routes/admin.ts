import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import type {
  ButtonConfig,
  OfferCoupon,
  ProductItem,
  ReviewItem,
  SalesPopupConfig
} from '../../../shared/types.js';
import { BACKUPS_DIR, PRIVATE_PRODUCTS_DIR, PUBLIC_MEDIA_DIR } from '../config.js';
import { db, deleteDoc, getDoc, listDocs, setDoc, writeAuditLog } from '../db/sqlite.js';
import { getSecurityPolicy, requireAuth, requireOwner, requirePermission, type AuthedRequest } from '../security/auth.js';
import { sanitizeFilename, validateHttpUrl } from '../security/sanitize.js';
import {
  getDashboardAnalytics,
  type ChartGranularity,
  type DashboardRange
} from '../services/analytics.js';
import { fulfillOrderDelivery, sendDeliveryEmail } from '../services/delivery.js';
import { runWebsiteHealthScan } from '../services/healthMonitor.js';
import { getGatewayPublicConfig } from '../services/payments.js';

export const adminRouter = Router();
adminRouter.use(requireAuth);

const mediaUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }
});

// 01. Dashboard & Analytics
adminRouter.get('/dashboard', (req, res) => {
  const range = (req.query.range as DashboardRange) || '7d';
  const startDate = typeof req.query.startDate === 'string' ? req.query.startDate : undefined;
  const endDate = typeof req.query.endDate === 'string' ? req.query.endDate : undefined;
  const granularity = (req.query.granularity as ChartGranularity) || 'auto';
  const analytics = getDashboardAnalytics(range, { startDate, endDate, granularity });
  const settings = getDoc<Record<string, any>>('websiteSettings', 'general') || {};
  const themeLiveMode = settings.themeLiveMode === 'multiple' ? 'multiple' : 'single';
  const themes = [...listDocs<Record<string, any>>('themes')].sort((a, b) => {
    if (Boolean(a.active) !== Boolean(b.active)) return a.active ? -1 : 1;
    if (themeLiveMode === 'multiple' && Boolean(a.liveEnabled) !== Boolean(b.liveEnabled)) {
      return a.liveEnabled ? -1 : 1;
    }
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return 0;
  });
  const buttons = listDocs<ButtonConfig>('buttons');
  const paymentConfig = getGatewayPublicConfig();
  const notifications = db
    .prepare('SELECT id, actor_email, action, resource, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 8')
    .all();

  res.json({
    ...analytics,
    themes,
    themeLiveMode,
    primaryBuyButton: buttons.find((b) => b.id === 'btn-hero-buy') || buttons[0] || null,
    paymentConfig,
    notifications
  });
});

// 02. Website Builder (Drafts, Publish, Versions, Pages)
adminRouter.get('/builder', requirePermission('builder'), (req, res) => {
  const pageSlug = String(req.query.page || 'home');
  const draft = getDoc<Record<string, unknown>>('websiteDrafts', pageSlug) || getDoc<Record<string, unknown>>('websiteDrafts', 'home');
  const published = getDoc<Record<string, unknown>>('websitePublished', pageSlug);
  const versions = listDocs<Record<string, unknown>>('websiteVersions').filter((v) => v.pageSlug === pageSlug);
  const allDrafts = listDocs<Record<string, unknown>>('websiteDrafts');
  res.json({ draft, published, versions, landingPages: allDrafts });
});

adminRouter.put('/builder/draft', requirePermission('builder'), (req: AuthedRequest, res) => {
  const pageSlug = String(req.body?.pageSlug || 'home');
  const draft = {
    pageSlug,
    title: req.body?.title || `Landing Page (${pageSlug})`,
    themeId: req.body?.themeId || 'creator-academy',
    sections: req.body?.sections || [],
    globalDesign: req.body?.globalDesign || {},
    updatedAt: new Date().toISOString()
  };
  setDoc('websiteDrafts', pageSlug, draft);
  writeAuditLog(req.admin!.email, 'builder_draft_saved', 'websiteDrafts', { pageSlug }, req.ip || '');
  res.json({ ok: true, draft });
});

adminRouter.post('/builder/publish', requirePermission('builder'), (req: AuthedRequest, res) => {
  const pageSlug = String(req.body?.pageSlug || 'home');
  const draft = req.body?.sections
    ? {
        pageSlug,
        title: req.body?.title || `Landing Page (${pageSlug})`,
        themeId: req.body?.themeId || 'creator-academy',
        sections: req.body.sections,
        globalDesign: req.body?.globalDesign || {},
        updatedAt: new Date().toISOString()
      }
    : getDoc<Record<string, unknown>>('websiteDrafts', pageSlug);

  if (!draft) {
    res.status(404).json({ error: 'Draft not found to publish.' });
    return;
  }

  setDoc('websiteDrafts', pageSlug, draft);
  const published = { ...draft, publishedAt: new Date().toISOString() };
  setDoc('websitePublished', pageSlug, published);

  const verId = `ver_${pageSlug}_${Date.now()}`;
  setDoc('websiteVersions', verId, {
    id: verId,
    pageSlug,
    snapshot: published,
    createdAt: new Date().toISOString(),
    createdBy: req.admin!.email
  });

  writeAuditLog(req.admin!.email, 'website_published', 'websitePublished', { pageSlug, verId }, req.ip || '');
  res.json({ ok: true, published, versionId: verId });
});

adminRouter.post('/builder/duplicate-page', requirePermission('builder'), (req: AuthedRequest, res) => {
  const sourceSlug = String(req.body?.sourceSlug || 'home');
  const newSlug = String(req.body?.newSlug || `landing-${Date.now().toString(36)}`)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-');
  const source = getDoc<Record<string, unknown>>('websiteDrafts', sourceSlug);
  if (!source) {
    res.status(404).json({ error: 'Source landing page not found.' });
    return;
  }
  const copy: Record<string, unknown> = {
    ...structuredClone(source),
    pageSlug: newSlug,
    title: req.body?.title || `${source.title} Copy`,
    updatedAt: new Date().toISOString()
  };
  setDoc('websiteDrafts', newSlug, copy);
  setDoc('pages', `page-${newSlug}`, {
    id: `page-${newSlug}`,
    slug: newSlug,
    title: copy.title,
    type: 'landing',
    status: 'draft',
    themeId: (copy.themeId as string) || 'creator-academy',
    seoTitle: copy.title,
    metaDescription: ''
  });
  res.json({ ok: true, draft: copy });
});

adminRouter.post('/builder/restore-version/:verId', requirePermission('builder'), (req: AuthedRequest, res) => {
  const verId = String(req.params.verId);
  const version = getDoc<{ pageSlug: string; snapshot: Record<string, unknown> }>('websiteVersions', verId);
  if (!version) {
    res.status(404).json({ error: 'Version not found.' });
    return;
  }
  setDoc('websiteDrafts', version.pageSlug, { ...version.snapshot, updatedAt: new Date().toISOString() });
  writeAuditLog(req.admin!.email, 'builder_version_restored', 'websiteVersions', { verId: req.params.verId }, req.ip || '');
  res.json({ ok: true, draft: version.snapshot });
});

// 04. Products CRUD
adminRouter.get('/products', requirePermission('products'), (_req, res) => {
  res.json({ products: listDocs<ProductItem>('products') });
});

adminRouter.post('/products', requirePermission('products'), (req: AuthedRequest, res) => {
  const body = req.body as Partial<ProductItem>;
  const id = body.id || `prod_${Date.now().toString(36)}`;
  const now = new Date().toISOString();
  const slug = (body.slug || body.name || id)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const product: ProductItem = {
    id,
    name: body.name || 'Untitled Product',
    slug,
    sku: body.sku || `FK-${Date.now().toString().slice(-5)}`,
    category: body.category || 'Digital Products',
    subcategory: body.subcategory || 'General',
    type: body.type || 'ebook',
    shortDescription: body.shortDescription || '',
    fullDescription: body.fullDescription || '',
    thumbnailUrl: body.thumbnailUrl || '',
    gallery: body.gallery || [],
    demoVideoUrl: body.demoVideoUrl || '',
    originalPrice: Number(body.originalPrice || 999),
    sellingPrice: Number(body.sellingPrice || 99),
    currency: body.currency || 'INR',
    status: body.status || 'published',
    featured: Boolean(body.featured),
    themeId: body.themeId || 'creator-academy',
    landingPageSlug: body.landingPageSlug || 'home',
    paymentModeOverride: body.paymentModeOverride || 'inherit',
    paymentUrl: body.paymentUrl || '',
    deliveryMethod: body.deliveryMethod || 'protected_file',
    deliveryFileId: body.deliveryFileId || '',
    deliveryFileName: body.deliveryFileName || 'YouTube-Creator-Mastery-Bundle.pdf',
    googleDriveFileId: body.googleDriveFileId || '',
    downloadLimit: Number(body.downloadLimit || 5),
    downloadExpiryHours: Number(body.downloadExpiryHours || 168),
    bonuses: body.bonuses || [],
    relatedProductIds: body.relatedProductIds || [],
    variants: body.variants || [],
    inventory: body.inventory,
    seoTitle: body.seoTitle || body.name || '',
    metaDescription: body.metaDescription || body.shortDescription || '',
    createdAt: body.createdAt || now,
    updatedAt: now
  };
  setDoc('products', id, product);
  writeAuditLog(req.admin!.email, 'product_saved', 'products', { id, name: product.name }, req.ip || '');
  res.json({ ok: true, product });
});

adminRouter.delete('/products/:id', requirePermission('products'), (req: AuthedRequest, res) => {
  const prodId = String(req.params.id);
  deleteDoc('products', prodId);
  writeAuditLog(req.admin!.email, 'product_deleted', 'products', { id: prodId }, req.ip || '');
  res.json({ ok: true });
});

// 05. Universal Button Manager + Global Apply
adminRouter.get('/buttons', requirePermission('buttons'), (_req, res) => {
  res.json({ buttons: listDocs<ButtonConfig>('buttons') });
});

adminRouter.post('/buttons', requirePermission('buttons'), (req: AuthedRequest, res) => {
  const body = req.body as Partial<ButtonConfig>;
  const id = body.id || `btn_${Date.now().toString(36)}`;
  let normalizedUrl = body.redirectUrl || '';
  if (body.redirectUrl) {
    const check = validateHttpUrl(body.redirectUrl);
    if (!check.valid) {
      res.status(400).json({ error: check.error });
      return;
    }
    normalizedUrl = check.normalized;
  }
  const existing = getDoc<ButtonConfig>('buttons', id);
  const saved: ButtonConfig = {
    id,
    name: body.name || existing?.name || 'Custom CTA Button',
    role: body.role || existing?.role || 'purchase_cta',
    text: body.text || existing?.text || 'Buy Now – ₹99',
    productId: body.productId || existing?.productId || 'prod-youtube-mastery',
    pageSlug: body.pageSlug || existing?.pageSlug || 'home',
    action: body.action || existing?.action || 'redirect',
    redirectUrl: body.redirectUrl !== undefined ? normalizedUrl : existing?.redirectUrl || '',
    displayedPrice: body.displayedPrice || existing?.displayedPrice || '₹99',
    backgroundColor: body.backgroundColor || existing?.backgroundColor || '#22C55E',
    textColor: body.textColor || existing?.textColor || '#FFFFFF',
    fontFamily: body.fontFamily || existing?.fontFamily || 'Inter',
    fontSize: body.fontSize || existing?.fontSize || '16px',
    fontWeight: body.fontWeight || existing?.fontWeight || '700',
    borderRadius: body.borderRadius || existing?.borderRadius || '10px',
    icon: body.icon || existing?.icon || 'ShoppingBag',
    animation: body.animation || existing?.animation || 'none',
    position: body.position || existing?.position || 'custom',
    sticky: Boolean(body.sticky ?? existing?.sticky),
    mobileVisible: Boolean(body.mobileVisible ?? existing?.mobileVisible ?? true),
    desktopVisible: Boolean(body.desktopVisible ?? existing?.desktopVisible ?? true),
    openInNewTab: Boolean(body.openInNewTab ?? existing?.openInNewTab ?? true),
    enabled: Boolean(body.enabled ?? existing?.enabled ?? true),
    overrideGlobal: Boolean(body.overrideGlobal ?? existing?.overrideGlobal),
    clicks: existing?.clicks || 0,
    scheduledAt: body.scheduledAt !== undefined ? body.scheduledAt : existing?.scheduledAt || '',
    expiresAt: body.expiresAt !== undefined ? body.expiresAt : existing?.expiresAt || '',
    updatedAt: new Date().toISOString()
  };
  setDoc('buttons', id, saved);
  writeAuditLog(req.admin!.email, 'button_saved', 'buttons', { id }, req.ip || '');
  res.json({ ok: true, button: saved });
});

adminRouter.post('/buttons/global-apply', requirePermission('buttons'), (req: AuthedRequest, res) => {
  const {
    text,
    redirectUrl,
    backgroundColor,
    openInNewTab,
    applyToAll,
    scope = 'all',
    targetProductId,
    selectedButtonIds,
    scheduledAt,
    clearUrl = false,
    confirmPriceMismatch = false
  } = req.body || {};

  let normalizedGlobalUrl = '';
  if (redirectUrl && !clearUrl) {
    const check = validateHttpUrl(String(redirectUrl));
    if (!check.valid) {
      res.status(400).json({ error: check.error });
      return;
    }
    normalizedGlobalUrl = check.normalized;
  }

  const buttons = listDocs<ButtonConfig>('buttons');
  const hasSelection = Array.isArray(selectedButtonIds) && selectedButtonIds.length > 0;
  const selectedSet = new Set<string>(hasSelection ? selectedButtonIds.map(String) : []);

  const purchaseButtons = buttons.filter((b) =>
    hasSelection ? selectedSet.has(b.id) : b.role === 'purchase_cta' && !b.overrideGlobal
  );
  const distinctProducts = new Set(purchaseButtons.map((b) => b.productId));

  // Warn if a global external URL would send multiple differently priced products to the same fixed-amount checkout link
  if (!clearUrl && (applyToAll || hasSelection) && scope === 'all' && distinctProducts.size > 1 && !confirmPriceMismatch) {
    const products = listDocs<ProductItem>('products').filter((p) => distinctProducts.has(p.id));
    const distinctPrices = new Set(products.map((p) => p.sellingPrice));
    if (distinctPrices.size > 1) {
      res.status(409).json({
        requiresConfirmation: true,
        warning:
          'Multiple products with different prices share purchase buttons. Applying one global fixed payment URL could send customers to the wrong checkout amount.',
        affectedCount: purchaseButtons.length
      });
      return;
    }
  }

  let updatedCount = 0;
  const nowIso = new Date().toISOString();
  for (const btn of buttons) {
    const matchesScope = hasSelection
      ? selectedSet.has(btn.id)
      : btn.role === 'purchase_cta' &&
        !btn.overrideGlobal &&
        (applyToAll || scope === 'all' || (scope === 'product' && btn.productId === targetProductId) || btn.id === 'btn-hero-buy');

    if (matchesScope) {
      if (text) btn.text = String(text);
      if (clearUrl) {
        btn.redirectUrl = '';
      } else if (normalizedGlobalUrl) {
        btn.redirectUrl = normalizedGlobalUrl;
      }
      if (backgroundColor) btn.backgroundColor = String(backgroundColor);
      if (typeof openInNewTab === 'boolean') btn.openInNewTab = openInNewTab;
      if (scheduledAt !== undefined) btn.scheduledAt = String(scheduledAt || '');
      btn.updatedAt = nowIso;
      setDoc('buttons', btn.id, btn);
      updatedCount += 1;
    }
  }

  // Also sync redirectGateway metadata when applyToAll is true
  if (!hasSelection && !clearUrl) {
    const gw = getGatewayPublicConfig();
    if (text) gw.redirectGateway.buttonText = String(text);
    if (normalizedGlobalUrl) gw.redirectGateway.redirectUrl = normalizedGlobalUrl;
    if (typeof openInNewTab === 'boolean') gw.redirectGateway.openInNewTab = openInNewTab;
    gw.redirectGateway.applyToAllBuyButtons = Boolean(applyToAll);
    setDoc('paymentConfig', 'default', gw);
  }

  writeAuditLog(req.admin!.email, 'global_buttons_updated', 'buttons', { updatedCount, hasSelection, clearUrl }, req.ip || '');
  res.json({ ok: true, updatedCount, buttons: listDocs<ButtonConfig>('buttons') });
});

adminRouter.delete('/buttons/:id', requirePermission('buttons'), (req, res) => {
  deleteDoc('buttons', String(req.params.id));
  res.json({ ok: true });
});

// 07. Delivery Manager
adminRouter.get('/delivery', requirePermission('delivery'), (_req, res) => {
  const permissions = db
    .prepare(
      `SELECT dp.*, o.customer_name, o.product_name, o.order_number,
              (SELECT MAX(dl.downloaded_at) FROM download_logs dl WHERE dl.token = dp.token) as last_downloaded_at,
              (SELECT dl.user_agent FROM download_logs dl WHERE dl.token = dp.token ORDER BY dl.downloaded_at DESC LIMIT 1) as last_user_agent,
              (SELECT dl.ip_address FROM download_logs dl WHERE dl.token = dp.token ORDER BY dl.downloaded_at DESC LIMIT 1) as last_ip
       FROM download_permissions dp
       LEFT JOIN orders o ON o.id = dp.order_id
       ORDER BY COALESCE(last_downloaded_at, dp.created_at) DESC
       LIMIT 150`
    )
    .all();

  const logs = db
    .prepare(
      `SELECT dl.*, o.customer_name, o.customer_email, o.product_name, o.order_number,
              dp.delivery_method, dp.file_path, dp.downloads_used, dp.download_limit, dp.revoked
       FROM download_logs dl
       LEFT JOIN orders o ON o.id = dl.order_id
       LEFT JOIN download_permissions dp ON dp.token = dl.token
       ORDER BY dl.downloaded_at DESC
       LIMIT 150`
    )
    .all();

  const outbox = db.prepare('SELECT id, to_email, subject, status, error, created_at FROM email_outbox ORDER BY created_at DESC LIMIT 50').all();
  const privateFiles = fs.existsSync(PRIVATE_PRODUCTS_DIR) ? fs.readdirSync(PRIVATE_PRODUCTS_DIR) : [];
  res.json({ permissions, logs, downloadTracker: permissions, outbox, privateFiles });
});

adminRouter.post('/delivery/:token/revoke', requirePermission('delivery'), (req: AuthedRequest, res) => {
  const dlToken = String(req.params.token);
  db.prepare('UPDATE download_permissions SET revoked = 1 WHERE token = ?').run(dlToken);
  db.prepare("UPDATE orders SET delivery_status = 'revoked', updated_at = ? WHERE download_token = ?").run(
    new Date().toISOString(),
    dlToken
  );
  writeAuditLog(req.admin!.email, 'delivery_revoked', 'download_permissions', { token: dlToken }, req.ip || '');
  res.json({ ok: true });
});

adminRouter.post('/delivery/:orderId/resend', requirePermission('delivery'), async (req: AuthedRequest, res) => {
  const orderId = String(req.params.orderId);
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as
    | {
        id: string;
        order_number: string;
        product_name: string;
        customer_name: string;
        customer_email: string;
        download_token: string;
        status: string;
      }
    | undefined;
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (order.status !== 'paid') {
    res.status(400).json({ error: 'Cannot deliver unpaid order.' });
    return;
  }

  let token = order.download_token;
  if (!token) {
    const fulfilled = await fulfillOrderDelivery(order.id, 'manual_resend');
    token = fulfilled.token;
  } else {
    await sendDeliveryEmail({
      toEmail: order.customer_email,
      customerName: order.customer_name,
      productName: order.product_name,
      orderNumber: order.order_number,
      downloadUrl: `${req.protocol}://${req.get('host')}/download/${token}`
    });
  }
  writeAuditLog(req.admin!.email, 'delivery_resent', 'orders', { orderId: order.id }, req.ip || '');
  res.json({ ok: true, token });
});

// 08. Orders Manager
adminRouter.get('/orders', requirePermission('orders'), (_req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 250').all();
  res.json({ orders });
});

adminRouter.post('/orders/:id/status', requirePermission('orders'), (req: AuthedRequest, res) => {
  const orderId = String(req.params.id);
  const status = String(req.body?.status || '');
  const allowed = new Set(['paid', 'pending', 'failed', 'cancelled', 'refunded']);
  if (!allowed.has(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }
  db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(status, new Date().toISOString(), orderId);
  if (status === 'refunded') {
    db.prepare('UPDATE download_permissions SET revoked = 1 WHERE order_id = ?').run(orderId);
    db.prepare("UPDATE orders SET delivery_status = 'revoked' WHERE id = ?").run(orderId);
  }
  writeAuditLog(req.admin!.email, 'order_status_updated', 'orders', { id: orderId, status }, req.ip || '');
  res.json({ ok: true });
});

// 09. Customers Manager
adminRouter.get('/customers', requirePermission('customers'), (_req, res) => {
  res.json({ customers: listDocs('customers') });
});

adminRouter.post('/customers', requirePermission('customers'), (req: AuthedRequest, res) => {
  const body = req.body || {};
  const id = body.id || `cust_${Date.now().toString(36)}`;
  const customer = {
    id,
    name: String(body.name || 'Customer'),
    email: String(body.email || ''),
    phone: String(body.phone || ''),
    avatarUrl: String(body.avatarUrl || ''),
    ordersCount: Number(body.ordersCount || 0),
    totalSpend: Number(body.totalSpend || 0),
    city: String(body.city || 'India')
  };
  setDoc('customers', id, customer);
  writeAuditLog(req.admin!.email, 'customer_saved', 'customers', { id }, req.ip || '');
  res.json({ ok: true, customer });
});

adminRouter.delete('/customers/:id', requirePermission('customers'), (req, res) => {
  deleteDoc('customers', req.params.id);
  res.json({ ok: true });
});

// 10. Reviews Manager (Genuine + Demo Review Mode)
adminRouter.get('/reviews', requirePermission('reviews'), (_req, res) => {
  res.json({ reviews: listDocs<ReviewItem>('reviews') });
});

adminRouter.post('/reviews', requirePermission('reviews'), (req: AuthedRequest, res) => {
  const body = req.body as Partial<ReviewItem>;
  const id = body.id || `rev_${Date.now().toString(36)}`;
  const state = (body.state || '').trim();
  const baseLoc = (body.location || '').trim();
  const location = baseLoc && state && !baseLoc.includes(state) ? `${baseLoc}, ${state}` : baseLoc || state || 'India';

  const review: ReviewItem = {
    id,
    productId: body.productId || 'prod-youtube-mastery',
    customerName: body.customerName || 'Customer',
    avatarUrl: body.avatarUrl || '',
    location,
    state,
    rating: Math.max(1, Math.min(5, Number(body.rating || 5))),
    comment: body.comment || '',
    date: body.date || new Date().toISOString().slice(0, 10),
    status: body.status || 'published',
    isDemo: Boolean(body.isDemo),
    // Verified Purchase requires genuine DB order unless explicitly non-demo verified; Demo reviews can never be marked verifiedPurchase
    verifiedPurchase: body.isDemo ? false : Boolean(body.verifiedPurchase),
    featured: Boolean(body.featured)
  };
  setDoc('reviews', id, review);
  res.json({ ok: true, review });
});

adminRouter.post('/reviews/generate-demo', requirePermission('reviews'), (_req, res) => {
  const samples = [
    { name: 'Rahul Verma (Demo)', loc: 'Lucknow, Uttar Pradesh', state: 'Uttar Pradesh', rating: 5, comment: 'Demo sample review for theme preview testing.' },
    { name: 'Sneha Kulkarni (Demo)', loc: 'Pune, Maharashtra', state: 'Maharashtra', rating: 5, comment: 'Sample testimonial showing layout responsiveness.' },
    { name: 'Amit Patel (Demo)', loc: 'Ahmedabad, Gujarat', state: 'Gujarat', rating: 4, comment: 'Demo review card with rating & badge.' }
  ];
  const created: ReviewItem[] = [];
  for (const s of samples) {
    const id = `rev_demo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const item: ReviewItem = {
      id,
      productId: 'prod-youtube-mastery',
      customerName: s.name,
      avatarUrl: '',
      location: s.loc,
      state: s.state,
      rating: s.rating,
      comment: s.comment,
      date: new Date().toISOString().slice(0, 10),
      status: 'published',
      isDemo: true,
      verifiedPurchase: false,
      featured: false
    };
    setDoc('reviews', id, item);
    created.push(item);
  }
  res.json({ ok: true, created });
});

adminRouter.delete('/reviews/:id', requirePermission('reviews'), (req, res) => {
  deleteDoc('reviews', req.params.id);
  res.json({ ok: true });
});

// 11. Sales Popups
adminRouter.get('/popups', requirePermission('popups'), (_req, res) => {
  res.json({ popups: listDocs<SalesPopupConfig>('salesPopups') });
});

adminRouter.post('/popups', requirePermission('popups'), (req, res) => {
  const body = req.body as Partial<SalesPopupConfig>;
  const id = body.id || `popup_${Date.now().toString(36)}`;
  const saved: SalesPopupConfig = {
    id,
    name: body.name || 'Sales Popup Campaign',
    mode: body.mode || 'verified_orders',
    enabled: Boolean(body.enabled ?? true),
    style: body.style || 'Modern',
    position: body.position || 'bottom-left',
    animation: body.animation || 'slide',
    productId: body.productId || 'prod-youtube-mastery',
    customProductName: body.customProductName || '',
    customMessage: body.customMessage || 'just purchased for',
    sampleCustomerName: body.sampleCustomerName || 'Aarav Mehta',
    sampleLocation: body.sampleLocation || 'Mumbai',
    sampleAmount: Number(body.sampleAmount || 1299),
    backgroundColor: body.backgroundColor || '#FFFFFF',
    textColor: body.textColor || '#0F1028',
    displayDurationSec: Number(body.displayDurationSec || 5),
    intervalSec: Number(body.intervalSec || 12),
    firstDelaySec: Number(body.firstDelaySec || 3),
    maxPerSession: Number(body.maxPerSession || 4),
    mobileDisplay: Boolean(body.mobileDisplay ?? true),
    desktopDisplay: Boolean(body.desktopDisplay ?? true),
    showCloseButton: Boolean(body.showCloseButton ?? true)
  };
  setDoc('salesPopups', id, saved);
  res.json({ ok: true, popup: saved });
});

adminRouter.delete('/popups/:id', requirePermission('popups'), (req, res) => {
  deleteDoc('salesPopups', req.params.id);
  res.json({ ok: true });
});

// 12. Offers & Coupons
adminRouter.get('/offers', requirePermission('offers'), (_req, res) => {
  res.json({ offers: listDocs<OfferCoupon>('offers') });
});

adminRouter.post('/offers', requirePermission('offers'), (req, res) => {
  const body = req.body as Partial<OfferCoupon>;
  const id = body.id || `offer_${Date.now().toString(36)}`;
  const saved: OfferCoupon = {
    id,
    code: String(body.code || 'SAVE20').toUpperCase().trim(),
    discountType: body.discountType || 'percentage',
    discountValue: Number(body.discountValue || 20),
    minPurchaseAmount: Number(body.minPurchaseAmount || 0),
    maxDiscountAmount: Number(body.maxDiscountAmount || 0),
    expiresOn: body.expiresOn || '2027-01-31',
    usageLimit: Number(body.usageLimit || 500),
    perCustomerLimit: Number(body.perCustomerLimit || 1),
    usedCount: Number(body.usedCount || 0),
    productIds: body.productIds || [],
    active: Boolean(body.active ?? true),
    bannerText: body.bannerText || '',
    countdownEnabled: Boolean(body.countdownEnabled),
    countdownTitle: body.countdownTitle || 'Offer Ends In'
  };
  setDoc('offers', id, saved);
  res.json({ ok: true, offer: saved });
});

adminRouter.delete('/offers/:id', requirePermission('offers'), (req, res) => {
  deleteDoc('offers', req.params.id);
  res.json({ ok: true });
});

// 13. Marketing & Analytics
adminRouter.get('/marketing', requirePermission('marketing'), (_req, res) => {
  const marketing = getDoc('marketingSettings', 'default');
  const analytics = getDashboardAnalytics('30d');
  res.json({ marketing, analytics });
});

adminRouter.put('/marketing', requirePermission('marketing'), (req, res) => {
  setDoc('marketingSettings', 'default', req.body);
  res.json({ ok: true, marketing: req.body });
});

// 14. Media Library (Public Storefront Assets vs Private Paid Product Files)
adminRouter.get('/media', requirePermission('media'), (_req, res) => {
  res.json({ media: listDocs('media') });
});

adminRouter.post('/media/upload', requirePermission('media'), mediaUpload.single('file'), (req: AuthedRequest, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }
  const secPolicy = getSecurityPolicy();
  const extCheck = path.extname(req.file.originalname || '').toLowerCase();
  const blockedExts = ['.php', '.exe', '.bat', '.sh', '.vbs', '.ps1', '.cmd', '.msi'];
  if (secPolicy.strictUploadProtection && blockedExts.includes(extCheck)) {
    writeAuditLog(req.admin!.email, 'upload_blocked_security', 'media', { ext: extCheck, name: req.file.originalname }, req.ip || '');
    res.status(400).json({ error: `Blocked dangerous file type (${extCheck}) by File Upload Protection.` });
    return;
  }
  const maxBytes = Math.max(1, Number(secPolicy.maxUploadSizeMb || 50)) * 1024 * 1024;
  if (req.file.size > maxBytes) {
    res.status(400).json({ error: `File exceeds configured max upload limit (${secPolicy.maxUploadSizeMb} MB).` });
    return;
  }
  const visibility = req.body?.visibility === 'private' ? 'private' : 'public';
  const folder = String(req.body?.folder || (visibility === 'private' ? 'Paid Products' : 'General'));
  const safeName = `${Date.now()}_${sanitizeFilename(req.file.originalname)}`;

  if (visibility === 'private') {
    fs.writeFileSync(path.join(PRIVATE_PRODUCTS_DIR, safeName), req.file.buffer);
  } else {
    fs.writeFileSync(path.join(PUBLIC_MEDIA_DIR, safeName), req.file.buffer);
  }

  const ext = path.extname(safeName).toLowerCase();
  const type = ['.jpg', '.jpeg', '.png', '.webp', '.svg'].includes(ext)
    ? 'image'
    : ext === '.mp4'
      ? 'video'
      : ext === '.pdf'
        ? 'pdf'
        : 'archive';

  const mediaItem = {
    id: `med_${Date.now().toString(36)}`,
    name: safeName,
    url: visibility === 'private' ? `private://${safeName}` : `/media/${safeName}`,
    type,
    mimeType: req.file.mimetype,
    sizeBytes: req.file.size,
    folder,
    visibility,
    createdAt: new Date().toISOString()
  };
  setDoc('media', mediaItem.id, mediaItem);
  writeAuditLog(req.admin!.email, 'media_uploaded', 'media', { name: safeName, visibility }, req.ip || '');
  res.json({ ok: true, item: mediaItem });
});

adminRouter.put('/media/:id', requirePermission('media'), (req, res) => {
  const item = getDoc<Record<string, unknown>>('media', req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Media item not found' });
    return;
  }
  item.name = req.body?.name || item.name;
  item.folder = req.body?.folder || item.folder;
  setDoc('media', req.params.id, item);
  res.json({ ok: true, item });
});

adminRouter.delete('/media/:id', requirePermission('media'), (req, res) => {
  const item = getDoc<{ name: string; visibility: string }>('media', req.params.id);
  if (item) {
    const dir = item.visibility === 'private' ? PRIVATE_PRODUCTS_DIR : PUBLIC_MEDIA_DIR;
    const fp = path.join(dir, path.basename(item.name));
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
    deleteDoc('media', req.params.id);
  }
  res.json({ ok: true });
});

// 15. Pages & SEO
adminRouter.get('/pages', requirePermission('pages'), (_req, res) => {
  res.json({ pages: listDocs('pages') });
});

adminRouter.post('/pages', requirePermission('pages'), (req, res) => {
  const body = req.body || {};
  const id = body.id || `page_${Date.now().toString(36)}`;
  const slug = String(body.slug || body.title || id)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-');
  const page = {
    id,
    slug,
    title: String(body.title || 'New Page'),
    type: body.type || 'custom',
    status: body.status || 'published',
    themeId: body.themeId || 'creator-academy',
    content: body.content || '',
    seoTitle: body.seoTitle || body.title || '',
    metaDescription: body.metaDescription || '',
    ogImage: body.ogImage || '',
    canonicalUrl: body.canonicalUrl || '',
    noIndex: Boolean(body.noIndex),
    updatedAt: new Date().toISOString()
  };
  setDoc('pages', id, page);
  res.json({ ok: true, page });
});

adminRouter.delete('/pages/:id', requirePermission('pages'), (req, res) => {
  deleteDoc('pages', req.params.id);
  res.json({ ok: true });
});

// 16. Settings, Backups & System Status
adminRouter.get('/settings', (_req, res) => {
  const general = getDoc('websiteSettings', 'general');
  const auditLogs = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 40').all();
  res.json({ settings: general, auditLogs });
});

adminRouter.put('/settings', requireOwner, (req: AuthedRequest, res) => {
  setDoc('websiteSettings', 'general', req.body);
  writeAuditLog(req.admin!.email, 'settings_updated', 'websiteSettings', {}, req.ip || '');
  res.json({ ok: true, settings: req.body });
});

adminRouter.post('/domain/verify', requireOwner, async (req: AuthedRequest, res) => {
  const rawDomain = String(req.body?.primaryDomain || '').trim().replace(/^https?:\/\//i, '').split('/')[0];
  const websiteUrlCheck = validateHttpUrl(String(req.body?.websiteUrl || (rawDomain ? `https://${rawDomain}` : '')));
  const apiUrlCheck = validateHttpUrl(String(req.body?.apiUrl || (rawDomain ? `https://${rawDomain}/api` : '')));

  let dnsVerified = false;
  let ips: string[] = [];
  if (rawDomain && /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(rawDomain)) {
    try {
      const records = await dns.lookup(rawDomain, { all: true });
      if (records.length > 0) {
        dnsVerified = true;
        ips = records.map((r) => r.address);
      }
    } catch {
      dnsVerified = false;
    }
  }

  let sslVerified = false;
  let hostingVerified = false;
  let httpStatus = 0;

  if (websiteUrlCheck.valid && dnsVerified) {
    try {
      const resp = await fetch(websiteUrlCheck.normalized, {
        method: 'HEAD',
        signal: AbortSignal.timeout(3500)
      });
      httpStatus = resp.status;
      hostingVerified = resp.status >= 200 && resp.status < 500;
      sslVerified = websiteUrlCheck.normalized.startsWith('https://') && hostingVerified;
    } catch {
      hostingVerified = false;
      sslVerified = false;
    }
  }

  const connectionStatus = {
    domain: rawDomain && dnsVerified ? 'Verified' : 'Not verified',
    dnsRecords: dnsVerified ? `Verified (${ips[0] || 'Resolved'})` : 'Not verified',
    sslCertificate: sslVerified ? 'Verified (HTTPS Valid)' : 'Not verified',
    hosting: hostingVerified ? `Verified (HTTP ${httpStatus})` : 'Not verified',
    checkedAt: new Date().toISOString()
  };

  const settings = (getDoc<Record<string, any>>('websiteSettings', 'general') || {}) as Record<string, any>;
  const nextSettings = {
    ...settings,
    domain: rawDomain || settings.domain,
    domainSettings: {
      ...(settings.domainSettings || {}),
      primaryDomain: rawDomain,
      websiteUrl: websiteUrlCheck.valid ? websiteUrlCheck.normalized.replace(/\/+$/, '') : req.body?.websiteUrl || '',
      appUrl: websiteUrlCheck.valid ? websiteUrlCheck.normalized.replace(/\/+$/, '') : req.body?.websiteUrl || '',
      frontendUrl: websiteUrlCheck.valid ? websiteUrlCheck.normalized.replace(/\/+$/, '') : req.body?.websiteUrl || '',
      adminPanelUrl: String(req.body?.adminPanelUrl || ''),
      apiUrl: apiUrlCheck.valid ? apiUrlCheck.normalized.replace(/\/+$/, '') : req.body?.apiUrl || '',
      corsOrigin: String(req.body?.corsOrigin || ''),
      connectionStatus
    }
  };
  setDoc('websiteSettings', 'general', nextSettings);
  writeAuditLog(req.admin!.email, 'domain_verified', 'websiteSettings', { primaryDomain: rawDomain, dnsVerified, sslVerified }, req.ip || '');

  res.json({ ok: true, connectionStatus, settings: nextSettings });
});

adminRouter.post('/seo/broken-links-scan', requirePermission('pages'), async (_req, res) => {
  const buttons = listDocs<ButtonConfig>('buttons');
  const pages = listDocs<{ id: string; slug: string; title: string; status: string }>('pages');
  const products = listDocs<ProductItem>('products');
  const settings = (getDoc<Record<string, any>>('websiteSettings', 'general') || {}) as Record<string, any>;

  const urlsToCheck: Array<{ source: string; url: string }> = [];
  for (const b of buttons) {
    if (b.redirectUrl) urlsToCheck.push({ source: `Button: ${b.name}`, url: b.redirectUrl });
  }
  for (const p of products) {
    if (p.thumbnailUrl && p.thumbnailUrl.startsWith('http')) {
      urlsToCheck.push({ source: `Product Thumbnail: ${p.name}`, url: p.thumbnailUrl });
    }
  }
  const socialLinks: Array<{ platform: string; url: string }> = settings.customSocialLinks || [];
  for (const s of socialLinks) {
    if (s.url) urlsToCheck.push({ source: `Social: ${s.platform}`, url: s.url });
  }

  const report: Array<{ source: string; url: string; status: string; ok: boolean }> = [];
  for (const item of urlsToCheck.slice(0, 20)) {
    const validSyntax = validateHttpUrl(item.url);
    if (!validSyntax.valid) {
      report.push({ source: item.source, url: item.url, status: 'Invalid URL', ok: false });
      continue;
    }
    try {
      const resp = await fetch(item.url, { method: 'HEAD', signal: AbortSignal.timeout(3500) });
      report.push({
        source: item.source,
        url: item.url,
        status: resp.ok || resp.status === 405 || resp.status === 403 ? `Reachable (${resp.status})` : `Broken (${resp.status})`,
        ok: resp.ok || resp.status === 405 || resp.status === 403
      });
    } catch {
      report.push({ source: item.source, url: item.url, status: 'Unreachable / Timeout', ok: false });
    }
  }

  // Also check internal page slugs referenced by redirects
  const redirects: Array<{ from: string; to: string }> = settings.seo?.redirects || [];
  const validSlugs = new Set(pages.map((pg) => `/${pg.slug}`));
  for (const r of redirects) {
    if (r.to.startsWith('/') && r.to !== '/' && !validSlugs.has(r.to) && !r.to.startsWith('/page/')) {
      report.push({ source: `Redirect ${r.from}`, url: r.to, status: 'Target slug not found in Pages', ok: false });
    }
  }

  res.json({ scannedAt: new Date().toISOString(), totalChecked: report.length, brokenCount: report.filter((r) => !r.ok).length, report });
});

// 18. Website Health Check Monitor (30 Components + Troubleshooting + History)
adminRouter.get('/health/status', async (req: AuthedRequest, res, next) => {
  try {
    const result = await runWebsiteHealthScan({
      probeExternal: false,
      actorEmail: req.admin?.email,
      protocol: req.protocol
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/health/scan', async (req: AuthedRequest, res, next) => {
  try {
    const probeExternal = Boolean(req.body?.probeExternal);
    const result = await runWebsiteHealthScan({
      probeExternal,
      actorEmail: req.admin?.email,
      protocol: req.protocol
    });
    writeAuditLog(req.admin!.email, 'website_health_scan', 'healthMonitor', {
      working: result.summary.workingCount,
      checks: result.summary.checkCount,
      errors: result.summary.errorCount
    }, req.ip || '');
    res.json(result);
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/backups', requireOwner, (_req, res) => {
  res.json({ backups: listDocs('backups') });
});

// Create backup (EXCLUDES raw payment secrets!)
adminRouter.post('/backups/create', requireOwner, (req: AuthedRequest, res) => {
  const id = `bak_${Date.now()}`;
  const collections = [
    'websiteSettings',
    'websiteDrafts',
    'websitePublished',
    'themes',
    'pages',
    'products',
    'buttons',
    'customers',
    'reviews',
    'salesPopups',
    'offers',
    'marketingSettings',
    'media'
  ];
  const snapshot: Record<string, unknown> = {};
  for (const col of collections) {
    snapshot[col] = listDocs(col);
  }
  const gw = getGatewayPublicConfig();
  snapshot.paymentPublicConfig = gw; // Only non-secret public metadata, NEVER raw secrets

  const filePath = path.join(BACKUPS_DIR, `${id}.json`);
  const jsonStr = JSON.stringify({ id, createdAt: new Date().toISOString(), excluded: ['paymentSecrets'], snapshot }, null, 2);
  fs.writeFileSync(filePath, jsonStr, 'utf8');

  const meta = {
    id,
    name: req.body?.name || `Manual Backup ${new Date().toLocaleDateString('en-IN')}`,
    sizeBytes: Buffer.byteLength(jsonStr, 'utf8'),
    createdBy: req.admin!.email,
    createdAt: new Date().toISOString()
  };
  setDoc('backups', id, meta);
  writeAuditLog(req.admin!.email, 'backup_created', 'backups', { id }, req.ip || '');
  res.json({ ok: true, backup: meta });
});

adminRouter.get('/backups/:id/download', requireOwner, (req, res) => {
  const fp = path.join(BACKUPS_DIR, `${path.basename(String(req.params.id))}.json`);
  if (!fs.existsSync(fp)) {
    res.status(404).json({ error: 'Backup file not found.' });
    return;
  }
  res.download(fp, `framekit-backup-${req.params.id}.json`);
});

adminRouter.post('/backups/:id/restore', requireOwner, (req: AuthedRequest, res) => {
  const backupId = String(req.params.id);
  const fp = path.join(BACKUPS_DIR, `${path.basename(backupId)}.json`);
  if (!fs.existsSync(fp)) {
    res.status(404).json({ error: 'Backup file not found.' });
    return;
  }
  const parsed = JSON.parse(fs.readFileSync(fp, 'utf8')) as {
    snapshot: Record<string, Array<Record<string, unknown>>>;
  };
  for (const [col, docs] of Object.entries(parsed.snapshot || {})) {
    if (!Array.isArray(docs) || col === 'paymentSecrets') continue;
    for (const d of docs) {
      const docId = String(d.id || d.pageSlug || 'general');
      setDoc(col, docId, d);
    }
  }
  writeAuditLog(req.admin!.email, 'backup_restored', 'backups', { id: req.params.id }, req.ip || '');
  res.json({ ok: true });
});

adminRouter.get('/system/status', (_req, res) => {
  const gw = getGatewayPublicConfig();
  res.json({
    database: 'Connected (SQLite WAL)',
    storage: 'Connected (Local Public/Private Isolation)',
    paymentMode: gw.activeMode,
    razorpayStatus: gw.apiGateway.razorpay.status,
    cashfreeStatus: gw.apiGateway.cashfree.status,
    uptimeSec: Math.round(process.uptime()),
    nodeVersion: process.version,
    timestamp: new Date().toISOString()
  });
});
