import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { CONFIG } from '../config.js';
import { db, writeAuditLog } from '../db/sqlite.js';
import {
  clearSessionCookie,
  createSession,
  generateTotpSecret,
  hashPassword,
  rateLimit,
  requireAuth,
  requireOwner,
  setSessionCookie,
  verifyPassword,
  verifyTotpCode,
  type AuthedRequest
} from '../security/auth.js';

export const authRouter = Router();

authRouter.get('/bootstrap-status', (_req, res) => {
  const owner = db.prepare('SELECT email, password_hash FROM admins WHERE email = ?').get(CONFIG.ownerEmail) as
    | { email: string; password_hash: string | null }
    | undefined;
  res.json({
    needsOwnerSetup: !owner?.password_hash,
    ownerEmail: CONFIG.ownerEmail
  });
});

authRouter.post('/setup-owner', rateLimit('auth_setup', 10, 15 * 60 * 1000), (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    name: z.string().min(2).max(80).default('Rohit Kumar'),
    password: z.string().min(8).max(128)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email and password (minimum 8 characters) required.' });
    return;
  }

  const email = parsed.data.email.toLowerCase().trim();
  if (email !== CONFIG.ownerEmail) {
    res.status(403).json({ error: 'Only the configured owner email can complete initial setup.' });
    return;
  }

  const owner = db.prepare('SELECT id, password_hash FROM admins WHERE email = ?').get(email) as
    | { id: string; password_hash: string | null }
    | undefined;

  if (!owner) {
    res.status(404).json({ error: 'Owner record not initialized.' });
    return;
  }
  if (owner.password_hash) {
    res.status(409).json({ error: 'Owner password is already configured. Please login.' });
    return;
  }

  const passwordHash = hashPassword(parsed.data.password);
  db.prepare('UPDATE admins SET name = ?, password_hash = ?, updated_at = ? WHERE id = ?').run(
    parsed.data.name,
    passwordHash,
    new Date().toISOString(),
    owner.id
  );

  const session = createSession(owner.id, req);
  setSessionCookie(res, session.rawToken);
  writeAuditLog(email, 'owner_initial_setup', 'admins', {}, req.ip || '');
  res.json({ ok: true, message: 'Owner account activated.' });
});

authRouter.post('/login', rateLimit('auth_login', 15, 15 * 60 * 1000), (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
    totpCode: z.string().optional()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const email = parsed.data.email.toLowerCase().trim();
  const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email) as
    | {
        id: string;
        email: string;
        name: string;
        role: 'owner' | 'staff';
        permissions: string;
        password_hash: string | null;
        two_factor_enabled: number;
        two_factor_secret: string | null;
        avatar_url: string;
        active: number;
      }
    | undefined;

  if (!admin || !admin.active || !admin.password_hash || !verifyPassword(parsed.data.password, admin.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (admin.two_factor_enabled === 1 && admin.two_factor_secret) {
    if (!parsed.data.totpCode) {
      res.status(200).json({ requires2FA: true });
      return;
    }
    if (!verifyTotpCode(admin.two_factor_secret, parsed.data.totpCode)) {
      res.status(401).json({ error: 'Invalid two-factor authentication code.' });
      return;
    }
  }

  const session = createSession(admin.id, req);
  setSessionCookie(res, session.rawToken);
  writeAuditLog(admin.email, 'admin_login', 'admin_sessions', { sessionId: session.sessionId }, req.ip || '');

  res.json({
    ok: true,
    admin: {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      permissions: JSON.parse(admin.permissions || '[]'),
      twoFactorEnabled: admin.two_factor_enabled === 1,
      avatarUrl: admin.avatar_url
    }
  });
});

authRouter.post('/reverify', requireAuth, (req: AuthedRequest, res) => {
  const password = String(req.body?.password || '');
  const row = db.prepare('SELECT password_hash FROM admins WHERE id = ?').get(req.admin!.id) as
    | { password_hash: string | null }
    | undefined;
  if (!row?.password_hash || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Password verification failed.' });
    return;
  }
  db.prepare('UPDATE admin_sessions SET last_verified_at = ? WHERE id = ?').run(new Date().toISOString(), req.sessionId!);
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ admin: req.admin, sessionLastVerifiedAt: req.sessionLastVerifiedAt });
});

