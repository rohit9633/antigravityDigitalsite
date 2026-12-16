import React, { useEffect, useState } from 'react';
import { Check, Clock, Eye, EyeOff, Plus, Send, Sparkles, Star, Trash2 } from 'lucide-react';
import type { ReviewItem } from '../../../../shared/types';
import { apiFetch } from '../../lib/api';

export function ReviewsPage() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [filter, setFilter] = useState('all');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ customerName: '', location: 'India', rating: 5, comment: '', isDemo: false });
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
    await apiFetch('/api/admin/reviews', {
      method: 'POST',
      body: JSON.stringify({ ...form, status: 'published', verifiedPurchase: false })
    });
    setAdding(false);
    setForm({ customerName: '', location: 'India', rating: 5, comment: '', isDemo: false });
    await loadReviews();
    showToast(form.isDemo ? 'Demo review added (clearly labeled)' : 'Customer review saved');
  };

  const filtered = reviews.filter((r) => {
    if (filter === 'all') return true;
    if (filter === 'demo') return r.isDemo;
    return r.status === filter;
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

      {/* Filter + Request Review row matching Reference Image 02 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="h-10 px-3.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-medium min-w-[190px]"
        >
          <option value="all">All Reviews</option>
          <option value="published">Published</option>
          <option value="pending">Pending</option>
          <option value="hidden">Hidden</option>
          <option value="demo">Demo Reviews Only</option>
        </select>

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
        <form onSubmit={handleAdd} className="fk-card p-4 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="Customer Name"
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              className="h-9 px-3 rounded-lg border border-[#E2E8F0]"
            />
            <input
              placeholder="City / Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="h-9 px-3 rounded-lg border border-[#E2E8F0]"
            />
            <select
              value={form.rating}
              onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
              className="h-9 px-3 rounded-lg border border-[#E2E8F0]"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Stars
                </option>
              ))}
            </select>
          </div>
          <textarea
            required
            rows={2}
            placeholder="Review text..."
            value={form.comment}
            onChange={(e) => setForm({ ...form, comment: e.target.value })}
            className="w-full p-2.5 rounded-lg border border-[#E2E8F0]"
          />
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={form.isDemo}
                onChange={(e) => setForm({ ...form, isDemo: e.target.checked })}
              />
              <span>Mark as Demo Review (never shown as Verified Purchase)</span>
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setAdding(false)} className="px-3 py-1.5 rounded-lg border border-[#E2E8F0]">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#6722DD] text-white font-semibold">
                Save Review
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Review Cards matching Reference Image 02 */}
      <div className="space-y-4">
        {filtered.map((rev) => (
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
                  <div className="flex items-center gap-0.5 mt-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${i < rev.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-200'}`}
                      />
                    ))}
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
        ))}
      </div>
    </div>
  );
}
