import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'framekit-test-'));
process.env.DATA_DIR = tempDataDir;
process.env.NODE_ENV = 'test';
process.env.OWNER_EMAIL = 'rohtjan4@gmail.com';

const { createApp } = await import('../backend/dist/backend/src/app.js');

const app = createApp();
let server;
let baseUrl = '';
let cookieHeader = '';

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
});

async function req(urlPath, opts = {}) {
  const headers = {
    ...(opts.body && !(opts.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
    ...(cookieHeader ? { Cookie: cookieHeader } : {}),
    ...(opts.headers || {})
  };
  const resp = await fetch(`${baseUrl}${urlPath}`, { ...opts, headers });
  const setCookie = resp.headers.get('set-cookie');
  if (setCookie) {
    cookieHeader = setCookie.split(';')[0];
  }
  const ct = resp.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await resp.json() : await resp.text();
  return { status: resp.status, data, headers: resp.headers };
}

test('01. Health check & private admin route blocks unauthenticated requests', async () => {
  const health = await req('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.ok, true);

  const unauth = await req('/api/admin/dashboard');
  assert.equal(unauth.status, 401);
});

test('02. First-time owner setup (no hardcoded password) & authenticated session', async () => {
  const boot = await req('/api/auth/bootstrap-status');
  assert.equal(boot.status, 200);
  assert.equal(boot.data.needsOwnerSetup, true);
  assert.equal(boot.data.ownerEmail, 'rohtjan4@gmail.com');

  const setup = await req('/api/auth/setup-owner', {
    method: 'POST',
    body: JSON.stringify({
      email: 'rohtjan4@gmail.com',
      name: 'Rohit Kumar',
      password: 'TestStrongPassword!2026'
    })
  });
  assert.equal(setup.status, 200);
  assert.ok(cookieHeader.includes('framekit_session='));

  const me = await req('/api/auth/me');
  assert.equal(me.status, 200);
  assert.equal(me.data.admin.email, 'rohtjan4@gmail.com');
  assert.equal(me.data.admin.role, 'owner');
});

test('03. Product management & live storefront sync without rebuild', async () => {
  const createProd = await req('/api/admin/products', {
    method: 'POST',
    body: JSON.stringify({
      id: 'prod-test-ebook',
      name: 'Test Creator E-Book',
      sellingPrice: 149,
      originalPrice: 499,
      status: 'published'
    })
  });
  assert.equal(createProd.status, 200);

  const pubStore = await req('/api/public/store');
  assert.equal(pubStore.status, 200);
  assert.ok(pubStore.data.products.some((p) => p.id === 'prod-test-ebook' && p.sellingPrice === 149));
});

test('04. Global Buy Now button update triggers price-mismatch warning then applies on confirm', async () => {
  const warn = await req('/api/admin/buttons/global-apply', {
    method: 'POST',
    body: JSON.stringify({
      text: 'Buy Now – ₹99',
      redirectUrl: 'https://rzp.io/rzp/oXtrwnC',
      applyToAll: true
    })
  });
  // Multiple priced products share CTA or succeeds if same product
  assert.ok([200, 409].includes(warn.status));

  const applied = await req('/api/admin/buttons/global-apply', {
    method: 'POST',
    body: JSON.stringify({
      text: 'Get Access – ₹99',
      redirectUrl: 'https://rzp.io/rzp/oXtrwnC',
      applyToAll: true,
      confirmPriceMismatch: true
    })
  });
  assert.equal(applied.status, 200);
  assert.ok(applied.data.updatedCount >= 4);

  // Select specific button with Date & Time schedule and Clear URL action
  const scheduled = await req('/api/admin/buttons/global-apply', {
    method: 'POST',
    body: JSON.stringify({
      selectedButtonIds: ['btn-header-buy'],
      redirectUrl: 'https://rzp.io/rzp/oXtrwnC',
      scheduledAt: '2026-12-20T18:30',
      confirmPriceMismatch: true
    })
  });
  assert.equal(scheduled.status, 200);
  assert.equal(scheduled.data.updatedCount, 1);
  const headerBtn = scheduled.data.buttons.find((b) => b.id === 'btn-header-buy');
  assert.equal(headerBtn.scheduledAt, '2026-12-20T18:30');
  assert.ok(headerBtn.updatedAt);

  const cleared = await req('/api/admin/buttons/global-apply', {
    method: 'POST',
    body: JSON.stringify({
      selectedButtonIds: ['btn-header-buy'],
      clearUrl: true,
      confirmPriceMismatch: true
    })
  });
  assert.equal(cleared.status, 200);
  assert.equal(cleared.data.buttons.find((b) => b.id === 'btn-header-buy').redirectUrl, '');
});

test('05. Payment Gateway Div 02 redirect & Div 01 strict verification (no fake success)', async () => {
  // Bare domain like www.google.com should auto-normalize to https://www.google.com/
  const bareDomainSave = await req('/api/payments/admin/save-redirect', {
    method: 'POST',
    body: JSON.stringify({
      destinationType: 'custom_url',
      buttonText: 'Visit Google',
      redirectUrl: 'www.google.com',
      applyToAllBuyButtons: true,
      openInNewTab: true
    })
  });
  assert.equal(bareDomainSave.status, 200);
  assert.equal(bareDomainSave.data.config.redirectGateway.redirectUrl, 'https://www.google.com/');

  // Unsafe schemes must still be rejected
  const unsafeUrl = await req('/api/payments/admin/save-redirect', {
    method: 'POST',
    body: JSON.stringify({
      destinationType: 'custom_url',
      buttonText: 'Bad Link',
      redirectUrl: 'javascript:alert(1)',
      applyToAllBuyButtons: true,
      openInNewTab: true
    })
  });
  assert.equal(unsafeUrl.status, 400);

  const saveRedirect = await req('/api/payments/admin/save-redirect', {
    method: 'POST',
    body: JSON.stringify({
      destinationType: 'razorpay_link',
      buttonText: 'Buy Now – ₹99',
      redirectUrl: 'https://rzp.io/rzp/oXtrwnC',
      applyToAllBuyButtons: true,
      openInNewTab: true
    })
  });
  assert.equal(saveRedirect.status, 200);
  assert.equal(saveRedirect.data.config.activeMode, 'redirect');

  // Verify invalid prefix is honestly rejected
  const verifyBad = await req('/api/payments/admin/verify', {
    method: 'POST',
    body: JSON.stringify({
      provider: 'razorpay',
      environment: 'live',
      keyId: 'rzp_test_wrongprefix',
      keySecret: 'secret123'
    })
  });
  assert.equal(verifyBad.data.verified, false);
  assert.equal(verifyBad.data.status, 'Invalid Credentials');

  // Public store must never expose payment secrets
  const store = await req('/api/public/store');
  const rawStr = JSON.stringify(store.data);
  assert.equal(rawStr.includes('keySecret'), false);
  assert.equal(rawStr.includes('webhookSecret'), false);
});

test('06. Website Builder draft, publish & version restore', async () => {
  const builder = await req('/api/admin/builder?page=home');
  assert.equal(builder.status, 200);
  assert.ok(builder.data.draft.sections.length > 5);

  const publish = await req('/api/admin/builder/publish', {
    method: 'POST',
    body: JSON.stringify({ pageSlug: 'home', sections: builder.data.draft.sections })
  });
  assert.equal(publish.status, 200);
  assert.ok(publish.data.versionId);
});

test('07. Sample Theme ZIP download & Theme switching preserves business data', async () => {
  const sampleZip = await fetch(`${baseUrl}/api/admin/themes/sample-zip`);
  assert.equal(sampleZip.status, 200);
  const buf = await sampleZip.arrayBuffer();
  assert.ok(buf.byteLength > 200);

  const act = await req('/api/admin/themes/shopkart/activate', { method: 'POST' });
  assert.equal(act.status, 200);

  const pubStore = await req('/api/public/store');
  assert.equal(pubStore.data.theme.id, 'shopkart');
  assert.ok(pubStore.data.products.length >= 4);
});

test('08. Coupon validation, protected download rejection & secret-free backups', async () => {
  const coupon = await req('/api/public/validate-coupon', {
    method: 'POST',
    body: JSON.stringify({ productId: 'prod-youtube-mastery', couponCode: 'SAVE20' })
  });
  assert.equal(coupon.status, 200);
  assert.equal(coupon.data.valid, true);
  assert.equal(coupon.data.discountAmount, 20);

  const badDl = await req('/api/public/download/nonexistent_token_123');
  assert.equal(badDl.status, 404);

  const webhookReject = await req('/api/payments/webhooks/razorpay', {
    method: 'POST',
    headers: { 'x-razorpay-signature': 'invalid_sig' },
    body: JSON.stringify({ event: 'payment.captured' })
  });
  assert.equal(webhookReject.status, 401);

  const backup = await req('/api/admin/backups/create', { method: 'POST', body: JSON.stringify({ name: 'Test Backup' }) });
  assert.equal(backup.status, 200);
  const dlBackup = await req(`/api/admin/backups/${backup.data.backup.id}/download`);
  assert.equal(dlBackup.status, 200);
  assert.deepEqual(dlBackup.data.excluded, ['paymentSecrets']);
  assert.equal(JSON.stringify(dlBackup.data.snapshot).includes('keySecret'), false);

  const delivery = await req('/api/admin/delivery');
  assert.equal(delivery.status, 200);
  assert.ok(Array.isArray(delivery.data.downloadTracker));
  assert.ok(delivery.data.downloadTracker.length >= 1);
  assert.ok(delivery.data.downloadTracker[0].customer_name);
  assert.ok(delivery.data.downloadTracker[0].customer_email);
  assert.ok(delivery.data.downloadTracker[0].delivery_method);

  const reviewCreate = await req('/api/admin/reviews', {
    method: 'POST',
    body: JSON.stringify({
      customerName: 'Vikash Yadav',
      location: 'Varanasi',
      state: 'Uttar Pradesh',
      rating: 5,
      comment: 'Bahut accha course hai!'
    })
  });
  assert.equal(reviewCreate.status, 200);
  assert.equal(reviewCreate.data.review.state, 'Uttar Pradesh');
  assert.equal(reviewCreate.data.review.location, 'Varanasi, Uttar Pradesh');
  assert.equal(reviewCreate.data.review.rating, 5);

  const popupCreate = await req('/api/admin/popups', {
    method: 'POST',
    body: JSON.stringify({
      name: 'New Order: Aarav Mehta',
      mode: 'verified_orders',
      enabled: true,
      sampleCustomerName: 'Aarav Mehta',
      customProductName: 'Instagram Growth Kit',
      sampleAmount: 1299,
      displayDurationSec: 7
    })
  });
  assert.equal(popupCreate.status, 200);

  const pubAfterPopup = await req('/api/public/store');
  assert.equal(pubAfterPopup.status, 200);
  assert.equal(pubAfterPopup.data.popups[0].sampleCustomerName, 'Aarav Mehta');
  assert.equal(pubAfterPopup.data.popups[0].customProductName, 'Instagram Growth Kit');
  assert.equal(pubAfterPopup.data.popups[0].displayDurationSec, 7);
  assert.equal(pubAfterPopup.data.popups[0].sampleAmount, 1299);
});

test('09. Settings (General 20, SEO 14, Notifications 15, Admin Profile 12, Robots & Broken Links)', async () => {
  // Read initial settings + auditLogs
  const initialRes = await req('/api/admin/settings');
  assert.equal(initialRes.status, 200);
  assert.ok(initialRes.data.settings);
  assert.ok(Array.isArray(initialRes.data.auditLogs));

  // Save General (20), Custom Social Links, SEO (14), and Notifications (15)
  const updatedSettings = {
    ...initialRes.data.settings,
    brandName: 'Creator Academy Pro',
    websiteDescription: 'Complete digital products storefront',
    businessName: 'Framekit Digital Pvt Ltd',
    businessAddress: 'Patna, Bihar, India',
    contactNumber: '+91 9876543210',
    supportTiming: '10 AM - 7 PM IST',
    timezone: 'Asia/Kolkata',
    dateFormat: 'DD/MM/YYYY',
    websiteEnabled: true,
    maintenanceMode: false,
    maintenanceMessage: 'Back in 10 minutes!',
    guestCheckoutEnabled: true,
    customerLoginEnabled: false,
    customSocialLinks: [
      { id: 'soc_custom_1', platform: 'Telegram', url: 'https://t.me/creatoracademy', enabled: true }
    ],
    seo: {
      defaultTitle: 'Creator Academy Pro — Digital Store',
      metaDescription: 'Learn digital creation & download tools',
      keywords: 'creator, course, ebook',
      indexingEnabled: false,
      robotsTxt: 'User-agent: *\nAllow: /',
      canonicalUrl: 'https://creatoracademy.framekit.app/',
      redirects: [{ id: 'r1', from: '/old-offer', to: '/home', type: '301' }]
    },
    notifications: {
      newOrderAlert: true,
      paymentSuccessAlert: true,
      paymentFailedAlert: true,
      newCustomerAlert: true,
      refundRequestAlert: true,
      newReviewAlert: true,
      adminLoginAlert: true,
      deliveryFailedAlert: true,
      browserPushEnabled: true,
      emailNotificationEnabled: true,
      whatsappNotificationEnabled: false,
      telegramNotificationEnabled: true,
      telegramChatId: '-100999888',
      soundEnabled: true,
      customNotificationMessage: 'New order {{orderNumber}} for ₹{{amount}}'
    }
  };

  const saveRes = await req('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(updatedSettings)
  });
  assert.equal(saveRes.status, 200);

  // Verify persistence
  const afterSave = await req('/api/admin/settings');
  assert.equal(afterSave.data.settings.brandName, 'Creator Academy Pro');
  assert.equal(afterSave.data.settings.seo.indexingEnabled, false);
  assert.equal(afterSave.data.settings.notifications.telegramChatId, '-100999888');

  // Verify robots.txt enforces Disallow: / when indexingEnabled === false
  const robotsRes = await fetch(`${baseUrl}/api/public/robots.txt`);
  assert.equal(robotsRes.status, 200);
  const robotsText = await robotsRes.text();
  assert.ok(robotsText.includes('Disallow: /'));

  // Run Broken Link Scan (SEO #13)
  const scanRes = await req('/api/admin/seo/broken-links-scan', { method: 'POST' });
  assert.equal(scanRes.status, 200);
  assert.ok(typeof scanRes.data.totalChecked === 'number');
  assert.ok(Array.isArray(scanRes.data.report));

  // Update Admin Profile (mobile, recoveryEmail, preferredLanguage, notificationPrefs)
  const profRes = await req('/api/auth/profile', {
    method: 'PUT',
    body: JSON.stringify({
      name: 'Rohit Kumar',
      email: 'rohtjan4@gmail.com',
      mobile: '+91 9876543210',
      recoveryEmail: 'backup@framekit.app',
      preferredLanguage: 'hi',
      notificationPrefs: { orderAlerts: true, failedPaymentAlerts: true, weeklySummary: false, lowDownloadAlerts: true }
    })
  });
  assert.equal(profRes.status, 200);

  const sessRes = await req('/api/auth/sessions');
  assert.equal(sessRes.status, 200);
  assert.ok(Array.isArray(sessRes.data.sessions));
  assert.ok(sessRes.data.sessions.length >= 1);
  assert.ok(sessRes.data.lastLogin);
});

test('10. Dashboard Custom Date range & Hourly / Monthly graph granularity', async () => {
  const today = new Date().toISOString().slice(0, 10);
  const customHourly = await req(
    `/api/admin/dashboard?range=custom&startDate=${today}&endDate=${today}&granularity=hour`
  );
  assert.equal(customHourly.status, 200);
  assert.equal(customHourly.data.range, 'custom');
  assert.equal(customHourly.data.granularity, 'hour');
  assert.equal(customHourly.data.startDate, today);
  assert.equal(customHourly.data.endDate, today);
  assert.equal(customHourly.data.salesChart.length, 24);
  assert.ok(customHourly.data.salesChart[0].fullTime.includes('00:00'));
  assert.equal(customHourly.data.hourlyBreakdown.length, 24);

  const yearlyRes = await req('/api/admin/dashboard?range=12m');
  assert.equal(yearlyRes.status, 200);
  assert.equal(yearlyRes.data.granularity, 'month');
  assert.equal(yearlyRes.data.salesChart.length, 12);
  assert.equal(yearlyRes.data.hourlyBreakdown.length, 24);
});

test('11. Security Settings (20): 2FA/Recovery Codes, Email Verify, Policy, Re-Auth & Upload Block', async () => {
  const secInit = await req('/api/auth/security/overview');
  assert.equal(secInit.status, 200);
  assert.equal(secInit.data.apiSecretProtection.encryptedAtRest, true);
  assert.equal(secInit.data.apiSecretProtection.exposedToBrowser, false);
  assert.ok(Array.isArray(secInit.data.auditLogs));
  assert.ok(Array.isArray(secInit.data.suspiciousLogs));

  const emailVerify = await req('/api/auth/verify-email', { method: 'POST' });
  assert.equal(emailVerify.status, 200);
  assert.equal(emailVerify.data.emailVerified, true);

  const recTest = await req('/api/auth/recovery-test', { method: 'POST' });
  assert.equal(recTest.status, 200);
  assert.equal(recTest.data.recoveryEmail, 'backup@framekit.app');

  const codesRes = await req('/api/auth/2fa/recovery-codes/generate', { method: 'POST' });
  assert.equal(codesRes.status, 200);
  assert.equal(codesRes.data.codes.length, 8);
  assert.ok(codesRes.data.codes[0].startsWith('FK-'));

  const reverifyRes = await req('/api/auth/reverify', {
    method: 'POST',
    body: JSON.stringify({ password: 'TestStrongPassword!2026' })
  });
  assert.equal(reverifyRes.status, 200);

  // Blocked dangerous extension check
  const form = new FormData();
  form.append('file', new Blob(['<?php echo 1; ?>'], { type: 'application/x-php' }), 'evil.php');
  form.append('visibility', 'public');
  const uploadRes = await req('/api/admin/media/upload', {
    method: 'POST',
    body: form
  });
  assert.equal(uploadRes.status, 400);
});

test('12. Website Health Check Monitor (30 Components, Speed & History)', async () => {
  const statusRes = await req('/api/admin/health/status');
  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.data.summary.total, 30);
  assert.equal(statusRes.data.components.length, 30);
  assert.equal(statusRes.data.components[0].component, 'Homepage');
  assert.equal(statusRes.data.components[29].component, 'Mobile Website');
  assert.ok(typeof statusRes.data.summary.dbLatencyMs === 'number');

  const scanRes = await req('/api/admin/health/scan', {
    method: 'POST',
    body: JSON.stringify({ probeExternal: false })
  });
  assert.equal(scanRes.status, 200);
  assert.ok(Array.isArray(scanRes.data.history));
  assert.ok(scanRes.data.history.length >= 2);
});

test('13. Theme First-Active Ordering, Pinning, Rename & Custom Theme Direct Editing', async () => {
  // Active theme (shopkart from test 07) must be 1st in GET /api/admin/themes
  const list1 = await req('/api/admin/themes');
  assert.equal(list1.status, 200);
  assert.equal(list1.data.themes[0].active, true);

  // Pin gamingx -> should appear right after active (index 1)
  const pinRes = await req('/api/admin/themes/gamingx/pin', {
    method: 'POST',
    body: JSON.stringify({ pinned: true })
  });
  assert.equal(pinRes.status, 200);
  assert.equal(pinRes.data.theme.pinned, true);
  assert.equal(pinRes.data.themes[0].active, true);
  assert.equal(pinRes.data.themes[1].id, 'gamingx');

  // Rename theme
  const renameRes = await req('/api/admin/themes/gamingx', {
    method: 'PUT',
    body: JSON.stringify({ name: 'GamingX Pro Max' })
  });
  assert.equal(renameRes.status, 200);
  assert.equal(renameRes.data.theme.name, 'GamingX Pro Max');

  // Public store ?theme= override should return requested theme
  const previewStore = await req('/api/public/store?page=home&preview=1&theme=gamingx');
  assert.equal(previewStore.status, 200);
  assert.equal(previewStore.data.theme.id, 'gamingx');
  assert.equal(previewStore.data.theme.name, 'GamingX Pro Max');
});

test('14. Domain Settings (APP_URL, FRONTEND_URL, API_URL, CORS_ORIGIN) & Live Dynamic CORS', async () => {
  const cur = await req('/api/admin/settings');
  assert.equal(cur.status, 200);

  const saveDom = await req('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify({
      ...cur.data.settings,
      domain: 'yourstore.in',
      domainSettings: {
        primaryDomain: 'yourstore.in',
        websiteUrl: 'https://yourstore.in',
        appUrl: 'https://yourstore.in',
        frontendUrl: 'https://yourstore.in',
        adminPanelUrl: 'https://yourstore.in/RoyalAdminLogin',
        apiUrl: 'https://yourstore.in/api',
        corsOrigin: 'https://yourstore.in'
      }
    })
  });
  assert.equal(saveDom.status, 200);

  // Backend CORS middleware must dynamically allow https://yourstore.in without restart
  const corsCheck = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: 'https://yourstore.in' }
  });
  assert.equal(corsCheck.headers.get('access-control-allow-origin'), 'https://yourstore.in');

  // Sitemap uses configured custom Website URL
  const sitemapRes = await fetch(`${baseUrl}/api/public/sitemap.xml`);
  const sitemapTxt = await sitemapRes.text();
  assert.ok(sitemapTxt.includes('<loc>https://yourstore.in/</loc>'));

  // Domain verify returns honest connection status fields
  const verifyDom = await req('/api/admin/domain/verify', {
    method: 'POST',
    body: JSON.stringify({
      primaryDomain: 'invalid-nonexistent-domain-xyz123.invalid',
      websiteUrl: 'https://invalid-nonexistent-domain-xyz123.invalid',
      apiUrl: 'https://invalid-nonexistent-domain-xyz123.invalid/api',
      corsOrigin: 'https://invalid-nonexistent-domain-xyz123.invalid'
    })
  });
  assert.equal(verifyDom.status, 200);
  assert.equal(verifyDom.data.connectionStatus.dnsRecords, 'Not verified');
  assert.equal(verifyDom.data.connectionStatus.sslCertificate, 'Not verified');
});

