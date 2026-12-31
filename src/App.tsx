import React, { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import { AnnouncementBar } from './components/AnnouncementBar';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { SearchModal } from './components/SearchModal';
import { QuickViewModal } from './components/QuickViewModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './pages/HomePage';

const ShopPage = lazy(() => import('./pages/ShopPage').then((m) => ({ default: m.ShopPage })));
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const CartPage = lazy(() =>
  import('./pages/CartAndWishlistPages').then((m) => ({ default: m.CartPage }))
);
const WishlistPage = lazy(() =>
  import('./pages/CartAndWishlistPages').then((m) => ({ default: m.WishlistPage }))
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const TrackOrderPage = lazy(() =>
  import('./pages/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage }))
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const AboutPage = lazy(() =>
  import('./pages/BrandPages').then((m) => ({ default: m.AboutPage }))
);
const CorporateGiftingPage = lazy(() =>
  import('./pages/BrandPages').then((m) => ({ default: m.CorporateGiftingPage }))
);
const ContactAndWarrantyPage = lazy(() =>
  import('./pages/BrandPages').then((m) => ({ default: m.ContactAndWarrantyPage }))
);
const PolicyPage = lazy(() =>
  import('./pages/BrandPages').then((m) => ({ default: m.PolicyPage }))
);
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));

const KeyedProductDetail: React.FC = () => {
  const { slug } = useParams();
  return <ProductDetailPage key={slug} />;
};

const PageLoader: React.FC = () => (
  <div className="min-h-[45vh] flex items-center justify-center">
    <div className="w-8 h-8 rounded-full border-2 border-neutral-300 border-t-[#171717] animate-spin" />
  </div>
);

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const ToastBanner: React.FC = () => {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <div className="fixed bottom-20 lg:bottom-5 right-4 left-4 sm:left-auto z-50 bg-[#141414] text-white px-4 py-3 rounded-2xl shadow-xl border border-white/15 flex items-center gap-2.5 text-xs font-bold">
      <CheckCircle2 className="w-4 h-4 text-[#E5A96E] shrink-0" />
      <span>{toast}</span>
    </div>
  );
};

const AppShell: React.FC = () => {
  const { siteConfig } = useStore();
  const { pathname } = useLocation();
  const isAdminPortal = pathname.startsWith('/hc-portal');

  return (
    <>
      <div
        className="min-h-screen flex flex-col"
        style={{
          backgroundColor: siteConfig.colors.background,
          color: siteConfig.colors.primary,
        }}
      >
        {!isAdminPortal && <AnnouncementBar />}
        {!isAdminPortal && <Navbar />}
        <main className="flex-1">
          <ErrorBoundary>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<ShopPage />} />
                <Route path="/collections/:slug" element={<ShopPage />} />
                <Route path="/product/:slug" element={<KeyedProductDetail />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/track-order" element={<TrackOrderPage />} />
                <Route path="/account" element={<AccountPage />} />
                <Route path="/login" element={<AccountPage />} />
                <Route path="/signup" element={<AccountPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/corporate-gifting" element={<CorporateGiftingPage />} />
                <Route path="/contact" element={<ContactAndWarrantyPage mode="contact" />} />
                <Route path="/warranty" element={<ContactAndWarrantyPage mode="warranty" />} />
                <Route path="/policies/:type" element={<PolicyPage />} />
                <Route path="/hc-portal" element={<AdminPage />} />
                <Route path="*" element={<HomePage />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </main>
        {!isAdminPortal && <Footer />}
      </div>
      <CartDrawer />
      <SearchModal />
      <QuickViewModal />
      <ToastBanner />
    </>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <ScrollToTop />
        <AppShell />
      </StoreProvider>
    </BrowserRouter>
  );
}

export default App;
