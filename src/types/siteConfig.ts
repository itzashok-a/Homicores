import type { CategoryInfo } from './store';

export interface AnnouncementSlideConfig {
  text: string;
  highlight: string;
  to: string;
}

export interface HeroSlideConfig {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  cta: string;
  to: string;
  image: string;
}

export interface TestimonialConfig {
  id: string;
  name: string;
  quote: string;
  rating: number;
}

export interface ServicePerkConfig {
  title: string;
  description: string;
}

export interface SiteConfig {
  brand: {
    name: string;
    showLogoIcon: boolean;
    legalName: string;
    email: string;
    supportPhone: string;
    hours: string;
    address: string;
    freeShippingThreshold: number;
    currencyBadge: string;
  };
  colors: {
    background: string;
    primary: string;
    sale: string;
    topbarBg: string;
    topbarText: string;
    topbarHighlight: string;
    footerBg: string;
    cardSurface: string;
  };
  announcement: {
    enabled: boolean;
    slides: AnnouncementSlideConfig[];
  };
  hero: {
    enabled: boolean;
    slides: HeroSlideConfig[];
  };
  sections: {
    bestSellers: { enabled: boolean; title: string };
    showcaseBanner: {
      enabled: boolean;
      eyebrow: string;
      title: string;
      ctaText: string;
      ctaLink: string;
      image: string;
    };
    triplyRange: { enabled: boolean; title: string };
    combosRange: { enabled: boolean; subtitle: string; title: string };
    comparison: {
      enabled: boolean;
      subtitle: string;
      title: string;
      leftLabel: string;
      leftImage: string;
      rightLabel: string;
      rightImage: string;
    };
    marquee: { enabled: boolean; items: string[] };
    featuredProduct: { enabled: boolean; stockAlert: string };
    collage: {
      enabled: boolean;
      title: string;
      layer1: string;
      layer2: string;
      layer3: string;
      card1Title: string;
      card1Image: string;
      card2Image: string;
      card3Title: string;
      card3Image: string;
      card4Image: string;
    };
    countdown: {
      enabled: boolean;
      title: string;
      ctaText: string;
      ctaLink: string;
      image: string;
      durationHours: number;
    };
    innovationStory: {
      enabled: boolean;
      title: string;
      body: string;
      ctaText: string;
      ctaLink: string;
    };
    testimonials: {
      enabled: boolean;
      backgroundImage: string;
      items: TestimonialConfig[];
    };
    legacyStory: {
      enabled: boolean;
      title: string;
      body: string;
      ctaText: string;
      ctaLink: string;
    };
    newsletter: {
      enabled: boolean;
      title: string;
      subtitle: string;
      successMessage: string;
    };
  };
  footer: {
    description: string;
    copyrightText: string;
    perks: ServicePerkConfig[];
    socials: {
      facebook: string;
      instagram: string;
      youtube: string;
      pinterest: string;
    };
  };
  categories: CategoryInfo[];
}
