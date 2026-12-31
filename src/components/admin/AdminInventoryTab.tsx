import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import { formatINR, getDiscountPercent } from '../../data/catalog';
import type { CategoryInfo, Product } from '../../types/store';

interface AdminInventoryTabProps {
  products: Product[];
  categories: CategoryInfo[];
  onOpenNewProduct: () => void;
  onEditProduct: (product: Product) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onSeedDemoProducts: () => Promise<number>;
}

export const AdminInventoryTab: React.FC<AdminInventoryTabProps> = ({
  products,
  categories,
  onOpenNewProduct,
  onEditProduct,
  onUpdateProduct,
  onDeleteProduct,
  onSeedDemoProducts,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [collectionTab, setCollectionTab] = useState<
    'all' | 'honeycomb' | 'triply' | 'super-cuker' | 'super-combos'
  >('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedProductId, setSelectedProductId] = useState<string>(
    () => products[0]?.id || ''
  );
  const [priceDrafts, setPriceDrafts] = useState<
    Record<string, { price: string; mrp: string }>
  >({});

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (collectionTab !== 'all' && p.collection !== collectionTab) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.shortName.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(q))
      );
    });
  }, [categoryFilter, collectionTab, products, searchQuery]);

  const activeProduct = useMemo(() => {
    return (
      filteredProducts.find((p) => p.id === selectedProductId) ||
      filteredProducts[0] ||
      null
    );
  }, [filteredProducts, selectedProductId]);

  const getDraft = (productId: string, variantId: string, price: number, mrp: number) => {
    const key = `${productId}:${variantId}`;
    return (
      priceDrafts[key] || {
        price: String(price),
        mrp: String(mrp),
      }
    );
  };

  const handleQuickSaveVariantPrice = (product: Product, variantId: string) => {
    const target = product.variants.find((v) => v.id === variantId);
    if (!target) return;
    const key = `${product.id}:${variantId}`;
    const draft = priceDrafts[key];
    if (!draft) return;
    const nextPrice = Math.max(100, Number(draft.price) || target.price);
    const nextMrp = Math.max(nextPrice, Number(draft.mrp) || target.mrp);
    onUpdateProduct({
      ...product,
      variants: product.variants.map((v) =>
        v.id === variantId ? { ...v, price: nextPrice, mrp: nextMrp } : v
      ),
    });
    setPriceDrafts((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  return (
    <div className="space-y-4">
      {/* Header Row matching Meesho Inventory */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-[#171717]">Inventory</h2>
        <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Name, Category or SKU"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-neutral-300 bg-white text-xs focus:outline-none focus:border-[#4338CA]"
            />
          </div>
          <button
            type="button"
            onClick={onOpenNewProduct}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] text-white text-xs font-semibold transition"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Catalog Upload</span>
          </button>
        </div>
      </div>

      {/* Main White Shell */}
      <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
        {/* Collection Filter Tabs */}
        <div className="px-4 border-b border-neutral-200 flex items-center gap-6 overflow-x-auto no-scrollbar">
          {(
            [
              ['all', `All (${products.length})`],
              [
                'honeycomb',
                `Honeycomb (${products.filter((p) => p.collection === 'honeycomb').length})`,
              ],
              [
                'triply',
                `Triply Steel (${products.filter((p) => p.collection === 'triply').length})`,
              ],
              [
                'super-cuker',
                `Super Cuker™ (${products.filter((p) => p.collection === 'super-cuker').length})`,
              ],
              [
                'super-combos',
                `Combos (${products.filter((p) => p.collection === 'super-combos').length})`,
              ],
            ] as const
          ).map(([key, label]) => {
            const active = collectionTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setCollectionTab(key)}
                className={`py-3.5 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap transition ${
                  active
                    ? 'border-[#4338CA] text-[#4338CA]'
                    : 'border-transparent text-neutral-600 hover:text-[#171717]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Category Filter & Demo Seed Strip */}
        <div className="p-3.5 sm:px-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-3 bg-[#FAFAFB]">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-neutral-500">Filter by:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white font-medium text-neutral-700"
            >
              <option value="all">Select Category (All)</option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void onSeedDemoProducts()}
              className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold text-[#171717]"
            >
              Fill All Categories (Demo)
            </button>
            <button
              type="button"
              onClick={onOpenNewProduct}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#171717] text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add Product
            </button>
          </div>
        </div>

        {/* Master-Detail Split Grid (Meesho Inventory Pattern) */}
        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-500">
            No products match your search or filter.
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 min-h-[520px]">
            {/* Left Catalog Column */}
            <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-neutral-200 max-h-[600px] overflow-y-auto divide-y divide-neutral-200">
              <div className="px-4 py-2.5 bg-[#F8F9FB] text-xs font-bold text-neutral-600 sticky top-0 border-b border-neutral-200">
                Catalog ({filteredProducts.length})
              </div>
              {filteredProducts.map((p) => {
                const selected = activeProduct?.id === p.id;
                const firstVar = p.variants[0];
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedProductId(p.id)}
                    className={`w-full text-left p-3.5 flex items-start gap-3 transition border-l-4 ${
                      selected
                        ? 'border-[#4338CA] bg-indigo-50/50'
                        : 'border-transparent hover:bg-neutral-50'
                    }`}
                  >
                    <img
                      src={p.images[0]}
                      alt={p.shortName}
                      className="w-14 h-14 rounded-lg object-cover border border-neutral-200 bg-[#FAFAFA] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#171717] line-clamp-2">
                        {p.shortName}
                      </p>
                      <p className="text-[11px] text-neutral-500 mt-0.5 truncate">
                        Category: {p.categoryLabel}
                      </p>
                      <p className="text-[11px] font-semibold text-[#4338CA] mt-0.5">
                        {formatINR(firstVar?.price || 0)} · {p.variants.length} variant(s)
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Selected Product & Variants Editor */}
            <div className="lg:col-span-8 p-4 sm:p-5 space-y-4">
              {activeProduct && (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-neutral-200">
                    <div>
                      <h3 className="text-base font-bold text-[#171717]">{activeProduct.name}</h3>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Category: <strong className="text-neutral-700">{activeProduct.categoryLabel}</strong> ·
                        Material: <strong className="text-neutral-700">{activeProduct.material}</strong> ·
                        Warranty: {activeProduct.warrantyYears} Yrs
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditProduct(activeProduct)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit Full Details</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProduct(activeProduct.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-[#E11D48] text-xs font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  {/* Variants Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="bg-[#F8F9FB] border-b border-neutral-200 text-neutral-500 font-semibold">
                          <th className="py-2.5 px-3">SKU &amp; Variation</th>
                          <th className="py-2.5 px-3">Selling Price (₹)</th>
                          <th className="py-2.5 px-3">MRP (₹)</th>
                          <th className="py-2.5 px-3">Offer</th>
                          <th className="py-2.5 px-3 text-right">Quick Save</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200">
                        {activeProduct.variants.map((v) => {
                          const key = `${activeProduct.id}:${v.id}`;
                          const draft = getDraft(activeProduct.id, v.id, v.price, v.mrp);
                          const isDirty = Boolean(priceDrafts[key]);
                          const disc = getDiscountPercent(
                            Number(draft.price) || v.price,
                            Number(draft.mrp) || v.mrp
                          );
                          return (
                            <tr key={v.id} className="hover:bg-neutral-50/70">
                              <td className="py-3 px-3">
                                <div className="flex items-center gap-2.5">
                                  <img
                                    src={activeProduct.images[0]}
                                    alt={v.label}
                                    className="w-10 h-10 rounded-lg object-cover border border-neutral-200 shrink-0"
                                  />
                                  <div>
                                    <p className="font-bold text-[#171717]">{v.label}</p>
                                    <p className="text-[11px] font-mono text-neutral-500">
                                      {v.sku} · {v.weight}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-3">
                                <input
                                  type="number"
                                  min={100}
                                  value={draft.price}
                                  onChange={(e) =>
                                    setPriceDrafts((prev) => ({
                                      ...prev,
                                      [key]: { ...draft, price: e.target.value },
                                    }))
                                  }
                                  className="w-24 px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white font-bold text-[#171717]"
                                />
                              </td>
                              <td className="py-3 px-3">
                                <input
                                  type="number"
                                  min={100}
                                  value={draft.mrp}
                                  onChange={(e) =>
                                    setPriceDrafts((prev) => ({
                                      ...prev,
                                      [key]: { ...draft, mrp: e.target.value },
                                    }))
                                  }
                                  className="w-24 px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white text-neutral-600"
                                />
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                                  {disc}% OFF
                                </span>
                              </td>
                              <td className="py-3 px-3 text-right whitespace-nowrap">
                                {isDirty ? (
                                  <button
                                    type="button"
                                    onClick={() => handleQuickSaveVariantPrice(activeProduct, v.id)}
                                    className="px-3 py-1.5 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] text-white text-xs font-semibold"
                                  >
                                    Update Price
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onEditProduct(activeProduct)}
                                    className="px-3 py-1.5 rounded-lg border border-neutral-300 hover:bg-neutral-100 text-xs font-semibold text-neutral-700"
                                  >
                                    Edit
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
