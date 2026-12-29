import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import { formatINR, getDiscountPercent } from '../data/catalog';
import type { Product } from '../types/store';
import { useStore } from '../context/StoreContext';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, priority = false }) => {
  const { addToCart, toggleWishlist, wishlist, setQuickViewProduct, siteConfig } = useStore();
  const [selectedVariantId, setSelectedVariantId] = useState(product.variants[0].id);

  const variant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const discountPct = getDiscountPercent(variant.price, variant.mrp);
  const isWishlisted = wishlist.includes(product.id);

  return (
    <div className="group flex flex-col">
      <div
        className="relative aspect-square rounded-2xl overflow-hidden"
        style={{ backgroundColor: siteConfig.colors.cardSurface }}
      >
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
          />
        </Link>

        {discountPct > 0 && (
          <span
            className="absolute top-2 left-2 sm:top-3 sm:left-3 px-2 py-0.5 sm:px-3 sm:py-1 rounded-full text-white text-[10px] sm:text-[11px] font-bold tracking-tight shadow-xs"
            style={{ backgroundColor: siteConfig.colors.sale }}
          >
            Save {discountPct}%
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          className={`absolute top-2 right-2 sm:top-3 sm:right-3 hc-btn-icon w-9 h-9 ${
            isWishlisted
              ? 'text-white shadow'
              : 'bg-white/90 text-[#171717] hover:bg-[#171717] hover:text-white lg:opacity-0 lg:group-hover:opacity-100'
          }`}
          style={isWishlisted ? { backgroundColor: siteConfig.colors.sale } : undefined}
          aria-label="Wishlist"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        {/* Desktop hover actions */}
        <div className="hidden lg:flex absolute inset-x-3 bottom-3 gap-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            className="hc-btn-primary flex-1 py-2.5 px-4 text-xs shadow-lg"
            style={{ backgroundColor: siteConfig.colors.primary }}
          >
            Choose options
          </button>
          <button
            type="button"
            onClick={() => addToCart(product.id, variant.id, 1, true)}
            className="hc-btn-secondary py-2.5 px-4 text-xs shadow-lg border-neutral-300"
          >
            + Add
          </button>
        </div>
      </div>

      <div className="pt-2.5 sm:pt-3.5 flex-1 flex flex-col justify-between gap-2">
        <div>
          <div className="flex items-center justify-between text-xs mb-1 gap-1">
            <span className="text-xs uppercase tracking-wider text-[#525252] font-medium truncate">
              {siteConfig.brand.name}
            </span>
            {product.reviewCount > 0 && (
              <span className="inline-flex items-center gap-0.5 sm:gap-1 font-semibold shrink-0 text-[#171717]">
                <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                {product.rating.toFixed(1)}
              </span>
            )}
          </div>

          <Link
            to={`/product/${product.slug}`}
            className="block text-sm sm:text-[15px] font-semibold leading-snug hover:underline line-clamp-2 text-[#171717]"
          >
            {product.name}
          </Link>

          {product.variants.length > 1 && (
            <div className="mt-2 flex gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible no-scrollbar">
              {product.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariantId(v.id)}
                  className={`hc-btn-chip ${
                    v.id === variant.id
                      ? 'text-white border-transparent'
                      : 'border-neutral-300 text-[#525252] hover:border-[#171717]'
                  }`}
                  style={
                    v.id === variant.id ? { backgroundColor: siteConfig.colors.primary } : undefined
                  }
                >
                  {v.capacityOrSize}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 pt-0.5">
            <span
              className="text-sm sm:text-base font-bold"
              style={{ color: siteConfig.colors.sale }}
            >
              {product.variants.length > 1 ? 'From ' : ''}
              {formatINR(variant.price)}
            </span>
            {variant.mrp > variant.price && (
              <span className="text-xs text-[#737373] line-through">
                {formatINR(variant.mrp)}
              </span>
            )}
          </div>

          {/* Always-visible mobile action buttons */}
          <div className="flex lg:hidden gap-1.5">
            <button
              type="button"
              onClick={() => setQuickViewProduct(product)}
              className="hc-btn-secondary flex-1 py-2.5 px-4 text-xs border-neutral-300"
            >
              Options
            </button>
            <button
              type="button"
              onClick={() => addToCart(product.id, variant.id, 1, true)}
              className="hc-btn-primary flex-1 py-2.5 px-4 text-xs"
              style={{ backgroundColor: siteConfig.colors.primary }}
            >
              + Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
