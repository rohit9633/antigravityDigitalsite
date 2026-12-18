import React, { useEffect, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  FileText,
  Film,
  FolderOpen,
  Globe,
  Grid,
  Image as ImageIcon,
  List,
  Lock,
  Search,
  Trash2,
  Upload
} from 'lucide-react';
import { apiFetch, emitAdminChangePopup } from '../../lib/api';
import { CustomSelect } from '../components/CustomSelect';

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
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'video' | 'pdf' | 'archive'>('all');
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [uploadVisibility, setUploadVisibility] = useState<'public' | 'private'>('public');
  const [uploadFolder, setUploadFolder] = useState<string>('Website Assets');
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
        form.append('folder', uploadFolder || (uploadVisibility === 'private' ? 'Paid Products' : 'Website Assets'));
        await apiFetch('/api/admin/media/upload', { method: 'POST', body: form });
      }
      await loadMedia();
    } finally {
      setUploading(false);
    }
  };

  const uniqueFolders = Array.from(
    new Set(['Website Assets', 'Branding', 'Paid Products', 'Courses', ...media.map((m) => m.folder).filter(Boolean)])
  );

  const typeCounts = {
    all: media.length,
    image: media.filter((m) => m.type === 'image').length,
    video: media.filter((m) => m.type === 'video').length,
    pdf: media.filter((m) => m.type === 'pdf').length,
    archive: media.filter((m) => m.type === 'archive').length
  };

  const filtered = media.filter((m) => {
    const matchesQ =
      !query ||
      m.name.toLowerCase().includes(query.toLowerCase()) ||
      m.folder.toLowerCase().includes(query.toLowerCase());
    const matchesVis = visibilityFilter === 'all' || m.visibility === visibilityFilter;
    const matchesType = typeFilter === 'all' || m.type === typeFilter;
    const matchesFolder = folderFilter === 'all' || m.folder === folderFilter;
    return matchesQ && matchesVis && matchesType && matchesFolder;
  });

  const copyAssetUrl = (item: MediaItem) => {
    navigator.clipboard?.writeText(item.url).catch(() => {});
    setCopiedId(item.id);
    emitAdminChangePopup(`Copied URL: ${item.name}`);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1028]">Media Library</h1>
          <p className="text-sm text-[#64748B]">
            Public website images/videos are strictly isolated from private paid product files.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CustomSelect
            value={uploadVisibility}
            onChange={(val) => {
              const v = val as 'public' | 'private';
              setUploadVisibility(v);
              setUploadFolder(v === 'private' ? 'Paid Products' : 'Website Assets');
            }}
            className="min-w-[215px]"
            options={[
              {
                value: 'public',
                label: 'Upload: Public Assets',
                hint: 'Images, banners, logos',
                icon: <Globe className="w-3.5 h-3.5 text-[#22C55E]" />
              },
              {
                value: 'private',
                label: 'Upload: Private Paid Files',
                hint: 'Protected PDFs, ZIPs, Courses',
                icon: <Lock className="w-3.5 h-3.5 text-[#6722DD]" />
              }
            ]}
          />

          <CustomSelect
            value={uploadFolder}
            onChange={(val) => setUploadFolder(val)}
            searchable
            className="min-w-[165px]"
            icon={<FolderOpen className="w-3.5 h-3.5" />}
            options={uniqueFolders.map((f) => ({ value: f, label: f }))}
          />

          <label className="h-10 px-4 rounded-xl bg-[#6722DD] hover:bg-[#5A1BC8] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-sm">
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : 'Upload Files'}</span>
            <input type="file" multiple className="hidden" onChange={(e) => handleUploadFiles(e.target.files)} />
          </label>
        </div>
      </div>

      {/* Drag & Drop File Upload Zone */}
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleUploadFiles(e.dataTransfer.files);
        }}
        className={`fk-card p-5 border-2 border-dashed flex flex-col sm:flex-row items-center justify-between gap-3 cursor-pointer transition ${
          dragging ? 'border-[#8543F8] bg-[#F3EDFF]/50' : 'border-[#CBD5E1] hover:border-[#8543F8]/70 bg-[#F8F9FC]'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F3EDFF] text-[#6722DD] flex items-center justify-center shrink-0">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-bold text-[#0F1028]">
              {dragging ? 'Drop files here to upload!' : 'Drag & Drop files here or click to browse'}
            </div>
            <div className="text-xs text-[#64748B]">
              Target: <strong>{uploadVisibility === 'private' ? '🔒 Private Paid Products' : '🌐 Public Website Assets'}</strong> • Folder:{' '}
              <strong>{uploadFolder}</strong> (JPG, PNG, WebP, SVG, MP4, PDF, ZIP)
            </div>
          </div>
        </div>
        <span className="px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#6722DD] shrink-0">
          Select Files
        </span>
        <input type="file" multiple className="hidden" onChange={(e) => handleUploadFiles(e.target.files)} />
      </label>

      {/* Premium Filter Bar (Search + File Type Dropdown + Folder Dropdown + Storage Dropdown) */}
      <div className="fk-card p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search media by filename or folder..."
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E2E8F0] bg-white text-xs sm:text-sm"
            />
          </div>

          <CustomSelect
            value={typeFilter}
            onChange={(val) => setTypeFilter(val as typeof typeFilter)}
            className="min-w-[175px]"
            options={[
              {
                value: 'all',
                label: 'All File Types',
                badge: String(typeCounts.all),
                icon: <FileText className="w-3.5 h-3.5" />
              },
              {
                value: 'image',
                label: 'Images',
                hint: 'JPG, PNG, WebP, SVG',
                badge: String(typeCounts.image),
                icon: <ImageIcon className="w-3.5 h-3.5 text-[#22C55E]" />
              },
              {
                value: 'video',
                label: 'Videos',
                hint: 'MP4 video demos',
                badge: String(typeCounts.video),
                icon: <Film className="w-3.5 h-3.5 text-[#8543F8]" />
              },
              {
                value: 'pdf',
                label: 'PDF Documents',
                hint: 'E-books & guides',
                badge: String(typeCounts.pdf),
                icon: <FileText className="w-3.5 h-3.5 text-[#F59E0B]" />
              },
              {
                value: 'archive',
                label: 'ZIP & Bundles',
                hint: 'Courses & software',
                badge: String(typeCounts.archive),
                icon: <Archive className="w-3.5 h-3.5 text-[#0F1028]" />
              }
            ]}
          />

          <CustomSelect
            value={folderFilter}
            onChange={(val) => setFolderFilter(val)}
            searchable
            className="min-w-[165px]"
            icon={<FolderOpen className="w-3.5 h-3.5" />}
            options={[
              { value: 'all', label: 'All Folders', badge: String(media.length) },
              ...uniqueFolders.map((f) => ({
                value: f,
                label: f,
                badge: String(media.filter((m) => m.folder === f).length)
              }))
            ]}
          />

          <CustomSelect
            value={visibilityFilter}
            onChange={(val) => setVisibilityFilter(val as 'all' | 'public' | 'private')}
            className="min-w-[165px]"
            options={[
              { value: 'all', label: 'All Storage', badge: String(media.length) },
              {
                value: 'public',
                label: 'Public Assets',
                badge: String(media.filter((m) => m.visibility === 'public').length),
                icon: <Globe className="w-3.5 h-3.5 text-[#22C55E]" />
              },
              {
                value: 'private',
                label: 'Private Paid Products',
                badge: String(media.filter((m) => m.visibility === 'private').length),
                icon: <Lock className="w-3.5 h-3.5 text-[#6722DD]" />
              }
            ]}
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#64748B]">
            {filtered.length} file{filtered.length === 1 ? '' : 's'}
          </span>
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
      </div>

      {filtered.length === 0 ? (
        <div className="fk-card p-10 text-center text-xs text-[#64748B]">
          No media files match your selected dropdown filters.
        </div>
      ) : view === 'grid' ? (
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
                <div className="font-semibold truncate" title={item.name}>{item.name}</div>
                <div className="text-[10px] text-[#64748B] truncate">{item.folder}</div>
                <div className="text-[11px] text-[#64748B] flex items-center justify-between mt-1.5 gap-1">
                  <span>{Math.round((item.sizeBytes || 0) / 1024)} KB</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyAssetUrl(item)}
                      className="text-[#6722DD] hover:underline inline-flex items-center gap-0.5 font-semibold"
                    >
                      {copiedId === item.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedId === item.id ? 'Copied' : 'URL'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/admin/media/${item.id}`, { method: 'DELETE' });
                        loadMedia();
                      }}
                      className="text-red-600 hover:underline font-semibold"
                    >
                      Delete
                    </button>
                  </div>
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
                  {item.folder} • {item.type.toUpperCase()} • {item.visibility} • {Math.round((item.sizeBytes || 0) / 1024)} KB
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => copyAssetUrl(item)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8F9FC] text-[#6722DD] font-semibold inline-flex items-center gap-1"
                >
                  {copiedId === item.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedId === item.id ? 'Copied' : 'Copy URL'}
                </button>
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
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
