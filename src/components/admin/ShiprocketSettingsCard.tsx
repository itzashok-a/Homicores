import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, RefreshCw, ShieldCheck, Trash2, Truck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, supabase } from '../../lib/supabase';

interface ShiprocketConfigStatus {
  configured: boolean;
  email: string;
  pickupLocation: string;
  autoScheduleOnPacked: boolean;
  defaultWeightKg: number;
  lengthCm: number;
  breadthCm: number;
  heightCm: number;
  availablePickups: string[];
  updatedAt: string | null;
}

interface ShiprocketSettingsCardProps {
  settingsVaultToken?: string | null;
  onVaultLocked?: () => void;
}

export const ShiprocketSettingsCard: React.FC<ShiprocketSettingsCardProps> = ({
  settingsVaultToken = null,
  onVaultLocked,
}) => {
  const { showToast } = useStore();
  const [status, setStatus] = useState<ShiprocketConfigStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [pickupLocation, setPickupLocation] = useState('Primary');
  const [autoScheduleOnPacked, setAutoScheduleOnPacked] = useState(true);
  const [defaultWeightKg, setDefaultWeightKg] = useState('1.5');
  const [lengthCm, setLengthCm] = useState('30');
  const [breadthCm, setBreadthCm] = useState('30');
  const [heightCm, setHeightCm] = useState('15');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const callShiprocketSettings = useCallback(async (payload: Record<string, unknown>) => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      throw new Error('Admin session expired. Please re-login.');
    }
    const res = await fetch(`${SUPABASE_URL}/functions/v1/manage-shiprocket-settings`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...payload,
        ...(settingsVaultToken ? { settingsVaultToken } : {}),
      }),
    });
    const json = await res.json();
    if (res.status === 403 || json?.code === 'VAULT_LOCKED') {
      onVaultLocked?.();
    }
    if (!res.ok) throw new Error(json?.error || 'Request failed.');
    return json as ShiprocketConfigStatus;
  }, [onVaultLocked, settingsVaultToken]);

  const applyStatus = useCallback((data: ShiprocketConfigStatus) => {
    setStatus(data);
    if (data.email) setEmail(data.email);
    if (data.pickupLocation) setPickupLocation(data.pickupLocation);
    setAutoScheduleOnPacked(data.autoScheduleOnPacked !== false);
    if (data.defaultWeightKg) setDefaultWeightKg(String(data.defaultWeightKg));
    if (data.lengthCm) setLengthCm(String(data.lengthCm));
    if (data.breadthCm) setBreadthCm(String(data.breadthCm));
    if (data.heightCm) setHeightCm(String(data.heightCm));
  }, []);

  useEffect(() => {
    let cancelled = false;
    void callShiprocketSettings({ action: 'status' })
      .then((data) => {
        if (!cancelled) applyStatus(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setFeedback({
            type: 'err',
            text: err instanceof Error ? err.message : 'Unable to check Shiprocket settings.',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [applyStatus, callShiprocketSettings]);

  const handleRefresh = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const data = await callShiprocketSettings({ action: 'status' });
      applyStatus(data);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to check Shiprocket settings.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await callShiprocketSettings({
        action: 'save',
        email: email.trim(),
        password: password.trim(),
        pickupLocation: pickupLocation.trim() || 'Primary',
        autoScheduleOnPacked,
        defaultWeightKg: Number(defaultWeightKg) || 1.5,
        lengthCm: Number(lengthCm) || 30,
        breadthCm: Number(breadthCm) || 30,
        heightCm: Number(heightCm) || 15,
      });
      applyStatus(res);
      setPassword('');
      setFeedback({
        type: 'ok',
        text: `Shiprocket connected! Warehouse "${res.pickupLocation}" ready. ${
          res.autoScheduleOnPacked
            ? 'Orders marked as "Packed" will automatically book AWB & courier pickup.'
            : 'Use "Auto Pickup" button inside Orders tab to dispatch.'
        }`,
      });
      showToast('Shiprocket Auto-Pickup activated!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to connect Shiprocket.';
      setFeedback({ type: 'err', text: msg });
      showToast(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setFeedback(null);
    setSaving(true);
    try {
      await callShiprocketSettings({ action: 'clear' });
      setStatus({
        configured: false,
        email: '',
        pickupLocation: 'Primary',
        autoScheduleOnPacked: true,
        defaultWeightKg: 1.5,
        lengthCm: 30,
        breadthCm: 30,
        heightCm: 15,
        availablePickups: [],
        updatedAt: null,
      });
      setPassword('');
      setFeedback({ type: 'ok', text: 'Shiprocket integration disconnected.' });
      showToast('Shiprocket disconnected');
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to disconnect Shiprocket.',
      });
    } finally {
      setSaving(false);
    }
  };

  const pickups = status?.availablePickups || [];

  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FAFAFA] border border-neutral-200 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5 text-[#171717]" />
          </div>
          <div>
            <h2 className="font-bold text-lg">Shiprocket Auto-Pickup &amp; Courier Dispatch</h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Connect Shiprocket once — when you mark an order as <strong>Packed</strong>, Delhivery/BlueDart/Xpressbees is auto-assigned, pickup is scheduled, and shipping label + customer email trigger automatically.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={loading}
            className="p-2 rounded-full border border-neutral-200 hover:bg-neutral-100 text-neutral-600 transition"
            title="Refresh Shiprocket status"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {loading ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-100 text-neutral-600 text-xs font-semibold">
              Checking...
            </span>
          ) : status?.configured ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Connected · Pickup: {status.pickupLocation}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
              Not Connected (Manual AWB Mode)
            </span>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-[#E11D48] border-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="p-3.5 rounded-xl bg-[#FAFAFA] border border-neutral-200 text-xs text-neutral-600 space-y-1">
        <p className="font-bold text-[#171717]">How to get Shiprocket API Credentials (Free Account):</p>
        <p>1. Login to <strong>app.shiprocket.in</strong> → Add your warehouse under <em>Settings → Pickup Addresses</em> (e.g. Palghar West).</p>
        <p>2. Go to <em>Settings → API → Add New API User</em> → Enter any email/password &amp; paste those API User credentials below.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              Shiprocket API User Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="api-dispatch@homicores.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-[#171717]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              API User Password {status?.configured ? '(leave blank to keep saved)' : '*'}
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required={!status?.configured}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={status?.configured ? 'Saved securely server-side' : 'Enter Shiprocket API Password'}
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-[#171717]"
              />
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-800 p-1"
                title={showPass ? 'Hide password' : 'Show password'}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-5 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              Pickup Location Nickname
            </label>
            {pickups.length > 0 ? (
              <select
                value={pickups.includes(pickupLocation) ? pickupLocation : '__custom__'}
                onChange={(e) => {
                  if (e.target.value !== '__custom__') setPickupLocation(e.target.value);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-xs bg-white mb-1.5"
              >
                {pickups.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
                {!pickups.includes(pickupLocation) && (
                  <option value="__custom__">Custom ({pickupLocation})</option>
                )}
              </select>
            ) : null}
            <input
              type="text"
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              placeholder="Primary"
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              Box Weight (kg)
            </label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              value={defaultWeightKg}
              onChange={(e) => setDefaultWeightKg(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              L × B (cm)
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="number"
                min="1"
                value={lengthCm}
                onChange={(e) => setLengthCm(e.target.value)}
                title="Length (cm)"
                className="w-full px-2.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
              />
              <input
                type="number"
                min="1"
                value={breadthCm}
                onChange={(e) => setBreadthCm(e.target.value)}
                title="Breadth (cm)"
                className="w-full px-2.5 py-2.5 rounded-xl border border-neutral-300 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              Height (cm)
            </label>
            <input
              type="number"
              min="1"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-xs"
            />
          </div>
        </div>

        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FAFAFA] border border-neutral-200 cursor-pointer text-xs">
          <input
            type="checkbox"
            checked={autoScheduleOnPacked}
            onChange={(e) => setAutoScheduleOnPacked(e.target.checked)}
            className="mt-0.5 accent-[#171717]"
          />
          <span>
            <strong className="text-[#171717]">Auto-Schedule Courier Pickup when Order is marked "Packed"</strong>
            <br />
            <span className="text-neutral-500">
              Automatically creates Shiprocket shipment, picks best courier, requests doorstep pickup from your warehouse, generates label PDF &amp; emails customer.
            </span>
          </span>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-neutral-500">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>Credentials verified live with Shiprocket &amp; encrypted server-side.</span>
          </div>

          <div className="flex items-center gap-2">
            {status?.configured && (
              <button
                type="button"
                disabled={saving}
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-neutral-300 hover:border-[#E11D48] hover:text-[#E11D48] text-xs font-semibold transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#171717] hover:bg-neutral-800 text-white text-xs font-semibold transition disabled:opacity-50"
            >
              {saving ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Verifying &amp; Saving...</span>
                </>
              ) : (
                <span>{status?.configured ? 'Update Shiprocket Settings' : 'Verify & Connect Shiprocket'}</span>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
