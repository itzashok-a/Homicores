import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useVisualEditor, type EditableSectionId } from '../../context/VisualEditorContext';
import { uploadStoreImage } from '../../lib/storageUpload';
import type { SiteConfig } from '../../types/siteConfig';

const STUDIO_IMAGES = [
  { label: 'Hero Cookware Set', url: '/images/hero-cookware.webp' },
  { label: 'Zero-Oil Culinary', url: '/images/hero-zero-oil.webp' },
  { label: 'Triply Steel Fry Pan (Compare)', url: '/images/compare-triply-frypan.jpg' },
  { label: 'Honey Comb Kadai', url: '/images/prod-honeycomb-kadai.webp' },
  { label: 'Honey Comb Fry Pan', url: '/images/prod-honeycomb-frypan.webp' },
  { label: 'Roti & Dosa Tawa', url: '/images/prod-roti-tawa.webp' },
  { label: 'Super Cuker Cooker', url: '/images/prod-pressure-cooker.webp' },
  { label: 'Tea & Sauce Pan', url: '/images/prod-sauce-pan.webp' },
  { label: 'Tasra & Tadka Duo', url: '/images/prod-tadka-tasra.webp' },
  { label: 'Biryani Casserole', url: '/images/prod-biryani-casserole.webp' },
  { label: 'Combo Master Set', url: '/images/prod-combo-set.webp' },
];

const QUICK_ROUTES = [
  { label: 'All Products (/shop)', value: '/shop' },
  { label: 'Honey Comb Collection (/collections/honeycomb)', value: '/collections/honeycomb' },
  { label: 'Triply Steel Collection (/collections/triply)', value: '/collections/triply' },
  { label: 'Super Combos (/collections/super-combos)', value: '/collections/super-combos' },
  { label: 'About Us (/about)', value: '/about' },
  { label: 'Contact Us (/contact)', value: '/contact' },
];

const THEME_PRESETS: Array<{ name: string; colors: SiteConfig['colors'] }> = [
  {
    name: 'Classic Black',
    colors: {
      background: '#FFFFFF',
      primary: '#171717',
      sale: '#E11D48',
      topbarBg: '#171717',
      topbarText: '#FFFFFF',
      topbarHighlight: '#FCD34D',
      footerBg: '#171717',
      cardSurface: '#FAFAFA',
    },
  },
  {
    name: 'Royal Charcoal & Gold',
    colors: {
      background: '#FAF9F6',
      primary: '#1C1917',
      sale: '#B45309',
      topbarBg: '#1C1917',
      topbarText: '#FEF3C7',
      topbarHighlight: '#FBBF24',
      footerBg: '#1C1917',
      cardSurface: '#F5F5F4',
    },
  },
  {
    name: 'Modern Steel Blue',
    colors: {
      background: '#FFFFFF',
      primary: '#0F172A',
      sale: '#E11D48',
      topbarBg: '#0F172A',
      topbarText: '#F8FAFC',
      topbarHighlight: '#38BDF8',
      footerBg: '#0F172A',
      cardSurface: '#F8FAFC',
    },
  },
  {
    name: 'Festive Maroon',
    colors: {
      background: '#FFFDFB',
      primary: '#450A0A',
      sale: '#DC2626',
      topbarBg: '#7F1D1D',
      topbarText: '#FFFFFF',
      topbarHighlight: '#FDE047',
      footerBg: '#450A0A',
      cardSurface: '#FEF2F2',
    },
  },
];

