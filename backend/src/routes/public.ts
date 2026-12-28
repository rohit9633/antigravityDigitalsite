import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { rateLimit } from '../security/auth.js';
import type {
  ButtonConfig,
  OfferCoupon,
  ProductItem,
  ReviewItem,
  SalesPopupConfig,
  ThemeDefinition
} from '../../../shared/types.js';
import { PRIVATE_PRODUCTS_DIR } from '../config.js';
import { db, getDoc, listDocs, setDoc } from '../db/sqlite.js';
import { getGatewayPublicConfig, validateCouponForProduct } from '../services/payments.js';

export const publicRouter = Router();

// Full published storefront payload (never includes secrets!)
publicRouter.get('/store', (req, res) => {
  const pageSlug = String(req.query.page || 'home');
  const previewDraft = req.query.preview === '1';

  const published = previewDraft
    ? getDoc<Record<string, unknown>>('websiteDrafts', pageSlug) || getDoc<Record<string, unknown>>('websitePublished', pageSlug)
    : getDoc<Record<string, unknown>>('websitePublished', pageSlug) || getDoc<Record<string, unknown>>('websitePublished', 'home');

  const settings = getDoc<Record<string, unknown>>('websiteSettings', 'general');
  const themeLiveMode = (settings as Record<string, any>)?.themeLiveMode === 'multiple' ? 'multiple' : 'single';
  const requestedTheme = typeof req.query.theme === 'string' ? req.query.theme.trim() : '';
  const themes = listDocs<ThemeDefinition>('themes');

  const requestedMatch = requestedTheme
    ? themes.find((t) => t.id === requestedTheme || (t.customSlug && t.customSlug === requestedTheme))
    : undefined;
  const requestedAllowed =
    requestedMatch &&
    (previewDraft || requestedMatch.active || (themeLiveMode === 'multiple' && Boolean(requestedMatch.liveEnabled)));

  const activeTheme =
    (requestedAllowed ? requestedMatch : undefined) ||
    themes.find((t) => t.id === published?.themeId) ||
    themes.find((t) => t.active) ||
    themes[0];
  const customHtml = activeTheme?.isCustom ? getDoc<{ html: string; css: string; mappings: Record<string, string> }>('themeHtml', activeTheme.id) : null;

  const liveThemes = themes
    .filter((t) => t.active || (themeLiveMode === 'multiple' && Boolean(t.liveEnabled)))
    .map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.customSlug || t.id,
      url: t.active ? '/' : `/t/${t.customSlug || t.id}`,
      active: t.active,
      isCustom: t.isCustom
    }));

  const products = listDocs<ProductItem>('products').filter((p) => p.status === 'published');
  const buttons = listDocs<ButtonConfig>('buttons').filter((b) => b.enabled);
  const reviews = listDocs<ReviewItem>('reviews').filter((r) => r.status === 'published');
  const popups = listDocs<SalesPopupConfig>('salesPopups').filter((p) => p.enabled);
  const offers = listDocs<OfferCoupon>('offers').filter((o) => o.active);
  const marketing = getDoc<Record<string, unknown>>('marketingSettings', 'default');
  const pages = listDocs<{ slug: string; title: string; status: string; type: string; content?: string; seoTitle?: string; metaDescription?: string }>('pages').filter(
    (p) => p.status === 'published'
  );

  // Public-safe payment mode summary (NO secrets)
  const gw = getGatewayPublicConfig();
  const publicPayment = {
    activeMode: gw.activeMode,
    allowMethodChooserModal: gw.allowMethodChooserModal,
    activeApiProvider: gw.apiGateway.activeProvider,
    razorpayEnabled: gw.apiGateway.razorpay.enabled && (gw.apiGateway.razorpay.status === 'Sandbox Active' || gw.apiGateway.razorpay.status === 'Live Active'),
    cashfreeEnabled: gw.apiGateway.cashfree.enabled && (gw.apiGateway.cashfree.status === 'Sandbox Active' || gw.apiGateway.cashfree.status === 'Live Active'),
    redirect: {
      buttonText: gw.redirectGateway.buttonText,
      redirectUrl: gw.redirectGateway.redirectUrl,
      destinationType: gw.redirectGateway.destinationType,
      openInNewTab: gw.redirectGateway.openInNewTab,
      embedGoogleForm: gw.redirectGateway.embedGoogleForm,
      googleFormPaymentNote: gw.redirectGateway.googleFormPaymentNote
    }
  };

  // Recent real verified sales for Mode 01 Sales Popups (privacy-safe first name + city)
  const recentVerifiedSales = db
    .prepare("SELECT product_name, customer_name, amount, created_at FROM orders WHERE status = 'paid' ORDER BY created_at DESC LIMIT 6")
    .all() as Array<{ product_name: string; customer_name: string; amount: number; created_at: string }>;

  // Strip internal/admin-only settings before exposing storefront payload publicly
  const rawSettings = (settings || {}) as Record<string, any>;
  const {
    security: _sec,
    notifications: _notif,
    communication: _comm,
    healthMonitor: _hm,
    ...restSettings
  } = rawSettings;
  const publicSettings = {
    ...restSettings,
    domainSettings: rawSettings.domainSettings
      ? {
          primaryDomain: rawSettings.domainSettings.primaryDomain || '',
          websiteUrl: rawSettings.domainSettings.websiteUrl || '',
          appUrl: rawSettings.domainSettings.appUrl || '',
          frontendUrl: rawSettings.domainSettings.frontendUrl || ''
        }
      : undefined
  };

  res.json({
    page: published,
    theme: activeTheme,
    themeLiveMode,
    liveThemes,
    customThemeContent: customHtml,
    products,
    buttons,
    reviews,
    popups,
    recentVerifiedSales: recentVerifiedSales.map((s) => ({
      customerName: s.customer_name.split(' ')[0] + ' ' + (s.customer_name.split(' ')[1]?.[0] || '') + '.',
      productName: s.product_name,
      amount: s.amount,
      createdAt: s.created_at
    })),
    offers,
    settings: publicSettings,
    marketing: {
      metaPixel: (marketing as Record<string, { enabled?: boolean; pixelId?: string }>)?.metaPixel,
      googleAnalytics: (marketing as Record<string, { enabled?: boolean; measurementId?: string }>)?.googleAnalytics,
      googleTagManager: (marketing as Record<string, { enabled?: boolean; containerId?: string }>)?.googleTagManager,
      cookieConsentEnabled: (marketing as Record<string, unknown>)?.cookieConsentEnabled
    },
    pages,
    payment: publicPayment
  });
});

