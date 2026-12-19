import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';

const TRENDING_TERMS = ['Honeycomb Kadai', 'Roti Tawa', 'Pressure Cooker', 'Combo', 'Fry Pan', 'Tadka'];

export const SearchModal: React.FC = () => {
  const { products, searchOpen, setSearchOpen } = useStore();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 4);
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q)
    );
  }, [products, query]);

  if (!searchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
        onClick={() => setSearchOpen(false)}
      />
      <div className="relative w-full max-w-2xl bg-[#FAF9F6] rounded-3xl shadow-2xl border border-black/10 overflow-hidden">
        <div className="p-4 sm:p-5 bg-white border-b border-black/10 flex items-center gap-3">
          <Search className="w-5 h-5 text-[#B87333] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Honeycomb Kadai, Triply Tawa, Super Cuker, Combos..."
            className="flex-1 text-sm sm:text-base font-medium bg-transparent focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs font-semibold text-[#5C5B57] hover:text-[#141414]"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="p-2 rounded-full hover:bg-black/5"
            aria-label="Close search"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 max-h-[70vh] overflow-y-auto space-y-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#5C5B57] mb-2.5">
              Popular Searches
            </p>
            <div className="flex flex-wrap gap-2">
              {TRENDING_TERMS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="px-3 py-1.5 rounded-full bg-white border border-black/10 text-xs font-semibold hover:border-[#B87333] hover:text-[#965A22] transition"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#5C5B57] mb-3">
              {query ? `Matching Cookware (${results.length})` : 'Featured Products'}
            </p>
            {results.length === 0 ? (
              <p className="text-sm text-[#5C5B57] py-6 text-center">
                No products found for "{query}". Try searching "Kadai" or "Triply".
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {results.map((product) => (
                  <Link
                    key={product.id}
                    to={`/product/${product.slug}`}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center gap-3 p-2.5 rounded-2xl bg-white border border-black/8 hover:border-[#B87333] transition"
                  >
                    <img
                      src={product.images[0]}
                      alt={product.shortName}
                      className="w-16 h-16 rounded-xl object-cover bg-[#F3F1EC]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold truncate">{product.shortName}</p>
                      <p className="text-xs text-[#5C5B57] truncate">{product.material}</p>
                      <p className="text-sm font-extrabold text-[#965A22] mt-0.5">
                        {formatINR(product.variants[0].price)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-black/10 flex justify-end">
            <Link
              to="/shop"
              onClick={() => setSearchOpen(false)}
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#141414] hover:text-[#B87333]"
            >
              <span>View Full Catalog</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