const ImageField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
}> = ({ label, value, onChange }) => {
  const { showToast } = useStore();
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    const res = await uploadStoreImage(file, 'banners');
    setUploading(false);
    if (res.ok) {
      onChange(res.url);
      showToast('Photo uploaded!');
    } else {
      showToast(`Upload failed: ${res.error}`);
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-neutral-700">{label}</label>
      <div className="flex items-center gap-2.5 p-2 rounded-xl border border-neutral-200 bg-[#FAFAFA]">
        <img
          src={value || '/images/hero-cookware.webp'}
          alt={label}
          className="w-14 h-14 rounded-lg object-cover border border-neutral-200 bg-white shrink-0"
        />
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex gap-1.5">
            <select
              value={STUDIO_IMAGES.some((i) => i.url === value) ? value : '__custom__'}
              onChange={(e) => {
                if (e.target.value !== '__custom__') onChange(e.target.value);
              }}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-neutral-300 text-xs bg-white"
            >
              {STUDIO_IMAGES.map((img) => (
                <option key={img.url} value={img.url}>
                  {img.label}
                </option>
              ))}
              {!STUDIO_IMAGES.some((i) => i.url === value) && (
                <option value="__custom__">Uploaded / Custom URL</option>
              )}
            </select>
            <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-100 text-xs font-semibold cursor-pointer shrink-0">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? '...' : 'Upload'}</span>
              <input
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={(e) => void handleFile(e)}
                className="hidden"
              />
            </label>
          </div>
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Paste image URL or /images/..."
            className="w-full px-2.5 py-1 rounded-lg border border-neutral-200 text-[11px] bg-white"
          />
        </div>
      </div>
    </div>
  );
};

const ColorField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
}> = ({ label, value, onChange }) => (
  <div className="p-2.5 rounded-xl bg-[#FAFAFA] border border-neutral-200 flex items-center justify-between gap-2">
    <span className="text-xs font-semibold text-neutral-700">{label}</span>
    <div className="flex items-center gap-1.5">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-7 h-7 rounded-lg border border-neutral-300 cursor-pointer bg-transparent p-0"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-20 px-2 py-1 rounded-lg border border-neutral-300 text-[11px] font-mono uppercase bg-white"
      />
    </div>
  </div>
);

const Field: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}> = ({ label, value, onChange, placeholder }) => (
  <div className="space-y-1">
    <label className="block text-xs font-bold text-neutral-700">{label}</label>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-[#171717] bg-white"
    />
  </div>
);

const AreaField: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
}> = ({ label, value, onChange, rows = 3 }) => (
  <div className="space-y-1">
    <label className="block text-xs font-bold text-neutral-700">{label}</label>
    <textarea
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-[#171717] bg-white"
    />
  </div>
);

const LinkField: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
}> = ({ label, value, onChange }) => (
  <div className="space-y-1">
    <label className="block text-xs font-bold text-neutral-700">{label}</label>
    <select
      value={QUICK_ROUTES.some((r) => r.value === value) ? value : '__custom__'}
      onChange={(e) => {
        if (e.target.value !== '__custom__') onChange(e.target.value);
      }}
      className="w-full px-2.5 py-2 rounded-xl border border-neutral-300 text-xs bg-white mb-1"
    >
      {QUICK_ROUTES.map((r) => (
        <option key={r.value} value={r.value}>
          {r.label}
        </option>
      ))}
      {!QUICK_ROUTES.some((r) => r.value === value) && (
        <option value="__custom__">Custom URL / Path</option>
      )}
    </select>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="/shop"
      className="w-full px-3 py-1.5 rounded-xl border border-neutral-200 text-[11px] bg-[#FAFAFA]"
    />
  </div>
);

