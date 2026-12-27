import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { formatINR } from '../data/catalog';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { useVisualEditor } from '../context/VisualEditorContext';
import { EditableBlock } from '../components/admin/EditableBlock';

const FEATURED_SIZES = [
  { id: '20', label: '20cm | 1.2 L | 1-2', basePrice: 2299, baseMrp: 4000 },
  { id: '22', label: '22cm | 1.4 L | 3-4', basePrice: 2499, baseMrp: 4300 },
  { id: '24', label: '24cm | 1.7 L | 4-5', basePrice: 2699, baseMrp: 4700 },
  { id: '26', label: '26cm | 2.2 L | 6-7', basePrice: 2999, baseMrp: 5200 },
  { id: 'combo', label: '20CM+24CM ( MOST SELLING COMBO )', basePrice: 4499, baseMrp: 8200 },
];

const LID_OPTIONS = [
  { id: 'none', label: 'Without Lid', add: 0 },
  { id: 'glass', label: 'Toughened Glass Lid', add: 200 },
  { id: 'steel', label: 'Stainless Steel Lid', add: 200 },
];

export const HomePage: React.FC = () => {
  const { addToCart, products, siteConfig, customReviews } = useStore();
  const navigate = useNavigate();
  const { isVisualEditing, previewHeroSlide, previewTestimonial } = useVisualEditor();
  const { sections, colors, hero, brand } = siteConfig;
  const featuredReviews = customReviews['hc-honeycomb-frypan'] || [];

  const [heroIdx, setHeroIdx] = useState(0);
  const [comparePct, setComparePct] = useState(50);
  const [featSizeIdx, setFeatSizeIdx] = useState(0);
  const [featLidIdx, setFeatLidIdx] = useState(0);
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterDone, setNewsletterDone] = useState(false);

  const [secondsLeft, setSecondsLeft] = useState(
    Math.max(1, sections.countdown.durationHours) * 3600 + 28 * 60 + 45
  );

  useEffect(() => {
    if (hero.slides.length <= 1) return;
    const t = window.setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % hero.slides.length);
    }, 6000);
    return () => window.clearInterval(t);
  }, [hero.slides.length]);

  useEffect(() => {
    const t = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : Math.max(1, sections.countdown.durationHours) * 3600));
    }, 1000);
    return () => window.clearInterval(t);
  }, [sections.countdown.durationHours]);

  const days = Math.floor(secondsLeft / 86400);
  const hours = Math.floor((secondsLeft % 86400) / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;

  const bestSellers = products
    .filter((p) => p.isBestseller || p.collection === 'honeycomb')
    .slice(0, 4);
  const triplyRange = products.filter((p) => p.collection === 'triply').slice(0, 4);
  const comboRange = products
    .filter((p) => p.collection === 'super-combos' || p.category === 'casserole')
    .slice(0, 4);

  const selectedSize = FEATURED_SIZES[featSizeIdx];
  const selectedLid = LID_OPTIONS[featLidIdx];
  const featPrice = selectedSize.basePrice + selectedLid.add;
  const featMrp = selectedSize.baseMrp + selectedLid.add;

  const heroSlides = hero.slides;
  const activeHeroIdx =
    isVisualEditing && previewHeroSlide !== null ? previewHeroSlide : heroIdx;
  const currentHero = heroSlides.length > 0 ? heroSlides[activeHeroIdx % heroSlides.length] : null;
  const testimonialsList = sections.testimonials.items;
  const activeTestimonialIdx =
    isVisualEditing && previewTestimonial !== null ? previewTestimonial : testimonialIdx;
  const currentTestimonial =
    testimonialsList.length > 0
      ? testimonialsList[activeTestimonialIdx % testimonialsList.length]
      : null;

  return (
    <div
      className="overflow-x-clip"
      style={{ backgroundColor: colors.background, color: colors.primary }}
    >
      {/* 1. SLIDESHOW */}
      <EditableBlock id="hero" label="Hero Banner Slideshow" isHidden={!hero.enabled || !currentHero}>
      {currentHero && (
        <section className="px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4 pb-8 sm:pb-10">
          <div className="max-w-[1440px] mx-auto relative rounded-2xl sm:rounded-3xl overflow-hidden bg-[#171717] min-h-[380px] sm:min-h-[540px] lg:min-h-[620px] flex items-end sm:items-center">
            <img
              src={currentHero.image}
              alt={currentHero.title}
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t sm:bg-gradient-to-r from-black/85 via-black/45 to-transparent" />

            <div className="relative z-10 p-5 pb-16 sm:p-12 lg:p-16 max-w-2xl text-white space-y-3 sm:space-y-4">
              <p
                className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em]"
                style={{ color: colors.topbarHighlight }}
              >
                {currentHero.eyebrow}
              </p>
              <h1 className="text-2xl sm:text-5xl lg:text-6xl font-bold leading-tight sm:leading-none">
                {currentHero.title}
              </h1>
              <p className="text-xs sm:text-base text-white/85 max-w-lg leading-relaxed">
                {currentHero.subtitle}
              </p>
              <div className="pt-1 sm:pt-2">
                <Link
                  to={currentHero.to || '/shop'}
                  className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-7 sm:py-3.5 rounded-full bg-white text-[#171717] hover:bg-neutral-200 text-xs sm:text-sm font-semibold transition"
                >
                  <span>{currentHero.cta}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {heroSlides.length > 1 && (
              <div className="absolute bottom-4 right-4 sm:bottom-5 sm:right-5 z-10 flex items-center gap-1.5 sm:gap-2">
                {heroSlides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setHeroIdx(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      heroSlides.length > 0 &&
                      activeHeroIdx % heroSlides.length === idx
                        ? 'w-7 bg-white'
                        : 'w-2 bg-white/45'
                    }`}
                  />
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setHeroIdx((p) => (p - 1 + heroSlides.length) % heroSlides.length)
                  }
                  className="ml-2 w-9 h-9 rounded-full bg-black/50 hover:bg-black text-white flex items-center justify-center"
                  aria-label="Previous slide"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setHeroIdx((p) => (p + 1) % heroSlides.length)}
                  className="w-9 h-9 rounded-full bg-black/50 hover:bg-black text-white flex items-center justify-center"
                  aria-label="Next slide"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </section>
      )}
      </EditableBlock>

      {/* 2. EXCLUSIVE RANGE OF BEST SELLERS */}
      <EditableBlock id="bestSellers" label="Best Sellers Heading" isHidden={!sections.bestSellers.enabled}>
        <section className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-10 py-8 lg:py-14">
          <div className="flex items-end justify-between gap-4 mb-5 sm:mb-8">
            <h2 className="text-xl sm:text-4xl font-bold">{sections.bestSellers.title}</h2>
            <Link
              to="/shop"
              className="text-xs sm:text-sm font-semibold underline underline-offset-4 hover:opacity-70 shrink-0"
            >
              View all
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-7">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      </EditableBlock>

      {/* 3. CULINARY SHOWCASE BANNER */}
      <EditableBlock id="showcaseBanner" label="Culinary Showcase Banner" isHidden={!sections.showcaseBanner.enabled}>
        <section className="px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="max-w-[1440px] mx-auto relative rounded-2xl sm:rounded-3xl overflow-hidden bg-[#171717] h-[260px] sm:h-[440px] lg:h-[520px] flex items-center justify-center text-center">
            <img
              src={sections.showcaseBanner.image}
              alt={sections.showcaseBanner.title}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover opacity-75"
            />
            <div className="absolute inset-0 bg-black/35" />
            <div className="relative z-10 px-6 max-w-xl text-white space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-semibold uppercase tracking-widest">
                <Flame className="w-3.5 h-3.5 text-[#FCD34D]" /> {sections.showcaseBanner.eyebrow}
              </span>
              <h2 className="text-3xl sm:text-5xl font-bold leading-tight">
                {sections.showcaseBanner.title}
              </h2>
              <Link
                to={sections.showcaseBanner.ctaLink || '/collections/honeycomb'}
                className="inline-block px-7 py-3 rounded-full bg-white text-[#171717] text-sm font-semibold hover:bg-neutral-200 transition"
              >
                {sections.showcaseBanner.ctaText}
              </Link>
            </div>
          </div>
        </section>
      </EditableBlock>

      {/* 4. EXCLUSIVE TRIPLY STEEL RANGE */}
      <EditableBlock id="triplyRange" label="Triply Steel Range Heading" isHidden={!sections.triplyRange.enabled}>
        <section className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-10 py-8 sm:py-12 lg:py-16">
          <div className="flex items-end justify-between gap-4 mb-5 sm:mb-8">
            <h2 className="text-xl sm:text-4xl font-bold">{sections.triplyRange.title}</h2>
            <Link
              to="/collections/triply"
              className="text-xs sm:text-sm font-semibold underline underline-offset-4 hover:opacity-70 shrink-0"
            >
              View all
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-7">
            {triplyRange.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      </EditableBlock>

      {/* 5. MUST HAVE COMBO FOR EVERY HOME */}
      <EditableBlock id="combosRange" label="Combo Range Heading" isHidden={!sections.combosRange.enabled}>
        <section className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-10 py-8 sm:py-10 lg:py-14">
          <div className="flex items-end justify-between gap-3 mb-5 sm:mb-8">
            <div>
              <p className="text-xs sm:text-sm font-medium text-neutral-500 mb-0.5 sm:mb-1">
                {sections.combosRange.subtitle}
              </p>
              <h2 className="text-xl sm:text-4xl font-bold">{sections.combosRange.title}</h2>
            </div>
            <Link
              to="/collections/super-combos"
              className="text-xs sm:text-sm font-semibold underline underline-offset-4 hover:opacity-70 shrink-0"
            >
              View all combos
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-7">
            {comboRange.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      </EditableBlock>

      {/* 6. INTERACTIVE IMAGE COMPARISON SLIDER */}
      <EditableBlock id="comparison" label="Before / After Comparison Slider" isHidden={!sections.comparison.enabled}>
        <section className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-10 py-8 sm:py-12 lg:py-16">
          <div className="mb-5 sm:mb-8 space-y-1.5 sm:space-y-2 max-w-3xl">
            <p className="text-xs sm:text-base font-medium text-neutral-600">
              {sections.comparison.subtitle}
            </p>
            <h2 className="text-xl sm:text-4xl lg:text-5xl font-bold uppercase italic leading-tight">
              {sections.comparison.title}
            </h2>
          </div>

          <div
            className="relative rounded-2xl sm:rounded-3xl overflow-hidden aspect-square sm:aspect-auto sm:h-[500px] lg:h-[600px] select-none border border-neutral-200 touch-pan-y"
            style={{ backgroundColor: colors.cardSurface }}
          >
            <img
              src={sections.comparison.rightImage}
              alt={sections.comparison.rightLabel}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <span className="absolute top-3 right-3 sm:top-5 sm:right-5 z-10 px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-black/75 text-white text-[10px] sm:text-xs font-bold">
              {sections.comparison.rightLabel}
            </span>

            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - comparePct}% 0 0)` }}
            >
              <img
                src={sections.comparison.leftImage}
                alt={sections.comparison.leftLabel}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
              <span className="absolute top-3 left-3 sm:top-5 sm:left-5 z-10 px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-white text-[#171717] text-[10px] sm:text-xs font-bold shadow">
                {sections.comparison.leftLabel}
              </span>
            </div>

            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg pointer-events-none"
              style={{ left: `${comparePct}%` }}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-11 h-11 rounded-full bg-white text-[#171717] shadow-xl flex items-center justify-center border border-neutral-200">
                <ArrowLeftRight className="w-4 h-4" />
              </div>
            </div>

            <input
              type="range"
              min={10}
              max={90}
              value={comparePct}
              onChange={(e) => setComparePct(Number(e.target.value))}
              aria-label="Compare cookware"
              className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
            />
          </div>
        </section>
      </EditableBlock>

      {/* 7. SCROLLING TEXT MARQUEE */}
      <EditableBlock id="marquee" label="Scrolling Text Marquee" isHidden={!sections.marquee.enabled || sections.marquee.items.length === 0}>
        <section className="border-y border-neutral-200 py-3.5 sm:py-5 overflow-hidden">
          <div className="animate-marquee text-lg sm:text-3xl font-bold tracking-tight">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-6 pr-6 sm:gap-12 sm:pr-12">
                {sections.marquee.items.map((item, i) => (
                  <React.Fragment key={item + i}>
                    <span>{item}</span>
                    <span style={{ color: colors.sale }}>•</span>
                  </React.Fragment>
                ))}
              </div>
            ))}
          </div>
        </section>
      </EditableBlock>

      {/* 8. FEATURED PRODUCT SPOTLIGHT ON HOMEPAGE */}
      <EditableBlock id="featuredProduct" label="Featured Product Stock Alert" isHidden={!sections.featuredProduct.enabled}>
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div
              className="lg:col-span-6 rounded-3xl overflow-hidden aspect-square"
              style={{ backgroundColor: colors.cardSurface }}
            >
              <img
                src="/images/prod-honeycomb-frypan.webp"
                alt="Triply Honey Comb Fry Pan"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="lg:col-span-6 space-y-5 lg:pt-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">
                Vendor: {brand.name}
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold">Triply Honey Comb Fry Pan</h2>

              {featuredReviews.length > 0 && (
                <div className="flex items-center gap-3">
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
                    ))}
                  </div>
                  <span className="text-sm font-bold">
                    {(
                      featuredReviews.reduce((a, r) => a + r.rating, 0) / featuredReviews.length
                    ).toFixed(1)}
                  </span>
                  <span className="text-xs text-neutral-500">
                    {featuredReviews.length} review{featuredReviews.length === 1 ? '' : 's'}
                  </span>
                </div>
              )}

              <div className="flex items-baseline gap-3">
                <span
                  className="text-2xl sm:text-3xl font-bold"
                  style={{ color: colors.sale }}
                >
                  {formatINR(featPrice)}
                </span>
                <span className="text-base text-neutral-400 line-through">
                  {formatINR(featMrp)}
                </span>
                <span
                  className="px-2.5 py-0.5 rounded-full text-white text-xs font-bold"
                  style={{ backgroundColor: colors.sale }}
                >
                  Save {Math.round(((featMrp - featPrice) / featMrp) * 100)}%
                </span>
              </div>

              {sections.featuredProduct.stockAlert && (
                <p
                  className="text-xs font-bold bg-[#FFF1F2] px-3.5 py-2 rounded-xl w-fit"
                  style={{ color: colors.sale }}
                >
                  {sections.featuredProduct.stockAlert}
                </p>
              )}

              <div className="space-y-2">
                <p className="text-xs font-bold text-neutral-700">
                  Size: <span className="font-normal">{selectedSize.label}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {FEATURED_SIZES.map((sz, i) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => setFeatSizeIdx(i)}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition ${
                        featSizeIdx === i
                          ? 'text-white border-transparent'
                          : 'bg-white border-neutral-300 hover:border-neutral-800'
                      }`}
                      style={
                        featSizeIdx === i ? { backgroundColor: colors.primary } : undefined
                      }
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-neutral-700">
                  Lid Option: <span className="font-normal">{selectedLid.label}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {LID_OPTIONS.map((lid, i) => (
                    <button
                      key={lid.id}
                      type="button"
                      onClick={() => setFeatLidIdx(i)}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition ${
                        featLidIdx === i
                          ? 'text-white border-transparent'
                          : 'bg-white border-neutral-300 hover:border-neutral-800'
                      }`}
                      style={
                        featLidIdx === i ? { backgroundColor: colors.primary } : undefined
                      }
                    >
                      {lid.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => addToCart('hc-honeycomb-frypan', undefined, 1, true)}
                  className="flex-1 py-4 px-7 rounded-full text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition hover:opacity-90"
                  style={{ backgroundColor: colors.primary }}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to cart — {formatINR(featPrice)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addToCart('hc-honeycomb-frypan', undefined, 1, false);
                    navigate('/checkout');
                  }}
                  className="py-4 px-8 rounded-full border-2 text-sm font-semibold transition"
                  style={{ borderColor: colors.primary, color: colors.primary }}
                >
                  Buy it now
                </button>
              </div>
            </div>
          </div>
        </section>
      </EditableBlock>

      {/* 9. COLLAGE SECTION */}
      <EditableBlock id="collage" label="3-Layer Clad Collage & Photos" isHidden={!sections.collage.enabled}>
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
          <div className="grid lg:grid-cols-12 gap-6 lg:gap-12 items-start mb-10">
            <div className="lg:col-span-5 space-y-4">
              <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-neutral-500">
                3-Layer Clad Engineering
              </span>
              <h2 className="text-3xl sm:text-5xl font-bold leading-tight">
                {sections.collage.title}
              </h2>
              <div className="pt-1">
                <Link
                  to="/collections/honeycomb"
                  className="inline-block px-6 py-3 rounded-full text-white text-xs sm:text-sm font-semibold hover:opacity-90 transition"
                  style={{ backgroundColor: colors.primary }}
                >
                  Explore 3-Layer Cookware
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-3">
              {[
                { num: '01', label: 'Inner Layer', text: sections.collage.layer1 },
                { num: '02', label: 'Middle Layer', text: sections.collage.layer2 },
                { num: '03', label: 'Outer Layer', text: sections.collage.layer3 },
              ].map((layer) => (
                <div
                  key={layer.num}
                  className="p-4 sm:p-5 rounded-2xl border border-neutral-200/80 flex items-start gap-4"
                  style={{ backgroundColor: colors.cardSurface }}
                >
                  <span className="w-8 h-8 rounded-full bg-[#171717] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {layer.num}
                  </span>
                  <div className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                    <strong className="text-[#171717]">{layer.label}:</strong> {layer.text}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
            <div className="space-y-6 lg:space-y-8">
              <div className="relative rounded-3xl overflow-hidden aspect-[4/3] bg-[#FAFAFA]">
                <img
                  src={sections.collage.card1Image}
                  alt={sections.collage.card1Title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-6">
                  <p className="text-white text-xl font-bold">{sections.collage.card1Title}</p>
                </div>
              </div>
              <div className="relative rounded-3xl overflow-hidden aspect-[4/3] bg-[#FAFAFA]">
                <img
                  src={sections.collage.card2Image}
                  alt="Honey Comb Grid"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="space-y-6 lg:space-y-8 md:mt-12">
              <div className="relative rounded-3xl overflow-hidden aspect-[4/3] bg-[#FAFAFA]">
                <img
                  src={sections.collage.card3Image}
                  alt={sections.collage.card3Title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-6">
                  <p className="text-white text-xl font-bold">{sections.collage.card3Title}</p>
                </div>
              </div>
              <div className="relative rounded-3xl overflow-hidden aspect-[4/3] bg-[#FAFAFA]">
                <img
                  src={sections.collage.card4Image}
                  alt="Super Cuker Pressure Cooker"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      </EditableBlock>

      {/* 10. COUNTDOWN TIMER BANNER */}
      <EditableBlock id="countdown" label="Flash Sale Countdown Banner" isHidden={!sections.countdown.enabled}>
        <section className="px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="max-w-[1440px] mx-auto relative rounded-2xl sm:rounded-3xl overflow-hidden bg-[#171717] min-h-[320px] sm:min-h-[480px] flex items-center justify-center text-center text-white">
            <img
              src={sections.countdown.image}
              alt={sections.countdown.title}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover opacity-35"
            />
            <div className="relative z-10 px-5 py-10 sm:px-6 sm:py-12 space-y-5 sm:space-y-6 max-w-2xl">
              <h2 className="text-xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
                {sections.countdown.title}
              </h2>

              <div className="flex items-center justify-center gap-3 sm:gap-7">
                {[
                  { val: String(days).padStart(2, '0'), lbl: 'Days' },
                  { val: String(hours).padStart(2, '0'), lbl: 'Hours' },
                  { val: String(mins).padStart(2, '0'), lbl: 'Mins' },
                  { val: String(secs).padStart(2, '0'), lbl: 'Secs' },
                ].map((u) => (
                  <div key={u.lbl} className="min-w-[52px] sm:min-w-[60px]">
                    <div className="text-2xl sm:text-5xl font-extrabold text-[#FCD34D] tabular-nums">
                      {u.val}
                    </div>
                    <div className="text-[10px] sm:text-xs uppercase tracking-widest text-white/75 mt-1">
                      {u.lbl}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <Link
                  to={sections.countdown.ctaLink || '/shop'}
                  className="inline-block px-8 py-3.5 rounded-full bg-white text-[#171717] text-sm font-semibold hover:bg-neutral-200 transition"
                >
                  {sections.countdown.ctaText}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </EditableBlock>

      {/* 11. INNOVATION STORY */}
      <EditableBlock id="innovationStory" label="Innovation Story Section" isHidden={!sections.innovationStory.enabled}>
        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center space-y-5">
          <h2 className="text-2xl sm:text-4xl font-bold leading-tight">
            {sections.innovationStory.title}
          </h2>
          <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
            {sections.innovationStory.body}
          </p>
          <div className="pt-2">
            <Link
              to={sections.innovationStory.ctaLink || '/shop'}
              className="inline-block px-8 py-3.5 rounded-full text-white text-sm font-semibold transition hover:opacity-90"
              style={{ backgroundColor: colors.primary }}
            >
              {sections.innovationStory.ctaText}
            </Link>
          </div>
        </section>
      </EditableBlock>

      {/* 12. TESTIMONIALS BANNER */}
      <EditableBlock id="testimonials" label="Customer Testimonials Banner" isHidden={!sections.testimonials.enabled || !currentTestimonial}>
      {currentTestimonial && (
        <section className="px-3 sm:px-6 lg:px-8 py-4">
          <div className="max-w-[1440px] mx-auto relative rounded-2xl sm:rounded-3xl overflow-hidden bg-[#171717] min-h-[320px] sm:min-h-[460px] flex items-center justify-center text-center text-white">
            <img
              src={sections.testimonials.backgroundImage}
              alt="Customer Testimonials"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
            <div className="relative z-10 px-5 py-10 sm:px-6 sm:py-12 max-w-3xl space-y-4 sm:space-y-6">
              <div className="flex justify-center gap-1">
                {Array.from({ length: currentTestimonial.rating }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 sm:w-5 sm:h-5 fill-[#FCD34D] text-[#FCD34D]" />
                ))}
              </div>
              <blockquote className="text-base sm:text-3xl font-medium leading-snug">
                &ldquo;{currentTestimonial.quote}&rdquo;
              </blockquote>
              <p className="text-sm font-semibold text-white/80">— {currentTestimonial.name}</p>

              {testimonialsList.length > 1 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  {testimonialsList.map((t, i) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTestimonialIdx(i)}
                      aria-label={`Testimonial ${i + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        activeTestimonialIdx % testimonialsList.length === i
                          ? 'w-7 bg-white'
                          : 'w-2 bg-white/40'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
      </EditableBlock>

      {/* 13. LEGACY STORY */}
      <EditableBlock id="legacyStory" label="Chef / Brand Legacy Story" isHidden={!sections.legacyStory.enabled}>
        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center space-y-5">
          <h2 className="text-2xl sm:text-4xl font-bold">{sections.legacyStory.title}</h2>
          <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
            {sections.legacyStory.body}
          </p>
          <div className="pt-2">
            <Link
              to={sections.legacyStory.ctaLink || '/about'}
              className="inline-block px-8 py-3.5 rounded-full text-white text-sm font-semibold transition hover:opacity-90"
              style={{ backgroundColor: colors.primary }}
            >
              {sections.legacyStory.ctaText}
            </Link>
          </div>
        </section>
      </EditableBlock>

      {/* 14. NEWSLETTER */}
      <EditableBlock id="newsletter" label="Newsletter Signup Box" isHidden={!sections.newsletter.enabled}>
        <section className="max-w-3xl mx-auto px-4 sm:px-6 pb-16 text-center space-y-5">
          <h2 className="text-2xl sm:text-4xl font-bold">{sections.newsletter.title}</h2>
          <p className="text-sm text-neutral-500">{sections.newsletter.subtitle}</p>
          {newsletterDone ? (
            <div className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>{sections.newsletter.successMessage}</span>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newsletterEmail.trim()) {
                  setNewsletterDone(true);
                  setNewsletterEmail('');
                }
              }}
              className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
            >
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email"
                className="flex-1 px-5 py-3.5 rounded-full border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
              />
              <button
                type="submit"
                className="px-7 py-3.5 rounded-full text-white text-sm font-semibold transition hover:opacity-90"
                style={{ backgroundColor: colors.primary }}
              >
                Subscribe
              </button>
            </form>
          )}
        </section>
      </EditableBlock>
    </div>
  );
};
