import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  FileImage,
  FileText,
  Download,
  Eye,
  XCircle,
  UploadCloud,
  Landmark,
  Wallet,
  Save,
  History,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';
import { formatPKR } from '../../data/seedData';
import {
  approveManualPayment,
  confirmCashPayment,
  getGatewayStatuses,
  getRestaurantAppOrigin,
  getRestaurantSettings,
  markPaymentRefundPending,
  recordPaymentRefund,
  rejectManualPayment,
  saveRestaurantSettings,
  subscribeRestaurantOrders,
  subscribeRestaurantPayments,
} from '../../services/restaurantService';
import { loadPrivateRestaurantReceiptBlob } from '../../services/storageService';
import {
  DEFAULT_MANUAL_PAYMENT_TEMPLATES,
  MANUAL_PAYMENT_PROVIDER_ORDER,
  RESTAURANT_PAYMENT_STATUS_LABELS,
  RESTAURANT_PROVIDER_LABELS,
  buildDefaultRestaurantSettings,
  computeRestaurantReportMetrics,
  getEffectiveRestaurantAdminConfig,
  isConfiguredManualPaymentAccount,
} from '../../utils/restaurantDomain';
import type {
  RestaurantGatewayStatus,
  RestaurantManualPaymentAccount,
  RestaurantManualPaymentProvider,
  RestaurantOrder,
  RestaurantPayment,
  RestaurantPaymentProvider,
  RestaurantPaymentStatus,
  RestaurantSettings,
} from '../../types/restaurant';

type OnlineProvider = Exclude<RestaurantPaymentProvider, 'cash' | RestaurantManualPaymentProvider>;
type ManualQueueFilter = 'pending_verification' | 'rejected' | 'paid' | 'all';

const PAYMENT_STATUS_STYLES: Record<RestaurantPaymentStatus, string> = {
  paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  pending_verification: 'bg-amber-50 text-amber-800 border-amber-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  unpaid: 'bg-slate-100 text-slate-700 border-slate-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  refund_pending: 'bg-orange-50 text-orange-800 border-orange-200',
  refunded: 'bg-slate-100 text-slate-600 border-slate-300',
};

function buildInitialManualAccounts(
  existing?: RestaurantSettings['manualPaymentAccounts']
): Record<RestaurantManualPaymentProvider, RestaurantManualPaymentAccount> {
  const result = {} as Record<RestaurantManualPaymentProvider, RestaurantManualPaymentAccount>;
  for (const key of MANUAL_PAYMENT_PROVIDER_ORDER) {
    const template = DEFAULT_MANUAL_PAYMENT_TEMPLATES[key];
    const current = existing?.[key];
    result[key] = {
      ...template,
      ...(current || {}),
      id: key,
      provider: key,
      label: current?.label || template.label,
      enabled: Boolean(current?.enabled),
      accountTitle: current?.accountTitle || '',
      accountNumber: current?.accountNumber || '',
      iban: current?.iban || '',
      bankName: current?.bankName || '',
      walletProvider: current?.walletProvider || template.walletProvider || '',
      instructions: current?.instructions ?? template.instructions ?? '',
    };
  }
  return result;
}

function getProviderIcon(provider: RestaurantManualPaymentProvider) {
  if (provider === 'bank_transfer') return Landmark;
  return Wallet;
}

