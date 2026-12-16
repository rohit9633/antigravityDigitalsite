import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..', '..');
export const DATA_DIR = path.resolve(ROOT_DIR, process.env.DATA_DIR || 'data');
export const PUBLIC_MEDIA_DIR = path.join(DATA_DIR, 'public-media');
export const PRIVATE_PRODUCTS_DIR = path.join(DATA_DIR, 'private-products');
export const THEMES_STORAGE_DIR = path.join(DATA_DIR, 'uploaded-themes');
export const BACKUPS_DIR = path.join(DATA_DIR, 'backups');

for (const dir of [DATA_DIR, PUBLIC_MEDIA_DIR, PRIVATE_PRODUCTS_DIR, THEMES_STORAGE_DIR, BACKUPS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

function resolveOrCreateDevSecret(fileName: string, envVal?: string): string {
  if (envVal && envVal.trim().length >= 24) {
    return envVal.trim();
  }
  const secretPath = path.join(DATA_DIR, fileName);
  if (fs.existsSync(secretPath)) {
    return fs.readFileSync(secretPath, 'utf8').trim();
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(secretPath, generated, { mode: 0o600 });
  return generated;
}

export const CONFIG = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  publicBaseUrl: process.env.PUBLIC_BASE_URL || 'http://localhost:4000',
  ownerEmail: (process.env.OWNER_EMAIL || 'rohtjan4@gmail.com').toLowerCase().trim(),
  ownerBootstrapPassword: process.env.OWNER_BOOTSTRAP_PASSWORD || '',
  masterKey: resolveOrCreateDevSecret('.master.key', process.env.FRAMEKIT_MASTER_KEY),
  sessionSecret: resolveOrCreateDevSecret('.session.key', process.env.FRAMEKIT_SESSION_SECRET),
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'Framekit Store <no-reply@framekit.local>'
  },
  googleDrive: {
    clientEmail: process.env.GOOGLE_DRIVE_CLIENT_EMAIL || '',
    privateKey: process.env.GOOGLE_DRIVE_PRIVATE_KEY || ''
  }
};
