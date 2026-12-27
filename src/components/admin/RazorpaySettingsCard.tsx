import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, supabase } from '../../lib/supabase';

interface RazorpayStatus {
  configured: boolean;
  source: 'env' | 'admin_panel' | null;
  mode: 'test' | 'live' | null;
  maskedKeyId: string | null;
  updatedAt: string | null;
}

interface RazorpaySettingsCardProps {
  settingsVaultToken?: string | null;
  onVaultLocked?: () => void;
}

export const RazorpaySettingsCard: React.FC<RazorpaySettingsCardProps> = ({
  settingsVaultToken = null,
  onVaultLocked,
}) => {
  const { showToast } = useStore();
  const [status, setStatus] = useState<RazorpayStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [keyId, setKeyId] = useState('');
  const [keySecret, setKeySecret] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const callSettingsFn = useCallback(async (payload: Record<string, unknown>) => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      throw new Error('Admin session expired. Please re-login to save payment keys.');
    }
    const res = await fetch(`${SUPABASE_URL}/functions/v1/manage-razorpay-settings`, {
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
    if (!res.ok) {
      throw new Error(json?.error || 'Request failed.');
    }
    return json as RazorpayStatus & { ok?: boolean };
  }, [onVaultLocked, settingsVaultToken]);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    try {
      const data = await callSettingsFn({ action: 'status' });
      setStatus(data);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to check Razorpay status.',
      });
    } finally {
      setLoading(false);
    }
  }, [callSettingsFn]);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await callSettingsFn({
        action: 'save',
        keyId: keyId.trim(),
        keySecret: keySecret.trim(),
      });
      setStatus(res);
      setKeyId('');
      setKeySecret('');
      const modeLabel = res.mode === 'live' ? 'Live Mode' : 'Test Mode';
      setFeedback({
        type: 'ok',
        text: `Razorpay keys verified & saved (${modeLabel})! Checkout payments are now active.`,
      });
      showToast(`Razorpay ${modeLabel} activated!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to verify Razorpay keys.';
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
      await callSettingsFn({ action: 'clear' });
      setStatus({
        configured: false,
        source: null,
        mode: null,
        maskedKeyId: null,
        updatedAt: null,
      });
      setFeedback({ type: 'ok', text: 'Stored Razorpay keys cleared.' });
      showToast('Razorpay keys removed');
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to clear keys.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FAFAFA] border border-neutral-200 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5 text-[#171717]" />
          </div>
          <div>
            <h2 className="font-bold text-lg">Razorpay Payment Gateway</h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Connect Razorpay to accept UPI, Credit/Debit Cards, NetBanking &amp; EMI. Keys are
              verified directly with Razorpay and stored securely server-side.
            </p>
          </div>
        </div>

        {loading ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-100 text-neutral-600 text-xs font-semibold">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            Checking...
          </span>
        ) : status?.configured ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {status.mode === 'live' ? 'Live Mode Active' : 'Test Mode Active'} · {status.maskedKeyId}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
            <KeyRound className="w-3.5 h-3.5" />
            Not Configured
          </span>
        )}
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

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              Razorpay Key ID *
            </label>
            <input
              type="text"
              required
              value={keyId}
              onChange={(e) => setKeyId(e.target.value)}
              placeholder="rzp_test_... or rzp_live_..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs font-mono focus:outline-none focus:border-[#171717]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              Razorpay Key Secret *
            </label>
            <div className="relative">
              <input
                type={showSecret ? 'text' : 'password'}
                required
                value={keySecret}
                onChange={(e) => setKeySecret(e.target.value)}
                placeholder="Enter your Razorpay Key Secret"
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-neutral-300 text-xs font-mono focus:outline-none focus:border-[#171717]"
              />
              <button
                type="button"
                onClick={() => setShowSecret((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-800 p-1"
                title={showSecret ? 'Hide secret' : 'Show secret'}
              >
                {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-neutral-500">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              Key Secret is verified with Razorpay API &amp; never exposed to website visitors.
            </span>
          </div>

          <div className="flex items-center gap-2">
            {status?.configured && status.source === 'admin_panel' && (
              <button
                type="button"
                disabled={saving}
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-neutral-300 hover:border-[#E11D48] hover:text-[#E11D48] text-xs font-semibold transition disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Keys</span>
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
                  <span>Verifying with Razorpay...</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{status?.configured ? 'Update & Verify Keys' : 'Verify & Save Keys'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      <div className="p-4 rounded-xl bg-[#FAFAFA] border border-neutral-200 text-xs text-neutral-600 space-y-1.5">
        <p className="font-bold text-[#171717]">Where to get Razorpay API Keys (2 mins):</p>
        <p>
          1. Log into{' '}
          <a
            href="https://dashboard.razorpay.com/"
            target="_blank"
            rel="noreferrer"
            className="underline font-semibold text-[#171717]"
          >
            dashboard.razorpay.com
          </a>{' '}
          and select <strong>Test Mode</strong> (or <strong>Live Mode</strong> after KYC).
        </p>
        <p>
          2. Open <strong>Account &amp; Settings → API Keys → Generate Key</strong> and paste{' '}
          <code className="px-1.5 py-0.5 bg-white rounded border border-neutral-200">Key ID</code>{' '}
          and{' '}
          <code className="px-1.5 py-0.5 bg-white rounded border border-neutral-200">
            Key Secret
          </code>{' '}
          above.
        </p>
        <p>
          3. In Test Mode, use UPI ID{' '}
          <code className="px-1.5 py-0.5 bg-white rounded border border-neutral-200">
            success@razorpay
          </code>{' '}
          on <code className="px-1.5 py-0.5 bg-white rounded border border-neutral-200">/checkout</code>{' '}
          to test instant order confirmation without real money.
        </p>
      </div>
    </div>
  );
};
