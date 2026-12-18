import React, { useEffect, useMemo, useState } from 'react';
import {
  CreditCard,
  Banknote,
  CheckCircle2,
  Clock,
  RotateCcw,
  AlertTriangle,
  Copy,
  Check,
  Loader2,
  ShieldCheck,
  X,
  RefreshCw,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';
import { formatPKR } from '../../data/seedData';
import {
  confirmCashPayment,
  getGatewayStatuses,
  getRestaurantAppOrigin,
  getRestaurantSettings,
  recordPaymentRefund,
  saveRestaurantSettings,
  subscribeRestaurantOrders,
  subscribeRestaurantPayments,
} from '../../services/restaurantService';
import {
  buildDefaultRestaurantSettings,
  getEffectiveRestaurantAdminConfig,
  roundPkr,
} from '../../utils/restaurantDomain';
import type {
  RestaurantGatewayStatus,
  RestaurantOrder,
  RestaurantPayment,
  RestaurantPaymentProvider,
  RestaurantPaymentStatus,
  RestaurantSettings,
} from '../../types/restaurant';

type OnlineProvider = Exclude<RestaurantPaymentProvider, 'cash'>;

const PAYMENT_STATUS_STYLES: Record<RestaurantPaymentStatus, string> = {
  paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  unpaid: 'bg-slate-100 text-slate-700 border-slate-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  refunded: 'bg-slate-100 text-slate-600 border-slate-300',
};

const PROVIDER_LABELS: Record<RestaurantPaymentProvider, string> = {
  cash: 'Cash',
  safepay: 'Safepay',
  jazzcash: 'JazzCash',
  easypaisa: 'Easypaisa',
};

export const RestaurantPaymentsPage: React.FC = () => {
  const { shopId, shop, isReadOnly, hasPermission } = useDashboard();
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const canManage = hasPermission('restaurant_payments') && !isReadOnly;
  const adminConfig = useMemo(
    () => getEffectiveRestaurantAdminConfig(shop?.restaurantConfig),
    [shop?.restaurantConfig]
  );

  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [payments, setPayments] = useState<RestaurantPayment[]>([]);
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [gateways, setGateways] = useState<RestaurantGatewayStatus[]>([]);
  const [webhookSettlementReady, setWebhookSettlementReady] = useState(false);
  const [backendUnavailable, setBackendUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshingGateways, setRefreshingGateways] = useState(false);
  const [togglingProvider, setTogglingProvider] = useState<OnlineProvider | null>(null);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const [ledgerFilter, setLedgerFilter] = useState<'all' | RestaurantPaymentStatus>('all');
  const [cashModalOrder, setCashModalOrder] = useState<RestaurantOrder | null>(null);
  const [cashNotes, setCashNotes] = useState('');
  const [submittingCash, setSubmittingCash] = useState(false);

  const [refundModalPayment, setRefundModalPayment] = useState<RestaurantPayment | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [submittingRefund, setSubmittingRefund] = useState(false);

  const loadGateways = async () => {
    setRefreshingGateways(true);
    try {
      const res = await getGatewayStatuses();
      setGateways(res.gateways);
      setWebhookSettlementReady(res.webhookSettlementReady);
      setBackendUnavailable(res.backendUnavailable);
    } catch (err: any) {
      showToast(err?.message || 'Could not check payment gateway status.', 'error');
    } finally {
      setRefreshingGateways(false);
    }
  };

  useEffect(() => {
    if (!shopId) return;
    let active = true;
    const unsubOrders = subscribeRestaurantOrders(
      shopId,
      (list) => setOrders(list),
      () => showToast('Unable to load restaurant orders.', 'error')
    );
    const unsubPayments = subscribeRestaurantPayments(
      shopId,
      (list) => setPayments(list),
      () => showToast('Unable to load payment records.', 'error')
    );

    (async () => {
      try {
        const [loadedSettings, gwRes] = await Promise.all([
          getRestaurantSettings(shopId),
          getGatewayStatuses(),
        ]);
        if (!active) return;
        setSettings(
          loadedSettings ||
            buildDefaultRestaurantSettings({
              shopId,
              name: shop?.name || 'Restaurant',
              contactPhone: shop?.ownerPhone || '',
              contactEmail: shop?.ownerEmail || '',
              city: shop?.city || '',
            })
        );
        setGateways(gwRes.gateways);
        setWebhookSettlementReady(gwRes.webhookSettlementReady);
        setBackendUnavailable(gwRes.backendUnavailable);
      } catch (err: any) {
        if (active) showToast(err?.message || 'Failed to load payment configuration.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
      unsubOrders();
      unsubPayments();
    };
  }, [shopId]);

  const metrics = useMemo(() => {
    let cashCollected = 0;
    let onlineCollected = 0;
    let pendingAmount = 0;
    for (const o of orders) {
      const total = Math.max(0, Number(o.total || 0));
      if (o.paymentStatus === 'paid') {
        if (o.paymentMethod === 'cash') cashCollected = roundPkr(cashCollected + total);
        else onlineCollected = roundPkr(onlineCollected + total);
      } else if (
        o.status !== 'cancelled' &&
        o.status !== 'rejected' &&
        (o.paymentStatus === 'unpaid' || o.paymentStatus === 'pending')
      ) {
        pendingAmount = roundPkr(pendingAmount + total);
      }
    }
    const refunded = payments
      .filter((p) => p.status === 'refunded')
      .reduce((sum, p) => roundPkr(sum + Number(p.refundedAmount ?? p.amount ?? 0)), 0);
    return { cashCollected, onlineCollected, pendingAmount, refunded };
  }, [orders, payments]);

  const unpaidOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status !== 'cancelled' &&
          o.status !== 'rejected' &&
          (o.paymentStatus === 'unpaid' || o.paymentStatus === 'pending' || o.paymentStatus === 'failed')
      ),
    [orders]
  );

  const filteredPayments = useMemo(() => {
    if (ledgerFilter === 'all') return payments;
    return payments.filter((p) => p.status === ledgerFilter);
  }, [payments, ledgerFilter]);

  const ordersById = useMemo(() => {
    const map = new Map<string, RestaurantOrder>();
    orders.forEach((o) => map.set(o.id, o));
    return map;
  }, [orders]);

  const handleToggleProvider = async (gw: RestaurantGatewayStatus) => {
    if (!shopId || !settings || !canManage) return;
    const current = new Set<OnlineProvider>(settings.enabledOnlineProviders || []);
    const isCurrentlyEnabled = current.has(gw.provider);
    if (!isCurrentlyEnabled) {
      if (!adminConfig.onlinePaymentsEnabled) {
        showToast('Online payments are not enabled for this restaurant by Super Admin.', 'error');
        return;
      }
      if (!gw.configured) {
        showToast(`${gw.label} is not yet activated on the server.`, 'error');
        return;
      }
      current.add(gw.provider);
    } else {
      current.delete(gw.provider);
    }
    setTogglingProvider(gw.provider);
    try {
      const updated = await saveRestaurantSettings(shopId, {
        ...settings,
        enabledOnlineProviders: Array.from(current),
      });
      setSettings(updated);
      showToast(
        `${gw.label} ${current.has(gw.provider) ? 'enabled' : 'disabled'} for checkout.`,
        'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'Failed to update gateway setting.', 'error');
    } finally {
      setTogglingProvider(null);
    }
  };

  const handleCopyWebhook = async (fullUrl: string) => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedPath(fullUrl);
      showToast('Webhook URL copied to clipboard.', 'success');
      window.setTimeout(() => setCopiedPath((prev) => (prev === fullUrl ? null : prev)), 2000);
    } catch {
      showToast('Unable to copy automatically. Select and copy the URL manually.', 'info');
    }
  };

  const handleConfirmCash = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || !cashModalOrder || !canManage) return;
    setSubmittingCash(true);
    try {
      await confirmCashPayment(
        shopId,
        cashModalOrder,
        currentUser?.uid || 'merchant',
        currentUser?.email || 'merchant',
        cashNotes
      );
      showToast(`Cash payment recorded for ${cashModalOrder.orderNumber}.`, 'success');
      setCashModalOrder(null);
      setCashNotes('');
    } catch (err: any) {
      showToast(err?.message || 'Failed to confirm cash payment.', 'error');
    } finally {
      setSubmittingCash(false);
    }
  };

  const handleConfirmRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || !refundModalPayment || !canManage) return;
    if (!refundReason.trim()) {
      showToast('Please enter a refund reason.', 'error');
      return;
    }
    setSubmittingRefund(true);
    try {
      await recordPaymentRefund(
        shopId,
        refundModalPayment,
        ordersById.get(refundModalPayment.orderId),
        refundReason
      );
      showToast(`Refund recorded for ${refundModalPayment.orderNumber}.`, 'success');
      setRefundModalPayment(null);
      setRefundReason('');
    } catch (err: any) {
      showToast(err?.message || 'Failed to record refund.', 'error');
    } finally {
      setSubmittingRefund(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2 text-[#065F46]" />
        Loading payments and reconciliation...
      </div>
    );
  }

  const origin = getRestaurantAppOrigin();

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Payments &amp; Gateways</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Confirm cash collections, inspect online gateway readiness, and reconcile verified payments.
          </p>
        </div>
        <button
          type="button"
          onClick={loadGateways}
          disabled={refreshingGateways}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${refreshingGateways ? 'animate-spin' : ''}`} />
          Refresh Gateway Status
        </button>
      </div>

      {!hasPermission('restaurant_payments') && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>
            You have view-only access to payments. Only authorized owners, managers, or cashiers can confirm cash receipts or record refunds.
          </span>
        </div>
      )}

      {/* Reconciliation KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Collected Cash</span>
            <Banknote className="w-4 h-4 text-[#065F46]" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatPKR(metrics.cashCollected)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Verified paid cash orders</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Collected Online</span>
            <CreditCard className="w-4 h-4 text-[#065F46]" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatPKR(metrics.onlineCollected)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Webhook-verified settlements</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Pending Payment</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatPKR(metrics.pendingAmount)}
          </p>
          <p className="text-xs text-slate-500 mt-1">{unpaidOrders.length} open unpaid order(s)</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Refunded</span>
            <RotateCcw className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatPKR(metrics.refunded)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Recorded refunds in ledger</p>
        </div>
      </div>

      {/* Unpaid / Pending Queue */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Awaiting Payment</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Cash orders start unpaid until staff confirms collection. Online payments update automatically after signed webhook verification.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md tabular-nums">
            {unpaidOrders.length} pending
          </span>
        </div>

        {unpaidOrders.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">
            <CheckCircle2 className="w-6 h-6 text-[#065F46] mx-auto mb-2" />
            All active orders are settled.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Table</th>
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {unpaidOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {order.orderNumber}
                      <div className="text-xs font-normal text-slate-500">
                        {new Date(order.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{order.tableName}</td>
                    <td className="px-4 py-3 text-slate-700">{order.customerName}</td>
                    <td className="px-4 py-3 text-slate-600 capitalize">
                      {PROVIDER_LABELS[order.paymentProvider] || order.paymentMethod}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border capitalize ${
                          PAYMENT_STATUS_STYLES[order.paymentStatus]
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatPKR(order.total)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={!canManage}
                        onClick={() => {
                          setCashModalOrder(order);
                          setCashNotes('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#065F46] text-white text-xs font-semibold hover:bg-[#054E3A] disabled:opacity-50"
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        Confirm Cash Received
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Online Payment Gateways */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Online Payment Gateways</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Gateway credentials stay strictly on your Node.js server or Firebase Cloud Functions. Unconfigured gateways cannot be activated at checkout.
            </p>
          </div>
        </div>

        {!adminConfig.onlinePaymentsEnabled && (
          <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-slate-600" />
            <span>
              Online checkout is currently disabled for this restaurant by Super Admin. Cash payments remain available.
            </span>
          </div>
        )}

        {backendUnavailable && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>
              No connected Node.js backend API was detected (typical on static GitHub Pages hosting). Deploy the Express server or Firebase Blaze Cloud Functions with gateway environment variables to accept online payments.
            </span>
          </div>
        )}

        {!backendUnavailable && !webhookSettlementReady && (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-slate-500" />
            <span>
              Online payment gateways are optional and currently not active. Cash payments work immediately. Orders are never marked paid from customer redirects alone — automatic settlement activates once server-side webhook verification is configured on your Node.js server or Cloud Functions.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {gateways.map((gw) => {
            const isEnabled = Boolean(settings?.enabledOnlineProviders?.includes(gw.provider));
            const webhookUrl = `${origin}${gw.webhookPath}?shopId=${encodeURIComponent(shopId)}`;
            const canToggleOn = gw.configured && adminConfig.onlinePaymentsEnabled && canManage;
            return (
              <div
                key={gw.provider}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{gw.label}</h3>
                      <p className="text-xs text-slate-500 mt-0.5 capitalize">
                        {gw.configured ? `Environment: ${gw.environment}` : 'Optional gateway — disabled'}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap ${
                        gw.configured
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {gw.configured ? 'Configured' : 'Not Configured'}
                    </span>
                  </div>

                  {!gw.configured && (
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        Not configured. Add real merchant credentials on your backend server later to activate online checkout. Cash ordering continues working without this gateway.
                      </p>
                    </div>
                  )}

                  <div>
                    <p className="text-[11px] font-medium text-slate-600 mb-1">Webhook Callback URL</p>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        readOnly
                        value={webhookUrl}
                        aria-label={`${gw.label} webhook URL`}
                        className="flex-1 min-w-0 text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-md px-2 py-1.5 text-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() => handleCopyWebhook(webhookUrl)}
                        className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
                        title="Copy webhook URL"
                      >
                        {copiedPath === webhookUrl ? (
                          <Check className="w-3.5 h-3.5 text-[#065F46]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-600">
                    {isEnabled ? 'Shown at checkout' : 'Hidden at checkout'}
                  </span>
                  <button
                    type="button"
                    disabled={togglingProvider === gw.provider || (!isEnabled && !canToggleOn) || !canManage}
                    onClick={() => handleToggleProvider(gw)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition disabled:opacity-50 ${
                      isEnabled
                        ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                        : 'bg-[#065F46] border-[#065F46] text-white hover:bg-[#054E3A]'
                    }`}
                  >
                    {togglingProvider === gw.provider
                      ? 'Saving...'
                      : isEnabled
                      ? 'Disable'
                      : 'Enable at Checkout'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Payment Ledger */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">Payment Ledger</h2>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'paid', 'pending', 'failed', 'refunded'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setLedgerFilter(st)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize border ${
                  ledgerFilter === st
                    ? 'bg-[#065F46] text-white border-[#065F46]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filteredPayments.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">
            No payment transactions recorded for this filter yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Order / Table</th>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.map((pay) => (
                  <tr key={pay.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {new Date(pay.paidAt || pay.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-medium text-slate-900">{pay.orderNumber}</span>
                      {pay.tableName && (
                        <span className="text-xs text-slate-500 block">{pay.tableName}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {PROVIDER_LABELS[pay.provider] || pay.provider}
                      {pay.recordedByEmail && (
                        <span className="text-[11px] text-slate-400 block truncate max-w-[160px]">
                          {pay.recordedByEmail}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {pay.transactionRef}
                      {pay.refundReason && (
                        <span className="font-sans text-[11px] text-slate-500 block">
                          Refund: {pay.refundReason}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border capitalize ${
                          PAYMENT_STATUS_STYLES[pay.status]
                        }`}
                      >
                        {pay.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatPKR(pay.amount)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {pay.status === 'paid' && canManage ? (
                        <button
                          type="button"
                          onClick={() => {
                            setRefundModalPayment(pay);
                            setRefundReason('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Record Refund
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Confirm Cash Modal */}
      {cashModalOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmCash}
            className="bg-white rounded-xl border border-slate-200 w-full max-w-md p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Confirm Cash Payment</h3>
              <button
                type="button"
                onClick={() => setCashModalOrder(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-sm space-y-1">
              <p className="font-semibold text-slate-900">
                {cashModalOrder.orderNumber} · {cashModalOrder.tableName}
              </p>
              <p className="text-slate-600">Guest: {cashModalOrder.customerName}</p>
              <p className="text-lg font-bold text-[#065F46] tabular-nums pt-1">
                {formatPKR(cashModalOrder.total)}
              </p>
            </div>
            {cashModalOrder.paymentMethod === 'online' && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                This order originally selected online payment. Confirming cash will settle it as Cash and record a cash receipt in the ledger.
              </p>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Cashier Note (optional)
              </label>
              <input
                type="text"
                maxLength={240}
                value={cashNotes}
                onChange={(e) => setCashNotes(e.target.value)}
                placeholder="e.g., Received exact change at counter"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46]"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCashModalOrder(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingCash}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054E3A] disabled:opacity-60"
              >
                {submittingCash && <Loader2 className="w-4 h-4 animate-spin" />}
                Mark as Paid
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Record Refund Modal */}
      {refundModalPayment && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmRefund}
            className="bg-white rounded-xl border border-slate-200 w-full max-w-md p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Record Refund</h3>
              <button
                type="button"
                onClick={() => setRefundModalPayment(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-sm space-y-1">
              <p className="font-semibold text-slate-900">{refundModalPayment.orderNumber}</p>
              <p className="text-xs text-slate-500 font-mono">{refundModalPayment.transactionRef}</p>
              <p className="text-lg font-bold text-slate-900 tabular-nums pt-1">
                {formatPKR(refundModalPayment.amount)}
              </p>
            </div>
            <p className="text-xs text-slate-600">
              This updates the restaurant payment ledger and order status to <strong>refunded</strong>. For online gateway transactions, issue the actual reversal inside your Safepay, JazzCash, or Easypaisa merchant portal.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Refund Reason <span className="text-red-600">*</span>
              </label>
              <textarea
                rows={3}
                required
                maxLength={300}
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Explain why this payment was refunded..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46]"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRefundModalPayment(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingRefund}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60"
              >
                {submittingRefund && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Refund
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