publicRouter.get('/product/:slug', (req, res) => {
  const products = listDocs<ProductItem>('products');
  const product = products.find((p) => p.slug === req.params.slug && p.status === 'published');
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  res.json({ product });
});

publicRouter.get('/page/:slug', (req, res) => {
  const pages = listDocs<Record<string, unknown>>('pages');
  const page = pages.find((p) => p.slug === req.params.slug && p.status === 'published');
  if (!page) {
    res.status(404).json({ error: 'Page not found' });
    return;
  }
  res.json({ page });
});

publicRouter.post('/validate-coupon', (req, res) => {
  const { productId, couponCode, customerEmail } = req.body || {};
  const product = getDoc<ProductItem>('products', String(productId || ''));
  if (!product) {
    res.status(404).json({ valid: false, reason: 'Product not found.' });
    return;
  }
  const result = validateCouponForProduct(couponCode, product, customerEmail);
  res.json(result);
});

publicRouter.post('/track', rateLimit('public_track', 60, 60 * 1000), (req, res) => {
  const { eventName, pageSlug, productId, buttonId, source, device, amount, sessionId } = req.body || {};
  if (!eventName) {
    res.status(400).json({ error: 'eventName required' });
    return;
  }
  const allowed = new Set(['PageView', 'ViewContent', 'ProductView', 'BuyNowClick', 'AddToCart', 'InitiateCheckout', 'Lead']);
  if (!allowed.has(String(eventName))) {
    res.status(400).json({ error: 'Unsupported public analytics event' });
    return;
  }
  db.prepare(
    `INSERT INTO analytics_events (id, event_name, page_slug, product_id, button_id, source, device, amount, session_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    `ev_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    String(eventName),
    String(pageSlug || 'home'),
    String(productId || ''),
    String(buttonId || ''),
    String(source || 'direct'),
    String(device || 'desktop'),
    Number(amount || 0),
    String(sessionId || ''),
    new Date().toISOString()
  );

  if (eventName === 'BuyNowClick' && buttonId) {
    const btn = getDoc<ButtonConfig>('buttons', String(buttonId));
    if (btn) {
      btn.clicks = (btn.clicks || 0) + 1;
      setDoc('buttons', btn.id, btn);
    }
  }
  res.json({ ok: true });
});

// Public Thank You / Order Status Verification Lookup
publicRouter.get('/order-status/:tokenOrOrder', rateLimit('public_order_status', 30, 5 * 60 * 1000), (req, res) => {
  const key = req.params.tokenOrOrder;
  const order = db
    .prepare(
      `SELECT id, order_number, product_id, product_name, customer_name, amount, currency, gateway, status, delivery_status, download_token, created_at
       FROM orders WHERE download_token = ? OR order_number = ? OR id = ?`
    )
    .get(key, key, key) as Record<string, unknown> | undefined;

  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  const lookedUpBySecretToken =
    (typeof order.download_token === 'string' && order.download_token.length > 0 && key === order.download_token) ||
    key === order.id;
  const safeOrder = lookedUpBySecretToken ? order : { ...order, download_token: '' };

  const product = getDoc<ProductItem>('products', String(order.product_id));
  const settings = getDoc<Record<string, unknown>>('websiteSettings', 'general');
  res.json({
    order: safeOrder,
    product: product ? { id: product.id, name: product.name, thumbnailUrl: product.thumbnailUrl, sellingPrice: product.sellingPrice } : null,
    thankYouConfig: (settings as Record<string, unknown>)?.thankYouPage || {}
  });
});

