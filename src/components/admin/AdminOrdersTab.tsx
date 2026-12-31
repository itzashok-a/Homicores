import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileText,
  Package,
  Search,
  Truck,
} from 'lucide-react';
import { formatINR } from '../../data/catalog';
import { openOrderInvoice } from '../../lib/invoicePrint';
import type { OrderRecord, Product } from '../../types/store';
import type { SiteConfig } from '../../types/siteConfig';
import type { OrdersFilterPreset } from './AdminHomeTab';

const ORDER_STATUSES: OrderRecord['status'][] = [
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

interface AdminOrdersTabProps {
  orders: OrderRecord[];
  products: Product[];
  brand: SiteConfig['brand'];
  statusTab: OrdersFilterPreset;
  setStatusTab: (tab: OrdersFilterPreset) => void;
  updateOrderStatus: (orderId: string, status: OrderRecord['status']) => void;
  updateOrderTracking: (
    orderId: string,
    tracking: { courierName: string; trackingNumber: string; trackingUrl: string }
  ) => void;
  scheduleShiprocketPickup: (
    orderId: string,
    forceManual?: boolean
  ) => Promise<{ ok: boolean; message?: string; skipped?: boolean }>;
}

export const AdminOrdersTab: React.FC<AdminOrdersTabProps> = ({
  orders,
  products,
  brand,
  statusTab,
  setStatusTab,
  updateOrderStatus,
  updateOrderTracking,
  scheduleShiprocketPickup,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'prepaid' | 'cod'>('all');
  const [expandedTrackingId, setExpandedTrackingId] = useState<string | null>(null);
  const [dispatchingOrderId, setDispatchingOrderId] = useState<string | null>(null);
  const [trackingDrafts, setTrackingDrafts] = useState<
    Record<string, { courierName: string; trackingNumber: string; trackingUrl: string }>
  >({});

  const counts = useMemo(
    () => ({
      Pending: orders.filter((o) => o.status === 'Confirmed').length,
      'Ready to Ship': orders.filter((o) => o.status === 'Packed').length,
      Shipped: orders.filter(
        (o) => o.status === 'Shipped' || o.status === 'Out for Delivery'
      ).length,
      Delivered: orders.filter((o) => o.status === 'Delivered').length,
      All: orders.length,
    }),
    [orders]
  );

  const visibleOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusTab === 'Pending' && o.status !== 'Confirmed') return false;
      if (statusTab === 'Ready to Ship' && o.status !== 'Packed') return false;
      if (
        statusTab === 'Shipped' &&
        o.status !== 'Shipped' &&
        o.status !== 'Out for Delivery'
      ) {
        return false;
      }
      if (statusTab === 'Delivered' && o.status !== 'Delivered') return false;

      if (paymentFilter === 'cod' && !o.paymentMethod.includes('COD')) return false;
      if (paymentFilter === 'prepaid' && o.paymentMethod.includes('COD')) return false;

      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.customer.phone.toLowerCase().includes(q) ||
        o.customer.city.toLowerCase().includes(q) ||
        o.items.some((it) => it.name.toLowerCase().includes(q))
      );
    });
  }, [orders, paymentFilter, searchQuery, statusTab]);

  const getTrackingDraft = (o: OrderRecord) =>
    trackingDrafts[o.id] || {
      courierName: o.courierName || '',
      trackingNumber: o.trackingNumber || '',
      trackingUrl: o.trackingUrl || '',
    };

  const handleManualPickup = async (orderId: string) => {
    setDispatchingOrderId(orderId);
    const res = await scheduleShiprocketPickup(orderId, true);
    setDispatchingOrderId(null);
    if (res.ok) {
      setTrackingDrafts((prev) => {
        if (!(orderId in prev)) return prev;
        const copy = { ...prev };
        delete copy[orderId];
        return copy;
      });
    }
  };

  const downloadCsv = () => {
    const headers = [
      'Order ID',
      'Date',
      'Status',
      'Customer Name',
      'Phone',
      'City',
      'Pincode',
      'Items',
      'Total INR',
      'Payment Method',
      'Courier',
      'AWB Tracking',
    ];
    const escape = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = visibleOrders.map((o) =>
      [
        o.id,
        o.createdAt,
        o.status,
        o.customer.fullName,
        o.customer.phone,
        o.customer.city,
        o.customer.pincode,
        o.items.map((it) => `${it.name} (${it.variantLabel}) x${it.quantity}`).join('; '),
        o.total,
        o.paymentMethod,
        o.courierName || '',
        o.trackingNumber || '',
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `homicores-orders-${statusTab.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const findProductImage = (productId: string) =>
    products.find((p) => p.id === productId)?.images[0] || '/images/prod-honeycomb-kadai.webp';

  return (
    <div className="space-y-4">
      {/* Header + Download CSV */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-[#171717]">Orders</h2>
        <button
          type="button"
          onClick={downloadCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] text-white text-xs font-semibold transition shadow-xs"
        >
          <Download className="w-4 h-4" />
          <span>Download Orders CSV</span>
        </button>
      </div>

      {/* Dispatch Health Banner */}
      <div className="bg-white rounded-xl border border-neutral-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#171717]">
              Dispatch Health &amp; Courier Fulfillment
            </p>
            <p className="text-xs text-neutral-500">
              Accept pending orders to move them to Ready to Ship and trigger automatic Shiprocket
              AWB pickup.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setStatusTab('Pending')}
          className="px-4 py-2 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] text-white text-xs font-semibold transition"
        >
          View Pending ({counts.Pending})
        </button>
      </div>

      {/* Meesho Status Tabs Container */}
      <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
        <div className="px-4 border-b border-neutral-200 flex items-center gap-6 overflow-x-auto no-scrollbar">
          {(['Pending', 'Ready to Ship', 'Shipped', 'Delivered', 'All'] as OrdersFilterPreset[]).map(
            (tab) => {
              const active = statusTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusTab(tab)}
                  className={`py-3.5 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap transition ${
                    active
                      ? 'border-[#4338CA] text-[#4338CA]'
                      : 'border-transparent text-neutral-600 hover:text-[#171717]'
                  }`}
                >
                  {tab} ({counts[tab]})
                </button>
              );
            }
          )}
        </div>

        {/* Filter Bar */}
        <div className="p-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-3 bg-[#FAFAFB]">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-neutral-500">Filter by:</span>
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as typeof paymentFilter)}
              className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white font-medium text-neutral-700"
            >
              <option value="all">All Payment Modes</option>
              <option value="prepaid">Prepaid (Razorpay)</option>
              <option value="cod">Cash on Delivery (COD)</option>
            </select>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Order ID, customer, product..."
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs focus:outline-none focus:border-[#4338CA]"
            />
          </div>
        </div>

        {/* Orders Table */}
        {visibleOrders.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-2">
            <Package className="w-10 h-10 text-neutral-300 mx-auto" />
            <p className="text-sm font-bold text-neutral-700">No orders in {statusTab}</p>
            <p className="text-xs text-neutral-500">
              Customer orders matching this tab will show up here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-[#F8F9FB] border-b border-neutral-200 text-neutral-500 font-semibold">
                  <th className="py-3 px-4">Product Details</th>
                  <th className="py-3 px-3">Order &amp; Customer</th>
                  <th className="py-3 px-3">Qty &amp; Amount</th>
                  <th className="py-3 px-3">Status / AWB</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {visibleOrders.map((o) => {
                  const firstItem = o.items[0];
                  const totalQty = o.items.reduce((sum, it) => sum + it.quantity, 0);
                  const trackingOpen = expandedTrackingId === o.id;
                  return (
                    <React.Fragment key={o.id}>
                      <tr className="hover:bg-neutral-50/80 align-top">
                        <td className="py-3.5 px-4 max-w-[280px]">
                          <div className="flex items-start gap-3">
                            {firstItem && (
                              <img
                                src={findProductImage(firstItem.productId)}
                                alt={firstItem.name}
                                className="w-12 h-12 rounded-lg object-cover border border-neutral-200 bg-[#FAFAFA] shrink-0"
                              />
                            )}
                            <div className="space-y-1 min-w-0">
                              <p className="font-semibold text-[#171717] line-clamp-2">
                                {firstItem?.name || 'Cookware Order'}
                                {o.items.length > 1 ? ` +${o.items.length - 1} more` : ''}
                              </p>
                              <p className="text-[11px] text-neutral-500">
                                Order ID: <span className="font-mono text-[#171717]">{o.id}</span>
                              </p>
                              <p className="text-[11px] text-neutral-500">
                                {firstItem?.variantLabel} · {o.createdAt}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 max-w-[220px]">
                          <p className="font-bold text-[#171717]">{o.customer.fullName}</p>
                          <p className="text-neutral-600">{o.customer.phone}</p>
                          <p className="text-[11px] text-neutral-500 line-clamp-2 mt-0.5">
                            {o.customer.city}, {o.customer.state} - {o.customer.pincode}
                          </p>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <p className="font-bold text-sm text-[#171717]">{formatINR(o.total)}</p>
                          <p className="text-[11px] text-neutral-600">Qty: {totalQty}</p>
                          <span
                            className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                              o.paymentMethod.includes('COD')
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {o.paymentMethod.includes('COD') ? 'COD' : 'Prepaid'}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap space-y-1.5">
                          <select
                            value={o.status}
                            onChange={(e) =>
                              updateOrderStatus(o.id, e.target.value as OrderRecord['status'])
                            }
                            className="block px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-[#171717]"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                          {o.trackingNumber ? (
                            <p className="text-[11px] font-mono text-emerald-700">
                              AWB: {o.trackingNumber}
                            </p>
                          ) : o.pickupStatus ? (
                            <p className="text-[11px] text-amber-700 font-semibold">
                              Pickup: {o.pickupStatus}
                            </p>
                          ) : null}
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex flex-col gap-1.5 w-36">
                            {o.status === 'Confirmed' && (
                              <button
                                type="button"
                                onClick={() => updateOrderStatus(o.id, 'Packed')}
                                className="w-full py-1.5 px-3 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 transition"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Accept &amp; Pack</span>
                              </button>
                            )}

                            {o.status === 'Packed' && o.pickupStatus !== 'Scheduled' && (
                              <button
                                type="button"
                                disabled={dispatchingOrderId === o.id}
                                onClick={() => void handleManualPickup(o.id)}
                                className="w-full py-1.5 px-3 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 transition"
                              >
                                <Truck className="w-3.5 h-3.5" />
                                <span>
                                  {dispatchingOrderId === o.id ? 'Booking...' : 'Auto Pickup'}
                                </span>
                              </button>
                            )}

                            {o.labelUrl && (
                              <a
                                href={o.labelUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="w-full py-1.5 px-3 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-[#171717] text-xs font-semibold inline-flex items-center justify-center gap-1"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Label</span>
                              </a>
                            )}

                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => openOrderInvoice(o, brand)}
                                className="flex-1 py-1.5 px-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-[#171717] text-[11px] font-semibold inline-flex items-center justify-center gap-1"
                              >
                                <FileText className="w-3 h-3" />
                                <span>Invoice</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedTrackingId((id) => (id === o.id ? null : o.id))
                                }
                                className="py-1.5 px-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-[#171717] text-[11px] font-semibold inline-flex items-center justify-center"
                                title="Edit AWB / Courier Tracking"
                              >
                                {trackingOpen ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>

                      {trackingOpen && (
                        <tr className="bg-[#F8F9FC]">
                          <td colSpan={5} className="px-4 py-3">
                            <div className="grid sm:grid-cols-12 gap-2 items-center">
                              <div className="sm:col-span-3">
                                <input
                                  type="text"
                                  value={getTrackingDraft(o).courierName}
                                  onChange={(e) =>
                                    setTrackingDrafts((prev) => ({
                                      ...prev,
                                      [o.id]: {
                                        ...getTrackingDraft(o),
                                        courierName: e.target.value,
                                      },
                                    }))
                                  }
                                  placeholder="Courier (Delhivery / Shiprocket)"
                                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs"
                                />
                              </div>
                              <div className="sm:col-span-3">
                                <input
                                  type="text"
                                  value={getTrackingDraft(o).trackingNumber}
                                  onChange={(e) =>
                                    setTrackingDrafts((prev) => ({
                                      ...prev,
                                      [o.id]: {
                                        ...getTrackingDraft(o),
                                        trackingNumber: e.target.value,
                                      },
                                    }))
                                  }
                                  placeholder="AWB / Tracking No."
                                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-mono"
                                />
                              </div>
                              <div className="sm:col-span-4">
                                <input
                                  type="url"
                                  value={getTrackingDraft(o).trackingUrl}
                                  onChange={(e) =>
                                    setTrackingDrafts((prev) => ({
                                      ...prev,
                                      [o.id]: {
                                        ...getTrackingDraft(o),
                                        trackingUrl: e.target.value,
                                      },
                                    }))
                                  }
                                  placeholder="Tracking link (https://...)"
                                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs"
                                />
                              </div>
                              <div className="sm:col-span-2">
                                <button
                                  type="button"
                                  onClick={() => updateOrderTracking(o.id, getTrackingDraft(o))}
                                  className="w-full py-1.5 px-3 rounded-lg bg-[#171717] hover:bg-neutral-800 text-white text-xs font-semibold"
                                >
                                  Save AWB
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
