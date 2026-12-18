import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { CONFIG } from '../config.js';
import { db, getDoc, writeAuditLog } from '../db/sqlite.js';

export interface SecurityPolicyConfig {
  sessionTimeoutMinutes: number;
  autoSessionExpiry: boolean;
  failedLoginMaxAttempts: number;
  failedLoginLockoutMinutes: number;
  rateLimitEnabled: boolean;
  rateLimitMaxRequests: number;
  minPasswordLength: number;
  requireUppercase: boolean;
  requireNumberOrSymbol: boolean;
  strictUploadProtection: boolean;
  maxUploadSizeMb: number;
  reauthWindowMinutes: number;
  alertOnNewLogin: boolean;
  alertOnFailedAttempts: boolean;
  alertOnSecretChange: boolean;
}

export const DEFAULT_SECURITY_POLICY: SecurityPolicyConfig = {
  sessionTimeoutMinutes: 10080,
  autoSessionExpiry: true,
  failedLoginMaxAttempts: 5,
  failedLoginLockoutMinutes: 15,
  rateLimitEnabled: true,
  rateLimitMaxRequests: 15,
  minPasswordLength: 8,
  requireUppercase: false,
  requireNumberOrSymbol: false,
  strictUploadProtection: true,
  maxUploadSizeMb: 50,
  reauthWindowMinutes: 30,
  alertOnNewLogin: true,
  alertOnFailedAttempts: true,
  alertOnSecretChange: true
};

export function getSecurityPolicy(): SecurityPolicyConfig {
  const settings = getDoc<Record<string, any>>('websiteSettings', 'general') || {};
  return { ...DEFAULT_SECURITY_POLICY, ...(settings.security || {}) };
}

export function hashRecoveryCode(code: string): string {
  return crypto.createHash('sha256').update(code.trim().toUpperCase()).digest('hex');
}

export function validatePasswordAgainstPolicy(password: string): string | null {
  const policy = getSecurityPolicy();
  const minLen = Math.max(6, Number(policy.minPasswordLength || 8));
  if (!password || password.length < minLen) {
    return `Password must be at least ${minLen} characters long.`;
  }
  if (policy.requireUppercase && !/[A-Z]/.test(password)) {
    return 'Password policy requires at least 1 uppercase letter.';
  }
  if (policy.requireNumberOrSymbol && !/[0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(password)) {
    return 'Password policy requires at least 1 number or special character.';
  }
  return null;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'staff';
  permissions: string[];
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  avatarUrl: string;
  mobile: string;
  recoveryEmail: string;
  preferredLanguage: string;
  notificationPrefs: {
    orderAlerts: boolean;
    failedPaymentAlerts: boolean;
    weeklySummary: boolean;
    lowDownloadAlerts: boolean;
  };
  active: boolean;
}

export interface AuthedRequest extends Request {
  admin?: AdminUser;
  sessionId?: string;
  sessionLastVerifiedAt?: string;
}

const SESSION_COOKIE = 'framekit_session';
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expected] = storedHash.split(':');
  if (!salt || !expected) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expected, 'hex');
  if (actual.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actual, expectedBuf);
}

