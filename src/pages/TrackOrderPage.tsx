import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ExternalLink, FileText, PackageCheck, Search, Truck } from 'lucide-react';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { supabase } from '../lib/supabase';
import { openOrderInvoice } from '../lib/invoicePrint';
import type { OrderRecord } from '../types/store';

const STAGES = ['Confirmed', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered'] as const;

const STATUS_BADGE: Record<OrderRecord['status'], string> = {
  Confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
  Packed: 'bg-amber-50 text-amber-800 border-amber-200',
  Shipped: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Out for Delivery': 'bg-purple-50 text-purple-700 border-purple-200',
  Delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

type TrackedOrder = Pick<
  OrderRecord,
  | 'id'
  | 'createdAt'
  | 'status'
  | 'estimatedDelivery'
  | 'items'
  | 'total'
  | 'courierName'
  | 'trackingNumber'
  | 'trackingUrl'
>;

export const TrackOrderPage: React.FC = () => {
  const { orders, customerOrders, user, siteConfig, refreshCustomerOrders } = useStore();
  const [params] = useSearchParams();

  const recentOrders = React.useMemo(() => {
    const uid = user?.id;
    const ownLocalOrders = uid
      ? orders.filter((o) => !o.userId || o.userId === uid)
      : orders;
    const combined = [...customerOrders, ...ownLocalOrders];
    const seen = new Set<string>();
    return combined.filter((o) => {
      if (seen.has(o.id)) return false;
      seen.add(o.id);
      return true;
    });
  }, [customerOrders, orders, user]);

  const [manualQueryId, setManualQueryId] = useState<string | null>(null);
  const queryId = manualQueryId ?? (params.get('id') || recentOrders[0]?.id || '');
  const [remoteMatch, setRemoteMatch] = useState<TrackedOrder | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    void refreshCustomerOrders();
  }, [user?.id, refreshCustomerOrders]);

  const localMatch = recentOrders.find(
    (o) => o.id.toLowerCase() === queryId.trim().toLowerCase()
  );

  useEffect(() => {
    const clean = queryId.trim();
    if (!clean) {
      setRemoteMatch(null);
      return;
    }
    let cancelled = false;
    setSearching(true);
    void supabase
      .rpc('track_order_status', { p_order_id: clean })
      .then(({ data }) => {
        if (cancelled) return;
        setSearching(false);
        const row = Array.isArray(data) ? data[0] : null;
        if (row) {
          setRemoteMatch({
            id: String(row.id),
            createdAt: String(row.created_at_label),
            status: row.status as OrderRecord['status'],
            estimatedDelivery: String(row.estimated_delivery),
            items: row.items as OrderRecord['items'],
            total: Number(row.total),
            courierName: row.courier_name ? String(row.courier_name) : undefined,
            trackingNumber: row.tracking_number ? String(row.tracking_number) : undefined,
            trackingUrl: row.tracking_url ? String(row.tracking_url) : undefined,
          });
        } else {
          setRemoteMatch(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [queryId]);

  const matched: TrackedOrder | undefined = remoteMatch || localMatch;
  const stageIdx = matched ? STAGES.indexOf(matched.status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">
          Live Fulfillment Status
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold">Track Your Order</h1>
        <p className="text-sm text-neutral-500">
          Enter the Order ID provided on your checkout confirmation screen.
        </p>
      </div>

      <form
        onSubmit={(e) => e.preventDefault()}
        className="bg-white rounded-full border border-neutral-300 p-2 pl-5 flex gap-2 max-w-xl mx-auto"
      >
        <Search className="w-5 h-5 text-neutral-400 self-center shrink-0" />
        <input
          type="text"
          value={queryId}
          onChange={(e) => setManualQueryId(e.target.value)}
          placeholder="Enter your Order ID"
          className="flex-1 text-sm font-semibold focus:outline-none min-w-0"
        />
        <button
          type="submit"
          className="px-6 py-2.5 rounded-full bg-[#171717] text-white text-xs font-semibold"
        >
          {searching ? 'Checking...' : 'Track'}
        </button>
      </form>

      {recentOrders.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-bold text-[#171717]">
              Your Recent Orders ({recentOrders.length})
            </h2>
            {user && (
              <Link
                to="/account"
                className="text-xs font-semibold underline text-neutral-600 hover:text-[#171717]"
              >
                Full Order History →
              </Link>
            )}
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentOrders.slice(0, 6).map((o) => {
              const itemsList = Array.isArray(o.items) ? o.items : [];
              const firstItem = itemsList[0];
              const extraCount = Math.max(0, itemsList.length - 1);
              const selected = queryId.trim().toLowerCase() === o.id.toLowerCase();
              const badgeCls = STATUS_BADGE[o.status] || STATUS_BADGE.Confirmed;

              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setManualQueryId(o.id)}
                  className={`text-left p-3.5 rounded-2xl border bg-white transition flex items-center gap-3 ${
                    selected
                      ? 'border-[#171717] ring-1 ring-[#171717] shadow-sm'
                      : 'border-neutral-200 hover:border-neutral-400'
                  }`}
                >
                  <img
                    src={firstItem?.image || '/images/prod-honeycomb-kadai.webp'}
                    alt={firstItem?.name || o.id}
                    className="w-12 h-12 rounded-xl object-cover bg-neutral-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#171717] truncate">
                      {firstItem?.name || 'Cookware Order'}
                      {extraCount > 0 ? ` +${extraCount} more` : ''}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-0.5 truncate">
                      {formatINR(o.total)} · {o.createdAt}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${badgeCls}`}
                      >
                        {o.status}
                      </span>
                      <span className="text-[10px] font-mono text-neutral-400 truncate">
                        #{o.id}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {matched ? (
        <div className="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-neutral-200">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                Order {matched.id}
              </p>
              <h2 className="text-xl font-bold mt-0.5 flex items-center gap-2">
                <Truck className="w-5 h-5 text-[#171717]" />
                {matched.status} — {matched.estimatedDelivery}
              </h2>
              <p className="text-xs text-neutral-500 mt-1">Placed on {matched.createdAt}</p>
            </div>
            <div className="flex items-center gap-3">
              {localMatch && (
                <button
                  type="button"
                  onClick={() => openOrderInvoice(localMatch, siteConfig.brand)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-neutral-300 hover:border-[#171717] text-xs font-bold transition"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Invoice</span>
                </button>
              )}
              <div className="text-base font-bold text-[#E11D48]">{formatINR(matched.total)}</div>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {STAGES.map((st, idx) => {
              const reached = idx <= stageIdx;
              return (
                <div key={st} className="text-center space-y-2">
                  <div
                    className={`h-2 rounded-full ${
                      reached ? 'bg-[#171717]' : 'bg-neutral-200'
                    }`}
                  />
                  <div className="flex items-center justify-center gap-1 text-[10px] sm:text-[11px] font-bold">
                    {reached && <CheckCircle2 className="w-3.5 h-3.5 text-[#171717] hidden sm:inline" />}
                    <span className={reached ? 'text-[#171717]' : 'text-neutral-400'}>{st}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {matched.trackingNumber && (
            <div className="p-4 rounded-2xl bg-[#FAFAFA] border border-neutral-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-bold text-[#171717]">
                  {matched.courierName || 'Courier Partner'} · AWB:{' '}
                  <span className="font-mono">{matched.trackingNumber}</span>
                </p>
                <p className="text-neutral-500 mt-0.5">
                  Live shipment tracking provided by seller.
                </p>
              </div>
              {matched.trackingUrl && (
                <a
                  href={matched.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#171717] hover:bg-neutral-800 text-white font-bold transition"
                >
                  <span>Track Courier</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          <div className="space-y-3 pt-2">
            {(Array.isArray(matched.items) ? matched.items : []).map((item, idx) => (
              <div
                key={`${item.productId}-${item.variantLabel}-${idx}`}
                className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAFAFA]"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-14 h-14 rounded-xl object-cover"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate">{item.name}</p>
                  <p className="text-xs text-neutral-500">
                    {item.variantLabel} × {item.quantity}
                  </p>
                </div>
                <div className="text-sm font-bold">{formatINR(item.price * item.quantity)}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-neutral-200 p-10 text-center space-y-3">
          <PackageCheck className="w-8 h-8 text-neutral-400 mx-auto" />
          <p className="font-bold">
            {queryId.trim()
              ? `No order found with ID "${queryId}"`
              : 'Enter an Order ID above to check delivery status'}
          </p>
          <p className="text-xs text-neutral-500">
            Haven&apos;t placed an order yet?{' '}
            <Link to="/shop" className="underline font-semibold text-[#171717]">
              Browse cookware
            </Link>
          </p>
        </div>
      )}
    </div>
  );
};
