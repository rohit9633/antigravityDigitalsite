import AdmZip from 'adm-zip';
import { Router } from 'express';
import multer from 'multer';
import type { ThemeDefinition } from '../../../shared/types.js';
import { deleteDoc, getDoc, listDocs, setDoc, writeAuditLog } from '../db/sqlite.js';
import { requireAuth, requirePermission, type AuthedRequest } from '../security/auth.js';
import { sanitizeUploadedHtml } from '../security/sanitize.js';
import { buildSampleThemeZipBuffer, processUploadedThemeZip, updateThemeMappings } from '../services/themeZip.js';

function sortThemes(list: ThemeDefinition[]): ThemeDefinition[] {
  return [...list].sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return 0;
  });
}

export const themesRouter = Router();
const uploadZip = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }
});

themesRouter.get('/', requireAuth, (_req, res) => {
  const themes = sortThemes(listDocs<ThemeDefinition>('themes'));
  res.json({ themes });
});

themesRouter.get('/sample-zip', (_req, res) => {
  const buf = buildSampleThemeZipBuffer();
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="framekit-sample-theme.zip"');
  res.send(buf);
});

themesRouter.post(
  '/upload-zip',
  requireAuth,
  requirePermission('themes'),
  uploadZip.single('themeZip'),
  (req: AuthedRequest, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'Please select a .zip theme file to upload.' });
      return;
    }
    try {
      const report = processUploadedThemeZip(req.file.buffer, req.file.originalname);
      writeAuditLog(req.admin!.email, 'theme_zip_uploaded', 'themes', { themeId: report.themeId, name: report.name }, req.ip || '');
      res.json({ ok: true, report });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to parse ZIP theme.' });
    }
  }
);

themesRouter.get('/:id/preview-html', requireAuth, (req, res) => {
  const htmlDoc = getDoc<{ html: string; css: string; mappings: Record<string, string> }>('themeHtml', String(req.params.id));
  if (!htmlDoc) {
    res.status(404).json({ error: 'Custom HTML theme preview not found.' });
    return;
  }
  res.json(htmlDoc);
});

themesRouter.put('/:id/mappings', requireAuth, requirePermission('themes'), (req: AuthedRequest, res) => {
  const themeId = String(req.params.id);
  const mappings = (req.body?.mappings || {}) as Record<string, string>;
  const ok = updateThemeMappings(themeId, mappings);
  if (!ok) {
    res.status(404).json({ error: 'Theme not found.' });
    return;
  }
  writeAuditLog(req.admin!.email, 'theme_mappings_updated', 'themes', { themeId }, req.ip || '');
  res.json({ ok: true });
});

themesRouter.post('/:id/activate', requireAuth, requirePermission('themes'), (req: AuthedRequest, res) => {
  const themes = listDocs<ThemeDefinition>('themes');
  const target = themes.find((t) => t.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'Theme not found.' });
    return;
  }

  for (const t of themes) {
    t.active = t.id === target.id;
    t.previewBadge = t.id === target.id ? 'Active' : t.isCustom ? 'Custom ZIP' : t.previewBadge === 'Active' ? 'Ready' : t.previewBadge;
    setDoc('themes', t.id, t);
  }

  // Update active themeId on home draft & published storefront without affecting products/orders/payments
  const draft = getDoc<Record<string, unknown>>('websiteDrafts', 'home');
  if (draft) {
    draft.themeId = target.id;
    draft.updatedAt = new Date().toISOString();
    setDoc('websiteDrafts', 'home', draft);
  }
  const pub = getDoc<Record<string, unknown>>('websitePublished', 'home');
  if (pub) {
    pub.themeId = target.id;
    pub.publishedAt = new Date().toISOString();
    setDoc('websitePublished', 'home', pub);
  }

  writeAuditLog(req.admin!.email, 'theme_activated', 'themes', { themeId: target.id }, req.ip || '');
  res.json({ ok: true, themes: sortThemes(listDocs<ThemeDefinition>('themes')) });
});

themesRouter.post('/:id/pin', requireAuth, requirePermission('themes'), (req: AuthedRequest, res) => {
  const target = getDoc<ThemeDefinition>('themes', String(req.params.id));
  if (!target) {
    res.status(404).json({ error: 'Theme not found.' });
    return;
  }
  const nextPinned = req.body?.pinned !== undefined ? Boolean(req.body.pinned) : !Boolean(target.pinned);
  const updated: ThemeDefinition = { ...target, pinned: nextPinned };
  setDoc('themes', target.id, updated);
  writeAuditLog(req.admin!.email, nextPinned ? 'theme_pinned' : 'theme_unpinned', 'themes', { themeId: target.id }, req.ip || '');
  res.json({ ok: true, theme: updated, themes: sortThemes(listDocs<ThemeDefinition>('themes')) });
});

