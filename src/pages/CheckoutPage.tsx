import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  CreditCard,
  FileText,
  Lock,
  Package,
  ShieldCheck,
  Smartphone,
  Truck,
  UserCheck,
} from 'lucide-react';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { AuthCard } from '../components/AuthCard';
import { openOrderInvoice } from '../lib/invoicePrint';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, supabase } from '../lib/supabase';
import type { OrderRecord } from '../types/store';

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: {
    name: string;
    email: string;
    contact: string;
  };
  notes?: Record<string, string>;
  theme?: { color: string };
  config?: {
    display?: {
      hide?: Array<{ method: string }>;
      preferences?: { show_default_blocks?: boolean };
    };
  };
  handler: (res: RazorpaySuccessResponse) => void;
  modal?: { ondismiss?: () => void };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => {
      open: () => void;
      on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const CheckoutPage: React.FC = () => {
  const {
    siteConfig,
    products,
    cart,
    subtotal,
    discount,
    shippingFee,
    total,
    appliedCoupon,
    authReady,
    user,
    customerProfile,
    placeOrder,
    recordVerifiedOrder,
    showToast,
  } = useStore();
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('Razorpay Online (UPI / Card / NetBanking)');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: 'Maharashtra',
    pincode: '',
  });

  useEffect(() => {
    if (!customerProfile && !user) return;
    setForm((prev) => ({
      fullName: prev.fullName || customerProfile?.fullName || user?.fullName || '',
      email: prev.email || customerProfile?.email || user?.email || '',
      phone: prev.phone || customerProfile?.phone || '',
      address: prev.address || customerProfile?.address || '',
      city: prev.city || customerProfile?.city || '',
      state: prev.state || customerProfile?.state || 'Maharashtra',
      pincode: prev.pincode || customerProfile?.pincode || '',
    }));
  }, [customerProfile, user]);

  if (placedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl border border-black/10 p-8 sm:p-10 text-center space-y-6 shadow-lg">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#B87333]">
              Order Confirmed
            </p>
            <h1 className="text-3xl font-extrabold mt-1">
              Thank you, {placedOrder.customer.fullName}!
            </h1>
            <p className="text-sm text-[#5C5B57] mt-2">
              Your Order ID is <strong className="text-[#141414]">{placedOrder.id}</strong>. A
              confirmation has been recorded for {placedOrder.customer.email}.
            </p>
          </div>

          <div className="bg-[#FAF9F6] rounded-2xl p-5 text-left space-y-3 border border-black/8">
            <div className="flex justify-between text-xs text-[#5C5B57]">
              <span>Payment Method</span>
              <span className="font-bold text-[#141414]">{placedOrder.paymentMethod}</span>
            </div>
            <div className="flex justify-between text-xs text-[#5C5B57]">
              <span>Delivery Address</span>
              <span className="font-bold text-[#141414] text-right">
                {placedOrder.customer.address}, {placedOrder.customer.city} -{' '}
                {placedOrder.customer.pincode}
              </span>
            </div>
            <div className="flex justify-between text-sm font-extrabold pt-2 border-t border-black/10">
              <span>Amount {placedOrder.paymentMethod.includes('COD') ? 'Payable' : 'Paid'}</span>
              <span>{formatINR(placedOrder.total)}</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to={`/track-order?id=${placedOrder.id}`}
              className="px-6 py-3.5 rounded-full bg-[#141414] hover:bg-[#B87333] text-white text-xs font-bold uppercase tracking-wider transition inline-flex items-center gap-2"
            >
              <Package className="w-4 h-4" />
              <span>Track Order</span>
            </Link>
            <button
              type="button"
              onClick={() => openOrderInvoice(placedOrder, siteConfig.brand)}
              className="px-6 py-3.5 rounded-full border border-black/15 text-xs font-bold uppercase tracking-wider hover:bg-black/5 transition inline-flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              <span>Download Invoice</span>
            </button>
            {user && (
              <Link
                to="/account"
                className="px-6 py-3.5 rounded-full border border-black/15 text-xs font-bold uppercase tracking-wider hover:bg-black/5 transition"
              >
                My Orders
              </Link>
            )}
            <Link
              to="/shop"
              className="px-6 py-3.5 rounded-full border border-black/15 text-xs font-bold uppercase tracking-wider hover:bg-black/5 transition"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-extrabold">Your bag is empty</h1>
        <p className="text-sm text-[#5C5B57]">Add cookware items before proceeding to checkout.</p>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 rounded-full bg-[#141414] text-white text-xs font-bold uppercase tracking-wider"
        >
          Shop Cookware
        </Link>
      </div>
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-neutral-300 border-t-[#171717] animate-spin" />
      </div>
    );
  }

  const orderItemsSummary = (
    <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
      {cart.map((item) => {
        const p = products.find((x) => x.id === item.productId);
        const v = p?.variants.find((x) => x.id === item.variantId) || p?.variants[0];
        if (!p || !v) return null;
        return (
          <div key={`${item.productId}-${item.variantId}`} className="flex gap-3 items-center">
            <img
              src={p.images[0]}
              alt={p.shortName}
              className="w-14 h-14 rounded-xl object-cover bg-[#F3F1EC]"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate">{p.shortName}</p>
              <p className="text-[11px] text-[#5C5B57]">
                {v.label} × {item.quantity}
              </p>
            </div>
            <div className="text-xs font-extrabold">{formatINR(v.price * item.quantity)}</div>
          </div>
        );
      })}
    </div>
  );

  const priceBreakdown = (
    <div className="space-y-2 text-sm border-t border-black/10 pt-4">
      <div className="flex justify-between text-[#5C5B57]">
        <span>Subtotal</span>
        <span>{formatINR(subtotal)}</span>
      </div>
      {discount > 0 && (
        <div className="flex justify-between text-emerald-700 font-semibold">
          <span>Coupon Savings</span>
          <span>-{formatINR(discount)}</span>
        </div>
      )}
      <div className="flex justify-between text-[#5C5B57]">
        <span>Shipping</span>
        <span>{shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}</span>
      </div>
      <div className="flex justify-between text-lg font-extrabold pt-3 border-t border-black/10">
        <span>Total Payable</span>
        <span>{formatINR(total)}</span>
      </div>
    </div>
  );

  if (!user) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">Sign In to Complete Order</h1>
            <p className="text-xs sm:text-sm text-[#5C5B57] mt-1">
              Login with Google or Email is required to place orders and track delivery securely.
            </p>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
            <Lock className="w-3.5 h-3.5" /> 256-Bit Encrypted Checkout
          </span>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <AuthCard
              redirectPath="/checkout"
              title="Login / Create Account to Order"
              subtitle="Sign in in 1 click with Google or Email — your bag items stay saved right here."
            />
          </div>
          <div className="lg:col-span-5 bg-white rounded-3xl border border-black/10 p-6 sm:p-7 space-y-5">
            <h2 className="text-lg font-extrabold">Your Bag ({cart.length})</h2>
            {orderItemsSummary}
            {priceBreakdown}
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayError(null);

    if (!user) {
      setPayError('Please sign in to place an order.');
      return;
    }

    if (paymentMethod.includes('COD')) {
      setPaying(true);
      const res = await placeOrder(form, paymentMethod);
      setPaying(false);
      if (!res.ok) {
        setPayError(res.error);
        return;
      }
      setPlacedOrder(res.order);
      window.scrollTo(0, 0);
      return;
    }

    setPaying(true);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error('Could not load Razorpay Checkout SDK. Check your internet connection.');
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) {
        throw new Error('Session expired. Please sign in again to continue.');
      }

      const fnHeaders = {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      };

      const createRes = await fetch(`${SUPABASE_URL}/functions/v1/create-razorpay-order`, {
        method: 'POST',
        headers: fnHeaders,
        body: JSON.stringify({
          items: cart,
          couponCode: appliedCoupon,
          customer: form,
        }),
      });
      const createData = await createRes.json();
      if (!createRes.ok || !createData?.orderId || !createData?.keyId) {
        throw new Error(createData?.error || 'Could not initiate Razorpay order.');
      }

      const rzp = new window.Razorpay({
        key: createData.keyId,
        amount: createData.amount,
        currency: createData.currency || 'INR',
        name: siteConfig.brand.name,
        description: `${siteConfig.brand.legalName} — Cookware Order`,
        order_id: createData.orderId,
        prefill: {
          name: form.fullName,
          email: form.email,
          contact: form.phone,
        },
        notes: {
          city: form.city,
          pincode: form.pincode,
        },
        theme: {
          color: siteConfig.colors.primary || '#171717',
        },
        config: {
          display: {
            hide: [{ method: 'emi' }],
            preferences: { show_default_blocks: true },
          },
        },
        handler: async (rzpResp) => {
          try {
            setPaying(true);
            const verifyRes = await fetch(`${SUPABASE_URL}/functions/v1/verify-razorpay-payment`, {
              method: 'POST',
              headers: fnHeaders,
              body: JSON.stringify({
                ...rzpResp,
                customer: form,
                items: createData.serverPricing.items,
                pricing: createData.serverPricing,
                paymentLabel: paymentMethod,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData?.ok || !verifyData?.order) {
              throw new Error(verifyData?.error || 'Payment verification failed.');
            }
            recordVerifiedOrder(verifyData.order as OrderRecord);
            setPlacedOrder(verifyData.order as OrderRecord);
            showToast('Payment verified & order confirmed!');
            window.scrollTo(0, 0);
          } catch (verErr) {
            const msg =
              verErr instanceof Error ? verErr.message : 'Payment verification failed.';
            setPayError(msg);
            showToast(msg);
          } finally {
            setPaying(false);
          }
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
          },
        },
      });

      rzp.on('payment.failed', (failResp) => {
        setPaying(false);
        const desc = failResp?.error?.description || 'Payment failed or was declined.';
        setPayError(desc);
        showToast(desc);
      });

      rzp.open();
    } catch (err) {
      setPaying(false);
      const msg = err instanceof Error ? err.message : 'Unable to start Razorpay checkout.';
      setPayError(msg);
      showToast(msg);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-extrabold">Secure Checkout</h1>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
          <Lock className="w-3.5 h-3.5" /> 256-Bit Encrypted Checkout
        </span>
      </div>

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {/* Signed-in Customer Card */}
          <div className="bg-white rounded-3xl border border-emerald-200 bg-emerald-50/40 p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-emerald-800">
                  Signed in as {user.fullName}
                </p>
                <p className="text-xs text-neutral-600">
                  {user.email} · Order will be saved to My Orders automatically
                </p>
              </div>
            </div>
            <Link to="/account" className="text-xs font-bold underline text-[#171717]">
              My Account
            </Link>
          </div>

          {/* Shipping Details */}
          <div className="bg-white rounded-3xl border border-black/10 p-6 sm:p-7 space-y-4">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Truck className="w-5 h-5 text-[#B87333]" />
              Shipping &amp; Contact Information
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#5C5B57] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Rohan Patel"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#B87333]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C5B57] mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#B87333]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C5B57] mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.in"
                className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#B87333]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C5B57] mb-1">
                House / Flat No., Building, Street *
              </label>
              <input
                type="text"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Flat No., Building, Street Name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#B87333]"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#5C5B57] mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="Palghar West"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#B87333]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C5B57] mb-1">State *</label>
                <input
                  type="text"
                  required
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#B87333]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C5B57] mb-1">Pincode *</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  placeholder="401404"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#B87333]"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-3xl border border-black/10 p-6 sm:p-7 space-y-4">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#B87333]" />
              Payment Method
            </h2>

            <div className="space-y-2.5">
              {[
                {
                  label: 'Razorpay Online (UPI / Card / NetBanking)',
                  sub: 'GPay, PhonePe, Paytm, Visa/Mastercard/RuPay, NetBanking & Wallets',
                  icon: Smartphone,
                },
                {
                  label: 'Cash on Delivery (COD)',
                  sub: 'Pay via cash or UPI QR at doorstep',
                  icon: Package,
                },
              ].map((opt) => (
                <label
                  key={opt.label}
                  className={`flex items-start gap-3.5 p-4 rounded-2xl border cursor-pointer transition ${
                    paymentMethod === opt.label
                      ? 'border-[#B87333] bg-[#FAF9F6]'
                      : 'border-black/10 hover:border-black/30'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === opt.label}
                    onChange={() => setPaymentMethod(opt.label)}
                    className="mt-1 accent-[#B87333]"
                  />
                  <opt.icon className="w-5 h-5 text-[#B87333] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-bold">{opt.label}</div>
                    <div className="text-xs text-[#5C5B57]">{opt.sub}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-black/10 p-6 sm:p-7 space-y-5 h-fit sticky top-24">
          <h2 className="text-lg font-extrabold">Order Items ({cart.length})</h2>
          {orderItemsSummary}
          {priceBreakdown}

          {payError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-[#E11D48] font-semibold">
              {payError}
            </div>
          )}

          <button
            type="submit"
            disabled={paying}
            className="w-full py-4 rounded-xl bg-[#141414] hover:bg-[#B87333] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider transition"
          >
            {paying
              ? 'Opening Razorpay Checkout...'
              : paymentMethod.includes('COD')
              ? `Place COD Order — ${formatINR(total)}`
              : `Pay ${formatINR(total)} via Razorpay`}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-[#5C5B57]">
            <ShieldCheck className="w-4 h-4 text-[#B87333]" />
            30-Day Hassle-Free Returns · 5–10 Yr Warranty
          </p>
        </div>
      </form>
    </div>
  );
};
