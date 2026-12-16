import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Copy,
  Eraser,
  ExternalLink,
  MousePointerClick,
  Plus,
  ShoppingBag,
  Trash2,
  X
} from 'lucide-react';
import type { ButtonConfig, ProductItem } from '../../../../shared/types';
import { apiFetch, ApiError } from '../../lib/api';

function formatDateTime(iso?: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function ButtonManagerPage() {
  const [buttons, setButtons] = useState<ButtonConfig[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [globalText, setGlobalText] = useState('Buy Now – ₹99');
  const [globalUrl, setGlobalUrl] = useState('https://rzp.io/rzp/oXtrwnC');
  const [globalColor, setGlobalColor] = useState('#22C55E');
  const [globalDateTime, setGlobalDateTime] = useState('');
  const [applyToAll, setApplyToAll] = useState(true);
  const [openInNewTab, setOpenInNewTab] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [mismatchWarning, setMismatchWarning] = useState<{ warning: string; affectedCount: number } | null>(null);
  const [selectedBtn, setSelectedBtn] = useState<ButtonConfig | null>(null);
  const [nowClock, setNowClock] = useState(() => new Date());
  const [toast, setToast] = useState('');

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 3200);
  };

  useEffect(() => {
    const t = setInterval(() => setNowClock(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const loadData = async () => {
    const [bRes, pRes] = await Promise.all([
      apiFetch<{ buttons: ButtonConfig[] }>('/api/admin/buttons'),
      apiFetch<{ products: ProductItem[] }>('/api/admin/products')
    ]);
    setButtons(bRes.buttons || []);
    setProducts(pRes.products || []);
    const hero = (bRes.buttons || []).find((b) => b.id === 'btn-hero-buy') || bRes.buttons?.[0];
    if (hero) {
      setGlobalText(hero.text);
      setGlobalUrl(hero.redirectUrl || 'https://rzp.io/rzp/oXtrwnC');
      setGlobalColor(hero.backgroundColor || '#22C55E');
      setOpenInNewTab(hero.openInNewTab);
      setGlobalDateTime(hero.scheduledAt || '');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectAllButtons = () => {
    setSelectedIds(buttons.map((b) => b.id));
    showToast(`Selected all ${buttons.length} buttons`);
  };

  const clearSelection = () => {
    setSelectedIds([]);
  };

  const handleGlobalApply = async (confirmMismatch = false, clearUrl = false) => {
    try {
      const res = await apiFetch<{ ok: boolean; updatedCount: number; buttons: ButtonConfig[] }>(
        '/api/admin/buttons/global-apply',
        {
          method: 'POST',
          body: JSON.stringify({
            text: clearUrl ? undefined : globalText,
            redirectUrl: clearUrl ? '' : globalUrl,
            backgroundColor: globalColor,
            openInNewTab,
            applyToAll,
            selectedButtonIds: selectedIds.length > 0 ? selectedIds : undefined,
            scheduledAt: globalDateTime,
            clearUrl,
            confirmPriceMismatch: confirmMismatch
          })
        }
      );
      setMismatchWarning(null);
      setButtons(res.buttons);
      showToast(
        clearUrl
          ? `Cleared URL on ${res.updatedCount} button(s)!`
          : `Applied changes to ${res.updatedCount} button(s)!`
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.data?.requiresConfirmation) {
        setMismatchWarning({
          warning: String(err.data.warning),
          affectedCount: Number(err.data.affectedCount || 0)
        });
        return;
      }
      showToast(err instanceof Error ? err.message : 'Failed to update buttons');
    }
  };

  const handleSaveSingle = async (btn: ButtonConfig) => {
    await apiFetch('/api/admin/buttons', {
      method: 'POST',
      body: JSON.stringify(btn)
    });
    setSelectedBtn(null);
    await loadData();
    showToast(`Saved button "${btn.name}"`);
  };

  const handleCreateNew = async () => {
    await apiFetch('/api/admin/buttons', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Custom CTA Button',
        role: 'purchase_cta',
        text: 'Enroll Now – ₹99',
        redirectUrl: globalUrl,
        productId: products[0]?.id || 'prod-youtube-mastery',
        backgroundColor: '#22C55E',
        textColor: '#FFFFFF',
        scheduledAt: globalDateTime
      })
    });
    await loadData();
    showToast('New purchase button created');
  };

  const allSelected = buttons.length > 0 && selectedIds.length === buttons.length;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1130] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1028]">Universal Button Manager</h1>
          <p className="text-sm text-[#64748B]">
            Update all Buy Now / Get Now / Enroll Now buttons globally, select specific buttons, or schedule Date & Time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="h-10 px-3 rounded-xl border border-[#E2E8F0] bg-[#F8F9FC] text-xs font-medium text-[#0F1028] flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#6722DD]" />
            <span>
              {nowClock.toLocaleString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCreateNew}
            className="h-10 px-4 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add CTA Button
          </button>
        </div>
      </div>

      {/* Global Buy Now Configuration Card */}
      <div className="fk-card p-5 space-y-4 border-2 border-[#8543F8]/25">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MousePointerClick className="w-5 h-5 text-[#6722DD]" />
            <h2 className="text-base font-bold">
              {selectedIds.length > 0
                ? `Selected Buttons Control (${selectedIds.length} selected)`
                : 'Global Buy Now Button Control'}
            </h2>
          </div>
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F3EDFF] text-[#6722DD]">
            {selectedIds.length > 0
              ? `${selectedIds.length} selected for update`
              : `${buttons.filter((b) => b.role === 'purchase_cta' && !b.overrideGlobal).length} synced purchase buttons`}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-[#64748B] mb-1">Button Text</label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={globalText}
                onChange={(e) => setGlobalText(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
              />
              {globalText && (
                <button
                  type="button"
                  onClick={() => setGlobalText('')}
                  title="Clear Button Text"
                  className="h-10 px-2.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8F9FC] text-[#64748B]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#64748B] mb-1">Destination URL</label>
            <div className="flex gap-1.5">
              <input
                type="url"
                value={globalUrl}
                onChange={(e) => setGlobalUrl(e.target.value)}
                placeholder="https://rzp.io/rzp/..."
                className="flex-1 h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
              />
              <button
                type="button"
                onClick={async () => {
                  const t = await navigator.clipboard.readText().catch(() => '');
                  if (t) setGlobalUrl(t);
                }}
                className="h-10 px-2.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8F9FC]"
                title="Paste from clipboard"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setGlobalUrl('')}
                className="h-10 px-2.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8F9FC] text-[#64748B]"
                title="Clear URL"
              >
                <Eraser className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#64748B] mb-1">Date & Time (Schedule)</label>
            <div className="flex gap-1.5">
              <input
                type="datetime-local"
                value={globalDateTime}
                onChange={(e) => setGlobalDateTime(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl border border-[#E2E8F0] text-xs"
              />
              {globalDateTime && (
                <button
                  type="button"
                  onClick={() => setGlobalDateTime('')}
                  title="Clear Date & Time"
                  className="h-10 px-2.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8F9FC] text-[#64748B]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#64748B] mb-1">Button Color & Preview</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={globalColor}
                onChange={(e) => setGlobalColor(e.target.value)}
                className="w-10 h-10 p-1 rounded-xl border border-[#E2E8F0]"
              />
              <a
                href={globalUrl || '#'}
                target={openInNewTab ? '_blank' : '_self'}
                rel="noreferrer"
                style={{ backgroundColor: globalColor }}
                className="flex-1 h-10 rounded-xl text-white font-semibold flex items-center justify-center gap-1.5 px-3 truncate"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span className="truncate">{globalText || 'Buy Now'}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E2E8F0]">
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={applyToAll}
                disabled={selectedIds.length > 0}
                onChange={(e) => setApplyToAll(e.target.checked)}
                className="accent-[#6722DD] w-4 h-4"
              />
              <span>
                {selectedIds.length > 0
                  ? `Applying to ${selectedIds.length} selected button(s)`
                  : 'Apply to All Buy Buttons (Header, Hero, Pricing, Footer, Sticky Mobile)'}
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={openInNewTab} onChange={(e) => setOpenInNewTab(e.target.checked)} className="accent-[#6722DD] w-4 h-4" />
              <span>Open in New Tab</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {globalUrl && (
              <a
                href={globalUrl}
                target="_blank"
                rel="noreferrer"
                className="h-10 px-3.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8F9FC] text-xs font-semibold flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Test Redirect
              </a>
            )}
            <button
              type="button"
              onClick={() => handleGlobalApply(false)}
              className="h-10 px-5 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" /> {selectedIds.length > 0 ? `Apply to Selected (${selectedIds.length})` : 'Save & Apply'}
            </button>
          </div>
        </div>

        {mismatchWarning && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Price Mismatch Warning ({mismatchWarning.affectedCount} buttons):</strong> {mismatchWarning.warning}
              </div>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setMismatchWarning(null)} className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white font-semibold">
                Cancel
              </button>
              <button type="button" onClick={() => handleGlobalApply(true)} className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold">
                Confirm & Apply Anyway
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Select / Clear Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={selectAllButtons}
            className="h-9 px-3.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] font-semibold flex items-center gap-1.5"
          >
            <CheckSquare className="w-3.5 h-3.5 text-[#6722DD]" /> Select All
          </button>
          <button
            type="button"
            onClick={clearSelection}
            disabled={selectedIds.length === 0}
            className="h-9 px-3.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] font-semibold flex items-center gap-1.5 disabled:opacity-45"
          >
            <Eraser className="w-3.5 h-3.5" /> Clear Selection
          </button>
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => handleGlobalApply(true, true)}
              className="h-9 px-3.5 rounded-xl border border-red-200 text-red-600 bg-white hover:bg-red-50 font-semibold flex items-center gap-1.5"
            >
              <X className="w-3.5 h-3.5" /> Clear Selected URLs ({selectedIds.length})
            </button>
          )}
        </div>
        <span className="text-[#64748B]">
          Showing <strong>{buttons.length}</strong> buttons • <strong>{selectedIds.length}</strong> selected
        </span>
      </div>

      {/* Individual Buttons List */}
      <div className="fk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8F9FC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="p-3.5 w-10">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={(e) => (e.target.checked ? selectAllButtons() : clearSelection())}
                    aria-label="Select all buttons"
                    className="accent-[#6722DD] w-4 h-4 cursor-pointer"
                  />
                </th>
                <th className="p-3.5 font-semibold">Button Name</th>
                <th className="p-3.5 font-semibold">Visible Text</th>
                <th className="p-3.5 font-semibold">Action / URL</th>
                <th className="p-3.5 font-semibold">Sync Mode</th>
                <th className="p-3.5 font-semibold">Date & Time</th>
                <th className="p-3.5 font-semibold">Clicks</th>
                <th className="p-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {buttons.map((b) => {
                const isChecked = selectedIds.includes(b.id);
                return (
                  <tr key={b.id} className={`hover:bg-[#F8F9FC]/60 ${isChecked ? 'bg-[#F3EDFF]/35' : ''}`}>
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelect(b.id)}
                        aria-label={`Select ${b.name}`}
                        className="accent-[#6722DD] w-4 h-4 cursor-pointer"
                      />
                    </td>
                    <td className="p-3.5 font-semibold text-[#0F1028]">
                      {b.name}
                      <div className="text-[11px] font-normal text-[#64748B]">{b.position}</div>
                    </td>
                    <td className="p-3.5">
                      <span
                        style={{ backgroundColor: b.backgroundColor, color: b.textColor }}
                        className="inline-block px-3 py-1 rounded-lg font-semibold text-[11px]"
                      >
                        {b.text}
                      </span>
                    </td>
                    <td className="p-3.5 max-w-[220px] truncate text-[#64748B]">
                      <span className="font-semibold text-[#0F1028] uppercase mr-1.5">{b.action}</span>
                      {b.redirectUrl || <em className="text-slate-400">Cleared / None</em>}
                    </td>
                    <td className="p-3.5">
                      {b.overrideGlobal ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">Custom Override</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-[#22C55E]/15 text-[#16A34A] font-semibold">Global Sync</span>
                      )}
                    </td>
                    <td className="p-3.5 text-[11px] text-[#64748B] whitespace-nowrap">
                      <div>Updated: {formatDateTime(b.updatedAt)}</div>
                      {b.scheduledAt && (
                        <div className="text-[#6722DD] font-semibold mt-0.5">
                          Scheduled: {formatDateTime(b.scheduledAt)}
                        </div>
                      )}
                    </td>
                    <td className="p-3.5 font-semibold">{b.clicks}</td>
                    <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedBtn(b)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-white font-semibold"
                      >
                        Customize
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/admin/buttons/${b.id}`, { method: 'DELETE' });
                          setSelectedIds((prev) => prev.filter((id) => id !== b.id));
                          loadData();
                        }}
                        className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 align-middle"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Individual Button Editor Modal */}
      {selectedBtn && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] w-full max-w-lg p-5 space-y-3 text-xs">
            <h3 className="text-base font-bold">Customize Button: {selectedBtn.name}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Button Name</label>
                <input
                  type="text"
                  value={selectedBtn.name}
                  onChange={(e) => setSelectedBtn({ ...selectedBtn, name: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Visible Text</label>
                <input
                  type="text"
                  value={selectedBtn.text}
                  onChange={(e) => setSelectedBtn({ ...selectedBtn, text: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Redirect URL</label>
              <div className="flex gap-1.5">
                <input
                  type="url"
                  value={selectedBtn.redirectUrl}
                  onChange={(e) => setSelectedBtn({ ...selectedBtn, redirectUrl: e.target.value })}
                  className="flex-1 h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
                <button
                  type="button"
                  onClick={() => setSelectedBtn({ ...selectedBtn, redirectUrl: '' })}
                  className="h-9 px-2.5 rounded-lg border border-[#E2E8F0] text-[#64748B]"
                  title="Clear URL"
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Schedule Date & Time</label>
                <div className="flex gap-1.5">
                  <input
                    type="datetime-local"
                    value={selectedBtn.scheduledAt || ''}
                    onChange={(e) => setSelectedBtn({ ...selectedBtn, scheduledAt: e.target.value })}
                    className="flex-1 h-9 px-2.5 rounded-lg border border-[#E2E8F0]"
                  />
                  {selectedBtn.scheduledAt && (
                    <button
                      type="button"
                      onClick={() => setSelectedBtn({ ...selectedBtn, scheduledAt: '' })}
                      className="h-9 px-2 rounded-lg border border-[#E2E8F0] text-[#64748B]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Expiry Date & Time</label>
                <div className="flex gap-1.5">
                  <input
                    type="datetime-local"
                    value={selectedBtn.expiresAt || ''}
                    onChange={(e) => setSelectedBtn({ ...selectedBtn, expiresAt: e.target.value })}
                    className="flex-1 h-9 px-2.5 rounded-lg border border-[#E2E8F0]"
                  />
                  {selectedBtn.expiresAt && (
                    <button
                      type="button"
                      onClick={() => setSelectedBtn({ ...selectedBtn, expiresAt: '' })}
                      className="h-9 px-2 rounded-lg border border-[#E2E8F0] text-[#64748B]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold mb-1">Action</label>
                <select
                  value={selectedBtn.action}
                  onChange={(e) => setSelectedBtn({ ...selectedBtn, action: e.target.value as ButtonConfig['action'] })}
                  className="w-full h-9 px-2 rounded-lg border border-[#E2E8F0]"
                >
                  <option value="checkout">Checkout</option>
                  <option value="redirect">Redirect URL</option>
                  <option value="superprofile">SuperProfile</option>
                  <option value="google_form">Google Form</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Bg Color</label>
                <input
                  type="color"
                  value={selectedBtn.backgroundColor}
                  onChange={(e) => setSelectedBtn({ ...selectedBtn, backgroundColor: e.target.value })}
                  className="w-full h-9 p-1 rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Text Color</label>
                <input
                  type="color"
                  value={selectedBtn.textColor}
                  onChange={(e) => setSelectedBtn({ ...selectedBtn, textColor: e.target.value })}
                  className="w-full h-9 p-1 rounded-lg border border-[#E2E8F0]"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 pt-1 font-medium">
              <input
                type="checkbox"
                checked={selectedBtn.overrideGlobal}
                onChange={(e) => setSelectedBtn({ ...selectedBtn, overrideGlobal: e.target.checked })}
              />
              <span>Override Global Buy Now settings for this button</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSelectedBtn(null)} className="h-9 px-4 rounded-xl border border-[#E2E8F0] font-semibold">
                Cancel
              </button>
              <button type="button" onClick={() => handleSaveSingle(selectedBtn)} className="h-9 px-4 rounded-xl bg-[#6722DD] text-white font-semibold">
                Save Button
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
