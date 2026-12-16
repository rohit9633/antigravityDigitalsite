import React, { useEffect, useState } from 'react';
import { FileText, Grid, List, Lock, Search, Trash2, Upload } from 'lucide-react';
import { apiFetch } from '../../lib/api';

interface MediaItem {
  id: string;
  name: string;
  url: string;
  type: string;
  mimeType: string;
  sizeBytes: number;
  folder: string;
  visibility: 'public' | 'private';
  createdAt: string;
}

export function MediaLibraryPage() {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'public' | 'private'>('all');
  const [query, setQuery] = useState('');
  const [uploadVisibility, setUploadVisibility] = useState<'public' | 'private'>('public');
  const [uploading, setUploading] = useState(false);

  const loadMedia = async () => {
    const res = await apiFetch<{ media: MediaItem[] }>('/api/admin/media');
    setMedia(res.media || []);
  };

  useEffect(() => {
    loadMedia();
  }, []);

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append('file', file);
        form.append('visibility', uploadVisibility);
        form.append('folder', uploadVisibility === 'private' ? 'Paid Products' : 'Website Assets');
        await apiFetch('/api/admin/media/upload', { method: 'POST', body: form });
      }
      await loadMedia();
    } finally {
      setUploading(false);
    }
  };

  const filtered = media.filter((m) => {
    const matchesQ = !query || m.name.toLowerCase().includes(query.toLowerCase()) || m.folder.toLowerCase().includes(query.toLowerCase());
    const matchesVis = visibilityFilter === 'all' || m.visibility === visibilityFilter;
    return matchesQ && matchesVis;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1028]">Media Library</h1>
          <p className="text-sm text-[#64748B]">
            Public website images/videos are strictly isolated from private paid product files.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={uploadVisibility}
            onChange={(e) => setUploadVisibility(e.target.value as 'public' | 'private')}
            className="h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold"
          >
            <option value="public">Upload to: Public Website Assets</option>
            <option value="private">Upload to: Private Paid Products</option>
          </select>

          <label className="h-10 px-4 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : 'Upload Files'}</span>
            <input type="file" multiple className="hidden" onChange={(e) => handleUploadFiles(e.target.files)} />
          </label>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search media by filename or folder..."
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E2E8F0] bg-white text-sm"
            />
          </div>
          <select
            value={visibilityFilter}
            onChange={(e) => setVisibilityFilter(e.target.value as 'all' | 'public' | 'private')}
            className="h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold"
          >
            <option value="all">All Storage</option>
            <option value="public">Public Assets</option>
            <option value="private">Private Paid Products</option>
          </select>
        </div>

        <div className="flex bg-white border border-[#E2E8F0] rounded-xl p-1">
          <button
            type="button"
            onClick={() => setView('grid')}
            className={`p-1.5 rounded-lg ${view === 'grid' ? 'bg-[#6722DD] text-white' : 'text-[#64748B]'}`}
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setView('list')}
            className={`p-1.5 rounded-lg ${view === 'list' ? 'bg-[#6722DD] text-white' : 'text-[#64748B]'}`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {view === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((item) => (
            <div key={item.id} className="fk-card p-3 flex flex-col justify-between gap-2">
              <div className="h-32 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] overflow-hidden flex items-center justify-center relative">
                {item.type === 'image' && item.visibility === 'public' ? (
                  <img src={item.url} alt={item.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center gap-1 text-[#64748B]">
                    {item.visibility === 'private' ? <Lock className="w-6 h-6 text-[#6722DD]" /> : <FileText className="w-6 h-6" />}
                    <span className="text-[11px] uppercase font-bold">{item.type}</span>
                  </div>
                )}
                <span
                  className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    item.visibility === 'private' ? 'bg-[#0F1130] text-white' : 'bg-[#22C55E] text-white'
                  }`}
                >
                  {item.visibility}
                </span>
              </div>
              <div className="text-xs">
                <div className="font-semibold truncate">{item.name}</div>
                <div className="text-[11px] text-[#64748B] flex justify-between mt-1">
                  <span>{Math.round((item.sizeBytes || 0) / 1024)} KB</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/admin/media/${item.id}`, { method: 'DELETE' });
                      loadMedia();
                    }}
                    className="text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="fk-card divide-y divide-[#E2E8F0] text-xs">
          {filtered.map((item) => (
            <div key={item.id} className="p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold truncate">{item.name}</div>
                <div className="text-[#64748B]">
                  {item.folder} • {item.visibility} • {Math.round((item.sizeBytes || 0) / 1024)} KB
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/api/admin/media/${item.id}`, { method: 'DELETE' });
                  loadMedia();
                }}
                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
