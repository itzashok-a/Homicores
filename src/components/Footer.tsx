import React from 'react';
import { Link } from 'react-router-dom';
import { Home, MessageSquareHeart, Search, ShieldCheck, ShoppingBag, Store, Truck, User } from 'lucide-react';
import { BrandLogo } from './Navbar';
import { useStore } from '../context/StoreContext';
import { useVisualEditor } from '../context/VisualEditorContext';
import { EditableBlock } from './admin/EditableBlock';

const CURRENT_YEAR = new Date().getFullYear();

export const Footer: React.FC = () => {
  const { cartCount, setCartOpen, setSearchOpen, siteConfig, user } = useStore();
  const { isVisualEditing } = useVisualEditor();
  const perkIcons = [MessageSquareHeart, Truck, ShieldCheck];

  return (
    <>
      <EditableBlock id="footer" label="Footer, Perks & Contact Info">
        {/* Multicolumn with Icons */}
        <section className="border-t border-neutral-200 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          {siteConfig.footer.perks.map((perk, idx) => {
            const Icon = perkIcons[idx % perkIcons.length];
            return (
              <div key={perk.title + idx} className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-full border border-neutral-200 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-[#171717]" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#171717]">{perk.title}</h3>
                  <p className="text-sm text-neutral-500 mt-1">{perk.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main Dark Rounded Footer */}
      <footer
        className="text-white rounded-t-3xl pb-24 lg:pb-0"
        style={{ backgroundColor: siteConfig.colors.footerBg }}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-16 pb-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Left Logo + Socials */}
          <div className="lg:col-span-4 space-y-6">
            <BrandLogo light />
            <p className="text-sm text-white/65 max-w-xs leading-relaxed">
              {siteConfig.footer.description}
            </p>
            <div className="flex flex-wrap gap-3 text-xs font-semibold text-white/80">
              {(
                [
                  ['Facebook', siteConfig.footer.socials.facebook],
                  ['Instagram', siteConfig.footer.socials.instagram],
                  ['YouTube', siteConfig.footer.socials.youtube],
                  ['Pinterest', siteConfig.footer.socials.pinterest],
                ] as const
              ).map(([label, href]) => (
                <a
                  key={label}
                  href={href || '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-full bg-white/8 hover:bg-white/20 transition"
                >
                  {label}
                </a>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="text-sm font-bold text-white">Quick links</h4>
            <ul className="space-y-2.5 text-sm text-white/70">
              <li>
                <Link to="/shop" className="hover:text-white transition">
                  Shop
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-white transition">
                  Shop By Category
                </Link>
              </li>
              <li>
                <Link to="/collections/honeycomb" className="hover:text-white transition">
                  Honey Comb Vs Triply SS
                </Link>
              </li>
              <li>
                <Link to="/collections/triply" className="hover:text-white transition">
                  Collection
                </Link>
              </li>
              <li>
                <Link to="/collections/super-combos" className="hover:text-white transition">
                  Super Saver Combo
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="text-sm font-bold text-white">Policies</h4>
            <ul className="space-y-2.5 text-sm text-white/70">
              <li>
                <Link to="/policies/terms" className="hover:text-white transition">
                  Terms of use
                </Link>
              </li>
              <li>
                <Link to="/policies/privacy" className="hover:text-white transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/returns" className="hover:text-white transition">
                  Return Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/shipping" className="hover:text-white transition">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition">
                  About Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Stay In Touch */}
          <div className="lg:col-span-4 space-y-3 text-sm text-white/75">
            <h4 className="text-sm font-bold text-white">Stay In Touch</h4>
            <p>
              <strong className="text-white">Registered Address:</strong> {siteConfig.brand.address}
            </p>
            <p>
              <strong className="text-white">Customer Support:</strong> {siteConfig.brand.hours}
            </p>
            <p>
              <strong className="text-white">Order Related Query:</strong>{' '}
              {siteConfig.brand.supportPhone}
            </p>
            <p>
              <strong className="text-white">Email:</strong> {siteConfig.brand.email}
            </p>
            <div className="pt-2 flex flex-wrap gap-3 text-xs">
              <Link to="/account" className="underline hover:text-white">
                {user ? 'My Account' : 'Customer Login'}
              </Link>
              <Link to="/track-order" className="underline hover:text-white">
                Track Order
              </Link>
              <Link to="/warranty" className="underline hover:text-white">
                Warranty Claim
              </Link>
              <Link to="/corporate-gifting" className="underline hover:text-white">
                Corporate Gifting
              </Link>
            </div>
          </div>
        </div>

        {/* Footer Copyright */}
        <div className="border-t border-white/10">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
            <p>
              © {CURRENT_YEAR} {siteConfig.footer.copyrightText}
            </p>
            <div className="flex items-center gap-4">
              <span>{siteConfig.brand.currencyBadge}</span>
            </div>
          </div>
        </div>
      </footer>
      </EditableBlock>

      {/* Mobile Sticky Bottom Dock */}
      {!isVisualEditing && (
      <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white border-t border-neutral-200 px-4 py-2 flex items-center justify-between text-[11px] font-medium text-[#171717]">
        <Link to="/" className="flex flex-col items-center gap-0.5">
          <Home className="w-5 h-5" />
          <span>Home</span>
        </Link>
        <Link to="/shop" className="flex flex-col items-center gap-0.5">
          <Store className="w-5 h-5" />
          <span>Shop</span>
        </Link>
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex flex-col items-center gap-0.5"
        >
          <Search className="w-5 h-5" />
          <span>Search</span>
        </button>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="relative flex flex-col items-center gap-0.5"
        >
          <ShoppingBag className="w-5 h-5" />
          <span>Cart ({cartCount})</span>
        </button>
        <Link to="/account" className="flex flex-col items-center gap-0.5">
          <User className="w-5 h-5" />
          <span>{user ? 'Account' : 'Login'}</span>
        </Link>
      </div>
      )}
    </>
  );
};