function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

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
  const [manualAccounts, setManualAccounts] = useState<
    Record<RestaurantManualPaymentProvider, RestaurantManualPaymentAccount>
  >(() => buildInitialManualAccounts());
  const [savingManualAccounts, setSavingManualAccounts] = useState(false);

  const [gateways, setGateways] = useState<RestaurantGatewayStatus[]>([]);
  const [webhookSettlementReady, setWebhookSettlementReady] = useState(false);
  const [backendUnavailable, setBackendUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshingGateways, setRefreshingGateways] = useState(false);
  const [togglingProvider, setTogglingProvider] = useState<OnlineProvider | null>(null);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const [manualFilter, setManualFilter] = useState<ManualQueueFilter>('pending_verification');
  const [ledgerFilter, setLedgerFilter] = useState<'all' | RestaurantPaymentStatus>('all');

  const [cashModalOrder, setCashModalOrder] = useState<RestaurantOrder | null>(null);
  const [cashNotes, setCashNotes] = useState('');
  const [submittingCash, setSubmittingCash] = useState(false);

  const [refundModalPayment, setRefundModalPayment] = useState<RestaurantPayment | null>(null);
  const [refundMode, setRefundMode] = useState<'refunded' | 'refund_pending'>('refunded');
  const [refundReason, setRefundReason] = useState('');
  const [submittingRefund, setSubmittingRefund] = useState(false);

  const [receiptModalPayment, setReceiptModalPayment] = useState<RestaurantPayment | null>(null);
  const [receiptBlobUrl, setReceiptBlobUrl] = useState<string | null>(null);
  const [receiptMimeType, setReceiptMimeType] = useState<string>('');
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);

  const [approveModalPayment, setApproveModalPayment] = useState<RestaurantPayment | null>(null);
  const [approveNote, setApproveNote] = useState('');
  const [submittingApprove, setSubmittingApprove] = useState(false);

  const [rejectModalState, setRejectModalState] = useState<{
    payment: RestaurantPayment;
    requestNewScreenshot: boolean;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [submittingReject, setSubmittingReject] = useState(false);

  const revokeActiveBlobUrl = () => {
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
    setReceiptBlobUrl(null);
    setReceiptMimeType('');
  };

  useEffect(() => {
    return () => {
      if (activeBlobUrlRef.current) {
        URL.revokeObjectURL(activeBlobUrlRef.current);
        activeBlobUrlRef.current = null;
      }
    };
  }, []);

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
        const resolvedSettings =
          loadedSettings ||
          buildDefaultRestaurantSettings({
            shopId,
            name: shop?.name || 'Restaurant',
            contactPhone: shop?.ownerPhone || '',
            contactEmail: shop?.ownerEmail || '',
            city: shop?.city || '',
          });
        setSettings(resolvedSettings);
        setManualAccounts(buildInitialManualAccounts(resolvedSettings.manualPaymentAccounts));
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

  const metrics = useMemo(
    () => computeRestaurantReportMetrics({ orders, payments }),
    [orders, payments]
  );

  const ordersById = useMemo(() => {
    const map = new Map<string, RestaurantOrder>();
    orders.forEach((o) => map.set(o.id, o));
    return map;
  }, [orders]);

  const manualPayments = useMemo(() => {
    const list = payments.filter((p) => p.method === 'manual');
    return list.sort((a, b) => {
      const rank = (s: RestaurantPaymentStatus) =>
        s === 'pending_verification' ? 0 : s === 'rejected' ? 1 : s === 'paid' ? 2 : 3;
      const diff = rank(a.status) - rank(b.status);
      if (diff !== 0) return diff;
      return String(b.proofUploadedAt || b.createdAt).localeCompare(
        String(a.proofUploadedAt || a.createdAt)
      );
    });
  }, [payments]);

  const pendingManualCount = useMemo(
    () => manualPayments.filter((p) => p.status === 'pending_verification').length,
    [manualPayments]
  );

  const filteredManualPayments = useMemo(() => {
    if (manualFilter === 'all') return manualPayments;
    return manualPayments.filter((p) => p.status === manualFilter);
  }, [manualPayments, manualFilter]);

  const openCashOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status !== 'cancelled' &&
          o.status !== 'rejected' &&
          o.paymentMethod !== 'manual' &&
          (o.paymentStatus === 'unpaid' ||
            o.paymentStatus === 'pending' ||
            o.paymentStatus === 'failed')
      ),
    [orders]
  );

  const filteredPayments = useMemo(() => {
    if (ledgerFilter === 'all') return payments;
    return payments.filter((p) => p.status === ledgerFilter);
  }, [payments, ledgerFilter]);

  const handleManualFieldChange = (
    provider: RestaurantManualPaymentProvider,
    patch: Partial<RestaurantManualPaymentAccount>
  ) => {
    setManualAccounts((prev) => ({
      ...prev,
      [provider]: {
        ...prev[provider],
        ...patch,
      },
    }));
  };

  const handleSaveManualAccounts = async () => {
    if (!shopId || !settings || !canManage) return;
    const incompleteLabels: string[] = [];
    const nowIso = new Date().toISOString();
    const cleanedMap = {} as Record<RestaurantManualPaymentProvider, RestaurantManualPaymentAccount>;

    for (const key of MANUAL_PAYMENT_PROVIDER_ORDER) {
      const acc = manualAccounts[key];
      const next: RestaurantManualPaymentAccount = {
        ...DEFAULT_MANUAL_PAYMENT_TEMPLATES[key],
        ...acc,
        id: key,
        provider: key,
        accountTitle: acc.accountTitle.trim(),
        accountNumber: acc.accountNumber.trim(),
        iban: acc.iban?.trim() || undefined,
        bankName: acc.bankName?.trim() || undefined,
        walletProvider: acc.walletProvider?.trim() || undefined,
        instructions: acc.instructions?.trim() || undefined,
        updatedAt: nowIso,
      };
      const accountLabel = next.label;
      if (next.enabled && !isConfiguredManualPaymentAccount(next)) {
        incompleteLabels.push(accountLabel);
      }
      cleanedMap[key] = next;
    }

    if (incompleteLabels.length > 0) {
      showToast(
        `Complete required account details before enabling: ${incompleteLabels.join(', ')}.`,
        'error'
      );
      return;
    }

    setSavingManualAccounts(true);
    try {
      const updated = await saveRestaurantSettings(shopId, {
        ...settings,
        manualPaymentAccounts: cleanedMap,
      });
      setSettings(updated);
      setManualAccounts(buildInitialManualAccounts(updated.manualPaymentAccounts));
      showToast('Manual payment transfer accounts saved.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save manual payment accounts.', 'error');
    } finally {
      setSavingManualAccounts(false);
    }
  };

  const handleOpenReceiptModal = async (payment: RestaurantPayment) => {
    revokeActiveBlobUrl();
    setReceiptModalPayment(payment);
    setReceiptError(null);
    if (!payment.proofStoragePath && !payment.proofDocId) {
      setReceiptLoading(false);
      setReceiptError('No receipt file is attached to this payment record.');
      return;
    }
    setReceiptLoading(true);
    try {
      const { blob, mimeType } = await loadPrivateRestaurantReceiptBlob({
        shopId,
        storagePath: payment.proofStoragePath,
        storageBackend: payment.proofStorageBackend,
        proofDocId: payment.proofDocId,
        fallbackMimeType: payment.proofMimeType,
      });
      const objectUrl = URL.createObjectURL(blob);
      activeBlobUrlRef.current = objectUrl;
      setReceiptBlobUrl(objectUrl);
      setReceiptMimeType(mimeType);
    } catch (err: any) {
      setReceiptError(err?.message || 'Unable to load private payment receipt.');
    } finally {
      setReceiptLoading(false);
    }
  };

  const handleCloseReceiptModal = () => {
    revokeActiveBlobUrl();
    setReceiptModalPayment(null);
    setReceiptError(null);
    setReceiptLoading(false);
  };

  const handleConfirmApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || !approveModalPayment || !canManage) return;
    const order = ordersById.get(approveModalPayment.orderId);
    if (!order) {
      showToast('Matching order record not found. Refresh and try again.', 'error');
      return;
    }
    setSubmittingApprove(true);
    try {
      const res = await approveManualPayment({
        shopId,
        payment: approveModalPayment,
        order,
        actorUid: currentUser?.uid || 'merchant',
        actorEmail: currentUser?.email || 'merchant',
        note: approveNote,
      });
      showToast(`Payment approved for ${order.orderNumber}.`, 'success');
      if (receiptModalPayment?.id === res.payment.id) {
        setReceiptModalPayment(res.payment);
      }
      setApproveModalPayment(null);
      setApproveNote('');
    } catch (err: any) {
      showToast(err?.message || 'Failed to approve payment.', 'error');
    } finally {
      setSubmittingApprove(false);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || !rejectModalState || !canManage) return;
    const { payment, requestNewScreenshot } = rejectModalState;
    const order = ordersById.get(payment.orderId);
    if (!order) {
      showToast('Matching order record not found. Refresh and try again.', 'error');
      return;
    }
    if (!rejectReason.trim()) {
      showToast(
        requestNewScreenshot
          ? 'Please tell the customer why a new screenshot is needed.'
          : 'Please enter a rejection reason.',
        'error'
      );
      return;
    }
    setSubmittingReject(true);
    try {
      const res = await rejectManualPayment({
        shopId,
        payment,
        order,
        actorUid: currentUser?.uid || 'merchant',
        actorEmail: currentUser?.email || 'merchant',
        reason: rejectReason,
        requestNewScreenshot,
      });
      showToast(
        requestNewScreenshot
          ? `New screenshot requested for ${order.orderNumber}.`
          : `Payment rejected for ${order.orderNumber}.`,
        'success'
      );
      if (receiptModalPayment?.id === res.payment.id) {
        setReceiptModalPayment(res.payment);
      }
      setRejectModalState(null);
      setRejectReason('');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update payment status.', 'error');
    } finally {
      setSubmittingReject(false);
    }
  };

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
      const order = ordersById.get(refundModalPayment.orderId);
      if (refundMode === 'refund_pending') {
        await markPaymentRefundPending({
          shopId,
          payment: refundModalPayment,
          order,
          actorUid: currentUser?.uid || 'merchant',
          actorEmail: currentUser?.email || 'merchant',
          reason: refundReason,
        });
        showToast(`Refund marked pending for ${refundModalPayment.orderNumber}.`, 'success');
      } else {
        await recordPaymentRefund(shopId, refundModalPayment, order, refundReason);
        showToast(`Refund recorded for ${refundModalPayment.orderNumber}.`, 'success');
      }
      setRefundModalPayment(null);
      setRefundReason('');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update refund status.', 'error');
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
  const receiptOrder = receiptModalPayment ? ordersById.get(receiptModalPayment.orderId) : undefined;
  const approveOrder = approveModalPayment ? ordersById.get(approveModalPayment.orderId) : undefined;
  const approveAmountMismatch = Boolean(
    approveModalPayment &&
      approveOrder &&
      Math.round(Number(approveModalPayment.amount || 0)) !== Math.round(Number(approveOrder.total || 0))
  );
  const receiptAmountMismatch = Boolean(
    receiptModalPayment &&
      receiptOrder &&
      Math.round(Number(receiptModalPayment.amount || 0)) !== Math.round(Number(receiptOrder.total || 0))
  );
  const isPdfReceipt =
    receiptMimeType.toLowerCase().includes('pdf') ||
    receiptModalPayment?.proofMimeType?.toLowerCase().includes('pdf');

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Payments &amp; Verification</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Configure manual transfer accounts, verify payment receipts, confirm cash collections, and inspect gateway status.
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
            You have view-only access to payments. Only authorized owners, managers, or cashiers can verify manual receipts, confirm cash, or record refunds.
          </span>
        </div>
      )}

      {/* Primary Verification & Revenue KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Total Verified Payments</span>
            <CheckCircle2 className="w-4 h-4 text-[#065F46]" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatPKR(metrics.collectedRevenue)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {metrics.paidOrdersCount} paid order(s) — only approved payments count
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Pending Verification</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatPKR(metrics.pendingVerificationAmount)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {metrics.pendingVerificationCount} manual receipt(s) awaiting review
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Rejected Payments</span>
            <XCircle className="w-4 h-4 text-red-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatPKR(metrics.rejectedPaymentAmount)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {metrics.rejectedPaymentCount} rejected — excluded from revenue
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Refunded</span>
            <RotateCcw className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatPKR(metrics.refundedAmount)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {metrics.refundPendingCount > 0
              ? `${formatPKR(metrics.refundPendingAmount)} refund pending`
              : 'Recorded refunds in ledger'}
          </p>
        </div>
      </div>

      {/* Verified Collections Breakdown by Method */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Cash Collections</span>
            <Banknote className="w-4 h-4 text-[#065F46]" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {formatPKR(metrics.cashPaidRevenue)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Manual JazzCash</span>
            <Wallet className="w-4 h-4 text-[#065F46]" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {formatPKR(metrics.jazzcashManualCollected)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Manual Easypaisa</span>
            <Wallet className="w-4 h-4 text-[#065F46]" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {formatPKR(metrics.easypaisaManualCollected)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Bank Transfers</span>
            <Landmark className="w-4 h-4 text-[#065F46]" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {formatPKR(metrics.bankTransferCollected)}
          </p>
        </div>
      </div>

      {/* Manual Payment Verification Queue */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">Manual Payment Verification Queue</h2>
              {pendingManualCount > 0 && (
                <span className="text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-md tabular-nums">
                  {pendingManualCount} pending review
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Receipts are stored privately and visible only to your authorized staff. Uploading a screenshot never marks an order paid automatically.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'pending_verification', label: 'Pending Review' },
                { id: 'rejected', label: 'Rejected' },
                { id: 'paid', label: 'Approved' },
                { id: 'all', label: 'All Manual' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setManualFilter(tab.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                  manualFilter === tab.id
                    ? 'bg-[#065F46] text-white border-[#065F46]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredManualPayments.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">
            <ShieldCheck className="w-6 h-6 text-[#065F46] mx-auto mb-2" />
            No manual payment proofs in this queue.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Table</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Uploaded</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredManualPayments.map((pay) => {
                  const order = ordersById.get(pay.orderId);
                  const amountMismatch = Boolean(
                    order && Math.round(Number(pay.amount || 0)) !== Math.round(Number(order.total || 0))
                  );
                  return (
                    <tr key={pay.id} className="hover:bg-slate-50/70 align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-semibold text-slate-900">{pay.orderNumber}</span>
                        {pay.attemptNumber && pay.attemptNumber > 1 && (
                          <span className="block text-[11px] text-amber-700 font-medium">
                            Attempt #{pay.attemptNumber}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {pay.customerName || order?.customerName || 'Guest'}
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        {pay.tableName || order?.tableName || '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        {RESTAURANT_PROVIDER_LABELS[pay.provider] || pay.provider}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-800 whitespace-nowrap">
                        {pay.transactionRef}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                        <span className="font-semibold text-slate-900">{formatPKR(pay.amount)}</span>
                        {amountMismatch && order && (
                          <span className="block text-[11px] font-semibold text-red-600">
                            Order: {formatPKR(order.total)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(pay.proofUploadedAt || pay.createdAt)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${
                            PAYMENT_STATUS_STYLES[pay.status]
                          }`}
                        >
                          {RESTAURANT_PAYMENT_STATUS_LABELS[pay.status] || pay.status}
                        </span>
                        {pay.screenshotRequested && pay.status === 'rejected' && (
                          <span className="block text-[11px] text-amber-700 mt-0.5">
                            Replacement requested
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenReceiptModal(pay)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View Receipt
                          </button>
                          {canManage && pay.status === 'pending_verification' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setApproveModalPayment(pay);
                                  setApproveNote('');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#065F46] text-white text-xs font-semibold hover:bg-[#054E3A]"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectModalState({ payment: pay, requestNewScreenshot: false });
                                  setRejectReason('');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Reject
                              </button>
                            </>
                          )}
                          {canManage && pay.status === 'rejected' && (
                            <button
                              type="button"
                              onClick={() => {
                                setRejectModalState({ payment: pay, requestNewScreenshot: true });
                                setRejectReason(pay.rejectionReason || '');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100"
                            >
                              <UploadCloud className="w-3.5 h-3.5" />
                              Request New
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Manual Transfer Accounts Configuration */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Manual Transfer Accounts</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure your own JazzCash, Easypaisa, or Bank Transfer details. No payment API credentials are required, and unconfigured or inactive methods are never shown to customers.
            </p>
          </div>
          <button
            type="button"
            disabled={!canManage || savingManualAccounts}
            onClick={handleSaveManualAccounts}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054E3A] disabled:opacity-50"
          >
            {savingManualAccounts ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save Manual Accounts
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-4">
          {MANUAL_PAYMENT_PROVIDER_ORDER.map((providerKey) => {
            const acc = manualAccounts[providerKey];
            const isBank = providerKey === 'bank_transfer';
            const Icon = getProviderIcon(providerKey);
            const ready = isConfiguredManualPaymentAccount(acc);
            return (
              <div
                key={providerKey}
                className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 space-y-3 flex flex-col"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#065F46]" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-900 truncate">{acc.label}</h3>
                      <span
                        className={`inline-flex items-center mt-0.5 px-1.5 py-0.5 rounded text-[11px] font-medium border ${
                          ready
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {ready ? 'Shown at checkout' : 'Hidden at checkout'}
                      </span>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      disabled={!canManage}
                      checked={acc.enabled}
                      onChange={(e) =>
                        handleManualFieldChange(providerKey, { enabled: e.target.checked })
                      }
                      className="rounded border-slate-300 text-[#065F46] focus:ring-[#065F46]"
                    />
                    Active
                  </label>
                </div>

                {isBank ? (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Bank Name {acc.enabled && <span className="text-red-600">*</span>}
                    </label>
                    <input
                      type="text"
                      disabled={!canManage}
                      maxLength={100}
                      value={acc.bankName || ''}
                      onChange={(e) =>
                        handleManualFieldChange(providerKey, { bankName: e.target.value })
                      }
                      placeholder="e.g., Meezan Bank / HBL"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46] disabled:bg-slate-100"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Wallet Provider
                    </label>
                    <input
                      type="text"
                      disabled={!canManage}
                      maxLength={60}
                      value={acc.walletProvider || ''}
                      onChange={(e) =>
                        handleManualFieldChange(providerKey, { walletProvider: e.target.value })
                      }
                      placeholder={providerKey === 'jazzcash_manual' ? 'JazzCash' : 'Easypaisa'}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46] disabled:bg-slate-100"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Account Title {acc.enabled && <span className="text-red-600">*</span>}
                  </label>
                  <input
                    type="text"
                    disabled={!canManage}
                    maxLength={120}
                    value={acc.accountTitle}
                    onChange={(e) =>
                      handleManualFieldChange(providerKey, { accountTitle: e.target.value })
                    }
                    placeholder="Account holder name"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46] disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Account Number {acc.enabled && !acc.iban && <span className="text-red-600">*</span>}
                  </label>
                  <input
                    type="text"
                    disabled={!canManage}
                    maxLength={64}
                    value={acc.accountNumber}
                    onChange={(e) =>
                      handleManualFieldChange(providerKey, { accountNumber: e.target.value })
                    }
                    placeholder={isBank ? 'Bank account number' : '03XX-XXXXXXX'}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46] disabled:bg-slate-100"
                  />
                </div>

                {isBank && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      IBAN (optional if account number entered)
                    </label>
                    <input
                      type="text"
                      disabled={!canManage}
                      maxLength={64}
                      value={acc.iban || ''}
                      onChange={(e) =>
                        handleManualFieldChange(providerKey, { iban: e.target.value })
                      }
                      placeholder="PK00MEZN0000000000000000"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46] disabled:bg-slate-100"
                    />
                  </div>
                )}

                <div className="mt-auto">
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Payment Instructions
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canManage}
                    maxLength={400}
                    value={acc.instructions || ''}
                    onChange={(e) =>
                      handleManualFieldChange(providerKey, { instructions: e.target.value })
                    }
                    placeholder="Instructions shown to customer at checkout"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46] disabled:bg-slate-100"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Unpaid / Pending Cash Queue */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Awaiting Payment (Cash &amp; Open Orders)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Cash orders stay unpaid until staff confirms collection. Manual transfers are reviewed in the verification queue above.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md tabular-nums">
            {openCashOrders.length} pending
          </span>
        </div>

        {openCashOrders.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">
            <CheckCircle2 className="w-6 h-6 text-[#065F46] mx-auto mb-2" />
            All cash and open gateway orders are settled.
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
                {openCashOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {order.orderNumber}
                      <div className="text-xs font-normal text-slate-500">
                        {formatDateTime(order.createdAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{order.tableName}</td>
                    <td className="px-4 py-3 text-slate-700">{order.customerName}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {RESTAURANT_PROVIDER_LABELS[order.paymentProvider] || order.paymentMethod}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${
                          PAYMENT_STATUS_STYLES[order.paymentStatus]
                        }`}
                      >
                        {RESTAURANT_PAYMENT_STATUS_LABELS[order.paymentStatus] || order.paymentStatus}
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
              Online checkout is currently disabled for this restaurant by Super Admin. Cash and configured manual transfers remain available.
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
              Online payment gateways are optional and currently not active. Cash payments and manual transfer verification work immediately. Orders are never marked paid from customer redirects alone — automatic settlement activates once server-side webhook verification is configured on your Node.js server or Cloud Functions.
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
                        Not configured. Add real merchant credentials on your backend server later to activate online checkout. Cash and manual transfers continue working without this gateway.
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
            {(
              [
                'all',
                'pending_verification',
                'paid',
                'pending',
                'rejected',
                'failed',
                'refund_pending',
                'refunded',
              ] as const
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setLedgerFilter(st)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                  ledgerFilter === st
                    ? 'bg-[#065F46] text-white border-[#065F46]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {st === 'all' ? 'All' : RESTAURANT_PAYMENT_STATUS_LABELS[st]}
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
                      {formatDateTime(pay.paidAt || pay.proofUploadedAt || pay.createdAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-medium text-slate-900">{pay.orderNumber}</span>
                      {pay.tableName && (
                        <span className="text-xs text-slate-500 block">{pay.tableName}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {RESTAURANT_PROVIDER_LABELS[pay.provider] || pay.provider}
                      {(pay.verifiedByEmail || pay.recordedByEmail) && (
                        <span className="text-[11px] text-slate-400 block truncate max-w-[180px]">
                          {pay.verifiedByEmail || pay.recordedByEmail}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {pay.transactionRef}
                      {pay.rejectionReason && (
                        <span className="font-sans text-[11px] text-red-600 block max-w-[220px] truncate">
                          Rejected: {pay.rejectionReason}
                        </span>
                      )}
                      {pay.refundReason && (
                        <span className="font-sans text-[11px] text-slate-500 block max-w-[220px] truncate">
                          Refund: {pay.refundReason}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${
                          PAYMENT_STATUS_STYLES[pay.status]
                        }`}
                      >
                        {RESTAURANT_PAYMENT_STATUS_LABELS[pay.status] || pay.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatPKR(pay.amount)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {pay.method === 'manual' && (
                          <button
                            type="button"
                            onClick={() => handleOpenReceiptModal(pay)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="w-3 h-3" />
                            Receipt
                          </button>
                        )}
                        {pay.status === 'paid' && canManage && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setRefundMode('refund_pending');
                                setRefundModalPayment(pay);
                                setRefundReason('');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-orange-200 bg-orange-50 text-xs font-medium text-orange-800 hover:bg-orange-100"
                            >
                              Refund Pending
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRefundMode('refunded');
                                setRefundModalPayment(pay);
                                setRefundReason('');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Refund
                            </button>
                          </>
                        )}
                        {pay.status === 'refund_pending' && canManage && (
                          <button
                            type="button"
                            onClick={() => {
                              setRefundMode('refunded');
                              setRefundModalPayment(pay);
                              setRefundReason(pay.refundReason || '');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-600 text-white text-xs font-medium hover:bg-red-700"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Complete Refund
                          </button>
                        )}
                        {pay.method !== 'manual' &&
                          pay.status !== 'paid' &&
                          pay.status !== 'refund_pending' && (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Private Receipt & Audit History Modal */}
      {receiptModalPayment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span>Payment Receipt — {receiptModalPayment.orderNumber}</span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${
                      PAYMENT_STATUS_STYLES[receiptModalPayment.status]
                    }`}
                  >
                    {RESTAURANT_PAYMENT_STATUS_LABELS[receiptModalPayment.status]}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Private proof loaded securely for your authenticated restaurant session.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseReceiptModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Close receipt viewer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Receipt Preview */}
              <div className="lg:col-span-7 flex flex-col gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 min-h-[300px] flex items-center justify-center overflow-hidden p-2">
                  {receiptLoading ? (
                    <div className="flex flex-col items-center gap-2 text-slate-500 text-sm">
                      <Loader2 className="w-6 h-6 animate-spin text-[#065F46]" />
                      Loading private receipt...
                    </div>
                  ) : receiptError ? (
                    <div className="p-6 text-center space-y-2">
                      <AlertTriangle className="w-6 h-6 text-amber-600 mx-auto" />
                      <p className="text-sm text-slate-700">{receiptError}</p>
                    </div>
                  ) : receiptBlobUrl ? (
                    isPdfReceipt ? (
                      <object
                        data={receiptBlobUrl}
                        type="application/pdf"
                        className="w-full h-[420px] rounded-lg bg-white"
                      >
                        <div className="p-6 text-center space-y-3">
                          <FileText className="w-10 h-10 text-slate-400 mx-auto" />
                          <p className="text-sm text-slate-600">
                            PDF preview is not supported in this browser view.
                          </p>
                          <a
                            href={receiptBlobUrl}
                            download={receiptModalPayment.proofFileName || 'payment-receipt.pdf'}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#065F46] text-white text-xs font-semibold"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download PDF Receipt
                          </a>
                        </div>
                      </object>
                    ) : (
                      <img
                        src={receiptBlobUrl}
                        alt={`Payment receipt for ${receiptModalPayment.orderNumber}`}
                        className="max-h-[460px] w-auto object-contain rounded-lg"
                      />
                    )
                  ) : (
                    <FileImage className="w-8 h-8 text-slate-300" />
                  )}
                </div>

                {receiptBlobUrl && (
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="truncate">{receiptModalPayment.proofFileName || 'Receipt file'}</span>
                    <a
                      href={receiptBlobUrl}
                      download={
                        receiptModalPayment.proofFileName ||
                        `receipt-${receiptModalPayment.orderNumber}.${isPdfReceipt ? 'pdf' : 'jpg'}`
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white font-medium text-slate-700 hover:bg-slate-50 shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Copy
                    </a>
                  </div>
                )}
              </div>

              {/* Details & Audit History */}
              <div className="lg:col-span-5 space-y-4">
                {receiptAmountMismatch && receiptOrder && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Amount mismatch detected: payment record shows{' '}
                      <strong>{formatPKR(receiptModalPayment.amount)}</strong> while order total is{' '}
                      <strong>{formatPKR(receiptOrder.total)}</strong>. Confirm your bank/wallet statement carefully before approving.
                    </span>
                  </div>
                )}

                <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Customer</span>
                    <span className="font-semibold text-slate-900">
                      {receiptModalPayment.customerName || receiptOrder?.customerName || 'Guest'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Table</span>
                    <span className="font-semibold text-slate-900">
                      {receiptModalPayment.tableName || receiptOrder?.tableName || '—'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Method</span>
                    <span className="font-semibold text-slate-900">
                      {RESTAURANT_PROVIDER_LABELS[receiptModalPayment.provider] ||
                        receiptModalPayment.provider}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Transaction ID</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {receiptModalPayment.transactionRef}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Payable Amount</span>
                    <span className="font-bold text-[#065F46] tabular-nums">
                      {formatPKR(receiptModalPayment.amount)}
                    </span>
                  </div>
                  {receiptModalPayment.attemptNumber && (
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Submission Attempt</span>
                      <span className="font-medium text-slate-900">
                        #{receiptModalPayment.attemptNumber}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Uploaded</span>
                    <span className="text-slate-700">
                      {formatDateTime(
                        receiptModalPayment.proofUploadedAt || receiptModalPayment.createdAt
                      )}
                    </span>
                  </div>
                  {receiptModalPayment.verifiedByEmail && (
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Verified By</span>
                      <span className="text-slate-700 truncate max-w-[180px]">
                        {receiptModalPayment.verifiedByEmail}
                      </span>
                    </div>
                  )}
                  {receiptModalPayment.rejectionReason && (
                    <div className="pt-2 border-t border-slate-100">
                      <span className="text-red-700 font-semibold block mb-0.5">
                        Rejection Reason
                      </span>
                      <p className="text-slate-700">{receiptModalPayment.rejectionReason}</p>
                    </div>
                  )}
                </div>

                {/* Audit History */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                  <h4 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-slate-500" />
                    Audit History
                  </h4>
                  {(receiptModalPayment.auditHistory || []).length === 0 ? (
                    <p className="text-xs text-slate-500">No audit entries recorded yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                      {(receiptModalPayment.auditHistory || []).map((entry) => (
                        <div
                          key={entry.id}
                          className="text-[11px] bg-slate-50 border border-slate-200 rounded-lg p-2 space-y-0.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900 capitalize">
                              {entry.action.replace(/_/g, ' ')}
                            </span>
                            <span className="text-slate-400">
                              {formatDateTime(entry.at)}
                            </span>
                          </div>
                          {entry.previousStatus && (
                            <p className="text-slate-600">
                              {RESTAURANT_PAYMENT_STATUS_LABELS[entry.previousStatus] ||
                                entry.previousStatus}{' '}
                              →{' '}
                              {RESTAURANT_PAYMENT_STATUS_LABELS[entry.nextStatus] ||
                                entry.nextStatus}
                            </p>
                          )}
                          {(entry.actorEmail || entry.actorRole) && (
                            <p className="text-slate-500">
                              By: {entry.actorEmail || entry.actorRole}
                            </p>
                          )}
                          {(entry.rejectionReason || entry.note) && (
                            <p className="text-slate-700">
                              {entry.rejectionReason || entry.note}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick Actions inside Modal */}
                {canManage &&
                  (receiptModalPayment.status === 'pending_verification' ||
                    receiptModalPayment.status === 'rejected') && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {receiptModalPayment.status === 'pending_verification' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setApproveModalPayment(receiptModalPayment);
                              setApproveNote('');
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#065F46] text-white text-xs font-semibold hover:bg-[#054E3A]"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve Payment
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectModalState({
                                payment: receiptModalPayment,
                                requestNewScreenshot: false,
                              });
                              setRejectReason('');
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setRejectModalState({
                            payment: receiptModalPayment,
                            requestNewScreenshot: true,
                          });
                          setRejectReason(receiptModalPayment.rejectionReason || '');
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100"
                      >
                        <UploadCloud className="w-3.5 h-3.5" />
                        Request New Screenshot
                      </button>
                    </div>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Approve Manual Payment Confirmation Modal */}
      {approveModalPayment && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmApprove}
            className="bg-white rounded-xl border border-slate-200 w-full max-w-md p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Approve Manual Payment</h3>
              <button
                type="button"
                onClick={() => setApproveModalPayment(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-sm space-y-1">
              <p className="font-semibold text-slate-900">{approveModalPayment.orderNumber}</p>
              <p className="text-xs text-slate-600">
                {RESTAURANT_PROVIDER_LABELS[approveModalPayment.provider] ||
                  approveModalPayment.provider}{' '}
                · Ref: <span className="font-mono">{approveModalPayment.transactionRef}</span>
              </p>
              <p className="text-lg font-bold text-[#065F46] tabular-nums pt-1">
                {formatPKR(approveModalPayment.amount)}
              </p>
            </div>
            {approveAmountMismatch && approveOrder && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Warning: payment amount ({formatPKR(approveModalPayment.amount)}) differs from order total ({formatPKR(approveOrder.total)}). Verify the actual deposit before confirming.
                </span>
              </div>
            )}
            <p className="text-xs text-slate-600">
              Only approve after confirming the funds have settled in your JazzCash, Easypaisa, or Bank account. This marks the order <strong>Paid</strong> and includes it in collected revenue reports.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Verification Note (optional)
              </label>
              <input
                type="text"
                maxLength={240}
                value={approveNote}
                onChange={(e) => setApproveNote(e.target.value)}
                placeholder="e.g., Matched with bank SMS statement"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46]"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setApproveModalPayment(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingApprove}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054E3A] disabled:opacity-60"
              >
                {submittingApprove && <Loader2 className="w-4 h-4 animate-spin" />}
                Confirm &amp; Mark Paid
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reject / Request New Screenshot Modal */}
      {rejectModalState && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReject}
            className="bg-white rounded-xl border border-slate-200 w-full max-w-md p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {rejectModalState.requestNewScreenshot
                  ? 'Request Replacement Receipt'
                  : 'Reject Manual Payment'}
              </h3>
              <button
                type="button"
                onClick={() => setRejectModalState(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-sm space-y-1">
              <p className="font-semibold text-slate-900">
                {rejectModalState.payment.orderNumber}
              </p>
              <p className="text-xs text-slate-600 font-mono">
                Ref: {rejectModalState.payment.transactionRef}
              </p>
              <p className="text-base font-bold text-slate-900 tabular-nums pt-0.5">
                {formatPKR(rejectModalState.payment.amount)}
              </p>
            </div>
            <p className="text-xs text-slate-600">
              {rejectModalState.requestNewScreenshot
                ? 'The customer will see your message on their order tracking page and can upload a clear replacement receipt for this exact order without creating a duplicate order.'
                : 'This marks the payment Rejected and excludes it from collected revenue. The customer can resubmit a corrected receipt from their order tracking page.'}
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {rejectModalState.requestNewScreenshot ? 'Message for Customer' : 'Rejection Reason'}{' '}
                <span className="text-red-600">*</span>
              </label>
              <textarea
                rows={3}
                required
                maxLength={300}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={
                  rejectModalState.requestNewScreenshot
                    ? 'e.g., Screenshot is blurry — please upload a clearer receipt showing the TID and amount.'
                    : 'e.g., Transaction ID not found or amount received does not match the order total.'
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46]"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectModalState(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingReject}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-sm font-semibold disabled:opacity-60 ${
                  rejectModalState.requestNewScreenshot
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {submittingReject && <Loader2 className="w-4 h-4 animate-spin" />}
                {rejectModalState.requestNewScreenshot
                  ? 'Send Request'
                  : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        </div>
      )}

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

      {/* Record Refund / Mark Refund Pending Modal */}
      {refundModalPayment && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmRefund}
            className="bg-white rounded-xl border border-slate-200 w-full max-w-md p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {refundMode === 'refund_pending' ? 'Mark Refund Pending' : 'Record Refund'}
              </h3>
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
              {refundMode === 'refund_pending' ? (
                <>
                  This flags the payment as <strong>Refund Pending</strong> and removes it from collected revenue while the reversal is processed.
                </>
              ) : (
                <>
                  This updates the restaurant payment ledger and order status to <strong>Refunded</strong>. For bank/wallet or gateway transactions, issue the actual reversal manually or in your merchant portal.
                </>
              )}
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
                placeholder="Explain why this payment is being refunded..."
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
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-sm font-semibold disabled:opacity-60 ${
                  refundMode === 'refund_pending'
                    ? 'bg-orange-600 hover:bg-orange-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {submittingRefund && <Loader2 className="w-4 h-4 animate-spin" />}
                {refundMode === 'refund_pending' ? 'Save Refund Pending' : 'Save Refund'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
