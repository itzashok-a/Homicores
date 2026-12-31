import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Cloud,
  ExternalLink,
  Home,
  Layers,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Paintbrush,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
  Unlock,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import { formatINR, getDiscountPercent } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { SiteCustomizerTab } from '../components/admin/SiteCustomizerTab';
import { RazorpaySettingsCard } from '../components/admin/RazorpaySettingsCard';
import { EmailSettingsCard } from '../components/admin/EmailSettingsCard';
import { ShiprocketSettingsCard } from '../components/admin/ShiprocketSettingsCard';
import { SettingsVaultSection, type VaultStatus } from '../components/admin/SettingsVaultSection';
import { AdminHomeTab, type OrdersFilterPreset } from '../components/admin/AdminHomeTab';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab';
import { AdminInventoryTab } from '../components/admin/AdminInventoryTab';
import { AdminCatalogUploadTab } from '../components/admin/AdminCatalogUploadTab';
import { supabase } from '../lib/supabase';
import { uploadStoreImage } from '../lib/storageUpload';
import type {
  CategoryInfo,
  CategorySlug,
  CouponRule,
  MaterialType,
  Product,
} from '../types/store';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'catalog-upload'
  | 'categories'
  | 'customizer'
  | 'coupons'
  | 'inquiries'
  | 'settings';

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

