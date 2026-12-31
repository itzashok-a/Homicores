import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { COUPONS, PRODUCTS } from '../data/catalog';
import { DEFAULT_SITE_CONFIG } from '../data/defaultSiteConfig';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, supabase } from '../lib/supabase';
import type { SiteConfig } from '../types/siteConfig';
import { SiteConfigPreviewContext } from './VisualEditorContext';
import type {
  CartItem,
  CategoryInfo,
  CouponRule,
  CustomerProfile,
  CustomerUser,
  InquiryRecord,
  OrderRecord,
  Product,
  ProductReview,
} from '../types/store';

interface StoreContextValue {
  siteConfig: SiteConfig;
  categories: CategoryInfo[];
  addCategory: (category: CategoryInfo) => CategoryInfo;
  updateCategory: (prevSlug: string, updated: CategoryInfo) => void;
  deleteCategory: (slug: string) => void;
  updateSiteConfig: (next: SiteConfig, silent?: boolean) => void;
  resetSiteConfig: () => void;
  products: Product[];
  coupons: CouponRule[];
  inquiries: InquiryRecord[];
  cart: CartItem[];
  wishlist: string[];
  orders: OrderRecord[];
  customerOrders: OrderRecord[];
  customerOrdersError: string | null;
  customReviews: Record<string, ProductReview[]>;
  appliedCoupon: string | null;
  cartOpen: boolean;
  searchOpen: boolean;
  quickViewProduct: Product | null;
  toast: string | null;
  user: CustomerUser | null;
  customerProfile: CustomerProfile | null;
  isAdmin: boolean;
  authReady: boolean;
  passwordRecovery: boolean;
  cloudStatus: 'idle' | 'syncing' | 'synced' | 'error';
  cloudError: string | null;
  cloudLastSyncAt: string | null;
  signInWithGoogle: (redirectPath?: string) => Promise<{ ok: boolean; message?: string }>;
  signInWithEmail: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  signUpWithEmail: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; needsEmailConfirm?: boolean; message?: string }>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; message?: string }>;
  updateCustomerPassword: (newPassword: string) => Promise<{ ok: boolean; message?: string }>;
  dismissPasswordRecovery: () => void;
  signOutCustomer: () => Promise<void>;
  saveCustomerProfile: (profile: CustomerProfile, silent?: boolean) => Promise<boolean>;
  signInAdmin: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  signOutAdmin: () => Promise<void>;
  refreshPublicData: () => Promise<void>;
  refreshCustomerOrders: () => Promise<void>;
  syncAllToCloud: () => Promise<void>;
  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setQuickViewProduct: (product: Product | null) => void;
  addToCart: (productId: string, variantId?: string, quantity?: number, openDrawer?: boolean) => void;
  updateQuantity: (productId: string, variantId: string, quantity: number) => void;
  removeFromCart: (productId: string, variantId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  placeOrder: (
    customer: OrderRecord['customer'],
    paymentMethod: string
  ) => Promise<{ ok: true; order: OrderRecord } | { ok: false; error: string }>;
  recordVerifiedOrder: (order: OrderRecord) => void;
  addReview: (productId: string, review: Omit<ProductReview, 'id' | 'date' | 'verified'>) => void;
  showToast: (msg: string) => void;
  addProduct: (product: Product) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
  seedMissingDemoProducts: () => Promise<number>;
  updateOrderStatus: (orderId: string, status: OrderRecord['status']) => void;
  updateOrderTracking: (
    orderId: string,
    tracking: { courierName: string; trackingNumber: string; trackingUrl: string }
  ) => void;
  scheduleShiprocketPickup: (
    orderId: string,
    forceManual?: boolean
  ) => Promise<{ ok: boolean; message?: string; skipped?: boolean }>;
  addCoupon: (coupon: CouponRule) => void;
  toggleCouponActive: (code: string) => void;
  deleteCoupon: (code: string) => void;
  addInquiry: (inquiry: Omit<InquiryRecord, 'id' | 'status' | 'createdAt'>) => string;
  toggleInquiryStatus: (id: string) => void;
  resetStoreData: () => void;
  cartCount: number;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const DEFAULT_COUPONS: CouponRule[] = Object.values(COUPONS).map((c) => ({
  ...c,
  active: true,
}));

const LEGACY_DEMO_ORDER_IDS = new Set(['HC-2026-8419', 'HC-2026-8304']);
const LEGACY_DEMO_INQUIRY_IDS = new Set(['INQ-4012', 'INQ-3985']);

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const ORDER_SELECT_FULL =
  'id,user_id,created_at_label,status,estimated_delivery,items,subtotal,discount,shipping,total,coupon_code,payment_method,courier_name,tracking_number,tracking_url,shiprocket_order_id,shiprocket_shipment_id,label_url,pickup_status,customer';
const ORDER_SELECT_CORE =
  'id,user_id,created_at_label,status,estimated_delivery,items,subtotal,discount,shipping,total,coupon_code,payment_method,courier_name,tracking_number,tracking_url,customer';

function mapOrderRow(o: Record<string, unknown>): OrderRecord {
  return {
    id: String(o.id),
    userId: o.user_id ? String(o.user_id) : undefined,
    createdAt: String(o.created_at_label || ''),
    status: (o.status as OrderRecord['status']) || 'Confirmed',
    estimatedDelivery: String(o.estimated_delivery || '3–5 Business Days'),
    items: Array.isArray(o.items) ? (o.items as OrderRecord['items']) : [],
    subtotal: Number(o.subtotal || 0),
    discount: Number(o.discount || 0),
    shipping: Number(o.shipping || 0),
    total: Number(o.total || 0),
    couponCode: o.coupon_code ? String(o.coupon_code) : undefined,
    paymentMethod: String(o.payment_method || ''),
    courierName: o.courier_name ? String(o.courier_name) : undefined,
    trackingNumber: o.tracking_number ? String(o.tracking_number) : undefined,
    trackingUrl: o.tracking_url ? String(o.tracking_url) : undefined,
    shiprocketOrderId: o.shiprocket_order_id ? Number(o.shiprocket_order_id) : undefined,
    shiprocketShipmentId: o.shiprocket_shipment_id
      ? Number(o.shiprocket_shipment_id)
      : undefined,
    labelUrl: o.label_url ? String(o.label_url) : undefined,
    pickupStatus: o.pickup_status ? String(o.pickup_status) : undefined,
    customer: (o.customer || {
      fullName: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
    }) as OrderRecord['customer'],
  };
}

async function fetchOrdersRows(userId?: string): Promise<{
  rows: OrderRecord[] | null;
  error: string | null;
}> {
  const runQuery = async (cols: string) => {
    let query = supabase.from('orders').select(cols).order('created_at', { ascending: false });
    if (userId) query = query.eq('user_id', userId);
    return query;
  };

  let res = await runQuery(ORDER_SELECT_FULL);
  if (res.error) {
    res = await runQuery(ORDER_SELECT_CORE);
  }
  if (res.error) {
    return { rows: null, error: res.error.message };
  }
  const rows = Array.isArray(res.data)
    ? res.data.map((row) => mapOrderRow(row as unknown as Record<string, unknown>))
    : [];
  return { rows, error: null };
}

function saveCustomerOrdersCache(userId: string, list: OrderRecord[]) {
  try {
    localStorage.setItem(`hc_customer_orders_${userId}`, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

function upgradeLegacySiteConfig(cfg: SiteConfig): SiteConfig {
  const sec = cfg.sections;
  const annSlides = cfg.announcement.slides.map((s) => {
    if (s.text === 'FESTIVE SALE LIVE' && s.highlight.includes('BUY 2 GET 1 FREE')) {
      return { ...s, text: 'Festive Sale:', highlight: 'Buy 2, get 1 free' };
    }
    if (s.text === 'FREE EXPRESS SHIPPING ACROSS INDIA') {
      return { ...s, text: 'Free express shipping across India', highlight: 'Use HOMECORE15 for Extra 15% Off' };
    }
    if (s.text === '5 TO 10 YEAR WARRANTY') {
      return { ...s, text: '5 to 10-Year Warranty', highlight: '100% PFOA-free Tri-Ply & Honeycomb' };
    }
    return s;
  });

  const heroSlides = cfg.hero.slides.map((s) => {
    if (s.eyebrow === 'NEW LAUNCH · ZERO OIL SERIES') {
      return { ...s, eyebrow: 'New Launch · Zero-Oil Series' };
    }
    if (s.eyebrow === 'FESTIVE SALE LIVE · SAVE UPTO 60%') {
      return { ...s, eyebrow: 'Festive Sale · Save Up to 60%' };
    }
    return s;
  });

  const hasMismatchedComparison =
    sec.comparison.leftImage === '/images/prod-sauce-pan.webp' &&
    sec.comparison.rightImage === '/images/prod-honeycomb-kadai.webp';

  return {
    ...cfg,
    announcement: { ...cfg.announcement, slides: annSlides },
    hero: { ...cfg.hero, slides: heroSlides },
    sections: {
      ...sec,
      bestSellers: {
        ...sec.bestSellers,
        title:
          sec.bestSellers.title === 'Exclusive Range of Best Sellers'
            ? 'Our Best Sellers'
            : sec.bestSellers.title,
      },
      combosRange: {
        ...sec.combosRange,
        subtitle:
          sec.combosRange.subtitle === 'Must have combo for every home'
            ? 'Must-have combo for every home'
            : sec.combosRange.subtitle,
        title: sec.combosRange.title === 'SAVE UPTO 60%' ? 'SAVE UP TO 60%' : sec.combosRange.title,
      },
      comparison: {
        ...sec.comparison,
        subtitle:
          sec.comparison.subtitle === 'Made in India, Made for world'
            ? 'Made in India, Made for the world'
            : sec.comparison.subtitle,
        title:
          sec.comparison.title === "INDIA'S LEADING HONEY COMB STAINLESS STEEL COOKWARE BRAND"
            ? "India's Leading Honeycomb Stainless Steel Cookware Brand"
            : sec.comparison.title,
        leftImage: hasMismatchedComparison
          ? '/images/compare-triply-frypan.jpg'
          : sec.comparison.leftImage,
        rightImage: hasMismatchedComparison
          ? '/images/prod-honeycomb-frypan.webp'
          : sec.comparison.rightImage,
      },
      collage: {
        ...sec.collage,
        title:
          sec.collage.title === 'Recommended By Top Chef of INDIA'
            ? 'Recommended by Top Chefs of India'
            : sec.collage.title,
        layer2:
          sec.collage.layer2 ===
          'An encapsulated aluminum core that provides consistent heat distribution, reducing cooking time and preventing food from burning.'
            ? 'Built with an encapsulated aluminum core that provides consistent heat distribution, reducing cooking time and preventing food from burning.'
            : sec.collage.layer2,
        card3Title:
          sec.collage.card3Title === "Well Day Spend with HOMICORES's TRIPLY"
            ? 'A day well spent with HOMICORES Triply'
            : sec.collage.card3Title,
      },
      countdown: {
        ...sec.countdown,
        title:
          sec.countdown.title === 'BUY ANY PRODUCT & GET WOODEN SPATULA FREE'
            ? 'BUY ANY PRODUCT & GET A FREE WOODEN SPATULA'
            : sec.countdown.title,
        ctaText: sec.countdown.ctaText === 'Discover sales' ? 'Shop the sale' : sec.countdown.ctaText,
      },
      innovationStory: {
        ...sec.innovationStory,
        ctaText:
          sec.innovationStory.ctaText === 'Explore Now'
            ? 'Shop Cookware'
            : sec.innovationStory.ctaText,
      },
      legacyStory: {
        ...sec.legacyStory,
        title:
          sec.legacyStory.title === "More Than Just Cookware - It's Legacy"
            ? 'More Than Just Cookware: Our Legacy'
            : sec.legacyStory.title,
      },
    },
  };
}

function mergeSiteConfig(saved: Partial<SiteConfig>): SiteConfig {
  const merged: SiteConfig = {
    ...DEFAULT_SITE_CONFIG,
    ...saved,
    brand: { ...DEFAULT_SITE_CONFIG.brand, ...(saved.brand || {}) },
    colors: { ...DEFAULT_SITE_CONFIG.colors, ...(saved.colors || {}) },
    announcement: { ...DEFAULT_SITE_CONFIG.announcement, ...(saved.announcement || {}) },
    hero: { ...DEFAULT_SITE_CONFIG.hero, ...(saved.hero || {}) },
    sections: { ...DEFAULT_SITE_CONFIG.sections, ...(saved.sections || {}) },
    footer: { ...DEFAULT_SITE_CONFIG.footer, ...(saved.footer || {}) },
    categories: Array.isArray(saved.categories)
      ? saved.categories
      : DEFAULT_SITE_CONFIG.categories,
  };
  return upgradeLegacySiteConfig(merged);
}

function toCategorySlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return cleaned || 'category';
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() =>
    mergeSiteConfig(safeLoad<Partial<SiteConfig>>('hc_site_config', {}))
  );
  const [products, setProducts] = useState<Product[]>(() => {
    const loaded = safeLoad<Product[]>('hc_products', PRODUCTS);
    return Array.isArray(loaded) && loaded.length > 0 ? loaded : PRODUCTS;
  });
  const [coupons, setCoupons] = useState<CouponRule[]>(() => safeLoad('hc_coupons', DEFAULT_COUPONS));
  const [inquiries, setInquiries] = useState<InquiryRecord[]>(() =>
    safeLoad<InquiryRecord[]>('hc_inquiries', []).filter(
      (i) => !LEGACY_DEMO_INQUIRY_IDS.has(i.id)
    )
  );
  const [cart, setCart] = useState<CartItem[]>(() => safeLoad('hc_cart', []));
  const [wishlist, setWishlist] = useState<string[]>(() => safeLoad('hc_wishlist', []));
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    safeLoad<OrderRecord[]>('hc_orders', []).filter((o) => !LEGACY_DEMO_ORDER_IDS.has(o.id))
  );
  const [customerOrders, setCustomerOrders] = useState<OrderRecord[]>([]);
  const [customerOrdersError, setCustomerOrdersError] = useState<string | null>(null);
  const [customReviews, setCustomReviews] = useState<Record<string, ProductReview[]>>(() =>
    safeLoad('hc_reviews', {})
  );
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(() =>
    safeLoad('hc_coupon', null)
  );
  const [cartOpen, setCartOpen] = useState(() => {
    try {
      return sessionStorage.getItem('hc_cart_open') === '1';
    } catch {
      return false;
    }
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [user, setUser] = useState<CustomerUser | null>(null);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [passwordRecovery, setPasswordRecovery] = useState(() =>
    typeof window !== 'undefined' &&
    (window.location.hash.includes('type=recovery') ||
      window.location.search.includes('type=recovery'))
  );
  const [cloudStatus, setCloudStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudLastSyncAt, setCloudLastSyncAt] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const markCloudResult = useCallback((error?: { message: string } | null) => {
    if (error) {
      setCloudStatus('error');
      setCloudError(error.message);
    } else {
      setCloudStatus('synced');
      setCloudError(null);
      setCloudLastSyncAt(
        new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }
  }, []);

  const refreshPublicData = useCallback(async () => {
    const [cfgRes, prodRes, coupRes, revRes] = await Promise.all([
      supabase.from('site_settings').select('config').eq('id', 'default').maybeSingle(),
      supabase
        .from('products')
        .select('data')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase.from('coupons').select('code,type,value,min_order,label,active'),
      supabase
        .from('product_reviews')
        .select('id,product_id,author,city,rating,date_label,title,comment,verified')
        .order('created_at', { ascending: false }),
    ]);

    const firstErr = cfgRes.error || prodRes.error || coupRes.error || revRes.error;
    if (firstErr) {
      markCloudResult(firstErr);
      return;
    }

    const dbInitialized = Boolean(cfgRes.data?.config);

    if (cfgRes.data?.config) {
      setSiteConfig(mergeSiteConfig(cfgRes.data.config as Partial<SiteConfig>));
    }

    if (prodRes.data && prodRes.data.length > 0) {
      setProducts(prodRes.data.map((row) => row.data as Product));
    } else if (prodRes.data && prodRes.data.length === 0) {
      setProducts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const missing = PRODUCTS.filter((p) => !existingIds.has(p.id));
        if (prev.length === 0) return PRODUCTS;
        return missing.length > 0 ? [...prev, ...missing] : prev;
      });
    }

    if (coupRes.data && (coupRes.data.length > 0 || dbInitialized)) {
      setCoupons(
        coupRes.data.map((c) => ({
          code: String(c.code),
          type: c.type === 'flat' ? 'flat' : 'percent',
          value: Number(c.value),
          minOrder: Number(c.min_order),
          label: String(c.label),
          active: Boolean(c.active),
        }))
      );
    }

    if (revRes.data) {
      const grouped: Record<string, ProductReview[]> = {};
      for (const r of revRes.data) {
        const pid = String(r.product_id);
        if (!grouped[pid]) grouped[pid] = [];
        grouped[pid].push({
          id: String(r.id),
          author: String(r.author),
          city: String(r.city),
          rating: Number(r.rating),
          date: String(r.date_label),
          title: String(r.title),
          comment: String(r.comment),
          verified: Boolean(r.verified),
        });
      }
      setCustomReviews(grouped);
    }

    markCloudResult(null);
  }, [markCloudResult]);

  const refreshAdminData = useCallback(async () => {
    const [ordResult, inqRes] = await Promise.all([
      fetchOrdersRows(),
      supabase
        .from('inquiries')
        .select('id,type,name,email,phone,order_id,message,status,created_at_label')
        .order('created_at', { ascending: false }),
    ]);

    if (ordResult.rows) {
      setOrders(ordResult.rows);
    }

    if (inqRes.data) {
      setInquiries(
        inqRes.data.map((i) => ({
          id: String(i.id),
          type: i.type as InquiryRecord['type'],
          name: String(i.name),
          email: String(i.email),
          phone: String(i.phone),
          orderId: i.order_id ? String(i.order_id) : undefined,
          message: String(i.message),
          status: i.status as InquiryRecord['status'],
          createdAt: String(i.created_at_label),
        }))
      );
    }
  }, []);

  const refreshCustomerData = useCallback(async (u: CustomerUser) => {
    const [profRes, ordResult] = await Promise.all([
      supabase
        .from('customer_profiles')
        .select('full_name,email,phone,address,city,state,pincode')
        .eq('id', u.id)
        .maybeSingle(),
      fetchOrdersRows(u.id),
    ]);

    if (profRes.data) {
      setCustomerProfile({
        fullName: String(profRes.data.full_name || u.fullName),
        email: String(profRes.data.email || u.email),
        phone: String(profRes.data.phone || ''),
        address: String(profRes.data.address || ''),
        city: String(profRes.data.city || ''),
        state: String(profRes.data.state || ''),
        pincode: String(profRes.data.pincode || ''),
      });
    } else {
      setCustomerProfile({
        fullName: u.fullName,
        email: u.email,
        phone: '',
        address: '',
        city: '',
        state: '',
        pincode: '',
      });
    }

    if (ordResult.rows) {
      setCustomerOrdersError(null);
      setCustomerOrders(ordResult.rows);
      saveCustomerOrdersCache(u.id, ordResult.rows);
    } else {
      setCustomerOrdersError(ordResult.error || 'Could not sync your order history.');
      const fallbackCached = safeLoad<OrderRecord[]>(`hc_customer_orders_${u.id}`, []);
      if (fallbackCached.length > 0) {
        setCustomerOrders(fallbackCached);
      }
    }
  }, []);

  const latestSessionRef = React.useRef<{ user: CustomerUser | null; isAdmin: boolean }>({
    user: null,
    isAdmin: false,
  });

  useEffect(() => {
    latestSessionRef.current = { user, isAdmin };
  }, [user, isAdmin]);

  const refreshCustomerOrders = useCallback(async () => {
    const current = latestSessionRef.current;
    if (!current.user) return;
    await refreshCustomerData(current.user);
    if (current.isAdmin) {
      await refreshAdminData();
    }
  }, [refreshCustomerData, refreshAdminData]);

  useEffect(() => {
    void refreshPublicData();

    const applySession = (session: { user: import('@supabase/supabase-js').User } | null) => {
      if (!session?.user) {
        setUser(null);
        setCustomerProfile(null);
        setCustomerOrders([]);
        setCustomerOrdersError(null);
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }
      const su = session.user;
      const meta = (su.user_metadata || {}) as Record<string, unknown>;
      const adminOk = su.app_metadata?.role === 'admin';
      const mapped: CustomerUser = {
        id: su.id,
        email: su.email || '',
        fullName:
          String(meta.full_name || meta.name || su.email?.split('@')[0] || 'Customer').trim(),
        avatarUrl:
          typeof (meta.avatar_url || meta.picture) === 'string'
            ? String(meta.avatar_url || meta.picture)
            : undefined,
        provider: String(su.app_metadata?.provider || 'email'),
        isAdmin: adminOk,
      };
      setUser(mapped);
      setIsAdmin(adminOk);
      const cachedOrders = safeLoad<OrderRecord[]>(`hc_customer_orders_${mapped.id}`, []);
      if (cachedOrders.length > 0) {
        setCustomerOrders((prev) => (prev.length > 0 ? prev : cachedOrders));
      }
      setAuthReady(true);
      void refreshCustomerData(mapped);
      if (adminOk) {
        void refreshAdminData();
      }
    };

    void supabase.auth.getSession().then(({ data }) => {
      applySession(data.session);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true);
      }
      applySession(session);
    });

    const syncAllActive = () => {
      void refreshPublicData();
      const { user: activeUser, isAdmin: activeAdmin } = latestSessionRef.current;
      if (activeUser) void refreshCustomerData(activeUser);
      if (activeAdmin) void refreshAdminData();
    };

    const onFocus = () => syncAllActive();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncAllActive();
      }
    };
    const pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncAllActive();
      }
    }, 25000);

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      authSub.subscription.unsubscribe();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(pollTimer);
    };
  }, [refreshPublicData, refreshAdminData, refreshCustomerData]);

  useEffect(() => {
    localStorage.setItem('hc_site_config', JSON.stringify(siteConfig));
    document.title = `${siteConfig.brand.name} — Healthy Triply & Honeycomb Cookware`;
  }, [siteConfig]);

  useEffect(() => {
    localStorage.setItem('hc_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('hc_coupons', JSON.stringify(coupons));
  }, [coupons]);

  useEffect(() => {
    localStorage.setItem('hc_inquiries', JSON.stringify(inquiries));
  }, [inquiries]);

  useEffect(() => {
    localStorage.setItem('hc_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    try {
      sessionStorage.setItem('hc_cart_open', cartOpen ? '1' : '0');
    } catch {
      // ignore
    }
  }, [cartOpen]);

  useEffect(() => {
    localStorage.setItem('hc_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem('hc_orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('hc_reviews', JSON.stringify(customReviews));
  }, [customReviews]);

  useEffect(() => {
    localStorage.setItem('hc_coupon', JSON.stringify(appliedCoupon));
  }, [appliedCoupon]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (!e.newValue) return;
      try {
        if (e.key === 'hc_site_config') {
          setSiteConfig(mergeSiteConfig(JSON.parse(e.newValue) as Partial<SiteConfig>));
        } else if (e.key === 'hc_products') {
          const parsed = JSON.parse(e.newValue) as Product[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setProducts(parsed);
          }
        } else if (e.key === 'hc_coupons') {
          setCoupons(JSON.parse(e.newValue) as CouponRule[]);
        } else if (e.key === 'hc_orders') {
          setOrders(JSON.parse(e.newValue) as OrderRecord[]);
        } else if (e.key === 'hc_inquiries') {
          setInquiries(JSON.parse(e.newValue) as InquiryRecord[]);
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const signInAdmin = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.session) {
      return { ok: false, message: error?.message || 'Invalid administrator credentials.' };
    }
    if (data.user.app_metadata?.role !== 'admin') {
      await supabase.auth.signOut();
      return { ok: false, message: 'This account does not have administrator access.' };
    }
    setIsAdmin(true);
    await Promise.all([refreshPublicData(), refreshAdminData()]);
    return { ok: true };
  };

  const signOutAdmin = async () => {
    await supabase.auth.signOut();
    setIsAdmin(false);
  };

  const signInWithGoogle = async (redirectPath?: string) => {
    try {
      const checkRes = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
      });
      if (checkRes.ok) {
        const settings = (await checkRes.json()) as { external?: { google?: boolean } };
        if (settings?.external?.google === false) {
          return {
            ok: false,
            message:
              'Google Sign-In is disabled on Supabase. Enable Google under Authentication → Providers → Google.',
          };
        }
      }
    } catch {
      // proceed to OAuth attempt if preflight fails
    }

    const target = redirectPath
      ? `${window.location.origin}${redirectPath}`
      : `${window.location.origin}/account`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: target },
    });
    if (error) {
      const msg = error.message.toLowerCase().includes('provider')
        ? 'Google login needs Google OAuth enabled in Supabase Auth → Providers.'
        : error.message;
      return { ok: false, message: msg };
    }
    return { ok: true };
  };

  const signInWithEmail = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.session) {
      return { ok: false, message: error?.message || 'Invalid email or password.' };
    }
    showToast('Welcome back!');
    return { ok: true };
  };

  const signUpWithEmail = async (fullName: string, email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: `${window.location.origin}/account`,
      },
    });
    if (error) {
      return { ok: false, message: error.message };
    }
    if (data.session?.user) {
      await supabase.from('customer_profiles').upsert(
        {
          id: data.session.user.id,
          full_name: fullName.trim(),
          email: email.trim(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
      showToast(`Welcome to ${siteConfig.brand.name}!`);
      return { ok: true, needsEmailConfirm: false };
    }
    return {
      ok: true,
      needsEmailConfirm: true,
      message: 'Account created! Please check your email inbox/spam to confirm your email address.',
    };
  };

  const sendPasswordReset = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/account`,
    });
    if (error) {
      return { ok: false, message: error.message };
    }
    return { ok: true, message: 'Password reset link sent to your email.' };
  };

  const updateCustomerPassword = async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return { ok: false, message: error.message };
    }
    setPasswordRecovery(false);
    showToast('Password updated successfully!');
    return { ok: true };
  };

  const dismissPasswordRecovery = () => setPasswordRecovery(false);

  const signOutCustomer = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setCustomerProfile(null);
    setCustomerOrders([]);
    setOrders([]);
    setPasswordRecovery(false);
    setIsAdmin(false);
    showToast('Signed out');
  };

  const saveCustomerProfile = async (profile: CustomerProfile, silent = false) => {
    if (!user) return false;
    setCustomerProfile(profile);
    const { error } = await supabase.from('customer_profiles').upsert(
      {
        id: user.id,
        full_name: profile.fullName,
        email: profile.email || user.email,
        phone: profile.phone,
        address: profile.address,
        city: profile.city,
        state: profile.state,
        pincode: profile.pincode,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (error) {
      if (!silent) showToast(`Profile save error: ${error.message}`);
      return false;
    }
    if (!silent) showToast('Delivery address & profile saved!');
    return true;
  };

  const addToCart = (
    productId: string,
    variantId?: string,
    quantity = 1,
    openDrawer = true
  ) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    const resolvedVariant = variantId || product.variants[0].id;

    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.productId === productId && item.variantId === resolvedVariant
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [...prev, { productId, variantId: resolvedVariant, quantity }];
    });

    showToast(`Added ${product.shortName} to your bag`);
    if (openDrawer) setCartOpen(true);
  };

  const updateQuantity = (productId: string, variantId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId, variantId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId && item.variantId === variantId
          ? { ...item, quantity }
          : item
      )
    );
  };

  const removeFromCart = (productId: string, variantId: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variantId === variantId))
    );
  };

  const clearCart = () => {
    setCart([]);
    setAppliedCoupon(null);
  };

  const toggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      showToast(exists ? 'Removed from Wishlist' : 'Saved to Wishlist');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const { cartCount, subtotal } = useMemo(() => {
    let count = 0;
    let sum = 0;
    for (const item of cart) {
      const product = products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId) || product?.variants[0];
      if (product && variant) {
        count += item.quantity;
        sum += variant.price * item.quantity;
      }
    }
    return { cartCount: count, subtotal: sum };
  }, [cart, products]);

  const discount = useMemo(() => {
    if (!appliedCoupon) return 0;
    const coupon = coupons.find((c) => c.code === appliedCoupon && c.active);
    if (!coupon || subtotal < coupon.minOrder) return 0;
    if (coupon.type === 'percent') {
      return Math.round((subtotal * coupon.value) / 100);
    }
    return Math.min(coupon.value, subtotal);
  }, [appliedCoupon, subtotal, coupons]);

  const shippingFee =
    subtotal === 0 || subtotal >= siteConfig.brand.freeShippingThreshold ? 0 : 99;
  const total = Math.max(0, subtotal - discount + shippingFee);

  const applyCoupon = (rawCode: string): { ok: boolean; message: string } => {
    const code = rawCode.trim().toUpperCase();
    const coupon = coupons.find((c) => c.code === code && c.active);
    if (!coupon) {
      return { ok: false, message: 'Invalid or inactive coupon code.' };
    }
    if (subtotal < coupon.minOrder) {
      return {
        ok: false,
        message: `Add ₹${(coupon.minOrder - subtotal).toLocaleString('en-IN')} more to unlock ${code}.`,
      };
    }
    setAppliedCoupon(code);
    showToast(`Coupon ${code} applied!`);
    return { ok: true, message: `${coupon.label} applied!` };
  };

  const removeCoupon = () => setAppliedCoupon(null);

  const placeOrder = async (
    customer: OrderRecord['customer'],
    paymentMethod: string
  ): Promise<{ ok: true; order: OrderRecord } | { ok: false; error: string }> => {
    if (!user?.id) {
      return { ok: false, error: 'Please sign in or create an account to place an order.' };
    }

    const orderItems = cart
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        const variant =
          product?.variants.find((v) => v.id === item.variantId) || product?.variants[0];
        if (!product || !variant) return null;
        return {
          productId: product.id,
          name: product.name,
          variantLabel: variant.label,
          price: variant.price,
          quantity: item.quantity,
          image: product.images[0],
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const newOrder: OrderRecord = {
      id: `HC-2026-${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 90)}`,
      userId: user.id,
      createdAt: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: 'Confirmed',
      estimatedDelivery: '3–5 Business Days',
      items: orderItems,
      subtotal,
      discount,
      shipping: shippingFee,
      total,
      couponCode: appliedCoupon || undefined,
      paymentMethod,
      customer,
    };

    const { error } = await supabase.from('orders').insert({
      id: newOrder.id,
      user_id: user.id,
      created_at_label: newOrder.createdAt,
      status: newOrder.status,
      estimated_delivery: newOrder.estimatedDelivery,
      items: newOrder.items,
      subtotal: newOrder.subtotal,
      discount: newOrder.discount,
      shipping: newOrder.shipping,
      total: newOrder.total,
      coupon_code: newOrder.couponCode || null,
      payment_method: newOrder.paymentMethod,
      customer: newOrder.customer,
    });

    if (error) {
      showToast(`Order error: ${error.message}`);
      return { ok: false, error: error.message };
    }

    setOrders((prev) => [newOrder, ...prev]);
    setCustomerOrders((prev) => {
      const next = [newOrder, ...prev.filter((o) => o.id !== newOrder.id)];
      saveCustomerOrdersCache(user.id, next);
      return next;
    });
    setCustomerOrdersError(null);
    void saveCustomerProfile(customer, true);
    clearCart();

    void fetch(`${SUPABASE_URL}/functions/v1/send-order-email`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ orderId: newOrder.id, eventType: 'order_confirmed' }),
    }).catch(() => null);

    return { ok: true, order: newOrder };
  };

  const recordVerifiedOrder = (order: OrderRecord) => {
    setOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);
    const targetUserId = user?.id || order.userId;
    if (targetUserId) {
      setCustomerOrders((prev) => {
        const next = [order, ...prev.filter((o) => o.id !== order.id)];
        saveCustomerOrdersCache(targetUserId, next);
        return next;
      });
      setCustomerOrdersError(null);
      if (user) {
        void saveCustomerProfile(order.customer, true);
      }
    }
    clearCart();
  };

  const addReview = (
    productId: string,
    review: Omit<ProductReview, 'id' | 'date' | 'verified'>
  ) => {
    const newRev: ProductReview = {
      ...review,
      id: `rev-${Date.now()}`,
      date: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      verified: true,
    };
    setCustomReviews((prev) => ({
      ...prev,
      [productId]: [newRev, ...(prev[productId] || [])],
    }));

    void supabase
      .from('product_reviews')
      .insert({
        id: newRev.id,
        product_id: productId,
        author: newRev.author,
        city: newRev.city,
        rating: newRev.rating,
        date_label: newRev.date,
        title: newRev.title,
        comment: newRev.comment,
        verified: true,
      })
      .then(({ error }) => {
        showToast(
          error ? 'Review saved locally' : 'Thank you! Your review has been published.'
        );
      });
  };

  // Admin cloud-synced mutations
  const addProduct = (product: Product) => {
    setProducts((prev) => [product, ...prev]);
    setCloudStatus('syncing');
    void supabase
      .from('products')
      .upsert(
        {
          id: product.id,
          slug: product.slug,
          category: product.category,
          collection: product.collection,
          sort_order: -1,
          data: product,
        },
        { onConflict: 'id' }
      )
      .then(({ error }) => {
        markCloudResult(error);
        showToast(error ? `Cloud save error: ${error.message}` : `Added "${product.shortName}" live`);
      });
  };

  const updateProduct = (product: Product) => {
    setProducts((prev) => prev.map((p) => (p.id === product.id ? product : p)));
    setCloudStatus('syncing');
    void supabase
      .from('products')
      .upsert(
        {
          id: product.id,
          slug: product.slug,
          category: product.category,
          collection: product.collection,
          data: product,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .then(({ error }) => {
        markCloudResult(error);
        showToast(error ? `Cloud save error: ${error.message}` : `Updated "${product.shortName}" live`);
      });
  };

  const deleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCart((prev) => prev.filter((item) => item.productId !== productId));
    setCloudStatus('syncing');
    void supabase
      .from('products')
      .delete()
      .eq('id', productId)
      .then(({ error }) => {
        markCloudResult(error);
        showToast(error ? `Cloud delete error: ${error.message}` : 'Product deleted live');
      });
  };

  const scheduleShiprocketPickup = async (
    orderId: string,
    forceManual = true
  ): Promise<{ ok: boolean; message?: string; skipped?: boolean }> => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        const msg = 'Admin session expired. Please re-login.';
        if (forceManual) showToast(msg);
        return { ok: false, message: msg };
      }

      const res = await fetch(`${SUPABASE_URL}/functions/v1/schedule-shiprocket-pickup`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ orderId, forceManual }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = String(data?.error || 'Could not schedule Shiprocket pickup.');
        if (data?.shiprocketShipmentId) {
          setOrders((prev) =>
            prev.map((o) =>
              o.id === orderId
                ? {
                    ...o,
                    shiprocketOrderId: data.shiprocketOrderId || o.shiprocketOrderId,
                    shiprocketShipmentId: data.shiprocketShipmentId || o.shiprocketShipmentId,
                    pickupStatus: 'AWB Pending',
                  }
                : o
            )
          );
        }
        showToast(msg);
        return { ok: false, message: msg };
      }

      if (data?.skipped) {
        return { ok: true, skipped: true, message: String(data.reason || '') };
      }

      const patch = {
        courierName: data.courierName ? String(data.courierName) : undefined,
        trackingNumber: data.trackingNumber ? String(data.trackingNumber) : undefined,
        trackingUrl: data.trackingUrl ? String(data.trackingUrl) : undefined,
        labelUrl: data.labelUrl ? String(data.labelUrl) : undefined,
        pickupStatus: data.pickupStatus ? String(data.pickupStatus) : 'Scheduled',
        shiprocketOrderId: data.shiprocketOrderId ? Number(data.shiprocketOrderId) : undefined,
        shiprocketShipmentId: data.shiprocketShipmentId
          ? Number(data.shiprocketShipmentId)
          : undefined,
      };

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                courierName: patch.courierName ?? o.courierName,
                trackingNumber: patch.trackingNumber ?? o.trackingNumber,
                trackingUrl: patch.trackingUrl ?? o.trackingUrl,
                labelUrl: patch.labelUrl ?? o.labelUrl,
                pickupStatus: patch.pickupStatus,
                shiprocketOrderId: patch.shiprocketOrderId ?? o.shiprocketOrderId,
                shiprocketShipmentId: patch.shiprocketShipmentId ?? o.shiprocketShipmentId,
              }
            : o
        )
      );
      setCustomerOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                courierName: patch.courierName ?? o.courierName,
                trackingNumber: patch.trackingNumber ?? o.trackingNumber,
                trackingUrl: patch.trackingUrl ?? o.trackingUrl,
              }
            : o
        )
      );

      const summary = patch.trackingNumber
        ? `Pickup scheduled via ${patch.courierName || 'Shiprocket'} · AWB ${patch.trackingNumber}`
        : `Shiprocket pickup scheduled for ${orderId}`;
      showToast(summary);
      return { ok: true, message: summary };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Shiprocket pickup request failed.';
      if (forceManual) showToast(msg);
      return { ok: false, message: msg };
    }
  };

  const updateOrderStatus = (orderId: string, status: OrderRecord['status']) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    setCustomerOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    setCloudStatus('syncing');
    void supabase
      .from('orders')
      .update({ status })
      .eq('id', orderId)
      .then(({ error }) => {
        markCloudResult(error);
        showToast(
          error ? `Cloud update error: ${error.message}` : `Order ${orderId} marked as ${status}`
        );
        if (!error) {
          void fetch(`${SUPABASE_URL}/functions/v1/send-order-email`, {
            method: 'POST',
            headers: {
              apikey: SUPABASE_PUBLISHABLE_KEY,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ orderId, eventType: 'order_status_updated' }),
          }).catch(() => null);

          if (status === 'Packed') {
            void scheduleShiprocketPickup(orderId, false);
          }
        }
      });
  };

  const updateOrderTracking = (
    orderId: string,
    tracking: { courierName: string; trackingNumber: string; trackingUrl: string }
  ) => {
    const cleanCourier = tracking.courierName.trim();
    const cleanNum = tracking.trackingNumber.trim();
    const cleanUrl = tracking.trackingUrl.trim();
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              courierName: cleanCourier || undefined,
              trackingNumber: cleanNum || undefined,
              trackingUrl: cleanUrl || undefined,
            }
          : o
      )
    );
    setCloudStatus('syncing');
    void supabase
      .from('orders')
      .update({
        courier_name: cleanCourier || null,
        tracking_number: cleanNum || null,
        tracking_url: cleanUrl || null,
      })
      .eq('id', orderId)
      .then(({ error }) => {
        markCloudResult(error);
        showToast(
          error
            ? `Cloud tracking error: ${error.message}`
            : `Saved shipment tracking for ${orderId}`
        );
        if (!error && cleanNum) {
          void fetch(`${SUPABASE_URL}/functions/v1/send-order-email`, {
            method: 'POST',
            headers: {
              apikey: SUPABASE_PUBLISHABLE_KEY,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ orderId, eventType: 'order_status_updated' }),
          }).catch(() => null);
        }
      });
  };

  const addCoupon = (coupon: CouponRule) => {
    setCoupons((prev) => [coupon, ...prev.filter((c) => c.code !== coupon.code)]);
    setCloudStatus('syncing');
    void supabase
      .from('coupons')
      .upsert(
        {
          code: coupon.code,
          type: coupon.type,
          value: coupon.value,
          min_order: coupon.minOrder,
          label: coupon.label,
          active: coupon.active,
        },
        { onConflict: 'code' }
      )
      .then(({ error }) => {
        markCloudResult(error);
        showToast(error ? `Cloud save error: ${error.message}` : `Coupon ${coupon.code} live`);
      });
  };

  const toggleCouponActive = (code: string) => {
    const current = coupons.find((c) => c.code === code);
    const nextActive = current ? !current.active : true;
    setCoupons((prev) => prev.map((c) => (c.code === code ? { ...c, active: nextActive } : c)));
    setCloudStatus('syncing');
    void supabase
      .from('coupons')
      .update({ active: nextActive })
      .eq('code', code)
      .then(({ error }) => markCloudResult(error));
  };

  const deleteCoupon = (code: string) => {
    setCoupons((prev) => prev.filter((c) => c.code !== code));
    if (appliedCoupon === code) setAppliedCoupon(null);
    setCloudStatus('syncing');
    void supabase
      .from('coupons')
      .delete()
      .eq('code', code)
      .then(({ error }) => {
        markCloudResult(error);
        showToast(error ? `Cloud delete error: ${error.message}` : `Deleted coupon ${code}`);
      });
  };

  const addInquiry = (inquiry: Omit<InquiryRecord, 'id' | 'status' | 'createdAt'>) => {
    const id = `INQ-${Math.floor(1000 + Math.random() * 9000)}`;
    const record: InquiryRecord = {
      ...inquiry,
      id,
      status: 'Open',
      createdAt: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setInquiries((prev) => [record, ...prev]);

    void supabase.from('inquiries').insert({
      id: record.id,
      type: record.type,
      name: record.name,
      email: record.email,
      phone: record.phone,
      order_id: record.orderId || null,
      message: record.message,
      status: record.status,
      created_at_label: record.createdAt,
    });

    return id;
  };

  const toggleInquiryStatus = (id: string) => {
    const current = inquiries.find((i) => i.id === id);
    const nextStatus = current?.status === 'Open' ? 'Resolved' : 'Open';
    setInquiries((prev) =>
      prev.map((inq) => (inq.id === id ? { ...inq, status: nextStatus } : inq))
    );
    void supabase.from('inquiries').update({ status: nextStatus }).eq('id', id);
  };

  const updateSiteConfig = (next: SiteConfig, silent = false) => {
    setSiteConfig(next);
    setCloudStatus('syncing');
    void supabase
      .from('site_settings')
      .upsert(
        { id: 'default', config: next, updated_at: new Date().toISOString() },
        { onConflict: 'id' }
      )
      .then(({ error }) => {
        markCloudResult(error);
        if (error) {
          showToast(`Cloud save error: ${error.message}`);
        } else if (!silent) {
          showToast('Website customizations published live to all devices!');
        }
      });
  };

  const categories = useMemo(
    () => (Array.isArray(siteConfig.categories) ? siteConfig.categories : DEFAULT_SITE_CONFIG.categories),
    [siteConfig.categories]
  );

  const addCategory = (category: CategoryInfo): CategoryInfo => {
    const base = toCategorySlug(category.slug || category.name);
    let candidate = base;
    let counter = 2;
    while (categories.some((c) => c.slug === candidate)) {
      candidate = `${base}-${counter++}`;
    }
    const normalized: CategoryInfo = { ...category, slug: candidate };
    updateSiteConfig({ ...siteConfig, categories: [...categories, normalized] }, true);
    showToast(`Category "${normalized.name}" added live`);
    return normalized;
  };

  const updateCategory = (prevSlug: string, updated: CategoryInfo) => {
    const base = toCategorySlug(updated.slug || updated.name);
    let candidate = base;
    let counter = 2;
    while (candidate !== prevSlug && categories.some((c) => c.slug === candidate)) {
      candidate = `${base}-${counter++}`;
    }
    const nextCat: CategoryInfo = { ...updated, slug: candidate };
    const nextCategories = categories.map((c) => (c.slug === prevSlug ? nextCat : c));
    updateSiteConfig({ ...siteConfig, categories: nextCategories }, true);

    const affected = products.filter((p) => p.category === prevSlug);
    if (affected.length > 0) {
      const updatedAffected = affected.map((p) => ({
        ...p,
        category: nextCat.slug,
        categoryLabel: nextCat.name,
      }));
      setProducts((prev) =>
        prev.map((p) =>
          p.category === prevSlug
            ? { ...p, category: nextCat.slug, categoryLabel: nextCat.name }
            : p
        )
      );
      void supabase.from('products').upsert(
        updatedAffected.map((p) => ({
          id: p.id,
          slug: p.slug,
          category: p.category,
          collection: p.collection,
          data: p,
          updated_at: new Date().toISOString(),
        })),
        { onConflict: 'id' }
      );
    }
    showToast(`Category "${nextCat.name}" updated live`);
  };

  const deleteCategory = (slug: string) => {
    const target = categories.find((c) => c.slug === slug);
    const nextCategories = categories.filter((c) => c.slug !== slug);
    updateSiteConfig({ ...siteConfig, categories: nextCategories }, true);
    showToast(target ? `Category "${target.name}" deleted live` : 'Category deleted live');
  };

  const syncAllToCloud = async () => {
    setCloudStatus('syncing');
    const ops = [
      supabase
        .from('site_settings')
        .upsert(
          { id: 'default', config: siteConfig, updated_at: new Date().toISOString() },
          { onConflict: 'id' }
        ),
    ];

    if (products.length > 0) {
      ops.push(
        supabase.from('products').upsert(
          products.map((p, idx) => ({
            id: p.id,
            slug: p.slug,
            category: p.category,
            collection: p.collection,
            sort_order: idx,
            data: p,
            updated_at: new Date().toISOString(),
          })),
          { onConflict: 'id' }
        )
      );
    }

    if (coupons.length > 0) {
      ops.push(
        supabase.from('coupons').upsert(
          coupons.map((c) => ({
            code: c.code,
            type: c.type,
            value: c.value,
            min_order: c.minOrder,
            label: c.label,
            active: c.active,
          })),
          { onConflict: 'code' }
        )
      );
    }

    const results = await Promise.all(ops);
    const err = results.find((r) => r.error)?.error || null;
    markCloudResult(err);
    if (err) {
      showToast(`Cloud sync failed: ${err.message}`);
    } else {
      showToast(`Synced ${products.length} products & site settings to cloud!`);
    }
  };

  const seedMissingDemoProducts = async (): Promise<number> => {
    const existingIds = new Set(products.map((p) => p.id));
    const added: Product[] = [];

    for (const demo of PRODUCTS) {
      if (!existingIds.has(demo.id)) {
        added.push(demo);
        existingIds.add(demo.id);
      }
    }

    const combinedSoFar = [...products, ...added];

    for (const cat of categories) {
      const countInCat = combinedSoFar.filter((p) => p.category === cat.slug).length;
      if (countInCat >= 2) continue;
      for (let slot = countInCat + 1; slot <= 2; slot++) {
        const genId = `hc-demo-${cat.slug}-${slot}`;
        if (existingIds.has(genId)) continue;
        const sampleProd: Product = {
          id: genId,
          slug: `${cat.slug}-triply-edition-${slot}`,
          name: `${cat.name} — Triply HoneyComb Edition ${slot}`,
          shortName: `${cat.name} Edition ${slot}`,
          subtitle: cat.tagline || `3-Layer Triply ${cat.name} · Gas & Induction Ready`,
          category: cat.slug,
          categoryLabel: cat.name,
          collection: 'honeycomb',
          material: 'Honeycomb Triply',
          badge: 'Save 40%',
          isNew: true,
          rating: 4.9,
          reviewCount: 0,
          warrantyYears: 5,
          cooktops: ['Gas', 'Induction', 'Ceramic'],
          images: [cat.image || '/images/prod-honeycomb-kadai.webp', '/images/hero-cookware.webp'],
          description: `Crafted with Homicores 3-layer bonded construction for everyday ${cat.name.toLowerCase()} cooking on gas and induction.`,
          highlights: [
            'Food-grade 18/8 SS 304 interior',
            'Even heat distribution with encapsulated aluminum core',
            '5-Year Homicores Warranty',
          ],
          variants: [
            {
              id: `${genId}-std`,
              label: 'Standard',
              capacityOrSize: 'Standard',
              price: 1899 + slot * 300,
              mrp: 3299 + slot * 500,
              sku: `HC-${cat.slug.slice(0, 3).toUpperCase()}-0${slot}`,
              weight: '1.45 kg',
            },
          ],
          specs: [
            { label: 'Construction', value: '3-Layer Triply Clad' },
            { label: 'Warranty', value: '5 Years' },
          ],
          careTips: ['Hand wash or dishwasher safe on gentle cycle.'],
          reviews: [],
        };
        added.push(sampleProd);
        combinedSoFar.push(sampleProd);
        existingIds.add(genId);
      }
    }

    const nextProducts = [...products, ...added];
    if (added.length > 0) {
      setProducts(nextProducts);
    }

    if (isAdmin) {
      setCloudStatus('syncing');
      const { error } = await supabase.from('products').upsert(
        nextProducts.map((p, idx) => ({
          id: p.id,
          slug: p.slug,
          category: p.category,
          collection: p.collection,
          sort_order: idx,
          data: p,
          updated_at: new Date().toISOString(),
        })),
        { onConflict: 'id' }
      );
      markCloudResult(error);
      if (error) {
        showToast(`Cloud sync error: ${error.message}`);
        return added.length;
      }
    }

    if (added.length === 0) {
      showToast(`All ${nextProducts.length} products across every category are synced!`);
      return 0;
    }

    showToast(`Added ${added.length} demo product(s) across all categories!`);
    return added.length;
  };

  const resetSiteConfig = () => {
    updateSiteConfig(DEFAULT_SITE_CONFIG, true);
    showToast('Website theme & layout reset to defaults');
  };

  const resetStoreData = () => {
    setProducts(PRODUCTS);
    setCoupons(DEFAULT_COUPONS);
    setOrders([]);
    setInquiries([]);
    setSiteConfig(DEFAULT_SITE_CONFIG);
    setCart([]);
    setAppliedCoupon(null);

    void supabase
      .from('site_settings')
      .upsert({ id: 'default', config: DEFAULT_SITE_CONFIG }, { onConflict: 'id' });
    void supabase.from('products').upsert(
      PRODUCTS.map((p, idx) => ({
        id: p.id,
        slug: p.slug,
        category: p.category,
        collection: p.collection,
        sort_order: idx,
        data: p,
      })),
      { onConflict: 'id' }
    );
    showToast('Store data & customizer reset to defaults');
  };

  return (
    <StoreContext.Provider
      value={{
        siteConfig,
        categories,
        addCategory,
        updateCategory,
        deleteCategory,
        updateSiteConfig,
        resetSiteConfig,
        products,
        coupons,
        inquiries,
        cart,
        wishlist,
        orders,
        customerOrders,
        customerOrdersError,
        customReviews,
        appliedCoupon,
        cartOpen,
        searchOpen,
        quickViewProduct,
        toast,
        user,
        customerProfile,
        isAdmin,
        authReady,
        passwordRecovery,
        cloudStatus,
        cloudError,
        cloudLastSyncAt,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        updateCustomerPassword,
        dismissPasswordRecovery,
        signOutCustomer,
        saveCustomerProfile,
        signInAdmin,
        signOutAdmin,
        refreshPublicData,
        refreshCustomerOrders,
        syncAllToCloud,
        setCartOpen,
        setSearchOpen,
        setQuickViewProduct,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        applyCoupon,
        removeCoupon,
        placeOrder,
        recordVerifiedOrder,
        addReview,
        showToast,
        addProduct,
        updateProduct,
        deleteProduct,
        seedMissingDemoProducts,
        updateOrderStatus,
        updateOrderTracking,
        scheduleShiprocketPickup,
        addCoupon,
        toggleCouponActive,
        deleteCoupon,
        addInquiry,
        toggleInquiryStatus,
        resetStoreData,
        cartCount,
        subtotal,
        discount,
        shippingFee,
        total,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  const previewConfig = useContext(SiteConfigPreviewContext);
  const merged = useMemo(() => {
    if (!ctx) return null;
    if (!previewConfig) return ctx;
    return {
      ...ctx,
      siteConfig: previewConfig,
      categories: Array.isArray(previewConfig.categories) ? previewConfig.categories : ctx.categories,
    };
  }, [ctx, previewConfig]);
  if (!merged) throw new Error('useStore must be used inside StoreProvider');
  return merged;
}
