import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarRange,
  CheckCircle2,
  Droplets,
  ExternalLink,
  Loader2,
  Package,
  ShoppingBag,
  Users,
  Wallet,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import {
  computeDairyDashboardMetrics,
  getDairyPayments,
  getMilkDeliveries,
  getMilkSubscriptions,
  updateMilkSubscriptionStatus,
} from '../../services/milkShopService';
import {
  DairyPaymentEntry,
  MilkCustomerSubscription,
  MilkDeliveryLog,
} from '../../types';
import { formatPKR } from '../../data/seedData';
import { useToast } from '../../components/common/Toast';

export const MilkOverviewPage: React.FC = () => {
  const { shopId, shop, publicStorePath, isReadOnly, isExpired, isSuspended, trialInfo } =
    useDashboard();
  const { showToast } = useToast();
  const canEdit = !isReadOnly && !isExpired && !isSuspended;

  const [subscriptions, setSubscriptions] = useState<MilkCustomerSubscription[]>([]);
  const [deliveries, setDeliveries] = useState<MilkDeliveryLog[]>([]);
  const [payments, setPayments] = useState<DairyPaymentEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    if (!shopId || shop?.id !== shopId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [subs, dels, pays] = await Promise.all([
        getMilkSubscriptions(shopId).catch(() => []),
        getMilkDeliveries(shopId).catch(() => []),
        getDairyPayments(shopId).catch(() => []),
      ]);
      setSubscriptions(subs);
      setDeliveries(dels);
      setPayments(pays);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [shopId, shop?.id]);

  if (loading) {
    return (
      <div className="py-20 flex justify-center items-center gap-2 text-xs text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" /> Loading Dairy Store Overview...
      </div>
    );
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const metrics = computeDairyDashboardMetrics(subscriptions, deliveries, payments, todayIso);
  const pendingSignups = subscriptions.filter((s) => s.status === 'Pending');
  const todayDeliveries = deliveries.filter((d) => d.date === todayIso);

  const handleApproveSignup = async (sub: MilkCustomerSubscription) => {
    if (!canEdit) return;
    setBusyId(sub.id);
    try {
      await updateMilkSubscriptionStatus(shopId, sub.id, 'Active');
      showToast(`Activated milk plan for ${sub.customerName}.`, 'success');
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Could not approve subscription.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {shop?.name || 'Milk & Dairy Store'} — Operations Overview
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Morning/evening milk routes, recurring customer plans, retail dairy orders &amp; ledger.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/dashboard/dairy/deliveries"
            className="px-3.5 py-2 bg-[#065F46] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Droplets className="w-3.5 h-3.5" /> Today&apos;s Delivery Sheet
          </Link>
          <Link
            to="/dashboard/dairy/subscriptions"
            className="px-3.5 py-2 border border-slate-200 bg-white rounded-xl text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <CalendarRange className="w-3.5 h-3.5 text-[#065F46]" /> Milk Plans &amp; Subscribers
          </Link>
          <Link
            to={publicStorePath}
            target="_blank"
            className="px-3.5 py-2 border border-slate-200 bg-white rounded-xl text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            Public Dairy Storefront <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {trialInfo.isTrial && !trialInfo.isTrialExpired && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-emerald-900 font-semibold">
            Free Trial Active · <strong className="tabular-nums">{trialInfo.daysRemaining}</strong>{' '}
            {trialInfo.daysRemaining === 1 ? 'day' : 'days'} remaining · Full dairy routes,
            subscriptions &amp; retail storefront active.
          </span>
          <Link
            to="/dashboard/subscription"
            className="px-3 py-1 bg-[#065F46] text-white rounded-lg font-bold whitespace-nowrap"
          >
            View Plans
          </Link>
        </div>
      )}

      {/* Dairy KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Active Subscribers</p>
          <p className="text-2xl font-extrabold text-[#065F46] mt-1 tabular-nums">
            {metrics.activeSubscribers}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Pending Signups</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1 tabular-nums">
            {metrics.pendingSignups}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Today&apos;s Deliveries</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {metrics.deliveredTodayCount}/{metrics.todayDeliveriesTotal}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Litres Delivered Today</p>
          <p className="text-2xl font-extrabold text-sky-700 mt-1 tabular-nums">
            {metrics.litresDeliveredToday} L
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Monthly Collected</p>
          <p className="text-lg font-extrabold text-slate-900 mt-1 tabular-nums">
            {formatPKR(metrics.monthlyPaymentsCollected)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Total Receivable</p>
          <p className="text-lg font-extrabold text-red-700 mt-1 tabular-nums">
            {formatPKR(metrics.totalOutstandingReceivable)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Public Subscription Requests */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#065F46]" /> Pending Subscription Requests
            </h3>
            <Link
              to="/dashboard/dairy/subscriptions"
              className="text-xs font-semibold text-[#065F46]"
            >
              Manage All
            </Link>
          </div>
          {pendingSignups.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No pending subscription requests from your public dairy storefront.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {pendingSignups.slice(0, 6).map((sub) => (
                <div key={sub.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900">{sub.customerName}</p>
                    <p className="text-[11px] text-slate-500">
                      {sub.quantityPerDelivery} {sub.unit} {sub.productName} ({sub.shift}) ·{' '}
                      {sub.deliveryArea || sub.deliveryAddress}
                    </p>
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      disabled={busyId === sub.id}
                      onClick={() => handleApproveSignup(sub)}
                      className="px-3 py-1.5 bg-[#065F46] text-white rounded-lg font-bold inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {busyId === sub.id ? 'Activating...' : 'Approve'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Today's Delivery Snapshot */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Droplets className="w-4 h-4 text-[#065F46]" /> Today&apos;s Route Progress ({todayIso})
            </h3>
            <Link
              to="/dashboard/dairy/deliveries"
              className="text-xs font-semibold text-[#065F46]"
            >
              Open Route Sheet
            </Link>
          </div>
          {todayDeliveries.length === 0 ? (
            <div className="py-8 text-center space-y-2 text-xs">
              <p className="text-slate-500">
                No delivery route sheet generated for today yet.
              </p>
              <Link
                to="/dashboard/dairy/deliveries"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#065F46] text-white rounded-lg font-bold"
              >
                Generate Morning / Evening Sheet
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {todayDeliveries.slice(0, 6).map((d) => (
                <div key={d.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900">
                      {d.customerName}{' '}
                      <span className="text-[11px] font-normal text-slate-400">({d.shift})</span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {d.deliveredQuantity} {d.unit} {d.productName} · {d.deliveryArea || d.deliveryAddress}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                      d.status === 'Delivered'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : d.status === 'Pending'
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  >
                    {d.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Hybrid Dairy + Retail Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <Link
          to="/dashboard/dairy/ledger"
          className="bg-white border border-slate-200 rounded-2xl p-4 hover:border-[#065F46] transition flex items-center gap-3"
        >
          <Wallet className="w-5 h-5 text-[#065F46]" />
          <div>
            <p className="font-bold text-slate-900">Customer Balance Ledger</p>
            <p className="text-[11px] text-slate-500">Collect monthly milk bills &amp; issue receipts</p>
          </div>
        </Link>
        <Link
          to="/dashboard/products"
          className="bg-white border border-slate-200 rounded-2xl p-4 hover:border-[#065F46] transition flex items-center gap-3"
        >
          <Package className="w-5 h-5 text-[#065F46]" />
          <div>
            <p className="font-bold text-slate-900">Retail Dairy Catalog</p>
            <p className="text-[11px] text-slate-500">Milk, dahi, lassi, butter &amp; desi ghee rates</p>
          </div>
        </Link>
        <Link
          to="/dashboard/orders"
          className="bg-white border border-slate-200 rounded-2xl p-4 hover:border-[#065F46] transition flex items-center gap-3"
        >
          <ShoppingBag className="w-5 h-5 text-[#065F46]" />
          <div>
            <p className="font-bold text-slate-900">Online Storefront Orders</p>
            <p className="text-[11px] text-slate-500">One-time dairy cart &amp; self-pickup orders</p>
          </div>
        </Link>
      </div>
    </div>
  );
};
