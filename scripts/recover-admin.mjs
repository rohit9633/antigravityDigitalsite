#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const args = {};
  for (const item of argv) {
    if (!item.startsWith('--')) continue;
    const eqIdx = item.indexOf('=');
    if (eqIdx === -1) {
      args[item.slice(2)] = true;
    } else {
      args[item.slice(2, eqIdx)] = item.slice(eqIdx + 1);
    }
  }
  return args;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function resolveDbPath(customDataDir) {
  const candidates = [];
  if (customDataDir) {
    candidates.push(path.resolve(String(customDataDir), 'framekit.sqlite'));
  }
  if (process.env.DATA_DIR) {
    candidates.push(path.resolve(process.env.DATA_DIR, 'framekit.sqlite'));
  }
  candidates.push(
    path.resolve(projectRoot, 'backend', 'data', 'framekit.sqlite'),
    path.resolve(projectRoot, 'data', 'framekit.sqlite'),
    path.resolve(projectRoot, 'backend', 'dist', 'data', 'framekit.sqlite')
  );
  return candidates.find((p) => fs.existsSync(p)) || null;
}

function printAdmins(admins) {
  console.log('\nRegistered Admin Accounts:');
  for (const a of admins) {
    console.log(
      ` - [${a.role}] ${a.email} (Name: ${a.name}, 2FA: ${a.two_factor_enabled ? 'ON' : 'OFF'}, Active: ${a.active ? 'YES' : 'NO'})`
    );
  }
  console.log('');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const dbPath = resolveDbPath(args['data-dir']);

  if (!dbPath) {
    console.error('❌ Database file (framekit.sqlite) not found.');
    console.error('   Start the backend server once (npm run dev) or pass --data-dir=<path>.');
    process.exit(1);
  }

  const db = new DatabaseSync(dbPath);
  const admins = db
    .prepare('SELECT id, email, name, role, two_factor_enabled, active, updated_at FROM admins ORDER BY role DESC, created_at ASC')
    .all();

  if (admins.length === 0) {
    console.log('⚠️ No admin accounts exist yet.');
    console.log('   Open /RoyalAdminLogin in your browser to create the first owner account.');
    process.exit(0);
  }

  console.log('=== Admin Royal / Framekit Emergency Recovery CLI ===');
  console.log(`Database: ${dbPath}`);
  printAdmins(admins);

  if (args.list) {
    process.exit(0);
  }

  const hasNonInteractiveAction = Boolean(args.password || args['new-email'] || args['reset-2fa']);
  let targetEmail = typeof args.email === 'string' ? args.email.trim().toLowerCase() : admins[0].email;
  let newEmail = typeof args['new-email'] === 'string' ? args['new-email'].trim().toLowerCase() : '';
  let newPassword = typeof args.password === 'string' ? args.password : '';
  let reset2fa = Boolean(args['reset-2fa']);

  if (!hasNonInteractiveAction) {
    const rl = readline.createInterface({ input, output });
    try {
      const emailInput = await rl.question(`Enter admin email to recover [${targetEmail}]: `);
      if (emailInput.trim()) targetEmail = emailInput.trim().toLowerCase();

      const nextEmailInput = await rl.question('New login email (press Enter to keep current): ');
      if (nextEmailInput.trim()) newEmail = nextEmailInput.trim().toLowerCase();

      const nextPasswordInput = await rl.question('New password (min 8 chars, press Enter to skip password change): ');
      if (nextPasswordInput) newPassword = nextPasswordInput;

      const reset2faInput = await rl.question('Disable 2FA & clear Authenticator secret? (y/N): ');
      reset2fa = reset2faInput.trim().toLowerCase() === 'y' || reset2faInput.trim().toLowerCase() === 'yes';
    } finally {
      rl.close();
    }
  }

  const admin = admins.find((a) => a.email.toLowerCase() === targetEmail);
  if (!admin) {
    console.error(`❌ Admin account not found for email: ${targetEmail}`);
    process.exit(1);
  }

  if (newPassword && newPassword.length < 8) {
    console.error('❌ Password must be at least 8 characters long.');
    process.exit(1);
  }

  if (newEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
    console.error('❌ Invalid new email format.');
    process.exit(1);
  }

  if (!newEmail && !newPassword && !reset2fa) {
    console.log('ℹ️ Nothing changed (no new email, password, or 2FA reset provided).');
    process.exit(0);
  }

  const now = new Date().toISOString();
  const nextEmailFinal = newEmail || admin.email;

  if (newPassword) {
    const hash = hashPassword(newPassword);
    db.prepare('UPDATE admins SET email = ?, password_hash = ?, active = 1, updated_at = ? WHERE id = ?').run(
      nextEmailFinal,
      hash,
      now,
      admin.id
    );
  } else {
    db.prepare('UPDATE admins SET email = ?, active = 1, updated_at = ? WHERE id = ?').run(nextEmailFinal, now, admin.id);
  }

  if (reset2fa) {
    db.prepare('UPDATE admins SET two_factor_enabled = 0, two_factor_secret = NULL, updated_at = ? WHERE id = ?').run(
      now,
      admin.id
    );
  }

  // Revoke all old active sessions so stolen/stale sessions cannot stay logged in
  db.prepare('UPDATE admin_sessions SET revoked = 1 WHERE admin_id = ?').run(admin.id);

  // Record recovery event in audit_logs if table exists
  try {
    db.prepare(
      'INSERT INTO audit_logs (id, actor_id, action, target_type, details, ip_address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      crypto.randomUUID(),
      admin.id,
      'admin_cli_recovery',
      'auth',
      JSON.stringify({
        previousEmail: admin.email,
        newEmail: nextEmailFinal,
        passwordChanged: Boolean(newPassword),
        twoFactorReset: reset2fa
      }),
      '127.0.0.1-cli',
      now
    );
  } catch {
    // Ignore if audit_logs schema differs
  }

  console.log('\n✅ Admin account recovery completed successfully!');
  console.log(`   Login URL: /RoyalAdminLogin`);
  console.log(`   Email: ${nextEmailFinal}`);
  if (newPassword) console.log('   Password: Updated securely (scrypt hash)');
  if (reset2fa) console.log('   2FA: Disabled (you can re-enable it in Settings > Security)');
  console.log('   Note: All older sessions were logged out. If your IP was locked by rate-limiting, wait 15 minutes or restart the backend server.\n');
}

main().catch((err) => {
  console.error('❌ Recovery failed:', err?.message || err);
  process.exit(1);
});
