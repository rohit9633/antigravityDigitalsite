import AdmZip from 'adm-zip';
import fs from 'node:fs';
import path from 'node:path';
import type { ThemeDefinition } from '../../../shared/types.js';
import { THEMES_STORAGE_DIR } from '../config.js';
import { getDoc, setDoc } from '../db/sqlite.js';
import { isSafeZipEntryPath, sanitizeFilename, sanitizeUploadedHtml } from '../security/sanitize.js';

const BLOCKED_EXTENSIONS = new Set(['.php', '.phtml', '.exe', '.dll', '.sh', '.bat', '.cmd', '.ps1', '.py', '.rb', '.jsp', '.asp']);

export interface ParsedThemeReport {
  themeId: string;
  name: string;
  version: string;
  author: string;
  description: string;
  detectedHeadings: string[];
  detectedDescriptions: string[];
  detectedImages: string[];
  detectedButtons: string[];
  detectedPrices: string[];
  warnings: string[];
  hasThemeJson: boolean;
  sanitizedHtml: string;
  cssContent: string;
  mappings: Record<string, string>;
}

export function processUploadedThemeZip(zipBuffer: Buffer, originalName: string): ParsedThemeReport {
  const zip = new AdmZip(zipBuffer);
  const entries = zip.getEntries();
  const warnings: string[] = [];

  if (entries.length === 0) {
    throw new Error('Uploaded ZIP file is empty.');
  }
  if (entries.length > 250) {
    throw new Error('ZIP contains too many files (max 250).');
  }

  const slugBase = sanitizeFilename(path.basename(originalName, '.zip')).toLowerCase() || `custom-${Date.now()}`;
  const themeId = `custom-${slugBase}-${Date.now().toString(36)}`;
  const extractDir = path.join(THEMES_STORAGE_DIR, themeId);
  fs.mkdirSync(extractDir, { recursive: true });

  let themeJson: Record<string, unknown> | null = null;
  let indexHtml = '';
  let cssContent = '';

  for (const entry of entries) {
    if (entry.isDirectory) continue;
    const entryName = entry.entryName.replace(/\\/g, '/');
    if (!isSafeZipEntryPath(entryName)) {
      throw new Error(`Unsafe ZIP entry path rejected: ${entryName}`);
    }
    const ext = path.extname(entryName).toLowerCase();
    if (BLOCKED_EXTENSIONS.has(ext)) {
      warnings.push(`Blocked potentially unsafe executable/server file: ${entryName}`);
      continue;
    }

    const baseName = path.basename(entryName).toLowerCase();
    const contentBuf = entry.getData();

    if (baseName === 'theme.json') {
      try {
        themeJson = JSON.parse(contentBuf.toString('utf8')) as Record<string, unknown>;
      } catch {
        warnings.push('theme.json could not be parsed as valid JSON; falling back to HTML element detection.');
      }
    } else if (baseName === 'index.html' && !indexHtml) {
      indexHtml = contentBuf.toString('utf8');
    } else if (ext === '.css') {
      cssContent += `\n/* ${entryName} */\n` + contentBuf.toString('utf8');
    } else if (ext === '.js') {
      warnings.push(`Custom script (${entryName}) was quarantined and is NOT executed inside Admin Panel.`);
    }

    // Write safe non-executable assets to isolated theme directory
    if (['.html', '.css', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.woff2', '.json'].includes(ext)) {
      const target = path.join(extractDir, entryName);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, contentBuf);
    }
  }

  if (!indexHtml) {
    throw new Error('ZIP package must contain an index.html file.');
  }

  const sanitized = sanitizeUploadedHtml(indexHtml);
  warnings.push(...sanitized.warnings);

  // Detect editable elements using lightweight regex extraction
  const matchAll = (re: RegExp, text: string) => Array.from(text.matchAll(re)).map((m) => m[1].replace(/<[^>]+>/g, '').trim()).filter(Boolean);
  const detectedHeadings = matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi, sanitized.cleanHtml).slice(0, 8);
  const detectedDescriptions = matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi, sanitized.cleanHtml).slice(0, 8);
  const detectedImages = Array.from(sanitized.cleanHtml.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)).map((m) => m[1]).slice(0, 8);
  const detectedButtons = matchAll(/<(?:button|a)[^>]*>([\s\S]*?)<\/(?:button|a)>/gi, sanitized.cleanHtml).slice(0, 10);
  const detectedPrices = Array.from(sanitized.cleanHtml.matchAll(/(?:₹|\$|INR\s?)\s?\d[\d,]*/g)).map((m) => m[0]).slice(0, 6);

  const name = String(themeJson?.name || slugBase.replace(/[-_]/g, ' '));
  const version = String(themeJson?.version || '1.0.0');
  const author = String(themeJson?.author || 'Custom Upload');
  const description = String(themeJson?.description || 'Imported custom HTML/CSS theme');

  const mappings: Record<string, string> = {
    heroHeading: detectedHeadings[0] || 'Custom Landing Heading',
    heroDescription: detectedDescriptions[0] || 'Custom Landing Description',
    buyButtonText: detectedButtons.find((b) => /buy|get|enroll|order|pay/i.test(b)) || 'Buy Now – ₹99',
    priceText: detectedPrices[0] || '₹99'
  };

  const themeDef: ThemeDefinition = {
    id: themeId,
    name,
    tagline: description,
    purpose: 'Custom imported theme package',
    active: false,
    isDefault: false,
    isCustom: true,
    version,
    author,
    previewBadge: 'Custom ZIP',
    palette: {
      bg: '#FFFFFF',
      surface: '#F8F9FC',
      primary: '#7C3AED',
      accent: '#22C55E',
      text: '#0F1028',
      muted: '#64748B'
    },
    fontHeading: 'Inter',
    fontBody: 'Inter',
    customZipFiles: {
      htmlPath: path.join(extractDir, 'index.html'),
      cssPath: path.join(extractDir, 'style.css'),
      mappings,
      compatibilityWarnings: warnings
    }
  };

  setDoc('themes', themeId, themeDef);
  setDoc('themeHtml', themeId, { html: sanitized.cleanHtml, css: cssContent, mappings });

  return {
    themeId,
    name,
    version,
    author,
    description,
    detectedHeadings,
    detectedDescriptions,
    detectedImages,
    detectedButtons,
    detectedPrices,
    warnings,
    hasThemeJson: Boolean(themeJson),
    sanitizedHtml: sanitized.cleanHtml,
    cssContent,
    mappings
  };
}

