import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Phone,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isValidPakistaniPhone } from '../../data/seedData';
import { AccountType, ACCOUNT_TYPE_OPTIONS } from '../../config/registration';

interface SharedAuthStepProps {
  accountType: AccountType;
  onAuthenticated?: (info: {
    uid: string;
    email: string;
    name: string;
    phone: string;
    method: 'google' | 'email' | 'existing';
  }) => void;
  defaultName?: string;
  defaultEmail?: string;
  defaultPhone?: string;
}

export const SharedAuthStep: React.FC<SharedAuthStepProps> = ({
  accountType,
  onAuthenticated,
  defaultName = '',
  defaultEmail = '',
  defaultPhone = '',
}) => {
  const {
    currentUser,
    userProfile,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    resetPassword,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<'signup' | 'login' | 'forgot'>('signup');
  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState(defaultPhone);
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const selectedMeta =
    ACCOUNT_TYPE_OPTIONS.find((o) => o.id === accountType) || ACCOUNT_TYPE_OPTIONS[0];

  if (currentUser) {
    return (
      <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#065F46] text-white font-bold text-sm flex items-center justify-center shrink-0">
            {(userProfile?.displayName || currentUser.displayName || currentUser.email || 'U')[0].toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#065F46] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              Signed in &amp; verified
            </p>
            <p className="text-sm font-extrabold text-slate-900 truncate">
              {userProfile?.displayName || currentUser.displayName || 'Account Holder'}
            </p>
            <p className="text-xs text-slate-600 truncate ltr-isolate">{currentUser.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => logout()}
          className="px-3.5 py-2 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 self-start sm:self-auto shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          Switch Account
        </button>
      </div>
    );
  }

  const handleGoogle = async () => {
    setError(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await loginWithGoogle();
      if (onAuthenticated) {
        onAuthenticated({
          uid: '',
          email: '',
          name: '',
          phone: phone.trim(),
          method: 'google',
        });
      }
    } catch (err: any) {
      setError(err?.message || 'Google sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'forgot') {
        await resetPassword(cleanEmail);
        setInfoMsg(`Password reset email sent to ${cleanEmail}. Check your inbox.`);
        setMode('login');
        return;
      }

      if (mode === 'login') {
        if (!password) {
          setError('Please enter your password.');
          return;
        }
        await loginWithEmail(cleanEmail, password);
        onAuthenticated?.({
          uid: '',
          email: cleanEmail,
          name: '',
          phone: phone.trim(),
          method: 'existing',
        });
        return;
      }

      // Sign Up mode
      const cleanName = name.trim();
      if (!cleanName) {
        setError('Please enter your full name.');
        return;
      }
      if (phone.trim() && !isValidPakistaniPhone(phone.trim())) {
        setError('Please enter a valid Pakistani mobile number (e.g. 03001234567) or leave it blank.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }

      try {
        await registerWithEmail(cleanName, cleanEmail, password, phone.trim() || undefined);
        onAuthenticated?.({
          uid: '',
          email: cleanEmail,
          name: cleanName,
          phone: phone.trim(),
          method: 'email',
        });
      } catch (regErr: any) {
        const msg = String(regErr?.message || '').toLowerCase();
        if (msg.includes('already exists') || msg.includes('email-already-in-use')) {
          try {
            await loginWithEmail(cleanEmail, password);
            setInfoMsg('Welcome back! Signed in to your existing account without creating a duplicate.');
            onAuthenticated?.({
              uid: '',
              email: cleanEmail,
              name: cleanName,
              phone: phone.trim(),
              method: 'existing',
            });
          } catch {
            setMode('login');
            setError(
              'An account with this email already exists. Please sign in with your existing password or reset it below.'
            );
          }
        } else {
          throw regErr;
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            {mode === 'signup'
              ? `Create Your ${selectedMeta.shortLabel} Login`
              : mode === 'login'
              ? 'Sign In to Existing Account'
              : 'Reset Your Password'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {mode === 'signup'
              ? 'Authenticate once with Google or email, then complete your tailored setup.'
              : mode === 'login'
              ? 'Existing accounts continue directly without creating duplicate accounts.'
              : 'We will send a password recovery link to your registered email.'}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold self-start">
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`px-3.5 py-1.5 rounded-lg transition ${
              mode === 'signup'
                ? 'bg-[#065F46] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            New Account
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`px-3.5 py-1.5 rounded-lg transition ${
              mode === 'login'
                ? 'bg-[#065F46] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sign In
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {infoMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{infoMsg}</span>
        </div>
      )}

      {mode !== 'forgot' && (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogle}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 font-bold text-xs sm:text-sm hover:bg-slate-50 transition shadow-xs disabled:opacity-60 cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            {busy ? 'Connecting...' : 'Continue with Google'}
          </button>

          <div className="relative flex items-center justify-center text-[11px] text-slate-400">
            <span className="bg-slate-50 px-3 z-10 uppercase tracking-wider font-medium">
              Or continue with email
            </span>
            <div className="absolute inset-x-0 h-px bg-slate-200" />
          </div>
        </>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute start-3 top-3" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Muhammad Ali"
                    className="w-full ps-9 pe-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mobile Number <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute start-3 top-3" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0300 1234567"
                    className="w-full ps-9 pe-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                  />
                </div>
              </div>
            </>
          )}

          <div className={mode === 'signup' ? '' : 'sm:col-span-2'}>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute start-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full ps-9 pe-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46] ltr-isolate"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div className={mode === 'signup' ? '' : 'sm:col-span-2'}>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  Password *
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError(null);
                    }}
                    className="text-[11px] font-semibold text-[#065F46] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute start-3 top-3" />
                <input
                  type="password"
                  required
                  minLength={mode === 'signup' ? 6 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'Min 6 characters' : '••••••••'}
                  className="w-full ps-9 pe-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46] ltr-isolate"
                />
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full py-3 px-4 bg-[#065F46] hover:bg-emerald-900 disabled:opacity-60 text-white rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer"
        >
          {busy ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : mode === 'signup' ? (
            <>
              <UserPlus className="w-4 h-4" />
              Create Account &amp; Continue
            </>
          ) : mode === 'login' ? (
            <>
              <LogIn className="w-4 h-4" />
              Sign In &amp; Continue
            </>
          ) : (
            <>
              <KeyRound className="w-4 h-4" />
              Send Reset Link
            </>
          )}
        </button>

        {mode === 'forgot' && (
          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className="text-xs font-semibold text-[#065F46] hover:underline"
            >
              Back to Sign In
            </button>
          </div>
        )}
      </form>
    </div>
  );
};
