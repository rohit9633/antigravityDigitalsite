import path from 'node:path';

export function validateHttpUrl(input: string): { valid: boolean; normalized: string; error?: string } {
  let raw = (input || '').trim();
  if (!raw) return { valid: false, normalized: '', error: 'URL is required' };
  // Auto-prepend https:// when user types bare domain like www.google.com or google.com/form
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw) && !raw.startsWith('/') && raw.includes('.') && !/\s/.test(raw)) {
    raw = `https://${raw}`;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, normalized: '', error: 'Only HTTP/HTTPS URLs are permitted' };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, normalized: '', error: 'Invalid URL format' };
  }
}

export function sanitizeFilename(name: string): string {
  return path.basename(name).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 140) || 'file';
}

export function isSafeZipEntryPath(entryName: string): boolean {
  if (!entryName || entryName.startsWith('/') || entryName.startsWith('\\')) return false;
  if (entryName.includes('\0')) return false;
  const normalized = path.posix.normalize(entryName.replace(/\\/g, '/'));
  if (normalized.startsWith('..') || normalized.includes('/../')) return false;
  return true;
}

export function sanitizeUploadedHtml(html: string): { cleanHtml: string; warnings: string[] } {
  const warnings: string[] = [];
  let clean = html;

  if (/<script[\s>]/i.test(clean)) {
    warnings.push('Inline/external <script> tags were stripped for Admin Panel & preview security.');
    clean = clean.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  }
  if (/\son[a-z]+\s*=/i.test(clean)) {
    warnings.push('Inline event handlers (onclick/onload/etc.) were removed.');
    clean = clean.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  }
  if (/javascript:/i.test(clean)) {
    warnings.push('javascript: protocol links were neutralized.');
    clean = clean.replace(/javascript\s*:/gi, 'blocked:');
  }
  if (/<iframe[\s>]/i.test(clean)) {
    warnings.push('Nested <iframe> tags were stripped.');
    clean = clean.replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '');
  }
  return { cleanHtml: clean, warnings };
}

export function redactSensitiveFields<T>(obj: T): T {
  const secretKeys = new Set([
    'keySecret',
    'secretKey',
    'clientSecret',
    'webhookSecret',
    'password',
    'passwordHash',
    'privateKey',
    'totpSecret',
    'token'
  ]);
  if (Array.isArray(obj)) {
    return obj.map((item) => redactSensitiveFields(item)) as unknown as T;
  }
  if (obj && typeof obj === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (secretKeys.has(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactSensitiveFields(v);
      }
    }
    return out as T;
  }
  return obj;
}
