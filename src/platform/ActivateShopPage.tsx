import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Store,
  MailCheck,
  ShieldAlert,
  Loader2,
  ArrowRight,
  RefreshCw,
  LogOut,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BUSINESS_TYPE_OPTIONS } from '../data/seedData';
import { buildIndustryPublicPath } from '../config/industryConfig';
import { BrandLogo } from '../components/common/BrandLogo';

export const ActivateShopPage: React.FC = () => {
  const {
    currentUser,
    loading,
    workspaceResolutionState,
    workspaceError,
    retryWorkspaceResolution,
    pendingMerchantInvites,
    shopMemberships,
    claimMerchantInvite,
    resendVerificationEmail,
    reloadCurrentUser,
    logout,
  } = useAuth();
  const navigate = useNavigate();

  const [busyId, setBusyId] = useState<string | null>(null);
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSentMsg, setEmailSentMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (loading || workspaceResolutionState === 'loading') {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center p-6 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#065F46]" />
        <p className="text-xs font-semibold text-slate-600">Checking store activation invitations...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (workspaceResolutionState === 'error') {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-rose-200 rounded-2xl p-7 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-rose-600 mx-auto" />
          <h1 className="text-lg font-extrabold text-slate-900">Unable to Check Store Invitations</h1>
          <p className="text-xs text-slate-600">
            {workspaceError || 'Database connection error. Please retry.'}
          </p>
          <button
            type="button"
            onClick={() => retryWorkspaceResolution()}
            className="w-full py-2.5 bg-[#065F46] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (pendingMerchantInvites.length === 0) {
    if (shopMemberships.length > 1) return <Navigate to="/select-shop" replace />;
    if (shopMemberships.length === 1) return <Navigate to="/dashboard" replace />;
    return <Navigate to="/register" replace />;
  }

  const isEmailVerified = Boolean(currentUser.emailVerified);

  const handleSendVerification = async () => {
    setError(null);
    setEmailSentMsg(null);
    setSendingEmail(true);
    try {
      await resendVerificationEmail();
      setEmailSentMsg(`Verification link sent to ${currentUser.email}. Check your inbox or spam folder.`);
    } catch (err: any) {
      setError(err?.message || 'Could not send verification email.');
    } finally {
      setSendingEmail(false);
    }
  };

  const handleRefreshVerification = async () => {
    setError(null);
    setVerifyingEmail(true);
    try {
      const updated = await reloadCurrentUser();
      if (updated && !updated.emailVerified) {
        setError('Your email is still marked as unverified. Click the link in your inbox first, then refresh.');
      }
    } catch (err: any) {
      setError(err?.message || 'Could not refresh verification status.');
    } finally {
      setVerifyingEmail(false);
    }
  };

  const handleActivate = async (inviteId?: string) => {
    setError(null);
    setBusyId(inviteId || 'all');
    try {
      const res = await claimMerchantInvite(inviteId);
      if (res.claimedCount > 0) {
        navigate('/dashboard', { replace: true });
      } else {
        setError('No matching pending invitation could be activated. Please refresh and try again.');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to activate assigned store.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] py-10 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center">
            <BrandLogo variant="full" tone="dark" size="md" />
          </Link>
          <button
            type="button"
            onClick={() => logout().then(() => navigate('/login'))}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-[#065F46] flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                Activate Your Assigned Store
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Signed in as <strong>{currentUser.email}</strong>. Platform administration assigned{' '}
                {pendingMerchantInvites.length === 1 ? 'a store' : `${pendingMerchantInvites.length} stores`}{' '}
                to your email address.
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium">
              {error}
            </div>
          )}

          {emailSentMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-medium">
              {emailSentMsg}
            </div>
          )}

          {!isEmailVerified ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
              <div className="flex items-start gap-2.5 text-amber-950">
                <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-bold">Email Verification Required Before Store Claiming</p>
                  <p className="text-amber-900 leading-relaxed">
                    For multi-tenant security, only a verified owner of{' '}
                    <strong>{currentUser.email}</strong> can activate ownership of an invited store.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={sendingEmail}
                  onClick={handleSendVerification}
                  className="px-4 py-2 bg-amber-900 hover:bg-amber-950 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  {sendingEmail ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <MailCheck className="w-3.5 h-3.5" />
                  )}
                  Send Verification Email
                </button>
                <button
                  type="button"
                  disabled={verifyingEmail}
                  onClick={handleRefreshVerification}
                  className="px-4 py-2 bg-white border border-amber-300 hover:bg-amber-100/50 text-amber-950 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  {verifyingEmail ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  I Have Verified — Refresh Status
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-[#065F46] shrink-0" />
              Email verified. You can activate your store ownership immediately.
            </div>
          )}

          <div className="space-y-3">
            {pendingMerchantInvites.map((inv) => {
              const industryLabel =
                BUSINESS_TYPE_OPTIONS.find((b) => b.value === inv.businessType)?.label ||
                'Business Store';
              const publicPath = buildIndustryPublicPath(inv.shopSlug || inv.shopId, inv.businessType);
              return (
                <div
                  key={inv.id}
                  className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">{inv.shopName}</h2>
                    <p className="text-[11px] font-mono text-slate-500 mt-0.5">{publicPath}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {industryLabel} · Assigned to {inv.merchantEmail}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!isEmailVerified || busyId !== null}
                    onClick={() => handleActivate(inv.id)}
                    className="px-4 py-2.5 bg-[#065F46] hover:bg-emerald-900 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    {busyId === inv.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        Activate &amp; Open Dashboard <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
