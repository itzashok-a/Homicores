import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShieldCheck, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';

export const CartDrawer: React.FC = () => {
  const {
    siteConfig,
    products,
    cart,
    cartOpen,
    setCartOpen,
    updateQuantity,
    removeFromCart,
    subtotal,
    discount,
    shippingFee,
    total,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
  } = useStore();
  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  if (!cartOpen) return null;

  const threshold = siteConfig.brand.freeShippingThreshold || 1499;
  const progress = Math.min(100, Math.round((subtotal / threshold) * 100));
  const remainingForFreeShipping = Math.max(0, threshold - subtotal);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = applyCoupon(couponInput);
    setCouponFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) setCouponInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={() => setCartOpen(false)}
      />
      <aside className="relative w-full max-w-md bg-[#FAF9F6] h-full shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-black/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#B87333]" />
            <h2 className="text-lg font-bold tracking-tight">Your Kitchen Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="p-2 rounded-lg hover:bg-black/5"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping meter */}
        <div className="px-6 py-3 bg-[#F3F1EC] border-b border-black/5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#141414]">
            <Truck className="w-4 h-4 text-[#B87333]" />
            {remainingForFreeShipping === 0 && subtotal > 0 ? (
              <span>Unlocked FREE Express Shipping across India!</span>
            ) : (
              <span>
                Add {formatINR(remainingForFreeShipping || threshold)} more for{' '}
                <strong className="text-[#965A22]">FREE Shipping</strong>
              </span>
            )}
          </div>
          <div className="mt-2 h-1.5 w-full bg-black/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#B87333] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#F3F1EC] flex items-center justify-center text-[#B87333]">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <div>
                <p className="font-bold text-lg">Your bag is empty</p>
                <p className="text-sm text-[#5C5B57] mt-1">
                  Explore our Triply Stainless Steel & Zero-Oil Honeycomb cookware.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/shop');
                }}
                className="px-6 py-3 rounded-full bg-[#141414] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#B87333] transition"
              >
                Browse Cookware
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const product = products.find((p) => p.id === item.productId);
              const variant =
                product?.variants.find((v) => v.id === item.variantId) || product?.variants[0];
              if (!product || !variant) return null;

              return (
                <div
                  key={`${item.productId}-${item.variantId}`}
                  className="bg-white p-3.5 rounded-2xl border border-black/8 flex gap-3.5"
                >
                  <Link
                    to={`/product/${product.slug}`}
                    onClick={() => setCartOpen(false)}
                    className="w-20 h-20 rounded-xl bg-[#F3F1EC] overflow-hidden shrink-0"
                  >
                    <img
                      src={product.images[0]}
                      alt={product.shortName}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${product.slug}`}
                        onClick={() => setCartOpen(false)}
                        className="text-sm font-bold leading-snug hover:text-[#B87333] line-clamp-2"
                      >
                        {product.shortName}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.variantId)}
                        className="text-[#5C5B57] hover:text-red-600 p-1"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#5C5B57] mt-0.5">{variant.label}</p>
                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center border border-black/15 rounded-full">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.productId, item.variantId, item.quantity - 1)
                          }
                          className="p-1.5 hover:bg-black/5 rounded-l-full"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.productId, item.variantId, item.quantity + 1)
                          }
                          className="p-1.5 hover:bg-black/5 rounded-r-full"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold">
                          {formatINR(variant.price * item.quantity)}
                        </div>
                        {variant.mrp > variant.price && (
                          <div className="text-[11px] text-[#5C5B57] line-through">
                            {formatINR(variant.mrp * item.quantity)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Totals */}
        {cart.length > 0 && (
          <div className="p-6 bg-white border-t border-black/10 space-y-4">
            {/* Coupon */}
            <div>
              {appliedCoupon ? (
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" />
                    Code <strong>{appliedCoupon}</strong> applied (-{formatINR(discount)})
                  </span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="underline hover:text-emerald-950"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code (try HOMECORE15)"
                    className="flex-1 px-3 py-2 rounded-xl border border-black/15 text-xs focus:outline-none focus:border-[#B87333]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#F3F1EC] hover:bg-black/10 text-xs font-bold"
                  >
                    Apply
                  </button>
                </form>
              )}
              {couponFeedback && !appliedCoupon && (
                <p
                  className={`mt-1.5 text-xs ${
                    couponFeedback.ok ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {couponFeedback.msg}
                </p>
              )}
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5C5B57]">
                <span>Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Coupon Discount</span>
                  <span>-{formatINR(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5C5B57]">
                <span>Shipping</span>
                <span>{shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold pt-2 border-t border-black/10">
                <span>Total (Incl. GST)</span>
                <span>{formatINR(total)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/cart');
                }}
                className="py-3 rounded-xl border border-black/15 text-xs font-bold uppercase tracking-wider hover:bg-black/5 transition"
              >
                View Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/checkout');
                }}
                className="py-3 rounded-xl bg-[#141414] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#B87333] transition"
              >
                Checkout Now
              </button>
            </div>
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#5C5B57]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#B87333]" />
              100% Secure UPI, Card & COD Checkout
            </p>
          </div>
        )}
      </aside>
    </div>
  );
};
