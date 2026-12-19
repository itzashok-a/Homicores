import React, { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { COLLECTIONS } from '../data/catalog';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

export const ShopPage: React.FC = () => {
  const { products, categories } = useStore();
  const { slug: collectionSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlCategory = searchParams.get('category') || 'all';
  const urlCollection = collectionSlug || searchParams.get('collection') || 'all';

  const [selectedMaterial, setSelectedMaterial] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(12000);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeCollection = COLLECTIONS.find((c) => c.slug === urlCollection);

  const filtered = useMemo(() => {
    const list = products.filter((p) => {
      if (urlCategory !== 'all' && p.category !== urlCategory) return false;
      if (urlCollection !== 'all' && p.collection !== urlCollection) return false;
      if (selectedMaterial !== 'all' && p.material !== selectedMaterial) return false;
      if (p.variants[0].price > maxPrice) return false;
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.variants[0].price - b.variants[0].price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.variants[0].price - a.variants[0].price);
    }
    if (sortBy === 'rating') {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [products, urlCategory, urlCollection, selectedMaterial, maxPrice, sortBy]);

  const setCategory = (cat: string) => {
    const next = new URLSearchParams(searchParams);
    if (cat === 'all') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-10 py-6 sm:py-10">
      {/* Page Banner */}
      <div className="bg-[#171717] text-white rounded-2xl sm:rounded-3xl p-5 sm:p-10 mb-6 sm:mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
        <div className="space-y-1.5 sm:space-y-2 max-w-2xl">
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-[#FFDDBF]">
            {activeCollection ? activeCollection.badge : 'Full Cookware Catalog'}
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">
            {activeCollection ? activeCollection.title : 'All Cookware & Kitchen Essentials'}
          </h1>
          <p className="text-xs sm:text-sm text-white/75">
            {activeCollection
              ? activeCollection.description
              : 'Precision-engineered Triply Stainless Steel and HexaPro Honeycomb vessels with 5 to 10 years warranty.'}
          </p>
        </div>
        <div className="text-xs sm:text-sm font-semibold text-white/80 shrink-0">
          Showing <strong className="text-white">{filtered.length}</strong> of {products.length}{' '}
          products
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Sidebar Filters (collapsed on mobile behind toggle) */}
        <aside className={`lg:col-span-3 space-y-6 ${filtersOpen ? 'block' : 'hidden lg:block'}`}>
          <div className="bg-white rounded-2xl border border-black/10 p-5 space-y-6 sticky top-24">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-sm uppercase tracking-wider flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#B87333]" />
                Filters
              </h2>
              {(urlCategory !== 'all' || selectedMaterial !== 'all' || maxPrice < 12000) && (
                <button
                  type="button"
                  onClick={() => {
                    setCategory('all');
                    setSelectedMaterial('all');
                    setMaxPrice(12000);
                  }}
                  className="text-xs font-bold text-[#B87333] inline-flex items-center gap-1 hover:underline"
                >
                  <X className="w-3.5 h-3.5" /> Reset
                </button>
              )}
            </div>

            {/* Category */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#5C5B57] mb-2.5">
                Category
              </p>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setCategory('all')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition ${
                    urlCategory === 'all'
                      ? 'bg-[#141414] text-white'
                      : 'hover:bg-[#FAF9F6] text-[#141414]'
                  }`}
                >
                  All Categories
                </button>
                {categories.map((c) => (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => setCategory(c.slug)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition ${
                      urlCategory === c.slug
                        ? 'bg-[#141414] text-white'
                        : 'hover:bg-[#FAF9F6] text-[#141414]'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Material */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#5C5B57] mb-2.5">
                Material Construction
              </p>
              <div className="space-y-1.5">
                {['all', 'Honeycomb Triply', 'Triply Stainless Steel', 'Combo Set'].map((mat) => (
                  <button
                    key={mat}
                    type="button"
                    onClick={() => setSelectedMaterial(mat)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition ${
                      selectedMaterial === mat
                        ? 'bg-[#B87333] text-white'
                        : 'hover:bg-[#FAF9F6] text-[#141414]'
                    }`}
                  >
                    {mat === 'all' ? 'All Materials' : mat}
                  </button>
                ))}
              </div>
            </div>

            {/* Price */}
            <div>
              <div className="flex justify-between text-xs font-bold mb-2">
                <span className="uppercase tracking-wider text-[#5C5B57]">Max Starting Price</span>
                <span>₹{maxPrice.toLocaleString('en-IN')}</span>
              </div>
              <input
                type="range"
                min={1000}
                max={12000}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-[#B87333]"
              />
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9 space-y-4 sm:space-y-5">
          <div className="flex items-center justify-between gap-2 bg-white px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl border border-neutral-200">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFiltersOpen((o) => !o)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#171717] text-white text-xs font-semibold"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{filtersOpen ? 'Hide Filters' : 'Filters'}</span>
              </button>
              <span className="text-xs font-semibold text-neutral-500">
                {filtered.length} product{filtered.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs font-bold text-neutral-500 hidden sm:inline">
                Sort:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="text-xs font-bold bg-[#FAFAFA] border border-neutral-200 rounded-full px-3 py-1.5 focus:outline-none"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="bg-white rounded-3xl border border-black/10 p-10 sm:p-12 text-center space-y-3">
              <p className="text-lg font-bold">No cookware matches those filters</p>
              <p className="text-sm text-[#5C5B57]">
                Try resetting the category, material, or price range.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory('all');
                  setSelectedMaterial('all');
                  setMaxPrice(12000);
                }}
                className="px-6 py-2.5 rounded-full bg-[#171717] text-white text-xs font-bold uppercase tracking-wider"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
