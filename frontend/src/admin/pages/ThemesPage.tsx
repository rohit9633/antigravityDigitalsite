import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Layers,
  Pencil,
  Pin,
  PinOff,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X
} from 'lucide-react';
import type { ThemeDefinition } from '../../../../shared/types';
import { apiFetch, emitAdminChangePopup } from '../../lib/api';
import { adminRoute } from '../adminConfig';

interface ParsedThemeReport {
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

function sortThemesClient(list: ThemeDefinition[], mode: 'single' | 'multiple' = 'single'): ThemeDefinition[] {
  return [...list].sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    if (mode === 'multiple') {
      const aLive = Boolean(a.liveEnabled);
      const bLive = Boolean(b.liveEnabled);
      if (aLive !== bLive) return aLive ? -1 : 1;
    }
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return 0;
  });
}

export function ThemesPage() {
  const navigate = useNavigate();
  const [themes, setThemes] = useState<ThemeDefinition[]>([]);
  const [themeLiveMode, setThemeLiveMode] = useState<'single' | 'multiple'>('single');
  const [domainBase, setDomainBase] = useState('');
  const [copiedThemeId, setCopiedThemeId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [wizardStep, setWizardStep] = useState<number>(0);
  const [report, setReport] = useState<ParsedThemeReport | null>(null);
  const [mappings, setMappings] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const loadThemes = async () => {
    const res = await apiFetch<{ themes: ThemeDefinition[]; themeLiveMode?: 'single' | 'multiple'; domainBase?: string }>('/api/admin/themes');
    const mode = res.themeLiveMode === 'multiple' ? 'multiple' : 'single';
    setThemeLiveMode(mode);
    setDomainBase(res.domainBase || '');
    setThemes(sortThemesClient(res.themes || [], mode));
  };

  useEffect(() => {
    loadThemes();
  }, []);

  const handleActivate = async (id: string) => {
    setError('');
    const res = await apiFetch<{ themes: ThemeDefinition[]; themeLiveMode?: 'single' | 'multiple' }>(`/api/admin/themes/${id}/activate`, {
      method: 'POST'
    });
    const mode = res.themeLiveMode === 'multiple' ? 'multiple' : themeLiveMode;
    setThemeLiveMode(mode);
    setThemes(sortThemesClient(res.themes || [], mode));
  };

  const handleSwitchLiveMode = async (mode: 'single' | 'multiple') => {
    setError('');
    const res = await apiFetch<{ themes: ThemeDefinition[]; themeLiveMode: 'single' | 'multiple' }>('/api/admin/themes/live-mode', {
      method: 'POST',
      body: JSON.stringify({ mode })
    });
    setThemeLiveMode(res.themeLiveMode);
    setThemes(sortThemesClient(res.themes || [], res.themeLiveMode));
  };

  const handleToggleThemeLive = async (theme: ThemeDefinition) => {
    setError('');
    try {
      const nextLive = !(theme.active || theme.liveEnabled);
      const res = await apiFetch<{ themes: ThemeDefinition[]; themeLiveMode: 'single' | 'multiple' }>(
        `/api/admin/themes/${theme.id}/toggle-live`,
        {
          method: 'POST',
          body: JSON.stringify({ liveEnabled: nextLive })
        }
      );
      setThemeLiveMode(res.themeLiveMode);
      setThemes(sortThemesClient(res.themes || [], res.themeLiveMode));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to change theme live status');
    }
  };

  const handleToggleAllLive = async (live: boolean) => {
    setError('');
    const res = await apiFetch<{ themes: ThemeDefinition[]; themeLiveMode: 'single' | 'multiple' }>('/api/admin/themes/live-all', {
      method: 'POST',
      body: JSON.stringify({ live })
    });
    setThemeLiveMode(res.themeLiveMode);
    setThemes(sortThemesClient(res.themes || [], res.themeLiveMode));
  };

  const handleCopyThemeUrl = (theme: ThemeDefinition) => {
    const origin = domainBase || (typeof window !== 'undefined' ? window.location.origin : '');
    const slug = theme.customSlug || theme.id;
    const url = theme.active ? `${origin}/` : `${origin}/t/${slug}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedThemeId(theme.id);
    emitAdminChangePopup('Theme URL Copied', url);
    setTimeout(() => setCopiedThemeId((prev) => (prev === theme.id ? null : prev)), 2000);
  };

  const handleTogglePin = async (theme: ThemeDefinition) => {
    const res = await apiFetch<{ themes: ThemeDefinition[] }>(`/api/admin/themes/${theme.id}/pin`, {
      method: 'POST',
      body: JSON.stringify({ pinned: !theme.pinned })
    });
    setThemes(sortThemesClient(res.themes || []));
  };

  const handleSaveRename = async (themeId: string) => {
    if (!editingName.trim()) return;
    const res = await apiFetch<{ themes: ThemeDefinition[] }>(`/api/admin/themes/${themeId}`, {
      method: 'PUT',
      body: JSON.stringify({ name: editingName.trim() })
    });
    setThemes(sortThemesClient(res.themes || []));
    setEditingId(null);
    setEditingName('');
  };

  const handleDuplicate = async (id: string) => {
    await apiFetch(`/api/admin/themes/${id}/duplicate`, { method: 'POST' });
    await loadThemes();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this theme?')) return;
    await apiFetch(`/api/admin/themes/${id}`, { method: 'DELETE' });
    await loadThemes();
  };

  const handleZipUpload = async (file: File) => {
    setError('');
    setUploading(true);
    setWizardStep(2);
    try {
      const form = new FormData();
      form.append('themeZip', file);
      const res = await apiFetch<{ ok: boolean; report: ParsedThemeReport }>('/api/admin/themes/upload-zip', {
        method: 'POST',
        body: form
      });
      setReport(res.report);
      setMappings(res.report.mappings || {});
      setWizardStep(6);
      await loadThemes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ZIP upload failed');
      setWizardStep(1);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveMappingsAndActivate = async () => {
    if (!report) return;
    await apiFetch(`/api/admin/themes/${report.themeId}/mappings`, {
      method: 'PUT',
      body: JSON.stringify({ mappings })
    });
    await handleActivate(report.themeId);
    setWizardStep(10);
  };

  const liveCount = themes.filter((t) => t.active || (themeLiveMode === 'multiple' && Boolean(t.liveEnabled))).length;
  const effectiveOrigin = domainBase || (typeof window !== 'undefined' ? window.location.origin : '');

  const sortedFilteredThemes = sortThemesClient(themes, themeLiveMode).filter((t) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return `${t.name} ${t.tagline} ${t.purpose}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1028]">Theme Manager</h1>
          <p className="text-sm text-[#64748B]">
            Active Live themes glow in <strong className="text-[#16A34A]">Active Green</strong>. Run a <strong>Single Theme</strong> or <strong>Multiple Themes Live</strong> from one domain.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search theme..."
              className="h-10 pl-9 pr-3 rounded-xl border border-[#E2E8F0] bg-white text-xs w-48"
            />
          </div>
          <a
            href="/api/admin/themes/sample-zip"
            className="h-10 px-3.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] text-xs font-semibold flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-[#6722DD]" /> Download Sample Theme ZIP
          </a>
          <button
            type="button"
            onClick={() => setWizardStep(1)}
            className="h-10 px-4 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-xs font-semibold flex items-center gap-2 shadow-sm"
          >
            <Upload className="w-4 h-4" /> Upload Custom ZIP
          </button>
        </div>
      </div>

      {/* Single vs Multiple Live Themes on Same Domain Control Bar */}
      <div className="fk-card p-4 flex flex-wrap items-center justify-between gap-3 border border-[#E2E8F0]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#22C55E]/15 text-[#16A34A] flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-[#0F1028]">Domain Live Theme Mode</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#22C55E] text-white">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                {liveCount} {liveCount === 1 ? 'Theme' : 'Themes'} Live
              </span>
            </div>
            <p className="text-xs text-[#64748B] truncate">
              Single Domain Hosting: <span className="font-mono text-[#0F1028]">{effectiveOrigin}</span> — Primary at <code className="px-1 bg-[#F8F9FC] rounded">/</code> &amp; multi-live themes at <code className="px-1 bg-[#F8F9FC] rounded">/t/&lt;theme-id&gt;</code>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => handleSwitchLiveMode('single')}
              className={`h-8 px-3 rounded-lg text-xs font-semibold transition ${
                themeLiveMode === 'single'
                  ? 'bg-[#22C55E] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F1028]'
              }`}
            >
              Single Theme Live
            </button>
            <button
              type="button"
              onClick={() => handleSwitchLiveMode('multiple')}
              className={`h-8 px-3 rounded-lg text-xs font-semibold transition ${
                themeLiveMode === 'multiple'
                  ? 'bg-[#22C55E] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F1028]'
              }`}
            >
              Multiple Themes Live
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleToggleAllLive(liveCount < themes.length)}
            className="h-9 px-3.5 rounded-xl border border-[#22C55E]/50 bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#15803D] text-xs font-bold flex items-center gap-1.5 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {liveCount < themes.length ? 'Make All Themes Live (Same Domain)' : 'Keep Only Primary Live'}
          </button>
        </div>
      </div>

      {error && wizardStep === 0 && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
      )}

      {/* 10-Step Custom Theme ZIP Upload Wizard */}
      {wizardStep > 0 && (
        <div className="fk-card p-5 space-y-4 border-2 border-[#8543F8]/40 bg-[#FAF8FF]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#6722DD]" />
              <h2 className="text-base font-bold">Custom Theme ZIP Import Wizard (Step {wizardStep} of 10)</h2>
            </div>
            <button type="button" onClick={() => setWizardStep(0)} className="text-xs text-[#64748B] hover:text-[#0F1028]">
              Close Wizard
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[11px]">
            {[
              '1. Upload ZIP',
              '2-4. Validate & Scan',
              '5. Detect Elements',
              '6-8. Map Fields & CTA',
              '9-10. Preview & Activate'
            ].map((lbl, i) => {
              const active =
                (i === 0 && wizardStep <= 2) ||
                (i === 1 && wizardStep <= 4 && wizardStep > 2) ||
                (i === 2 && wizardStep === 5) ||
                (i === 3 && wizardStep >= 6 && wizardStep <= 8) ||
                (i === 4 && wizardStep >= 9);
              return (
                <div
                  key={lbl}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold text-center ${
                    active ? 'bg-[#6722DD] text-white' : 'bg-white text-[#64748B] border border-[#E2E8F0]'
                  }`}
                >
                  {lbl}
                </div>
              );
            })}
          </div>

          {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

          {wizardStep <= 2 && (
            <label className="block border-2 border-dashed border-[#8543F8]/50 rounded-2xl p-8 text-center bg-white cursor-pointer hover:bg-[#F8F9FC]">
              <Upload className="w-8 h-8 text-[#6722DD] mx-auto mb-2" />
              <div className="text-sm font-semibold text-[#0F1028]">
                {uploading ? 'Validating & scanning ZIP security...' : 'Click or drop your custom-theme.zip here'}
              </div>
              <p className="text-xs text-[#64748B] mt-1">
                Recommended structure: theme.json, index.html, style.css, assets/ (untrusted scripts are quarantined automatically)
              </p>
              <input
                type="file"
                accept=".zip"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleZipUpload(e.target.files[0])}
              />
            </label>
          )}

          {report && wizardStep >= 6 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-3 text-xs">
                <div className="font-bold text-sm text-[#0F1028]">
                  Compatibility & Element Mapping — {report.name}
                </div>
                {report.warnings.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 space-y-1">
                    <div className="font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Security & Compatibility Notes
                    </div>
                    {report.warnings.map((w, idx) => (
                      <div key={idx}>• {w}</div>
                    ))}
                  </div>
                )}

                <div>
                  <label className="block font-semibold mb-1">Hero Heading Mapping</label>
                  <input
                    type="text"
                    value={mappings.heroHeading || ''}
                    onChange={(e) => setMappings({ ...mappings, heroHeading: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                  />
                  {report.detectedHeadings.length > 0 && (
                    <div className="text-[11px] text-[#64748B] mt-1">Detected: {report.detectedHeadings[0]}</div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold mb-1">Hero Description Mapping</label>
                  <input
                    type="text"
                    value={mappings.heroDescription || ''}
                    onChange={(e) => setMappings({ ...mappings, heroDescription: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">Price Text</label>
                    <input
                      type="text"
                      value={mappings.priceText || ''}
                      onChange={(e) => setMappings({ ...mappings, priceText: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Buy Now Button Text</label>
                    <input
                      type="text"
                      value={mappings.buyButtonText || ''}
                      onChange={(e) => setMappings({ ...mappings, buyButtonText: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleSaveMappingsAndActivate}
                    className="h-10 px-4 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-white font-semibold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Step 10: Activate & Publish Theme
                  </button>
                </div>
              </div>

              {/* Isolated Sandboxed Preview */}
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-3 flex flex-col">
                <div className="text-xs font-semibold text-[#64748B] mb-2">
                  Step 9: Sandboxed Preview (Untrusted JS disabled)
                </div>
                <iframe
                  title="Imported Theme Preview"
                  sandbox=""
                  srcDoc={`<style>${report.cssContent}</style>${report.sanitizedHtml}`}
                  className="w-full h-72 rounded-xl border border-[#E2E8F0] bg-white"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Theme Grid — Live Green Themes Always First, Pinned Next */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {sortedFilteredThemes.map((theme) => {
          const isEditing = editingId === theme.id;
          const isLive = theme.active || (themeLiveMode === 'multiple' && Boolean(theme.liveEnabled));
          const slug = theme.customSlug || theme.id;
          const sameDomainPath = theme.active ? '/' : `/t/${slug}`;
          const sameDomainUrl = `${effectiveOrigin}${sameDomainPath}`;
          return (
            <div
              key={theme.id}
              className={`fk-card p-5 flex flex-col justify-between gap-4 transition border-2 ${
                isLive
                  ? 'border-[#22C55E] bg-[#F0FDF4]/60 shadow-[0_6px_24px_rgba(34,197,94,0.16)] ring-2 ring-[#22C55E]/25'
                  : theme.pinned
                    ? 'border-[#8543F8] bg-[#FAF8FF]'
                    : 'border-[#E2E8F0]'
              }`}
            >
              <div>
                <div
                  className="h-36 rounded-xl p-4 flex flex-col justify-between text-white relative overflow-hidden mb-4"
                  style={{
                    background: `linear-gradient(135deg, ${theme.palette.bg} 0%, ${theme.palette.primary} 100%)`
                  }}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/15 backdrop-blur-xs">
                      {theme.isCustom ? 'Custom ZIP' : theme.fontHeading}
                    </span>
                    <div className="flex items-center gap-1">
                      {theme.pinned && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#8543F8] text-white inline-flex items-center gap-1">
                          <Pin className="w-2.5 h-2.5" /> Pinned
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 ${
                          isLive ? 'bg-[#22C55E] text-white shadow-sm' : 'bg-black/35 text-white'
                        }`}
                      >
                        {isLive && <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
                        {theme.active
                          ? 'LIVE · Primary (/)'
                          : isLive
                            ? `LIVE · ${sameDomainPath}`
                            : theme.previewBadge}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-lg font-bold truncate">{theme.name}</div>
                    <div className="text-xs opacity-85 truncate">{theme.tagline}</div>
                  </div>
                </div>

                {/* Theme Name + Inline Rename */}
                {isEditing ? (
                  <div className="flex items-center gap-1.5 mb-2">
                    <input
                      type="text"
                      autoFocus
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveRename(theme.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      placeholder="Enter theme name..."
                      className="flex-1 h-8 px-2.5 rounded-lg border border-[#8543F8] text-xs font-semibold bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveRename(theme.id)}
                      className="h-8 px-2.5 rounded-lg bg-[#22C55E] text-white text-xs font-semibold flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="h-8 px-2 rounded-lg border border-[#E2E8F0] text-[#64748B]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 mb-2">
                    <Layers className="w-4 h-4 text-[#6722DD] shrink-0" />
                    <span className="text-sm font-bold text-[#0F1028] truncate">{theme.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(theme.id);
                        setEditingName(theme.name);
                      }}
                      title="Rename Theme"
                      className="p-1 rounded-md text-[#64748B] hover:text-[#6722DD] hover:bg-[#F3EDFF]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[11px] text-[#64748B] ml-auto shrink-0">v{theme.version}</span>
                  </div>
                )}

                <p className="text-xs text-[#64748B] leading-relaxed">{theme.purpose}</p>

                {/* Same-Domain Live Route URL Strip */}
                <div
                  className={`mt-3 px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[11px] ${
                    isLive
                      ? 'bg-[#DCFCE7]/60 border-[#22C55E]/40 text-[#15803D]'
                      : 'bg-[#F8F9FC] border-[#E2E8F0] text-[#64748B]'
                  }`}
                >
                  <span className="font-mono truncate" title={sameDomainUrl}>
                    {isLive ? `LIVE: ${sameDomainPath}` : `Domain URL: /t/${slug}`}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyThemeUrl(theme)}
                      className="px-1.5 py-0.5 rounded bg-white/80 hover:bg-white border border-black/10 font-semibold text-[10px]"
                      title="Copy Same-Domain URL"
                    >
                      {copiedThemeId === theme.id ? 'Copied!' : 'Copy'}
                    </button>
                    {isLive && (
                      <a
                        href={sameDomainPath}
                        target="_blank"
                        rel="noreferrer"
                        className="px-1.5 py-0.5 rounded bg-[#22C55E] text-white font-semibold text-[10px] hover:bg-[#16A34A]"
                      >
                        Open
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
                {themeLiveMode === 'multiple' ? (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleToggleThemeLive(theme)}
                      className={`flex-1 h-9 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                        isLive
                          ? 'bg-[#22C55E] hover:bg-[#16A34A] text-white shadow-sm'
                          : 'bg-[#6722DD] hover:bg-[#5A1BC8] text-white'
                      }`}
                    >
                      <Radio className="w-3.5 h-3.5" />
                      {isLive ? 'LIVE ON (Turn Off)' : 'Go Live on Domain'}
                    </button>
                    {!theme.active && (
                      <button
                        type="button"
                        onClick={() => handleActivate(theme.id)}
                        className="h-9 px-2.5 rounded-xl border border-[#22C55E]/50 bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#15803D] text-xs font-semibold"
                        title="Make this the main Homepage (/) theme"
                      >
                        Set Home (/)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(adminRoute(`website-builder?theme=${encodeURIComponent(theme.id)}`))}
                      className="h-9 px-3 rounded-xl border border-[#8543F8]/40 bg-[#FAF8FF] hover:bg-[#F3EDFF] text-[#6722DD] text-xs font-semibold flex items-center gap-1"
                      title="Edit full page in Elementor Website Builder"
                    >
                      <Wand2 className="w-3.5 h-3.5" /> Edit
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleActivate(theme.id)}
                      disabled={theme.active}
                      className={`flex-1 h-9 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                        theme.active
                          ? 'bg-[#22C55E] text-white shadow-sm cursor-default'
                          : 'bg-[#6722DD] hover:bg-[#5A1BC8] text-white'
                      }`}
                    >
                      {theme.active ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Active · Live Now
                        </>
                      ) : (
                        'Activate Live'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleThemeLive(theme)}
                      className="h-9 px-2.5 rounded-xl border border-[#22C55E]/50 bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#15803D] text-xs font-semibold"
                      title="Run this theme Live alongside your primary theme on the same domain"
                    >
                      + Multi-Live
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(adminRoute(`website-builder?theme=${encodeURIComponent(theme.id)}`))}
                      className="h-9 px-3 rounded-xl border border-[#8543F8]/40 bg-[#FAF8FF] hover:bg-[#F3EDFF] text-[#6722DD] text-xs font-semibold flex items-center gap-1"
                      title="Edit full page in Elementor Website Builder"
                    >
                      <Wand2 className="w-3.5 h-3.5" /> Edit
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-1.5 justify-between">
                  <button
                    type="button"
                    onClick={() => handleTogglePin(theme)}
                    className={`flex-1 h-8 px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1 transition ${
                      theme.pinned
                        ? 'border-[#8543F8] bg-[#F3EDFF] text-[#6722DD]'
                        : 'border-[#E2E8F0] hover:bg-[#F8F9FC] text-[#64748B]'
                    }`}
                    title={theme.pinned ? 'Unpin Theme' : 'Pin Theme to Top'}
                  >
                    {theme.pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                    <span>{theme.pinned ? 'Unpin' : 'Pin Top'}</span>
                  </button>
                  <a
                    href={`/?theme=${theme.id}&preview=1`}
                    target="_blank"
                    rel="noreferrer"
                    className="h-8 px-2.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8F9FC] flex items-center justify-center"
                    title="Full Page Preview"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(theme.id)}
                    className="h-8 px-2.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8F9FC]"
                    title="Duplicate"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={`/api/admin/themes/${theme.id}/export`}
                    className="h-8 px-2.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8F9FC] flex items-center justify-center"
                    title="Export ZIP"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                  {!isLive && !theme.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleDelete(theme.id)}
                      className="h-8 px-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