themesRouter.post('/:id/duplicate', requireAuth, requirePermission('themes'), (req: AuthedRequest, res) => {
  const source = getDoc<ThemeDefinition>('themes', String(req.params.id));
  if (!source) {
    res.status(404).json({ error: 'Theme not found.' });
    return;
  }
  const copyId = `${source.id}-copy-${Date.now().toString(36)}`;
  const copy: ThemeDefinition = {
    ...structuredClone(source),
    id: copyId,
    name: `${source.name} (Copy)`,
    active: false,
    isDefault: false
  };
  setDoc('themes', copyId, copy);
  const htmlDoc = getDoc<{ html: string; css: string; mappings: Record<string, string> }>('themeHtml', source.id);
  if (htmlDoc) setDoc('themeHtml', copyId, htmlDoc);
  res.json({ ok: true, theme: copy });
});

themesRouter.put('/:id', requireAuth, requirePermission('themes'), (req: AuthedRequest, res) => {
  const existing = getDoc<ThemeDefinition>('themes', String(req.params.id));
  if (!existing) {
    res.status(404).json({ error: 'Theme not found.' });
    return;
  }
  const updated: ThemeDefinition = {
    ...existing,
    name: typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim() : existing.name,
    tagline: typeof req.body?.tagline === 'string' ? req.body.tagline : existing.tagline,
    pinned: req.body?.pinned !== undefined ? Boolean(req.body.pinned) : existing.pinned,
    palette: req.body?.palette || existing.palette
  };
  setDoc('themes', existing.id, updated);
  writeAuditLog(req.admin!.email, 'theme_updated', 'themes', { themeId: existing.id, name: updated.name }, req.ip || '');
  res.json({ ok: true, theme: updated, themes: sortThemes(listDocs<ThemeDefinition>('themes')) });
});

themesRouter.put('/:id/html', requireAuth, requirePermission('themes'), (req: AuthedRequest, res) => {
  const themeId = String(req.params.id);
  const theme = getDoc<ThemeDefinition>('themes', themeId);
  const existingHtml = getDoc<{ html: string; css: string; mappings: Record<string, string> }>('themeHtml', themeId);
  if (!theme || !existingHtml) {
    res.status(404).json({ error: 'Custom HTML theme not found.' });
    return;
  }
  const incomingHtml = typeof req.body?.html === 'string' ? sanitizeUploadedHtml(req.body.html).cleanHtml : existingHtml.html;
  const incomingCss = typeof req.body?.css === 'string' ? req.body.css : existingHtml.css;
  const incomingMappings = req.body?.mappings && typeof req.body.mappings === 'object' ? req.body.mappings : existingHtml.mappings;
  const nextDoc = { html: incomingHtml, css: incomingCss, mappings: incomingMappings };
  setDoc('themeHtml', themeId, nextDoc);
  writeAuditLog(req.admin!.email, 'theme_html_edited', 'themes', { themeId }, req.ip || '');
  res.json({ ok: true, ...nextDoc });
});

themesRouter.get('/:id/export', requireAuth, (req, res) => {
  const theme = getDoc<ThemeDefinition>('themes', req.params.id);
  if (!theme) {
    res.status(404).json({ error: 'Theme not found.' });
    return;
  }
  const zip = new AdmZip();
  zip.addFile('theme.json', Buffer.from(JSON.stringify(theme, null, 2), 'utf8'));
  const htmlDoc = getDoc<{ html: string; css: string }>('themeHtml', theme.id);
  if (htmlDoc) {
    zip.addFile('index.html', Buffer.from(htmlDoc.html, 'utf8'));
    zip.addFile('style.css', Buffer.from(htmlDoc.css, 'utf8'));
  }
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${theme.id}.zip"`);
  res.send(zip.toBuffer());
});

themesRouter.delete('/:id', requireAuth, requirePermission('themes'), (req, res) => {
  const theme = getDoc<ThemeDefinition>('themes', req.params.id);
  if (!theme) {
    res.status(404).json({ error: 'Theme not found.' });
    return;
  }
  if (theme.active || theme.isDefault) {
    res.status(400).json({ error: 'Active or default system theme cannot be deleted.' });
    return;
  }
  deleteDoc('themes', theme.id);
  deleteDoc('themeHtml', theme.id);
  res.json({ ok: true });
});
