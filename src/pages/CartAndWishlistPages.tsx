import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export const CartPage: React.FC = () => {
  const {
    products,
    cart,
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
  const [code, setCode] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCoupon(code);
    setFeedback(res.message);
    if (res.ok) setCode('');
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-20 h-20 mx-auto rounded-full bg-[#F3F1EC] flex items-center justify-center text-[#B87333]">
          <ShoppingBag className="w-9 h-9" />
        </div>
        <h1 className="text-3xl font-extrabold">Your Homicores Bag is Empty</h1>
        <p className="text-sm text-[#5C5B57]">
          Upgrade your kitchen with zero-oil Honeycomb and 3-layer Triply Stainless Steel cookware.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#141414] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#B87333] transition"
        >
          <span>Shop Cookware</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-3xl font-extrabold mb-8">Your Shopping Bag</h1>

      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          {cart.map((item) => {
            const product = products.find((p) => p.id === item.productId);
            const variant =
              product?.variants.find((v) => v.id === item.variantId) || product?.variants[0];
            if (!product || !variant) return null;

            return (
              <div
                key={`${item.productId}-${item.variantId}`}
                className="bg-white rounded-2xl border border-black/10 p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center"
              >
                <Link
                  to={`/product/${product.slug}`}
                  className="w-24 h-24 rounded-2xl bg-[#F3F1EC] overflow-hidden shrink-0"
                >
                  <img
                    src={product.images[0]}
                    alt={product.shortName}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/product/${product.slug}`}
                    className="font-bold text-base hover:text-[#B87333]"
                  >
                    {product.name}
                  </Link>
                  <p className="text-xs text-[#5C5B57] mt-0.5">
                    Variant: {variant.label} · SKU: {variant.sku}
                  </p>
                  <p className="text-sm font-extrabold mt-2">{formatINR(variant.price)}</p>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="inline-flex items-center border border-black/15 rounded-full">
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(item.productId, item.variantId, item.quantity - 1)
                      }
                      className="p-2 hover:bg-black/5 rounded-l-full"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-xs font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(item.productId, item.variantId, item.quantity + 1)
                      }
                      className="p-2 hover:bg-black/5 rounded-r-full"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-right min-w-[80px]">
                    <div className="font-extrabold">
                      {formatINR(variant.price * item.quantity)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId, item.variantId)}
                    className="p-2 text-[#5C5B57] hover:text-red-600"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-4 bg-white rounded-3xl border border-black/10 p-6 space-y-5 h-fit">
          <h2 className="text-lg font-extrabold">Order Summary</h2>

          {appliedCoupon ? (
            <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
              <span className="inline-flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" /> {appliedCoupon} applied
              </span>
              <button type="button" onClick={removeCoupon} className="underline">
                Remove
              </button>
            </div>
          ) : (
            <form onSubmit={handleCoupon} className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="HOMECORE15 / FIRST10"
                  className="flex-1 px-3 py-2.5 rounded-xl border border-black/15 text-xs focus:outline-none focus:border-[#B87333]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#F3F1EC] font-bold text-xs hover:bg-black/10"
                >
                  Apply
                </button>
              </div>
              {feedback && <p className="text-xs text-[#965A22]">{feedback}</p>}
            </form>
          )}

          <div className="space-y-2 text-sm border-t border-black/10 pt-4">
            <div className="flex justify-between text-[#5C5B57]">
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Discount</span>
                <span>-{formatINR(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5C5B57]">
              <span>Express Shipping</span>
              <span>{shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold pt-3 border-t border-black/10">
              <span>Total</span>
              <span>{formatINR(total)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full py-4 rounded-xl bg-[#141414] hover:bg-[#B87333] text-white text-xs font-bold uppercase tracking-wider transition"
          >
            Proceed to Checkout
          </button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-[#5C5B57]">
            <ShieldCheck className="w-4 h-4 text-[#B87333]" />
            Protected by 5–10 Yr Homicores Warranty
          </p>
        </div>
      </div>
    </div>
  );
};

export const WishlistPage: React.FC = () => {
  const { products, wishlist } = useStore();
  const saved = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div className="flex items-center gap-3 mb-8">
        <Heart className="w-6 h-6 text-[#B87333]" />
        <h1 className="text-3xl font-extrabold">Your Saved Cookware ({saved.length})</h1>
      </div>

      {saved.length === 0 ? (
        <div className="bg-white rounded-3xl border border-black/10 p-12 text-center space-y-4">
          <p className="text-lg font-bold">No saved items yet</p>
          <p className="text-sm text-[#5C5B57]">
            Tap the heart icon on any cookware piece to save it here for later.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#141414] text-white text-xs font-bold uppercase tracking-wider"
          >
            Browse Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {saved.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
};
