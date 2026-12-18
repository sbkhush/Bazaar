import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Volume2,
  VolumeX,
  Bell,
  Printer,
  Maximize2,
  Minimize2,
  Loader2,
  CheckCircle2,
  XCircle,
  ChefHat,
  Clock,
  MessageCircle,
  Banknote,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';
import { formatPKR } from '../../data/seedData';
import {
  confirmCashPayment,
  getRestaurantSettings,
  logWhatsAppFallbackOpened,
  subscribeRestaurantOrders,
  subscribeRestaurantTables,
  updateRestaurantOrderStatus,
} from '../../services/restaurantService';
import {
  RESTAURANT_ORDER_STATUS_LABELS,
  RESTAURANT_PAYMENT_STATUS_LABELS,
  RESTAURANT_PROVIDER_LABELS,
  buildWhatsAppClickToChatUrl,
  formatElapsedTime,
  formatKarachiDateKey,
  formatRestaurantOrderWhatsAppMessage,
  getElapsedMinutes,
} from '../../utils/restaurantDomain';
import {
  playNewOrderChime,
  requestOrderNotificationPermission,
  showBrowserOrderNotification,
} from '../../utils/restaurantAlerts';
import type {
  RestaurantOrder,
  RestaurantOrderStatus,
  RestaurantSettings,
  RestaurantTable,
} from '../../types/restaurant';

const STATUS_BADGE_CLASSES: Record<RestaurantOrderStatus, string> = {
  new: 'bg-amber-100 text-amber-900',
  accepted: 'bg-sky-100 text-sky-900',
  preparing: 'bg-indigo-100 text-indigo-900',
  ready: 'bg-emerald-100 text-emerald-900',
  served: 'bg-slate-200 text-slate-800',
  rejected: 'bg-rose-100 text-rose-900',
  cancelled: 'bg-rose-100 text-rose-900',
};