// Protected Tokenized Digital Product Download
publicRouter.get('/download/:token', (req, res) => {
  const perm = db.prepare('SELECT * FROM download_permissions WHERE token = ?').get(req.params.token) as
    | {
        token: string;
        order_id: string;
        product_id: string;
        customer_email: string;
        delivery_method: string;
        file_path: string;
        google_drive_file_id: string;
        downloads_used: number;
        download_limit: number;
        expires_at: string;
        revoked: number;
      }
    | undefined;

  if (!perm) {
    res.status(404).json({ error: 'Invalid or unknown download token.', code: 'TOKEN_INVALID' });
    return;
  }
  if (perm.revoked === 1) {
    res.status(403).json({ error: 'Access to this download has been revoked by the administrator.', code: 'REVOKED' });
    return;
  }
  if (new Date(perm.expires_at).getTime() < Date.now()) {
    res.status(410).json({ error: 'This download link has expired.', code: 'EXPIRED' });
    return;
  }
  if (perm.downloads_used >= perm.download_limit) {
    res.status(429).json({ error: 'Download limit reached for this purchase.', code: 'LIMIT_REACHED' });
    return;
  }

  const order = db.prepare('SELECT status FROM orders WHERE id = ?').get(perm.order_id) as { status: string } | undefined;
  if (!order || order.status !== 'paid') {
    res.status(403).json({ error: 'Payment has not been verified for this order.', code: 'UNPAID' });
    return;
  }

  const safeName = path.basename(perm.file_path || 'YouTube-Creator-Mastery-Bundle.pdf');
  const fullPath = path.join(PRIVATE_PRODUCTS_DIR, safeName);
  if (!fs.existsSync(fullPath)) {
    res.status(404).json({ error: 'Deliverable file is missing on storage. Contact support.' });
    return;
  }

  db.prepare('UPDATE download_permissions SET downloads_used = downloads_used + 1 WHERE token = ?').run(perm.token);
  db.prepare(
    'INSERT INTO download_logs (id, token, order_id, ip_address, user_agent, downloaded_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(
    `dlog_${Date.now()}`,
    perm.token,
    perm.order_id,
    req.ip || '',
    String(req.headers['user-agent'] || '').slice(0, 180),
    new Date().toISOString()
  );

  res.download(fullPath, safeName);
});

publicRouter.get('/download-info/:token', (req, res) => {
  const perm = db.prepare('SELECT * FROM download_permissions WHERE token = ?').get(req.params.token) as
    | {
        token: string;
        order_id: string;
        product_id: string;
        file_path: string;
        downloads_used: number;
        download_limit: number;
        expires_at: string;
        revoked: number;
      }
    | undefined;
  if (!perm) {
    res.status(404).json({ error: 'Download token not found.' });
    return;
  }
  const order = db.prepare('SELECT order_number, product_name, customer_name, amount, currency, status FROM orders WHERE id = ?').get(perm.order_id);
  res.json({
    permission: {
      token: perm.token,
      fileName: perm.file_path,
      downloadsUsed: perm.downloads_used,
      downloadLimit: perm.download_limit,
      expiresAt: perm.expires_at,
      revoked: perm.revoked === 1,
      expired: new Date(perm.expires_at).getTime() < Date.now()
    },
    order
  });
});

publicRouter.get('/sitemap.xml', (req, res) => {
  const pages = listDocs<{ slug: string; noIndex?: boolean }>('pages').filter((p) => !p.noIndex);
  const products = listDocs<ProductItem>('products').filter((p) => p.status === 'published');
  const settings = (getDoc<Record<string, any>>('websiteSettings', 'general') || {}) as Record<string, any>;
  const customWebsiteUrl = String(settings.domainSettings?.websiteUrl || '').replace(/\/+$/, '');
  const origin = customWebsiteUrl || `${req.protocol}://${req.get('host')}`;
  const urls = [
    `${origin}/`,
    ...pages.map((p) => `${origin}/page/${p.slug}`),
    ...products.map((p) => `${origin}/product/${p.slug}`)
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u}</loc></url>`)
    .join('\n')}\n</urlset>`;
  res.setHeader('Content-Type', 'application/xml');
  res.send(xml);
});

publicRouter.get('/robots.txt', (req, res) => {
  const settings = (getDoc<Record<string, any>>('websiteSettings', 'general') || {}) as Record<string, any>;
  const customWebsiteUrl = String(settings.domainSettings?.websiteUrl || '').replace(/\/+$/, '');
  const origin = customWebsiteUrl || `${req.protocol}://${req.get('host')}`;
  const seo = settings.seo || {};
  res.setHeader('Content-Type', 'text/plain');
  if (seo.indexingEnabled === false) {
    res.send(`User-agent: *\nDisallow: /\n`);
    return;
  }
  if (seo.robotsTxt && String(seo.robotsTxt).trim()) {
    res.send(String(seo.robotsTxt));
    return;
  }
  res.send(`User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${origin}/api/public/sitemap.xml\n`);
});
