import React from 'react';
import { Layers, Lightbulb, Plus, RefreshCw, Sparkles } from 'lucide-react';
import type { CategoryInfo, Product } from '../../types/store';

interface AdminCatalogUploadTabProps {
  products: Product[];
  categories: CategoryInfo[];
  onOpenNewProduct: () => void;
  onSeedDemoProducts: () => Promise<number>;
  onSyncAll: () => void;
  onOpenCategories: () => void;
  onOpenInventory: () => void;
}

export const AdminCatalogUploadTab: React.FC<AdminCatalogUploadTabProps> = ({
  products,
  categories,
  onOpenNewProduct,
  onSeedDemoProducts,
  onSyncAll,
  onOpenCategories,
  onOpenInventory,
}) => {
  const totalVariants = products.reduce((sum, p) => sum + p.variants.length, 0);

  return (
    <div className="space-y-5">
      {/* Header + Action Buttons matching Meesho Upload Catalog */}
      <div className="space-y-3">
        <div>
          <h2 className="text-xl font-bold text-[#171717]">Upload Catalog</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Add single cookware items, fill empty categories with sample catalogs, or sync live to
            Supabase Cloud.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenNewProduct}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] text-white text-xs font-semibold transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Single Catalog</span>
          </button>

          <button
            type="button"
            onClick={() => void onSeedDemoProducts()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#4338CA] text-[#4338CA] bg-white hover:bg-indigo-50 text-xs font-semibold transition"
          >
            <Sparkles className="w-4 h-4" />
            <span>Fill All Categories (Demo Catalog)</span>
          </button>

          <button
            type="button"
            onClick={onSyncAll}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-[#171717] text-xs font-semibold transition"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Sync to Cloud DB</span>
          </button>
        </div>
      </div>

      {/* Overview Stats Strip */}
      <div className="bg-white rounded-xl border border-neutral-200 p-5 space-y-4">
        <p className="text-sm font-bold text-[#171717]">Overview</p>
        <div className="grid sm:grid-cols-3 border border-neutral-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-neutral-200">
          <div className="p-4">
            <p className="text-xs text-neutral-500">Live Catalog Products</p>
            <p className="text-2xl font-bold text-[#171717] mt-1">{products.length}</p>
          </div>
          <div className="p-4">
            <p className="text-xs text-neutral-500">Active Categories</p>
            <p className="text-2xl font-bold text-[#171717] mt-1">{categories.length}</p>
          </div>
          <div className="p-4">
            <p className="text-xs text-neutral-500">Total Variants / Sizes</p>
            <p className="text-2xl font-bold text-[#171717] mt-1">{totalVariants}</p>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2.5 text-xs text-amber-900">
          <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            Tip: Use square 1:1 studio cookware photos and clear sizes (e.g. 24 cm / 3.0 L) so
            customers compare easily. Click <strong>Fill All Categories</strong> anytime after creating
            a new category.
          </span>
        </div>
      </div>

      {/* Category Catalog Breakdown Table */}
      <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
        <div className="p-4 border-b border-neutral-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#4338CA]" />
            <h3 className="text-sm font-bold text-[#171717]">Category Catalog Status</h3>
          </div>
          <button
            type="button"
            onClick={onOpenCategories}
            className="text-xs font-semibold text-[#4338CA] hover:underline"
          >
            Add / Edit Categories →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-[#F8F9FB] border-b border-neutral-200 text-neutral-500 font-semibold">
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-3">Slug</th>
                <th className="py-3 px-3">Products Count</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {categories.map((cat) => {
                const count = products.filter((p) => p.category === cat.slug).length;
                return (
                  <tr key={cat.slug} className="hover:bg-neutral-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={cat.image || '/images/prod-honeycomb-kadai.webp'}
                          alt={cat.name}
                          className="w-10 h-10 rounded-lg object-cover border border-neutral-200 shrink-0"
                        />
                        <div>
                          <p className="font-bold text-[#171717]">{cat.name}</p>
                          <p className="text-[11px] text-neutral-500">{cat.tagline}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-neutral-600">{cat.slug}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                          count > 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {count} {count === 1 ? 'Product' : 'Products'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={onOpenInventory}
                        className="text-xs font-semibold text-[#4338CA] hover:underline"
                      >
                        Manage Stock
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