authRouter.post('/logout', requireAuth, (req: AuthedRequest, res) => {
  if (req.sessionId) {
    db.prepare('UPDATE admin_sessions SET revoked = 1 WHERE id = ?').run(req.sessionId);
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

authRouter.post('/logout-all', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('UPDATE admin_sessions SET revoked = 1 WHERE admin_id = ?').run(req.admin!.id);
  clearSessionCookie(res);
  writeAuditLog(req.admin!.email, 'logout_all_devices', 'admin_sessions', {}, req.ip || '');
  res.json({ ok: true });
});

authRouter.get('/sessions', requireAuth, (req: AuthedRequest, res) => {
  const sessions = db
    .prepare(
      'SELECT id, user_agent, ip_address, last_verified_at, expires_at, created_at, revoked FROM admin_sessions WHERE admin_id = ? ORDER BY created_at DESC LIMIT 20'
    )
    .all(req.admin!.id) as Array<{ id: string; user_agent: string; ip_address: string; created_at: string; revoked: number }>;
  const history = db
    .prepare('SELECT id, action, ip_address, created_at FROM audit_logs WHERE actor_email = ? ORDER BY created_at DESC LIMIT 20')
    .all(req.admin!.email);
  const lastLogin = sessions[0] || null;
  res.json({ sessions, currentSessionId: req.sessionId, loginHistory: history, lastLogin });
});

authRouter.delete('/sessions/:id', requireAuth, (req: AuthedRequest, res) => {
  const sessId = String(req.params.id);
  db.prepare('UPDATE admin_sessions SET revoked = 1 WHERE id = ? AND admin_id = ?').run(sessId, req.admin!.id);
  writeAuditLog(req.admin!.email, 'session_revoked', 'admin_sessions', { sessionId: sessId }, req.ip || '');
  res.json({ ok: true });
});

authRouter.put('/profile', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    name: z.string().min(2).max(80),
    email: z.string().email(),
    avatarUrl: z.string().max(500).optional(),
    mobile: z.string().max(30).optional(),
    recoveryEmail: z.string().email().or(z.literal('')).optional(),
    preferredLanguage: z.enum(['en', 'hi', 'hi-en']).optional(),
    notificationPrefs: z
      .object({
        orderAlerts: z.boolean(),
        failedPaymentAlerts: z.boolean(),
        weeklySummary: z.boolean(),
        lowDownloadAlerts: z.boolean()
      })
      .optional()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid name, email, and recovery email format are required.' });
    return;
  }

  const nextEmail = parsed.data.email.toLowerCase().trim();
  const conflict = db
    .prepare('SELECT id FROM admins WHERE email = ? AND id != ?')
    .get(nextEmail, req.admin!.id) as { id: string } | undefined;
  if (conflict) {
    res.status(409).json({ error: 'This email address is already in use by another account.' });
    return;
  }

  db.prepare(
    `UPDATE admins
     SET name = ?, email = ?, avatar_url = ?, mobile = ?, recovery_email = ?, preferred_language = ?, notification_prefs = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    parsed.data.name.trim(),
    nextEmail,
    parsed.data.avatarUrl ?? req.admin!.avatarUrl,
    parsed.data.mobile ?? req.admin!.mobile,
    parsed.data.recoveryEmail ?? req.admin!.recoveryEmail,
    parsed.data.preferredLanguage ?? req.admin!.preferredLanguage,
    JSON.stringify(parsed.data.notificationPrefs ?? req.admin!.notificationPrefs),
    new Date().toISOString(),
    req.admin!.id
  );
  writeAuditLog(nextEmail, 'admin_profile_updated', 'admins', { name: parsed.data.name }, req.ip || '');
  res.json({ ok: true });
});

authRouter.post('/change-password', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8).max(128)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'New password must be at least 8 characters.' });
    return;
  }

  const row = db.prepare('SELECT password_hash FROM admins WHERE id = ?').get(req.admin!.id) as { password_hash: string };
  if (!verifyPassword(parsed.data.currentPassword, row.password_hash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }

  db.prepare('UPDATE admins SET password_hash = ?, updated_at = ? WHERE id = ?').run(
    hashPassword(parsed.data.newPassword),
    new Date().toISOString(),
    req.admin!.id
  );
  writeAuditLog(req.admin!.email, 'password_changed', 'admins', {}, req.ip || '');
  res.json({ ok: true });
});

authRouter.post('/2fa/setup', requireAuth, (req: AuthedRequest, res) => {
  const secret = generateTotpSecret();
  db.prepare('UPDATE admins SET two_factor_secret = ?, updated_at = ? WHERE id = ?').run(
    secret,
    new Date().toISOString(),
    req.admin!.id
  );
  const otpAuthUrl = `otpauth://totp/Framekit:${encodeURIComponent(req.admin!.email)}?secret=${secret}&issuer=Framekit`;
  res.json({ secret, otpAuthUrl });
});

authRouter.post('/2fa/enable', requireAuth, (req: AuthedRequest, res) => {
  const code = String(req.body?.code || '');
  const row = db.prepare('SELECT two_factor_secret FROM admins WHERE id = ?').get(req.admin!.id) as { two_factor_secret: string | null };
  if (!row?.two_factor_secret || !verifyTotpCode(row.two_factor_secret, code)) {
    res.status(400).json({ error: 'Invalid 6-digit TOTP code.' });
    return;
  }
  db.prepare('UPDATE admins SET two_factor_enabled = 1, updated_at = ? WHERE id = ?').run(
    new Date().toISOString(),
    req.admin!.id
  );
  writeAuditLog(req.admin!.email, '2fa_enabled', 'admins', {}, req.ip || '');
  res.json({ ok: true });
});

authRouter.post('/2fa/disable', requireAuth, (req: AuthedRequest, res) => {
  const password = String(req.body?.password || '');
  const row = db.prepare('SELECT password_hash FROM admins WHERE id = ?').get(req.admin!.id) as { password_hash: string };
  if (!verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Password verification failed.' });
    return;
  }
  db.prepare('UPDATE admins SET two_factor_enabled = 0, two_factor_secret = NULL, updated_at = ? WHERE id = ?').run(
    new Date().toISOString(),
    req.admin!.id
  );
  writeAuditLog(req.admin!.email, '2fa_disabled', 'admins', {}, req.ip || '');
  res.json({ ok: true });
});

// Staff management (Owner-only)
authRouter.get('/staff', requireAuth, requireOwner, (_req, res) => {
  const staff = db
    .prepare('SELECT id, email, name, role, permissions, active, two_factor_enabled, created_at FROM admins ORDER BY created_at ASC')
    .all()
    .map((r: Record<string, unknown>) => ({
      ...r,
      permissions: JSON.parse(String(r.permissions || '[]'))
    }));
  res.json({ staff });
});

authRouter.post('/staff', requireAuth, requireOwner, (req: AuthedRequest, res) => {
  const schema = z.object({
    email: z.string().email(),
    name: z.string().min(2),
    password: z.string().min(8),
    permissions: z.array(z.string()).default(['orders', 'products', 'reviews'])
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid staff details.' });
    return;
  }
  const email = parsed.data.email.toLowerCase().trim();
  const id = `staff_${crypto.randomBytes(5).toString('hex')}`;
  const now = new Date().toISOString();
  try {
    db.prepare(
      `INSERT INTO admins (id, email, name, role, permissions, password_hash, email_verified, two_factor_enabled, active, created_at, updated_at)
       VALUES (?, ?, ?, 'staff', ?, ?, 1, 0, 1, ?, ?)`
    ).run(id, email, parsed.data.name, JSON.stringify(parsed.data.permissions), hashPassword(parsed.data.password), now, now);
    writeAuditLog(req.admin!.email, 'staff_created', 'admins', { staffEmail: email }, req.ip || '');
    res.json({ ok: true, id });
  } catch {
    res.status(409).json({ error: 'An admin or staff member with this email already exists.' });
  }
});

authRouter.delete('/staff/:id', requireAuth, requireOwner, (req: AuthedRequest, res) => {
  const staffId = String(req.params.id);
  const target = db.prepare('SELECT role, email FROM admins WHERE id = ?').get(staffId) as
    | { role: string; email: string }
    | undefined;
  if (!target) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  if (target.role === 'owner') {
    res.status(403).json({ error: 'Primary owner account cannot be deleted.' });
    return;
  }
  db.prepare('DELETE FROM admins WHERE id = ?').run(staffId);
  db.prepare('UPDATE admin_sessions SET revoked = 1 WHERE admin_id = ?').run(staffId);
  writeAuditLog(req.admin!.email, 'staff_deleted', 'admins', { deletedEmail: target.email }, req.ip || '');
  res.json({ ok: true });
});
