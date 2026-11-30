import React, { useMemo } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Store,
  ArrowRight,
  ExternalLink,
  Loader2,
  AlertTriangle,
  RefreshCw,
  LogOut,
  ShieldCheck,
  Plus,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BUSINESS_TYPE_OPTIONS } from '../data/seedData';
import { buildIndustryPublicPath } from '../config/industryConfig';
import { getShopSubscriptionStatus } from '../services/platformService';
import { BrandLogo } from '../components/common/BrandLogo';

export const SelectShopPage: React.FC = () => {
  const {
    currentUser,
    loading,
    isBlocked,
    isSuperAdmin,
    workspaceResolutionState,
    workspaceError,
    retryWorkspaceResolution,
    assignedShops,
    shopMemberships,
    pendingMerchantInvites,
    activeShopId,
    setActiveShopId,
    logout,
  } = useAuth();
  const navigate = useNavigate();

  const mergedShops = useMemo(() => {
    const shopById = new Map(assignedShops.map((s) => [s.id, s]));
    const items = shopMemberships.map((m) => {
      const s = shopById.get(m.shopId);
      return {
        shopId: m.shopId,
        name: s?.name || m.shopName || m.shopId,
        slug: s?.slug || m.shopSlug || m.shopId,
        logoUrl: s?.logoUrl || '',
        businessType: s?.businessType || 'general_store',
        city: s?.city || '',
        status: s?.shopStatus || s?.status || 'active',
        role: m.role,
        shop: s || null,
      };
    });

    for (const s of assignedShops) {
      if (!items.some((it) => it.shopId === s.id)) {
        items.push({
          shopId: s.id,
          name: s.name || s.id,
          slug: s.slug || s.id,
          logoUrl: s.logoUrl || '',
          businessType: s.businessType || 'general_store',
          city: s.city || '',
          status: s.shopStatus || s.status || 'active',
          role: 'shop_owner',
          shop: s,
        });
      }
    }

    return items;
  }, [assignedShops, shopMemberships]);

  if (loading || workspaceResolutionState === 'loading') {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center p-6 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#065F46]" />
        <p className="text-xs font-semibold text-slate-600">Loading your assigned stores...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (isBlocked) {
    return <Navigate to="/restricted" replace />;
  }

  if (workspaceResolutionState === 'error') {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-rose-200 rounded-2xl p-7 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-rose-600 mx-auto" />
          <h1 className="text-lg font-extrabold text-slate-900">Unable to Load Store Workspaces</h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            {workspaceError || 'Database connection could not be verified. Your stores remain safe.'}
          </p>
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => retryWorkspaceResolution()}
              className="flex-1 py-2.5 bg-[#065F46] hover:bg-emerald-900 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry Connection
            </button>
            <button
              type="button"
              onClick={() => logout().then(() => navigate('/login'))}
              className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (mergedShops.length === 0) {
    if (pendingMerchantInvites.length > 0) {
      return <Navigate to="/activate-shop" replace />;
    }
    if (!isSuperAdmin) {
      return <Navigate to="/register" replace />;
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center">
            <BrandLogo variant="full" tone="dark" size="md" />
          </Link>
          <div className="flex items-center gap-2.5 text-xs">
            <span className="text-slate-500 hidden sm:inline">{currentUser.email}</span>
            {isSuperAdmin && (
              <Link
                to="/super-admin"
                className="px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-[#065F46] font-bold flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Super Admin
              </Link>
            )}
            <button
              type="button"
              onClick={() => logout().then(() => navigate('/login'))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Select Store Workspace</h1>
              <p className="text-xs text-slate-500 mt-1">
                Choose which assigned business dashboard you want to manage. Each workspace keeps its own isolated data.
              </p>
            </div>
            <Link
              to="/register"
              className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 self-start"
            >
              <Plus className="w-3.5 h-3.5" /> Open Another Store
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mergedShops.map((item) => {
              const industryLabel =
                BUSINESS_TYPE_OPTIONS.find((b) => b.value === item.businessType)?.label ||
                'General Store';
              const publicPath = buildIndustryPublicPath(item.slug, item.businessType);
              const subStatus = getShopSubscriptionStatus(item.shop);
              const isSelected = activeShopId === item.shopId;
              const isSuspended = item.status === 'suspended';

              return (
                <div
                  key={item.shopId}
                  className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition ${
                    isSelected
                      ? 'border-[#065F46] bg-emerald-50/30 ring-1 ring-[#065F46]'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {item.logoUrl ? (
                        <img
                          src={item.logoUrl}
                          alt={item.name}
                          className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-[#065F46] text-white flex items-center justify-center font-extrabold text-base shrink-0">
                          {item.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h2 className="text-sm font-extrabold text-slate-900 truncate">{item.name}</h2>
                          {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-[#065F46] shrink-0" />}
                        </div>
                        <p className="text-[11px] font-mono text-slate-500 truncate">{publicPath}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {industryLabel} {item.city ? `· ${item.city}` : ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {item.role.replace('_', ' ')}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded ${
                        item.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : isSuspended
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.status}
                    </span>
                    {item.shop && (
                      <span
                        className={`px-2 py-0.5 rounded ${
                          subStatus.isExpired
                            ? 'bg-amber-100 text-amber-900'
                            : subStatus.isTrial
                            ? 'bg-sky-100 text-sky-900'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {subStatus.isTrial && !subStatus.isTrialExpired
                          ? `Trial · ${subStatus.daysRemaining}d left`
                          : subStatus.isExpired
                          ? 'Plan Expired'
                          : item.shop.subscription?.planName || 'Active'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      disabled={isSuspended}
                      onClick={() => {
                        setActiveShopId(item.shopId);
                        navigate('/dashboard');
                      }}
                      className="flex-1 py-2.5 px-3 bg-[#065F46] hover:bg-emerald-900 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <Store className="w-3.5 h-3.5" />
                      {isSuspended ? 'Store Suspended' : 'Open Dashboard'}
                      {!isSuspended && <ArrowRight className="w-3.5 h-3.5" />}
                    </button>
                    <Link
                      to={publicPath}
                      target="_blank"
                      className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600"
                      title="Open Public Storefront"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
