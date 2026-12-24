import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  Check,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  History,
  Laptop,
  Maximize2,
  Minimize2,
  PanelLeft,
  PanelRight,
  Pin,
  Plus,
  Redo2,
  Save,
  Smartphone,
  Tablet,
  Trash2,
  Undo2,
  Upload,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import type { PageSection, PageSectionType, ProductItem, ThemeDefinition } from '../../../../shared/types';
import { apiFetch } from '../../lib/api';
import { CustomSelect } from '../components/CustomSelect';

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

function sortThemesList(list: ThemeDefinition[]): ThemeDefinition[] {
  return [...list].sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return 0;
  });
}

function rgbToHex(rgb: string, fallback = '#0F1028'): string {
  if (!rgb) return fallback;
  if (rgb.startsWith('#')) return rgb;
  const m = rgb.match(/\d+/g);
  if (!m || m.length < 3) return fallback;
  const hex = m
    .slice(0, 3)
    .map((n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0'))
    .join('');
  return `#${hex}`;
}

interface CustomElementTreeItem {
  idx: number;
  tag: string;
  label: string;
}

interface SelectedCustomElement {
  idx: number;
  tag: string;
  text: string;
  href: string;
  src: string;
  color: string;
  backgroundColor: string;
  fontSize: string;
  padding: string;
  borderRadius: string;
}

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
  const [searchParams, setSearchParams] = useSearchParams();
  const [pageSlug, setPageSlug] = useState('home');
  const [landingPages, setLandingPages] = useState<Array<{ pageSlug: string; title: string }>>([]);
  const [themes, setThemes] = useState<ThemeDefinition[]>([]);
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

  // Full-Page Elementor Editor toggle + Panel visibility in Full Page
  const [fullPage, setFullPage] = useState(false);
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);

  // Custom ZIP HTML Theme Elementor State
  const [customHtmlDoc, setCustomHtmlDoc] = useState<{ html: string; css: string; mappings: Record<string, string> } | null>(null);
  const [customTree, setCustomTree] = useState<CustomElementTreeItem[]>([]);
  const [selectedCustomEl, setSelectedCustomEl] = useState<SelectedCustomElement | null>(null);
  const [iframeHeight, setIframeHeight] = useState<number>(820);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const customElementsRef = useRef<HTMLElement[]>([]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const selectedTheme = themes.find((t) => t.id === themeId) || themes.find((t) => t.active) || themes[0] || null;
  const isCustomTheme = Boolean(selectedTheme?.isCustom);

  const loadBuilder = async (slug = pageSlug) => {
    const [bRes, pRes, tRes] = await Promise.all([
      apiFetch<{
        draft: { pageSlug: string; title: string; themeId: string; sections: PageSection[] };
        versions: Array<{ id: string; createdAt: string; createdBy: string }>;
        landingPages: Array<{ pageSlug: string; title: string }>;
      }>(`/api/admin/builder?page=${encodeURIComponent(slug)}`),
      apiFetch<{ products: ProductItem[] }>('/api/admin/products'),
      apiFetch<{ themes: ThemeDefinition[] }>('/api/admin/themes')
    ]);
    const sorted = sortThemesList(tRes.themes || []);
    setThemes(sorted);
    const qTheme = searchParams.get('theme');
    const resolvedTheme =
      (qTheme && sorted.some((t) => t.id === qTheme) ? qTheme : '') ||
      bRes.draft?.themeId ||
      sorted.find((t) => t.active)?.id ||
      'creator-academy';

    setSections(bRes.draft?.sections || []);
    setThemeId(resolvedTheme);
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

  // Load Custom HTML when picking a Custom ZIP theme
  useEffect(() => {
    setSelectedCustomEl(null);
    setCustomTree([]);
    if (!selectedTheme?.isCustom) {
      setCustomHtmlDoc(null);
      return;
    }
    apiFetch<{ html: string; css: string; mappings: Record<string, string> }>(
      `/api/admin/themes/${selectedTheme.id}/preview-html`
    )
      .then((doc) => setCustomHtmlDoc(doc))
      .catch(() => setCustomHtmlDoc(null));
  }, [themeId, selectedTheme?.isCustom]);

  const pickTheme = (id: string) => {
    setThemeId(id);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('theme', id);
      return next;
    }, { replace: true });
    setSaveStatus('Theme Selected');
  };

  const activatePickedTheme = async (id: string) => {
    const res = await apiFetch<{ themes: ThemeDefinition[] }>(`/api/admin/themes/${id}/activate`, { method: 'POST' });
    setThemes(sortThemesList(res.themes || []));
    setSaveStatus('Active on Store');
  };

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

  // Serialize clean HTML from Custom Theme iframe (stripping our editor helper attributes)
  const serializeCleanCustomHtml = (): string | null => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc?.body) return null;
    const clone = doc.body.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[contenteditable]').forEach((el) => el.removeAttribute('contenteditable'));
    clone.querySelectorAll('[data-fk-selected]').forEach((el) => el.removeAttribute('data-fk-selected'));
    clone.querySelectorAll('[data-fk-hover]').forEach((el) => el.removeAttribute('data-fk-hover'));
    clone.querySelectorAll('[data-fk-idx]').forEach((el) => el.removeAttribute('data-fk-idx'));
    return clone.innerHTML;
  };

  const handleSaveDraft = async () => {
    setSaveStatus('Saving...');
    if (isCustomTheme && customHtmlDoc) {
      const cleanHtml = serializeCleanCustomHtml() || customHtmlDoc.html;
      await apiFetch(`/api/admin/themes/${themeId}/html`, {
        method: 'PUT',
        body: JSON.stringify({ html: cleanHtml, css: customHtmlDoc.css, mappings: customHtmlDoc.mappings })
      });
    }
    await apiFetch('/api/admin/builder/draft', {
      method: 'PUT',
      body: JSON.stringify({ pageSlug, themeId, sections })
    });
    setSaveStatus('Draft Saved');
  };

  const handlePublish = async () => {
    setSaveStatus('Publishing...');
    if (isCustomTheme && customHtmlDoc) {
      const cleanHtml = serializeCleanCustomHtml() || customHtmlDoc.html;
      await apiFetch(`/api/admin/themes/${themeId}/html`, {
        method: 'PUT',
        body: JSON.stringify({ html: cleanHtml, css: customHtmlDoc.css, mappings: customHtmlDoc.mappings })
      });
    }
    if (selectedTheme && !selectedTheme.active) {
      await activatePickedTheme(selectedTheme.id);
    }
    await apiFetch('/api/admin/builder/publish', {
      method: 'POST',
      body: JSON.stringify({ pageSlug, themeId, sections })
    });
    setSaveStatus('Published Live');
    await loadBuilder(pageSlug);
  };

  const uploadBuilderImage = async (file: File, onUrl: (url: string) => void) => {
    const form = new FormData();
    form.append('file', file);
    form.append('visibility', 'public');
    form.append('folder', 'Builder Assets');
    const res = await apiFetch<{ item: { url: string } }>('/api/admin/media/upload', {
      method: 'POST',
      body: form
    });
    if (res.item?.url) onUrl(res.item.url);
  };

  // Attach interactive Elementor click-to-edit listeners inside sandboxed (no scripts) Custom HTML iframe
  const attachIframeEditor = () => {
    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    if (!doc || !doc.body) return;

    // Inject Elementor highlight CSS inside iframe
    let styleEl = doc.head.querySelector('style[data-fk-editor="1"]');
    if (!styleEl) {
      styleEl = doc.createElement('style');
      styleEl.setAttribute('data-fk-editor', '1');
      styleEl.textContent = `
        [data-fk-hover="1"] { outline: 2px dashed #8543F8 !important; outline-offset: 2px !important; cursor: pointer !important; }
        [data-fk-selected="1"] { outline: 2px solid #671BE1 !important; outline-offset: 2px !important; box-shadow: 0 0 0 4px rgba(133,67,248,0.2) !important; }
      `;
      doc.head.appendChild(styleEl);
    }

    const candidates = Array.from(
      doc.body.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6, p, a, button, span, li, img, strong, small')
    ).filter((el) => el.tagName === 'IMG' || (el.textContent || '').trim().length > 0);

    customElementsRef.current = candidates;
    const tree: CustomElementTreeItem[] = candidates.slice(0, 60).map((el, idx) => {
      el.setAttribute('data-fk-idx', String(idx));
      const label =
        el.tagName === 'IMG'
          ? `Image: ${(el as HTMLImageElement).alt || (el as HTMLImageElement).src.slice(-24)}`
          : (el.textContent || '').trim().slice(0, 42);
      return { idx, tag: el.tagName, label };
    });
    setCustomTree(tree);

    const selectElByIndex = (idx: number) => {
      const target = customElementsRef.current[idx];
      if (!target) return;
      doc.querySelectorAll('[data-fk-selected="1"]').forEach((n) => {
        n.removeAttribute('data-fk-selected');
        n.removeAttribute('contenteditable');
      });
      target.setAttribute('data-fk-selected', '1');
      if (target.tagName !== 'IMG') {
        target.setAttribute('contenteditable', 'true');
        target.focus();
      }
      const computed = doc.defaultView?.getComputedStyle(target);
      setSelectedCustomEl({
        idx,
        tag: target.tagName,
        text: target.tagName === 'IMG' ? (target as HTMLImageElement).alt || '' : target.textContent || '',
        href: (target as HTMLAnchorElement).getAttribute('href') || '',
        src: target.tagName === 'IMG' ? (target as HTMLImageElement).getAttribute('src') || '' : '',
        color: rgbToHex(computed?.color || '', '#0F1028'),
        backgroundColor: rgbToHex(computed?.backgroundColor || '', '#FFFFFF'),
        fontSize: computed?.fontSize || '16px',
        padding: target.style.padding || computed?.padding || '',
        borderRadius: target.style.borderRadius || computed?.borderRadius || ''
      });
      setShowRightPanel(true);
    };

    doc.body.onmouseover = (e) => {
      const raw = (e.target as HTMLElement)?.closest?.('[data-fk-idx]') as HTMLElement | null;
      doc.querySelectorAll('[data-fk-hover="1"]').forEach((n) => n.removeAttribute('data-fk-hover'));
      if (raw) raw.setAttribute('data-fk-hover', '1');
    };

    doc.body.onmouseout = () => {
      doc.querySelectorAll('[data-fk-hover="1"]').forEach((n) => n.removeAttribute('data-fk-hover'));
    };

    doc.body.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const raw = (e.target as HTMLElement)?.closest?.('[data-fk-idx]') as HTMLElement | null;
      if (!raw) return;
      const idx = Number(raw.getAttribute('data-fk-idx'));
      if (!Number.isNaN(idx)) selectElByIndex(idx);
    };

    doc.body.oninput = (e) => {
      const raw = e.target as HTMLElement;
      const idx = Number(raw?.getAttribute?.('data-fk-idx'));
      if (!Number.isNaN(idx)) {
        setSaveStatus('Unsaved changes');
        setSelectedCustomEl((prev) =>
          prev && prev.idx === idx ? { ...prev, text: raw.textContent || '' } : prev
        );
      }
    };

    const h = Math.max(680, doc.documentElement.scrollHeight + 40);
    setIframeHeight(h);
  };

  const applyCustomElementPatch = (patch: Partial<SelectedCustomElement>) => {
    if (!selectedCustomEl) return;
    const el = customElementsRef.current[selectedCustomEl.idx];
    if (!el) return;
    const updated = { ...selectedCustomEl, ...patch };
    setSelectedCustomEl(updated);
    if (patch.text !== undefined) {
      if (el.tagName === 'IMG') {
        (el as HTMLImageElement).alt = patch.text;
      } else {
        el.textContent = patch.text;
      }
    }
    if (patch.href !== undefined) {
      el.setAttribute('href', patch.href);
    }
    if (patch.src !== undefined && el.tagName === 'IMG') {
      (el as HTMLImageElement).src = patch.src;
    }
    if (patch.color !== undefined) el.style.color = patch.color;
    if (patch.backgroundColor !== undefined) el.style.backgroundColor = patch.backgroundColor;
    if (patch.fontSize !== undefined) el.style.fontSize = patch.fontSize;
    if (patch.padding !== undefined) el.style.padding = patch.padding;
    if (patch.borderRadius !== undefined) el.style.borderRadius = patch.borderRadius;
    setSaveStatus('Unsaved changes');
  };

  const focusCustomTreeElement = (idx: number) => {
    const doc = iframeRef.current?.contentDocument;
    const el = customElementsRef.current[idx];
    if (!doc || !el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.click();
  };

  const duplicateCustomElement = () => {
    if (!selectedCustomEl) return;
    const el = customElementsRef.current[selectedCustomEl.idx];
    if (!el || !el.parentElement) return;
    const clone = el.cloneNode(true) as HTMLElement;
    clone.removeAttribute('data-fk-selected');
    clone.removeAttribute('contenteditable');
    el.parentElement.insertBefore(clone, el.nextSibling);
    attachIframeEditor();
    setSaveStatus('Unsaved changes');
  };

  const deleteCustomElement = () => {
    if (!selectedCustomEl) return;
    const el = customElementsRef.current[selectedCustomEl.idx];
    if (!el) return;
    el.remove();
    setSelectedCustomEl(null);
    attachIframeEditor();
    setSaveStatus('Unsaved changes');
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
    const pal = selectedTheme?.palette || { bg: '#111827', text: '#FFFFFF', accent: '#22C55E', primary: '#7C3AED' };
    const sec: PageSection = {
      id: `sec_${type}_${Date.now().toString(36)}`,
      type,
      label,
      visible: true,
      mobileVisible: true,
      desktopVisible: true,
      content: {
        heading: `${label} Heading`,
        description: 'Click directly on any text here to edit inline like Elementor.',
        buttonText: 'Buy Now – ₹99',
        buttonAction: 'checkout',
        alignment: 'center',
        items: [
          { title: 'Key Point 1', description: 'Editable item details' },
          { title: 'Key Point 2', description: 'Editable item details' }
        ]
      },
      style: {
        backgroundColor: pal.bg,
        textColor: pal.text,
        padding: '32px 24px',
        borderRadius: '16px',
        buttonBg: pal.accent || '#22C55E',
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
  };

  const exportConfig = () => {
    const blob = new Blob([JSON.stringify({ pageSlug, themeId, sections }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `admin-royal-${pageSlug}-config.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const previewWidthClass =
    viewport === 'mobile' ? 'max-w-[390px]' : viewport === 'tablet' ? 'max-w-[768px]' : 'max-w-full';

  const outerWrapperClass = fullPage
    ? 'fixed inset-0 z-50 bg-[#F8F9FC] flex flex-col overflow-hidden'
    : 'flex flex-col gap-3 -m-4 lg:-m-7 min-h-[calc(100vh-4rem)] bg-[#F8F9FC]';

  const activePal = selectedTheme?.palette || {
    bg: '#080B16',
    surface: '#111827',
    primary: '#7C3AED',
    accent: '#22C55E',
    text: '#FFFFFF',
    muted: '#CBD5E1'
  };

  return (
    <div className={outerWrapperClass}>
      {/* TOP ELEMENTOR BUILDER TOOLBAR */}
      <div className={`bg-white border-b border-[#E2E8F0] px-4 py-2 flex flex-wrap items-center justify-between gap-2 ${fullPage ? '' : 'sticky top-16 z-20'}`}>
        <div className="flex items-center gap-2 flex-wrap">
          <CustomSelect
            size="sm"
            value={pageSlug}
            onChange={(v) => setPageSlug(v)}
            className="min-w-[145px]"
            options={landingPages.map((p) => ({ value: p.pageSlug, label: `Page: /${p.pageSlug}` }))}
          />

          <button
            type="button"
            onClick={duplicateLandingPage}
            className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8F9FC] text-xs font-medium flex items-center gap-1"
            title="Create / Duplicate Landing Page"
          >
            <Plus className="w-3.5 h-3.5" /> New Page
          </button>

          <div className="h-5 w-px bg-[#E2E8F0] mx-0.5 hidden sm:block" />

          <button type="button" onClick={() => setShowLeftPanel((v) => !v)} className={`p-1.5 rounded-lg border ${showLeftPanel ? 'border-[#671BE1] text-[#671BE1] bg-[#F5F0FF]' : 'border-[#E2E8F0]'}`} title="Toggle Left Sections Panel">
            <PanelLeft className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => setShowRightPanel((v) => !v)} className={`p-1.5 rounded-lg border ${showRightPanel ? 'border-[#671BE1] text-[#671BE1] bg-[#F5F0FF]' : 'border-[#E2E8F0]'}`} title="Toggle Right Elementor Inspector">
            <PanelRight className="w-4 h-4" />
          </button>

          {!isCustomTheme && (
            <>
              <button type="button" onClick={handleUndo} disabled={!history.length} className="p-1.5 rounded-lg border border-[#E2E8F0] disabled:opacity-40" title="Undo">
                <Undo2 className="w-4 h-4" />
              </button>
              <button type="button" onClick={handleRedo} disabled={!redoStack.length} className="p-1.5 rounded-lg border border-[#E2E8F0] disabled:opacity-40" title="Redo">
                <Redo2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {/* Viewport & Zoom & Full Page */}
        <div className="flex items-center gap-1.5 bg-[#F8F9FC] p-1 rounded-xl border border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => setViewport('desktop')}
            className={`p-1.5 rounded-lg ${viewport === 'desktop' ? 'bg-white text-[#671BE1] shadow-xs' : 'text-[#64748B]'}`}
            title="Desktop Preview"
          >
            <Laptop className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewport('tablet')}
            className={`p-1.5 rounded-lg ${viewport === 'tablet' ? 'bg-white text-[#671BE1] shadow-xs' : 'text-[#64748B]'}`}
            title="Tablet Preview"
          >
            <Tablet className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewport('mobile')}
            className={`p-1.5 rounded-lg ${viewport === 'mobile' ? 'bg-white text-[#671BE1] shadow-xs' : 'text-[#64748B]'}`}
            title="Mobile Preview"
          >
            <Smartphone className="w-4 h-4" />
          </button>
          <div className="h-4 w-px bg-[#E2E8F0] mx-0.5" />
          <button type="button" onClick={() => setZoom((z) => Math.max(60, z - 10))} className="p-1 text-[#64748B] hover:text-[#0F1028]">
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-semibold w-9 text-center">{zoom}%</span>
          <button type="button" onClick={() => setZoom((z) => Math.min(120, z + 10))} className="p-1 text-[#64748B] hover:text-[#0F1028]">
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <div className="h-4 w-px bg-[#E2E8F0] mx-0.5" />
          <button
            type="button"
            onClick={() => setFullPage((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 ${
              fullPage ? 'bg-[#671BE1] text-white' : 'bg-white text-[#0F1028] border border-[#E2E8F0]'
            }`}
            title="Open Full-Page Elementor Editor"
          >
            {fullPage ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{fullPage ? 'Exit Full Page' : 'Full Page'}</span>
          </button>
        </div>

        {/* Save & Publish */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-medium text-[#64748B] hidden md:inline">{saveStatus}</span>
          <button type="button" onClick={() => setShowVersions((v) => !v)} className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] text-xs font-medium flex items-center gap-1">
            <History className="w-3.5 h-3.5" /> History
          </button>
          <button type="button" onClick={exportConfig} className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] text-xs font-medium flex items-center gap-1" title="Export Page JSON">
            <Download className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={handleSaveDraft} className="h-8 px-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] text-xs font-semibold flex items-center gap-1">
            <Save className="w-3.5 h-3.5" /> Save Draft
          </button>
          <a
            href={`/?preview=1&page=${pageSlug}&theme=${encodeURIComponent(themeId)}`}
            target="_blank"
            rel="noreferrer"
            className="h-8 px-3 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold flex items-center gap-1"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Full Preview
          </a>
          <button type="button" onClick={handlePublish} className="h-8 px-4 rounded-lg bg-[#671BE1] hover:bg-[#5714C4] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm">
            <CloudUpload className="w-3.5 h-3.5" /> Publish
          </button>
        </div>
      </div>

      {/* TOP SMALL THEME THUMBNAIL PICKER STRIP (Pick & Edit Any Theme Live or Available) */}
      <div className="mx-4 bg-white border border-[#E2E8F0] rounded-2xl px-3 py-2.5 flex items-center gap-3 overflow-x-auto">
        <div className="shrink-0 pr-2 border-r border-[#E2E8F0]">
          <div className="text-[11px] font-bold text-[#0F1028]">Pick Theme to Edit</div>
          <div className="text-[10px] text-[#64748B]">{themes.length} themes</div>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto py-0.5">
          {themes.map((t) => {
            const isPicked = t.id === themeId;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => pickTheme(t.id)}
                className={`shrink-0 group flex items-center gap-2 p-1.5 pr-3 rounded-xl border text-left transition cursor-pointer ${
                  isPicked
                    ? 'border-[#671BE1] bg-[#F5F0FF] ring-2 ring-[#8543F8]/20'
                    : 'border-[#E2E8F0] bg-white hover:border-[#8543F8]/50'
                }`}
              >
                <div
                  className="w-11 h-8 rounded-lg shrink-0 flex items-center justify-center text-[9px] font-bold text-white shadow-xs relative"
                  style={{
                    background: `linear-gradient(135deg, ${t.palette.bg} 0%, ${t.palette.primary} 100%)`
                  }}
                >
                  {isPicked && <Check className="w-3.5 h-3.5" />}
                </div>
                <div className="min-w-0 max-w-[140px]">
                  <div className="text-[11px] font-bold text-[#0F1028] truncate">{t.name}</div>
                  <div className="flex items-center gap-1 text-[9px] font-semibold">
                    {t.active && <span className="text-[#16A34A]">🟢 LIVE</span>}
                    {t.pinned && (
                      <span className="text-[#6722DD] inline-flex items-center gap-0.5">
                        <Pin className="w-2.5 h-2.5" /> Pin
                      </span>
                    )}
                    {t.isCustom && <span className="text-[#64748B]">ZIP</span>}
                    {!t.active && !t.pinned && !t.isCustom && <span className="text-[#64748B]">Ready</span>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        {selectedTheme && !selectedTheme.active && (
          <button
            type="button"
            onClick={() => activatePickedTheme(selectedTheme.id)}
            className="ml-auto shrink-0 h-8 px-3 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-white text-xs font-semibold"
          >
            Set "{selectedTheme.name}" Live
          </button>
        )}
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
                }}
                className="px-2.5 py-1 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0] hover:border-[#8543F8]"
              >
                Restore {new Date(v.createdAt).toLocaleString()}
              </button>
            ))
          )}
        </div>
      )}

      {/* THREE-COLUMN ELEMENTOR VISUAL BUILDER */}
      <div
        className={`flex-1 min-h-0 grid gap-4 px-4 pb-6 ${
          showLeftPanel && showRightPanel
            ? 'grid-cols-1 lg:grid-cols-[260px_1fr_320px]'
            : showLeftPanel
              ? 'grid-cols-1 lg:grid-cols-[260px_1fr]'
              : showRightPanel
                ? 'grid-cols-1 lg:grid-cols-[1fr_320px]'
                : 'grid-cols-1'
        }`}
      >
        {/* LEFT COLUMN — SECTIONS OR CUSTOM THEME ELEMENTS */}
        {showLeftPanel && (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-3.5 flex flex-col gap-3 h-fit max-h-full lg:max-h-[calc(100vh-14rem)] overflow-hidden">
            {isCustomTheme ? (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#0F1028]">Page Elements ({customTree.length})</h2>
                  <span className="px-2 py-0.5 rounded bg-purple-100 text-[#671BE1] text-[10px] font-bold">Custom ZIP</span>
                </div>
                <p className="text-[11px] text-[#64748B]">
                  Click anywhere directly on the page preview or pick an element below to edit text, images, buttons & colors.
                </p>
                <div className="overflow-y-auto space-y-1.5 pr-0.5">
                  {customTree.map((item) => (
                    <button
                      key={item.idx}
                      type="button"
                      onClick={() => focusCustomTreeElement(item.idx)}
                      className={`w-full text-left p-2 rounded-xl border text-xs flex items-center gap-2 transition ${
                        selectedCustomEl?.idx === item.idx
                          ? 'border-[#8543F8] bg-[#F5F0FF] font-semibold text-[#0F1028]'
                          : 'border-[#E2E8F0] bg-white hover:border-[#8543F8]/40 text-[#0F1028]'
                      }`}
                    >
                      <span className="px-1.5 py-0.5 rounded bg-[#0F1130] text-white text-[9px] font-mono shrink-0">
                        {item.tag}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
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
              </>
            )}
          </div>
        )}

        {/* CENTER COLUMN — ELEMENTOR LIVE PAGE CANVAS */}
        <div className="bg-[#E9ECF3] border border-[#E2E8F0] rounded-2xl p-4 overflow-auto flex justify-center">
          {isCustomTheme ? (
            <div
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
              className={`w-full ${previewWidthClass} bg-white rounded-2xl shadow-xl overflow-hidden border border-[#CBD5E1] transition-all h-fit`}
            >
              {!customHtmlDoc ? (
                <div className="p-12 text-center text-xs text-[#64748B]">Loading Custom Theme Page Editor...</div>
              ) : (
                <iframe
                  ref={iframeRef}
                  title="Custom Theme Elementor Editor"
                  sandbox="allow-same-origin"
                  onLoad={attachIframeEditor}
                  srcDoc={`<!doctype html><html><head><meta charset="utf-8" /><style>${customHtmlDoc.css}</style></head><body>${customHtmlDoc.html}</body></html>`}
                  style={{ height: `${iframeHeight}px` }}
                  className="w-full bg-white border-0"
                />
              )}
            </div>
          ) : (
            <div
              style={{
                transform: `scale(${zoom / 100})`,
                transformOrigin: 'top center',
                backgroundColor: activePal.bg,
                color: activePal.text,
                fontFamily: selectedTheme?.fontBody || 'Inter, sans-serif'
              }}
              className={`w-full ${previewWidthClass} rounded-2xl shadow-xl overflow-hidden border border-[#263048] transition-all h-fit`}
            >
              {sections
                .filter((s) => s.visible)
                .map((sec, secIdx) => {
                  const isSelected = sec.id === selectedId;
                  const bgColor =
                    sec.style.backgroundColor && sec.style.backgroundColor !== '#080B16'
                      ? sec.style.backgroundColor
                      : secIdx % 2 === 0
                        ? activePal.bg
                        : activePal.surface;
                  const textColor =
                    sec.style.textColor && sec.style.textColor !== '#FFFFFF' ? sec.style.textColor : activePal.text;
                  return (
                    <div
                      key={sec.id}
                      onClick={() => {
                        setSelectedId(sec.id);
                        setShowRightPanel(true);
                      }}
                      style={{
                        backgroundColor: bgColor,
                        color: textColor,
                        padding: sec.style.padding || '32px 24px',
                        textAlign: sec.content.alignment || 'left'
                      }}
                      className={`relative cursor-pointer transition group ${
                        isSelected ? 'ring-2 ring-[#8543F8] ring-inset' : 'hover:ring-1 hover:ring-[#8543F8]/60'
                      }`}
                    >
                      {/* Elementor Floating Section Handle */}
                      <div
                        className={`absolute top-2 right-2 z-10 flex items-center gap-1 bg-[#671BE1] text-white text-[10px] font-semibold px-2 py-1 rounded-lg shadow transition ${
                          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        <span>:: {sec.label}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateSection(sec.id);
                          }}
                          className="p-0.5 hover:bg-white/20 rounded"
                          title="Duplicate Section"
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
                          title="Delete Section"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      {sec.content.badge && (
                        <span
                          contentEditable
                          suppressContentEditableWarning
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(sec.id);
                            setRightTab('content');
                          }}
                          onBlur={(e) =>
                            commitSections(
                              sections.map((s) =>
                                s.id === sec.id
                                  ? { ...s, content: { ...s.content, badge: e.currentTarget.textContent || '' } }
                                  : s
                              )
                            )
                          }
                          style={{ backgroundColor: `${activePal.primary}25`, color: activePal.primary }}
                          className="inline-block px-3 py-1 rounded-full text-[11px] font-bold mb-2 outline-none focus:ring-1 focus:ring-[#8543F8]"
                        >
                          {sec.content.badge}
                        </span>
                      )}

                      {sec.content.heading && (
                        <h3
                          contentEditable
                          suppressContentEditableWarning
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(sec.id);
                            setRightTab('content');
                          }}
                          onBlur={(e) =>
                            commitSections(
                              sections.map((s) =>
                                s.id === sec.id
                                  ? { ...s, content: { ...s.content, heading: e.currentTarget.textContent || '' } }
                                  : s
                              )
                            )
                          }
                          style={{ fontFamily: selectedTheme?.fontHeading || 'inherit' }}
                          className="text-lg sm:text-2xl font-bold outline-none focus:ring-2 focus:ring-[#8543F8] rounded px-1"
                        >
                          {sec.content.heading}
                        </h3>
                      )}

                      {sec.content.description && (
                        <p
                          contentEditable
                          suppressContentEditableWarning
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(sec.id);
                            setRightTab('content');
                          }}
                          onBlur={(e) =>
                            commitSections(
                              sections.map((s) =>
                                s.id === sec.id
                                  ? { ...s, content: { ...s.content, description: e.currentTarget.textContent || '' } }
                                  : s
                              )
                            )
                          }
                          className="text-xs sm:text-sm opacity-85 mt-2 max-w-2xl outline-none focus:ring-2 focus:ring-[#8543F8] rounded px-1"
                        >
                          {sec.content.description}
                        </p>
                      )}

                      {sec.content.imageUrl && (
                        <img src={sec.content.imageUrl} alt={sec.label} className="mt-4 rounded-xl max-h-56 object-cover border border-white/10" />
                      )}

                      {sec.content.items && sec.content.items.length > 0 && (
                        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {sec.content.items.map((it, idx) => (
                            <div
                              key={idx}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedId(sec.id);
                                setRightTab('content');
                              }}
                              className="p-3 rounded-xl bg-white/5 border border-white/15 text-left hover:border-[#8543F8]"
                            >
                              <div
                                contentEditable
                                suppressContentEditableWarning
                                onBlur={(e) => {
                                  const val = e.currentTarget.textContent || '';
                                  const nextItems = (sec.content.items || []).map((item, i) =>
                                    i === idx ? { ...item, title: val } : item
                                  );
                                  commitSections(
                                    sections.map((s) =>
                                      s.id === sec.id ? { ...s, content: { ...s.content, items: nextItems } } : s
                                    )
                                  );
                                }}
                                className="text-xs font-semibold outline-none focus:ring-1 focus:ring-[#8543F8] rounded px-0.5"
                              >
                                {it.title}
                              </div>
                              {it.description !== undefined && (
                                <div
                                  contentEditable
                                  suppressContentEditableWarning
                                  onBlur={(e) => {
                                    const val = e.currentTarget.textContent || '';
                                    const nextItems = (sec.content.items || []).map((item, i) =>
                                      i === idx ? { ...item, description: val } : item
                                    );
                                    commitSections(
                                      sections.map((s) =>
                                        s.id === sec.id ? { ...s, content: { ...s.content, items: nextItems } } : s
                                      )
                                    );
                                  }}
                                  className="text-[11px] opacity-75 mt-0.5 outline-none focus:ring-1 focus:ring-[#8543F8] rounded px-0.5"
                                >
                                  {it.description}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {sec.content.buttonText && (
                        <div className="mt-4">
                          <span
                            contentEditable
                            suppressContentEditableWarning
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedId(sec.id);
                              setRightTab('content');
                            }}
                            onBlur={(e) =>
                              commitSections(
                                sections.map((s) =>
                                  s.id === sec.id
                                    ? { ...s, content: { ...s.content, buttonText: e.currentTarget.textContent || '' } }
                                    : s
                                )
                              )
                            }
                            style={{
                              backgroundColor: sec.style.buttonBg || activePal.accent || '#22C55E',
                              color: sec.style.buttonTextColor || '#FFFFFF'
                            }}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold shadow outline-none focus:ring-2 focus:ring-white"
                          >
                            {sec.content.buttonText}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN — ELEMENTOR INSPECTOR */}
        {showRightPanel && (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 h-fit max-h-full lg:max-h-[calc(100vh-14rem)] overflow-y-auto space-y-4">
            {isCustomTheme ? (
              !selectedCustomEl ? (
                <div className="text-center py-8 space-y-2 text-xs text-[#64748B]">
                  <div className="font-bold text-[#0F1028] text-sm">Elementor Custom Theme Editor</div>
                  <p>Click on any heading, paragraph, price, image, or button inside the live page to edit it directly!</p>
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold text-[#671BE1] uppercase tracking-wider">Editing Element</div>
                      <div className="text-sm font-bold text-[#0F1028]">&lt;{selectedCustomEl.tag.toLowerCase()}&gt;</div>
                    </div>
                    <div className="flex gap-1">
                      <button type="button" onClick={duplicateCustomElement} className="p-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8F9FC]" title="Duplicate Element">
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={deleteCustomElement} className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50" title="Delete Element">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-medium text-[#64748B] mb-1">
                      {selectedCustomEl.tag === 'IMG' ? 'Image Alt Text' : 'Text / Label'}
                    </label>
                    <textarea
                      rows={3}
                      value={selectedCustomEl.text}
                      onChange={(e) => applyCustomElementPatch({ text: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-[#E2E8F0]"
                    />
                  </div>

                  {(selectedCustomEl.tag === 'A' || selectedCustomEl.tag === 'BUTTON') && (
                    <div>
                      <label className="block font-medium text-[#64748B] mb-1">Link / Redirect URL</label>
                      <input
                        type="text"
                        value={selectedCustomEl.href}
                        onChange={(e) => applyCustomElementPatch({ href: e.target.value })}
                        placeholder="https://rzp.io/..."
                        className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0]"
                      />
                    </div>
                  )}

                  {selectedCustomEl.tag === 'IMG' && (
                    <div className="space-y-2">
                      <label className="block font-medium text-[#64748B]">Image URL / Upload</label>
                      <input
                        type="text"
                        value={selectedCustomEl.src}
                        onChange={(e) => applyCustomElementPatch({ src: e.target.value })}
                        className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0]"
                      />
                      <label className="h-8 px-3 rounded-lg bg-[#671BE1] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" /> Upload New Image
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            e.target.files?.[0] &&
                            uploadBuilderImage(e.target.files[0], (url) => applyCustomElementPatch({ src: url }))
                          }
                        />
                      </label>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-medium text-[#64748B] mb-1">Text Color</label>
                      <input
                        type="color"
                        value={selectedCustomEl.color}
                        onChange={(e) => applyCustomElementPatch({ color: e.target.value })}
                        className="w-full h-9 p-1 rounded-xl border border-[#E2E8F0]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#64748B] mb-1">Bg Color</label>
                      <input
                        type="color"
                        value={selectedCustomEl.backgroundColor}
                        onChange={(e) => applyCustomElementPatch({ backgroundColor: e.target.value })}
                        className="w-full h-9 p-1 rounded-xl border border-[#E2E8F0]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-medium text-[#64748B] mb-1">Font Size</label>
                      <input
                        type="text"
                        value={selectedCustomEl.fontSize}
                        onChange={(e) => applyCustomElementPatch({ fontSize: e.target.value })}
                        className="w-full h-9 px-2.5 rounded-xl border border-[#E2E8F0]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#64748B] mb-1">Border Radius</label>
                      <input
                        type="text"
                        value={selectedCustomEl.borderRadius}
                        onChange={(e) => applyCustomElementPatch({ borderRadius: e.target.value })}
                        className="w-full h-9 px-2.5 rounded-xl border border-[#E2E8F0]"
                      />
                    </div>
                  </div>
                </div>
              )
            ) : !selectedSection ? (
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
                        <CustomSelect
                          size="sm"
                          value={selectedSection.content.buttonAction || 'checkout'}
                          onChange={(v) =>
                            updateSelected({
                              content: { ...selectedSection.content, buttonAction: v as 'checkout' | 'redirect' | 'scroll' }
                            })
                          }
                          options={[
                            { value: 'checkout', label: 'Checkout / Active Mode' },
                            { value: 'redirect', label: 'Custom Redirect URL' },
                            { value: 'scroll', label: 'Scroll to Pricing' }
                          ]}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-medium text-[#64748B] mb-1">Linked Product</label>
                      <CustomSelect
                        size="sm"
                        searchable
                        value={selectedSection.content.productId || ''}
                        onChange={(v) => updateSelected({ content: { ...selectedSection.content, productId: v } })}
                        options={[
                          { value: '', label: 'Default Store Product' },
                          ...products.map((p) => ({ value: p.id, label: `${p.name} (₹${p.sellingPrice})` }))
                        ]}
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-medium text-[#64748B]">Image URL</label>
                        <label className="text-[#671BE1] font-semibold cursor-pointer inline-flex items-center gap-1">
                          <Upload className="w-3 h-3" /> Upload
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              e.target.files?.[0] &&
                              uploadBuilderImage(e.target.files[0], (url) =>
                                updateSelected({ content: { ...selectedSection.content, imageUrl: url } })
                              )
                            }
                          />
                        </label>
                      </div>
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
                      <CustomSelect
                        size="sm"
                        value={selectedSection.content.alignment || 'left'}
                        onChange={(v) =>
                          updateSelected({ content: { ...selectedSection.content, alignment: v as 'left' | 'center' | 'right' } })
                        }
                        options={[
                          { value: 'left', label: 'Left' },
                          { value: 'center', label: 'Center' },
                          { value: 'right', label: 'Right' }
                        ]}
                      />
                    </div>

                    {/* Section Cards / Items Editor */}
                    <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#0F1028]">Section Items / Cards</span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextItems = [
                              ...(selectedSection.content.items || []),
                              { title: 'New Item Title', description: 'Editable item details' }
                            ];
                            updateSelected({ content: { ...selectedSection.content, items: nextItems } });
                          }}
                          className="px-2 py-1 rounded-lg bg-[#F5F0FF] text-[#671BE1] font-semibold"
                        >
                          + Add Item
                        </button>
                      </div>
                      {(selectedSection.content.items || []).map((it, idx) => (
                        <div key={idx} className="p-2.5 rounded-xl bg-[#F8F9FC] border border-[#E2E8F0] space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={it.title}
                              onChange={(e) => {
                                const nextItems = (selectedSection.content.items || []).map((item, i) =>
                                  i === idx ? { ...item, title: e.target.value } : item
                                );
                                updateSelected({ content: { ...selectedSection.content, items: nextItems } });
                              }}
                              className="flex-1 h-8 px-2 rounded-lg border border-[#E2E8F0] bg-white font-semibold"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const nextItems = (selectedSection.content.items || []).filter((_, i) => i !== idx);
                                updateSelected({ content: { ...selectedSection.content, items: nextItems } });
                              }}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <input
                            type="text"
                            placeholder="Description..."
                            value={it.description || ''}
                            onChange={(e) => {
                              const nextItems = (selectedSection.content.items || []).map((item, i) =>
                                i === idx ? { ...item, description: e.target.value } : item
                              );
                              updateSelected({ content: { ...selectedSection.content, items: nextItems } });
                            }}
                            className="w-full h-8 px-2 rounded-lg border border-[#E2E8F0] bg-white"
                          />
                        </div>
                      ))}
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
                          value={selectedSection.style.backgroundColor || activePal.bg}
                          onChange={(e) => updateSelected({ style: { ...selectedSection.style, backgroundColor: e.target.value } })}
                          className="w-full h-9 p-1 rounded-xl border border-[#E2E8F0]"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-[#64748B] mb-1">Text Color</label>
                        <input
                          type="color"
                          value={selectedSection.style.textColor || activePal.text}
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
                          value={selectedSection.style.buttonBg || activePal.accent}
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
                      <CustomSelect
                        size="sm"
                        value={selectedSection.advanced.animation || 'fade'}
                        onChange={(v) =>
                          updateSelected({
                            advanced: { ...selectedSection.advanced, animation: v as 'none' | 'fade' | 'slide-up' | 'zoom' }
                          })
                        }
                        options={[
                          { value: 'none', label: 'None' },
                          { value: 'fade', label: 'Fade' },
                          { value: 'slide-up', label: 'Slide Up' },
                          { value: 'zoom', label: 'Zoom' }
                        ]}
                      />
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
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
