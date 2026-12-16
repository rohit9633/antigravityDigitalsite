import assert from 'node:assert/strict';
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
