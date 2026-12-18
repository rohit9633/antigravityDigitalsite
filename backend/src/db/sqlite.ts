import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { CONFIG, DATA_DIR } from '../config.js';

const dbPath = path.join(DATA_DIR, 'framekit.sqlite');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS admins (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'owner',
    permissions TEXT NOT NULL DEFAULT '["*"]',
    password_hash TEXT,
    email_verified INTEGER NOT NULL DEFAULT 1,
    two_factor_enabled INTEGER NOT NULL DEFAULT 0,
    two_factor_secret TEXT,
    avatar_url TEXT DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_sessions (
    id TEXT PRIMARY KEY,
    admin_id TEXT NOT NULL,
    token_hash TEXT UNIQUE NOT NULL,
    user_agent TEXT DEFAULT '',
    ip_address TEXT DEFAULT '',
    last_verified_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    revoked INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS kv_docs (
    collection TEXT NOT NULL,
    id TEXT NOT NULL,
    data TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (collection, id)
  );
  CREATE INDEX IF NOT EXISTS idx_kv_collection ON kv_docs(collection);

  CREATE TABLE IF NOT EXISTS payment_secrets (
    provider TEXT PRIMARY KEY,
    environment TEXT NOT NULL DEFAULT 'test',
    encrypted_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_number TEXT UNIQUE NOT NULL,
    product_id TEXT NOT NULL,
    product_name TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT DEFAULT '',
    amount REAL NOT NULL,
    discount_amount REAL NOT NULL DEFAULT 0,
    coupon_code TEXT DEFAULT '',
    currency TEXT NOT NULL DEFAULT 'INR',
    gateway TEXT NOT NULL,
    gateway_order_id TEXT DEFAULT '',
    gateway_payment_id TEXT DEFAULT '',
    environment TEXT NOT NULL DEFAULT 'test',
    status TEXT NOT NULL,
    delivery_status TEXT NOT NULL DEFAULT 'pending',
    download_token TEXT DEFAULT '',
    metadata TEXT DEFAULT '{}',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, created_at);
  CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(customer_email);

  CREATE TABLE IF NOT EXISTS download_permissions (
    token TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    delivery_method TEXT NOT NULL,
    file_path TEXT DEFAULT '',
    google_drive_file_id TEXT DEFAULT '',
    downloads_used INTEGER NOT NULL DEFAULT 0,
    download_limit INTEGER NOT NULL DEFAULT 5,
    expires_at TEXT NOT NULL,
    revoked INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS download_logs (
    id TEXT PRIMARY KEY,
    token TEXT NOT NULL,
    order_id TEXT NOT NULL,
    ip_address TEXT DEFAULT '',
    user_agent TEXT DEFAULT '',
    downloaded_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS webhook_events (
    id TEXT PRIMARY KEY,
    provider TEXT NOT NULL,
    event_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    verified INTEGER NOT NULL DEFAULT 0,
    payload TEXT NOT NULL,
    processed_at TEXT NOT NULL,
    UNIQUE(provider, event_id)
  );

  CREATE TABLE IF NOT EXISTS analytics_events (
    id TEXT PRIMARY KEY,
    event_name TEXT NOT NULL,
    page_slug TEXT DEFAULT '',
    product_id TEXT DEFAULT '',
    button_id TEXT DEFAULT '',
    source TEXT DEFAULT 'direct',
    device TEXT DEFAULT 'desktop',
    amount REAL DEFAULT 0,
    session_id TEXT DEFAULT '',
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_analytics_created ON analytics_events(event_name, created_at);

  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    actor_email TEXT NOT NULL,
    action TEXT NOT NULL,
    resource TEXT NOT NULL,
    details TEXT DEFAULT '{}',
    ip_address TEXT DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS email_outbox (
    id TEXT PRIMARY KEY,
    to_email TEXT NOT NULL,
    subject TEXT NOT NULL,
    html_body TEXT NOT NULL,
    status TEXT NOT NULL,
    error TEXT DEFAULT '',
    created_at TEXT NOT NULL
  );
`);

// Safe idempotent migrations for Admin Profile extended fields
for (const sql of [
  "ALTER TABLE admins ADD COLUMN mobile TEXT DEFAULT ''",
  "ALTER TABLE admins ADD COLUMN recovery_email TEXT DEFAULT ''",
  "ALTER TABLE admins ADD COLUMN preferred_language TEXT DEFAULT 'hi-en'",
  `ALTER TABLE admins ADD COLUMN notification_prefs TEXT DEFAULT '{"orderAlerts":true,"failedPaymentAlerts":true,"weeklySummary":true,"lowDownloadAlerts":true}'`,
  "ALTER TABLE admins ADD COLUMN recovery_codes_json TEXT DEFAULT '[]'"
]) {
  try {
    db.exec(sql);
  } catch {
    // column already exists
  }
}

export function getDoc<T>(collection: string, id: string): T | null {
  const row = db.prepare('SELECT data FROM kv_docs WHERE collection = ? AND id = ?').get(collection, id) as
    | { data: string }
    | undefined;
  return row ? (JSON.parse(row.data) as T) : null;
}

export function setDoc<T>(collection: string, id: string, data: T): T {
  const now = new Date().toISOString();
  const existing = db.prepare('SELECT created_at FROM kv_docs WHERE collection = ? AND id = ?').get(collection, id) as
    | { created_at: string }
    | undefined;
  const createdAt = existing?.created_at || now;
  db.prepare(
    `INSERT INTO kv_docs (collection, id, data, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(collection, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
  ).run(collection, id, JSON.stringify(data), createdAt, now);
  return data;
}

export function listDocs<T>(collection: string): T[] {
  const rows = db.prepare('SELECT data FROM kv_docs WHERE collection = ? ORDER BY updated_at DESC').all(collection) as Array<{
    data: string;
  }>;
  return rows.map((r) => JSON.parse(r.data) as T);
}

export function deleteDoc(collection: string, id: string): boolean {
  const res = db.prepare('DELETE FROM kv_docs WHERE collection = ? AND id = ?').run(collection, id);
  return Number(res.changes) > 0;
}

export function writeAuditLog(actorEmail: string, action: string, resource: string, details: unknown = {}, ipAddress = ''): void {
  const id = `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  db.prepare('INSERT INTO audit_logs (id, actor_email, action, resource, details, ip_address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    id,
    actorEmail,
    action,
    resource,
    JSON.stringify(details),
    ipAddress,
    new Date().toISOString()
  );
}

export function getDatabasePath(): string {
  return dbPath;
}

export { CONFIG };
