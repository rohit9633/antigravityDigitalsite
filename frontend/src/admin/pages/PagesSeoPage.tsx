import React, { useEffect, useState } from 'react';
import { ExternalLink, FileText, Globe, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';

interface PageItem {
  id: string;
  slug: string;
  title: string;
  type: string;
  status: string;
  content?: string;
  seoTitle?: string;
  metaDescription?: string;
  noIndex?: boolean;
}

export function PagesSeoPage() {
  const [pages, setPages] = useState<PageItem[]>([]);
  const [editing, setEditing] = useState<PageItem | null>(null);
  const [toast, setToast] = useState('');

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 2800);
  };

  const loadPages = async () => {
    const res = await apiFetch<{ pages: PageItem[] }>('/api/admin/pages');
    setPages(res.pages || []);
  };

  useEffect(() => {
    loadPages();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await apiFetch('/api/admin/pages', { method: 'POST', body: JSON.stringify(editing) });
    setEditing(null);
    await loadPages();
    showToast('Page & SEO saved!');
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1130] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1028]">Pages & SEO</h1>
          <p className="text-sm text-[#64748B]">Manage landing pages, legal policies, sitemap, and search previews.</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <a
            href="/api/public/sitemap.xml"
            target="_blank"
            rel="noreferrer"
            className="h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white font-semibold flex items-center gap-1.5"
          >
            <Globe className="w-4 h-4 text-[#6722DD]" /> Sitemap XML
          </a>
          <button
            type="button"
            onClick={() =>
              setEditing({
                id: '',
                slug: '',
                title: 'New Custom Page',
                type: 'custom',
                status: 'published',
                content: '',
                seoTitle: '',
                metaDescription: ''
              })
            }
            className="h-10 px-4 rounded-xl bg-[#6722DD] text-white font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Page
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 fk-card divide-y divide-[#E2E8F0]">
          {pages.map((p) => (
            <div key={p.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#F3EDFF] text-[#6722DD] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm text-[#0F1028] truncate">{p.title}</div>
                  <div className="text-[#64748B]">/{p.slug} • {p.type}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded-full font-semibold ${
                    p.status === 'published' ? 'bg-[#22C55E]/15 text-[#16A34A]' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {p.status}
                </span>
                <button
                  type="button"
                  onClick={() => setEditing(p)}
                  className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8F9FC] font-semibold"
                >
                  Edit SEO
                </button>
                <a
                  href={p.slug === 'home' ? '/' : `/page/${p.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1.5 rounded-lg border border-[#E2E8F0]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                {p.slug !== 'home' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/admin/pages/${p.id}`, { method: 'DELETE' });
                      loadPages();
                    }}
                    className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="fk-card p-5 space-y-4 text-xs">
          {editing ? (
            <form onSubmit={handleSave} className="space-y-3">
              <h2 className="text-base font-bold">Edit Page & SEO</h2>
              <div>
                <label className="block font-semibold mb-1">Page Title</label>
                <input
                  required
                  type="text"
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Custom URL Slug</label>
                <input
                  required
                  type="text"
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">SEO Title</label>
                <input
                  type="text"
                  value={editing.seoTitle || ''}
                  onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Meta Description</label>
                <textarea
                  rows={2}
                  value={editing.metaDescription || ''}
                  onChange={(e) => setEditing({ ...editing, metaDescription: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Page Body Content</label>
                <textarea
                  rows={4}
                  value={editing.content || ''}
                  onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-[#E2E8F0]"
                />
              </div>

              {/* Search & WhatsApp Preview */}
              <div className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0]">
                <div className="text-[10px] font-bold text-[#64748B] uppercase mb-1">Google / WhatsApp Preview</div>
                <div className="text-sm font-semibold text-blue-700 truncate">{editing.seoTitle || editing.title}</div>
                <div className="text-[11px] text-emerald-700 truncate">/{editing.slug}</div>
                <div className="text-[11px] text-[#64748B] line-clamp-2 mt-0.5">{editing.metaDescription || 'Page description preview...'}</div>
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditing(null)} className="h-9 px-3 rounded-lg border border-[#E2E8F0]">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-4 rounded-lg bg-[#6722DD] text-white font-semibold">
                  Save Page
                </button>
              </div>
            </form>
          ) : (
            <div className="text-center py-10 text-[#64748B]">Select a page on the left to edit its content & SEO metadata.</div>
          )}
        </div>
      </div>
    </div>
  );
}
