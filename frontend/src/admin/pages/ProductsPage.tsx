import React, { useEffect, useState } from 'react';
import { Copy, Download, Edit3, Package, Plus, Search, Trash2, X } from 'lucide-react';
import type { ProductItem } from '../../../../shared/types';
import { apiFetch } from '../../lib/api';
import { exportToCsv } from '../../lib/exportUtils';
import { CustomSelect } from '../components/CustomSelect';

const EMPTY_PRODUCT: Partial<ProductItem> = {
  name: '',
  slug: '',
  category: 'Online Courses',
  subcategory: 'Digital Products',
  type: 'video_course',
  shortDescription: '',
  fullDescription: '',
  thumbnailUrl: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=900&q=80',
  demoVideoUrl: '',
  originalPrice: 999,
  sellingPrice: 99,
  currency: 'INR',
  status: 'published',
  featured: true,
  themeId: 'creator-academy',
  deliveryMethod: 'protected_file',
  deliveryFileName: 'YouTube-Creator-Mastery-Bundle.pdf',
  googleDriveFileId: '',
  downloadLimit: 5,
  downloadExpiryHours: 168
};

export function ProductsPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [privateFiles, setPrivateFiles] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [editing, setEditing] = useState<Partial<ProductItem> | null>(null);
  const [toast, setToast] = useState('');

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 3000);
  };

  const loadData = async () => {
    const [pRes, dRes] = await Promise.all([
      apiFetch<{ products: ProductItem[] }>('/api/admin/products'),
      apiFetch<{ privateFiles: string[] }>('/api/admin/delivery')
    ]);
    setProducts(pRes.products || []);
    setPrivateFiles(dRes.privateFiles || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await apiFetch('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(editing)
    });
    setEditing(null);
    await loadData();
    showToast('Product saved successfully!');
  };

  const handleDuplicate = async (p: ProductItem) => {
    const copy: Partial<ProductItem> = {
      ...p,
      id: undefined,
      name: `${p.name} (Copy)`,
      slug: `${p.slug}-copy-${Date.now().toString(36)}`
    };
    await apiFetch('/api/admin/products', { method: 'POST', body: JSON.stringify(copy) });
    await loadData();
    showToast('Product duplicated');
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this product?')) return;
    await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    await loadData();
    showToast('Product deleted');
  };

  const filtered = products.filter((p) => {
    const matchesQ =
      !query ||
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.category.toLowerCase().includes(query.toLowerCase()) ||
      p.sku.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = filterStatus === 'all' || p.status === filterStatus;
    return matchesQ && matchesStatus;
  });

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1130] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1028]">Products</h1>
          <p className="text-sm text-[#64748B]">Manage digital courses, e-books, templates, software, gaming & physical products.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'framekit-products.csv',
                products.map((p) => ({
                  ID: p.id,
                  Name: p.name,
                  Category: p.category,
                  Type: p.type,
                  Price: p.sellingPrice,
                  Currency: p.currency,
                  Status: p.status
                }))
              )
            }
            className="h-10 px-3.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => setEditing({ ...EMPTY_PRODUCT })}
            className="h-10 px-4 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products by name, SKU or category..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E2E8F0] bg-white text-sm focus:outline-none focus:border-[#8543F8]"
          />
        </div>
        <CustomSelect
          value={filterStatus}
          onChange={setFilterStatus}
          className="min-w-[165px]"
          options={[
            { value: 'all', label: 'All Statuses' },
            { value: 'published', label: 'Published' },
            { value: 'draft', label: 'Draft' },
            { value: 'archived', label: 'Archived' }
          ]}
        />
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((p) => (
          <div key={p.id} className="fk-card p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex gap-3">
                <img
                  src={p.thumbnailUrl || 'https://placehold.co/120x120'}
                  alt={p.name}
                  className="w-20 h-20 rounded-xl object-cover border border-[#E2E8F0] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F3EDFF] text-[#6722DD]">
                      {p.category}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        p.status === 'published'
                          ? 'bg-[#22C55E]/15 text-[#16A34A]'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#0F1028] mt-1 line-clamp-2">{p.name}</h3>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-base font-bold text-[#0F1028]">
                      {p.currency === 'USD' ? '$' : '₹'}
                      {p.sellingPrice}
                    </span>
                    {p.originalPrice > p.sellingPrice && (
                      <span className="text-xs text-[#64748B] line-through">
                        {p.currency === 'USD' ? '$' : '₹'}
                        {p.originalPrice}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <p className="text-xs text-[#64748B] mt-3 line-clamp-2">{p.shortDescription}</p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0] text-xs">
              <span className="text-[#64748B] flex items-center gap-1">
                <Package className="w-3.5 h-3.5" /> {p.deliveryMethod.replace('_', ' ')}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditing(p)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8F9FC] font-medium flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicate(p)}
                  className="p-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8F9FC]"
                  title="Duplicate"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id)}
                  className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{editing.id ? 'Edit Product' : 'Add New Product'}</h2>
              <button type="button" onClick={() => setEditing(null)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Product Name *</label>
                  <input
                    required
                    type="text"
                    value={editing.name || ''}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={editing.slug || ''}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    placeholder="auto-generated if blank"
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Selling Price</label>
                  <input
                    type="number"
                    required
                    value={editing.sellingPrice ?? 99}
                    onChange={(e) => setEditing({ ...editing, sellingPrice: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Original Price</label>
                  <input
                    type="number"
                    value={editing.originalPrice ?? 999}
                    onChange={(e) => setEditing({ ...editing, originalPrice: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Currency</label>
                  <select
                    value={editing.currency || 'INR'}
                    onChange={(e) => setEditing({ ...editing, currency: e.target.value as 'INR' | 'USD' })}
                    className="w-full h-10 px-2.5 rounded-xl border border-[#E2E8F0] text-sm"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Status</label>
                  <select
                    value={editing.status || 'published'}
                    onChange={(e) => setEditing({ ...editing, status: e.target.value as 'published' | 'draft' | 'archived' })}
                    className="w-full h-10 px-2.5 rounded-xl border border-[#E2E8F0] text-sm"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Category</label>
                  <input
                    type="text"
                    value={editing.category || ''}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Product Type</label>
                  <select
                    value={editing.type || 'ebook'}
                    onChange={(e) => setEditing({ ...editing, type: e.target.value as ProductItem['type'] })}
                    className="w-full h-10 px-2.5 rounded-xl border border-[#E2E8F0]"
                  >
                    <option value="video_course">Video Course</option>
                    <option value="ebook">E-Book</option>
                    <option value="pdf">PDF</option>
                    <option value="zip">ZIP Bundle</option>
                    <option value="template">Canva / Website Template</option>
                    <option value="software">Software Product</option>
                    <option value="gaming">Gaming Product</option>
                    <option value="electronics">Digital Electronics</option>
                    <option value="physical">Physical Product</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Short Description</label>
                <input
                  type="text"
                  value={editing.shortDescription || ''}
                  onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0]"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Full Description</label>
                <textarea
                  rows={3}
                  value={editing.fullDescription || ''}
                  onChange={(e) => setEditing({ ...editing, fullDescription: e.target.value })}
                  className="w-full p-3 rounded-xl border border-[#E2E8F0]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Thumbnail Image URL</label>
                  <input
                    type="text"
                    value={editing.thumbnailUrl || ''}
                    onChange={(e) => setEditing({ ...editing, thumbnailUrl: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Demo Video URL</label>
                  <input
                    type="text"
                    value={editing.demoVideoUrl || ''}
                    onChange={(e) => setEditing({ ...editing, demoVideoUrl: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0]"
                  />
                </div>
              </div>

              {/* Delivery Configuration */}
              <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-3">
                <div className="font-bold text-[#0F1028]">Automatic Delivery Configuration</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Delivery Method</label>
                    <select
                      value={editing.deliveryMethod || 'protected_file'}
                      onChange={(e) => setEditing({ ...editing, deliveryMethod: e.target.value as ProductItem['deliveryMethod'] })}
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E8F0] bg-white"
                    >
                      <option value="protected_file">Protected Private File Download</option>
                      <option value="google_drive">Private Google Drive Access</option>
                      <option value="course_access">Course Access Portal</option>
                      <option value="email_only">Email Confirmation Only</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Protected File</label>
                    <select
                      value={editing.deliveryFileName || ''}
                      onChange={(e) => setEditing({ ...editing, deliveryFileName: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E8F0] bg-white"
                    >
                      {privateFiles.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Google Drive File ID</label>
                    <input
                      type="text"
                      value={editing.googleDriveFileId || ''}
                      onChange={(e) => setEditing({ ...editing, googleDriveFileId: e.target.value })}
                      placeholder="1AbC..."
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E8F0] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Download Limit</label>
                    <input
                      type="number"
                      value={editing.downloadLimit ?? 5}
                      onChange={(e) => setEditing({ ...editing, downloadLimit: Number(e.target.value) })}
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E8F0] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Expiry (Hours)</label>
                    <input
                      type="number"
                      value={editing.downloadExpiryHours ?? 168}
                      onChange={(e) => setEditing({ ...editing, downloadExpiryHours: Number(e.target.value) })}
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E8F0] bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditing(null)} className="h-10 px-4 rounded-xl border border-[#E2E8F0] font-semibold">
                  Cancel
                </button>
                <button type="submit" className="h-10 px-5 rounded-xl bg-[#6722DD] text-white font-semibold">
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
