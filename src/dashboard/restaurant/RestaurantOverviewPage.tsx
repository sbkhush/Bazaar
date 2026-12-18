import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UtensilsCrossed,
  QrCode,
  ChefHat,
  ClipboardList,
  CheckCircle2,
  Circle,
  ExternalLink,
  Loader2,
  AlertTriangle,
  LayoutGrid,
  CreditCard,
  BarChart3,
  Settings,
  Plus,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import { useToast } from '../../components/common/Toast';
import { formatPKR } from '../../data/seedData';
import {
  getRestaurantAppBasePath,
  getRestaurantAppOrigin,
  initializeRestaurantTablesClient,
  subscribeRestaurantCategories,
  subscribeRestaurantMenu,
  subscribeRestaurantOrders,
  subscribeRestaurantTables,
} from '../../services/restaurantService';
import {
  RESTAURANT_ORDER_STATUS_LABELS,
  buildRestaurantMenuUrl,
  computeRestaurantReportMetrics,
  formatElapsedTime,
  getEffectiveRestaurantAdminConfig,
  isActiveRestaurantOrderStatus,
} from '../../utils/restaurantDomain';
import type {
  RestaurantCategory,
  RestaurantMenuItem,
  RestaurantOrder,
  RestaurantTable,
} from '../../types/restaurant';

