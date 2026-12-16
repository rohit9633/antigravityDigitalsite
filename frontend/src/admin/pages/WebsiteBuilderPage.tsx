import React, { useEffect, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent
} from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  ArrowUp,
  CloudUpload,
  Copy,
  Download,
  Eye,
  EyeOff,
  GripVertical,
  History,
  Laptop,
  Plus,
  Redo2,
  Save,
  Smartphone,
  Tablet,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import type { PageSection, PageSectionType, ProductItem } from '../../../../shared/types';
import { apiFetch } from '../../lib/api';

const SECTION_TEMPLATES: Array<{ type: PageSectionType; label: string }> = [
  { type: 'announcement', label: 'Announcement Bar' },
  { type: 'header', label: 'Header' },
  { type: 'hero', label: 'Hero Section' },
  { type: 'buy-now', label: 'Buy Now Block' },
  { type: 'highlights', label: 'Product Highlights' },
  { type: 'benefits', label: 'Benefits' },
  { type: 'curriculum', label: 'Course Content' },
  { type: 'gallery', label: 'Product Gallery' },
  { type: 'video-preview', label: 'Video Preview' },
  { type: 'bonuses', label: 'Bonuses' },
  { type: 'pricing', label: 'Pricing' },
  { type: 'reviews', label: 'Reviews' },
  { type: 'faq', label: 'FAQ' },
  { type: 'final-cta', label: 'Final CTA' },
  { type: 'footer', label: 'Footer' }
];

