import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Mail, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, supabase } from '../../lib/supabase';

interface EmailConfigStatus {
  configured: boolean;
  fromEmail: string;
  adminEmail: string;
  maskedApiKey: string | null;
  updatedAt: string | null;
}

interface EmailSettingsCardProps {
  settingsVaultToken?: string | null;
  onVaultLocked?: () => void;
}

export const EmailSettingsCard: React.FC<EmailSettingsCardProps> = ({
  settingsVaultToken = null,
  onVaultLocked,
}) => {
  const { siteConfig, showToast } = useStore();
  const [status, setStatus] = useState<EmailConfigStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [fromEmail, setFromEmail] = useState('onboarding@resend.dev');
  const [adminEmail, setAdminEmail] = useState(siteConfig.brand.email || '');
  const [showKey, setShowKey] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const callEmailSettings = useCallback(async (payload: Record<string, unknown>) => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      throw new Error('Admin session expired. Please sign in again.');
    }
    const res = await fetch(`${SUPABASE_URL}/functions/v1/manage-email-settings`, {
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
    return json as EmailConfigStatus;
  }, [onVaultLocked, settingsVaultToken]);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    try {
      const data = await callEmailSettings({ action: 'status' });
      setStatus(data);
      if (data.fromEmail) setFromEmail(data.fromEmail);
      if (data.adminEmail) setAdminEmail(data.adminEmail);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to check email settings.',
      });
    } finally {
      setLoading(false);
    }
  }, [callEmailSettings]);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await callEmailSettings({
        action: 'save',
        apiKey: apiKey.trim(),
        fromEmail: fromEmail.trim(),
        adminEmail: adminEmail.trim(),
      });
      setStatus(res);
      setApiKey('');
      setFeedback({
        type: 'ok',
        text: 'Order & Shipping email alerts enabled! Customers will receive order receipts automatically.',
      });
      showToast('Order email notifications activated!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to verify Resend API key.';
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
      await callEmailSettings({ action: 'clear' });
      setStatus({
        configured: false,
        fromEmail: '',
        adminEmail: '',
        maskedApiKey: null,
        updatedAt: null,
      });
      setFeedback({ type: 'ok', text: 'Email notification key removed.' });
      showToast('Email alerts disabled');
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to clear settings.',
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
            <Mail className="w-5 h-5 text-[#171717]" />
          </div>
          <div>
            <h2 className="font-bold text-lg">Order &amp; Shipping Email Alerts (Resend)</h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Automatically email order confirmations, invoices &amp; Courier AWB tracking updates to
              customers + new order alerts to your admin inbox.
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
            Active · {status.maskedApiKey}
          </span>
        ) : (
          <span className="px-3 py-1 rounded-full bg-neutral-100 text-neutral-600 border border-neutral-200 text-xs font-semibold">
            Optional · Not Configured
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
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              Resend API Key *
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                required
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="re_..."
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-neutral-300 text-xs font-mono focus:outline-none focus:border-[#171717]"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 p-1"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              Sender Email *
            </label>
            <input
              type="email"
              required
              value={fromEmail}
              onChange={(e) => setFromEmail(e.target.value)}
              placeholder="orders@homicores.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-[#171717]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              Admin Alert Copy Email
            </label>
            <input
              type="email"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              placeholder="info@homicores.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-[#171717]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-neutral-500">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>Free 3,000 emails/month at resend.com · API key stored server-side only.</span>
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
              {saving ? 'Verifying...' : status?.configured ? 'Update Email Key' : 'Verify & Enable'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
