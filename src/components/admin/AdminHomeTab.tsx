import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  Clock,
  Layers,
  Lock,
  MessageSquare,
  PackageCheck,
  Paintbrush,
  RefreshCw,
  ShoppingBag,
  Tag,
  TrendingUp,
  Unlock,
} from 'lucide-react';
import { formatINR } from '../../data/catalog';
import type { CategoryInfo, CouponRule, InquiryRecord, OrderRecord, Product } from '../../types/store';
import type { VaultStatus } from './SettingsVaultSection';

export type OrdersFilterPreset = 'Pending' | 'Ready to Ship' | 'Shipped' | 'Delivered' | 'All';

interface AdminHomeTabProps {
  brandName: string;
  orders: OrderRecord[];
  products: Product[];
  categories: CategoryInfo[];
  inquiries: InquiryRecord[];
  coupons: CouponRule[];
  vaultStatus: VaultStatus;
  cloudStatus: 'idle' | 'syncing' | 'synced' | 'error';
  onGoToOrders: (preset: OrdersFilterPreset) => void;
  onGoToTab: (
    tab:
      | 'overview'
      | 'orders'
      | 'products'
      | 'catalog-upload'
      | 'categories'
      | 'customizer'
      | 'coupons'
      | 'inquiries'
      | 'settings'
  ) => void;
  onSyncAll: () => void;
}

