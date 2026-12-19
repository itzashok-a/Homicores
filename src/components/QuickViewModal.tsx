import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ShieldCheck, ShoppingBag, Star, X } from 'lucide-react';
import { formatINR, getDiscountPercent } from '../data/catalog';
import { useStore } from '../context/StoreContext';

export const QuickViewModal: React.FC = () => {
  const { quickViewProduct, setQuickViewProduct, addToCart } = useStore();
  const [selection, setSelection] = useState<{ productId: string; variantId: string; img: number }>({
    productId: '',
    variantId: '',
    img: 0,
  });

  if (!quickViewProduct) return null;

  const isSameProduct = selection.productId === quickViewProduct.id;
  const activeImage = isSameProduct ? selection.img : 0;
  const variant =
    (isSameProduct &&
      quickViewProduct.variants.find((v) => v.id === selection.variantId)) ||
    quickViewProduct.variants[0];
  const discountPct = getDiscountPercent(variant.price, variant.mrp);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
        onClick={() => setQuickViewProduct(null)}
      />
      <div className="relative w-full max-w-3xl bg-[#FAF9F6] rounded-3xl shadow-2xl border border-black/10 overflow-hidden grid md:grid-cols-2 max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white shadow flex items-center justify-center hover:bg-[#141414] hover:text-white transition"
          aria-label="Close quick view"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left Image */}
        <div className="bg-[#F3F1EC] p-6 flex flex-col justify-between gap-4">
          <div className="aspect-square rounded-2xl overflow-hidden bg-white">
            <img
              src={quickViewProduct.images[activeImage] || quickViewProduct.images[0]}
              alt={quickViewProduct.name}
              className="w-full h-full object-cover"
            />
          </div>
          {quickViewProduct.images.length > 1 && (
            <div className="flex gap-2">
              {quickViewProduct.images.map((img, i) => (
                <button
                  key={img + i}
                  type="button"
                  onClick={() =>
                    setSelection({ productId: quickViewProduct.id, variantId: variant.id, img: i })
                  }
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition ${
                    activeImage === i ? 'border-[#B87333]' : 'border-transparent opacity-70'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Details */}
        <div className="p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
              <span>{quickViewProduct.material}</span>
              {quickViewProduct.reviewCount > 0 && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-[#171717]">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {quickViewProduct.rating} ({quickViewProduct.reviewCount})
                  </span>
                </>
              )}
            </div>

            <h3 className="text-xl font-extrabold leading-snug">{quickViewProduct.name}</h3>
            <p className="text-sm text-[#5C5B57]">{quickViewProduct.subtitle}</p>

            <div className="flex items-baseline gap-3 pt-1">
              <span className="text-2xl font-extrabold">{formatINR(variant.price)}</span>
              {variant.mrp > variant.price && (
                <>
                  <span className="text-sm text-[#5C5B57] line-through">
                    {formatINR(variant.mrp)}
                  </span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#B87333]/15 text-[#965A22]">
                    Save {discountPct}%
                  </span>
                </>
              )}
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#5C5B57] mb-2">
                Select Size / Capacity
              </p>
              <div className="flex flex-wrap gap-2">
                {quickViewProduct.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() =>
                      setSelection({
                        productId: quickViewProduct.id,
                        variantId: v.id,
                        img: activeImage,
                      })
                    }
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition ${
                      v.id === variant.id
                        ? 'bg-[#141414] text-white border-[#141414]'
                        : 'bg-white border-black/15 hover:border-[#B87333]'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            <ul className="space-y-1.5 pt-2">
              {quickViewProduct.highlights.slice(0, 3).map((h) => (
                <li key={h} className="flex items-start gap-2 text-xs text-[#5C5B57]">
                  <Check className="w-4 h-4 text-[#B87333] shrink-0 mt-0.5" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-black/10">
            <button
              type="button"
              onClick={() => {
                addToCart(quickViewProduct.id, variant.id, 1, true);
                setQuickViewProduct(null);
              }}
              className="w-full py-3.5 rounded-xl bg-[#141414] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#B87333] transition inline-flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add to Bag — {formatINR(variant.price)}</span>
            </button>
            <Link
              to={`/product/${quickViewProduct.slug}`}
              onClick={() => setQuickViewProduct(null)}
              className="block w-full py-2.5 text-center text-xs font-bold uppercase tracking-wider text-[#141414] hover:text-[#B87333]"
            >
              View Full Specifications & Reviews →
            </Link>
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#5C5B57]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#B87333]" />
              {quickViewProduct.warrantyYears}-Year Homicores Warranty · Free Shipping ₹1,499+
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
