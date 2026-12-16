import React, { useEffect, useState } from 'react';
import { Bell, Check, Eye, ShoppingBag, X } from 'lucide-react';
import type { SalesPopupConfig } from '../../../../shared/types';
import { apiFetch } from '../../lib/api';

export function SalesPopupsPage() {
  const [popups, setPopups] = useState<SalesPopupConfig[]>([]);
  const [selected, setSelected] = useState<SalesPopupConfig | null>(null);
  const [toast, setToast] = useState('');

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 2800);
  };

  useEffect(() => {
    apiFetch<{ popups: SalesPopupConfig[] }>('/api/admin/popups').then((res) => {
      setPopups(res.popups || []);
      setSelected(res.popups?.[0] || null);
    });
  }, []);

  const handleSave = async () => {
    if (!selected) return;
    await apiFetch('/api/admin/popups', { method: 'POST', body: JSON.stringify(selected) });
    const res = await apiFetch<{ popups: SalesPopupConfig[] }>('/api/admin/popups');
    setPopups(res.popups);
    showToast('Sales popup settings saved!');
  };

  if (!selected) return null;

  return (
    <div className="space-y-5 max-w-3xl">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1130] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[26px] font-bold text-[#0F1028]">
          <span className="text-[#8543F8] mr-2">11</span>Sales Popups
        </h1>
        <div className="flex gap-2">
          {popups.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelected(p)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                selected.id === p.id ? 'bg-[#6722DD] text-white border-[#6722DD]' : 'bg-white border-[#E2E8F0]'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Verified Orders Toggle Card matching Reference Image 02 */}
      <div className="fk-card p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#F3EDFF] text-[#6722DD] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-bold text-[#0F1028]">
              {selected.mode === 'verified_orders'
                ? 'Verified Orders'
                : selected.mode === 'demo_labeled'
                  ? 'Demo Sales Popup (Labeled)'
                  : 'Promotional Announcement'}
            </div>
            <p className="text-xs text-[#64748B]">
              {selected.mode === 'verified_orders'
                ? 'Show real verified order notifications on your store.'
                : 'Preview / demonstration popup — always clearly labeled as Demo.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={selected.enabled}
          onClick={() => setSelected({ ...selected, enabled: !selected.enabled })}
          className={`w-12 h-6 rounded-full transition relative shrink-0 ${selected.enabled ? 'bg-[#6722DD]' : 'bg-slate-300'}`}
        >
          <span
            className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
              selected.enabled ? 'translate-x-6' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {/* Mode & Style Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <label className="block font-semibold text-[#64748B] mb-1">Popup Mode</label>
          <select
            value={selected.mode}
            onChange={(e) => setSelected({ ...selected, mode: e.target.value as SalesPopupConfig['mode'] })}
            className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white font-medium"
          >
            <option value="verified_orders">Mode 01: Real Verified Sales</option>
            <option value="demo_labeled">Mode 02: Demo Preview (Labeled)</option>
            <option value="announcement">Mode 03: Announcement</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-[#64748B] mb-1">Popup style</label>
          <select
            value={selected.style}
            onChange={(e) => setSelected({ ...selected, style: e.target.value as SalesPopupConfig['style'] })}
            className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white font-medium"
          >
            <option value="Modern">Modern</option>
            <option value="Minimal">Minimal</option>
            <option value="Dark Glass">Dark Glass</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-[#64748B] mb-1">Position</label>
          <select
            value={selected.position}
            onChange={(e) => setSelected({ ...selected, position: e.target.value as SalesPopupConfig['position'] })}
            className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white font-medium"
          >
            <option value="bottom-left">Bottom Left</option>
            <option value="bottom-right">Bottom Right</option>
            <option value="top-left">Top Left</option>
            <option value="top-right">Top Right</option>
            <option value="bottom-center">Bottom Center</option>
          </select>
        </div>
      </div>

      {/* Demo Preview Card matching Reference Image 02 */}
      <div className="rounded-2xl p-5 bg-gradient-to-br from-[#F3EDFF] via-[#FAF8FF] to-[#EDE9FE] border border-[#8543F8]/20 space-y-3">
        <div className="text-sm font-bold text-[#0F1028]">Demo Preview</div>
        <div className="bg-white rounded-2xl p-4 shadow-md border border-[#E2E8F0] flex items-center gap-3.5 max-w-md">
          <div className="w-11 h-11 rounded-xl bg-[#F3EDFF] text-[#6722DD] flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-[#0F1028] flex items-center gap-2">
              <span>
                {selected.mode === 'verified_orders'
                  ? 'New order (Verified)'
                  : selected.mode === 'demo_labeled'
                    ? 'Demo Alert (Sample)'
                    : 'Special Offer'}
              </span>
            </div>
            <div className="text-xs text-[#64748B] mt-0.5">
              {selected.sampleCustomerName} {selected.customMessage} for <strong>₹{selected.sampleAmount}</strong>
            </div>
          </div>
          <X className="w-4 h-4 text-[#64748B] shrink-0" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <a
          href="/?preview=1"
          target="_blank"
          rel="noreferrer"
          className="h-11 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] font-semibold flex items-center justify-center gap-2"
        >
          <Eye className="w-4 h-4" /> Preview
        </a>
        <button
          type="button"
          onClick={handleSave}
          className="h-11 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white font-semibold flex items-center justify-center gap-2"
        >
          <Check className="w-4 h-4" /> Save Changes
        </button>
      </div>
    </div>
  );
}
