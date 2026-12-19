import type { SiteConfig } from '../types/siteConfig';
import { CATEGORIES } from './catalog';

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brand: {
    name: 'HOMICORES',
    showLogoIcon: true,
    legalName: 'HOMICORES Kitchenware',
    email: 'info@homicores.com',
    supportPhone: '+91 77270 69854',
    hours: 'MON - SAT 09:00 Hrs to 19:00 Hrs',
    address: 'Shop No. 26/27, Survey No. 824, Parshwanath 9, Near Bidco Corner, Palghar West, Maharashtra - 401404',
    freeShippingThreshold: 1499,
    currencyBadge: '🇮🇳 India (INR ₹)',
  },
  colors: {
    background: '#FFFFFF',
    primary: '#171717',
    sale: '#E11D48',
    topbarBg: '#303131',
    topbarText: '#FAFAFA',
    topbarHighlight: '#FFDDBF',
    footerBg: '#1F1F1F',
    cardSurface: '#FAFAFA',
  },
  announcement: {
    enabled: true,
    slides: [
      {
        text: 'FESTIVE SALE LIVE',
        highlight: '🔥 BUY 2 GET 1 FREE! 🔥',
        to: '/collections/super-combos',
      },
      {
        text: 'FREE EXPRESS SHIPPING ACROSS INDIA',
        highlight: 'Use Code: HOMECORE15 for Extra 15% OFF',
        to: '/shop',
      },
      {
        text: '5 TO 10 YEAR WARRANTY',
        highlight: '100% PFOA-Free Triply & Honey Comb',
        to: '/collections/honeycomb',
      },
    ],
  },
  hero: {
    enabled: true,
    slides: [
      {
        id: 'slide-1',
        eyebrow: 'NEW LAUNCH · ZERO OIL SERIES',
        title: 'Triply Honey Comb Cookware',
        subtitle: 'Stainless steel strength meets effortless zero-oil non-stick cooking.',
        cta: 'Shop Best Sellers',
        to: '/collections/honeycomb',
        image: '/images/hero-cookware.webp',
      },
      {
        id: 'slide-2',
        eyebrow: 'FESTIVE SALE LIVE · SAVE UPTO 60%',
        title: 'Must-Have Combos For Every Home',
        subtitle: 'Upgrade your kitchen with 3-Pc & 5-Pc Triply Honey Comb Sets.',
        cta: 'Shop Super Saver Combos',
        to: '/collections/super-combos',
        image: '/images/prod-combo-set.webp',
      },
      {
        id: 'slide-3',
        eyebrow: '100% PFOA & PTFE FREE',
        title: 'Healthy Cooking Starts Here',
        subtitle: 'Laser-etched 18/8 surgical stainless steel · Works on Gas & Induction.',
        cta: 'Explore All Cookware',
        to: '/shop',
        image: '/images/hero-zero-oil.webp',
      },
    ],
  },
  sections: {
    bestSellers: {
      enabled: true,
      title: 'Exclusive Range of Best Sellers',
    },
    showcaseBanner: {
      enabled: true,
      eyebrow: 'Zero Oil Cooking Experience',
      title: 'Pure Taste. Effortless Release.',
      ctaText: 'Explore Honey Comb',
      ctaLink: '/collections/honeycomb',
      image: '/images/hero-zero-oil.webp',
    },
    triplyRange: {
      enabled: true,
      title: 'Exclusive Triply Steel Range',
    },
    combosRange: {
      enabled: true,
      subtitle: 'Must have combo for every home',
      title: 'SAVE UPTO 60%',
    },
    comparison: {
      enabled: true,
      subtitle: 'Made in India, Made for world',
      title: "INDIA'S LEADING HONEY COMB STAINLESS STEEL COOKWARE BRAND",
      leftLabel: 'Triply Stainless Steel',
      leftImage: '/images/prod-sauce-pan.webp',
      rightLabel: 'HexaPro Honey Comb',
      rightImage: '/images/prod-honeycomb-kadai.webp',
    },
    marquee: {
      enabled: true,
      items: [
        'Lowest Price Guaranteed',
        'Free shipping and returns',
        'By Air 3-Day Delivery',
        'Same Day Dispatch',
      ],
    },
    featuredProduct: {
      enabled: true,
      stockAlert: '',
    },
    collage: {
      enabled: true,
      title: 'Recommended By Top Chef of INDIA',
      layer1:
        'Made from food-grade 18/8 stainless steel, ensuring a rust-free and healthy cooking surface.',
      layer2:
        'An encapsulated aluminum core that provides consistent heat distribution, reducing cooking time and preventing food from burning.',
      layer3:
        'Crafted from AISI 430 magnetic stainless steel, making the cookware compatible with induction cooktops.',
      card1Title: 'Zero Oil Cooking',
      card1Image: '/images/hero-zero-oil.webp',
      card2Image: '/images/prod-honeycomb-kadai.webp',
      card3Title: "Well Day Spend with HOMICORES's TRIPLY",
      card3Image: '/images/hero-cookware.webp',
      card4Image: '/images/prod-pressure-cooker.webp',
    },
    countdown: {
      enabled: true,
      title: 'BUY ANY PRODUCT & GET WOODEN SPATULA FREE',
      ctaText: 'Discover sales',
      ctaLink: '/shop',
      image: '/images/prod-combo-set.webp',
      durationHours: 86,
    },
    innovationStory: {
      enabled: true,
      title: 'For decades the cookware industry lacked innovation. HOMICORES changed all that.',
      body: "That's why we decided to reinvent premium cookware. HOMICORES's Honey Comb cookware brings together the performance of stainless steel, the durability and the convenience of nonstick. The result is cookware that performs to Michelin chef standards, with the cleanup convenience you need at home. Now you can unleash your potential in the kitchen without limits.",
      ctaText: 'Explore Now',
      ctaLink: '/shop',
    },
    testimonials: {
      enabled: false,
      backgroundImage: '/images/hero-cookware.webp',
      items: [],
    },
    legacyStory: {
      enabled: true,
      title: "More Than Just Cookware - It's Legacy",
      body: "With decades of expertise fueling our passion, we're not just providing kitchenware, we're sharing a legacy. From our robust R&D team to our enviable laboratory and expansive sales support, we're a family dedicated to uplifting your culinary journey.",
      ctaText: 'Our Story',
      ctaLink: '/about',
    },
    newsletter: {
      enabled: true,
      title: 'Subscribe to Our Newsletter',
      subtitle: 'Be the first to know when we launch.',
      successMessage: 'Subscribed! Use code HOMECORE15 for 15% OFF.',
    },
  },
  footer: {
    description:
      "India's leading zero-oil Triply Stainless Steel & Laser-Etched Honey Comb cookware brand.",
    copyrightText: 'HOMICORES All Rights Reserved.',
    perks: [
      {
        title: 'Customer service',
        description: 'Direct support Mon–Sat 09:00 to 19:00 Hrs for orders, care tips & warranty.',
      },
      {
        title: 'Fast Free Shipping',
        description: 'Get free express shipping across India on orders ₹1,499+.',
      },
      {
        title: 'Secure payment',
        description: 'Your payment information is processed securely via UPI, Cards & COD.',
      },
    ],
    socials: {
      facebook: 'https://facebook.com',
      instagram: 'https://instagram.com',
      youtube: 'https://youtube.com',
      pinterest: 'https://pinterest.com',
    },
  },
  categories: CATEGORIES,
};
