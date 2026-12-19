import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Layout,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { uploadStoreImage } from '../../lib/storageUpload';
import type { SiteConfig } from '../../types/siteConfig';

type SubTab = 'brand' | 'hero' | 'sections' | 'stories' | 'footer';

const STUDIO_IMAGES = [
  { label: 'Hero Cookware Set', url: '/images/hero-cookware.webp' },
  { label: 'Zero-Oil Culinary', url: '/images/hero-zero-oil.webp' },
  { label: 'Honey Comb Kadai', url: '/images/prod-honeycomb-kadai.webp' },
  { label: 'Honey Comb Fry Pan', url: '/images/prod-honeycomb-frypan.webp' },
  { label: 'Roti & Dosa Tawa', url: '/images/prod-roti-tawa.webp' },
  { label: 'Super Cuker Cooker', url: '/images/prod-pressure-cooker.webp' },
  { label: 'Tea & Sauce Pan', url: '/images/prod-sauce-pan.webp' },
  { label: 'Tasra & Tadka Duo', url: '/images/prod-tadka-tasra.webp' },
  { label: 'Biryani Casserole', url: '/images/prod-biryani-casserole.webp' },
  { label: 'Combo Master Set', url: '/images/prod-combo-set.webp' },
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
      showToast('Banner photo uploaded to cloud!');
    } else {
      showToast(`Upload failed: ${res.error}`);
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-neutral-700">{label}</label>
      <div className="flex flex-wrap gap-2">
        <select
          value={STUDIO_IMAGES.some((i) => i.url === value) ? value : '__custom__'}
          onChange={(e) => {
            if (e.target.value !== '__custom__') onChange(e.target.value);
          }}
          className="px-3 py-2 rounded-xl border border-neutral-300 text-xs bg-white"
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
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/images/... or https://..."
          className="flex-1 min-w-[160px] px-3 py-2 rounded-xl border border-neutral-300 text-xs"
        />
        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-300 bg-[#FAFAFA] hover:bg-neutral-100 text-xs font-semibold cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5" />
          <span>{uploading ? 'Uploading...' : 'Upload'}</span>
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={(e) => void handleFile(e)}
            className="hidden"
          />
        </label>
      </div>
    </div>
  );
};