function SortableSectionRow({
  section,
  selected,
  onSelect,
  onToggleVisible,
  onDuplicate,
  onDelete,
  onMove
}: {
  section: PageSection;
  selected: boolean;
  onSelect: () => void;
  onToggleVisible: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: section.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={`group flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer transition ${
        selected
          ? 'border-[#8543F8] bg-[#F5F0FF] text-[#0F1028] font-semibold'
          : 'border-[#E2E8F0] bg-white hover:border-[#8543F8]/40 text-[#0F1028]'
      } ${!section.visible ? 'opacity-55' : ''}`}
    >
      <button type="button" {...attributes} {...listeners} className="cursor-grab text-[#64748B] hover:text-[#0F1028]" title="Drag to reorder">
        <GripVertical className="w-3.5 h-3.5" />
      </button>
      <span className="flex-1 truncate">{section.label}</span>
      <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100">
        <button type="button" onClick={(e) => { e.stopPropagation(); onMove(-1); }} className="p-1 hover:bg-slate-200/70 rounded" title="Move Up">
          <ArrowUp className="w-3 h-3" />
        </button>
        <button type="button" onClick={(e) => { e.stopPropagation(); onMove(1); }} className="p-1 hover:bg-slate-200/70 rounded" title="Move Down">
          <ArrowDown className="w-3 h-3" />
        </button>
        <button type="button" onClick={(e) => { e.stopPropagation(); onToggleVisible(); }} className="p-1 hover:bg-slate-200/70 rounded" title="Toggle Visibility">
          {section.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
        </button>
        <button type="button" onClick={(e) => { e.stopPropagation(); onDuplicate(); }} className="p-1 hover:bg-slate-200/70 rounded" title="Duplicate">
          <Copy className="w-3 h-3" />
        </button>
        <button type="button" onClick={(e) => { e.stopPropagation(); onDelete(); }} className="p-1 hover:bg-red-100 text-red-600 rounded" title="Delete">
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

export function WebsiteBuilderPage() {
  const [pageSlug, setPageSlug] = useState('home');
  const [landingPages, setLandingPages] = useState<Array<{ pageSlug: string; title: string }>>([]);
  const [themeId, setThemeId] = useState('creator-academy');
  const [sections, setSections] = useState<PageSection[]>([]);
  const [history, setHistory] = useState<PageSection[][]>([]);
  const [redoStack, setRedoStack] = useState<PageSection[][]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [zoom, setZoom] = useState(100);
  const [rightTab, setRightTab] = useState<'content' | 'style' | 'advanced'>('content');
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [versions, setVersions] = useState<Array<{ id: string; createdAt: string; createdBy: string }>>([]);
  const [showVersions, setShowVersions] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [saveStatus, setSaveStatus] = useState('Saved');
  const [toast, setToast] = useState('');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadBuilder = async (slug = pageSlug) => {
    const [bRes, pRes] = await Promise.all([
      apiFetch<{
        draft: { pageSlug: string; title: string; themeId: string; sections: PageSection[] };
        versions: Array<{ id: string; createdAt: string; createdBy: string }>;
        landingPages: Array<{ pageSlug: string; title: string }>;
      }>(`/api/admin/builder?page=${encodeURIComponent(slug)}`),
      apiFetch<{ products: ProductItem[] }>('/api/admin/products')
    ]);
    setSections(bRes.draft?.sections || []);
    setThemeId(bRes.draft?.themeId || 'creator-academy');
    setSelectedId(bRes.draft?.sections?.[0]?.id || '');
    setVersions(bRes.versions || []);
    setLandingPages(bRes.landingPages || []);
    setProducts(pRes.products || []);
    setHistory([]);
    setRedoStack([]);
    setSaveStatus('Saved');
  };

  useEffect(() => {
    loadBuilder(pageSlug);
  }, [pageSlug]);

  const commitSections = (next: PageSection[]) => {
    setHistory((h) => [...h.slice(-25), sections]);
    setRedoStack([]);
    setSections(next);
    setSaveStatus('Unsaved changes');
  };

  const handleUndo = () => {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setRedoStack((r) => [sections, ...r]);
    setHistory((h) => h.slice(0, -1));
    setSections(prev);
    setSaveStatus('Unsaved changes');
  };

  const handleRedo = () => {
    if (!redoStack.length) return;
    const next = redoStack[0];
    setHistory((h) => [...h, sections]);
    setRedoStack((r) => r.slice(1));
    setSections(next);
    setSaveStatus('Unsaved changes');
  };

  const handleSaveDraft = async () => {
    setSaveStatus('Saving...');
    await apiFetch('/api/admin/builder/draft', {
      method: 'PUT',
      body: JSON.stringify({ pageSlug, themeId, sections })
    });
    setSaveStatus('Draft Saved');
    showToast('Draft saved privately');
  };

  const handlePublish = async () => {
    setSaveStatus('Publishing...');
    await apiFetch('/api/admin/builder/publish', {
      method: 'POST',
      body: JSON.stringify({ pageSlug, themeId, sections })
    });
    setSaveStatus('Published');
    showToast('Published live to storefront!');
    loadBuilder(pageSlug);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = sections.findIndex((s) => s.id === active.id);
    const newIdx = sections.findIndex((s) => s.id === over.id);
    commitSections(arrayMove(sections, oldIdx, newIdx));
  };

  const selectedSection = sections.find((s) => s.id === selectedId) || null;

  const updateSelected = (patch: Partial<PageSection>) => {
    if (!selectedSection) return;
    commitSections(sections.map((s) => (s.id === selectedSection.id ? { ...s, ...patch } : s)));
  };

  const addNewSection = (type: PageSectionType, label: string) => {
    const sec: PageSection = {
      id: `sec_${type}_${Date.now().toString(36)}`,
      type,
      label,
      visible: true,
      mobileVisible: true,
      desktopVisible: true,
      content: {
        heading: `${label} Heading`,
        description: 'Edit this description from the Content tab or click directly on the preview.',
        buttonText: 'Buy Now – ₹99',
        buttonAction: 'checkout',
        alignment: 'center',
        items: [
          { title: 'Key Point 1', description: 'Editable item details' },
          { title: 'Key Point 2', description: 'Editable item details' }
        ]
      },
      style: {
        backgroundColor: '#111827',
        textColor: '#FFFFFF',
        padding: '32px 24px',
        borderRadius: '16px',
        buttonBg: '#22C55E',
        buttonTextColor: '#FFFFFF'
      },
      advanced: { animation: 'fade', sticky: false }
    };
    commitSections([...sections, sec]);
    setSelectedId(sec.id);
    setShowAddMenu(false);
  };

  const duplicateSection = (id: string) => {
    const idx = sections.findIndex((s) => s.id === id);
    if (idx === -1) return;
    const copy: PageSection = {
      ...structuredClone(sections[idx]),
      id: `sec_copy_${Date.now().toString(36)}`,
      label: `${sections[idx].label} (Copy)`
    };
    const next = [...sections];
    next.splice(idx + 1, 0, copy);
    commitSections(next);
    setSelectedId(copy.id);
  };

  const duplicateLandingPage = async () => {
    const newSlug = window.prompt('Enter new landing page URL slug (e.g. offer-99):', `${pageSlug}-v2`);
    if (!newSlug) return;
    const res = await apiFetch<{ draft: { pageSlug: string } }>('/api/admin/builder/duplicate-page', {
      method: 'POST',
      body: JSON.stringify({ sourceSlug: pageSlug, newSlug })
    });
    setPageSlug(res.draft.pageSlug);
    showToast(`Created landing page /landing/${res.draft.pageSlug}`);
  };

  const exportConfig = () => {
    const blob = new Blob([JSON.stringify({ pageSlug, themeId, sections }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `framekit-${pageSlug}-config.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const previewWidthClass =
    viewport === 'mobile' ? 'max-w-[390px]' : viewport === 'tablet' ? 'max-w-[768px]' : 'max-w-full';

  return (
    <div className="flex flex-col gap-3 -m-4 lg:-m-7 min-h-[calc(100vh-4rem)] bg-[#F8F9FC]">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1130] text-white px-4 py-2.5 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      {/* TOP BUILDER TOOLBAR */}
      <div className="bg-white border-b border-[#E2E8F0] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 sticky top-16 z-20">
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={pageSlug}
            onChange={(e) => setPageSlug(e.target.value)}
            className="h-9 px-3 rounded-xl border border-[#E2E8F0] text-xs font-semibold bg-[#F8F9FC]"
          >
            {landingPages.map((p) => (
              <option key={p.pageSlug} value={p.pageSlug}>
                Page: /{p.pageSlug}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={duplicateLandingPage}
            className="h-9 px-2.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8F9FC] text-xs font-medium flex items-center gap-1"
            title="Create / Duplicate Landing Page"
          >
            <Plus className="w-3.5 h-3.5" /> New Page
          </button>

          <div className="h-5 w-px bg-[#E2E8F0] mx-1 hidden sm:block" />

          <button type="button" onClick={handleUndo} disabled={!history.length} className="p-2 rounded-lg border border-[#E2E8F0] disabled:opacity-40" title="Undo">
            <Undo2 className="w-4 h-4" />
          </button>
          <button type="button" onClick={handleRedo} disabled={!redoStack.length} className="p-2 rounded-lg border border-[#E2E8F0] disabled:opacity-40" title="Redo">
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        {/* Device & Zoom Controls */}
        <div className="flex items-center gap-1.5 bg-[#F8F9FC] p-1 rounded-xl border border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => setViewport('desktop')}
            className={`p-1.5 rounded-lg ${viewport === 'desktop' ? 'bg-white text-[#671BE1] shadow-xs' : 'text-[#64748B]'}`}
            title="Desktop View"
          >
            <Laptop className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewport('tablet')}
            className={`p-1.5 rounded-lg ${viewport === 'tablet' ? 'bg-white text-[#671BE1] shadow-xs' : 'text-[#64748B]'}`}
            title="Tablet View"
          >
            <Tablet className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewport('mobile')}
            className={`p-1.5 rounded-lg ${viewport === 'mobile' ? 'bg-white text-[#671BE1] shadow-xs' : 'text-[#64748B]'}`}
            title="Mobile View"
          >
            <Smartphone className="w-4 h-4" />
          </button>
          <span className="h-4 w-px bg-[#E2E8F0] mx-1" />
          <button type="button" onClick={() => setZoom((z) => Math.max(60, z - 10))} className="p-1 text-[#64748B]">
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-semibold w-9 text-center">{zoom}%</span>
          <button type="button" onClick={() => setZoom((z) => Math.min(120, z + 10))} className="p-1 text-[#64748B]">
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Save & Publish */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-medium text-[#64748B] hidden md:inline">{saveStatus}</span>
          <button type="button" onClick={() => setShowVersions((v) => !v)} className="h-9 px-2.5 rounded-xl border border-[#E2E8F0] text-xs font-medium flex items-center gap-1">
            <History className="w-3.5 h-3.5" /> History
          </button>
          <button type="button" onClick={exportConfig} className="h-9 px-2.5 rounded-xl border border-[#E2E8F0] text-xs font-medium flex items-center gap-1" title="Export Page JSON">
            <Download className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={handleSaveDraft} className="h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] text-xs font-semibold flex items-center gap-1.5">
            <Save className="w-3.5 h-3.5" /> Save Draft
          </button>
          <a href={`/?preview=1&page=${pageSlug}`} target="_blank" rel="noreferrer" className="h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" /> Preview
          </a>
          <button type="button" onClick={handlePublish} className="h-9 px-4 rounded-xl bg-[#671BE1] hover:bg-[#5714C4] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm">
            <CloudUpload className="w-3.5 h-3.5" /> Publish
          </button>
        </div>
      </div>

      {/* Version History Drawer */}
      {showVersions && (
        <div className="mx-4 bg-white border border-[#E2E8F0] rounded-xl p-3 flex flex-wrap items-center gap-2 text-xs">
          <strong className="mr-2">Saved Versions:</strong>
          {versions.length === 0 ? (
            <span className="text-[#64748B]">Publish once to create version snapshots.</span>
          ) : (
            versions.slice(0, 6).map((v) => (
              <button
                key={v.id}
                onClick={async () => {
                  await apiFetch(`/api/admin/builder/restore-version/${v.id}`, { method: 'POST' });
                  await loadBuilder(pageSlug);
                  showToast('Restored selected version into draft');
                }}
                className="px-2.5 py-1 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0] hover:border-[#8543F8]"
              >
                Restore {new Date(v.createdAt).toLocaleString()}
              </button>
            ))
          )}
        </div>
      )}

      {/* THREE-COLUMN VISUAL BUILDER */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[270px_1fr_320px] gap-4 px-4 pb-6">
        {/* LEFT COLUMN — PAGE SECTIONS */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-3.5 flex flex-col gap-3 h-fit lg:max-h-[calc(100vh-11rem)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F1028]">Page Sections</h2>
            <button
              type="button"
              onClick={() => setShowAddMenu((v) => !v)}
              className="h-8 px-2.5 rounded-lg bg-[#671BE1] text-white text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Section
            </button>
          </div>

          {showAddMenu && (
            <div className="p-2 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
              {SECTION_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.type}
                  type="button"
                  onClick={() => addNewSection(tpl.type, tpl.label)}
                  className="text-left px-2 py-1.5 rounded-lg bg-white hover:bg-[#8543F8]/10 border border-[#E2E8F0] text-[11px] font-medium truncate"
                >
                  + {tpl.label}
                </button>
              ))}
            </div>
          )}

          <div className="overflow-y-auto space-y-2 pr-0.5">
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
                {sections.map((sec, idx) => (
                  <SortableSectionRow
                    key={sec.id}
                    section={sec}
                    selected={sec.id === selectedId}
                    onSelect={() => setSelectedId(sec.id)}
                    onToggleVisible={() =>
                      commitSections(sections.map((s) => (s.id === sec.id ? { ...s, visible: !s.visible } : s)))
                    }
                    onDuplicate={() => duplicateSection(sec.id)}
                    onDelete={() => commitSections(sections.filter((s) => s.id !== sec.id))}
                    onMove={(dir) => {
                      const target = idx + dir;
                      if (target < 0 || target >= sections.length) return;
                      commitSections(arrayMove(sections, idx, target));
                    }}
                  />
                ))}
              </SortableContext>
            </DndContext>
          </div>
        </div>

        {/* CENTER COLUMN — LIVE WEBSITE PREVIEW */}
        <div className="bg-[#E9ECF3] border border-[#E2E8F0] rounded-2xl p-4 overflow-auto flex justify-center">
          <div
            style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
            className={`w-full ${previewWidthClass} bg-[#080B16] text-white rounded-2xl shadow-xl overflow-hidden border border-[#263048] transition-all`}
          >
            {sections
              .filter((s) => s.visible)
              .map((sec) => {
                const isSelected = sec.id === selectedId;
                return (
                  <div
                    key={sec.id}
                    onClick={() => setSelectedId(sec.id)}
                    style={{
                      backgroundColor: sec.style.backgroundColor || '#080B16',
                      color: sec.style.textColor || '#FFFFFF',
                      padding: sec.style.padding || '28px 24px',
                      textAlign: sec.content.alignment || 'left'
                    }}
                    className={`relative cursor-pointer transition group ${
                      isSelected ? 'ring-2 ring-[#8543F8] ring-inset' : 'hover:ring-1 hover:ring-[#8543F8]/60'
                    }`}
                  >
                    {/* Floating Element Toolbar */}
                    {isSelected && (
                      <div className="absolute top-2 right-2 z-10 flex items-center gap-1 bg-[#671BE1] text-white text-[10px] font-semibold px-2 py-1 rounded-lg shadow">
                        <span>{sec.label}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateSection(sec.id);
                          }}
                          className="p-0.5 hover:bg-white/20 rounded"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            commitSections(sections.filter((s) => s.id !== sec.id));
                          }}
                          className="p-0.5 hover:bg-red-500 rounded"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {sec.content.badge && (
                      <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-[#7C3AED]/25 text-[#C4B5FD] mb-2">
                        {sec.content.badge}
                      </span>
                    )}

                    {sec.content.heading && (
                      <h3
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) =>
                          commitSections(
                            sections.map((s) =>
                              s.id === sec.id
                                ? { ...s, content: { ...s.content, heading: e.currentTarget.textContent || '' } }
                                : s
                            )
                          )
                        }
                        className="text-lg sm:text-2xl font-bold outline-none focus:ring-1 focus:ring-[#8543F8] rounded px-1"
                      >
                        {sec.content.heading}
                      </h3>
                    )}

                    {sec.content.description && (
                      <p
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) =>
                          commitSections(
                            sections.map((s) =>
                              s.id === sec.id
                                ? { ...s, content: { ...s.content, description: e.currentTarget.textContent || '' } }
                                : s
                            )
                          )
                        }
                        className="text-xs sm:text-sm opacity-85 mt-2 max-w-2xl outline-none focus:ring-1 focus:ring-[#8543F8] rounded px-1"
                      >
                        {sec.content.description}
                      </p>
                    )}

                    {sec.content.imageUrl && (
                      <img src={sec.content.imageUrl} alt={sec.label} className="mt-4 rounded-xl max-h-52 object-cover border border-white/10" />
                    )}

                    {sec.content.items && sec.content.items.length > 0 && (
                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {sec.content.items.slice(0, 4).map((it, idx) => (
                          <div key={idx} className="p-3 rounded-xl bg-white/5 border border-white/10 text-left">
                            <div className="text-xs font-semibold">{it.title}</div>
                            {it.description && <div className="text-[11px] opacity-75 mt-0.5">{it.description}</div>}
                          </div>
                        ))}
                      </div>
                    )}

                    {sec.content.buttonText && (
                      <div className="mt-4">
                        <span
                          style={{
                            backgroundColor: sec.style.buttonBg || '#22C55E',
                            color: sec.style.buttonTextColor || '#FFFFFF'
                          }}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold shadow"
                        >
                          {sec.content.buttonText}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>

        {/* RIGHT COLUMN — ELEMENT SETTINGS (Content / Style / Advanced) */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 h-fit lg:max-h-[calc(100vh-11rem)] overflow-y-auto space-y-4">
          {!selectedSection ? (
            <p className="text-xs text-[#64748B] text-center py-8">Select any section on the left or preview to edit it.</p>
          ) : (
            <>
              <div>
                <div className="text-xs font-bold text-[#671BE1] uppercase tracking-wider">Editing Section</div>
                <input
                  type="text"
                  value={selectedSection.label}
                  onChange={(e) => updateSelected({ label: e.target.value })}
                  className="mt-1 w-full h-9 px-3 rounded-xl border border-[#E2E8F0] text-sm font-bold"
                />
              </div>

              {/* 3 Tabs */}
              <div className="grid grid-cols-3 bg-[#F8F9FC] p-1 rounded-xl border border-[#E2E8F0] text-xs font-semibold">
                {(['content', 'style', 'advanced'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setRightTab(tab)}
                    className={`py-1.5 rounded-lg capitalize transition ${
                      rightTab === tab ? 'bg-[#671BE1] text-white shadow-xs' : 'text-[#64748B]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {rightTab === 'content' && (
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-medium text-[#64748B] mb-1">Badge</label>
                    <input
                      type="text"
                      value={selectedSection.content.badge || ''}
                      onChange={(e) => updateSelected({ content: { ...selectedSection.content, badge: e.target.value } })}
                      className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#64748B] mb-1">Heading</label>
                    <input
                      type="text"
                      value={selectedSection.content.heading || ''}
                      onChange={(e) => updateSelected({ content: { ...selectedSection.content, heading: e.target.value } })}
                      className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#64748B] mb-1">Description</label>
                    <textarea
                      rows={3}
                      value={selectedSection.content.description || ''}
                      onChange={(e) => updateSelected({ content: { ...selectedSection.content, description: e.target.value } })}
                      className="w-full p-2.5 rounded-xl border border-[#E2E8F0]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-medium text-[#64748B] mb-1">Button Name</label>
                      <input
                        type="text"
                        value={selectedSection.content.buttonText || ''}
                        onChange={(e) => updateSelected({ content: { ...selectedSection.content, buttonText: e.target.value } })}
                        className="w-full h-9 px-2.5 rounded-xl border border-[#E2E8F0]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#64748B] mb-1">Action</label>
                      <select
                        value={selectedSection.content.buttonAction || 'checkout'}
                        onChange={(e) =>
                          updateSelected({
                            content: { ...selectedSection.content, buttonAction: e.target.value as 'checkout' | 'redirect' | 'scroll' }
                          })
                        }
                        className="w-full h-9 px-2 rounded-xl border border-[#E2E8F0]"
                      >
                        <option value="checkout">Checkout / Active Mode</option>
                        <option value="redirect">Custom Redirect URL</option>
                        <option value="scroll">Scroll to Pricing</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block font-medium text-[#64748B] mb-1">Linked Product</label>
                    <select
                      value={selectedSection.content.productId || ''}
                      onChange={(e) => updateSelected({ content: { ...selectedSection.content, productId: e.target.value } })}
                      className="w-full h-9 px-2.5 rounded-xl border border-[#E2E8F0]"
                    >
                      <option value="">Default Store Product</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (₹{p.sellingPrice})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-[#64748B] mb-1">Image URL</label>
                    <input
                      type="text"
                      value={selectedSection.content.imageUrl || ''}
                      onChange={(e) => updateSelected({ content: { ...selectedSection.content, imageUrl: e.target.value } })}
                      className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#64748B] mb-1">Video Embed URL</label>
                    <input
                      type="text"
                      value={selectedSection.content.videoUrl || ''}
                      onChange={(e) => updateSelected({ content: { ...selectedSection.content, videoUrl: e.target.value } })}
                      className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#64748B] mb-1">Alignment</label>
                    <select
                      value={selectedSection.content.alignment || 'left'}
                      onChange={(e) =>
                        updateSelected({ content: { ...selectedSection.content, alignment: e.target.value as 'left' | 'center' | 'right' } })
                      }
                      className="w-full h-9 px-2.5 rounded-xl border border-[#E2E8F0]"
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                </div>
              )}

              {rightTab === 'style' && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-medium text-[#64748B] mb-1">Background</label>
                      <input
                        type="color"
                        value={selectedSection.style.backgroundColor || '#080B16'}
                        onChange={(e) => updateSelected({ style: { ...selectedSection.style, backgroundColor: e.target.value } })}
                        className="w-full h-9 p-1 rounded-xl border border-[#E2E8F0]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#64748B] mb-1">Text Color</label>
                      <input
                        type="color"
                        value={selectedSection.style.textColor || '#FFFFFF'}
                        onChange={(e) => updateSelected({ style: { ...selectedSection.style, textColor: e.target.value } })}
                        className="w-full h-9 p-1 rounded-xl border border-[#E2E8F0]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-medium text-[#64748B] mb-1">Button Bg</label>
                      <input
                        type="color"
                        value={selectedSection.style.buttonBg || '#22C55E'}
                        onChange={(e) => updateSelected({ style: { ...selectedSection.style, buttonBg: e.target.value } })}
                        className="w-full h-9 p-1 rounded-xl border border-[#E2E8F0]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#64748B] mb-1">Button Text</label>
                      <input
                        type="color"
                        value={selectedSection.style.buttonTextColor || '#FFFFFF'}
                        onChange={(e) => updateSelected({ style: { ...selectedSection.style, buttonTextColor: e.target.value } })}
                        className="w-full h-9 p-1 rounded-xl border border-[#E2E8F0]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-medium text-[#64748B] mb-1">Padding</label>
                    <input
                      type="text"
                      value={selectedSection.style.padding || '32px 24px'}
                      onChange={(e) => updateSelected({ style: { ...selectedSection.style, padding: e.target.value } })}
                      className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#64748B] mb-1">Border Radius</label>
                    <input
                      type="text"
                      value={selectedSection.style.borderRadius || '16px'}
                      onChange={(e) => updateSelected({ style: { ...selectedSection.style, borderRadius: e.target.value } })}
                      className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0]"
                    />
                  </div>
                </div>
              )}

              {rightTab === 'advanced' && (
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-medium text-[#64748B] mb-1">Element ID</label>
                    <input
                      type="text"
                      value={selectedSection.advanced.elementId || ''}
                      onChange={(e) => updateSelected({ advanced: { ...selectedSection.advanced, elementId: e.target.value } })}
                      className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#64748B] mb-1">Animation</label>
                    <select
                      value={selectedSection.advanced.animation || 'fade'}
                      onChange={(e) =>
                        updateSelected({
                          advanced: { ...selectedSection.advanced, animation: e.target.value as 'none' | 'fade' | 'slide-up' | 'zoom' }
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-xl border border-[#E2E8F0]"
                    >
                      <option value="none">None</option>
                      <option value="fade">Fade</option>
                      <option value="slide-up">Slide Up</option>
                      <option value="zoom">Zoom</option>
                    </select>
                  </div>
                  <label className="flex items-center justify-between py-1">
                    <span>Visible on Mobile</span>
                    <input
                      type="checkbox"
                      checked={selectedSection.mobileVisible}
                      onChange={(e) => updateSelected({ mobileVisible: e.target.checked })}
                    />
                  </label>
                  <label className="flex items-center justify-between py-1">
                    <span>Visible on Desktop</span>
                    <input
                      type="checkbox"
                      checked={selectedSection.desktopVisible}
                      onChange={(e) => updateSelected({ desktopVisible: e.target.checked })}
                    />
                  </label>
                  <div>
                    <label className="block font-medium text-[#64748B] mb-1">Scoped Custom CSS</label>
                    <textarea
                      rows={3}
                      value={selectedSection.advanced.customCss || ''}
                      onChange={(e) => updateSelected({ advanced: { ...selectedSection.advanced, customCss: e.target.value } })}
                      placeholder=".section { ... }"
                      className="w-full p-2.5 rounded-xl border border-[#E2E8F0] font-mono"
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
