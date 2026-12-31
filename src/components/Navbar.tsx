import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  ChevronDown,
  Heart,
  Menu,
  PackageCheck,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { COLLECTIONS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { useVisualEditor } from '../context/VisualEditorContext';
import { EditableBlock } from './admin/EditableBlock';

export const BrandLogo: React.FC<{ light?: boolean }> = ({ light = false }) => {
  const { siteConfig } = useStore();
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 group">
      {siteConfig.brand.showLogoIcon && (
        <img
          src="/images/homicores-logo.webp"
          alt={`${siteConfig.brand.name} logo`}
          width={36}
          height={36}
          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover shrink-0 transition-transform group-hover:scale-105 ${
            light ? 'ring-1 ring-white/25' : 'shadow-xs'
          }`}
        />
      )}
      <span
        className={`text-lg sm:text-2xl font-extrabold tracking-[-0.04em] uppercase leading-none ${
          light ? 'text-white' : 'text-[#171717]'
        }`}
      >
        {siteConfig.brand.name}
      </span>
    </Link>
  );
};

export const Navbar: React.FC = () => {
  const { cartCount, wishlist, setCartOpen, setSearchOpen, siteConfig, categories, user, customerOrders } =
    useStore();
  const { isVisualEditing } = useVisualEditor();
  const [openMenu, setOpenMenu] = useState<'shop' | 'category' | 'collection' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const linkStyle = ({ isActive }: { isActive: boolean }) =>
    `text-[14px] font-medium transition-colors whitespace-nowrap py-2 ${
      isActive ? 'text-[#E11D48] font-semibold' : 'text-[#171717] hover:text-neutral-500'
    }`;

  return (
    <EditableBlock id="brand" label="Header, Brand Logo & Support Phone">
    <header className="sticky top-0 z-40 bg-white border-b border-neutral-200/80">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-10 h-16 lg:h-20 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Mobile Menu + Logo */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 -ml-2 rounded-full hover:bg-neutral-100"
            aria-label="Site navigation"
          >
            <Menu className="w-5 h-5 text-[#171717]" />
          </button>
          <BrandLogo />
        </div>

        {/* Center Desktop Navigation: consolidated Shop (with Categories & Honeycomb vs. Tri-Ply), Collection & Combos */}
        <nav className="hidden lg:flex items-center gap-7">
          {/* Consolidated Shop dropdown */}
          <div
            className="relative"
            onMouseEnter={() => {
              if (!isVisualEditing) setOpenMenu('shop');
            }}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <Link
              to="/shop"
              className="inline-flex items-center gap-1 text-[14px] font-medium text-[#171717] hover:text-[#525252] py-3"
            >
              <span>Shop</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </Link>
            {openMenu === 'shop' && (
              <div className="absolute left-0 top-full w-[560px] bg-white rounded-2xl shadow-xl border border-neutral-200 p-4 space-y-3">
                <div className="flex items-center justify-between px-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#525252]">
                    Shop by Category
                  </p>
                  <Link
                    to="/shop"
                    onClick={() => setOpenMenu(null)}
                    className="text-xs font-semibold text-[#171717] underline underline-offset-4 hover:opacity-75"
                  >
                    All Cookware
                  </Link>
                </div>

                {categories.length === 0 ? (
                  <div className="text-center py-6 text-xs text-[#525252]">
                    No categories configured yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {categories.map((cat) => (
                      <Link
                        key={cat.slug}
                        to={`/shop?category=${cat.slug}`}
                        onClick={() => setOpenMenu(null)}
                        className="flex items-center gap-3 p-2 rounded-xl hover:bg-neutral-100 transition"
                      >
                        <img
                          src={cat.image || '/images/prod-honeycomb-kadai.webp'}
                          alt={cat.name}
                          className="w-11 h-11 rounded-lg object-cover bg-[#FAFAFA]"
                        />
                        <div>
                          <div className="text-sm font-semibold text-[#171717]">{cat.name}</div>
                          <div className="text-xs text-[#525252]">{cat.itemCountLabel}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-neutral-200 flex items-center justify-between gap-3 px-2">
                  <Link
                    to="/collections/honeycomb"
                    onClick={() => setOpenMenu(null)}
                    className="flex-1 flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#FAFAFA] hover:bg-neutral-100 transition border border-neutral-200"
                  >
                    <div>
                      <span className="text-sm font-semibold text-[#171717] block">
                        Honeycomb vs. Tri-Ply
                      </span>
                      <span className="text-xs text-[#525252]">
                        Compare cooking finishes &amp; 3-layer construction
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#E11D48] shrink-0">Compare →</span>
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Collection dropdown */}
          <div
            className="relative"
            onMouseEnter={() => {
              if (!isVisualEditing) setOpenMenu('collection');
            }}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <Link
              to="/collections/triply"
              className="inline-flex items-center gap-1 text-[14px] font-medium text-[#171717] hover:text-[#525252] py-3"
            >
              <span>Collection</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </Link>
            {openMenu === 'collection' && (
              <div className="absolute left-0 top-full w-72 bg-white rounded-2xl shadow-xl border border-neutral-200 p-3 space-y-1.5">
                {COLLECTIONS.map((col) => (
                  <Link
                    key={col.slug}
                    to={`/collections/${col.slug}`}
                    onClick={() => setOpenMenu(null)}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl hover:bg-neutral-100 transition"
                  >
                    <span className="text-sm font-medium text-[#171717]">{col.title}</span>
                    <span className="text-xs font-semibold text-[#E11D48] shrink-0">
                      {col.badge}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <NavLink to="/collections/super-combos" className={linkStyle}>
            Super Saver Combo
          </NavLink>
        </nav>

        {/* Right Icons: consistent icon-only utility navigation */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hc-btn-icon"
            title="Search"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </button>

          <Link
            to="/track-order"
            className="hidden sm:inline-flex hc-btn-icon relative"
            title="Track Order"
            aria-label="Track Order"
          >
            <PackageCheck className="w-5 h-5" />
            {customerOrders.length > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#171717] text-white text-[9px] flex items-center justify-center font-bold">
                {customerOrders.length}
              </span>
            )}
          </Link>

          <Link
            to="/account"
            className="hc-btn-icon"
            aria-label={user ? 'My Account' : 'Login or Sign Up'}
            title={user ? `Account (${user.fullName})` : 'Sign In / Create Account'}
          >
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                className="w-5 h-5 rounded-full object-cover"
              />
            ) : (
              <User className="w-5 h-5" />
            )}
          </Link>

          <Link
            to="/wishlist"
            className="hc-btn-icon"
            title="Wishlist"
            aria-label="Wishlist"
          >
            <Heart className="w-5 h-5" />
            {wishlist.length > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#E11D48] text-white text-[10px] font-bold flex items-center justify-center">
                {wishlist.length}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="hc-btn-icon"
            title="Shopping Cart"
            aria-label="Cart"
          >
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-[#171717] text-white text-[10px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative w-80 max-w-[85vw] bg-white h-full shadow-2xl p-6 overflow-y-auto flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-neutral-200">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="p-2 rounded-full hover:bg-neutral-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="py-5 space-y-1.5">
                {[
                  { label: 'Shop All Cookware', to: '/shop' },
                  { label: 'Honeycomb vs. Tri-Ply', to: '/collections/honeycomb' },
                  { label: 'Exclusive Triply Steel', to: '/collections/triply' },
                  { label: 'Super Cuker™ Cookers', to: '/collections/super-cuker' },
                  { label: 'Super Saver Combo', to: '/collections/super-combos' },
                  { label: user ? `My Account (${user.fullName.split(' ')[0]})` : 'Login / Sign Up', to: '/account' },
                  {
                    label:
                      customerOrders.length > 0
                        ? `My Orders / Track (${customerOrders.length})`
                        : 'Track Order',
                    to: '/track-order',
                  },
                  { label: 'Corporate Gifting', to: '/corporate-gifting' },
                  { label: 'About Us', to: '/about' },
                  { label: 'Contact & Warranty', to: '/contact' },
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileOpen(false)}
                    className="block px-3.5 py-2.5 rounded-xl font-medium text-[#171717] hover:bg-neutral-100"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
              {categories.length > 0 && (
                <div className="pb-5 pt-3 border-t border-neutral-100">
                  <p className="px-3.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2">
                    Shop By Category
                  </p>
                  <div className="flex flex-wrap gap-1.5 px-2">
                    {categories.map((cat) => (
                      <Link
                        key={cat.slug}
                        to={`/shop?category=${cat.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className="px-3 py-1.5 rounded-full bg-neutral-100 hover:bg-neutral-200 text-xs font-medium text-[#171717]"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="pt-4 border-t border-neutral-200 text-xs text-neutral-500">
              <p className="font-semibold text-[#171717]">Customer Support</p>
              <p>{siteConfig.brand.hours}</p>
              <p>{siteConfig.brand.supportPhone}</p>
            </div>
          </div>
        </div>
      )}
    </header>
    </EditableBlock>
  );
};