export const RestaurantOverviewPage: React.FC = () => {
  const { shopId, shop, isReadOnly } = useDashboard();
  const { showToast } = useToast();

  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [categories, setCategories] = useState<RestaurantCategory[]>([]);
  const [menuItems, setMenuItems] = useState<RestaurantMenuItem[]>([]);
  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [initializing, setInitializing] = useState(false);

  useEffect(() => {
    if (!shopId) return;
    let readyCount = 0;
    const markReady = () => {
      readyCount += 1;
      if (readyCount >= 4) setLoading(false);
    };
    const u1 = subscribeRestaurantTables(shopId, (d) => { setTables(d); markReady(); }, () => markReady());
    const u2 = subscribeRestaurantCategories(shopId, (d) => { setCategories(d); markReady(); }, () => markReady());
    const u3 = subscribeRestaurantMenu(shopId, (d) => { setMenuItems(d); markReady(); }, () => markReady());
    const u4 = subscribeRestaurantOrders(shopId, (d) => { setOrders(d); markReady(); }, () => markReady());
    return () => { u1(); u2(); u3(); u4(); };
  }, [shopId]);

  const adminConfig = useMemo(() => getEffectiveRestaurantAdminConfig(shop?.restaurantConfig), [shop]);
  const metrics = useMemo(
    () => computeRestaurantReportMetrics({ orders, categories, tables }),
    [orders, categories, tables]
  );

  const activeOrders = useMemo(
    () => orders.filter((o) => isActiveRestaurantOrderStatus(o.status)).slice(0, 6),
    [orders]
  );

  const publicMenuUrl = buildRestaurantMenuUrl({
    origin: getRestaurantAppOrigin(),
    basePath: getRestaurantAppBasePath(),
    shopSlug: shop?.slug || shopId,
  });

  const handleInitTables = async () => {
    if (!shopId || isReadOnly) return;
    setInitializing(true);
    try {
      const res = await initializeRestaurantTablesClient(shopId, shop);
      showToast(
        res.createdCount > 0
          ? `Initialized ${res.createdCount} table${res.createdCount === 1 ? '' : 's'} with unique QR codes.`
          : 'Tables are already initialized.',
        'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'Failed to initialize tables.', 'error');
    } finally {
      setInitializing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" />
        <span className="text-sm font-medium">Loading restaurant operations…</span>
      </div>
    );
  }

  const checklist = [
    {
      label: `Initialize dining tables (${tables.length}/${adminConfig.maxTables})`,
      done: tables.length > 0,
      to: '/dashboard/restaurant/tables',
    },
    {
      label: `Create menu categories (${categories.length})`,
      done: categories.length > 0,
      to: '/dashboard/restaurant/categories',
    },
    {
      label: `Add food & drink items (${menuItems.length})`,
      done: menuItems.length > 0,
      to: '/dashboard/restaurant/products',
    },
    {
      label: 'Download & print table QR codes',
      done: tables.length > 0 && menuItems.length > 0,
      to: '/dashboard/restaurant/qr-codes',
    },
    {
      label: 'Configure tax, service charge & WhatsApp alerts',
      done: Boolean(shop?.updatedAt),
      to: '/dashboard/restaurant/settings',
    },
  ];

  const completedSteps = checklist.filter((c) => c.done).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {shop?.name || 'Restaurant'} Overview
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live table orders, digital menu readiness, and verified PKR sales.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/dashboard/restaurant/kitchen"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition min-h-[44px]"
          >
            <ChefHat className="w-4 h-4 text-[#065F46]" />
            Kitchen Display
          </Link>
          <a
            href={publicMenuUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054d39] transition min-h-[44px]"
          >
            <ExternalLink className="w-4 h-4" />
            Preview Digital Menu
          </a>
        </div>
      </div>

      {!adminConfig.enabled && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-sm">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Restaurant module is paused</p>
            <p className="text-amber-800 mt-0.5">
              A Super Admin has disabled the restaurant module for this account. Contact SB Khush support to re-enable it.
            </p>
          </div>
        </div>
      )}

      {/* 1-Click 10-Table Auto-Init Banner */}
      {tables.length === 0 && adminConfig.enabled && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-xl border border-emerald-200 bg-emerald-50">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#065F46] text-white flex items-center justify-center shrink-0">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Set up Table 01 – Table {String(Math.min(10, adminConfig.maxTables)).padStart(2, '0')} in one click
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Automatically generates unique, cryptographically secure QR codes for your dining tables so guests can scan and order immediately.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={initializing || isReadOnly}
            onClick={handleInitTables}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054d39] disabled:opacity-50 transition shrink-0 min-h-[44px]"
          >
            {initializing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Initialize {Math.min(10, adminConfig.maxTables)} Tables
          </button>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Today’s Paid Revenue</p>
          <p className="text-2xl font-bold text-[#065F46] mt-1.5 tabular-nums">
            {formatPKR(metrics.todayPaidRevenue)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Month: {formatPKR(metrics.monthPaidRevenue)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active Orders</p>
          <p className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {metrics.pendingOrdersCount}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Today total: {metrics.todayOrdersCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active Tables</p>
          <p className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {tables.filter((t) => t.isActive).length}{' '}
            <span className="text-sm font-medium text-slate-400">/ {adminConfig.maxTables}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {tables.length} configured
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Menu Items</p>
          <p className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {menuItems.filter((m) => m.isActive).length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {menuItems.filter((m) => m.isActive && m.isAvailable).length} available
          </p>
        </div>
      </div>

      {/* Main Two-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live Active Orders */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">Active Table Orders</h2>
            <Link
              to="/dashboard/restaurant/orders"
              className="text-xs font-semibold text-[#065F46] hover:underline"
            >
              View all orders
            </Link>
          </div>
          {activeOrders.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <ClipboardList className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">No active orders right now</p>
              <p className="text-xs text-slate-500 mt-1">
                New orders scanned from table QR codes will appear here in real time.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeOrders.map((order) => (
                <Link
                  key={order.id}
                  to="/dashboard/restaurant/orders"
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50 transition"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900">{order.orderNumber}</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {order.tableName}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-[#065F46]">
                        {RESTAURANT_ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 truncate">
                      {order.customerName} · {order.items.reduce((s, i) => s + i.quantity, 0)} item(s) ·{' '}
                      {formatElapsedTime(order.createdAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-slate-900 tabular-nums">{formatPKR(order.total)}</p>
                    <p className="text-[11px] uppercase text-slate-500 font-medium">{order.paymentStatus}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Setup Checklist & Quick Actions */}
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-slate-900">Launch Checklist</h2>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                {completedSteps}/{checklist.length}
              </span>
            </div>
            <div className="space-y-2.5">
              {checklist.map((step, i) => (
                <Link
                  key={i}
                  to={step.to}
                  className="flex items-start gap-2.5 text-sm text-slate-700 hover:text-[#065F46] transition"
                >
                  {step.done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                  )}
                  <span className={step.done ? 'line-through text-slate-400' : 'font-medium'}>{step.label}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-base font-bold text-slate-900 mb-3">Quick Links</h2>
            <div className="grid grid-cols-2 gap-2.5 text-xs font-semibold">
              {[
                { label: 'Tables', to: '/dashboard/restaurant/tables', icon: LayoutGrid },
                { label: 'QR Codes', to: '/dashboard/restaurant/qr-codes', icon: QrCode },
                { label: 'Food Items', to: '/dashboard/restaurant/products', icon: UtensilsCrossed },
                { label: 'Payments', to: '/dashboard/restaurant/payments', icon: CreditCard },
                { label: 'Reports', to: '/dashboard/restaurant/reports', icon: BarChart3 },
                { label: 'Settings', to: '/dashboard/restaurant/settings', icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex items-center gap-2 p-3 rounded-lg border border-slate-200 hover:border-[#065F46] hover:bg-emerald-50/40 text-slate-700 transition"
                  >
                    <Icon className="w-4 h-4 text-[#065F46] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
