import React, { useEffect, useState } from 'react';
import { Bell, Check, Eye, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { ProductItem, SalesPopupConfig } from '../../../../shared/types';
import { apiFetch } from '../../lib/api';
import { CustomSelect } from '../components/CustomSelect';

export function SalesPopupsPage() {
  const [popups, setPopups] = useState<SalesPopupConfig[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [selected, setSelected] = useState<SalesPopupConfig | null>(null);

  // Top "Create New Order Popup" quick creator
  const [newCustomerName, setNewCustomerName] = useState('Aarav Mehta');
  const [newPrice, setNewPrice] = useState(1299);
  const [newProductId, setNewProductId] = useState('prod-youtube-mastery');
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
    if (prodRes.products?.[0]) setNewProductId(prodRes.products[0].id);
    setSelected((prev) => list.find((p) => p.id === prev?.id) || list[0] || null);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateOrderPopup = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ ok: boolean; popup: SalesPopupConfig }>('/api/admin/popups', {
      method: 'POST',
      body: JSON.stringify({
        name: `New Order: ${newCustomerName}`,
        mode: newMode,
        enabled: newEnabled,
        style: selected?.style || 'Modern',
        position: selected?.position || 'bottom-left',
        animation: selected?.animation || 'slide',
        productId: newProductId,
        customMessage: 'just purchased for',
        sampleCustomerName: newCustomerName.trim() || 'Aarav Mehta',
        sampleLocation: 'India',
        sampleAmount: Number(newPrice || 99)
      })
    });
    const listRes = await apiFetch<{ popups: SalesPopupConfig[] }>('/api/admin/popups');
    setPopups(listRes.popups || []);
    setSelected(res.popup);
  };

  const handleToggleEnabled = async () => {
    if (!selected) return;
    const updated = { ...selected, enabled: !selected.enabled };
    setSelected(updated);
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

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[26px] font-bold text-[#0F1028]">
          <span className="text-[#8543F8] mr-2">11</span>Sales Popups
        </h1>
        <div className="flex flex-wrap gap-2">
          {popups.map((p) => (
            <div key={p.id} className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSelected(p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  selected.id === p.id ? 'bg-[#6722DD] text-white border-[#6722DD]' : 'bg-white border-[#E2E8F0]'
                }`}
              >
                {p.name}
                {p.enabled && <span className="ml-1.5 text-[10px] opacity-85">• ON</span>}
              </button>
              {popups.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDelete(p.id)}
                  title="Delete popup"
                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* TOP SECTION: Create New Order Sales Popup (shows on User page when ON) */}
      <form onSubmit={handleCreateOrderPopup} className="fk-card p-5 space-y-4 border-2 border-[#8543F8]/25">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0F1028]">Create New Order Sales Popup</h2>
            <p className="text-xs text-[#64748B]">
              Create a popup here — when switched ON, it shows live on the User Storefront page as{' '}
              <strong>New order (Verified)</strong>.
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
            <label className="block font-semibold text-[#64748B] mb-1">Product</label>
            <CustomSelect
              value={newProductId}
              onChange={setNewProductId}
              options={products.map((prod) => ({
                value: prod.id,
                label: prod.name,
                hint: `₹${prod.sellingPrice}`
              }))}
            />
          </div>
          <div>
            <label className="block font-semibold text-[#64748B] mb-1">Popup Label Mode</label>
            <CustomSelect
              value={newMode}
              onChange={(v) => setNewMode(v as SalesPopupConfig['mode'])}
              options={[
                { value: 'verified_orders', label: 'New order (Verified)' },
                { value: 'demo_labeled', label: 'Demo Sample (Labeled)' },
                { value: 'announcement', label: 'Announcement' }
              ]}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs text-[#64748B]">
            Live Preview Text:{' '}
            <strong className="text-[#0F1028]">
              {newCustomerName || 'Aarav Mehta'} just purchased for ₹{Number(newPrice || 0).toLocaleString('en-IN')}
            </strong>
          </div>
          <button
            type="submit"
            className="h-10 px-4 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Create & Show on Store
          </button>
        </div>
      </form>

      {/* Verified Orders Toggle Card (auto-saves immediately on change) */}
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
          onClick={handleToggleEnabled}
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

      {/* Edit Selected Popup Name, Price, Mode & Style Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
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
          <label className="block font-semibold text-[#64748B] mb-1">Price (₹)</label>
          <input
            type="number"
            value={selected.sampleAmount}
            onChange={(e) => setSelected({ ...selected, sampleAmount: Number(e.target.value) })}
            className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white font-medium"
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
            <div className="text-sm font-bold text-[#0F1028]">{previewTitle}</div>
            <div className="text-xs text-[#64748B] mt-0.5">
              {selected.sampleCustomerName} just purchased for{' '}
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
    </div>
  );
}
