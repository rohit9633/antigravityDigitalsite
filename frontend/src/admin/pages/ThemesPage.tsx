import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Layers,
  ShieldCheck,
  Trash2,
  Upload
} from 'lucide-react';
import type { ThemeDefinition } from '../../../../shared/types';
import { apiFetch } from '../../lib/api';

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

export function ThemesPage() {
  const [themes, setThemes] = useState<ThemeDefinition[]>([]);
  const [wizardStep, setWizardStep] = useState<number>(0);
  const [report, setReport] = useState<ParsedThemeReport | null>(null);
  const [mappings, setMappings] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 3000);
  };

  const loadThemes = async () => {
    const res = await apiFetch<{ themes: ThemeDefinition[] }>('/api/admin/themes');
    setThemes(res.themes || []);
  };

  useEffect(() => {
    loadThemes();
  }, []);

  const handleActivate = async (id: string) => {
    const res = await apiFetch<{ themes: ThemeDefinition[] }>(`/api/admin/themes/${id}/activate`, { method: 'POST' });
    setThemes(res.themes);
    showToast('Theme activated! Business data, products & payments preserved.');
  };

  const handleDuplicate = async (id: string) => {
    await apiFetch(`/api/admin/themes/${id}/duplicate`, { method: 'POST' });
    await loadThemes();
    showToast('Theme duplicated');
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this theme?')) return;
    await apiFetch(`/api/admin/themes/${id}`, { method: 'DELETE' });
    await loadThemes();
    showToast('Theme deleted');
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

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1130] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1028]">Theme Manager</h1>
          <p className="text-sm text-[#64748B]">
            Switch between 5+ built-in storefront themes or upload a custom HTML/CSS theme ZIP.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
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
              const active = (i === 0 && wizardStep <= 2) || (i === 1 && wizardStep <= 4 && wizardStep > 2) || (i === 2 && wizardStep === 5) || (i === 3 && wizardStep >= 6 && wizardStep <= 8) || (i === 4 && wizardStep >= 9);
              return (
                <div key={lbl} className={`px-2.5 py-1.5 rounded-lg font-semibold text-center ${active ? 'bg-[#6722DD] text-white' : 'bg-white text-[#64748B] border border-[#E2E8F0]'}`}>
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

      {/* Theme Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {themes.map((theme) => (
          <div
            key={theme.id}
            className={`fk-card p-5 flex flex-col justify-between gap-4 transition border-2 ${
              theme.active ? 'border-[#8543F8] bg-[#FAF8FF]' : 'border-[#E2E8F0]'
            }`}
          >
            <div>
              <div
                className="h-36 rounded-xl p-4 flex flex-col justify-between text-white relative overflow-hidden mb-4"
                style={{
                  background: `linear-gradient(135deg, ${theme.palette.bg} 0%, ${theme.palette.primary} 100%)`
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/15 backdrop-blur-xs">
                    {theme.isCustom ? 'Custom ZIP' : theme.fontHeading}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      theme.active ? 'bg-[#22C55E] text-white' : 'bg-black/30 text-white'
                    }`}
                  >
                    {theme.active ? 'Active' : theme.previewBadge}
                  </span>
                </div>
                <div>
                  <div className="text-lg font-bold">{theme.name}</div>
                  <div className="text-xs opacity-85">{theme.tagline}</div>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-2">
                <Layers className="w-4 h-4 text-[#6722DD]" />
                <span className="text-sm font-bold text-[#0F1028]">{theme.name}</span>
                <span className="text-[11px] text-[#64748B] ml-auto">v{theme.version}</span>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed">{theme.purpose}</p>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => handleActivate(theme.id)}
                disabled={theme.active}
                className={`flex-1 h-9 rounded-xl text-xs font-semibold transition ${
                  theme.active
                    ? 'bg-[#22C55E]/15 text-[#16A34A] cursor-default'
                    : 'bg-[#6722DD] hover:bg-[#5A1BC8] text-white'
                }`}
              >
                {theme.active ? 'Active Theme' : 'Activate'}
              </button>
              <a
                href={`/?theme=${theme.id}`}
                target="_blank"
                rel="noreferrer"
                className="h-9 px-2.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8F9FC] flex items-center justify-center"
                title="Live Preview"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => handleDuplicate(theme.id)}
                className="h-9 px-2.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8F9FC]"
                title="Duplicate"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <a
                href={`/api/admin/themes/${theme.id}/export`}
                className="h-9 px-2.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8F9FC] flex items-center justify-center"
                title="Export ZIP"
              >
                <Download className="w-3.5 h-3.5" />
              </a>
              {!theme.active && !theme.isDefault && (
                <button
                  type="button"
                  onClick={() => handleDelete(theme.id)}
                  className="h-9 px-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
