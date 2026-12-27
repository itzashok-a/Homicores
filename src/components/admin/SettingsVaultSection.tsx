import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import vaultLockSql from '../../../supabase/migrations/20261227000000_settings_vault_lock.sql?raw';
import { useStore } from '../../context/StoreContext';
import { SUPABASE_URL, supabase } from '../../lib/supabase';

export type VaultStatus = 'loading' | 'sql_needed' | 'no_pin' | 'locked' | 'unlocked';

interface SettingsVaultSectionProps {
  vaultStatus: VaultStatus;
  initError?: string | null;
  onRefreshStatus: () => Promise<void>;
  onUnlocked: (token: string) => void;
  onLocked: () => void;
  onPinRemoved: () => void;
  children: React.ReactNode;
}

function projectRefFromUrl(url: string): string {
  try {
    return new URL(url).hostname.split('.')[0] || '';
  } catch {
    return '';
  }
}

export const SettingsVaultSection: React.FC<SettingsVaultSectionProps> = ({
  vaultStatus,
  initError,
  onRefreshStatus,
  onUnlocked,
  onLocked,
  onPinRemoved,
  children,
}) => {
  const { showToast } = useStore();

  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [manageMode, setManageMode] = useState<'none' | 'change' | 'remove'>('none');
  const [busy, setBusy] = useState(false);
  const [checkingSql, setCheckingSql] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [copiedRecovery, setCopiedRecovery] = useState(false);
  const [newRecoveryCode, setNewRecoveryCode] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const projectRef = projectRefFromUrl(SUPABASE_URL);
  const sqlEditorUrl = projectRef
    ? `https://supabase.com/dashboard/project/${projectRef}/sql/new`
    : 'https://supabase.com/dashboard';

  const resetInputs = () => {
    setPinInput('');
    setConfirmPinInput('');
    setCurrentPinInput('');
    setRecoveryInput('');
    setShowPin(false);
    setErrorMsg(null);
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(vaultLockSql);
      setCopiedSql(true);
      showToast('Settings Lock SQL copied!');
      window.setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      showToast('Could not copy automatically. Please copy from supabase/migrations.');
    }
  };

  const handleCopyRecovery = async () => {
    if (!newRecoveryCode) return;
    try {
      await navigator.clipboard.writeText(newRecoveryCode);
      setCopiedRecovery(true);
      showToast('Recovery code copied!');
      window.setTimeout(() => setCopiedRecovery(false), 2500);
    } catch {
      showToast('Please note down your recovery code manually.');
    }
  };

  const handleCreateFirstPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const clean = pinInput.trim();
    if (clean.length < 4 || clean.length > 32) {
      setErrorMsg('PIN must be 4 to 32 digits/characters long.');
      return;
    }
    if (clean !== confirmPinInput.trim()) {
      setErrorMsg('Both PIN fields do not match.');
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc('set_settings_lock_pin', {
      p_new_pin: clean,
    });
    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    const res = data as { ok?: boolean; token?: string; recoveryCode?: string; error?: string };
    if (!res?.ok || !res.token) {
      setErrorMsg(res?.error || 'Could not activate Settings Lock.');
      return;
    }
    setNewRecoveryCode(res.recoveryCode || null);
    resetInputs();
    onUnlocked(res.token);
    showToast('Payments & Settings Lock activated!');
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);
    const { data, error } = await supabase.rpc('verify_settings_lock_pin', {
      p_pin: pinInput.trim(),
    });
    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    const res = data as { ok?: boolean; hasPin?: boolean; token?: string | null; error?: string };
    if (!res?.ok) {
      setErrorMsg(res?.error || 'Wrong Settings PIN.');
      return;
    }
    if (res.hasPin === false) {
      resetInputs();
      onPinRemoved();
      return;
    }
    if (!res.token) {
      setErrorMsg('Could not issue unlock session.');
      return;
    }
    resetInputs();
    onUnlocked(res.token);
    showToast('Payments & Settings unlocked');
  };

  const handleRecoverPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanNew = pinInput.trim();
    if (cleanNew.length < 4 || cleanNew.length > 32) {
      setErrorMsg('New PIN must be 4 to 32 characters long.');
      return;
    }
    if (cleanNew !== confirmPinInput.trim()) {
      setErrorMsg('New PIN and Confirm PIN do not match.');
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc('set_settings_lock_pin', {
      p_new_pin: cleanNew,
      p_recovery_code: recoveryInput.trim(),
    });
    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    const res = data as { ok?: boolean; token?: string; recoveryCode?: string; error?: string };
    if (!res?.ok || !res.token) {
      setErrorMsg(res?.error || 'Invalid recovery code.');
      return;
    }
    setForgotMode(false);
    setNewRecoveryCode(res.recoveryCode || null);
    resetInputs();
    onUnlocked(res.token);
    showToast('New Settings PIN saved & unlocked!');
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanNew = pinInput.trim();
    if (cleanNew.length < 4 || cleanNew.length > 32) {
      setErrorMsg('New PIN must be 4 to 32 characters long.');
      return;
    }
    if (cleanNew !== confirmPinInput.trim()) {
      setErrorMsg('New PIN and Confirm PIN do not match.');
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc('set_settings_lock_pin', {
      p_new_pin: cleanNew,
      p_current_pin: currentPinInput.trim(),
    });
    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    const res = data as { ok?: boolean; token?: string; recoveryCode?: string; error?: string };
    if (!res?.ok || !res.token) {
      setErrorMsg(res?.error || 'Current PIN is incorrect.');
      return;
    }
    setManageMode('none');
    setNewRecoveryCode(res.recoveryCode || null);
    resetInputs();
    onUnlocked(res.token);
    showToast('Settings PIN updated!');
  };

  const handleRemoveLock = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);
    const { data, error } = await supabase.rpc('remove_settings_lock_pin', {
      p_current_pin: currentPinInput.trim(),
    });
    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    const res = data as { ok?: boolean; error?: string };
    if (!res?.ok) {
      setErrorMsg(res?.error || 'Current PIN is incorrect.');
      return;
    }
    setManageMode('none');
    setNewRecoveryCode(null);
    resetInputs();
    onPinRemoved();
    showToast('Settings Lock removed.');
  };

  const handleLockNow = async () => {
    setBusy(true);
    await supabase.rpc('lock_settings_vault');
    setBusy(false);
    setNewRecoveryCode(null);
    setManageMode('none');
    resetInputs();
    onLocked();
    showToast('Payments & Settings locked!');
  };

  if (vaultStatus === 'loading') {
    return (
      <div className="bg-white rounded-2xl border border-neutral-200 p-12 flex flex-col items-center justify-center gap-3">
        <RefreshCw className="w-6 h-6 animate-spin text-neutral-500" />
        <p className="text-xs font-semibold text-neutral-500">Checking Settings Vault Lock...</p>
      </div>
    );
  }

  if (vaultStatus === 'locked') {
    return (
      <div className="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-10 shadow-xs">
        <div className="max-w-md mx-auto space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-[#171717] text-white flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-rose-600">
              Owner Only Zone
            </p>
            <h2 className="text-2xl font-bold mt-1">Payments &amp; Settings Locked</h2>
            <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
              Razorpay keys, Shiprocket warehouse courier settings, Resend email keys aur Reset
              controls lock hain taaki koi bhi office member galti ya bina permission change na kar
              sake.
            </p>
          </div>

          {(errorMsg || initError) && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-[#E11D48]">
              {errorMsg || initError}
            </div>
          )}

          {!forgotMode ? (
            <form onSubmit={handleUnlock} autoComplete="off" className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                  Owner Settings PIN / Passcode
                </label>
                <div className="relative">
                  <input
                    type={showPin ? 'text' : 'password'}
                    required
                    autoFocus
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="Enter your Settings Lock PIN"
                    className="w-full pl-4 pr-10 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-[#171717]"
                    aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-full bg-[#171717] hover:bg-neutral-800 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition"
              >
                <Unlock className="w-4 h-4" />
                <span>{busy ? 'Verifying...' : 'Unlock Payments & Settings'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  resetInputs();
                  setForgotMode(true);
                }}
                className="w-full text-center text-xs font-semibold text-neutral-500 hover:text-[#171717] pt-1"
              >
                Forgot Settings PIN? Reset using Recovery Code
              </button>
            </form>
          ) : (
            <form onSubmit={handleRecoverPin} autoComplete="off" className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                  One-Time Recovery Code
                </label>
                <input
                  type="text"
                  required
                  value={recoveryInput}
                  onChange={(e) => setRecoveryInput(e.target.value)}
                  placeholder="HC-REC-XXXX-XXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs font-mono uppercase focus:outline-none focus:border-[#171717]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                  New Settings PIN (min 4 characters)
                </label>
                <input
                  type="password"
                  required
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Enter new PIN"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-[#171717]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                  Confirm New PIN
                </label>
                <input
                  type="password"
                  required
                  value={confirmPinInput}
                  onChange={(e) => setConfirmPinInput(e.target.value)}
                  placeholder="Re-enter new PIN"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-[#171717]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-full bg-[#171717] hover:bg-neutral-800 disabled:opacity-60 text-white text-xs font-semibold transition"
              >
                {busy ? 'Resetting...' : 'Reset PIN & Unlock'}
              </button>

              <button
                type="button"
                onClick={() => {
                  resetInputs();
                  setForgotMode(false);
                }}
                className="w-full text-center text-xs font-semibold text-neutral-500 hover:text-[#171717]"
              >
                Back to PIN Unlock
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {vaultStatus === 'sql_needed' && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base text-amber-950">
                Activate Settings Vault Lock (1-Time 10-Second Setup)
              </h2>
              <p className="text-xs text-amber-900 mt-1 leading-relaxed">
                Abhi aapke Supabase database me Settings Lock run nahi hua hai. Ek baar{' '}
                <strong>Copy Lock SQL</strong> dabayein → Supabase SQL Editor kholein → Paste &amp;
                Run karein → phir <strong>Check Again</strong> dabayein. Uske baad aap apna Owner PIN
                set kar payenge.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleCopySql()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#171717] hover:bg-neutral-800 text-white text-xs font-semibold transition"
            >
              {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSql ? 'SQL Copied!' : '1. Copy Lock SQL'}</span>
            </button>

            <a
              href={sqlEditorUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-amber-300 hover:bg-amber-100/60 text-amber-950 text-xs font-semibold transition"
            >
              <span>2. Open Supabase SQL Editor</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              disabled={checkingSql}
              onClick={() => {
                setCheckingSql(true);
                void onRefreshStatus().finally(() => setCheckingSql(false));
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-semibold transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingSql ? 'animate-spin' : ''}`} />
              <span>3. Check Again</span>
            </button>
          </div>
        </div>
      )}

      {vaultStatus === 'no_pin' && (
        <div className="bg-white border-2 border-neutral-900 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#171717] text-white flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base">Set Payments &amp; Settings Lock PIN</h2>
              <p className="text-xs text-neutral-500 mt-0.5 leading-relaxed">
                Apna private PIN banayein (ye admin login password se alag rahega). PIN set karte hi
                koi bhi office member Payments &amp; Settings open ya change nahi kar sakega.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-[#E11D48]">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleCreateFirstPin} autoComplete="off" className="grid sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">
                New PIN / Passcode *
              </label>
              <input
                type={showPin ? 'text' : 'password'}
                required
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Min 4 chars (e.g. 4829)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-[#171717]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">
                Confirm PIN *
              </label>
              <input
                type={showPin ? 'text' : 'password'}
                required
                value={confirmPinInput}
                onChange={(e) => setConfirmPinInput(e.target.value)}
                placeholder="Re-enter PIN"
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-[#171717]"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPin((s) => !s)}
                className="p-2.5 rounded-xl border border-neutral-300 text-neutral-600 hover:bg-neutral-100"
                title={showPin ? 'Hide PIN' : 'Show PIN'}
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#171717] hover:bg-neutral-800 disabled:opacity-60 text-white text-xs font-semibold transition"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{busy ? 'Activating...' : 'Activate Lock'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {vaultStatus === 'unlocked' && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4.5 h-4.5" />
              </div>
              <div>
                <p className="text-xs font-bold text-emerald-950">
                  Payments &amp; Settings Lock Active (Currently Unlocked)
                </p>
                <p className="text-[11px] text-emerald-800">
                  15 minute inactivity ya page refresh par automatically wapas lock ho jayega.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetInputs();
                  setManageMode((m) => (m === 'change' ? 'none' : 'change'));
                }}
                className="px-3.5 py-2 rounded-full bg-white border border-emerald-300 hover:bg-emerald-100/50 text-emerald-950 text-xs font-semibold transition"
              >
                Change PIN
              </button>
              <button
                type="button"
                onClick={() => {
                  resetInputs();
                  setManageMode((m) => (m === 'remove' ? 'none' : 'remove'));
                }}
                className="px-3.5 py-2 rounded-full bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold transition"
              >
                Remove Lock
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleLockNow()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#171717] hover:bg-neutral-800 text-white text-xs font-semibold transition"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock Now</span>
              </button>
            </div>
          </div>

          {newRecoveryCode && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-amber-950">
                  Important: Save Your Recovery Code (Shown Once Only)
                </p>
                <p className="text-[11px] text-amber-900 mt-0.5">
                  Agar kabhi Settings PIN bhool jayein, to is code se reset ho sakta hai:
                </p>
                <p className="text-sm font-mono font-bold text-[#171717] mt-1">{newRecoveryCode}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyRecovery()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#171717] text-white text-xs font-semibold"
                >
                  {copiedRecovery ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedRecovery ? 'Copied' : 'Copy Code'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNewRecoveryCode(null)}
                  className="px-3 py-2 rounded-full border border-amber-300 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                >
                  I Saved It
                </button>
              </div>
            </div>
          )}

          {manageMode === 'change' && (
            <form
              onSubmit={handleChangePin}
              autoComplete="off"
              className="p-4 rounded-xl bg-white border border-emerald-200 space-y-3"
            >
              <p className="text-xs font-bold text-neutral-800">Change Owner Settings PIN</p>
              {errorMsg && (
                <p className="text-xs font-semibold text-[#E11D48]">{errorMsg}</p>
              )}
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  type="password"
                  required
                  value={currentPinInput}
                  onChange={(e) => setCurrentPinInput(e.target.value)}
                  placeholder="Current PIN"
                  className="px-3 py-2 rounded-xl border border-neutral-300 text-xs"
                />
                <input
                  type="password"
                  required
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="New PIN (min 4 chars)"
                  className="px-3 py-2 rounded-xl border border-neutral-300 text-xs"
                />
                <input
                  type="password"
                  required
                  value={confirmPinInput}
                  onChange={(e) => setConfirmPinInput(e.target.value)}
                  placeholder="Confirm New PIN"
                  className="px-3 py-2 rounded-xl border border-neutral-300 text-xs"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-full bg-[#171717] text-white text-xs font-semibold"
                >
                  {busy ? 'Updating...' : 'Update PIN'}
                </button>
                <button
                  type="button"
                  onClick={() => setManageMode('none')}
                  className="px-4 py-2 rounded-full border border-neutral-300 text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {manageMode === 'remove' && (
            <form
              onSubmit={handleRemoveLock}
              autoComplete="off"
              className="p-4 rounded-xl bg-white border border-rose-200 space-y-3"
            >
              <p className="text-xs font-bold text-rose-800">
                Remove Settings Lock? Any logged-in admin will be able to edit keys.
              </p>
              {errorMsg && (
                <p className="text-xs font-semibold text-[#E11D48]">{errorMsg}</p>
              )}
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="password"
                  required
                  value={currentPinInput}
                  onChange={(e) => setCurrentPinInput(e.target.value)}
                  placeholder="Enter Current PIN to confirm"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-neutral-300 text-xs"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-full bg-[#E11D48] text-white text-xs font-semibold"
                >
                  {busy ? 'Removing...' : 'Confirm Remove'}
                </button>
                <button
                  type="button"
                  onClick={() => setManageMode('none')}
                  className="px-4 py-2 rounded-full border border-neutral-300 text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {children}
    </div>
  );
};
