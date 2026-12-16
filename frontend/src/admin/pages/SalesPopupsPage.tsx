import React, { useEffect, useState } from 'react';
import { Bell, Check, Eye, ShoppingBag, X } from 'lucide-react';
import type { SalesPopupConfig } from '../../../../shared/types';
import { apiFetch } from '../../lib/api';
import { CustomSelect } from '../components/CustomSelect';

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
          <CustomSelect
            value={selected.mode}
            onChange={(val) => setSelected({ ...selected, mode: val as SalesPopupConfig['mode'] })}
            options={[
              { value: 'verified_orders', label: 'Mode 01: Real Verified Sales' },
              { value: 'demo_labeled', label: 'Mode 02: Demo Preview (Labeled)' },
              { value: 'announcement', label: 'Mode 03: Announcement' }
            ]}
          />
        </div>
        <div>
          <label className="block font-semibold text-[#64748B] mb-1">Popup style</label>
          <CustomSelect
            value={selected.style}
            onChange={(val) => setSelected({ ...selected, style: val as SalesPopupConfig['style'] })}
            options={[
              { value: 'Modern', label: 'Modern' },
              { value: 'Minimal', label: 'Minimal' },
              { value: 'Dark Glass', label: 'Dark Glass' }
            ]}
          />
        </div>
        <div>
          <label className="block font-semibold text-[#64748B] mb-1">Position</label>
          <CustomSelect
            value={selected.position}
            onChange={(val) => setSelected({ ...selected, position: val as SalesPopupConfig['position'] })}
            options={[
              { value: 'bottom-left', label: 'Bottom Left' },
              { value: 'bottom-right', label: 'Bottom Right' },
              { value: 'top-left', label: 'Top Left' },
              { value: 'top-right', label: 'Top Right' },
              { value: 'bottom-center', label: 'Bottom Center' }
            ]}
          />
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
