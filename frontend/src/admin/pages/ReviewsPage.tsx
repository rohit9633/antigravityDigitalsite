import React, { useEffect, useState } from 'react';
import { Check, Clock, Eye, EyeOff, Filter, MapPin, Plus, Send, Sparkles, Star, Trash2 } from 'lucide-react';
import type { ReviewItem } from '../../../../shared/types';
import { apiFetch } from '../../lib/api';
import { CustomSelect } from '../components/CustomSelect';

const INDIAN_STATES_AND_UTS = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry'
];

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent'
};

function StarRatingPicker({
  value,
  onChange
}: {
  value: number;
  onChange: (rating: number) => void;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const activeRating = hovered ?? value;

  return (
    <div className="flex items-center gap-2.5 h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white">
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
        {[1, 2, 3, 4, 5].map((starNum) => {
          const filled = starNum <= activeRating;
          return (
            <button
              key={starNum}
              type="button"
              role="radio"
              aria-checked={value === starNum}
              aria-label={`${starNum} Star${starNum > 1 ? 's' : ''}`}
              onMouseEnter={() => setHovered(starNum)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onChange(starNum)}
              className="p-0.5 transition-transform duration-150 hover:scale-125 focus:outline-none cursor-pointer"
            >
              <Star
                className={`w-5 h-5 transition-colors ${
                  filled ? 'text-amber-400 fill-amber-400 drop-shadow-xs' : 'text-slate-300 fill-slate-100'
                }`}
              />
            </button>
          );
        })}
      </div>
      <span className="text-xs font-semibold text-[#0F1028] whitespace-nowrap">
        {activeRating}/5 • {RATING_LABELS[activeRating]}
      </span>
    </div>
  );
}

export function ReviewsPage() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [filter, setFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    customerName: '',
    city: '',
    state: 'Delhi',
    rating: 5,
    comment: '',
    isDemo: false
  });
  const [toast, setToast] = useState('');

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 2800);
  };

  const loadReviews = async () => {
    const res = await apiFetch<{ reviews: ReviewItem[] }>('/api/admin/reviews');
    setReviews(res.reviews || []);
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const updateReview = async (rev: ReviewItem, patch: Partial<ReviewItem>) => {
    await apiFetch('/api/admin/reviews', { method: 'POST', body: JSON.stringify({ ...rev, ...patch }) });
    await loadReviews();
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const location = form.city.trim() ? `${form.city.trim()}, ${form.state}` : form.state;
    await apiFetch('/api/admin/reviews', {
      method: 'POST',
      body: JSON.stringify({
        customerName: form.customerName,
        location,
        state: form.state,
        rating: form.rating,
        comment: form.comment,
        isDemo: form.isDemo,
        status: 'published',
        verifiedPurchase: false
      })
    });
    setAdding(false);
    setForm({ customerName: '', city: '', state: 'Delhi', rating: 5, comment: '', isDemo: false });
    await loadReviews();
    showToast(form.isDemo ? 'Demo review added (clearly labeled)' : 'Customer review saved');
  };

  const filtered = reviews.filter((r) => {
    const statusOk =
      filter === 'all' ? true : filter === 'demo' ? r.isDemo : r.status === filter;
    const stateOk =
      stateFilter === 'all' ||
      (r.state || '').toLowerCase() === stateFilter.toLowerCase() ||
      (r.location || '').toLowerCase().includes(stateFilter.toLowerCase());
    return statusOk && stateOk;
  });

  return (
    <div className="space-y-5 max-w-4xl">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1130] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[26px] font-bold text-[#0F1028]">
          <span className="text-[#8543F8] mr-2">10</span>Reviews
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              await apiFetch('/api/admin/reviews/generate-demo', { method: 'POST' });
              await loadReviews();
              showToast('Generated 3 labeled Demo Reviews for preview');
            }}
            className="h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] text-xs font-semibold flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#8543F8]" /> Demo Review Mode
          </button>
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="h-9 px-3.5 rounded-xl bg-[#6722DD] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Add Review
          </button>
        </div>
      </div>

      {/* Improved Custom Dropdown Filters + Request Review Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <CustomSelect
            value={filter}
            onChange={setFilter}
            icon={<Filter className="w-3.5 h-3.5" />}
            className="min-w-[185px]"
            options={[
              { value: 'all', label: 'All Reviews' },
              { value: 'published', label: 'Published' },
              { value: 'pending', label: 'Pending' },
              { value: 'hidden', label: 'Hidden' },
              { value: 'demo', label: 'Demo Reviews Only' }
            ]}
          />

          <CustomSelect
            value={stateFilter}
            onChange={setStateFilter}
            searchable
            icon={<MapPin className="w-3.5 h-3.5" />}
            className="min-w-[205px]"
            options={[
              { value: 'all', label: 'All Indian States' },
              ...INDIAN_STATES_AND_UTS.map((st) => ({ value: st, label: st }))
            ]}
          />
        </div>

        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(`${window.location.origin}/?review=1`);
            showToast('Review request link copied!');
          }}
          className="h-10 px-4 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-sm font-semibold flex items-center gap-2 shadow-sm"
        >
          <Send className="w-4 h-4" /> Request Review
        </button>
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="fk-card p-5 space-y-4 text-xs">
          <div className="font-bold text-sm text-[#0F1028]">Add Customer Review</div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#64748B] mb-1">Customer Name *</label>
              <input
                required
                placeholder="e.g. Priya Sharma"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#64748B] mb-1">Star Rating</label>
              <StarRatingPicker value={form.rating} onChange={(r) => setForm({ ...form, rating: r })} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#64748B] mb-1">Indian State / UT *</label>
              <CustomSelect
                value={form.state}
                onChange={(val) => setForm({ ...form, state: val })}
                searchable
                icon={<MapPin className="w-3.5 h-3.5" />}
                placeholder="Select Indian State..."
                options={INDIAN_STATES_AND_UTS.map((st) => ({ value: st, label: st }))}
              />
            </div>
            <div>
              <label className="block font-semibold text-[#64748B] mb-1">City (Optional)</label>
              <input
                placeholder="e.g. Jaipur, Lucknow, Pune"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#64748B] mb-1">Review Description *</label>
            <textarea
              required
              rows={2}
              placeholder="Write customer feedback..."
              value={form.comment}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
              className="w-full p-3 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={form.isDemo}
                onChange={(e) => setForm({ ...form, isDemo: e.target.checked })}
                className="accent-[#6722DD] w-4 h-4"
              />
              <span>Mark as Demo Review (never shown as Verified Purchase)</span>
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setAdding(false)} className="h-9 px-3.5 rounded-xl border border-[#E2E8F0] font-semibold">
                Cancel
              </button>
              <button type="submit" className="h-9 px-4 rounded-xl bg-[#6722DD] text-white font-semibold">
                Save Review
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Review Cards matching Reference Image 02 */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="fk-card p-8 text-center text-xs text-[#64748B]">
            No reviews found for the selected filter / Indian state.
          </div>
        ) : (
          filtered.map((rev) => (
            <div key={rev.id} className="fk-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <img
                    src={
                      rev.avatarUrl ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(rev.customerName)}&background=8543F8&color=fff`
                    }
                    alt={rev.customerName}
                    className="w-11 h-11 rounded-full object-cover shrink-0"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#0F1028]">{rev.customerName}</span>
                      {rev.location && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F8F9FC] border border-[#E2E8F0] text-[10px] font-medium text-[#64748B]">
                          <MapPin className="w-3 h-3 text-[#6722DD]" /> {rev.location}
                        </span>
                      )}
                      {rev.isDemo && (
                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-bold">
                          DEMO SAMPLE
                        </span>
                      )}
                      {rev.verifiedPurchase && !rev.isDemo && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-semibold">
                          Verified Purchase
                        </span>
                      )}
                    </div>

                    {/* Interactive Stars on Card too (click to adjust rating) */}
                    <div className="flex items-center gap-0.5 mt-1.5" title="Click a star to update rating">
                      {[1, 2, 3, 4, 5].map((starIdx) => (
                        <button
                          key={starIdx}
                          type="button"
                          onClick={() => updateReview(rev, { rating: starIdx })}
                          className="p-0.5 hover:scale-110 transition-transform cursor-pointer"
                          aria-label={`Set ${starIdx} star rating`}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              starIdx <= rev.rating
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-200 fill-slate-200'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="text-[11px] font-semibold text-[#64748B] ml-1.5">
                        ({rev.rating}/5)
                      </span>
                    </div>

                    <p className="text-sm text-[#0F1028] mt-2">{rev.comment}</p>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 shrink-0 ${
                    rev.status === 'published'
                      ? 'bg-[#22C55E]/15 text-[#16A34A]'
                      : rev.status === 'pending'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {rev.status === 'published' ? <Check className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                  <span className="capitalize">{rev.status}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0] text-xs">
                <button
                  type="button"
                  onClick={() => updateReview(rev, { featured: !rev.featured })}
                  className="h-8 px-3 rounded-lg border border-[#E2E8F0] hover:bg-[#F8F9FC] font-medium flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" /> {rev.featured ? 'Featured' : 'View'}
                </button>
                <button
                  type="button"
                  onClick={() => updateReview(rev, { status: 'published' })}
                  className="h-8 px-3 rounded-lg border border-[#8543F8]/40 bg-[#F3EDFF] text-[#6722DD] font-semibold flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => updateReview(rev, { status: 'hidden' })}
                  className="h-8 px-3 rounded-lg border border-[#E2E8F0] hover:bg-[#F8F9FC] font-medium flex items-center gap-1.5"
                >
                  <EyeOff className="w-3.5 h-3.5" /> Hide
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/admin/reviews/${rev.id}`, { method: 'DELETE' });
                    loadReviews();
                  }}
                  className="h-8 px-2.5 rounded-lg text-red-600 hover:bg-red-50 ml-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