export function generateTotpSecret(): string {
  const bytes = crypto.randomBytes(20);
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(secret: string): Buffer {
  const cleaned = secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function generateTotpCode(secret: string, counterOffset = 0): string {
  const key = decodeBase32(secret);
  const counter = Math.floor(Date.now() / 1000 / 30) + counterOffset;
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code = ((hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).toString().padStart(6, '0');
  return code;
}

export function verifyTotpCode(secret: string, code: string): boolean {
  const normalized = (code || '').trim();
  if (!/^\d{6}$/.test(normalized)) return false;
  for (const offset of [-1, 0, 1]) {
    if (generateTotpCode(secret, offset) === normalized) return true;
  }
  return false;
}

function hashToken(rawToken: string): string {
  return crypto.createHmac('sha256', CONFIG.sessionSecret).update(rawToken).digest('hex');
}

export function createSession(adminId: string, req: Request): { rawToken: string; sessionId: string; expiresAt: string } {
  const policy = getSecurityPolicy();
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(rawToken);
  const sessionId = `sess_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
  const now = new Date();
  const timeoutMins = policy.autoSessionExpiry === false ? 30 * 24 * 60 : Math.max(5, Number(policy.sessionTimeoutMinutes || 10080));
  const expires = new Date(now.getTime() + timeoutMins * 60 * 1000);
  const ip = req.ip || req.socket.remoteAddress || '';
  const ua = String(req.headers['user-agent'] || '').slice(0, 240);

  db.prepare(
    `INSERT INTO admin_sessions (id, admin_id, token_hash, user_agent, ip_address, last_verified_at, expires_at, created_at, revoked)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`
  ).run(sessionId, adminId, tokenHash, ua, ip, now.toISOString(), expires.toISOString(), now.toISOString());

  return { rawToken, sessionId, expiresAt: expires.toISOString() };
}

export function setSessionCookie(res: Response, rawToken: string): void {
  res.cookie(SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: CONFIG.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}

export function extractBearerOrCookie(req: Request): string | null {
  const cookieToken = req.cookies?.[SESSION_COOKIE];
  if (typeof cookieToken === 'string' && cookieToken.length > 10) return cookieToken;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const rawToken = extractBearerOrCookie(req);
  if (!rawToken) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const tokenHash = hashToken(rawToken);
  const row = db
    .prepare(
      `SELECT s.id as session_id, s.last_verified_at, s.expires_at, s.revoked,
              a.id, a.email, a.name, a.role, a.permissions, a.email_verified, a.two_factor_enabled, a.avatar_url,
              a.mobile, a.recovery_email, a.preferred_language, a.notification_prefs, a.active
       FROM admin_sessions s
       JOIN admins a ON a.id = s.admin_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | {
        session_id: string;
        last_verified_at: string;
        expires_at: string;
        revoked: number;
        id: string;
        email: string;
        name: string;
        role: 'owner' | 'staff';
        permissions: string;
        email_verified: number;
        two_factor_enabled: number;
        avatar_url: string;
        mobile: string;
        recovery_email: string;
        preferred_language: string;
        notification_prefs: string;
        active: number;
      }
    | undefined;

  const policy = getSecurityPolicy();
  if (
    !row ||
    row.revoked === 1 ||
    row.active !== 1 ||
    (policy.autoSessionExpiry !== false && new Date(row.expires_at).getTime() < Date.now())
  ) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }

  let parsedPrefs = { orderAlerts: true, failedPaymentAlerts: true, weeklySummary: true, lowDownloadAlerts: true };
  try {
    if (row.notification_prefs) parsedPrefs = { ...parsedPrefs, ...JSON.parse(row.notification_prefs) };
  } catch {
    // fallback defaults
  }

  req.admin = {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    permissions: JSON.parse(row.permissions || '[]'),
    emailVerified: row.email_verified === 1,
    twoFactorEnabled: row.two_factor_enabled === 1,
    avatarUrl: row.avatar_url || '',
    mobile: row.mobile || '',
    recoveryEmail: row.recovery_email || '',
    preferredLanguage: row.preferred_language || 'hi-en',
    notificationPrefs: parsedPrefs,
    active: row.active === 1
  };
  req.sessionId = row.session_id;
  req.sessionLastVerifiedAt = row.last_verified_at;
  next();
}

export function requireOwner(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.admin || req.admin.role !== 'owner') {
    res.status(403).json({ error: 'Owner authorization required' });
    return;
  }
  next();
}

export function requirePermission(permission: string) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.admin) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (req.admin.role === 'owner' || req.admin.permissions.includes('*') || req.admin.permissions.includes(permission)) {
      next();
      return;
    }
    res.status(403).json({ error: `Missing permission: ${permission}` });
  };
}

export function requireRecentAuth(maxAgeMinutes = 30) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.sessionLastVerifiedAt) {
      res.status(401).json({ error: 'Recent authentication required' });
      return;
    }
    const configuredWindow = Math.max(1, Number(getSecurityPolicy().reauthWindowMinutes || maxAgeMinutes));
    const ageMs = Date.now() - new Date(req.sessionLastVerifiedAt).getTime();
    if (ageMs > configuredWindow * 60 * 1000) {
      res.status(428).json({
        error: 'Recent password re-verification required before changing sensitive credentials',
        code: 'RECENT_AUTH_REQUIRED'
      });
      return;
    }
    next();
  };
}

// Simple sliding-window in-memory rate limiter for auth & public checkout endpoints
const buckets = new Map<string, number[]>();

export function rateLimit(keyPrefix: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const policy = getSecurityPolicy();
    if (policy.rateLimitEnabled === false) {
      next();
      return;
    }
    const effectiveMax = keyPrefix.startsWith('auth_')
      ? Math.max(3, Number(policy.rateLimitMaxRequests || maxRequests))
      : maxRequests;
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const list = (buckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (list.length >= effectiveMax) {
      writeAuditLog('system', 'rate_limit_blocked', 'security', { keyPrefix, ip }, ip);
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    list.push(now);
    buckets.set(key, list);
    next();
  };
}