const ColorField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
}> = ({ label, value, onChange }) => (
  <div className="p-3 rounded-xl bg-[#FAFAFA] border border-neutral-200 flex items-center justify-between gap-3">
    <span className="text-xs font-semibold text-neutral-700">{label}</span>
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-8 h-8 rounded-lg border border-neutral-300 cursor-pointer bg-transparent p-0"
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

export const SiteCustomizerTab: React.FC = () => {
  const { siteConfig, updateSiteConfig, resetSiteConfig, showToast } = useStore();
  const [draft, setDraftState] = useState<SiteConfig>(siteConfig);
  const [subTab, setSubTab] = useState<SubTab>('brand');
  const [autoSync, setAutoSync] = useState(true);
  const isDirtyRef = React.useRef(false);

  const setDraft = React.useCallback((next: SiteConfig) => {
    isDirtyRef.current = true;
    setDraftState(next);
  }, []);

  React.useEffect(() => {
    if (!isDirtyRef.current) {
      setDraftState(siteConfig);
    }
  }, [siteConfig]);

  React.useEffect(() => {
    if (!autoSync || !isDirtyRef.current) return;
    const t = window.setTimeout(() => {
      updateSiteConfig({ ...draft, categories: siteConfig.categories }, true);
      isDirtyRef.current = false;
    }, 450);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, autoSync]);

  const handleSave = () => {
    isDirtyRef.current = false;
    updateSiteConfig({ ...draft, categories: siteConfig.categories });
  };

  const handleReset = () => {
    isDirtyRef.current = false;
    resetSiteConfig();
    // Read reset config on next render via timeout or directly reload from catalog default
    window.setTimeout(() => {
      try {
        const raw = localStorage.getItem('hc_site_config');
        if (raw) setDraftState(JSON.parse(raw) as SiteConfig);
      } catch {
        // ignore
      }
    }, 50);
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
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as SiteConfig;
        if (parsed.brand && parsed.sections && parsed.colors) {
          setDraft(parsed);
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

  return (
    <div className="space-y-5">
      {/* Top Sticky Save Bar */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold">Website Customizer (A to Z)</h2>
          <p className="text-xs text-neutral-500">
            Customize branding, colors, banners, sections, texts, reviews &amp; footer live.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#FAFAFA] border border-neutral-200 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={autoSync}
              onChange={(e) => setAutoSync(e.target.checked)}
              className="accent-[#171717]"
            />
            <span>Live Auto-Save</span>
          </label>
          <Link
            to="/"
            target="_blank"
            onClick={() => updateSiteConfig(draft)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-neutral-300 text-xs font-semibold hover:bg-neutral-100"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Site</span>
          </Link>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-neutral-300 text-xs font-semibold hover:bg-neutral-100"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#171717] hover:bg-neutral-800 text-white text-xs font-semibold shadow"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save &amp; Publish Live</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'brand', label: 'Brand & Colors', icon: Palette },
          { id: 'hero', label: 'Announcement & Hero', icon: Sparkles },
          { id: 'sections', label: 'Homepage Sections', icon: Layout },
          { id: 'stories', label: 'Stories & Reviews', icon: Type },
          { id: 'footer', label: 'Footer & Backup', icon: CheckCircle2 },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as SubTab)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition ${
              subTab === t.id
                ? 'bg-[#171717] text-white'
                : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* 1. BRAND & COLORS */}
      {subTab === 'brand' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-neutral-500">
              Brand Identity &amp; Contact Details
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Brand Name (Logo &amp; Vendor)</label>
                <input
                  type="text"
                  value={draft.brand.name}
                  onChange={(e) =>
                    setDraft({ ...draft, brand: { ...draft.brand, name: e.target.value } })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Legal Company Name</label>
                <input
                  type="text"
                  value={draft.brand.legalName}
                  onChange={(e) =>
                    setDraft({ ...draft, brand: { ...draft.brand, legalName: e.target.value } })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={draft.brand.showLogoIcon}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    brand: { ...draft.brand, showLogoIcon: e.target.checked },
                  })
                }
                className="accent-[#171717]"
              />
              <span>Show Hexagon Icon beside Brand Logo</span>
            </label>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Support Email</label>
                <input
                  type="email"
                  value={draft.brand.email}
                  onChange={(e) =>
                    setDraft({ ...draft, brand: { ...draft.brand, email: e.target.value } })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Support Phone</label>
                <input
                  type="text"
                  value={draft.brand.supportPhone}
                  onChange={(e) =>
                    setDraft({ ...draft, brand: { ...draft.brand, supportPhone: e.target.value } })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Support Hours</label>
                <input
                  type="text"
                  value={draft.brand.hours}
                  onChange={(e) =>
                    setDraft({ ...draft, brand: { ...draft.brand, hours: e.target.value } })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Free Shipping Above (₹)</label>
                <input
                  type="number"
                  value={draft.brand.freeShippingThreshold}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      brand: {
                        ...draft.brand,
                        freeShippingThreshold: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Currency Badge</label>
                <input
                  type="text"
                  value={draft.brand.currencyBadge}
                  onChange={(e) =>
                    setDraft({ ...draft, brand: { ...draft.brand, currencyBadge: e.target.value } })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Registered Address</label>
              <input
                type="text"
                value={draft.brand.address}
                onChange={(e) =>
                  setDraft({ ...draft, brand: { ...draft.brand, address: e.target.value } })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
              />
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-neutral-200 p-6 space-y-3">
            <h3 className="font-bold text-sm uppercase tracking-wider text-neutral-500">
              Theme Color Palette
            </h3>
            <ColorField
              label="Page Background"
              value={draft.colors.background}
              onChange={(v) => setDraft({ ...draft, colors: { ...draft.colors, background: v } })}
            />
            <ColorField
              label="Primary Ink & Buttons"
              value={draft.colors.primary}
              onChange={(v) => setDraft({ ...draft, colors: { ...draft.colors, primary: v } })}
            />
            <ColorField
              label="Sale Tag & Sale Price"
              value={draft.colors.sale}
              onChange={(v) => setDraft({ ...draft, colors: { ...draft.colors, sale: v } })}
            />
            <ColorField
              label="Topbar Background"
              value={draft.colors.topbarBg}
              onChange={(v) => setDraft({ ...draft, colors: { ...draft.colors, topbarBg: v } })}
            />
            <ColorField
              label="Topbar Highlight"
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
            <ColorField
              label="Product Card Backdrop"
              value={draft.colors.cardSurface}
              onChange={(v) => setDraft({ ...draft, colors: { ...draft.colors, cardSurface: v } })}
            />
          </div>
        </div>
      )}

      {/* 2. ANNOUNCEMENT & HERO */}
      {subTab === 'hero' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h3 className="font-bold text-base">Top Announcement Bar</h3>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={draft.announcement.enabled}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        announcement: { ...draft.announcement, enabled: e.target.checked },
                      })
                    }
                  />
                  <span>Visible</span>
                </label>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    announcement: {
                      ...draft.announcement,
                      slides: [
                        ...draft.announcement.slides,
                        { text: 'NEW OFFER', highlight: 'Extra 10% OFF — FIRST10', to: '/shop' },
                      ],
                    },
                  })
                }
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#171717] text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Slide
              </button>
            </div>

            <div className="space-y-3">
              {draft.announcement.slides.map((sl, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl bg-[#FAFAFA] border border-neutral-200 grid sm:grid-cols-12 gap-2.5 items-center"
                >
                  <input
                    type="text"
                    value={sl.text}
                    onChange={(e) => {
                      const next = [...draft.announcement.slides];
                      next[i] = { ...sl, text: e.target.value };
                      setDraft({ ...draft, announcement: { ...draft.announcement, slides: next } });
                    }}
                    placeholder="Main text"
                    className="sm:col-span-4 px-3 py-2 rounded-lg border border-neutral-300 text-xs"
                  />
                  <input
                    type="text"
                    value={sl.highlight}
                    onChange={(e) => {
                      const next = [...draft.announcement.slides];
                      next[i] = { ...sl, highlight: e.target.value };
                      setDraft({ ...draft, announcement: { ...draft.announcement, slides: next } });
                    }}
                    placeholder="Highlight text"
                    className="sm:col-span-4 px-3 py-2 rounded-lg border border-neutral-300 text-xs"
                  />
                  <input
                    type="text"
                    value={sl.to}
                    onChange={(e) => {
                      const next = [...draft.announcement.slides];
                      next[i] = { ...sl, to: e.target.value };
                      setDraft({ ...draft, announcement: { ...draft.announcement, slides: next } });
                    }}
                    placeholder="Link (/shop)"
                    className="sm:col-span-3 px-3 py-2 rounded-lg border border-neutral-300 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = draft.announcement.slides.filter((_, idx) => idx !== i);
                      setDraft({ ...draft, announcement: { ...draft.announcement, slides: next } });
                    }}
                    className="p-2 text-[#E11D48] hover:bg-rose-100 rounded-full justify-self-end"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h3 className="font-bold text-base">Hero Banner Slideshow</h3>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={draft.hero.enabled}
                    onChange={(e) =>
                      setDraft({ ...draft, hero: { ...draft.hero, enabled: e.target.checked } })
                    }
                  />
                  <span>Visible</span>
                </label>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    hero: {
                      ...draft.hero,
                      slides: [
                        ...draft.hero.slides,
                        {
                          id: `slide-${Date.now()}`,
                          eyebrow: 'LIMITED EDITION',
                          title: 'New Cookware Launch',
                          subtitle: 'Built for modern Indian kitchens.',
                          cta: 'Shop Now',
                          to: '/shop',
                          image: '/images/hero-cookware.webp',
                        },
                      ],
                    },
                  })
                }
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#171717] text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Hero Slide
              </button>
            </div>

            <div className="space-y-4">
              {draft.hero.slides.map((slide, idx) => (
                <div
                  key={slide.id}
                  className="p-4 rounded-2xl bg-[#FAFAFA] border border-neutral-200 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-neutral-500">
                      Hero Slide #{idx + 1}
                    </span>
                    {draft.hero.slides.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            hero: {
                              ...draft.hero,
                              slides: draft.hero.slides.filter((s) => s.id !== slide.id),
                            },
                          })
                        }
                        className="text-xs text-[#E11D48] font-bold hover:underline"
                      >
                        Remove Slide
                      </button>
                    )}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={slide.eyebrow}
                      onChange={(e) => {
                        const next = [...draft.hero.slides];
                        next[idx] = { ...slide, eyebrow: e.target.value };
                        setDraft({ ...draft, hero: { ...draft.hero, slides: next } });
                      }}
                      placeholder="Eyebrow tag"
                      className="px-3 py-2 rounded-xl border border-neutral-300 text-xs bg-white"
                    />
                    <input
                      type="text"
                      value={slide.title}
                      onChange={(e) => {
                        const next = [...draft.hero.slides];
                        next[idx] = { ...slide, title: e.target.value };
                        setDraft({ ...draft, hero: { ...draft.hero, slides: next } });
                      }}
                      placeholder="Headline"
                      className="px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold bg-white"
                    />
                  </div>
                  <input
                    type="text"
                    value={slide.subtitle}
                    onChange={(e) => {
                      const next = [...draft.hero.slides];
                      next[idx] = { ...slide, subtitle: e.target.value };
                      setDraft({ ...draft, hero: { ...draft.hero, slides: next } });
                    }}
                    placeholder="Subtitle"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs bg-white"
                  />
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={slide.cta}
                      onChange={(e) => {
                        const next = [...draft.hero.slides];
                        next[idx] = { ...slide, cta: e.target.value };
                        setDraft({ ...draft, hero: { ...draft.hero, slides: next } });
                      }}
                      placeholder="Button label"
                      className="px-3 py-2 rounded-xl border border-neutral-300 text-xs bg-white"
                    />
                    <input
                      type="text"
                      value={slide.to}
                      onChange={(e) => {
                        const next = [...draft.hero.slides];
                        next[idx] = { ...slide, to: e.target.value };
                        setDraft({ ...draft, hero: { ...draft.hero, slides: next } });
                      }}
                      placeholder="Button link (/shop)"
                      className="px-3 py-2 rounded-xl border border-neutral-300 text-xs bg-white"
                    />
                  </div>
                  <ImageField
                    label="Slide Image"
                    value={slide.image}
                    onChange={(val) => {
                      const next = [...draft.hero.slides];
                      next[idx] = { ...slide, image: val };
                      setDraft({ ...draft, hero: { ...draft.hero, slides: next } });
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. HOMEPAGE SECTIONS */}
      {subTab === 'sections' && (
        <div className="space-y-5">
          {/* Quick Section Toggles & Titles */}
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
            <h3 className="font-bold text-base">Product Grids &amp; Section Headings</h3>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-[#FAFAFA] border border-neutral-200 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold">
                  <span>Best Sellers Section</span>
                  <input
                    type="checkbox"
                    checked={draft.sections.bestSellers.enabled}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sections: {
                          ...draft.sections,
                          bestSellers: {
                            ...draft.sections.bestSellers,
                            enabled: e.target.checked,
                          },
                        },
                      })
                    }
                  />
                </label>
                <input
                  type="text"
                  value={draft.sections.bestSellers.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        bestSellers: { ...draft.sections.bestSellers, title: e.target.value },
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-xs bg-white"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#FAFAFA] border border-neutral-200 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold">
                  <span>Triply Range Section</span>
                  <input
                    type="checkbox"
                    checked={draft.sections.triplyRange.enabled}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sections: {
                          ...draft.sections,
                          triplyRange: {
                            ...draft.sections.triplyRange,
                            enabled: e.target.checked,
                          },
                        },
                      })
                    }
                  />
                </label>
                <input
                  type="text"
                  value={draft.sections.triplyRange.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        triplyRange: { ...draft.sections.triplyRange, title: e.target.value },
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-xs bg-white"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#FAFAFA] border border-neutral-200 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold">
                  <span>Combos Section</span>
                  <input
                    type="checkbox"
                    checked={draft.sections.combosRange.enabled}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sections: {
                          ...draft.sections,
                          combosRange: {
                            ...draft.sections.combosRange,
                            enabled: e.target.checked,
                          },
                        },
                      })
                    }
                  />
                </label>
                <input
                  type="text"
                  value={draft.sections.combosRange.subtitle}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        combosRange: { ...draft.sections.combosRange, subtitle: e.target.value },
                      },
                    })
                  }
                  placeholder="Subtitle"
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-xs bg-white"
                />
                <input
                  type="text"
                  value={draft.sections.combosRange.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        combosRange: { ...draft.sections.combosRange, title: e.target.value },
                      },
                    })
                  }
                  placeholder="Heading"
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-xs bg-white font-bold"
                />
              </div>
            </div>
          </div>

          {/* Culinary Showcase Banner + Countdown Banner */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base">Culinary Showcase Banner</h3>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        showcaseBanner: {
                          ...draft.sections.showcaseBanner,
                          enabled: !draft.sections.showcaseBanner.enabled,
                        },
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold"
                >
                  {draft.sections.showcaseBanner.enabled ? (
                    <>
                      <Eye className="w-4 h-4 text-emerald-600" /> Shown
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-4 h-4 text-neutral-400" /> Hidden
                    </>
                  )}
                </button>
              </div>
              <input
                type="text"
                value={draft.sections.showcaseBanner.eyebrow}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sections: {
                      ...draft.sections,
                      showcaseBanner: { ...draft.sections.showcaseBanner, eyebrow: e.target.value },
                    },
                  })
                }
                placeholder="Eyebrow"
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs"
              />
              <input
                type="text"
                value={draft.sections.showcaseBanner.title}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sections: {
                      ...draft.sections,
                      showcaseBanner: { ...draft.sections.showcaseBanner, title: e.target.value },
                    },
                  })
                }
                placeholder="Headline"
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={draft.sections.showcaseBanner.ctaText}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        showcaseBanner: { ...draft.sections.showcaseBanner, ctaText: e.target.value },
                      },
                    })
                  }
                  placeholder="Button text"
                  className="px-3 py-2 rounded-xl border border-neutral-300 text-xs"
                />
                <input
                  type="text"
                  value={draft.sections.showcaseBanner.ctaLink}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        showcaseBanner: { ...draft.sections.showcaseBanner, ctaLink: e.target.value },
                      },
                    })
                  }
                  placeholder="Button link"
                  className="px-3 py-2 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
              <ImageField
                label="Banner Image"
                value={draft.sections.showcaseBanner.image}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    sections: {
                      ...draft.sections,
                      showcaseBanner: { ...draft.sections.showcaseBanner, image: v },
                    },
                  })
                }
              />
            </div>

            <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base">Countdown Sale Banner</h3>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        countdown: {
                          ...draft.sections.countdown,
                          enabled: !draft.sections.countdown.enabled,
                        },
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold"
                >
                  {draft.sections.countdown.enabled ? (
                    <>
                      <Eye className="w-4 h-4 text-emerald-600" /> Shown
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-4 h-4 text-neutral-400" /> Hidden
                    </>
                  )}
                </button>
              </div>
              <input
                type="text"
                value={draft.sections.countdown.title}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sections: {
                      ...draft.sections,
                      countdown: { ...draft.sections.countdown, title: e.target.value },
                    },
                  })
                }
                placeholder="Offer headline"
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={draft.sections.countdown.ctaText}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        countdown: { ...draft.sections.countdown, ctaText: e.target.value },
                      },
                    })
                  }
                  placeholder="Button text"
                  className="px-3 py-2 rounded-xl border border-neutral-300 text-xs"
                />
                <input
                  type="text"
                  value={draft.sections.countdown.ctaLink}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        countdown: { ...draft.sections.countdown, ctaLink: e.target.value },
                      },
                    })
                  }
                  placeholder="Link"
                  className="px-3 py-2 rounded-xl border border-neutral-300 text-xs"
                />
                <input
                  type="number"
                  min={1}
                  value={draft.sections.countdown.durationHours}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        countdown: {
                          ...draft.sections.countdown,
                          durationHours: Math.max(1, Number(e.target.value) || 24),
                        },
                      },
                    })
                  }
                  placeholder="Hours"
                  className="px-3 py-2 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
              <ImageField
                label="Background Image"
                value={draft.sections.countdown.image}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    sections: {
                      ...draft.sections,
                      countdown: { ...draft.sections.countdown, image: v },
                    },
                  })
                }
              />
            </div>
          </div>

          {/* Comparison Slider + Marquee + Featured Product */}
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
            <h3 className="font-bold text-base">Comparison Slider, Marquee &amp; Featured Product</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#FAFAFA] border border-neutral-200 space-y-2.5">
                <label className="flex items-center justify-between text-xs font-bold">
                  <span>Image Comparison Slider</span>
                  <input
                    type="checkbox"
                    checked={draft.sections.comparison.enabled}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sections: {
                          ...draft.sections,
                          comparison: { ...draft.sections.comparison, enabled: e.target.checked },
                        },
                      })
                    }
                  />
                </label>
                <input
                  type="text"
                  value={draft.sections.comparison.subtitle}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        comparison: { ...draft.sections.comparison, subtitle: e.target.value },
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-xs bg-white"
                />
                <input
                  type="text"
                  value={draft.sections.comparison.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        comparison: { ...draft.sections.comparison, title: e.target.value },
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-xs bg-white font-bold"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={draft.sections.comparison.leftLabel}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sections: {
                          ...draft.sections,
                          comparison: { ...draft.sections.comparison, leftLabel: e.target.value },
                        },
                      })
                    }
                    className="px-3 py-2 rounded-lg border border-neutral-300 text-xs bg-white"
                  />
                  <input
                    type="text"
                    value={draft.sections.comparison.rightLabel}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sections: {
                          ...draft.sections,
                          comparison: { ...draft.sections.comparison, rightLabel: e.target.value },
                        },
                      })
                    }
                    className="px-3 py-2 rounded-lg border border-neutral-300 text-xs bg-white"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FAFAFA] border border-neutral-200 space-y-2.5">
                <label className="flex items-center justify-between text-xs font-bold">
                  <span>Scrolling Marquee Text (1 per line)</span>
                  <input
                    type="checkbox"
                    checked={draft.sections.marquee.enabled}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sections: {
                          ...draft.sections,
                          marquee: { ...draft.sections.marquee, enabled: e.target.checked },
                        },
                      })
                    }
                  />
                </label>
                <textarea
                  rows={4}
                  value={draft.sections.marquee.items.join('\n')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        marquee: {
                          ...draft.sections.marquee,
                          items: e.target.value.split('\n').filter((x) => x.trim().length > 0),
                        },
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-xs bg-white"
                />
                <label className="flex items-center justify-between text-xs font-bold pt-1">
                  <span>Featured Product Spotlight</span>
                  <input
                    type="checkbox"
                    checked={draft.sections.featuredProduct.enabled}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sections: {
                          ...draft.sections,
                          featuredProduct: {
                            ...draft.sections.featuredProduct,
                            enabled: e.target.checked,
                          },
                        },
                      })
                    }
                  />
                </label>
                <input
                  type="text"
                  value={draft.sections.featuredProduct.stockAlert}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        featuredProduct: {
                          ...draft.sections.featuredProduct,
                          stockAlert: e.target.value,
                        },
                      },
                    })
                  }
                  placeholder="Urgency stock alert"
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-xs bg-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. STORIES, TESTIMONIALS & NEWSLETTER */}
      {subTab === 'stories' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-3">
              <label className="flex items-center justify-between font-bold text-base">
                <span>Innovation Story Section</span>
                <input
                  type="checkbox"
                  checked={draft.sections.innovationStory.enabled}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        innovationStory: {
                          ...draft.sections.innovationStory,
                          enabled: e.target.checked,
                        },
                      },
                    })
                  }
                />
              </label>
              <input
                type="text"
                value={draft.sections.innovationStory.title}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sections: {
                      ...draft.sections,
                      innovationStory: { ...draft.sections.innovationStory, title: e.target.value },
                    },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold"
              />
              <textarea
                rows={4}
                value={draft.sections.innovationStory.body}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sections: {
                      ...draft.sections,
                      innovationStory: { ...draft.sections.innovationStory, body: e.target.value },
                    },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs"
              />
            </div>

            <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-3">
              <label className="flex items-center justify-between font-bold text-base">
                <span>Legacy Story Section</span>
                <input
                  type="checkbox"
                  checked={draft.sections.legacyStory.enabled}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        legacyStory: {
                          ...draft.sections.legacyStory,
                          enabled: e.target.checked,
                        },
                      },
                    })
                  }
                />
              </label>
              <input
                type="text"
                value={draft.sections.legacyStory.title}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sections: {
                      ...draft.sections,
                      legacyStory: { ...draft.sections.legacyStory, title: e.target.value },
                    },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold"
              />
              <textarea
                rows={4}
                value={draft.sections.legacyStory.body}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sections: {
                      ...draft.sections,
                      legacyStory: { ...draft.sections.legacyStory, body: e.target.value },
                    },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs"
              />
            </div>
          </div>

          {/* Testimonials */}
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-3 font-bold text-base">
                <span>Testimonials Banner</span>
                <input
                  type="checkbox"
                  checked={draft.sections.testimonials.enabled}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sections: {
                        ...draft.sections,
                        testimonials: {
                          ...draft.sections.testimonials,
                          enabled: e.target.checked,
                        },
                      },
                    })
                  }
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    sections: {
                      ...draft.sections,
                      testimonials: {
                        ...draft.sections.testimonials,
                        items: [
                          ...draft.sections.testimonials.items,
                          {
                            id: `t-${Date.now()}`,
                            name: 'Priya K., Mumbai',
                            quote: 'Best cookware upgrade for our family kitchen!',
                            rating: 5,
                          },
                        ],
                      },
                    },
                  })
                }
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#171717] text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Testimonial
              </button>
            </div>

            <div className="space-y-3">
              {draft.sections.testimonials.items.map((t, i) => (
                <div
                  key={t.id}
                  className="p-3.5 rounded-xl bg-[#FAFAFA] border border-neutral-200 grid sm:grid-cols-12 gap-2.5 items-center"
                >
                  <input
                    type="text"
                    value={t.name}
                    onChange={(e) => {
                      const next = [...draft.sections.testimonials.items];
                      next[i] = { ...t, name: e.target.value };
                      setDraft({
                        ...draft,
                        sections: {
                          ...draft.sections,
                          testimonials: { ...draft.sections.testimonials, items: next },
                        },
                      });
                    }}
                    placeholder="Customer Name & City"
                    className="sm:col-span-3 px-3 py-2 rounded-lg border border-neutral-300 text-xs font-semibold bg-white"
                  />
                  <input
                    type="text"
                    value={t.quote}
                    onChange={(e) => {
                      const next = [...draft.sections.testimonials.items];
                      next[i] = { ...t, quote: e.target.value };
                      setDraft({
                        ...draft,
                        sections: {
                          ...draft.sections,
                          testimonials: { ...draft.sections.testimonials, items: next },
                        },
                      });
                    }}
                    placeholder="Quote"
                    className="sm:col-span-8 px-3 py-2 rounded-lg border border-neutral-300 text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = draft.sections.testimonials.items.filter((_, idx) => idx !== i);
                      setDraft({
                        ...draft,
                        sections: {
                          ...draft.sections,
                          testimonials: { ...draft.sections.testimonials, items: next },
                        },
                      });
                    }}
                    className="p-2 text-[#E11D48] hover:bg-rose-100 rounded-full justify-self-end"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Newsletter */}
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-3">
            <label className="flex items-center justify-between font-bold text-base">
              <span>Newsletter Section</span>
              <input
                type="checkbox"
                checked={draft.sections.newsletter.enabled}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sections: {
                      ...draft.sections,
                      newsletter: { ...draft.sections.newsletter, enabled: e.target.checked },
                    },
                  })
                }
              />
            </label>
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={draft.sections.newsletter.title}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sections: {
                      ...draft.sections,
                      newsletter: { ...draft.sections.newsletter, title: e.target.value },
                    },
                  })
                }
                placeholder="Heading"
                className="px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold"
              />
              <input
                type="text"
                value={draft.sections.newsletter.subtitle}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sections: {
                      ...draft.sections,
                      newsletter: { ...draft.sections.newsletter, subtitle: e.target.value },
                    },
                  })
                }
                placeholder="Subtitle"
                className="px-3 py-2 rounded-xl border border-neutral-300 text-xs"
              />
              <input
                type="text"
                value={draft.sections.newsletter.successMessage}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sections: {
                      ...draft.sections,
                      newsletter: {
                        ...draft.sections.newsletter,
                        successMessage: e.target.value,
                      },
                    },
                  })
                }
                placeholder="Success message"
                className="px-3 py-2 rounded-xl border border-neutral-300 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* 5. FOOTER & JSON BACKUP */}
      {subTab === 'footer' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
            <h3 className="font-bold text-base">Footer Copy &amp; Social Media Links</h3>
            <div>
              <label className="block text-xs font-bold mb-1">Footer Brand Bio</label>
              <textarea
                rows={2}
                value={draft.footer.description}
                onChange={(e) =>
                  setDraft({ ...draft, footer: { ...draft.footer, description: e.target.value } })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Copyright Line</label>
              <input
                type="text"
                value={draft.footer.copyrightText}
                onChange={(e) =>
                  setDraft({ ...draft, footer: { ...draft.footer, copyrightText: e.target.value } })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {(['facebook', 'instagram', 'youtube', 'pinterest'] as const).map((net) => (
                <div key={net}>
                  <label className="block text-xs font-bold mb-1 capitalize">{net} URL</label>
                  <input
                    type="url"
                    value={draft.footer.socials[net]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        footer: {
                          ...draft.footer,
                          socials: { ...draft.footer.socials, [net]: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-neutral-200 p-6 space-y-4 h-fit">
            <h3 className="font-bold text-base">Backup &amp; Restore Configuration</h3>
            <p className="text-xs text-neutral-500">
              Export your complete A–Z website customizations as JSON or import a saved backup.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#171717] text-white text-xs font-semibold hover:bg-neutral-800"
              >
                <Download className="w-4 h-4" />
                <span>Download Config Backup (.json)</span>
              </button>
              <label className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full border border-neutral-300 text-xs font-semibold hover:bg-neutral-100 cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>Import Config (.json)</span>
                <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
