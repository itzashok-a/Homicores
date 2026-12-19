import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  ShoppingBag,
  User,
} from 'lucide-react';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { AuthCard } from '../components/AuthCard';
import { openOrderInvoice } from '../lib/invoicePrint';
import type { CustomerProfile } from '../types/store';

export const AccountPage: React.FC = () => {
  const {
    siteConfig,
    user,
    authReady,
    passwordRecovery,
    customerProfile,
    customerOrders,
    wishlist,
    saveCustomerProfile,
    updateCustomerPassword,
    dismissPasswordRecovery,
    signOutCustomer,
  } = useStore();

  const [tab, setTab] = useState<'orders' | 'address'>('orders');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');
  const [profileForm, setProfileForm] = useState<CustomerProfile>({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: 'Maharashtra',
    pincode: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (customerProfile) {
      setProfileForm(customerProfile);
    } else if (user) {
      setProfileForm((prev) => ({
        ...prev,
        fullName: user.fullName,
        email: user.email,
      }));
    }
  }, [customerProfile, user]);

  if (!authReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-neutral-300 border-t-[#171717] animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[75vh] bg-[#FAFAFA] py-12 px-4 flex items-center justify-center">
        <div className="w-full max-w-md space-y-4">
          <AuthCard redirectPath="/account" />
          <p className="text-center text-xs text-neutral-500">
            Have an order ID from Guest Checkout?{' '}
            <Link to="/track-order" className="underline font-semibold text-[#171717]">
              Track Order here
            </Link>
          </p>
        </div>
      </div>
    );
  }

  if (passwordRecovery) {
    const handleResetPw = async (e: React.FormEvent) => {
      e.preventDefault();
      setPwError('');
      if (newPassword.length < 6) {
        setPwError('Password must be at least 6 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setPwError('Passwords do not match.');
        return;
      }
      setPwSaving(true);
      const res = await updateCustomerPassword(newPassword);
      setPwSaving(false);
      if (!res.ok) {
        setPwError(res.message || 'Could not update password.');
      } else {
        setNewPassword('');
        setConfirmPassword('');
      }
    };

    return (
      <div className="min-h-[75vh] bg-[#FAFAFA] py-12 px-4 flex items-center justify-center">
        <form
          onSubmit={handleResetPw}
          className="w-full max-w-md bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 shadow-sm space-y-4"
        >
          <div className="w-11 h-11 rounded-2xl bg-[#171717] text-white flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#171717]">Set New Password</h1>
            <p className="text-xs text-neutral-500 mt-1">
              Enter a new password for <strong>{user.email}</strong>.
            </p>
          </div>
          {pwError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-[#E11D48]">
              {pwError}
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">
              New Password *
            </label>
            <div className="relative">
              <input
                type={showNewPw ? 'text' : 'password'}
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
              />
              <button
                type="button"
                onClick={() => setShowNewPw((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400"
              >
                {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">
              Confirm New Password *
            </label>
            <input
              type={showNewPw ? 'text' : 'password'}
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
            />
          </div>
          <button
            type="submit"
            disabled={pwSaving}
            className="w-full py-3.5 rounded-full bg-[#171717] hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider transition disabled:opacity-60"
          >
            {pwSaving ? 'Updating...' : 'Update Password'}
          </button>
          <button
            type="button"
            onClick={dismissPasswordRecovery}
            className="w-full text-xs font-semibold text-neutral-500 hover:text-[#171717] underline"
          >
            Skip and go to Account
          </button>
        </form>
      </div>
    );
  }

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    await saveCustomerProfile(profileForm);
    setSavingProfile(false);
  };

  return (
    <div className="min-h-[75vh] bg-[#FAFAFA] py-8 sm:py-12 px-4 sm:px-6 lg:px-10">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Account Header */}
        <div className="bg-white rounded-3xl border border-neutral-200 p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                className="w-14 h-14 rounded-full object-cover border border-neutral-200"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#171717] text-white flex items-center justify-center text-lg font-extrabold">
                {user.fullName.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-extrabold text-[#171717]">{user.fullName}</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-neutral-100 text-[11px] font-bold uppercase text-neutral-600">
                  {user.provider === 'google' ? 'Google Account' : 'Email Account'}
                </span>
              </div>
              <p className="text-xs text-neutral-500 mt-0.5">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/wishlist"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-neutral-300 text-xs font-semibold hover:bg-neutral-100 transition"
            >
              <Heart className="w-3.5 h-3.5 text-[#E11D48]" />
              <span>Wishlist ({wishlist.length})</span>
            </Link>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#171717] text-white text-xs font-semibold hover:bg-neutral-800 transition"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Shop Cookware</span>
            </Link>
            <button
              type="button"
              onClick={() => void signOutCustomer()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-neutral-100 hover:bg-neutral-200 text-xs font-semibold transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold transition ${
              tab === 'orders'
                ? 'bg-[#171717] text-white'
                : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>My Orders ({customerOrders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('address')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold transition ${
              tab === 'address'
                ? 'bg-[#171717] text-white'
                : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Saved Address</span>
          </button>
        </div>

        {/* Orders List */}
        {tab === 'orders' && (
          <div className="bg-white rounded-3xl border border-neutral-200 p-6 space-y-4">
            <h2 className="font-bold text-base">Order History</h2>
            {customerOrders.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <Package className="w-10 h-10 text-neutral-300 mx-auto" />
                <p className="text-sm font-semibold text-neutral-700">No orders placed yet</p>
                <p className="text-xs text-neutral-500">
                  Any orders you place while signed in will appear here automatically.
                </p>
                <Link
                  to="/shop"
                  className="inline-block px-5 py-2.5 rounded-full bg-[#171717] text-white text-xs font-bold uppercase tracking-wider"
                >
                  Explore Cookware
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {customerOrders.map((o) => (
                  <div
                    key={o.id}
                    className="p-4 sm:p-5 rounded-2xl bg-[#FAFAFA] border border-neutral-200 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-200">
                      <div>
                        <span className="text-sm font-extrabold">{o.id}</span>
                        <span className="text-xs text-neutral-500 ml-3">{o.createdAt}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          {o.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => openOrderInvoice(o, siteConfig.brand)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-neutral-300 hover:border-[#171717] text-[11px] font-bold transition"
                        >
                          <FileText className="w-3 h-3" />
                          <span>Invoice</span>
                        </button>
                        <Link
                          to={`/track-order?id=${o.id}`}
                          className="text-xs font-bold underline text-[#171717]"
                        >
                          Track
                        </Link>
                      </div>
                    </div>

                    {o.trackingNumber && (
                      <div className="p-3 rounded-xl bg-white border border-neutral-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span>
                          <strong>{o.courierName || 'Courier'}:</strong>{' '}
                          <code className="font-mono">{o.trackingNumber}</code>
                        </span>
                        {o.trackingUrl && (
                          <a
                            href={o.trackingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-bold underline text-[#171717]"
                          >
                            Track Shipment ↗
                          </a>
                        )}
                      </div>
                    )}

                    <div className="space-y-2">
                      {o.items.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs">
                          <span className="font-medium text-neutral-700">
                            {item.name} ({item.variantLabel}) × {item.quantity}
                          </span>
                          <span className="font-bold">{formatINR(item.price * item.quantity)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-neutral-500">{o.paymentMethod}</span>
                      <span className="text-sm font-extrabold text-[#E11D48]">
                        Total: {formatINR(o.total)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Saved Address */}
        {tab === 'address' && (
          <form
            onSubmit={handleSaveAddress}
            className="bg-white rounded-3xl border border-neutral-200 p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-[#171717]" />
              <h2 className="font-bold text-base">Default Delivery Address</h2>
            </div>
            <p className="text-xs text-neutral-500">
              Your saved details automatically pre-fill during Checkout.
            </p>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">
                Street Address, Flat / House No. *
              </label>
              <input
                type="text"
                required
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                placeholder="Flat No., Building, Street Name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={profileForm.city}
                  onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                  placeholder="Palghar West"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">State *</label>
                <input
                  type="text"
                  required
                  value={profileForm.state}
                  onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Pincode *</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={profileForm.pincode}
                  onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value })}
                  placeholder="401404"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="px-6 py-3 rounded-full bg-[#171717] hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider transition disabled:opacity-60"
            >
              {savingProfile ? 'Saving...' : 'Save Address'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