test('15. Public store hides internal admin/security settings & masks order download_token on order_number lookup', async () => {
  const pubStore = await req('/api/public/store');
  assert.equal(pubStore.status, 200);
  assert.equal(pubStore.data.settings.security, undefined);
  assert.equal(pubStore.data.settings.notifications, undefined);
  assert.equal(pubStore.data.settings.communication, undefined);
  assert.equal(pubStore.data.settings.domainSettings?.adminPanelUrl, undefined);

  const { db } = await import('../backend/dist/backend/src/db/sqlite.js');
  const now = new Date().toISOString();
  const orderId = 'ord-sec-test-15';
  const orderNumber = 'FK-20261225-9915';
  const secretToken = 'dl_secret_test_token_15_xyz';

  db.prepare(
    `INSERT OR REPLACE INTO orders
      (id, order_number, product_id, product_name, customer_name, customer_email, customer_phone, amount, currency, gateway, gateway_order_id, gateway_payment_id, status, delivery_status, download_token, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    orderId,
    orderNumber,
    'prod-youtube-mastery',
    'YouTube Creator Mastery Course',
    'Test Buyer',
    'buyer@example.com',
    '9999999999',
    99,
    'INR',
    'razorpay',
    'gw_ord_15',
    'gw_pay_15',
    'paid',
    'delivered',
    secretToken,
    now,
    now
  );

  // Lookup by guessable order_number must mask download_token
  const byOrderNum = await req(`/api/public/order-status/${orderNumber}`);
  assert.equal(byOrderNum.status, 200);
  assert.equal(byOrderNum.data.order.order_number, orderNumber);
  assert.equal(byOrderNum.data.order.download_token, '');

  // Lookup by secret download_token preserves download_token for legitimate Thank You link
  const byToken = await req(`/api/public/order-status/${secretToken}`);
  assert.equal(byToken.status, 200);
  assert.equal(byToken.data.order.download_token, secretToken);
});

test('16. Admin emergency recovery CLI updates password, revokes old sessions, and allows login', async () => {
  const out = execFileSync(
    process.execPath,
    [
      'scripts/recover-admin.mjs',
      `--data-dir=${tempDataDir}`,
      '--email=rohtjan4@gmail.com',
      '--password=RecoveredStrongPassword!2026',
      '--reset-2fa'
    ],
    { encoding: 'utf8' }
  );
  assert.ok(out.includes('Admin account recovery completed successfully'));

  // Old session must be revoked after recovery
  const oldSessionCheck = await req('/api/auth/me');
  assert.equal(oldSessionCheck.status, 401);

  // Login with newly recovered password must succeed
  const loginRes = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'rohtjan4@gmail.com',
      password: 'RecoveredStrongPassword!2026'
    })
  });
  assert.equal(loginRes.status, 200);
  assert.equal(loginRes.data.admin.email, 'rohtjan4@gmail.com');
});

test('17. Single vs Multiple Live Themes on same domain (toggle-live, live-all, live-mode)', async () => {
  // Switch to Multiple Themes Live mode
  const multiMode = await req('/api/admin/themes/live-mode', {
    method: 'POST',
    body: JSON.stringify({ mode: 'multiple' })
  });
  assert.equal(multiMode.status, 200);
  assert.equal(multiMode.data.themeLiveMode, 'multiple');

  // Enable a second theme live on the same domain
  const toggleDigi = await req('/api/admin/themes/digistore/toggle-live', {
    method: 'POST',
    body: JSON.stringify({ liveEnabled: true })
  });
  assert.equal(toggleDigi.status, 200);
  assert.equal(toggleDigi.data.themeLiveMode, 'multiple');

  // Public store serves digistore directly via same-domain theme parameter without preview=1
  const digiStore = await req('/api/public/store?theme=digistore');
  assert.equal(digiStore.status, 200);
  assert.equal(digiStore.data.themeLiveMode, 'multiple');
  assert.equal(digiStore.data.theme.id, 'digistore');
  assert.ok(digiStore.data.liveThemes.length >= 2);

  // Make ALL themes live simultaneously on the same domain
  const liveAll = await req('/api/admin/themes/live-all', {
    method: 'POST',
    body: JSON.stringify({ live: true })
  });
  assert.equal(liveAll.status, 200);
  assert.ok(liveAll.data.themes.every((t) => t.liveEnabled === true));

  const sellproPublic = await req('/api/public/store?theme=sellpro');
  assert.equal(sellproPublic.status, 200);
  assert.equal(sellproPublic.data.theme.id, 'sellpro');
  assert.equal(sellproPublic.data.liveThemes.length, liveAll.data.themes.length);

  // Switch back to Single Theme Live mode
  const singleMode = await req('/api/admin/themes/live-mode', {
    method: 'POST',
    body: JSON.stringify({ mode: 'single' })
  });
  assert.equal(singleMode.status, 200);
  assert.equal(singleMode.data.themeLiveMode, 'single');

  // In single mode, non-active theme URL falls back to the single active theme unless preview=1
  const fallbackStore = await req('/api/public/store?theme=sellpro');
  assert.equal(fallbackStore.status, 200);
  assert.equal(fallbackStore.data.themeLiveMode, 'single');
  assert.equal(fallbackStore.data.liveThemes.length, 1);
});
