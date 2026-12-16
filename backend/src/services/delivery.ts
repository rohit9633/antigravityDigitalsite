import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import type { ProductItem } from '../../../shared/types.js';
import { CONFIG } from '../config.js';
import { db, getDoc, listDocs, setDoc } from '../db/sqlite.js';

interface WebsiteGeneralSettings {
  storeName: string;
  contactEmail: string;
  communication?: {
    productDeliveryEmailEnabled?: boolean;
    emailTemplates?: {
      deliverySubject?: string;
      deliveryBody?: string;
    };
  };
}

export async function sendDeliveryEmail(params: {
  toEmail: string;
  customerName: string;
  productName: string;
  orderNumber: string;
  downloadUrl: string;
}): Promise<void> {
  const settings = getDoc<WebsiteGeneralSettings>('websiteSettings', 'general');
  const subjTemplate = settings?.communication?.emailTemplates?.deliverySubject || 'Your Digital Product is Ready: {{productName}}';
  const bodyTemplate =
    settings?.communication?.emailTemplates?.deliveryBody ||
    'Hi {{customerName}},\n\nThank you for purchasing {{productName}} (Order {{orderNumber}}).\nDownload securely here: {{downloadUrl}}';

  const replaceVars = (str: string) =>
    str
      .replace(/\{\{customerName\}\}/g, params.customerName)
      .replace(/\{\{productName\}\}/g, params.productName)
      .replace(/\{\{orderNumber\}\}/g, params.orderNumber)
      .replace(/\{\{downloadUrl\}\}/g, params.downloadUrl);

  const subject = replaceVars(subjTemplate);
  const textBody = replaceVars(bodyTemplate);
  const htmlBody = `<div style="font-family:Inter,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #E2E8F0;border-radius:12px;">
    <h2 style="color:#0F1028;margin-top:0;">${subject}</h2>
    <p style="color:#475569;white-space:pre-line;">${textBody}</p>
    <a href="${params.downloadUrl}" style="display:inline-block;margin-top:16px;padding:12px 22px;background:#6722DD;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">Download Now</a>
  </div>`;

  const outboxId = `mail_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  let status = 'queued_local_outbox';
  let errorMsg = '';

  if (CONFIG.smtp.host && CONFIG.smtp.user && CONFIG.smtp.pass) {
    try {
      const transporter = nodemailer.createTransport({
        host: CONFIG.smtp.host,
        port: CONFIG.smtp.port,
        secure: CONFIG.smtp.port === 465,
        auth: { user: CONFIG.smtp.user, pass: CONFIG.smtp.pass }
      });
      await transporter.sendMail({
        from: CONFIG.smtp.from,
        to: params.toEmail,
        subject,
        text: textBody,
        html: htmlBody
      });
      status = 'sent';
    } catch (err) {
      status = 'failed';
      errorMsg = err instanceof Error ? err.message : 'SMTP error';
    }
  }

  db.prepare(
    `INSERT INTO email_outbox (id, to_email, subject, html_body, status, error, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(outboxId, params.toEmail, subject, htmlBody, status, errorMsg, new Date().toISOString());
}

async function grantGoogleDriveAccess(fileId: string, buyerEmail: string): Promise<{ granted: boolean; message: string }> {
  if (!CONFIG.googleDrive.clientEmail || !CONFIG.googleDrive.privateKey || !fileId) {
    return { granted: false, message: 'Google Drive service account credentials not configured.' };
  }
  try {
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const claim = Buffer.from(
      JSON.stringify({
        iss: CONFIG.googleDrive.clientEmail,
        scope: 'https://www.googleapis.com/auth/drive',
        aud: 'https://oauth2.googleapis.com/token',
        exp: now + 3600,
        iat: now
      })
    ).toString('base64url');
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(`${header}.${claim}`);
    const signature = signer.sign(CONFIG.googleDrive.privateKey.replace(/\\n/g, '\n'), 'base64url');
    const jwt = `${header}.${claim}.${signature}`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${encodeURIComponent(jwt)}`
    });
    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return { granted: false, message: 'Google OAuth token exchange failed.' };
    }

    const permRes = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/permissions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokenJson.access_token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ role: 'reader', type: 'user', emailAddress: buyerEmail })
    });
    if (!permRes.ok) {
      return { granted: false, message: `Google Drive API returned HTTP ${permRes.status}` };
    }
    return { granted: true, message: 'Private Google Drive reader permission granted.' };
  } catch (err) {
    return { granted: false, message: err instanceof Error ? err.message : 'Google Drive error' };
  }
}

export async function fulfillOrderDelivery(orderId: string, gatewayPaymentId: string): Promise<{ token: string; deliveryStatus: string }> {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as
    | {
        id: string;
        order_number: string;
        product_id: string;
        product_name: string;
        customer_name: string;
        customer_email: string;
        customer_phone: string;
        amount: number;
      }
    | undefined;
  if (!order) throw new Error('Order not found');

  const product = getDoc<ProductItem>('products', order.product_id);
  const token = `dl_${crypto.randomBytes(18).toString('base64url')}`;
  const now = new Date();
  const expiryHours = product?.downloadExpiryHours || 168;
  const expiresAt = new Date(now.getTime() + expiryHours * 3600 * 1000).toISOString();
  const method = product?.deliveryMethod || 'protected_file';

  let deliveryStatus = 'delivered';
  if (method === 'google_drive' && product?.googleDriveFileId) {
    const driveResult = await grantGoogleDriveAccess(product.googleDriveFileId, order.customer_email);
    if (!driveResult.granted) {
      deliveryStatus = 'pending';
    }
  }

  db.prepare(
    `INSERT INTO download_permissions (token, order_id, product_id, customer_email, delivery_method, file_path, google_drive_file_id, downloads_used, download_limit, expires_at, revoked, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?)`
  ).run(
    token,
    order.id,
    order.product_id,
    order.customer_email,
    method,
    product?.deliveryFileName || 'YouTube-Creator-Mastery-Bundle.pdf',
    product?.googleDriveFileId || '',
    product?.downloadLimit || 5,
    expiresAt,
    now.toISOString()
  );

  db.prepare(
    `UPDATE orders SET status = 'paid', gateway_payment_id = ?, delivery_status = ?, download_token = ?, updated_at = ? WHERE id = ?`
  ).run(gatewayPaymentId, deliveryStatus, token, now.toISOString(), order.id);

  // Upsert customer record automatically
  const customers = listDocs<{
    id: string;
    name: string;
    email: string;
    phone: string;
    avatarUrl: string;
    ordersCount: number;
    totalSpend: number;
    city: string;
  }>('customers');
  const existingCustomer = customers.find((c) => c.email.toLowerCase() === order.customer_email.toLowerCase());
  if (existingCustomer) {
    existingCustomer.ordersCount += 1;
    existingCustomer.totalSpend += order.amount;
    setDoc('customers', existingCustomer.id, existingCustomer);
  } else {
    const cid = `cust_${Date.now()}`;
    setDoc('customers', cid, {
      id: cid,
      name: order.customer_name,
      email: order.customer_email,
      phone: order.customer_phone || '',
      avatarUrl: '',
      ordersCount: 1,
      totalSpend: order.amount,
      city: 'India'
    });
  }

  const downloadUrl = `${CONFIG.frontendUrl}/download/${token}`;
  await sendDeliveryEmail({
    toEmail: order.customer_email,
    customerName: order.customer_name,
    productName: order.product_name,
    orderNumber: order.order_number,
    downloadUrl
  });

  return { token, deliveryStatus };
}