function useNowTicker(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

// ============================================================================
// 1. LIVE ORDERS MANAGEMENT
// ============================================================================
export const RestaurantLiveOrdersPage: React.FC = () => {
  const { shopId, shop, isReadOnly, hasPermission } = useDashboard();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const nowMs = useNowTicker();

  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<string>('active');
  const [tableFilter, setTableFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<{ order: RestaurantOrder; mode: 'cancelled' | 'rejected' } | null>(
    null
  );
  const [cancelReason, setCancelReason] = useState('');
  const [printTarget, setPrintTarget] = useState<{ order: RestaurantOrder; mode: 'kot' | 'receipt' } | null>(null);

  const seenNewIdsRef = useRef<Set<string>>(new Set());
  const initialLoadedRef = useRef(false);

  useEffect(() => {
    if (!shopId) return;
    getRestaurantSettings(shopId).then(setSettings).catch(() => {});
    const uTables = subscribeRestaurantTables(shopId, setTables, () => {});
    const uOrders = subscribeRestaurantOrders(
      shopId,
      (list) => {
        if (!initialLoadedRef.current) {
          list.filter((o) => o.status === 'new').forEach((o) => seenNewIdsRef.current.add(o.id));
          initialLoadedRef.current = true;
        } else {
          for (const o of list) {
            if (o.status === 'new' && !seenNewIdsRef.current.has(o.id)) {
              seenNewIdsRef.current.add(o.id);
              if (soundEnabled) playNewOrderChime();
              showBrowserOrderNotification(
                `New Order ${o.orderNumber} (${o.tableName})`,
                `${o.customerName} · ${formatPKR(o.total)}`
              );
            }
          }
        }
        setOrders(list);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => { uTables(); uOrders(); };
  }, [shopId, soundEnabled]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter === 'active' && !['new', 'accepted', 'preparing', 'ready'].includes(o.status)) return false;
      if (statusFilter !== 'all' && statusFilter !== 'active' && o.status !== statusFilter) return false;
      if (tableFilter !== 'all' && o.tableId !== tableFilter) return false;
      if (dateFilter && formatKarachiDateKey(o.createdAt) !== dateFilter) return false;
      return true;
    });
  }, [orders, statusFilter, tableFilter, dateFilter]);

  const canManagePayments = hasPermission('restaurant_payments');
  const actorLabel = currentUser?.email || currentUser?.uid || 'staff';
  const restaurantName = settings?.name || shop?.name || 'Restaurant';

  const handleTransition = async (order: RestaurantOrder, nextStatus: RestaurantOrderStatus, reason?: string) => {
    if (!shopId || isReadOnly) return;
    setBusyOrderId(order.id);
    try {
      await updateRestaurantOrderStatus(shopId, order, nextStatus, actorLabel, reason);
      showToast(`Order ${order.orderNumber} marked ${RESTAURANT_ORDER_STATUS_LABELS[nextStatus]}.`, 'success');
      setCancelTarget(null);
      setCancelReason('');
    } catch (err: any) {
      showToast(err?.message || 'Status update failed.', 'error');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleConfirmCash = async (order: RestaurantOrder) => {
    if (!shopId || isReadOnly || !canManagePayments) return;
    setBusyOrderId(order.id);
    try {
      await confirmCashPayment(
        shopId,
        order,
        currentUser?.uid || 'staff',
        currentUser?.email || '',
        'Confirmed from Live Orders'
      );
      showToast(`Cash received for ${order.orderNumber}.`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not confirm cash payment.', 'error');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleEnableNotifications = async () => {
    const res = await requestOrderNotificationPermission();
    setNotifPerm(res);
    if (res === 'granted') showToast('Browser alerts enabled.', 'success');
    else showToast('Browser notification permission was not granted.', 'info');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" />
        <span className="text-sm">Connecting to live orders…</span>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Live Orders</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time queue synced with table QR menus and the Kitchen Display System.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 min-h-[40px]"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-[#065F46]" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            Chime {soundEnabled ? 'On' : 'Off'}
          </button>
          {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
            <button
              type="button"
              onClick={handleEnableNotifications}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 min-h-[40px]"
            >
              <Bell className="w-4 h-4 text-[#065F46]" />
              Desktop Alerts
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="no-print flex flex-wrap items-center gap-2.5">
        {[
          { key: 'active', label: 'Active' },
          { key: 'new', label: 'New' },
          { key: 'accepted', label: 'Accepted' },
          { key: 'preparing', label: 'Preparing' },
          { key: 'ready', label: 'Ready' },
          { key: 'served', label: 'Served' },
          { key: 'cancelled', label: 'Cancelled' },
          { key: 'all', label: 'All' },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setStatusFilter(f.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
              statusFilter === f.key
                ? 'bg-[#065F46] text-white border-[#065F46]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
        <select
          value={tableFilter}
          onChange={(e) => setTableFilter(e.target.value)}
          className="ml-auto px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium"
        >
          <option value="all">All Tables</option>
          {tables.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
        />
      </div>

      {/* Orders Grid */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredOrders.length === 0 ? (
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
            No orders match the current filter.
          </div>
        ) : (
          filteredOrders.map((order) => {
            const busy = busyOrderId === order.id;
            const waMsg = formatRestaurantOrderWhatsAppMessage(order, restaurantName, 'manual');
            const waPhone = order.customerPhone || settings?.whatsappOrderNumber || '';
            const waUrl = buildWhatsAppClickToChatUrl(waPhone, waMsg);
            return (
              <div key={order.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-slate-900">{order.orderNumber}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-xs font-semibold">
                        {order.tableName}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-xs font-semibold ${STATUS_BADGE_CLASSES[order.status]}`}>
                        {RESTAURANT_ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {order.customerName}
                      {order.customerPhone ? ` · ${order.customerPhone}` : ''} ·{' '}
                      <span className="tabular-nums">{formatElapsedTime(order.createdAt, nowMs)}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-bold text-[#065F46] tabular-nums">{formatPKR(order.total)}</p>
                    <p className="text-[11px] font-semibold text-slate-600">
                      {RESTAURANT_PROVIDER_LABELS[order.paymentProvider] || order.paymentMethod}
                    </p>
                    <p
                      className={`text-[11px] font-semibold ${
                        order.paymentStatus === 'paid'
                          ? 'text-emerald-700'
                          : order.paymentStatus === 'pending_verification'
                          ? 'text-amber-700'
                          : order.paymentStatus === 'rejected'
                          ? 'text-red-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {RESTAURANT_PAYMENT_STATUS_LABELS[order.paymentStatus] || order.paymentStatus}
                    </p>
                  </div>
                </div>

                <ul className="border-t border-b border-slate-100 py-2.5 space-y-1.5 text-sm">
                  {order.items.map((it, idx) => (
                    <li key={idx} className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-semibold text-slate-900 tabular-nums">{it.quantity}×</span>{' '}
                        <span className="text-slate-800">{it.name}</span>
                        {it.selectedModifiers.length > 0 && (
                          <p className="text-xs text-slate-500">
                            {it.selectedModifiers.map((m) => m.optionName).join(', ')}
                          </p>
                        )}
                        {it.specialInstructions && (
                          <p className="text-xs text-amber-700 font-medium">Note: {it.specialInstructions}</p>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-slate-700 tabular-nums shrink-0">
                        {formatPKR(it.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                {order.notes && (
                  <p className="text-xs bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-amber-900">
                    <strong>Order Note:</strong> {order.notes}
                  </p>
                )}
                {order.cancellationReason && (
                  <p className="text-xs bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 text-rose-800">
                    <strong>Reason:</strong> {order.cancellationReason}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {order.status === 'new' && (
                    <>
                      <button
                        type="button"
                        disabled={busy || isReadOnly}
                        onClick={() => handleTransition(order, 'accepted')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#065F46] text-white text-xs font-semibold hover:bg-[#054d39] disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={busy || isReadOnly}
                        onClick={() => setCancelTarget({ order, mode: 'rejected' })}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </>
                  )}
                  {order.status === 'accepted' && (
                    <button
                      type="button"
                      disabled={busy || isReadOnly}
                      onClick={() => handleTransition(order, 'preparing')}
                      className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                    >
                      Start Preparing
                    </button>
                  )}
                  {order.status === 'preparing' && (
                    <button
                      type="button"
                      disabled={busy || isReadOnly}
                      onClick={() => handleTransition(order, 'ready')}
                      className="px-3 py-2 rounded-lg bg-[#065F46] text-white text-xs font-semibold hover:bg-[#054d39]"
                    >
                      Mark Ready
                    </button>
                  )}
                  {order.status === 'ready' && (
                    <button
                      type="button"
                      disabled={busy || isReadOnly}
                      onClick={() => handleTransition(order, 'served')}
                      className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                    >
                      Mark Served
                    </button>
                  )}
                  {['accepted', 'preparing', 'ready'].includes(order.status) && (
                    <button
                      type="button"
                      disabled={busy || isReadOnly}
                      onClick={() => setCancelTarget({ order, mode: 'cancelled' })}
                      className="px-3 py-2 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50"
                    >
                      Cancel
                    </button>
                  )}
                  {order.paymentMethod === 'manual' &&
                    (order.paymentStatus === 'pending_verification' ||
                      order.paymentStatus === 'rejected') && (
                      <Link
                        to="/dashboard/restaurant/payments"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verify Receipt
                      </Link>
                    )}
                  {order.paymentMethod !== 'manual' &&
                    order.paymentStatus !== 'paid' &&
                    !['cancelled', 'rejected'].includes(order.status) &&
                    canManagePayments && (
                      <button
                        type="button"
                        disabled={busy || isReadOnly}
                        onClick={() => handleConfirmCash(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-[#065F46] text-xs font-semibold hover:bg-emerald-100"
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        Confirm Cash
                      </button>
                    )}

                  <div className="ml-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPrintTarget({ order, mode: 'kot' })}
                      className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      title="Print Kitchen Order Ticket"
                    >
                      KOT
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintTarget({ order, mode: 'receipt' })}
                      className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      title="Print Customer Receipt"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => logWhatsAppFallbackOpened(shopId, order, 'manual', waPhone, waMsg)}
                      className="p-2 rounded-lg border border-slate-200 text-emerald-700 hover:bg-emerald-50"
                      title="Open WhatsApp message"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Cancel / Reject Modal */}
      {cancelTarget && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              {cancelTarget.mode === 'rejected' ? 'Reject' : 'Cancel'} Order {cancelTarget.order.orderNumber}
            </h2>
            <textarea
              rows={3}
              required
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Enter reason (e.g. item out of stock, guest requested cancel)"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCancelTarget(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold">
                Back
              </button>
              <button
                type="button"
                disabled={!cancelReason.trim() || busyOrderId === cancelTarget.order.id}
                onClick={() => handleTransition(cancelTarget.order, cancelTarget.mode, cancelReason.trim())}
                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-semibold disabled:opacity-50"
              >
                Confirm {cancelTarget.mode === 'rejected' ? 'Rejection' : 'Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable KOT / Receipt Modal */}
      {printTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 print:bg-white flex items-center justify-center p-4 print:p-0">
          <div className="bg-white rounded-xl print:rounded-none border border-slate-200 print:border-0 max-w-sm w-full p-6 space-y-4 font-mono text-xs text-slate-900">
            <div className="no-print flex items-center justify-between border-b border-slate-200 pb-2 font-sans">
              <span className="font-bold text-sm">
                {printTarget.mode === 'kot' ? 'Kitchen Order Ticket' : 'Customer Receipt'}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#065F46] text-white text-xs font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
                <button type="button" onClick={() => setPrintTarget(null)} className="p-1 text-slate-400">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="text-center space-y-0.5">
              <p className="text-sm font-bold">{restaurantName}</p>
              <p className="uppercase font-bold">
                {printTarget.mode === 'kot' ? '*** KOT ***' : 'DINE-IN RECEIPT'}
              </p>
              <p>{printTarget.order.orderNumber} | {printTarget.order.tableName}</p>
              <p>{new Date(printTarget.order.createdAt).toLocaleString('en-PK')}</p>
            </div>
            <div className="border-t border-b border-dashed border-slate-400 py-2 space-y-1.5">
              {printTarget.order.items.map((it, i) => (
                <div key={i}>
                  <div className="flex justify-between gap-2">
                    <span className="font-bold">{it.quantity}x {it.name}</span>
                    {printTarget.mode === 'receipt' && (
                      <span>{Math.round(it.lineTotal).toLocaleString('en-PK')}</span>
                    )}
                  </div>
                  {it.selectedModifiers.length > 0 && (
                    <p className="pl-3 text-[11px]">{it.selectedModifiers.map((m) => `+ ${m.optionName}`).join(', ')}</p>
                  )}
                  {it.specialInstructions && (
                    <p className="pl-3 text-[11px] font-bold">NOTE: {it.specialInstructions}</p>
                  )}
                </div>
              ))}
            </div>
            {printTarget.mode === 'receipt' ? (
              <div className="space-y-1">
                <div className="flex justify-between"><span>Subtotal</span><span>Rs. {Math.round(printTarget.order.subtotal)}</span></div>
                {printTarget.order.discountAmount > 0 && (
                  <div className="flex justify-between"><span>Discount</span><span>-Rs. {Math.round(printTarget.order.discountAmount)}</span></div>
                )}
                {printTarget.order.taxAmount > 0 && (
                  <div className="flex justify-between"><span>Tax ({printTarget.order.taxRatePercent}%)</span><span>Rs. {Math.round(printTarget.order.taxAmount)}</span></div>
                )}
                {(printTarget.order.serviceChargeAmount || 0) > 0 && (
                  <div className="flex justify-between"><span>Service</span><span>Rs. {Math.round(printTarget.order.serviceChargeAmount || 0)}</span></div>
                )}
                <div className="flex justify-between font-bold text-sm border-t border-dashed border-slate-400 pt-1">
                  <span>TOTAL</span>
                  <span>Rs. {Math.round(printTarget.order.total).toLocaleString('en-PK')}</span>
                </div>
                <p className="text-center pt-1 uppercase">
                  {printTarget.order.paymentMethod} — {printTarget.order.paymentStatus}
                </p>
                {settings?.receiptFooterNote && (
                  <p className="text-center text-[11px] pt-1">{settings.receiptFooterNote}</p>
                )}
              </div>
            ) : (
              <div>
                <p>Guest: {printTarget.order.customerName}</p>
                {printTarget.order.notes && <p className="font-bold mt-1">NOTE: {printTarget.order.notes}</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. KITCHEN DISPLAY SYSTEM (KDS)
// ============================================================================
export const RestaurantKitchenDisplayPage: React.FC = () => {
  const { shopId, isReadOnly } = useDashboard();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const nowMs = useNowTicker(20_000);
  const containerRef = useRef<HTMLDivElement>(null);

  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!shopId) return;
    return subscribeRestaurantOrders(
      shopId,
      (list) => { setOrders(list); setLoading(false); },
      () => setLoading(false)
    );
  }, [shopId]);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      showToast('Fullscreen is not supported in this frame.', 'info');
    }
  };

  const columns: Array<{
    status: RestaurantOrderStatus;
    title: string;
    nextStatus: RestaurantOrderStatus;
    nextLabel: string;
    headerBg: string;
  }> = [
    { status: 'new', title: 'New Orders', nextStatus: 'accepted', nextLabel: 'Accept', headerBg: 'bg-amber-600' },
    { status: 'accepted', title: 'Accepted', nextStatus: 'preparing', nextLabel: 'Start Cooking', headerBg: 'bg-sky-700' },
    { status: 'preparing', title: 'Preparing', nextStatus: 'ready', nextLabel: 'Mark Ready', headerBg: 'bg-indigo-700' },
    { status: 'ready', title: 'Ready', nextStatus: 'served', nextLabel: 'Served', headerBg: 'bg-[#065F46]' },
  ];

  const handleAdvance = async (order: RestaurantOrder, next: RestaurantOrderStatus) => {
    if (!shopId || isReadOnly) return;
    setBusyId(order.id);
    try {
      await updateRestaurantOrderStatus(shopId, order, next, currentUser?.email || 'kitchen');
    } catch (err: any) {
      showToast(err?.message || 'Update failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" />
        <span className="text-sm">Loading Kitchen Display…</span>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`space-y-4 ${isFullscreen ? 'bg-slate-950 p-5 min-h-screen overflow-y-auto' : ''}`}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ChefHat className={`w-6 h-6 ${isFullscreen ? 'text-emerald-400' : 'text-[#065F46]'}`} />
          <h1 className={`text-2xl font-bold ${isFullscreen ? 'text-white' : 'text-slate-900'}`}>
            Kitchen Display System
          </h1>
        </div>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {columns.map((col) => {
          const colOrders = orders
            .filter((o) => o.status === col.status)
            .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
          return (
            <div key={col.status} className="bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
              <div className={`${col.headerBg} text-white px-4 py-3 flex items-center justify-between`}>
                <span className="font-bold text-sm">{col.title}</span>
                <span className="font-mono text-xs font-bold bg-black/20 px-2 py-0.5 rounded tabular-nums">
                  {colOrders.length}
                </span>
              </div>
              <div className="p-3 space-y-3 min-h-[240px]">
                {colOrders.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">No tickets</p>
                ) : (
                  colOrders.map((o) => {
                    const mins = getElapsedMinutes(o.createdAt, nowMs);
                    const overdue = mins >= 20;
                    return (
                      <div key={o.id} className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5 shadow-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-base text-slate-900">{o.tableName}</span>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded tabular-nums ${
                              overdue ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            {mins}m
                          </span>
                        </div>
                        <p className="text-xs font-mono text-slate-500">{o.orderNumber} · {o.customerName}</p>
                        <ul className="border-t border-slate-100 pt-2 space-y-1.5 text-sm">
                          {o.items.map((it, i) => (
                            <li key={i}>
                              <p className="font-bold text-slate-900">
                                {it.quantity}× {it.name}
                              </p>
                              {it.selectedModifiers.length > 0 && (
                                <p className="text-xs text-slate-600">
                                  {it.selectedModifiers.map((m) => m.optionName).join(', ')}
                                </p>
                              )}
                              {it.specialInstructions && (
                                <p className="text-xs font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded mt-0.5">
                                  {it.specialInstructions}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                        {o.notes && (
                          <p className="text-xs font-semibold text-amber-900 bg-amber-50 p-2 rounded">
                            {o.notes}
                          </p>
                        )}
                        <button
                          type="button"
                          disabled={busyId === o.id || isReadOnly}
                          onClick={() => handleAdvance(o, col.nextStatus)}
                          className="w-full py-2.5 rounded-lg bg-[#065F46] text-white text-sm font-bold hover:bg-[#054d39] disabled:opacity-50 min-h-[44px]"
                        >
                          {busyId === o.id ? 'Updating…' : col.nextLabel}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
