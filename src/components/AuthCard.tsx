import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface AuthCardProps {
  redirectPath?: string;
  onSuccess?: () => void;
  title?: string;
  subtitle?: string;
}

const GoogleLogo: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4.5 h-4.5 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.3 0 6.08-1.09 8.105-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.225 1.18-3.24 0-5.99-2.19-6.97-5.14H1.02v3.14C3.035 21.175 7.21 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.03 14.03A7.2 7.2 0 0 1 4.65 12c0-.71.13-1.4.38-2.03V6.83H1.02A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.02 5.17l4.01-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.035 2.825 1.02 6.83l4.01 3.14c.98-2.95 3.73-5.22 6.97-5.22z"
    />
  </svg>
);

export const AuthCard: React.FC<AuthCardProps> = ({
  redirectPath,
  onSuccess,
  title,
  subtitle,
}) => {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, sendPasswordReset } = useStore();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleGoogle = async () => {
    setFeedback(null);
    setGoogleLoading(true);
    const res = await signInWithGoogle(redirectPath);
    if (!res.ok) {
      setGoogleLoading(false);
      setFeedback({ type: 'err', text: res.message || 'Unable to start Google sign-in.' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setLoading(true);

    if (mode === 'forgot') {
      const res = await sendPasswordReset(email);
      setLoading(false);
      if (res.ok) {
        setFeedback({
          type: 'ok',
          text: res.message || 'Password reset email sent. Check your inbox.',
        });
      } else {
        setFeedback({ type: 'err', text: res.message || 'Failed to send reset link.' });
      }
      return;
    }

    if (mode === 'login') {
      const res = await signInWithEmail(email, password);
      setLoading(false);
      if (res.ok) {
        onSuccess?.();
      } else {
        setFeedback({ type: 'err', text: res.message || 'Invalid email or password.' });
      }
      return;
    }

    const res = await signUpWithEmail(fullName, email, password);
    setLoading(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.message || 'Unable to create account.' });
      return;
    }
    if (res.needsEmailConfirm) {
      setFeedback({
        type: 'ok',
        text:
          res.message ||
          'Account created! Check your email inbox/spam and click the confirmation link to sign in.',
      });
      setMode('login');
    } else {
      onSuccess?.();
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 shadow-sm space-y-5">
      <div className="text-center space-y-1">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#171717]">
          {title ||
            (mode === 'login'
              ? 'Sign in to Your Account'
              : mode === 'signup'
              ? 'Create Your Account'
              : 'Reset Password')}
        </h2>
        <p className="text-xs text-neutral-500">
          {subtitle ||
            'Track your orders, save delivery addresses, and check out faster across devices.'}
        </p>
      </div>

      {mode !== 'forgot' && (
        <>
          <div className="grid grid-cols-2 p-1 rounded-full bg-[#F5F5F5] border border-neutral-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setFeedback(null);
              }}
              className={`py-2.5 rounded-full transition ${
                mode === 'login' ? 'bg-[#171717] text-white' : 'text-neutral-600 hover:text-[#171717]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setFeedback(null);
              }}
              className={`py-2.5 rounded-full transition ${
                mode === 'signup' ? 'bg-[#171717] text-white' : 'text-neutral-600 hover:text-[#171717]'
              }`}
            >
              Create Account
            </button>
          </div>

          <button
            type="button"
            disabled={googleLoading}
            onClick={handleGoogle}
            className="w-full py-3 px-4 rounded-full border border-neutral-300 bg-white hover:bg-neutral-50 text-[#171717] text-sm font-semibold flex items-center justify-center gap-2.5 transition disabled:opacity-60"
          >
            <GoogleLogo />
            <span>{googleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
          </button>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-neutral-200 w-full" />
            <span className="bg-white px-3 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              or with email
            </span>
          </div>
        </>
      )}

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-semibold border flex items-start gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-[#E11D48] border-rose-200'
          }`}
        >
          {feedback.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'signup' && (
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">Full Name *</label>
            <div className="relative">
              <User className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Rohan Patel"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-neutral-700 mb-1.5">Email Address *</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
            />
          </div>
        </div>

        {mode !== 'forgot' && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-neutral-700">Password *</label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setFeedback(null);
                  }}
                  className="text-[11px] font-semibold text-neutral-500 hover:text-[#171717] underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'Minimum 6 characters' : 'Enter password'}
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 rounded-full bg-[#171717] hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider transition disabled:opacity-60"
        >
          {loading
            ? 'Please wait...'
            : mode === 'login'
            ? 'Sign In'
            : mode === 'signup'
            ? 'Create Account'
            : 'Send Reset Link'}
        </button>

        {mode === 'forgot' && (
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setFeedback(null);
            }}
            className="w-full text-xs font-semibold text-neutral-600 hover:text-[#171717] underline"
          >
            Back to Sign In
          </button>
        )}
      </form>
    </div>
  );
};