const VisibilitySwitch: React.FC<{
  enabled: boolean;
  onToggle: (next: boolean) => void;
}> = ({ enabled, onToggle }) => (
  <button
    type="button"
    onClick={() => onToggle(!enabled)}
    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-bold transition ${
      enabled
        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
        : 'bg-neutral-100 border-neutral-300 text-neutral-600'
    }`}
  >
    <span className="flex items-center gap-2">
      {enabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
      <span>{enabled ? 'Visible on Website' : 'Hidden on Website'}</span>
    </span>
    <span className="text-[11px] underline">{enabled ? 'Hide' : 'Show'}</span>
  </button>
);

interface InspectorProps {
  section: EditableSectionId;
  draft: SiteConfig;
  setDraft: (next: SiteConfig) => void;
}

export const VisualEditorInspector: React.FC<InspectorProps> = ({
  section,
  draft,
  setDraft,
}) => {
  const { previewHeroSlide, setPreviewHeroSlide, previewTestimonial, setPreviewTestimonial } =
    useVisualEditor();

  const [heroIdxLocal, setHeroIdxLocal] = useState(0);
  const [testIdxLocal, setTestIdxLocal] = useState(0);
  const activeHeroIdx = Math.min(
    previewHeroSlide ?? heroIdxLocal,
    Math.max(0, draft.hero.slides.length - 1)
  );
  const activeTestIdx = Math.min(
    previewTestimonial ?? testIdxLocal,
    Math.max(0, draft.sections.testimonials.items.length - 1)
  );

  const patchSection = <K extends keyof SiteConfig['sections']>(
    key: K,
    val: Partial<SiteConfig['sections'][K]>
  ) => {
    setDraft({
      ...draft,
      sections: {
        ...draft.sections,
        [key]: { ...draft.sections[key], ...val },
      },
    });
  };

  if (section === 'colors') {
    return (
      <div className="space-y-4">
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-neutral-700 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            1-Click Theme Presets
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {THEME_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => setDraft({ ...draft, colors: { ...preset.colors } })}
                className="flex items-center gap-2 p-2 rounded-xl border border-neutral-200 hover:border-[#171717] bg-white text-left text-[11px] font-semibold"
              >
                <span
                  className="w-4 h-4 rounded-full border border-neutral-300 shrink-0"
                  style={{ backgroundColor: preset.colors.primary }}
                />
                <span className="truncate">{preset.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-neutral-700 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5" /> Custom Colors
          </p>
          <ColorField
            label="Primary Buttons"
            value={draft.colors.primary}
            onChange={(v) => setDraft({ ...draft, colors: { ...draft.colors, primary: v } })}
          />
          <ColorField
            label="Sale & Discount Color"
            value={draft.colors.sale}
            onChange={(v) => setDraft({ ...draft, colors: { ...draft.colors, sale: v } })}
          />
          <ColorField
            label="Page Background"
            value={draft.colors.background}
            onChange={(v) => setDraft({ ...draft, colors: { ...draft.colors, background: v } })}
          />
          <ColorField
            label="Card Soft Surface"
            value={draft.colors.cardSurface}
            onChange={(v) => setDraft({ ...draft, colors: { ...draft.colors, cardSurface: v } })}
          />
          <ColorField
            label="Top Strip Background"
            value={draft.colors.topbarBg}
            onChange={(v) => setDraft({ ...draft, colors: { ...draft.colors, topbarBg: v } })}
          />
          <ColorField
            label="Top Strip Text"
            value={draft.colors.topbarText}
            onChange={(v) => setDraft({ ...draft, colors: { ...draft.colors, topbarText: v } })}
          />
          <ColorField
            label="Top Strip Highlight"
            value={draft.colors.topbarHighlight}
            onChange={(v) =>
              setDraft({ ...draft, colors: { ...draft.colors, topbarHighlight: v } })
            }
          />
          <ColorField
            label="Footer Background"
            value={draft.colors.footerBg}
            onChange={(v) => setDraft({ ...draft, colors: { ...draft.colors, footerBg: v } })}
          />
        </div>
      </div>
    );
  }

  if (section === 'announcement') {
    const slides = draft.announcement.slides;
    return (
      <div className="space-y-4">
        <VisibilitySwitch
          enabled={draft.announcement.enabled}
          onToggle={(enabled) =>
            setDraft({ ...draft, announcement: { ...draft.announcement, enabled } })
          }
        />

        <Field
          label="Right Corner Currency Badge"
          value={draft.brand.currencyBadge}
          onChange={(v) => setDraft({ ...draft, brand: { ...draft.brand, currencyBadge: v } })}
        />

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-700">Offer Lines ({slides.length})</span>
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  announcement: {
                    ...draft.announcement,
                    slides: [...slides, { text: 'New Offer!', highlight: 'Shop Now', to: '/shop' }],
                  },
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#171717] text-white text-[11px] font-semibold"
            >
              <Plus className="w-3 h-3" /> Add Line
            </button>
          </div>

          {slides.map((s, idx) => (
            <div key={idx} className="p-3 rounded-xl bg-[#FAFAFA] border border-neutral-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-neutral-500">Line #{idx + 1}</span>
                {slides.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        announcement: {
                          ...draft.announcement,
                          slides: slides.filter((_, i) => i !== idx),
                        },
                      })
                    }
                    className="text-rose-600 text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                )}
              </div>
              <Field
                label="Main Message"
                value={s.text}
                onChange={(v) => {
                  const next = [...slides];
                  next[idx] = { ...s, text: v };
                  setDraft({ ...draft, announcement: { ...draft.announcement, slides: next } });
                }}
              />
              <Field
                label="Highlighted Text (Yellow)"
                value={s.highlight}
                onChange={(v) => {
                  const next = [...slides];
                  next[idx] = { ...s, highlight: v };
                  setDraft({ ...draft, announcement: { ...draft.announcement, slides: next } });
                }}
              />
              <LinkField
                label="Click Link"
                value={s.to}
                onChange={(v) => {
                  const next = [...slides];
                  next[idx] = { ...s, to: v };
                  setDraft({ ...draft, announcement: { ...draft.announcement, slides: next } });
                }}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'brand') {
    return (
      <div className="space-y-3.5">
        <Field
          label="Store Name (Header & Logo)"
          value={draft.brand.name}
          onChange={(v) => setDraft({ ...draft, brand: { ...draft.brand, name: v } })}
        />

        <label className="flex items-center justify-between p-3 rounded-xl border border-neutral-200 bg-[#FAFAFA] text-xs font-bold cursor-pointer">
          <span>Show Honeycomb Hexagon Logo Icon</span>
          <input
            type="checkbox"
            checked={draft.brand.showLogoIcon}
            onChange={(e) =>
              setDraft({ ...draft, brand: { ...draft.brand, showLogoIcon: e.target.checked } })
            }
          />
        </label>

        <Field
          label="Support Phone Number"
          value={draft.brand.supportPhone}
          onChange={(v) => setDraft({ ...draft, brand: { ...draft.brand, supportPhone: v } })}
        />
        <Field
          label="Support Email"
          value={draft.brand.email}
          onChange={(v) => setDraft({ ...draft, brand: { ...draft.brand, email: v } })}
        />
        <Field
          label="Support Hours"
          value={draft.brand.hours}
          onChange={(v) => setDraft({ ...draft, brand: { ...draft.brand, hours: v } })}
        />
        <div className="space-y-1">
          <label className="block text-xs font-bold text-neutral-700">
            Free Shipping Minimum Order (₹)
          </label>
          <input
            type="number"
            value={draft.brand.freeShippingThreshold}
            onChange={(e) =>
              setDraft({
                ...draft,
                brand: { ...draft.brand, freeShippingThreshold: Number(e.target.value) || 0 },
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs bg-white"
          />
        </div>
        <p className="text-[11px] text-neutral-500 bg-neutral-50 border border-neutral-200 rounded-xl p-2.5">
          Tip: Top menu categories (Honeycomb, Kadai, Tawa, etc.) can be added or deleted from the
          <strong> Categories </strong> tab.
        </p>
      </div>
    );
  }

  if (section === 'hero') {
    const slides = draft.hero.slides;
    const current = slides[activeHeroIdx];
    const selectSlide = (idx: number) => {
      setHeroIdxLocal(idx);
      setPreviewHeroSlide(idx);
    };
    const updateSlide = (patch: Partial<(typeof slides)[number]>) => {
      const next = [...slides];
      next[activeHeroIdx] = { ...next[activeHeroIdx], ...patch };
      setDraft({ ...draft, hero: { ...draft.hero, slides: next } });
    };

    return (
      <div className="space-y-4">
        <VisibilitySwitch
          enabled={draft.hero.enabled}
          onToggle={(enabled) => setDraft({ ...draft, hero: { ...draft.hero, enabled } })}
        />

        <div className="flex flex-wrap items-center gap-1.5">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => selectSlide(i)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                activeHeroIdx === i
                  ? 'bg-[#171717] text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              Slide {i + 1}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              const newIdx = slides.length;
              setDraft({
                ...draft,
                hero: {
                  ...draft.hero,
                  slides: [
                    ...slides,
                    {
                      id: `hero-${Date.now()}`,
                      eyebrow: 'NEW ARRIVAL',
                      title: 'New Cookware Collection',
                      subtitle: 'Built for everyday Indian kitchens.',
                      cta: 'Shop Now',
                      to: '/shop',
                      image: '/images/hero-cookware.webp',
                    },
                  ],
                },
              });
              selectSlide(newIdx);
            }}
            className="px-2.5 py-1.5 rounded-full border border-dashed border-neutral-400 text-xs font-semibold hover:bg-neutral-50 inline-flex items-center gap-1"
          >
            <Plus className="w-3 h-3" /> Add Slide
          </button>
        </div>

        {current && (
          <div className="space-y-3 pt-1">
            <ImageField
              label="Banner Background Photo"
              value={current.image}
              onChange={(v) => updateSlide({ image: v })}
            />
            <Field
              label="Small Top Tag (Eyebrow)"
              value={current.eyebrow}
              onChange={(v) => updateSlide({ eyebrow: v })}
            />
            <Field
              label="Big Main Heading"
              value={current.title}
              onChange={(v) => updateSlide({ title: v })}
            />
            <AreaField
              label="Subtitle Description"
              value={current.subtitle}
              onChange={(v) => updateSlide({ subtitle: v })}
              rows={2}
            />
            <Field
              label="Button Text"
              value={current.cta}
              onChange={(v) => updateSlide({ cta: v })}
            />
            <LinkField
              label="Button Link"
              value={current.to}
              onChange={(v) => updateSlide({ to: v })}
            />
            {slides.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setDraft({
                    ...draft,
                    hero: { ...draft.hero, slides: slides.filter((_, idx) => idx !== activeHeroIdx) },
                  });
                  selectSlide(Math.max(0, activeHeroIdx - 1));
                }}
                className="w-full py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold hover:bg-rose-50 inline-flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Slide {activeHeroIdx + 1}
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  if (section === 'bestSellers') {
    return (
      <div className="space-y-4">
        <VisibilitySwitch
          enabled={draft.sections.bestSellers.enabled}
          onToggle={(enabled) => patchSection('bestSellers', { enabled })}
        />
        <Field
          label="Section Heading"
          value={draft.sections.bestSellers.title}
          onChange={(v) => patchSection('bestSellers', { title: v })}
        />
        <p className="text-[11px] text-neutral-500 bg-neutral-50 border border-neutral-200 rounded-xl p-2.5">
          Products marked as <strong>Bestseller</strong> or inside the Honeycomb collection appear
          here automatically. Edit products inside the <strong>Products</strong> tab.
        </p>
      </div>
    );
  }

  if (section === 'showcaseBanner') {
    const s = draft.sections.showcaseBanner;
    return (
      <div className="space-y-3.5">
        <VisibilitySwitch
          enabled={s.enabled}
          onToggle={(enabled) => patchSection('showcaseBanner', { enabled })}
        />
        <ImageField
          label="Banner Photo"
          value={s.image}
          onChange={(v) => patchSection('showcaseBanner', { image: v })}
        />
        <Field
          label="Top Pill Text"
          value={s.eyebrow}
          onChange={(v) => patchSection('showcaseBanner', { eyebrow: v })}
        />
        <Field
          label="Banner Heading"
          value={s.title}
          onChange={(v) => patchSection('showcaseBanner', { title: v })}
        />
        <Field
          label="Button Text"
          value={s.ctaText}
          onChange={(v) => patchSection('showcaseBanner', { ctaText: v })}
        />
        <LinkField
          label="Button Link"
          value={s.ctaLink}
          onChange={(v) => patchSection('showcaseBanner', { ctaLink: v })}
        />
      </div>
    );
  }

  if (section === 'triplyRange') {
    return (
      <div className="space-y-4">
        <VisibilitySwitch
          enabled={draft.sections.triplyRange.enabled}
          onToggle={(enabled) => patchSection('triplyRange', { enabled })}
        />
        <Field
          label="Section Heading"
          value={draft.sections.triplyRange.title}
          onChange={(v) => patchSection('triplyRange', { title: v })}
        />
      </div>
    );
  }

  if (section === 'combosRange') {
    return (
      <div className="space-y-4">
        <VisibilitySwitch
          enabled={draft.sections.combosRange.enabled}
          onToggle={(enabled) => patchSection('combosRange', { enabled })}
        />
        <Field
          label="Small Subtitle"
          value={draft.sections.combosRange.subtitle}
          onChange={(v) => patchSection('combosRange', { subtitle: v })}
        />
        <Field
          label="Section Heading"
          value={draft.sections.combosRange.title}
          onChange={(v) => patchSection('combosRange', { title: v })}
        />
      </div>
    );
  }

  if (section === 'comparison') {
    const c = draft.sections.comparison;
    return (
      <div className="space-y-3.5">
        <VisibilitySwitch
          enabled={c.enabled}
          onToggle={(enabled) => patchSection('comparison', { enabled })}
        />
        <Field
          label="Small Subtitle"
          value={c.subtitle}
          onChange={(v) => patchSection('comparison', { subtitle: v })}
        />
        <Field
          label="Bold Title"
          value={c.title}
          onChange={(v) => patchSection('comparison', { title: v })}
        />
        <Field
          label="Left Badge Label"
          value={c.leftLabel}
          onChange={(v) => patchSection('comparison', { leftLabel: v })}
        />
        <ImageField
          label="Left Photo"
          value={c.leftImage}
          onChange={(v) => patchSection('comparison', { leftImage: v })}
        />
        <Field
          label="Right Badge Label"
          value={c.rightLabel}
          onChange={(v) => patchSection('comparison', { rightLabel: v })}
        />
        <ImageField
          label="Right Photo"
          value={c.rightImage}
          onChange={(v) => patchSection('comparison', { rightImage: v })}
        />
      </div>
    );
  }

  if (section === 'marquee') {
    const items = draft.sections.marquee.items;
    return (
      <div className="space-y-3.5">
        <VisibilitySwitch
          enabled={draft.sections.marquee.enabled}
          onToggle={(enabled) => patchSection('marquee', { enabled })}
        />
        <AreaField
          label="Scrolling Offer Lines (1 item per line)"
          value={items.join('\n')}
          rows={6}
          onChange={(v) =>
            patchSection('marquee', {
              items: v
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
        />
      </div>
    );
  }

  if (section === 'featuredProduct') {
    return (
      <div className="space-y-4">
        <VisibilitySwitch
          enabled={draft.sections.featuredProduct.enabled}
          onToggle={(enabled) => patchSection('featuredProduct', { enabled })}
        />
        <Field
          label="Urgency / Stock Alert Text"
          value={draft.sections.featuredProduct.stockAlert}
          onChange={(v) => patchSection('featuredProduct', { stockAlert: v })}
          placeholder="e.g. Only 7 left in stock!"
        />
      </div>
    );
  }

  if (section === 'collage') {
    const col = draft.sections.collage;
    return (
      <div className="space-y-3.5">
        <VisibilitySwitch
          enabled={col.enabled}
          onToggle={(enabled) => patchSection('collage', { enabled })}
        />
        <Field
          label="Main Section Heading"
          value={col.title}
          onChange={(v) => patchSection('collage', { title: v })}
        />
        <AreaField
          label="Layer 01 (Inner Layer)"
          value={col.layer1}
          onChange={(v) => patchSection('collage', { layer1: v })}
          rows={2}
        />
        <AreaField
          label="Layer 02 (Middle Layer)"
          value={col.layer2}
          onChange={(v) => patchSection('collage', { layer2: v })}
          rows={2}
        />
        <AreaField
          label="Layer 03 (Outer Layer)"
          value={col.layer3}
          onChange={(v) => patchSection('collage', { layer3: v })}
          rows={2}
        />
        <Field
          label="Card 1 Overlay Title"
          value={col.card1Title}
          onChange={(v) => patchSection('collage', { card1Title: v })}
        />
        <ImageField
          label="Card 1 Photo"
          value={col.card1Image}
          onChange={(v) => patchSection('collage', { card1Image: v })}
        />
        <ImageField
          label="Card 2 Photo"
          value={col.card2Image}
          onChange={(v) => patchSection('collage', { card2Image: v })}
        />
        <Field
          label="Card 3 Overlay Title"
          value={col.card3Title}
          onChange={(v) => patchSection('collage', { card3Title: v })}
        />
        <ImageField
          label="Card 3 Photo"
          value={col.card3Image}
          onChange={(v) => patchSection('collage', { card3Image: v })}
        />
        <ImageField
          label="Card 4 Photo"
          value={col.card4Image}
          onChange={(v) => patchSection('collage', { card4Image: v })}
        />
      </div>
    );
  }

  if (section === 'countdown') {
    const cd = draft.sections.countdown;
    return (
      <div className="space-y-3.5">
        <VisibilitySwitch
          enabled={cd.enabled}
          onToggle={(enabled) => patchSection('countdown', { enabled })}
        />
        <ImageField
          label="Background Photo"
          value={cd.image}
          onChange={(v) => patchSection('countdown', { image: v })}
        />
        <Field
          label="Countdown Heading"
          value={cd.title}
          onChange={(v) => patchSection('countdown', { title: v })}
        />
        <div className="space-y-1">
          <label className="block text-xs font-bold text-neutral-700">Timer Duration (Hours)</label>
          <input
            type="number"
            min={1}
            value={cd.durationHours}
            onChange={(e) =>
              patchSection('countdown', { durationHours: Math.max(1, Number(e.target.value) || 1) })
            }
            className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs bg-white"
          />
        </div>
        <Field
          label="Button Text"
          value={cd.ctaText}
          onChange={(v) => patchSection('countdown', { ctaText: v })}
        />
        <LinkField
          label="Button Link"
          value={cd.ctaLink}
          onChange={(v) => patchSection('countdown', { ctaLink: v })}
        />
      </div>
    );
  }

  if (section === 'innovationStory' || section === 'legacyStory') {
    const story = draft.sections[section];
    return (
      <div className="space-y-3.5">
        <VisibilitySwitch
          enabled={story.enabled}
          onToggle={(enabled) => patchSection(section, { enabled })}
        />
        <Field
          label="Heading"
          value={story.title}
          onChange={(v) => patchSection(section, { title: v })}
        />
        <AreaField
          label="Story Paragraph"
          value={story.body}
          onChange={(v) => patchSection(section, { body: v })}
          rows={5}
        />
        <Field
          label="Button Text"
          value={story.ctaText}
          onChange={(v) => patchSection(section, { ctaText: v })}
        />
        <LinkField
          label="Button Link"
          value={story.ctaLink}
          onChange={(v) => patchSection(section, { ctaLink: v })}
        />
      </div>
    );
  }

  if (section === 'testimonials') {
    const items = draft.sections.testimonials.items;
    const current = items[activeTestIdx];
    const selectTest = (i: number) => {
      setTestIdxLocal(i);
      setPreviewTestimonial(i);
    };
    const updateTest = (patch: Partial<(typeof items)[number]>) => {
      const next = [...items];
      next[activeTestIdx] = { ...next[activeTestIdx], ...patch };
      patchSection('testimonials', { items: next });
    };

    return (
      <div className="space-y-3.5">
        <VisibilitySwitch
          enabled={draft.sections.testimonials.enabled}
          onToggle={(enabled) => patchSection('testimonials', { enabled })}
        />
        <ImageField
          label="Background Photo"
          value={draft.sections.testimonials.backgroundImage}
          onChange={(v) => patchSection('testimonials', { backgroundImage: v })}
        />

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {items.map((t, i) => (
            <button
              key={t.id}
              type="button"
              onClick={() => selectTest(i)}
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                activeTestIdx === i
                  ? 'bg-[#171717] text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              Review {i + 1}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              const newIdx = items.length;
              patchSection('testimonials', {
                items: [
                  ...items,
                  {
                    id: `rev-${Date.now()}`,
                    name: 'Priya S., Mumbai',
                    quote: 'Best cookware I have ever used! Heats evenly and cleans in seconds.',
                    rating: 5,
                  },
                ],
              });
              selectTest(newIdx);
            }}
            className="px-2.5 py-1 rounded-full border border-dashed border-neutral-400 text-xs font-semibold hover:bg-neutral-50 inline-flex items-center gap-1"
          >
            <Plus className="w-3 h-3" /> Add
          </button>
        </div>

        {current && (
          <div className="space-y-3">
            <Field
              label="Customer Name"
              value={current.name}
              onChange={(v) => updateTest({ name: v })}
            />
            <AreaField
              label="Review Quote"
              value={current.quote}
              onChange={(v) => updateTest({ quote: v })}
              rows={3}
            />
            <div className="space-y-1">
              <label className="block text-xs font-bold text-neutral-700">Star Rating</label>
              <select
                value={current.rating}
                onChange={(e) => updateTest({ rating: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs bg-white"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} Stars
                  </option>
                ))}
              </select>
            </div>
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  patchSection('testimonials', {
                    items: items.filter((_, i) => i !== activeTestIdx),
                  });
                  selectTest(Math.max(0, activeTestIdx - 1));
                }}
                className="w-full py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold hover:bg-rose-50 inline-flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Remove Review
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  if (section === 'newsletter') {
    const nl = draft.sections.newsletter;
    return (
      <div className="space-y-3.5">
        <VisibilitySwitch
          enabled={nl.enabled}
          onToggle={(enabled) => patchSection('newsletter', { enabled })}
        />
        <Field
          label="Heading"
          value={nl.title}
          onChange={(v) => patchSection('newsletter', { title: v })}
        />
        <AreaField
          label="Subtitle"
          value={nl.subtitle}
          onChange={(v) => patchSection('newsletter', { subtitle: v })}
          rows={2}
        />
        <Field
          label="Thank You Message After Submit"
          value={nl.successMessage}
          onChange={(v) => patchSection('newsletter', { successMessage: v })}
        />
      </div>
    );
  }

  // footer
  return (
    <div className="space-y-3.5">
      <AreaField
        label="Footer About Text"
        value={draft.footer.description}
        onChange={(v) => setDraft({ ...draft, footer: { ...draft.footer, description: v } })}
        rows={3}
      />
      <Field
        label="Legal / Company Name"
        value={draft.brand.legalName}
        onChange={(v) => setDraft({ ...draft, brand: { ...draft.brand, legalName: v } })}
      />
      <Field
        label="Registered Address"
        value={draft.brand.address}
        onChange={(v) => setDraft({ ...draft, brand: { ...draft.brand, address: v } })}
      />
      <Field
        label="Support Phone"
        value={draft.brand.supportPhone}
        onChange={(v) => setDraft({ ...draft, brand: { ...draft.brand, supportPhone: v } })}
      />
      <Field
        label="Support Email"
        value={draft.brand.email}
        onChange={(v) => setDraft({ ...draft, brand: { ...draft.brand, email: v } })}
      />
      <Field
        label="Copyright Text"
        value={draft.footer.copyrightText}
        onChange={(v) => setDraft({ ...draft, footer: { ...draft.footer, copyrightText: v } })}
      />

      <div className="space-y-2 pt-1">
        <p className="text-xs font-bold text-neutral-700">3 Service Perks (Above Footer)</p>
        {draft.footer.perks.map((perk, idx) => (
          <div key={idx} className="p-2.5 rounded-xl bg-[#FAFAFA] border border-neutral-200 space-y-1.5">
            <Field
              label={`Perk ${idx + 1} Title`}
              value={perk.title}
              onChange={(v) => {
                const next = [...draft.footer.perks];
                next[idx] = { ...perk, title: v };
                setDraft({ ...draft, footer: { ...draft.footer, perks: next } });
              }}
            />
            <Field
              label="Description"
              value={perk.description}
              onChange={(v) => {
                const next = [...draft.footer.perks];
                next[idx] = { ...perk, description: v };
                setDraft({ ...draft, footer: { ...draft.footer, perks: next } });
              }}
            />
          </div>
        ))}
      </div>

      <div className="space-y-2 pt-1">
        <p className="text-xs font-bold text-neutral-700">Social Media Links</p>
        {(['instagram', 'facebook', 'youtube', 'pinterest'] as const).map((net) => (
          <Field
            key={net}
            label={net.charAt(0).toUpperCase() + net.slice(1)}
            value={draft.footer.socials[net]}
            onChange={(v) =>
              setDraft({
                ...draft,
                footer: {
                  ...draft.footer,
                  socials: { ...draft.footer.socials, [net]: v },
                },
              })
            }
          />
        ))}
      </div>
    </div>
  );
};
