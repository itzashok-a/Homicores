import { createContext, useContext } from 'react';
import type { SiteConfig } from '../types/siteConfig';

export type EditableSectionId =
  | 'announcement'
  | 'brand'
  | 'hero'
  | 'bestSellers'
  | 'showcaseBanner'
  | 'triplyRange'
  | 'combosRange'
  | 'comparison'
  | 'marquee'
  | 'featuredProduct'
  | 'collage'
  | 'countdown'
  | 'innovationStory'
  | 'testimonials'
  | 'legacyStory'
  | 'newsletter'
  | 'footer'
  | 'colors';

export const SECTION_LABELS: Record<EditableSectionId, string> = {
  announcement: 'Top Offer Strip',
  brand: 'Header, Logo & Contact',
  hero: 'Hero Banner Slides',
  bestSellers: 'Best Sellers Heading',
  showcaseBanner: 'Culinary Showcase Banner',
  triplyRange: 'Triply Steel Heading',
  combosRange: 'Combo Range Heading',
  comparison: 'Before / After Comparison',
  marquee: 'Scrolling Offer Strip',
  featuredProduct: 'Featured Product Alert',
  collage: '3-Layer Clad Collage',
  countdown: 'Flash Sale Countdown',
  innovationStory: 'Innovation Story',
  testimonials: 'Customer Testimonials',
  legacyStory: 'Brand Legacy Story',
  newsletter: 'Newsletter Signup',
  footer: 'Footer, Perks & Address',
  colors: 'Website Theme Colors',
};

export interface VisualEditorContextValue {
  isVisualEditing: boolean;
  selectedSection: EditableSectionId | null;
  selectSection: (id: EditableSectionId) => void;
  previewHeroSlide: number | null;
  setPreviewHeroSlide: (index: number | null) => void;
  previewTestimonial: number | null;
  setPreviewTestimonial: (index: number | null) => void;
}

export const SiteConfigPreviewContext = createContext<SiteConfig | null>(null);

export const VisualEditorContext = createContext<VisualEditorContextValue>({
  isVisualEditing: false,
  selectedSection: null,
  selectSection: () => {},
  previewHeroSlide: null,
  setPreviewHeroSlide: () => {},
  previewTestimonial: null,
  setPreviewTestimonial: () => {},
});

export function useVisualEditor(): VisualEditorContextValue {
  return useContext(VisualEditorContext);
}