export const AdminHomeTab: React.FC<AdminHomeTabProps> = ({
  brandName,
  orders,
  products,
  categories,
  inquiries,
  coupons,
  vaultStatus,
  cloudStatus,
  onGoToOrders,
  onGoToTab,
  onSyncAll,
}) => {
  const pendingCount = useMemo(
    () => orders.filter((o) => o.status === 'Confirmed').length,
    [orders]
  );
  const readyToShipCount = useMemo(
    () => orders.filter((o) => o.status === 'Packed').length,
    [orders]
  );
  const openTickets = useMemo(
    () => inquiries.filter((i) => i.status === 'Open').length,
    [inquiries]
  );
  const totalRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + o.total, 0),
    [orders]
  );
  const avgOrderValue = orders.length > 0 ? Math.round(totalRevenue / orders.length) : 0;
  const emptyCategories = useMemo(
    () => categories.filter((c) => !products.some((p) => p.category === c.slug)).length,
    [categories, products]
  );

  // Build 7-day daily bucket chart points from order timestamps (or crisp baseline if 0 orders)
  const [todayMs] = useState(() => Date.now());
  const chartPoints = useMemo(() => {
    const days: Array<{ label: string; amount: number; count: number }> = [];
    const now = new Date(todayMs);
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      days.push({ label, amount: 0, count: 0 });
    }
    for (const o of orders) {
      const parsed = new Date(o.createdAt);
      const label = Number.isNaN(parsed.getTime())
        ? days[days.length - 1].label
        : parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      const bucket = days.find((b) => b.label === label) || days[days.length - 1];
      bucket.amount += o.total;
      bucket.count += 1;
    }
    return days;
  }, [orders, todayMs]);

  const maxChartVal = Math.max(1000, ...chartPoints.map((p) => p.amount));
  const svgWidth = 520;
  const svgHeight = 160;
  const padX = 24;
  const padY = 18;
  const innerW = svgWidth - padX * 2;
  const innerH = svgHeight - padY * 2;

  const polylinePts = chartPoints
    .map((pt, idx) => {
      const x = padX + (idx / Math.max(1, chartPoints.length - 1)) * innerW;
      const y = padY + innerH - (pt.amount / maxChartVal) * innerH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const areaPts = `${padX},${padY + innerH} ${polylinePts} ${padX + innerW},${padY + innerH}`;

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-[#171717]">
          Welcome back, {brandName}
        </h2>
        <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
          Manage and grow your store operations with {brandName} Hub
        </p>
      </div>

      {/* Meesho-style "To do list" Quick Action Row */}
      <div className="bg-white rounded-xl border border-neutral-200 p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[#171717]">
          <Clock className="w-4 h-4 text-[#4338CA]" />
          <span>To do list</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onGoToOrders('Pending')}
            className="text-left p-4 rounded-xl border border-neutral-200 hover:border-[#4338CA] hover:bg-indigo-50/30 transition flex items-center gap-3.5 group"
          >
            <span className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-neutral-600 leading-snug">Pending Orders</p>
              <p className="text-xl font-bold text-[#4338CA] inline-flex items-center gap-1 mt-0.5">
                <span>{pendingCount}</span>
                <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onGoToOrders('Ready to Ship')}
            className="text-left p-4 rounded-xl border border-neutral-200 hover:border-[#4338CA] hover:bg-indigo-50/30 transition flex items-center gap-3.5 group"
          >
            <span className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-200 text-[#4338CA] flex items-center justify-center shrink-0">
              <PackageCheck className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-neutral-600 leading-snug">Ready to Ship</p>
              <p className="text-xl font-bold text-[#4338CA] inline-flex items-center gap-1 mt-0.5">
                <span>{readyToShipCount}</span>
                <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onGoToTab('products')}
            className="text-left p-4 rounded-xl border border-neutral-200 hover:border-[#4338CA] hover:bg-indigo-50/30 transition flex items-center gap-3.5 group"
          >
            <span className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-neutral-600 leading-snug">Live Catalog</p>
              <p className="text-xl font-bold text-[#4338CA] inline-flex items-center gap-1 mt-0.5">
                <span>{products.length}</span>
                <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onGoToTab('inquiries')}
            className="text-left p-4 rounded-xl border border-neutral-200 hover:border-[#4338CA] hover:bg-indigo-50/30 transition flex items-center gap-3.5 group"
          >
            <span className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200 text-[#E11D48] flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-neutral-600 leading-snug">Open Tickets</p>
              <p className="text-xl font-bold text-[#4338CA] inline-flex items-center gap-1 mt-0.5">
                <span>{openTickets}</span>
                <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Lower Split: Business Insights Chart + Important Announcements */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Business Insights */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-neutral-200 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#4338CA]" />
              <h3 className="text-sm font-bold text-[#171717]">Business Insights</h3>
            </div>
            <span className="text-xs font-semibold text-[#4338CA] bg-indigo-50 px-3 py-1 rounded-full">
              Daily Overview (Last 7 Days)
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-[#F8F9FC] border border-neutral-200/80">
              <p className="text-[11px] font-semibold text-neutral-500">Gross Sales</p>
              <p className="text-base sm:text-lg font-bold text-[#171717] mt-0.5">
                {formatINR(totalRevenue)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F8F9FC] border border-neutral-200/80">
              <p className="text-[11px] font-semibold text-neutral-500">Total Orders</p>
              <p className="text-base sm:text-lg font-bold text-[#171717] mt-0.5">
                {orders.length}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F8F9FC] border border-neutral-200/80">
              <p className="text-[11px] font-semibold text-neutral-500">Avg Order Value</p>
              <p className="text-base sm:text-lg font-bold text-[#171717] mt-0.5">
                {formatINR(avgOrderValue)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F8F9FC] border border-neutral-200/80">
              <p className="text-[11px] font-semibold text-neutral-500">Categories Active</p>
              <p className="text-base sm:text-lg font-bold text-[#171717] mt-0.5">
                {categories.length - emptyCategories} / {categories.length}
              </p>
            </div>
          </div>

          {/* Clean Lightweight Sales Area Chart */}
          <div className="rounded-xl border border-neutral-200/80 p-3 bg-[#FCFDFF]">
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight + 24}`} className="w-full h-44 overflow-visible">
              <defs>
                <linearGradient id="hcInsightGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4338CA" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#4338CA" stopOpacity="0.01" />
                </linearGradient>
              </defs>
              {[0, 0.5, 1].map((step) => {
                const y = padY + innerH - step * innerH;
                return (
                  <line
                    key={step}
                    x1={padX}
                    x2={svgWidth - padX}
                    y1={y}
                    y2={y}
                    stroke="#E5E7EB"
                    strokeDasharray="3 3"
                  />
                );
              })}
              <polygon points={areaPts} fill="url(#hcInsightGrad)" />
              <polyline
                fill="none"
                stroke="#4338CA"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={polylinePts}
              />
              {chartPoints.map((pt, idx) => {
                const x = padX + (idx / Math.max(1, chartPoints.length - 1)) * innerW;
                const y = padY + innerH - (pt.amount / maxChartVal) * innerH;
                return (
                  <g key={pt.label}>
                    <circle cx={x} cy={y} r="4" fill="#FFFFFF" stroke="#4338CA" strokeWidth="2.2" />
                    <text
                      x={x}
                      y={svgHeight + 14}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#6B7280"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Important Announcements / Shortcuts */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-neutral-200 p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#171717]">Important Controls</h3>

          <button
            type="button"
            onClick={() => onGoToTab('customizer')}
            className="w-full text-left p-3 rounded-xl border border-neutral-200 hover:border-[#4338CA] transition flex items-center gap-3"
          >
            <span className="w-9 h-9 rounded-lg bg-indigo-50 text-[#4338CA] flex items-center justify-center shrink-0">
              <Paintbrush className="w-4 h-4" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#171717] truncate">Visual Website Customizer</p>
              <p className="text-[11px] text-neutral-500 truncate">
                Click any homepage banner or text to edit live
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onGoToTab('settings')}
            className="w-full text-left p-3 rounded-xl border border-neutral-200 hover:border-[#4338CA] transition flex items-center gap-3"
          >
            <span
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                vaultStatus === 'unlocked'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-[#E11D48]'
              }`}
            >
              {vaultStatus === 'unlocked' ? (
                <Unlock className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#171717] truncate">
                Payments &amp; Settings ({vaultStatus === 'locked' ? 'Locked' : vaultStatus === 'unlocked' ? 'Unlocked' : 'Setup'})
              </p>
              <p className="text-[11px] text-neutral-500 truncate">
                Razorpay, Shiprocket, Resend Email &amp; Reset
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onGoToTab('coupons')}
            className="w-full text-left p-3 rounded-xl border border-neutral-200 hover:border-[#4338CA] transition flex items-center gap-3"
          >
            <span className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Tag className="w-4 h-4" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#171717] truncate">
                Active Promo Coupons ({coupons.filter((c) => c.active).length})
              </p>
              <p className="text-[11px] text-neutral-500 truncate">
                Create or pause discount codes anytime
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onSyncAll}
            className="w-full text-left p-3 rounded-xl border border-neutral-200 hover:border-[#4338CA] transition flex items-center gap-3"
          >
            <span className="w-9 h-9 rounded-lg bg-neutral-100 text-[#171717] flex items-center justify-center shrink-0">
              <RefreshCw className={`w-4 h-4 ${cloudStatus === 'syncing' ? 'animate-spin' : ''}`} />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#171717] truncate">Sync Storefront to Cloud</p>
              <p className="text-[11px] text-neutral-500 truncate">
                Push {products.length} products &amp; categories to Supabase
              </p>
            </div>
            <Layers className="w-4 h-4 text-neutral-400 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};
