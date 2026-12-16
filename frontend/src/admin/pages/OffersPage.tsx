import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Eye, Gift, Plus, Tag, Trash2 } from 'lucide-react';
import type { OfferCoupon } from '../../../../shared/types';
import { apiFetch } from '../../lib/api';

export function OffersPage() {
  const [offers, setOffers] = useState<OfferCoupon[]>([]);
  const [code, setCode] = useState('SAVE20');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState(20);
  const [expiresOn, setExpiresOn] = useState('2027-01-31');
  const [countdownEnabled, setCountdownEnabled] = useState(true);
  const [toast, setToast] = useState('');

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 2800);
  };

  const loadOffers = async () => {
    const res = await apiFetch<{ offers: OfferCoupon[] }>('/api/admin/offers');
    setOffers(res.offers || []);
  };

  useEffect(() => {
    loadOffers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/offers', {
      method: 'POST',
      body: JSON.stringify({
        code: code.toUpperCase().trim(),
        discountType,
        discountValue,
        expiresOn,
        countdownEnabled,
        active: true,
        bannerText: `Use code ${code.toUpperCase()} for ${discountType === 'percentage' ? `${discountValue}% OFF` : `₹${discountValue} OFF`}`
      })
    });
    await loadOffers();
    showToast(`Offer ${code.toUpperCase()} saved & active!`);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1130] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      <h1 className="text-[26px] font-bold text-[#0F1028]">
        <span className="text-[#8543F8] mr-2">12</span>Offers
      </h1>

      {/* Create Offer Form + Ticket Preview matching Reference Image 02 */}
      <form onSubmit={handleCreate} className="fk-card p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] items-center gap-3 text-sm">
          <label className="font-semibold text-[#0F1028]">Coupon code</label>
          <div className="relative">
            <Tag className="w-4 h-4 text-[#0F1028] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#E2E8F0] font-bold tracking-wider"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] items-center gap-3 text-sm">
          <label className="font-semibold text-[#0F1028]">Discount</label>
          <div className="flex gap-2.5">
            <div className="flex items-center flex-1 h-11 px-3 rounded-xl border border-[#E2E8F0]">
              <span className="text-[#64748B] mr-2 font-semibold">{discountType === 'percentage' ? '%' : '₹'}</span>
              <input
                type="number"
                required
                min={1}
                value={discountValue}
                onChange={(e) => setDiscountValue(Number(e.target.value))}
                className="w-full focus:outline-none font-semibold"
              />
            </div>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
              className="h-11 px-3.5 rounded-xl border border-[#E2E8F0] bg-white font-medium"
            >
              <option value="percentage">% Off</option>
              <option value="fixed">₹ Flat Off</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] items-center gap-3 text-sm">
          <label className="font-semibold text-[#0F1028]">Expires on</label>
          <div className="relative">
            <Calendar className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={expiresOn}
              onChange={(e) => setExpiresOn(e.target.value)}
              className="w-full h-11 pl-10 pr-3 rounded-xl border border-[#E2E8F0]"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-[#64748B]">
          <input
            type="checkbox"
            checked={countdownEnabled}
            onChange={(e) => setCountdownEnabled(e.target.checked)}
            className="accent-[#6722DD]"
          />
          <span>Enable genuine live countdown timer on storefront</span>
        </label>

        {/* Coupon Ticket Card matching Reference Image 02 */}
        <div className="rounded-2xl bg-[#F3EDFF] border border-[#8543F8]/25 p-5 flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-white/80 text-[#6722DD] flex items-center justify-center shrink-0">
            <Gift className="w-9 h-9" />
          </div>
          <div className="border-l-2 border-dashed border-[#8543F8]/35 pl-5">
            <div className="text-2xl font-extrabold text-[#0F1028] tracking-wide">{code || 'SAVE20'}</div>
            <div className="text-sm font-semibold text-[#0F1028]">
              Flat {discountType === 'percentage' ? `${discountValue}% OFF` : `₹${discountValue} OFF`}
            </div>
            <div className="inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full bg-white text-xs font-medium text-[#0F1028] shadow-2xs">
              <Clock className="w-3.5 h-3.5 text-[#6722DD]" /> Expires: {expiresOn}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="h-11 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] text-sm font-semibold flex items-center justify-center gap-2"
          >
            <Eye className="w-4 h-4" /> Preview
          </a>
          <button
            type="submit"
            className="h-11 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Create Offer
          </button>
        </div>
      </form>

      {/* Active Offers List */}
      <div className="fk-card p-4 space-y-2">
        <h2 className="text-sm font-bold mb-2">Active Coupons & Offers</h2>
        {offers.map((o) => (
          <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] text-xs">
            <div>
              <span className="font-extrabold text-sm text-[#6722DD] mr-2">{o.code}</span>
              <span className="font-medium">
                {o.discountType === 'percentage' ? `${o.discountValue}% OFF` : `₹${o.discountValue} OFF`}
              </span>
              <span className="text-[#64748B] ml-2">
                • Used {o.usedCount}/{o.usageLimit} • Expires {o.expiresOn}
              </span>
            </div>
            <button
              type="button"
              onClick={async () => {
                await apiFetch(`/api/admin/offers/${o.id}`, { method: 'DELETE' });
                loadOffers();
              }}
              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