export function buildSampleThemeZipBuffer(): Buffer {
  const zip = new AdmZip();
  const manifest = {
    name: 'Creator Minimal Pro (Sample Theme)',
    version: '1.0.0',
    author: 'Framekit Sample Studio',
    description: 'Compatible sample custom HTML/CSS theme for Framekit ZIP import.',
    editableFields: {
      heroHeading: '[data-fk="hero-heading"]',
      heroDescription: '[data-fk="hero-description"]',
      priceText: '[data-fk="price"]',
      buyButton: '[data-fk="buy-button"]'
    },
    colors: { primary: '#7C3AED', cta: '#22C55E', background: '#0B1020' }
  };

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Creator Minimal Pro</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <main class="hero">
    <span class="badge">FRAMEKIT SAMPLE THEME</span>
    <h1 data-fk="hero-heading">Launch Your Digital Product in Minutes</h1>
    <p data-fk="hero-description">Clean, responsive HTML/CSS custom theme ready for Framekit mapping and Buy Now integration.</p>
    <div class="price-row">
      <span class="price" data-fk="price">₹99</span>
      <a href="#buy" class="buy-btn" data-fk="buy-button">Buy Now – ₹99</a>
    </div>
  </main>
</body>
</html>`;

  const css = `body { margin: 0; font-family: Inter, system-ui, sans-serif; background: #0B1020; color: #fff; }
.hero { max-width: 760px; margin: 64px auto; padding: 32px; text-align: center; background: #131B33; border-radius: 16px; border: 1px solid #263048; }
.badge { display: inline-block; padding: 6px 14px; border-radius: 999px; background: rgba(124, 58, 237, 0.25); color: #C4B5FD; font-size: 12px; font-weight: 700; }
h1 { font-size: 2.2rem; margin: 16px 0 12px; }
p { color: #CBD5E1; line-height: 1.6; }
.price-row { display: flex; justify-content: center; align-items: center; gap: 16px; margin-top: 24px; }
.price { font-size: 1.75rem; font-weight: 800; color: #FACC15; }
.buy-btn { background: #22C55E; color: #fff; padding: 14px 28px; border-radius: 12px; text-decoration: none; font-weight: 700; }`;

  zip.addFile('theme.json', Buffer.from(JSON.stringify(manifest, null, 2), 'utf8'));
  zip.addFile('index.html', Buffer.from(html, 'utf8'));
  zip.addFile('style.css', Buffer.from(css, 'utf8'));
  zip.addFile('script.js', Buffer.from('// Optional non-DOM interactive hints\nconsole.log("Sample theme loaded");\n', 'utf8'));
  return zip.toBuffer();
}

export function updateThemeMappings(themeId: string, mappings: Record<string, string>): boolean {
  const theme = getDoc<ThemeDefinition>('themes', themeId);
  const htmlDoc = getDoc<{ html: string; css: string; mappings: Record<string, string> }>('themeHtml', themeId);
  if (!theme || !htmlDoc) return false;
  htmlDoc.mappings = mappings;
  setDoc('themeHtml', themeId, htmlDoc);
  if (theme.customZipFiles) {
    theme.customZipFiles.mappings = mappings;
    setDoc('themes', themeId, theme);
  }
  return true;
}
