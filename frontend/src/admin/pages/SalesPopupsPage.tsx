import React, { useEffect, useState } from 'react';
import { Bell, Check, Clock, Eye, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { ProductItem, SalesPopupConfig } from '../../../../shared/types';
import { apiFetch } from '../../lib/api';
import { CustomSelect } from '../components/CustomSelect';

export function SalesPopupsPage() {
  const [popups, setPopups] = useState<SalesPopupConfig[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [selected, setSelected] = useState<SalesPopupConfig | null>(null);

  // Top "Create New Order Sales Popup" with Custom Product & Duration Seconds
  const [newCustomerName, setNewCustomerName] = useState('Aarav Mehta');
  const [newPrice, setNewPrice] = useState(1299);
  const [newProductId, setNewProductId] = useState('__custom__');
  const [newCustomProduct, setNewCustomProduct] = useState('YouTube Creator Mastery Course');
  const [newDurationSec, setNewDurationSec] = useState(5);
  const [newMode, setNewMode] = useState<SalesPopupConfig['mode']>('verified_orders');
  const [newEnabled, setNewEnabled] = useState(true);

  const loadData = async () => {
    const [popRes, prodRes] = await Promise.all([
      apiFetch<{ popups: SalesPopupConfig[] }>('/api/admin/popups'),
      apiFetch<{ products: ProductItem[] }>('/api/admin/products')
    ]);
    const list = popRes.popups || [];
    setPopups(list);
    setProducts(prodRes.products || []);
    setSelected((prev) => list.find((p) => p.id === prev?.id) || list[0] || null);
  };

  useEffect(() => {
    loadData();
  }, []);

  const resolvedNewProductName =
    newProductId === '__custom__'
      ? newCustomProduct.trim()
      : products.find((p) => p.id === newProductId)?.name || '';

  const handleCreateOrderPopup = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ ok: boolean; popup: SalesPopupConfig }>('/api/admin/popups', {
      method: 'POST',
      body: JSON.stringify({
        name: `New Order: ${newCustomerName}`,
        mode: newMode,
        enabled: newEnabled,
        style: selected?.style || 'Modern',
        position: 'bottom-left',
        animation: 'slide',
        productId: newProductId === '__custom__' ? '' : newProductId,
        customProductName: resolvedNewProductName,
        customMessage: 'just purchased for',
        sampleCustomerName: newCustomerName.trim() || 'Aarav Mehta',
        sampleLocation: 'India',
        sampleAmount: Number(newPrice || 99),
        displayDurationSec: Math.max(1, Number(newDurationSec || 5)),
        intervalSec: Math.max(2, Number(selected?.intervalSec || 4))
      })
    });
    const listRes = await apiFetch<{ popups: SalesPopupConfig[] }>('/api/admin/popups');
    setPopups(listRes.popups || []);
    setSelected(res.popup);
  };

  const handleTogglePopup = async (target: SalesPopupConfig) => {
    const updated = { ...target, enabled: !target.enabled };
    if (selected?.id === target.id) setSelected(updated);
    await apiFetch('/api/admin/popups', { method: 'POST', body: JSON.stringify(updated) });
    const res = await apiFetch<{ popups: SalesPopupConfig[] }>('/api/admin/popups');
    setPopups(res.popups || []);
  };

  const handleSave = async () => {
    if (!selected) return;
    await apiFetch('/api/admin/popups', { method: 'POST', body: JSON.stringify(selected) });
    const res = await apiFetch<{ popups: SalesPopupConfig[] }>('/api/admin/popups');
    setPopups(res.popups || []);
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/admin/popups/${id}`, { method: 'DELETE' });
    await loadData();
  };

  if (!selected) return null;

  const previewTitle =
    selected.mode === 'announcement'
      ? 'Special Offer'
      : selected.mode === 'demo_labeled'
        ? 'New order (Demo)'
        : 'New order (Verified)';

  const selectedProductLabel =
    selected.customProductName ||
    products.find((p) => p.id === selected.productId)?.name ||
    '';

  const enabledCount = popups.filter((p) => p.enabled).length;

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[26px] font-bold text-[#0F1028]">
          <span className="text-[#8543F8] mr-2">11</span>Sales Popups
        </h1>
        <span className="px-3 py-1.5 rounded-xl bg-[#F3EDFF] text-[#6722DD] text-xs font-semibold">
          {enabledCount} active on store {enabledCount >= 2 ? '• Auto-Sliding from Left Corner' : ''}
        </span>
      </div>

      {/* TOP SECTION: Create New Order Sales Popup (with Custom Product + Seconds Duration) */}
      <form onSubmit={handleCreateOrderPopup} className="fk-card p-5 space-y-4 border-2 border-[#8543F8]/25">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0F1028]">Create New Order Sales Popup</h2>
            <p className="text-xs text-[#64748B]">
              Add a custom product & time in seconds — when 2+ popups are ON, they slide smoothly from the bottom-left corner.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={newEnabled}
              onChange={(e) => setNewEnabled(e.target.checked)}
              className="accent-[#6722DD] w-4 h-4"
            />
            <span>Show on User Page (ON)</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-[#64748B] mb-1">Customer Name *</label>
            <input
              type="text"
              required
              value={newCustomerName}
              onChange={(e) => setNewCustomerName(e.target.value)}
              placeholder="Aarav Mehta"
              className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#64748B] mb-1">Price (₹) *</label>
            <input
              type="number"
              required
              min={1}
              value={newPrice}
              onChange={(e) => setNewPrice(Number(e.target.value))}
              placeholder="1299"
              className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#64748B] mb-1">Select Product / Custom</label>
            <CustomSelect
              value={newProductId}
              onChange={setNewProductId}
              options={[
                { value: '__custom__', label: '+ Custom Product Name' },
                ...products.map((prod) => ({
                  value: prod.id,
                  label: prod.name,
                  hint: `₹${prod.sellingPrice}`
                }))
              ]}
            />
          </div>
          <div>
            <label className="block font-semibold text-[#64748B] mb-1">Popup Label Mode</label>
            <CustomSelect
              value={newMode}
              onChange={(v) => setNewMode(v as SalesPopupConfig['mode'])}
              options={[
                { value: 'verified_orders', label: 'New order (Verified)' },
                { value: 'demo_labeled', label: 'New order (Demo)' },
                { value: 'announcement', label: 'Special Offer' }
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {newProductId === '__custom__' && (
            <div>
              <label className="block font-semibold text-[#64748B] mb-1">Custom Product Name *</label>
              <input
                type="text"
                required
                value={newCustomProduct}
                onChange={(e) => setNewCustomProduct(e.target.value)}
                placeholder="e.g. Instagram Growth Kit"
                className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>
          )}
          <div>
            <label className="block font-semibold text-[#64748B] mb-1">Stay Visible Time (Seconds)</label>
            <div className="relative flex items-center">
              <Clock className="w-4 h-4 text-[#64748B] absolute left-3 pointer-events-none" />
              <input
                type="number"
                min={1}
                max={60}
                value={newDurationSec}
                onChange={(e) => setNewDurationSec(Number(e.target.value))}
                className="w-full h-10 pl-9 pr-14 rounded-xl border border-[#E2E8F0] text-sm"
              />
              <span className="absolute right-3 text-[#64748B] font-semibold">sec</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs text-[#64748B]">
            Preview:{' '}
            <strong className="text-[#0F1028]">
              {newCustomerName || 'Aarav Mehta'} just purchased {resolvedNewProductName ? `${resolvedNewProductName} ` : ''}for ₹
              {Number(newPrice || 0).toLocaleString('en-IN')}
            </strong>{' '}
            <span>({newDurationSec}s)</span>
          </div>
          <button
            type="submit"
            className="h-10 px-4 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Create & Show on Store
          </button>
        </div>
      </form>

      {/* Verified Orders Toggle Card */}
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
              Turn ON to display this popup live on your User Storefront page.
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={selected.enabled}
          onClick={() => handleTogglePopup(selected)}
          className={`w-12 h-6 rounded-full transition relative shrink-0 cursor-pointer ${
            selected.enabled ? 'bg-[#6722DD]' : 'bg-slate-300'
          }`}
        >
          <span
            className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
              selected.enabled ? 'translate-x-6' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {/* Edit Selected Popup Details + Seconds Duration Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        <div>
          <label className="block font-semibold text-[#64748B] mb-1">Customer Name</label>
          <input
            type="text"
            value={selected.sampleCustomerName}
            onChange={(e) => setSelected({ ...selected, sampleCustomerName: e.target.value })}
            className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white font-medium"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#64748B] mb-1">Custom Product Name</label>
          <input
            type="text"
            value={selected.customProductName || ''}
            onChange={(e) => setSelected({ ...selected, customProductName: e.target.value })}
            placeholder={selectedProductLabel || 'Product name'}
            className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white font-medium"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#64748B] mb-1">Price (₹)</label>
          <input
            type="number"
            value={selected.sampleAmount}
            onChange={(e) => setSelected({ ...selected, sampleAmount: Number(e.target.value) })}
            className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white font-medium"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#64748B] mb-1">Stay Visible (Seconds)</label>
          <input
            type="number"
            min={1}
            max={60}
            value={selected.displayDurationSec}
            onChange={(e) => setSelected({ ...selected, displayDurationSec: Number(e.target.value) })}
            className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white font-medium"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#64748B] mb-1">Next Slide Gap (Seconds)</label>
          <input
            type="number"
            min={1}
            max={120}
            value={selected.intervalSec}
            onChange={(e) => setSelected({ ...selected, intervalSec: Number(e.target.value) })}
            className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white font-medium"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#64748B] mb-1">Position</label>
          <CustomSelect
            value={selected.position}
            onChange={(val) => setSelected({ ...selected, position: val as SalesPopupConfig['position'] })}
            options={[
              { value: 'bottom-left', label: 'Bottom Left (Slide from Left)' },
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
        <div className="flex items-center justify-between text-sm font-bold text-[#0F1028]">
          <span>Demo Preview</span>
          <span className="text-xs font-semibold text-[#6722DD]">
            Shows for {selected.displayDurationSec}s • Slide from left corner
          </span>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-md border border-[#E2E8F0] flex items-center gap-3.5 max-w-md">
          <div className="w-11 h-11 rounded-xl bg-[#F3EDFF] text-[#6722DD] flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-[#0F1028]">{previewTitle}</div>
            <div className="text-xs text-[#64748B] mt-0.5">
              {selected.sampleCustomerName} just purchased{' '}
              {selectedProductLabel ? `${selectedProductLabel} ` : ''}for{' '}
              <strong>₹{Number(selected.sampleAmount || 0).toLocaleString('en-IN')}</strong>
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

      {/* BOTTOM SECTION: Admin Sales Alerts — New order (Verified) List & Duration */}
      <section className="fk-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0F1028]">Admin Sales Alerts — New order (Verified)</h2>
            <p className="text-xs text-[#64748B]">
              Manage all New order (Verified) alerts & duration seconds. Turn 2+ alerts ON to auto-slide from the left corner.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {popups.map((p) => {
            const prodName =
              p.customProductName || products.find((pr) => pr.id === p.productId)?.name || '';
            return (
              <div
                key={p.id}
                onClick={() => setSelected(p)}
                className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 cursor-pointer transition text-xs ${
                  selected.id === p.id ? 'border-[#8543F8] bg-[#FAF8FF]' : 'border-[#E2E8F0] bg-[#F8F9FC]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#F3EDFF] text-[#6722DD] flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-[#0F1028] flex flex-wrap items-center gap-2">
                      <span>
                        {p.mode === 'demo_labeled'
                          ? 'New order (Demo)'
                          : p.mode === 'announcement'
                            ? 'Special Offer'
                            : 'New order (Verified)'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-[#E2E8F0] text-[10px] font-semibold text-[#6722DD]">
                        {p.displayDurationSec}s
                      </span>
                    </div>
                    <div className="text-[#64748B] truncate">
                      {p.sampleCustomerName} just purchased {prodName ? `${prodName} ` : ''}for{' '}
                      <strong>₹{Number(p.sampleAmount || 0).toLocaleString('en-IN')}</strong>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={p.enabled}
                    onClick={() => handleTogglePopup(p)}
                    className={`w-10 h-5 rounded-full transition relative cursor-pointer ${
                      p.enabled ? 'bg-[#22C55E]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        p.enabled ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                  {popups.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
