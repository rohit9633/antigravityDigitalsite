import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, ExternalLink, MousePointerClick, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import type { ButtonConfig, ProductItem } from '../../../../shared/types';
import { apiFetch, ApiError } from '../../lib/api';

export function ButtonManagerPage() {
  const [buttons, setButtons] = useState<ButtonConfig[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [globalText, setGlobalText] = useState('Buy Now – ₹99');
  const [globalUrl, setGlobalUrl] = useState('https://rzp.io/rzp/oXtrwnC');
  const [globalColor, setGlobalColor] = useState('#22C55E');
  const [applyToAll, setApplyToAll] = useState(true);
  const [openInNewTab, setOpenInNewTab] = useState(true);
  const [mismatchWarning, setMismatchWarning] = useState<{ warning: string; affectedCount: number } | null>(null);
  const [selectedBtn, setSelectedBtn] = useState<ButtonConfig | null>(null);
  const [toast, setToast] = useState('');

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 3200);
  };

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
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGlobalApply = async (confirmMismatch = false) => {
    try {
      const res = await apiFetch<{ ok: boolean; updatedCount: number; buttons: ButtonConfig[] }>(
        '/api/admin/buttons/global-apply',
        {
          method: 'POST',
          body: JSON.stringify({
            text: globalText,
            redirectUrl: globalUrl,
            backgroundColor: globalColor,
            openInNewTab,
            applyToAll,
            confirmPriceMismatch: confirmMismatch
          })
        }
      );
      setMismatchWarning(null);
      setButtons(res.buttons);
      showToast(`Applied changes to ${res.updatedCount} purchase buttons!`);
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
        textColor: '#FFFFFF'
      })
    });
    await loadData();
    showToast('New purchase button created');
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
          <h1 className="text-2xl font-bold text-[#0F1028]">Universal Button Manager</h1>
          <p className="text-sm text-[#64748B]">
            Update all Buy Now / Get Now / Enroll Now buttons globally or customize individual CTAs without editing code.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreateNew}
          className="h-10 px-4 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Add CTA Button
        </button>
      </div>

      {/* Global Buy Now Configuration Card */}
      <div className="fk-card p-5 space-y-4 border-2 border-[#8543F8]/25">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MousePointerClick className="w-5 h-5 text-[#6722DD]" />
            <h2 className="text-base font-bold">Global Buy Now Button Control</h2>
          </div>
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F3EDFF] text-[#6722DD]">
            {buttons.filter((b) => b.role === 'purchase_cta' && !b.overrideGlobal).length} synced purchase buttons
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-[#64748B] mb-1">Global Button Text</label>
            <input
              type="text"
              value={globalText}
              onChange={(e) => setGlobalText(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#64748B] mb-1">Global Destination URL</label>
            <div className="flex gap-1.5">
              <input
                type="url"
                value={globalUrl}
                onChange={(e) => setGlobalUrl(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
              />
              <button
                type="button"
                onClick={async () => {
                  const t = await navigator.clipboard.readText().catch(() => '');
                  if (t) setGlobalUrl(t);
                }}
                className="h-10 px-3 rounded-xl border border-[#E2E8F0] hover:bg-[#F8F9FC]"
                title="Paste from clipboard"
              >
                <Copy className="w-4 h-4" />
              </button>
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
                href={globalUrl}
                target={openInNewTab ? '_blank' : '_self'}
                rel="noreferrer"
                style={{ backgroundColor: globalColor }}
                className="flex-1 h-10 rounded-xl text-white font-semibold flex items-center justify-center gap-1.5 px-3 truncate"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span className="truncate">{globalText}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E2E8F0]">
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={applyToAll} onChange={(e) => setApplyToAll(e.target.checked)} className="accent-[#6722DD] w-4 h-4" />
              <span>Apply to All Buy Buttons (Header, Hero, Pricing, Footer, Sticky Mobile)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={openInNewTab} onChange={(e) => setOpenInNewTab(e.target.checked)} className="accent-[#6722DD] w-4 h-4" />
              <span>Open in New Tab</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={globalUrl}
              target="_blank"
              rel="noreferrer"
              className="h-10 px-3.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8F9FC] text-xs font-semibold flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Test Redirect
            </a>
            <button
              type="button"
              onClick={() => handleGlobalApply(false)}
              className="h-10 px-5 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" /> Save & Apply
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

      {/* Individual Buttons List */}
      <div className="fk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8F9FC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="p-3.5 font-semibold">Button Name</th>
                <th className="p-3.5 font-semibold">Visible Text</th>
                <th className="p-3.5 font-semibold">Action / URL</th>
                <th className="p-3.5 font-semibold">Sync Mode</th>
                <th className="p-3.5 font-semibold">Clicks</th>
                <th className="p-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {buttons.map((b) => (
                <tr key={b.id} className="hover:bg-[#F8F9FC]/60">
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
                  <td className="p-3.5 max-w-[240px] truncate text-[#64748B]">
                    <span className="font-semibold text-[#0F1028] uppercase mr-1.5">{b.action}</span>
                    {b.redirectUrl}
                  </td>
                  <td className="p-3.5">
                    {b.overrideGlobal ? (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">Custom Override</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-[#22C55E]/15 text-[#16A34A] font-semibold">Global Sync</span>
                    )}
                  </td>
                  <td className="p-3.5 font-semibold">{b.clicks}</td>
                  <td className="p-3.5 text-right space-x-1.5">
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
                        loadData();
                      }}
                      className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 align-middle"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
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
              <input
                type="url"
                value={selectedBtn.redirectUrl}
                onChange={(e) => setSelectedBtn({ ...selectedBtn, redirectUrl: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
              />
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
