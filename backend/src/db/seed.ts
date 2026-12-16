import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_BUTTONS,
  DEFAULT_GATEWAY_CONFIG,
  DEFAULT_OFFERS,
  DEFAULT_POPUPS,
  DEFAULT_PRODUCTS,
  DEFAULT_REVIEWS,
  DEFAULT_SECTIONS,
  DEFAULT_THEMES
} from '../../../shared/defaults.js';
import { CONFIG, PRIVATE_PRODUCTS_DIR } from '../config.js';
import { hashPassword } from '../security/auth.js';
import { db, getDoc, listDocs, setDoc } from './sqlite.js';

export function ensureSeedData(): void {
  const now = new Date().toISOString();

  // 1. Ensure initial owner record exists (WITHOUT any hardcoded password!)
  const existingOwner = db.prepare('SELECT id, password_hash FROM admins WHERE email = ?').get(CONFIG.ownerEmail) as
    | { id: string; password_hash: string | null }
    | undefined;

  if (!existingOwner) {
    const bootstrapHash = CONFIG.ownerBootstrapPassword ? hashPassword(CONFIG.ownerBootstrapPassword) : null;
    db.prepare(
      `INSERT INTO admins (id, email, name, role, permissions, password_hash, email_verified, two_factor_enabled, avatar_url, active, created_at, updated_at)
       VALUES (?, ?, ?, 'owner', '["*"]', ?, 1, 0, ?, 1, ?, ?)`
    ).run(
      'admin-owner-1',
      CONFIG.ownerEmail,
      'Rohit Kumar',
      bootstrapHash,
      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&q=80',
      now,
      now
    );
  }

  // 2. Seed sample protected deliverable files in PRIVATE_PRODUCTS_DIR so automated download works out-of-the-box
  const samplePdf = path.join(PRIVATE_PRODUCTS_DIR, 'YouTube-Creator-Mastery-Bundle.pdf');
  if (!fs.existsSync(samplePdf)) {
    const minimalPdf = Buffer.from(
      `%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n4 0 obj << /Length 98 >> stream\nBT /F1 18 Tf 72 700 Td (Framekit - YouTube Creator Mastery Course Bundle) Tj 0 -30 Td (Authorized Digital Delivery) Tj ET\nendstream endobj\n5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\nxref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000389 00000 n \ntrailer << /Size 6 /Root 1 0 R >>\nstartxref\n457\n%%EOF\n`,
      'utf8'
    );
    fs.writeFileSync(samplePdf, minimalPdf);
    fs.writeFileSync(path.join(PRIVATE_PRODUCTS_DIR, 'Digital-Product-Playbook.pdf'), minimalPdf);
    fs.writeFileSync(
      path.join(PRIVATE_PRODUCTS_DIR, 'Creator-AI-Prompts-Kit.zip'),
      Buffer.from('PK\x05\x06' + '\x00'.repeat(18))
    );
    fs.writeFileSync(
      path.join(PRIVATE_PRODUCTS_DIR, 'Pro-Streamer-OBS-Pack.zip'),
      Buffer.from('PK\x05\x06' + '\x00'.repeat(18))
    );
  }

  // 3. Seed collections if empty
  if (listDocs('themes').length === 0) {
    for (const theme of DEFAULT_THEMES) setDoc('themes', theme.id, theme);
  }
  if (listDocs('products').length === 0) {
    for (const prod of DEFAULT_PRODUCTS) setDoc('products', prod.id, prod);
  }
  if (listDocs('buttons').length === 0) {
    for (const btn of DEFAULT_BUTTONS) setDoc('buttons', btn.id, btn);
  }
  if (listDocs('reviews').length === 0) {
    for (const rev of DEFAULT_REVIEWS) setDoc('reviews', rev.id, rev);
  }
  if (listDocs('salesPopups').length === 0) {
    for (const pop of DEFAULT_POPUPS) setDoc('salesPopups', pop.id, pop);
  }
  if (listDocs('offers').length === 0) {
    for (const off of DEFAULT_OFFERS) setDoc('offers', off.id, off);
  }

  if (!getDoc('paymentConfig', 'default')) {
    setDoc('paymentConfig', 'default', DEFAULT_GATEWAY_CONFIG);
  }

  if (!getDoc('websiteDrafts', 'home')) {
    setDoc('websiteDrafts', 'home', {
      pageSlug: 'home',
      title: 'Creator Academy — Home Landing Page',
      themeId: 'creator-academy',
      sections: DEFAULT_SECTIONS,
      updatedAt: now
    });
  }
  if (!getDoc('websitePublished', 'home')) {
    setDoc('websitePublished', 'home', {
      pageSlug: 'home',
      title: 'Creator Academy — Home Landing Page',
      themeId: 'creator-academy',
      sections: DEFAULT_SECTIONS,
      publishedAt: now
    });
  }

  if (!getDoc('websiteSettings', 'general')) {
    setDoc('websiteSettings', 'general', {
      storeName: 'Creator Academy',
      websiteName: 'Creator Academy by Framekit',
      businessName: 'Framekit Digital Studio',
      brandName: 'Creator Academy',
      tagline: 'Learn, Launch & Earn with Digital Products',
      logoUrl: '',
      faviconUrl: '',
      contactEmail: CONFIG.ownerEmail,
      contactNumber: '+91 98765 43210',
      whatsappNumber: '+91 98765 43210',
      businessAddress: 'New Delhi, India',
      supportTiming: 'Mon–Sat, 10:00 AM – 7:00 PM IST',
      language: 'hi-en',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      dateFormat: 'DD MMM YYYY',
      copyrightText: '© 2026 Creator Academy. Powered by Framekit.',
      websiteEnabled: true,
      maintenanceMode: false,
      guestCheckoutEnabled: true,
      customerLoginEnabled: false,
      domain: 'creatoracademy.framekit.app',
      social: {
        facebook: 'https://facebook.com',
        instagram: 'https://instagram.com',
        youtube: 'https://youtube.com',
        telegram: 'https://t.me',
        whatsapp: 'https://wa.me/919876543210',
        linkedin: 'https://linkedin.com'
      },
      thankYouPage: {
        heading: 'धन्यवाद! आपका ऑर्डर सफल रहा 🎉',
        message: 'आपका पेमेंट वेरिफाई हो गया है। नीचे दिए गए बटन से अपना डिजिटल प्रोडक्ट तुरंत डाउनलोड करें।',
        downloadButtonText: 'Download Product Now',
        whatsappGroupUrl: 'https://chat.whatsapp.com/example',
        telegramGroupUrl: 'https://t.me/example',
        supportEmail: CONFIG.ownerEmail,
        showInvoiceButton: true,
        showUpsells: true,
        accentColor: '#22C55E'
      },
      communication: {
        orderConfirmationEnabled: true,
        productDeliveryEmailEnabled: true,
        adminNotificationEnabled: true,
        whatsappDeliveryEnabled: false,
        emailTemplates: {
          deliverySubject: 'Your Digital Product is Ready: {{productName}}',
          deliveryBody:
            'Hi {{customerName}},\n\nThank you for purchasing {{productName}} (Order {{orderNumber}}).\nDownload securely here: {{downloadUrl}}\n\nRegards,\nCreator Academy'
        }
      },
      advanced: {
        customCss: '',
        customHeaderHtml: '',
        customFooterHtml: '',
        pwaEnabled: true
      }
    });
  }

  if (!getDoc('marketingSettings', 'default')) {
    setDoc('marketingSettings', 'default', {
      metaPixel: { enabled: false, pixelId: '', status: 'Disconnected' },
      metaCapi: { enabled: false, pixelId: '', hasAccessToken: false, testEventCode: '', status: 'Disconnected' },
      googleAnalytics: { enabled: false, measurementId: '', status: 'Disconnected' },
      googleTagManager: { enabled: false, containerId: '', status: 'Disconnected' },
      googleAds: { enabled: false, conversionId: '', conversionLabel: '', status: 'Disconnected' },
      utmDefaults: { source: 'framekit', medium: 'landing', campaign: 'launch_99' },
      cookieConsentEnabled: true,
      abTestEnabled: false,
      abVariantSplit: 50,
      affiliates: [
        { id: 'aff-1', name: 'Karan Creator', code: 'KARAN10', commissionPct: 20, clicks: 142, sales: 18, earned: 356 }
      ]
    });
  }

  if (listDocs('pages').length === 0) {
    const defaultPages = [
      { id: 'page-home', slug: 'home', title: 'Home — Creator Academy', type: 'landing', status: 'published', themeId: 'creator-academy', seoTitle: 'YouTube Creator Mastery Course ₹99', metaDescription: 'Hindi/Hinglish YouTube Growth Course', noIndex: false },
      { id: 'page-about', slug: 'about', title: 'About Us', type: 'legal', status: 'published', themeId: 'creator-academy', seoTitle: 'About Creator Academy', metaDescription: 'Learn about our mission to empower Indian digital creators.', noIndex: false },
      { id: 'page-contact', slug: 'contact', title: 'Contact Us', type: 'legal', status: 'published', themeId: 'creator-academy', seoTitle: 'Contact Support', metaDescription: 'Get in touch with Creator Academy support.', noIndex: false },
      { id: 'page-privacy', slug: 'privacy-policy', title: 'Privacy Policy', type: 'legal', status: 'published', themeId: 'creator-academy', seoTitle: 'Privacy Policy', metaDescription: 'Privacy policy and data protection details.', noIndex: false },
      { id: 'page-terms', slug: 'terms-and-conditions', title: 'Terms & Conditions', type: 'legal', status: 'published', themeId: 'creator-academy', seoTitle: 'Terms and Conditions', metaDescription: 'Terms of service for digital purchases.', noIndex: false },
      { id: 'page-refund', slug: 'refund-policy', title: 'Refund & Cancellation Policy', type: 'legal', status: 'published', themeId: 'creator-academy', seoTitle: 'Refund Policy', metaDescription: 'Digital product refund and cancellation guidelines.', noIndex: false },
      { id: 'page-delivery', slug: 'delivery-policy', title: 'Digital Delivery Policy', type: 'legal', status: 'published', themeId: 'creator-academy', seoTitle: 'Digital Delivery Policy', metaDescription: 'Instant download and email delivery policy.', noIndex: false },
      { id: 'page-disclaimer', slug: 'disclaimer', title: 'Disclaimer', type: 'legal', status: 'published', themeId: 'creator-academy', seoTitle: 'Disclaimer', metaDescription: 'Educational results disclaimer.', noIndex: false }
    ];
    for (const p of defaultPages) setDoc('pages', p.id, p);
  }

  if (listDocs('media').length === 0) {
    const sampleMedia = [
      {
        id: 'med-1',
        name: 'youtube-mastery-cover.jpg',
        url: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=900&q=80',
        type: 'image',
        mimeType: 'image/jpeg',
        sizeBytes: 184320,
        folder: 'Courses',
        visibility: 'public',
        createdAt: now
      },
      {
        id: 'med-2',
        name: 'digital-playbook-ebook.jpg',
        url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80',
        type: 'image',
        mimeType: 'image/jpeg',
        sizeBytes: 152400,
        folder: 'E-Books',
        visibility: 'public',
        createdAt: now
      },
      {
        id: 'med-3',
        name: 'YouTube-Creator-Mastery-Bundle.pdf',
        url: 'private://YouTube-Creator-Mastery-Bundle.pdf',
        type: 'pdf',
        mimeType: 'application/pdf',
        sizeBytes: 425000,
        folder: 'Paid Products',
        visibility: 'private',
        createdAt: now
      }
    ];
    for (const m of sampleMedia) setDoc('media', m.id, m);
  }

  if (listDocs('customers').length === 0) {
    const sampleCustomers = [
      {
        id: 'cust-1',
        name: 'Priya Sharma',
        email: 'priya.sharma@example.com',
        phone: '+91 98111 22334',
        avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
        ordersCount: 12,
        totalSpend: 7980,
        city: 'Delhi'
      },
      {
        id: 'cust-2',
        name: 'Aarav Mehta',
        email: 'aarav.mehta@example.com',
        phone: '+91 98222 33445',
        avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
        ordersCount: 8,
        totalSpend: 4560,
        city: 'Mumbai'
      },
      {
        id: 'cust-3',
        name: 'Neha Verma',
        email: 'neha.verma@example.com',
        phone: '+91 98333 44556',
        avatarUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80',
        ordersCount: 5,
        totalSpend: 3250,
        city: 'Jaipur'
      },
      {
        id: 'cust-4',
        name: 'Rohan Gupta',
        email: 'rohan.gupta@example.com',
        phone: '+91 98444 55667',
        avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
        ordersCount: 3,
        totalSpend: 1980,
        city: 'Pune'
      }
    ];
    for (const c of sampleCustomers) setDoc('customers', c.id, c);
  }

  // 4. Seed realistic orders across the last 7 days if orders table is empty
  const orderCount = (db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number }).c;
  if (orderCount === 0) {
    const sampleOrders = [
      { id: 'ord-1001', num: 'FK-2026-1001', prodId: 'prod-youtube-mastery', prodName: 'YouTube Creator Mastery Course', cust: 'Priya Sharma', email: 'priya.sharma@example.com', phone: '+91 98111 22334', amt: 99, gw: 'razorpay_link', env: 'hosted_redirect', status: 'paid', del: 'delivered', daysAgo: 6 },
      { id: 'ord-1002', num: 'FK-2026-1002', prodId: 'prod-digital-playbook', prodName: 'The Digital Product Playbook (E-Book)', cust: 'Aarav Mehta', email: 'aarav.mehta@example.com', phone: '+91 98222 33445', amt: 199, gw: 'razorpay', env: 'test', status: 'paid', del: 'delivered', daysAgo: 5 },
      { id: 'ord-1003', num: 'FK-2026-1003', prodId: 'prod-youtube-mastery', prodName: 'YouTube Creator Mastery Course', cust: 'Neha Verma', email: 'neha.verma@example.com', phone: '+91 98333 44556', amt: 99, gw: 'cashfree', env: 'test', status: 'paid', del: 'delivered', daysAgo: 4 },
      { id: 'ord-1004', num: 'FK-2026-1004', prodId: 'prod-gaming-pro-pack', prodName: 'Pro Streamer OBS Overlay & SFX Pack', cust: 'Rohan Gupta', email: 'rohan.gupta@example.com', phone: '+91 98444 55667', amt: 299, gw: 'razorpay', env: 'test', status: 'paid', del: 'delivered', daysAgo: 2 },
      { id: 'ord-1005', num: 'FK-2026-1005', prodId: 'prod-ai-prompts', prodName: '500+ Creator AI Prompts & Canva Kit', cust: 'Vikram Singh', email: 'vikram@example.com', phone: '+91 98555 66778', amt: 149, gw: 'razorpay', env: 'test', status: 'pending', del: 'pending', daysAgo: 1 },
      { id: 'ord-1006', num: 'FK-2026-1006', prodId: 'prod-youtube-mastery', prodName: 'YouTube Creator Mastery Course', cust: 'Ananya Joshi', email: 'ananya@example.com', phone: '+91 98666 77889', amt: 99, gw: 'cashfree', env: 'test', status: 'failed', del: 'pending', daysAgo: 0 }
    ];

    const insertOrder = db.prepare(
      `INSERT INTO orders (id, order_number, product_id, product_name, customer_name, customer_email, customer_phone, amount, discount_amount, coupon_code, currency, gateway, gateway_order_id, gateway_payment_id, environment, status, delivery_status, download_token, metadata, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, '', 'INR', ?, ?, ?, ?, ?, ?, ?, '{}', ?, ?)`
    );

    for (const o of sampleOrders) {
      const ts = new Date(Date.now() - o.daysAgo * 86400000).toISOString();
      const token = o.status === 'paid' ? `dl_${o.id}_sample` : '';
      insertOrder.run(
        o.id,
        o.num,
        o.prodId,
        o.prodName,
        o.cust,
        o.email,
        o.phone,
        o.amt,
        o.gw,
        `gw_${o.id}`,
        o.status === 'paid' ? `pay_${o.id}` : '',
        o.env,
        o.status,
        o.del,
        token,
        ts,
        ts
      );
      if (token) {
        db.prepare(
          `INSERT OR IGNORE INTO download_permissions (token, order_id, product_id, customer_email, delivery_method, file_path, downloads_used, download_limit, expires_at, revoked, created_at)
           VALUES (?, ?, ?, ?, 'protected_file', 'YouTube-Creator-Mastery-Bundle.pdf', 1, 5, ?, 0, ?)`
        ).run(token, o.id, o.prodId, o.email, new Date(Date.now() + 30 * 86400000).toISOString(), ts);
      }
    }
  }

  // 5. Seed visitor analytics events if empty
  const evCount = (db.prepare('SELECT COUNT(*) as c FROM analytics_events').get() as { c: number }).c;
  if (evCount === 0) {
    const insEv = db.prepare(
      `INSERT INTO analytics_events (id, event_name, page_slug, product_id, button_id, source, device, amount, session_id, created_at)
       VALUES (?, ?, 'home', 'prod-youtube-mastery', '', ?, ?, ?, ?, ?)`
    );
    const sources = ['google', 'instagram', 'youtube', 'direct'];
    const devices = ['mobile', 'desktop', 'tablet'];
    for (let i = 0; i < 48; i++) {
      const daysAgo = i % 7;
      const ts = new Date(Date.now() - daysAgo * 86400000).toISOString();
      insEv.run(`ev_pv_${i}`, 'PageView', sources[i % sources.length], devices[i % devices.length], 0, `sess_pub_${i}`, ts);
      if (i % 3 === 0) {
        insEv.run(`ev_bc_${i}`, 'BuyNowClick', sources[i % sources.length], devices[i % devices.length], 99, `sess_pub_${i}`, ts);
      }
    }
  }
}
