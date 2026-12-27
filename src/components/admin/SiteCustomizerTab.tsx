import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Layers,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Palette,
  RotateCcw,
  Save,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import {
  SECTION_LABELS,
  SiteConfigPreviewContext,
  VisualEditorContext,
  type EditableSectionId,
} from '../../context/VisualEditorContext';
import { AnnouncementBar } from '../AnnouncementBar';
import { Navbar } from '../Navbar';
import { HomePage } from '../../pages/HomePage';
import { Footer } from '../Footer';
import { VisualEditorInspector } from './VisualEditorInspector';
import type { SiteConfig } from '../../types/siteConfig';

const ALL_SECTION_IDS: EditableSectionId[] = [
  'announcement',
  'brand',
  'hero',
  'bestSellers',
  'showcaseBanner',
  'triplyRange',
  'combosRange',
  'comparison',
  'marquee',
  'featuredProduct',
  'collage',
  'countdown',
  'innovationStory',
  'testimonials',
  'legacyStory',
  'newsletter',
  'footer',
  'colors',
];

export const SiteCustomizerTab: React.FC = () => {
  const { siteConfig, updateSiteConfig, resetSiteConfig, showToast } = useStore();

  // Null means follow live siteConfig directly; non-null holds active visual edits
  const [editedDraft, setEditedDraft] = useState<SiteConfig | null>(null);
  const draft = editedDraft ?? siteConfig;

  const [selectedSection, setSelectedSection] = useState<EditableSectionId | null>('hero');
  const [compactZoom, setCompactZoom] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [autoSync, setAutoSync] = useState(true);
  const [previewHeroSlide, setPreviewHeroSlide] = useState<number | null>(null);
  const [previewTestimonial, setPreviewTestimonial] = useState<number | null>(null);

  const previewScrollRef = useRef<HTMLDivElement | null>(null);

  const setDraft = React.useCallback((next: SiteConfig) => {
    setEditedDraft(next);
  }, []);

  React.useEffect(() => {
    if (!autoSync || !editedDraft) return;
    const t = window.setTimeout(() => {
      updateSiteConfig({ ...editedDraft, categories: siteConfig.categories }, true);
      setEditedDraft(null);
    }, 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editedDraft, autoSync]);

  const handleSave = () => {
    updateSiteConfig({ ...draft, categories: siteConfig.categories });
    setEditedDraft(null);
  };

  const handleReset = () => {
    setEditedDraft(null);
    resetSiteConfig();
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${draft.brand.name.toLowerCase()}-site-config.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as SiteConfig;
        if (parsed.brand && parsed.sections && parsed.colors) {
          setEditedDraft(null);
          updateSiteConfig(parsed);
        } else {
          showToast('Invalid configuration file format');
        }
      } catch {
        showToast('Could not parse JSON file');
      }
    };
    reader.readAsText(file);
  };

  const jumpToSection = (id: EditableSectionId) => {
    setSelectedSection(id);
    if (id === 'colors') return;
    window.requestAnimationFrame(() => {
      const target = previewScrollRef.current?.querySelector(`[data-visual-block="${id}"]`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  };

  const editorValue = useMemo(
    () => ({
      isVisualEditing: true,
      selectedSection,
      selectSection: (id: EditableSectionId) => setSelectedSection(id),
      previewHeroSlide,
      setPreviewHeroSlide,
      previewTestimonial,
      setPreviewTestimonial,
    }),
    [selectedSection, previewHeroSlide, previewTestimonial]
  );

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-neutral-100 flex flex-col'
          : 'rounded-2xl border border-neutral-200 bg-neutral-100 overflow-hidden flex flex-col h-[calc(100vh-140px)] min-h-[680px]'
      }
    >
      {/* Top Visual Studio Bar */}
      <div className="bg-white border-b border-neutral-200 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200">
            <MousePointerClick className="w-3.5 h-3.5" />
            <span>Visual Click-to-Edit</span>
          </div>
          <span className="hidden xl:inline text-xs text-neutral-500">
            Website ke kisi bhi section ya banner par click karke change karein
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Preview Zoom Switcher */}
          <button
            type="button"
            onClick={() => setCompactZoom((z) => !z)}
            title="Switch preview zoom (Fit vs 100%)"
            className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold"
          >
            {compactZoom ? (
              <>
                <ZoomIn className="w-3.5 h-3.5" />
                <span>Zoom 80%</span>
              </>
            ) : (
              <>
                <ZoomOut className="w-3.5 h-3.5" />
                <span>Zoom 100%</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSelectedSection('colors')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition ${
              selectedSection === 'colors'
                ? 'bg-[#171717] text-white border-[#171717]'
                : 'border-neutral-300 bg-white hover:bg-neutral-50'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Colors</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold"
            title={isFullscreen ? 'Exit Full Screen' : 'Open Full Screen'}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Exit Full</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Full Screen</span>
              </>
            )}
          </button>

          <label className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 cursor-pointer px-2 py-1 rounded-full border border-neutral-200 bg-[#FAFAFA]">
            <input
              type="checkbox"
              checked={autoSync}
              onChange={(e) => setAutoSync(e.target.checked)}
            />
            Auto-Save
          </label>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#171717] text-white text-xs font-semibold hover:bg-neutral-800"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save & Publish</span>
          </button>

          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-neutral-200 text-xs font-semibold hover:bg-neutral-50"
            title="Open live website"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Main Split Workspace: Live Clickable Website + Contextual Inspector */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* Live Interactive Website Layout Canvas */}
        <div
          ref={previewScrollRef}
          className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 bg-neutral-200/70"
        >
          <div
            className={`mx-auto w-full bg-white rounded-2xl shadow-xl border border-neutral-300 overflow-hidden ${
              compactZoom && !isFullscreen ? 'lg:[zoom:0.8]' : ''
            }`}
          >
            <SiteConfigPreviewContext.Provider value={draft}>
              <VisualEditorContext.Provider value={editorValue}>
                <AnnouncementBar />
                <Navbar />
                <HomePage />
                <Footer />
              </VisualEditorContext.Provider>
            </SiteConfigPreviewContext.Provider>
          </div>
        </div>

        {/* Right Side (or Mobile Bottom Sheet) Inspector Panel */}
        <div
          className={`bg-white border-t lg:border-t-0 lg:border-l border-neutral-200 flex flex-col shrink-0 ${
            selectedSection
              ? 'h-[48vh] lg:h-auto lg:w-[370px] xl:w-[400px]'
              : 'h-auto lg:w-[340px]'
          }`}
        >
          {/* Inspector Header */}
          <div className="px-4 py-3 border-b border-neutral-200 flex items-center justify-between gap-2 bg-[#FAFAFA] shrink-0">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                {selectedSection ? 'Now Editing' : 'Select Section'}
              </p>
              <h3 className="text-sm font-bold truncate">
                {selectedSection ? SECTION_LABELS[selectedSection] : 'Click any block on layout'}
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {selectedSection && (
                <button
                  type="button"
                  onClick={() => setSelectedSection(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-neutral-300 bg-white text-[11px] font-semibold hover:bg-neutral-100"
                >
                  <Layers className="w-3 h-3" /> All
                </button>
              )}
              {selectedSection && (
                <button
                  type="button"
                  onClick={() => setSelectedSection(null)}
                  className="lg:hidden p-1.5 rounded-full hover:bg-neutral-200"
                  aria-label="Close panel"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Inspector Body */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4">
            {selectedSection ? (
              <VisualEditorInspector
                section={selectedSection}
                draft={draft}
                setDraft={setDraft}
              />
            ) : (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1">
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-blue-600" />
                    Direct Layout Editing Ready
                  </p>
                  <p className="leading-relaxed text-blue-800">
                    Left side me apni website ke kisi bhi photo, heading, banner ya footer par
                    <strong> click </strong> karein, ya niche list se section chunein:
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-1.5">
                  {ALL_SECTION_IDS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => jumpToSection(id)}
                      className="w-full text-left px-3 py-2 rounded-xl border border-neutral-200 hover:border-[#171717] hover:bg-neutral-50 text-xs font-semibold flex items-center justify-between"
                    >
                      <span>{SECTION_LABELS[id]}</span>
                      <span className="text-[11px] text-neutral-400">Edit →</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Inspector Footer Actions (Backup / Reset) */}
          <div className="px-4 py-2.5 border-t border-neutral-200 bg-[#FAFAFA] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleExport}
                title="Download JSON Backup"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-neutral-300 bg-white text-[11px] font-semibold hover:bg-neutral-100"
              >
                <Download className="w-3 h-3" /> Backup
              </button>
              <label
                title="Restore JSON Backup"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-neutral-300 bg-white text-[11px] font-semibold hover:bg-neutral-100 cursor-pointer"
              >
                <Upload className="w-3 h-3" /> Restore
                <input type="file" accept=".json" onChange={handleImport} className="hidden" />
              </label>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-rose-200 bg-white text-rose-600 text-[11px] font-semibold hover:bg-rose-50"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