export const AdminPage: React.FC = () => {
  const {
    siteConfig,
    categories,
    addCategory,
    updateCategory,
    deleteCategory,
    products,
    orders,
    coupons,
    inquiries,
    isAdmin,
    authReady,
    cloudStatus,
    cloudError,
    cloudLastSyncAt,
    signInAdmin,
    signOutAdmin,
    syncAllToCloud,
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
    toggleInquiryStatus,
    resetStoreData,
    showToast,
  } = useStore();

  const [emailInput, setEmailInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [ordersStatusTab, setOrdersStatusTab] = useState<OrdersFilterPreset>('Pending');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [vaultStatus, setVaultStatus] = useState<VaultStatus>('loading');
  const [vaultInitError, setVaultInitError] = useState<string | null>(null);
  const [settingsVaultToken, setSettingsVaultToken] = useState<string | null>(null);

  const fetchVaultStatus = useCallback(async () => {
    const { data, error } = await supabase.rpc('get_settings_lock_status');
    if (error) {
      const msg = error.message || '';
      if (
        msg.includes('does not exist') ||
        msg.includes('Could not find') ||
        error.code === 'PGRST202'
      ) {
        setVaultStatus('sql_needed');
        setVaultInitError(null);
      } else {
        setVaultStatus('locked');
        setVaultInitError(msg);
      }
      return;
    }
    setVaultInitError(null);
    const hasPin = Boolean((data as { hasPin?: boolean } | null)?.hasPin);
    setVaultStatus(hasPin ? 'locked' : 'no_pin');
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    void supabase.rpc('get_settings_lock_status').then(({ data, error }) => {
      if (cancelled) return;
      if (error) {
        const msg = error.message || '';
        if (
          msg.includes('does not exist') ||
          msg.includes('Could not find') ||
          error.code === 'PGRST202'
        ) {
          setVaultStatus('sql_needed');
          setVaultInitError(null);
        } else {
          setVaultStatus('locked');
          setVaultInitError(msg);
        }
        return;
      }
      setVaultInitError(null);
      const hasPin = Boolean((data as { hasPin?: boolean } | null)?.hasPin);
      setVaultStatus(hasPin ? 'locked' : 'no_pin');
    });
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  useEffect(() => {
    if (!settingsVaultToken) return;
    const t = window.setTimeout(() => {
      void supabase.rpc('lock_settings_vault');
      setSettingsVaultToken(null);
      setVaultStatus('locked');
      showToast('Payments & Settings auto-locked after 15 minutes');
    }, 15 * 60 * 1000);
    return () => window.clearTimeout(t);
  }, [settingsVaultToken, showToast]);

  // Product Modal State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [pName, setPName] = useState('');
  const [pShortName, setPShortName] = useState('');
  const [pSubtitle, setPSubtitle] = useState('');
  const [pBadge, setPBadge] = useState('');
  const [pCategory, setPCategory] = useState<CategorySlug>(() => categories[0]?.slug || 'kadai');
  const [pCollection, setPCollection] = useState<Product['collection']>('honeycomb');
  const [pMaterial, setPMaterial] = useState<MaterialType>('Honeycomb Triply');
  const [pCooktops, setPCooktops] = useState('Gas, Induction, Ceramic');
  const [pVariants, setPVariants] = useState<
    Array<{ id: string; label: string; price: string; mrp: string; weight: string; sku: string }>
  >([
    {
      id: 'v1',
      label: '24 cm (3.0 L)',
      price: '2499',
      mrp: '4299',
      weight: '1.60 kg',
      sku: 'HC-PROD-01',
    },
  ]);
  const [pWarranty, setPWarranty] = useState('5');
  const [pImages, setPImages] = useState<string[]>(['/images/prod-honeycomb-kadai.webp']);
  const [pDescription, setPDescription] = useState('');
  const [pHighlights, setPHighlights] = useState('');
  const [pSpecs, setPSpecs] = useState('');
  const [pCareTips, setPCareTips] = useState('');
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);

  const handleUploadProductFiles = async (files: FileList | null, targetIdx?: number) => {
    if (!files || files.length === 0) return;
    setUploadingSlot(targetIdx ?? -1);
    const uploadedUrls: string[] = [];
    for (const file of Array.from(files)) {
      const res = await uploadStoreImage(file, 'products');
      if (res.ok) {
        uploadedUrls.push(res.url);
      } else {
        showToast(`Upload failed: ${res.error}`);
      }
    }
    setUploadingSlot(null);
    if (uploadedUrls.length === 0) return;

    if (typeof targetIdx === 'number') {
      setPImages((prev) => prev.map((val, i) => (i === targetIdx ? uploadedUrls[0] : val)));
    } else {
      setPImages((prev) => {
        const isOnlyDefault =
          prev.length === 1 && prev[0] === '/images/prod-honeycomb-kadai.webp' && !editingProduct;
        return isOnlyDefault ? uploadedUrls : [...prev, ...uploadedUrls];
      });
    }
    showToast(`Uploaded ${uploadedUrls.length} photo(s) to cloud!`);
  };

  // Coupon Form State
  const [cCode, setCCode] = useState('');
  const [cType, setCType] = useState<'percent' | 'flat'>('percent');
  const [cValue, setCValue] = useState('15');
  const [cMin, setCMin] = useState('1999');
  const [cLabel, setCLabel] = useState('');

  // Category Form State
  const [editingCatSlug, setEditingCatSlug] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catTagline, setCatTagline] = useState('');
  const [catCountLabel, setCatCountLabel] = useState('');
  const [catImage, setCatImage] = useState('/images/prod-honeycomb-kadai.webp');
  const [catUploading, setCatUploading] = useState(false);

  const resetCategoryForm = () => {
    setEditingCatSlug(null);
    setCatName('');
    setCatSlug('');
    setCatTagline('');
    setCatCountLabel('');
    setCatImage('/images/prod-honeycomb-kadai.webp');
  };

  const handleEditCategory = (cat: CategoryInfo) => {
    setEditingCatSlug(cat.slug);
    setCatName(cat.name);
    setCatSlug(cat.slug);
    setCatTagline(cat.tagline);
    setCatCountLabel(cat.itemCountLabel);
    setCatImage(cat.image || '/images/prod-honeycomb-kadai.webp');
  };

  const handleUploadCategoryImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCatUploading(true);
    const res = await uploadStoreImage(file, 'banners');
    setCatUploading(false);
    if (res.ok) {
      setCatImage(res.url);
      showToast('Category photo uploaded to cloud!');
    } else {
      showToast(`Upload failed: ${res.error}`);
    }
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = catName.trim();
    if (!cleanName) return;
    const payload: CategoryInfo = {
      name: cleanName,
      slug: catSlug.trim() || cleanName,
      tagline: catTagline.trim() || 'Premium Triply Cookware Collection',
      itemCountLabel: catCountLabel.trim() || 'New Collection',
      image: catImage.trim() || '/images/prod-honeycomb-kadai.webp',
    };
    if (editingCatSlug) {
      updateCategory(editingCatSlug, payload);
    } else {
      addCategory(payload);
    }
    resetCategoryForm();
  };

  const openInquiries = inquiries.filter((i) => i.status === 'Open').length;
  const pendingOrdersCount = orders.filter((o) => o.status === 'Confirmed').length;

  const customers = useMemo(() => {
    const map = new Map<
      string,
      { name: string; email: string; phone: string; city: string; ordersCount: number; spent: number }
    >();
    for (const o of orders) {
      const key = o.customer.email.toLowerCase();
      const prev = map.get(key);
      if (prev) {
        prev.ordersCount += 1;
        prev.spent += o.total;
      } else {
        map.set(key, {
          name: o.customer.fullName,
          email: o.customer.email,
          phone: o.customer.phone,
          city: `${o.customer.city}, ${o.customer.state}`,
          ordersCount: 1,
          spent: o.total,
        });
      }
    }
    return Array.from(map.values());
  }, [orders]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockedUntil && Date.now() < lockedUntil) {
      const secs = Math.ceil((lockedUntil - Date.now()) / 1000);
      setPinError(`Too many failed attempts. Try again in ${secs}s.`);
      return;
    }
    setSigningIn(true);
    const res = await signInAdmin(emailInput, pinInput);
    setSigningIn(false);
    if (res.ok) {
      setPinError('');
      setFailedAttempts(0);
      setPinInput('');
    } else {
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      if (nextFails >= 5) {
        setLockedUntil(Date.now() + 30000);
        setFailedAttempts(0);
        setPinError('Too many failed attempts. Portal locked for 30 seconds.');
      } else {
        setPinError(res.message || 'Invalid administrator credentials.');
      }
    }
  };

  const handleLogout = async () => {
    if (settingsVaultToken) {
      await supabase.rpc('lock_settings_vault');
    }
    setSettingsVaultToken(null);
    await signOutAdmin();
    setEmailInput('');
    setPinInput('');
  };

  const openNewProductModal = () => {
    setEditingProduct(null);
    setPName('');
    setPShortName('');
    setPSubtitle('Honeycomb Triply · Gas & Induction Compatible · 5-Year Warranty');
    setPBadge('');
    setPCategory(categories[0]?.slug || 'cookware');
    setPCollection('honeycomb');
    setPMaterial('Honeycomb Triply');
    setPCooktops('Gas, Induction, Ceramic');
    setPVariants([
      {
        id: `v-${Date.now()}`,
        label: '24 cm (3.0 L)',
        price: '2499',
        mrp: '4299',
        weight: '1.60 kg',
        sku: `HC-${Date.now().toString().slice(-4)}`,
      },
    ]);
    setPWarranty('5');
    setPImages(['/images/prod-honeycomb-kadai.webp']);
    setPDescription('3-layer Triply Stainless Steel cookware engineered for zero-oil cooking.');
    setPHighlights(
      [
        'Food-grade 18/8 SS 304 interior',
        'Encapsulated aluminum heat core',
        '5-Year Manufacturer Warranty',
      ].join('\n')
    );
    setPSpecs(
      ['Construction: 2.8 mm Triply Clad', 'Cooktops: Gas & Induction', 'Warranty: 5 Years'].join(
        '\n'
      )
    );
    setPCareTips('Cook on medium-low heat and wash with mild dish soap.');
    setProductModalOpen(true);
  };

  const openEditProductModal = (p: Product) => {
    setEditingProduct(p);
    setPName(p.name);
    setPShortName(p.shortName);
    setPSubtitle(p.subtitle);
    setPBadge(p.badge || '');
    setPCategory(p.category);
    setPCollection(p.collection);
    setPMaterial(p.material);
    setPCooktops(p.cooktops.join(', '));
    setPVariants(
      p.variants.map((v) => ({
        id: v.id,
        label: v.label,
        price: String(v.price),
        mrp: String(v.mrp),
        weight: v.weight,
        sku: v.sku,
      }))
    );
    setPWarranty(String(p.warrantyYears));
    setPImages(p.images.length > 0 ? p.images : ['/images/prod-honeycomb-kadai.webp']);
    setPDescription(p.description);
    setPHighlights(p.highlights.join('\n'));
    setPSpecs(p.specs.map((s) => `${s.label}: ${s.value}`).join('\n'));
    setPCareTips(p.careTips.join('\n'));
    setProductModalOpen(true);
  };

  const matchingExistingProduct = useMemo(() => {
    if (editingProduct) return null;
    const normName = pName.trim().toLowerCase();
    const normShort = (pShortName.trim() || pName.trim()).toLowerCase();
    if (!normName) return null;
    return (
      products.find(
        (p) =>
          p.name.trim().toLowerCase() === normName ||
          p.shortName.trim().toLowerCase() === normShort
      ) || null
    );
  }, [editingProduct, pName, pShortName, products]);

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const catInfo = categories.find((c) => c.slug === pCategory);
    const builtVariants = pVariants
      .filter((v) => v.label.trim().length > 0)
      .map((v, idx) => {
        const priceNum = Math.max(100, Number(v.price) || 1999);
        const mrpNum = Math.max(priceNum, Number(v.mrp) || priceNum);
        const lbl = v.label.trim();
        return {
          id: v.id || `var-${Date.now()}-${idx}`,
          label: lbl,
          capacityOrSize: lbl.split('(')[0].trim() || lbl,
          price: priceNum,
          mrp: mrpNum,
          sku: v.sku.trim() || `HC-${Date.now().toString().slice(-5)}-${idx + 1}`,
          weight: v.weight.trim() || '1.50 kg',
        };
      });

    if (builtVariants.length === 0) return;

    const firstV = builtVariants[0];
    const pct = getDiscountPercent(firstV.price, firstV.mrp);
    const resolvedBadge = pBadge.trim() || (pct > 0 ? `Save ${pct}%` : undefined);
    const resolvedImages = pImages.map((u) => u.trim()).filter(Boolean);
    const resolvedCooktops = pCooktops
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const resolvedHighlights = pHighlights
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const resolvedSpecs = pSpecs
      .split('\n')
      .map((line) => {
        const sep = line.indexOf(':');
        if (sep === -1) return null;
        return { label: line.slice(0, sep).trim(), value: line.slice(sep + 1).trim() };
      })
      .filter((x): x is { label: string; value: string } => Boolean(x && x.label && x.value));
    const resolvedCareTips = pCareTips
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const slug = (pShortName || pName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    if (editingProduct) {
      updateProduct({
        ...editingProduct,
        name: pName.trim(),
        shortName: pShortName.trim() || pName.trim(),
        subtitle: pSubtitle.trim(),
        category: pCategory,
        categoryLabel: catInfo?.name || editingProduct.categoryLabel,
        collection: pCollection,
        material: pMaterial,
        badge: resolvedBadge,
        warrantyYears: Number(pWarranty) || 5,
        cooktops: resolvedCooktops.length > 0 ? resolvedCooktops : ['Gas', 'Induction'],
        images: resolvedImages.length > 0 ? resolvedImages : ['/images/prod-honeycomb-kadai.webp'],
        description: pDescription.trim(),
        highlights: resolvedHighlights,
        specs: resolvedSpecs,
        careTips: resolvedCareTips,
        variants: builtVariants,
      });
    } else if (matchingExistingProduct) {
      const merged = [...matchingExistingProduct.variants];
      for (const nv of builtVariants) {
        const dupIdx = merged.findIndex(
          (ev) => ev.label.trim().toLowerCase() === nv.label.trim().toLowerCase()
        );
        if (dupIdx > -1) {
          merged[dupIdx] = { ...merged[dupIdx], ...nv, id: merged[dupIdx].id };
        } else {
          merged.push(nv);
        }
      }
      const mPct = getDiscountPercent(merged[0].price, merged[0].mrp);
      updateProduct({
        ...matchingExistingProduct,
        subtitle: pSubtitle.trim() || matchingExistingProduct.subtitle,
        badge: pBadge.trim() || (mPct > 0 ? `Save ${mPct}%` : matchingExistingProduct.badge),
        description: pDescription.trim() || matchingExistingProduct.description,
        highlights:
          resolvedHighlights.length > 0 ? resolvedHighlights : matchingExistingProduct.highlights,
        specs: resolvedSpecs.length > 0 ? resolvedSpecs : matchingExistingProduct.specs,
        careTips: resolvedCareTips.length > 0 ? resolvedCareTips : matchingExistingProduct.careTips,
        variants: merged,
      });
    } else {
      const newId = `hc-custom-${Date.now()}`;
      const newProd: Product = {
        id: newId,
        slug: `${slug}-${Date.now().toString().slice(-4)}`,
        name: pName.trim(),
        shortName: pShortName.trim() || pName.trim(),
        subtitle:
          pSubtitle.trim() ||
          `${pMaterial} · Gas & Induction Compatible · ${pWarranty}-Year Warranty`,
        category: pCategory,
        categoryLabel: catInfo?.name || pCategory || 'Cookware',
        collection: pCollection,
        material: pMaterial,
        badge: resolvedBadge || 'New Arrival',
        isNew: true,
        rating: 5,
        reviewCount: 0,
        warrantyYears: Number(pWarranty) || 5,
        cooktops: resolvedCooktops.length > 0 ? resolvedCooktops : ['Gas', 'Induction', 'Ceramic'],
        images: resolvedImages.length > 0 ? resolvedImages : ['/images/prod-honeycomb-kadai.webp'],
        description: pDescription.trim(),
        highlights: resolvedHighlights,
        variants: builtVariants,
        specs: resolvedSpecs,
        careTips: resolvedCareTips,
        reviews: [],
      };
      addProduct(newProd);
    }
    setProductModalOpen(false);
  };

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = cCode.trim().toUpperCase().replace(/\s+/g, '');
    if (!cleanCode) return;
    const valNum = Math.max(1, Number(cValue) || 10);
    const minNum = Math.max(0, Number(cMin) || 0);
    const rule: CouponRule = {
      code: cleanCode,
      type: cType,
      value: valNum,
      minOrder: minNum,
      label:
        cLabel.trim() ||
        `${cType === 'percent' ? `${valNum}% OFF` : `Flat ₹${valNum} OFF`} on ₹${minNum}+`,
      active: true,
    };
    addCoupon(rule);
    setCCode('');
    setCLabel('');
  };

  if (!authReady) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center bg-[#FAFAFA]">
        <div className="w-8 h-8 rounded-full border-2 border-neutral-300 border-t-[#171717] animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 bg-[#FAFAFA]">
        <form
          onSubmit={handleLogin}
          autoComplete="off"
          className="w-full max-w-md bg-white rounded-3xl border border-neutral-200 p-8 shadow-xl space-y-5"
        >
          <div className="flex items-center justify-between gap-3">
            <img
              src="/images/homicores-logo.webp"
              alt={`${siteConfig.brand.name} logo`}
              className="w-12 h-12 rounded-2xl object-cover shadow-md"
            />
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-neutral-600 bg-neutral-100 px-3 py-1 rounded-full">
              <Lock className="w-3.5 h-3.5" />
              Restricted Access
            </span>
          </div>
          <div>
            <h1 className="text-2xl font-bold mt-1">HOMICORES Portal Sign-In</h1>
            <p className="text-xs text-neutral-500 mt-1">
              Authorized administrators only. Unauthorized access attempts are rate-limited.
            </p>
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="Enter administrator email"
                className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
              />
            </div>
            {pinError && <p className="text-xs text-[#E11D48] font-medium">{pinError}</p>}
          </div>
          <button
            type="submit"
            disabled={signingIn}
            className="w-full py-3.5 rounded-full bg-[#171717] hover:bg-neutral-800 disabled:opacity-60 text-white text-sm font-semibold transition"
          >
            {signingIn ? 'Signing in...' : 'Sign In'}
          </button>
          <div className="text-center pt-1">
            <Link to="/" className="text-xs font-semibold text-neutral-500 hover:text-[#171717] underline">
              ← Back to {siteConfig.brand.name} Storefront
            </Link>
          </div>
        </form>
      </div>
    );
  }

  const sidebarItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    badgeTone?: 'pink' | 'neutral';
  }> = [
    { id: 'overview', label: 'Home', icon: Home },
    {
      id: 'orders',
      label: 'Orders',
      icon: Package,
      badge: pendingOrdersCount > 0 ? String(pendingOrdersCount) : undefined,
      badgeTone: 'pink',
    },
    {
      id: 'products',
      label: 'Inventory',
      icon: ShoppingBag,
      badge: String(products.length),
      badgeTone: 'neutral',
    },
    { id: 'catalog-upload', label: 'Catalog Uploads', icon: UploadCloud },
    {
      id: 'categories',
      label: 'Categories',
      icon: Layers,
      badge: String(categories.length),
      badgeTone: 'neutral',
    },
    { id: 'customizer', label: 'Visual Customizer', icon: Paintbrush },
    { id: 'coupons', label: 'Coupons & Pricing', icon: Tag },
    {
      id: 'inquiries',
      label: 'Tickets & Claims',
      icon: MessageSquare,
      badge: openInquiries > 0 ? String(openInquiries) : undefined,
      badgeTone: 'pink',
    },
    { id: 'settings', label: 'Payments & Settings', icon: Settings },
  ];

  const tabHeadingMap: Record<AdminTab, string> = {
    overview: 'Home',
    orders: 'Manage Orders',
    products: 'Inventory',
    'catalog-upload': 'Catalog Uploads',
    categories: 'Categories',
    customizer: 'Visual Website Customizer',
    coupons: 'Coupons & Pricing',
    inquiries: 'Tickets & Customer Directory',
    settings: 'Payments & Settings',
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#1C1B22] text-white select-none">
      {/* Top Store Identity Header */}
      <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/images/homicores-logo.webp"
            alt={`${siteConfig.brand.name} logo`}
            className="w-8 h-8 rounded-lg object-cover shrink-0 ring-1 ring-white/20"
          />
          <div className="min-w-0">
            <p className="text-xs font-extrabold tracking-wide uppercase truncate">
              {siteConfig.brand.name}
            </p>
            <p className="text-[10px] text-white/60 truncate">Supplier Hub</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 text-white/75"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Notices | Storefront Top Dual Bar (Meesho Style) */}
      <div className="grid grid-cols-2 border-b border-white/10 text-[11px] font-semibold">
        <button
          type="button"
          onClick={() => {
            setActiveTab('inquiries');
            setSidebarOpen(false);
          }}
          className="py-2.5 px-3 flex items-center justify-center gap-1.5 text-white/80 hover:bg-white/5 border-r border-white/10 transition"
        >
          <Bell className="w-3.5 h-3.5" />
          <span>Notices{openInquiries > 0 ? ` (${openInquiries})` : ''}</span>
        </button>
        <Link
          to="/"
          target="_blank"
          rel="noopener noreferrer"
          className="py-2.5 px-3 flex items-center justify-center gap-1.5 text-white/80 hover:bg-white/5 transition"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Storefront</span>
        </Link>
      </div>

      {/* Main Nav Links */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-white/40">
          Manage Business
        </p>

        {sidebarItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition text-left ${
                active
                  ? 'bg-white/15 text-white'
                  : 'text-white/75 hover:bg-white/8 hover:text-white'
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    item.badgeTone === 'pink'
                      ? 'bg-[#E11D48] text-white'
                      : 'bg-white/15 text-white/90'
                  }`}
                >
                  {item.badge}
                </span>
              )}
              {item.id === 'settings' && vaultStatus === 'locked' && (
                <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              )}
              {item.id === 'settings' && vaultStatus === 'unlocked' && (
                <Unlock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom Hub Footer */}
      <div className="p-3 border-t border-white/10 space-y-2.5 bg-[#15141A]">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Lock &amp; Sign Out</span>
        </button>
        <p className="text-[11px] font-bold tracking-tight text-center text-white/60">
          {siteConfig.brand.name} <span className="font-normal">Supplier Hub</span>
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F5F8] text-[#171717]">
      {/* Desktop Sticky Dark Sidebar */}
      <aside className="hidden lg:block w-60 xl:w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Slide-Over Dark Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 max-w-[85vw] h-full shadow-2xl">
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Right Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top White Control Strip */}
        <header className="bg-white border-b border-neutral-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-neutral-200 hover:bg-neutral-100"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-[#171717]">
                {tabHeadingMap[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              title={cloudError || 'Connected to Supabase Cloud'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border ${
                cloudStatus === 'error'
                  ? 'bg-rose-50 text-[#E11D48] border-rose-200'
                  : cloudStatus === 'syncing'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {cloudStatus === 'error'
                  ? `Cloud Error: ${cloudError}`
                  : cloudStatus === 'syncing'
                  ? 'Syncing...'
                  : cloudLastSyncAt
                  ? `Synced · ${cloudLastSyncAt}`
                  : 'Cloud Connected'}
              </span>
            </span>

            <button
              type="button"
              onClick={() => void syncAllToCloud()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] text-white text-xs font-semibold transition"
              title="Sync current products, coupons & website config to Supabase"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${cloudStatus === 'syncing' ? 'animate-spin' : ''}`}
              />
              <span>Sync to Cloud</span>
            </button>

            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold transition"
            >
              <span>View Store</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        {/* Main Hub Content Body */}
        <div className="p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {/* 1. HOME (MEESHO DASHBOARD) */}
          {activeTab === 'overview' && (
            <AdminHomeTab
              brandName={siteConfig.brand.name}
              orders={orders}
              products={products}
              categories={categories}
              inquiries={inquiries}
              coupons={coupons}
              vaultStatus={vaultStatus}
              cloudStatus={cloudStatus}
              onGoToOrders={(preset) => {
                setOrdersStatusTab(preset);
                setActiveTab('orders');
              }}
              onGoToTab={setActiveTab}
              onSyncAll={() => void syncAllToCloud()}
            />
          )}

          {/* 1b. VISUAL WEBSITE CUSTOMIZER */}
          {activeTab === 'customizer' && <SiteCustomizerTab />}

          {/* 2. INVENTORY / PRODUCTS */}
          {activeTab === 'products' && (
            <AdminInventoryTab
              products={products}
              categories={categories}
              onOpenNewProduct={openNewProductModal}
              onEditProduct={openEditProductModal}
              onUpdateProduct={updateProduct}
              onDeleteProduct={deleteProduct}
              onSeedDemoProducts={seedMissingDemoProducts}
            />
          )}

          {/* 2b. CATALOG UPLOADS */}
          {activeTab === 'catalog-upload' && (
            <AdminCatalogUploadTab
              products={products}
              categories={categories}
              onOpenNewProduct={openNewProductModal}
              onSeedDemoProducts={seedMissingDemoProducts}
              onSyncAll={() => void syncAllToCloud()}
              onOpenCategories={() => setActiveTab('categories')}
              onOpenInventory={() => setActiveTab('products')}
            />
          )}

          {/* 3. ORDERS */}
          {activeTab === 'orders' && (
            <AdminOrdersTab
              orders={orders}
              products={products}
              brand={siteConfig.brand}
              statusTab={ordersStatusTab}
              setStatusTab={setOrdersStatusTab}
              updateOrderStatus={updateOrderStatus}
              updateOrderTracking={updateOrderTracking}
              scheduleShiprocketPickup={scheduleShiprocketPickup}
            />
          )}

          {/* 4. COUPONS TAB */}
          {activeTab === 'coupons' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
                <h2 className="font-bold text-base">Active &amp; Paused Promo Codes</h2>
                <div className="space-y-3">
                  {coupons.map((c) => (
                    <div
                      key={c.code}
                      className="p-4 rounded-2xl bg-[#FAFAFA] border border-neutral-200 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm tracking-wide">{c.code}</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              c.active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-neutral-200 text-neutral-600'
                            }`}
                          >
                            {c.active ? 'Active' : 'Paused'}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          {c.label} · Min order {formatINR(c.minOrder)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleCouponActive(c.code)}
                          className="px-3 py-1.5 rounded-full border border-neutral-300 text-xs font-semibold hover:bg-neutral-200"
                        >
                          {c.active ? 'Pause' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCoupon(c.code)}
                          className="p-1.5 rounded-full text-[#E11D48] hover:bg-rose-100"
                          aria-label="Delete coupon"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <form
                onSubmit={handleCreateCoupon}
                className="lg:col-span-5 bg-white rounded-2xl border border-neutral-200 p-6 space-y-4 h-fit"
              >
                <h2 className="font-bold text-base">Create New Coupon</h2>
                <input
                  type="text"
                  required
                  value={cCode}
                  onChange={(e) => setCCode(e.target.value)}
                  placeholder="Code (e.g. FESTIVE20)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs uppercase font-bold"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={cType}
                    onChange={(e) => setCType(e.target.value as 'percent' | 'flat')}
                    className="px-3 py-2.5 rounded-xl border border-neutral-300 text-xs font-semibold"
                  >
                    <option value="percent">Percent (%)</option>
                    <option value="flat">Flat (₹)</option>
                  </select>
                  <input
                    type="number"
                    required
                    min={1}
                    value={cValue}
                    onChange={(e) => setCValue(e.target.value)}
                    placeholder="Value"
                    className="px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                  />
                </div>
                <input
                  type="number"
                  min={0}
                  value={cMin}
                  onChange={(e) => setCMin(e.target.value)}
                  placeholder="Minimum Order (₹)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                />
                <input
                  type="text"
                  value={cLabel}
                  onChange={(e) => setCLabel(e.target.value)}
                  placeholder="Display description (optional)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                />
                <button
                  type="submit"
                  className="w-full py-3 rounded-full bg-[#171717] hover:bg-neutral-800 text-white text-xs font-semibold transition"
                >
                  Save Coupon
                </button>
              </form>
            </div>
          )}

          {/* 3B. CATEGORIES TAB */}
          {activeTab === 'categories' && (
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-bold text-base">
                      Storefront Categories ({categories.length})
                    </h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Add, rename, or delete categories. Synced live across Navbar menus, Shop filters, and all devices.
                    </p>
                  </div>
                </div>

                {categories.length === 0 ? (
                  <div className="py-10 text-center rounded-xl border border-dashed border-neutral-300 bg-[#FAFAFA] space-y-2">
                    <p className="text-sm font-semibold text-neutral-700">No categories yet</p>
                    <p className="text-xs text-neutral-500">
                      Create your first category using the form on the right.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {categories.map((cat) => {
                      const prodCount = products.filter((p) => p.category === cat.slug).length;
                      return (
                        <div
                          key={cat.slug}
                          className="p-3.5 rounded-xl bg-[#FAFAFA] border border-neutral-200 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={cat.image || '/images/prod-honeycomb-kadai.webp'}
                              alt={cat.name}
                              className="w-12 h-12 rounded-xl object-cover bg-white border border-neutral-200 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-bold text-[#171717] truncate">
                                  {cat.name}
                                </p>
                                <span className="px-2 py-0.5 rounded-full bg-white border border-neutral-200 text-[10px] font-semibold text-neutral-600">
                                  {prodCount} {prodCount === 1 ? 'product' : 'products'}
                                </span>
                              </div>
                              <p className="text-xs text-neutral-500 truncate mt-0.5">
                                {cat.tagline} · <span className="font-mono">?category={cat.slug}</span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleEditCategory(cat)}
                              className="p-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-100 text-neutral-700 transition"
                              aria-label={`Edit ${cat.name}`}
                              title="Edit Category"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingCatSlug === cat.slug) resetCategoryForm();
                                deleteCategory(cat.slug);
                              }}
                              className="p-2 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 transition"
                              aria-label={`Delete ${cat.name}`}
                              title="Delete Category"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSaveCategory}
                className="lg:col-span-5 bg-white rounded-2xl border border-neutral-200 p-6 space-y-4 lg:sticky lg:top-24"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-bold text-base">
                    {editingCatSlug ? 'Edit Category' : 'Add New Category'}
                  </h2>
                  {editingCatSlug && (
                    <button
                      type="button"
                      onClick={resetCategoryForm}
                      className="text-xs font-semibold text-neutral-500 hover:text-[#171717]"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Category Name *</label>
                  <input
                    type="text"
                    required
                    value={catName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCatName(val);
                      if (!editingCatSlug) {
                        setCatSlug(
                          val
                            .toLowerCase()
                            .trim()
                            .replace(/[^a-z0-9]+/g, '-')
                            .replace(/(^-|-$)/g, '')
                        );
                      }
                    }}
                    placeholder="e.g. Cast Iron Kadai or Bakeware"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={catSlug}
                    onChange={(e) => setCatSlug(e.target.value)}
                    placeholder="e.g. cast-iron-kadai (auto-generated)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs font-mono"
                  />
                  <p className="text-[11px] text-neutral-400 mt-1">
                    Used for `/shop?category=...` filter links.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold mb-1">Tagline</label>
                    <input
                      type="text"
                      value={catTagline}
                      onChange={(e) => setCatTagline(e.target.value)}
                      placeholder="e.g. Heavy-base slow cooking"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Count / Subtitle Label</label>
                    <input
                      type="text"
                      value={catCountLabel}
                      onChange={(e) => setCatCountLabel(e.target.value)}
                      placeholder="e.g. 5+ Styles"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold">Category Photo</label>
                  <div className="flex items-center gap-3">
                    <img
                      src={catImage || '/images/prod-honeycomb-kadai.webp'}
                      alt="Preview"
                      className="w-12 h-12 rounded-xl object-cover border border-neutral-200 bg-[#FAFAFA] shrink-0"
                    />
                    <div className="flex-1 flex flex-wrap gap-2">
                      <select
                        value={STUDIO_IMAGES.some((i) => i.url === catImage) ? catImage : '__custom__'}
                        onChange={(e) => {
                          if (e.target.value !== '__custom__') setCatImage(e.target.value);
                        }}
                        className="px-3 py-2 rounded-xl border border-neutral-300 text-xs bg-white"
                      >
                        {STUDIO_IMAGES.map((img) => (
                          <option key={img.url} value={img.url}>
                            {img.label}
                          </option>
                        ))}
                        {!STUDIO_IMAGES.some((i) => i.url === catImage) && (
                          <option value="__custom__">Uploaded / Custom URL</option>
                        )}
                      </select>
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-300 bg-[#FAFAFA] hover:bg-neutral-100 text-xs font-semibold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{catUploading ? 'Uploading...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={catUploading}
                          onChange={(e) => void handleUploadCategoryImage(e)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={catImage}
                    onChange={(e) => setCatImage(e.target.value)}
                    placeholder="Or paste image URL..."
                    className="w-full px-3.5 py-2 rounded-xl border border-neutral-300 text-xs"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-full bg-[#171717] hover:bg-neutral-800 text-white text-xs font-semibold transition inline-flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingCatSlug ? 'Save Category Changes' : 'Add Category Live'}</span>
                </button>
              </form>
            </div>
          )}

          {/* 5. INQUIRIES & CUSTOMERS TAB */}
          {activeTab === 'inquiries' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
                <h2 className="font-bold text-base">
                  Warranty, Contact &amp; Corporate Gifting Tickets ({inquiries.length})
                </h2>
                <div className="space-y-3">
                  {inquiries.length === 0 ? (
                    <p className="text-xs text-neutral-500 py-6 text-center">
                      No tickets or corporate gifting inquiries yet.
                    </p>
                  ) : (
                    inquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="p-4 rounded-2xl bg-[#FAFAFA] border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold">{inq.id}</span>
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-neutral-200">
                            {inq.type}
                          </span>
                          <span className="text-xs text-neutral-500">{inq.createdAt}</span>
                        </div>
                        <p className="text-sm font-bold">
                          {inq.name} · {inq.phone} · {inq.email}
                        </p>
                        <p className="text-xs text-neutral-600">{inq.message}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleInquiryStatus(inq.id)}
                        className={`px-4 py-2 rounded-full text-xs font-bold shrink-0 inline-flex items-center gap-1.5 transition ${
                          inq.status === 'Open'
                            ? 'bg-[#171717] text-white hover:bg-neutral-800'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{inq.status === 'Open' ? 'Mark Resolved' : 'Resolved'}</span>
                      </button>
                    </div>
                  ))
                  )}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
                <h2 className="font-bold text-base">Customer Directory ({customers.length})</h2>
                {customers.length === 0 ? (
                  <p className="text-xs text-neutral-500 py-4 text-center">
                    Customer details will appear here once orders are placed.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-neutral-200 text-left text-neutral-500">
                        <th className="py-2.5 pr-4">Customer</th>
                        <th className="py-2.5 px-3">Contact</th>
                        <th className="py-2.5 px-3">Location</th>
                        <th className="py-2.5 px-3">Orders</th>
                        <th className="py-2.5 pl-3 text-right">Total Spent</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200/70">
                      {customers.map((c) => (
                        <tr key={c.email}>
                          <td className="py-3 pr-4 font-bold">{c.name}</td>
                          <td className="py-3 px-3 text-neutral-600">
                            {c.email} · {c.phone}
                          </td>
                          <td className="py-3 px-3">{c.city}</td>
                          <td className="py-3 px-3 font-semibold">{c.ordersCount}</td>
                          <td className="py-3 pl-3 text-right font-bold text-[#E11D48]">
                            {formatINR(c.spent)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                )}
              </div>
            </div>
          )}

          {/* 6. SETTINGS TAB */}
          {activeTab === 'settings' && (
            <SettingsVaultSection
              vaultStatus={vaultStatus}
              initError={vaultInitError}
              onRefreshStatus={fetchVaultStatus}
              onUnlocked={(token) => {
                setSettingsVaultToken(token);
                setVaultStatus('unlocked');
              }}
              onLocked={() => {
                setSettingsVaultToken(null);
                setVaultStatus('locked');
              }}
              onPinRemoved={() => {
                setSettingsVaultToken(null);
                setVaultStatus('no_pin');
              }}
            >
              <div className="space-y-6">
                <RazorpaySettingsCard
                  settingsVaultToken={settingsVaultToken}
                  onVaultLocked={() => {
                    setSettingsVaultToken(null);
                    setVaultStatus('locked');
                  }}
                />
                <ShiprocketSettingsCard
                  settingsVaultToken={settingsVaultToken}
                  onVaultLocked={() => {
                    setSettingsVaultToken(null);
                    setVaultStatus('locked');
                  }}
                />
                <EmailSettingsCard
                  settingsVaultToken={settingsVaultToken}
                  onVaultLocked={() => {
                    setSettingsVaultToken(null);
                    setVaultStatus('locked');
                  }}
                />

                <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-6">
                  <div>
                    <h2 className="font-bold text-lg">Store Configuration</h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      All changes made in this admin panel sync live to the Supabase Cloud Database
                      and update across all phones and browsers automatically.
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 text-sm">
                    <div className="p-4 rounded-2xl bg-[#FAFAFA] border border-neutral-200">
                      <p className="text-xs text-neutral-500">Brand Name</p>
                      <p className="font-bold mt-0.5">{siteConfig.brand.name}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#FAFAFA] border border-neutral-200">
                      <p className="text-xs text-neutral-500">Free Shipping Threshold</p>
                      <p className="font-bold mt-0.5">
                        {formatINR(siteConfig.brand.freeShippingThreshold)}
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#FAFAFA] border border-neutral-200">
                      <p className="text-xs text-neutral-500">Support Phone</p>
                      <p className="font-bold mt-0.5">{siteConfig.brand.supportPhone}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#FAFAFA] border border-neutral-200">
                      <p className="text-xs text-neutral-500">Support Email</p>
                      <p className="font-bold mt-0.5">{siteConfig.brand.email}</p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-neutral-200 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-sm">Reset Storefront Data</p>
                      <p className="text-xs text-neutral-500">
                        Restore default product catalog, coupons, and website layout settings.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            'Are you sure you want to reset storefront catalog, coupons and settings to defaults?'
                          )
                        ) {
                          resetStoreData();
                        }
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#E11D48] text-[#E11D48] hover:bg-[#FFF1F2] text-xs font-bold transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Defaults</span>
                    </button>
                  </div>
                </div>
              </div>
            </SettingsVaultSection>
          )}
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setProductModalOpen(false)}
          />
          <form
            onSubmit={handleSaveProduct}
            className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-neutral-200 p-6 sm:p-7 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <h3 className="text-lg font-bold">
                {editingProduct ? `Edit: ${editingProduct.shortName}` : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-2 rounded-full hover:bg-neutral-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Full Product Title *</label>
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Triply Honey Comb Kadai 26 cm"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Short Display Name *</label>
                <input
                  type="text"
                  required
                  value={pShortName}
                  onChange={(e) => setPShortName(e.target.value)}
                  placeholder="Honey Comb Kadai"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Subtitle / Tagline</label>
                <input
                  type="text"
                  value={pSubtitle}
                  onChange={(e) => setPSubtitle(e.target.value)}
                  placeholder="Honeycomb Triply · Gas & Induction · 5-Year Warranty"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Badge Text (leave blank for auto Save %)
                </label>
                <input
                  type="text"
                  value={pBadge}
                  onChange={(e) => setPBadge(e.target.value)}
                  placeholder="Auto (e.g. Save 43%) or Bestseller"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold">Category</label>
                  <button
                    type="button"
                    onClick={() => {
                      setProductModalOpen(false);
                      setActiveTab('categories');
                    }}
                    className="text-[11px] font-semibold text-[#E11D48] hover:underline"
                  >
                    Manage Categories →
                  </button>
                </div>
                <select
                  value={pCategory}
                  onChange={(e) => setPCategory(e.target.value as CategorySlug)}
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-xs"
                >
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                  {pCategory && !categories.some((c) => c.slug === pCategory) && (
                    <option value={pCategory}>
                      {editingProduct?.category === pCategory
                        ? `${editingProduct.categoryLabel} (Archived)`
                        : pCategory}
                    </option>
                  )}
                  {categories.length === 0 && !pCategory && (
                    <option value="cookware">Cookware</option>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Collection</label>
                <select
                  value={pCollection}
                  onChange={(e) => setPCollection(e.target.value as Product['collection'])}
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-xs"
                >
                  <option value="honeycomb">Honey Comb</option>
                  <option value="triply">Triply Steel</option>
                  <option value="super-cuker">Super Cuker™</option>
                  <option value="super-combos">Super Combos</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Material</label>
                <select
                  value={pMaterial}
                  onChange={(e) => setPMaterial(e.target.value as MaterialType)}
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-xs"
                >
                  <option value="Honeycomb Triply">Honeycomb Triply</option>
                  <option value="Triply Stainless Steel">Triply Stainless Steel</option>
                  <option value="Combo Set">Combo Set</option>
                </select>
              </div>
            </div>

            {matchingExistingProduct && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
                Product <strong>&ldquo;{matchingExistingProduct.shortName}&rdquo;</strong> already
                exists — saving will add these size variants into the same product card instead of
                creating a duplicate.
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold">Sizes / Variants &amp; Pricing *</label>
                <button
                  type="button"
                  onClick={() =>
                    setPVariants((prev) => [
                      ...prev,
                      {
                        id: `v-${Date.now()}-${prev.length}`,
                        label: '',
                        price: prev[prev.length - 1]?.price || '2499',
                        mrp: prev[prev.length - 1]?.mrp || '4299',
                        weight: prev[prev.length - 1]?.weight || '1.60 kg',
                        sku: `HC-${Date.now().toString().slice(-4)}-${prev.length + 1}`,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#171717] text-white text-[11px] font-semibold"
                >
                  <Plus className="w-3 h-3" /> Add Size
                </button>
              </div>

              <div className="space-y-2">
                {pVariants.map((v, idx) => (
                  <div
                    key={v.id}
                    className="p-2.5 rounded-xl bg-[#FAFAFA] border border-neutral-200 space-y-2"
                  >
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        required
                        value={v.label}
                        onChange={(e) => {
                          const next = [...pVariants];
                          next[idx] = { ...v, label: e.target.value };
                          setPVariants(next);
                        }}
                        placeholder="Size (e.g. 24 cm)"
                        className="col-span-5 px-2.5 py-2 rounded-lg border border-neutral-300 text-xs bg-white"
                      />
                      <input
                        type="number"
                        required
                        value={v.price}
                        onChange={(e) => {
                          const next = [...pVariants];
                          next[idx] = { ...v, price: e.target.value };
                          setPVariants(next);
                        }}
                        placeholder="Price ₹"
                        className="col-span-3 px-2.5 py-2 rounded-lg border border-neutral-300 text-xs bg-white"
                      />
                      <input
                        type="number"
                        required
                        value={v.mrp}
                        onChange={(e) => {
                          const next = [...pVariants];
                          next[idx] = { ...v, mrp: e.target.value };
                          setPVariants(next);
                        }}
                        placeholder="MRP ₹"
                        className="col-span-3 px-2.5 py-2 rounded-lg border border-neutral-300 text-xs bg-white"
                      />
                      {pVariants.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPVariants((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="col-span-1 p-1.5 text-[#E11D48] hover:bg-rose-100 rounded-full justify-self-center"
                          aria-label="Remove variant"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={v.weight}
                        onChange={(e) => {
                          const next = [...pVariants];
                          next[idx] = { ...v, weight: e.target.value };
                          setPVariants(next);
                        }}
                        placeholder="Weight (e.g. 1.60 kg)"
                        className="px-2.5 py-1.5 rounded-lg border border-neutral-300 text-[11px] bg-white"
                      />
                      <input
                        type="text"
                        value={v.sku}
                        onChange={(e) => {
                          const next = [...pVariants];
                          next[idx] = { ...v, sku: e.target.value };
                          setPVariants(next);
                        }}
                        placeholder="SKU (e.g. HC-HK-24)"
                        className="px-2.5 py-1.5 rounded-lg border border-neutral-300 text-[11px] bg-white"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Warranty (Years)</label>
                <input
                  type="number"
                  value={pWarranty}
                  onChange={(e) => setPWarranty(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Cooktops (comma separated)
                </label>
                <input
                  type="text"
                  value={pCooktops}
                  onChange={(e) => setPCooktops(e.target.value)}
                  placeholder="Gas, Induction, Ceramic"
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
            </div>

            {/* Multiple Product Images */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold">Product Images Gallery</label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#171717] hover:bg-neutral-800 text-white text-[11px] font-semibold cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>
                      {uploadingSlot === -1 ? 'Uploading...' : 'Upload from Phone/PC'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingSlot !== null}
                      onChange={(e) => {
                        void handleUploadProductFiles(e.target.files);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setPImages((prev) => [...prev, STUDIO_IMAGES[0].url])}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-neutral-300 text-[11px] font-semibold hover:bg-neutral-100"
                  >
                    <Plus className="w-3 h-3" /> Add URL Slot
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {pImages.map((imgUrl, idx) => (
                  <div key={idx} className="flex flex-wrap gap-2 items-center">
                    <img
                      src={imgUrl}
                      alt={`Product preview ${idx + 1}`}
                      className="w-9 h-9 rounded-lg object-cover border border-neutral-200 bg-[#FAFAFA] shrink-0"
                    />
                    <select
                      value={STUDIO_IMAGES.some((s) => s.url === imgUrl) ? imgUrl : '__custom__'}
                      onChange={(e) => {
                        if (e.target.value === '__custom__') return;
                        const next = [...pImages];
                        next[idx] = e.target.value;
                        setPImages(next);
                      }}
                      className="px-2.5 py-2 rounded-xl border border-neutral-300 text-xs bg-white"
                    >
                      {STUDIO_IMAGES.map((img) => (
                        <option key={img.url} value={img.url}>
                          {img.label}
                        </option>
                      ))}
                      {!STUDIO_IMAGES.some((s) => s.url === imgUrl) && (
                        <option value="__custom__">Uploaded / Custom URL</option>
                      )}
                    </select>
                    <input
                      type="text"
                      value={imgUrl}
                      onChange={(e) => {
                        const next = [...pImages];
                        next[idx] = e.target.value;
                        setPImages(next);
                      }}
                      placeholder="/images/... or https://..."
                      className="flex-1 min-w-[140px] px-3 py-2 rounded-xl border border-neutral-300 text-xs"
                    />
                    <label
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-neutral-300 hover:bg-neutral-100 text-[11px] font-semibold cursor-pointer shrink-0"
                      title="Upload image from device"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{uploadingSlot === idx ? '...' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingSlot !== null}
                        onChange={(e) => {
                          void handleUploadProductFiles(e.target.files, idx);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                    {pImages.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setPImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 text-[#E11D48] hover:bg-rose-100 rounded-full"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Description</label>
              <textarea
                rows={3}
                value={pDescription}
                onChange={(e) => setPDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                Key Highlights (✓ Checkmarks, 1 per line)
              </label>
              <textarea
                rows={3}
                value={pHighlights}
                onChange={(e) => setPHighlights(e.target.value)}
                placeholder={'Food-grade 18/8 SS 304 interior\nEncapsulated aluminum heat core'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Specifications (Label: Value, 1 per line)
                </label>
                <textarea
                  rows={3}
                  value={pSpecs}
                  onChange={(e) => setPSpecs(e.target.value)}
                  placeholder={'Construction: 2.8 mm Triply\nWarranty: 5 Years'}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Cooking &amp; Care Tips (1 per line)
                </label>
                <textarea
                  rows={3}
                  value={pCareTips}
                  onChange={(e) => setPCareTips(e.target.value)}
                  placeholder="Pre-heat on medium-low flame before cooking."
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="px-5 py-2.5 rounded-full border border-neutral-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#171717] hover:bg-neutral-800 text-white text-xs font-semibold"
              >
                {editingProduct
                  ? 'Save Changes'
                  : matchingExistingProduct
                  ? 'Add Sizes to Existing Product'
                  : 'Publish Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
