import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Flame,
  Heart,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { formatINR, getDiscountPercent } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { products, addToCart, toggleWishlist, wishlist, customReviews, addReview } = useStore();

  const product = products.find((p) => p.slug === slug) || products[0];
  const [selectedVariantId, setSelectedVariantId] = useState(product?.variants[0]?.id || '');
  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<'specs' | 'care' | 'warranty'>('specs');
  const [pincode, setPincode] = useState('');
  const [pinMsg, setPinMsg] = useState<string | null>(null);

  const [revName, setRevName] = useState('');
  const [revCity, setRevCity] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold">Loading Product...</h1>
        <p className="text-sm text-neutral-500">
          Browse our cookware catalog if this item is no longer listed.
        </p>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 rounded-full bg-[#171717] text-white text-xs font-bold"
        >
          Shop Cookware
        </Link>
      </div>
    );
  }

  const variant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const discountPct = getDiscountPercent(variant.price, variant.mrp);
  const isWishlisted = wishlist.includes(product.id);
  const allReviews = [...(customReviews[product.id] || []), ...product.reviews];
  const related = products.filter((p) => p.id !== product.id).slice(0, 4);

  const checkPincode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode.trim())) {
      setPinMsg('Please enter a valid 6-digit Indian pincode.');
      return;
    }
    setPinMsg(`Express delivery available to ${pincode} — Est. 3–4 business days (COD & UPI eligible).`);
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revComment.trim()) return;
    addReview(product.id, {
      author: revName.trim(),
      city: revCity.trim() || 'India',
      rating: revRating,
      title: revTitle.trim() || 'Great cookware!',
      comment: revComment.trim(),
    });
    setRevName('');
    setRevCity('');
    setRevTitle('');
    setRevComment('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav className="text-xs text-[#5C5B57] flex items-center gap-2 mb-6">
        <Link to="/" className="hover:text-[#141414]">
          Home
        </Link>
        <span>/</span>
        <Link to={`/shop?category=${product.category}`} className="hover:text-[#141414]">
          {product.categoryLabel}
        </Link>
        <span>/</span>
        <span className="text-[#141414] font-semibold truncate">{product.shortName}</span>
      </nav>

      {/* Main Product Section */}
      <div className="grid lg:grid-cols-12 gap-10">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="aspect-square rounded-3xl bg-[#F3F1EC] border border-black/8 overflow-hidden relative">
            <img
              src={product.images[activeImg] || product.images[0]}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {(product.badge || discountPct > 0) && (
              <span className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-[#171717] text-white text-xs font-bold uppercase tracking-wider">
                {product.badge && !product.badge.startsWith('Save ')
                  ? product.badge
                  : `Save ${discountPct}%`}
              </span>
            )}
          </div>
          <div className="flex gap-3">
            {product.images.map((img, i) => (
              <button
                key={img + i}
                type="button"
                onClick={() => setActiveImg(i)}
                className={`w-20 h-20 rounded-2xl overflow-hidden border-2 bg-[#F3F1EC] transition ${
                  activeImg === i ? 'border-[#B87333]' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Info & Buy Box */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-[#B87333]">
              <span>{product.material}</span>
              <span>·</span>
              <span className="text-[#5C5B57]">SKU: {variant.sku}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-2">
              {product.name}
            </h1>
            <p className="text-sm text-[#5C5B57] mt-1.5">{product.subtitle}</p>

            {allReviews.length > 0 && (
              <div className="mt-3 flex items-center gap-2">
                <div className="flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <span className="text-sm font-bold">
                  {(
                    allReviews.reduce((acc, r) => acc + r.rating, 0) / allReviews.length
                  ).toFixed(1)}
                </span>
                <span className="text-xs text-[#5C5B57]">
                  ({allReviews.length} verified review{allReviews.length === 1 ? '' : 's'})
                </span>
              </div>
            )}
          </div>

          {/* Pricing */}
          <div className="p-4 rounded-2xl bg-white border border-black/10 flex items-center justify-between gap-4">
            <div>
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-extrabold">{formatINR(variant.price)}</span>
                {variant.mrp > variant.price && (
                  <span className="text-base text-[#5C5B57] line-through">
                    {formatINR(variant.mrp)}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#5C5B57] mt-0.5">
                Inclusive of all taxes (GST) · Weight: {variant.weight}
              </p>
            </div>
            {discountPct > 0 && (
              <span className="px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold">
                Save {discountPct}%
              </span>
            )}
          </div>

          {/* Variant Selector */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#5C5B57] mb-2.5">
              Select Size / Capacity: <span className="text-[#141414]">{variant.label}</span>
            </p>
            <div className="flex flex-wrap gap-2.5">
              {product.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariantId(v.id)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition ${
                    v.id === variant.id
                      ? 'bg-[#141414] text-white border-[#141414] shadow'
                      : 'bg-white border-black/15 hover:border-[#B87333]'
                  }`}
                >
                  <div>{v.label}</div>
                  <div className={`text-[11px] mt-0.5 ${v.id === variant.id ? 'text-white/75' : 'text-[#5C5B57]'}`}>
                    {formatINR(v.price)}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Quantity + Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="inline-flex items-center border border-neutral-300 rounded-full bg-white h-11 sm:h-12">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3.5 h-full hover:bg-neutral-100 rounded-l-full"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-3.5 font-bold text-sm">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="px-3.5 h-full hover:bg-neutral-100 rounded-r-full"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border flex items-center justify-center transition sm:order-last ${
                isWishlisted
                  ? 'bg-[#E11D48] border-[#E11D48] text-white'
                  : 'bg-white border-neutral-300 hover:border-[#171717]'
              }`}
              aria-label="Wishlist"
            >
              <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => addToCart(product.id, variant.id, qty, true)}
              className="flex-1 min-w-[140px] h-11 sm:h-12 px-5 rounded-full bg-[#171717] hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add to Bag</span>
            </button>

            <button
              type="button"
              onClick={() => {
                addToCart(product.id, variant.id, qty, false);
                navigate('/checkout');
              }}
              className="w-full sm:w-auto h-11 sm:h-12 px-6 rounded-full border-2 border-[#171717] text-[#171717] hover:bg-[#171717] hover:text-white text-xs font-bold uppercase tracking-wider transition"
            >
              Buy Now
            </button>
          </div>

          {/* Pincode Checker */}
          <form onSubmit={checkPincode} className="bg-white p-4 rounded-2xl border border-black/10 space-y-2">
            <label className="text-xs font-bold flex items-center gap-1.5 text-[#141414]">
              <MapPin className="w-4 h-4 text-[#B87333]" />
              Check Delivery Speed &amp; COD Availability
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="Enter 6-digit Pincode (e.g. 401404)"
                className="flex-1 px-3.5 py-2 rounded-xl border border-black/15 text-xs focus:outline-none focus:border-[#B87333]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#F3F1EC] hover:bg-black/10 text-xs font-bold"
              >
                Check
              </button>
            </div>
            {pinMsg && <p className="text-xs text-emerald-700 font-medium">{pinMsg}</p>}
          </form>

          {/* Description & Highlights */}
          <div className="space-y-3 pt-2">
            <p className="text-sm text-[#5C5B57] leading-relaxed">{product.description}</p>
            <ul className="space-y-2">
              {product.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2.5 text-sm">
                  <Check className="w-4 h-4 text-[#B87333] shrink-0 mt-1" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Trust Pills */}
          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              { icon: ShieldCheck, label: `${product.warrantyYears}-Year Warranty` },
              { icon: Flame, label: product.cooktops.slice(0, 2).join(' & ') },
              { icon: RotateCcw, label: '30-Day Returns' },
            ].map((b) => (
              <div
                key={b.label}
                className="p-3 rounded-2xl bg-[#F3F1EC] text-center space-y-1"
              >
                <b.icon className="w-4 h-4 text-[#B87333] mx-auto" />
                <p className="text-[11px] font-bold">{b.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Specs / Care / Warranty Tabs */}
      <div className="mt-14 bg-white rounded-3xl border border-black/10 p-6 sm:p-8">
        <div className="flex flex-wrap gap-3 border-b border-black/10 pb-4 mb-6">
          {[
            { id: 'specs', label: 'Technical Specifications' },
            { id: 'care', label: 'Zero-Oil Cooking & Care' },
            { id: 'warranty', label: 'Shipping & Warranty' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition ${
                activeTab === t.id
                  ? 'bg-[#141414] text-white'
                  : 'bg-[#FAF9F6] text-[#5C5B57] hover:text-[#141414]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === 'specs' && (
          <div className="grid sm:grid-cols-2 gap-4">
            {product.specs.map((s) => (
              <div
                key={s.label}
                className="p-4 rounded-2xl bg-[#FAF9F6] flex justify-between gap-4 text-sm"
              >
                <span className="text-[#5C5B57] font-medium">{s.label}</span>
                <span className="font-bold text-right">{s.value}</span>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'care' && (
          <ul className="space-y-3 text-sm text-[#5C5B57]">
            {product.careTips.map((tip) => (
              <li key={tip} className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#B87333] shrink-0 mt-0.5" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        )}

        {activeTab === 'warranty' && (
          <div className="grid sm:grid-cols-2 gap-6 text-sm text-[#5C5B57]">
            <div className="space-y-2">
              <p className="font-bold text-[#141414] flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#B87333]" /> Pan-India Express Shipping
              </p>
              <p>
                Dispatched within 24 hours from Palghar West, Maharashtra. Free shipping on orders ₹1,499+ and secure
                triple-layer corrugated packaging.
              </p>
            </div>
            <div className="space-y-2">
              <p className="font-bold text-[#141414] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#B87333]" /> {product.warrantyYears}-Year
                Warranty Coverage
              </p>
              <p>
                Covers delamination, base warping, handle rivets, and manufacturing defects under
                normal household cooking.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Reviews Section */}
      <div className="mt-14 grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-2xl font-extrabold">Customer Reviews ({allReviews.length})</h2>
          {allReviews.length === 0 ? (
            <div className="bg-white rounded-2xl border border-black/10 p-6 text-sm text-[#5C5B57]">
              No customer reviews yet. Be the first to review {product.shortName}!
            </div>
          ) : (
            allReviews.map((rev) => (
              <div key={rev.id} className="bg-white rounded-2xl border border-black/10 p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <span className="text-xs text-[#5C5B57]">{rev.date}</span>
                </div>
                <h4 className="font-bold text-sm">{rev.title}</h4>
                <p className="text-sm text-[#5C5B57]">{rev.comment}</p>
                <p className="text-xs font-semibold text-[#141414]">
                  {rev.author} · {rev.city}{' '}
                  <span className="text-emerald-700 font-bold ml-1">✓ Verified Buyer</span>
                </p>
              </div>
            ))
          )}
        </div>

        {/* Write a Review */}
        <form
          onSubmit={handleReviewSubmit}
          className="lg:col-span-5 bg-white rounded-3xl border border-black/10 p-6 space-y-4 h-fit"
        >
          <h3 className="text-lg font-extrabold">Write a Review</h3>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={revName}
              onChange={(e) => setRevName(e.target.value)}
              placeholder="Your Name"
              className="px-3.5 py-2.5 rounded-xl border border-black/15 text-xs focus:outline-none focus:border-[#B87333]"
            />
            <input
              type="text"
              value={revCity}
              onChange={(e) => setRevCity(e.target.value)}
              placeholder="City (e.g. Mumbai)"
              className="px-3.5 py-2.5 rounded-xl border border-black/15 text-xs focus:outline-none focus:border-[#B87333]"
            />
          </div>
          <div className="flex items-center gap-2 text-xs font-bold">
            <span>Rating:</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRevRating(n)}
                className={`px-2.5 py-1 rounded-lg border ${
                  revRating >= n ? 'bg-amber-400/20 border-amber-500 text-amber-800' : 'border-black/10'
                }`}
              >
                {n}★
              </button>
            ))}
          </div>
          <input
            type="text"
            value={revTitle}
            onChange={(e) => setRevTitle(e.target.value)}
            placeholder="Review headline"
            className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-xs focus:outline-none focus:border-[#B87333]"
          />
          <textarea
            required
            rows={3}
            value={revComment}
            onChange={(e) => setRevComment(e.target.value)}
            placeholder="Share your cooking experience with Homicores..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-xs focus:outline-none focus:border-[#B87333]"
          />
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#141414] hover:bg-[#B87333] text-white text-xs font-bold uppercase tracking-wider transition"
          >
            Submit Review
          </button>
        </form>
      </div>

      {/* Related Products */}
      <div className="mt-16">
        <h2 className="text-2xl font-extrabold mb-6">Complete Your Kitchen</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {related.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </div>
  );
};
