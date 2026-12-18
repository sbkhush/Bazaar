import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Loader2,
  TrendingUp,
  ShoppingBag,
  Clock,
  RotateCcw,
  Receipt,
  Calendar,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import { useToast } from '../../components/common/Toast';
import { formatPKR } from '../../data/seedData';
import { DistributionMeters, SimpleBarChart } from '../../components/common/SimpleCharts';
import {
  subscribeRestaurantCategories,
  subscribeRestaurantOrders,
  subscribeRestaurantPayments,
  subscribeRestaurantTables,
} from '../../services/restaurantService';
import {
  computeRestaurantReportMetrics,
  formatKarachiDateKey,
} from '../../utils/restaurantDomain';
import type {
  RestaurantCategory,
  RestaurantOrder,
  RestaurantPayment,
  RestaurantTable,
} from '../../types/restaurant';

type RangePreset = 'today' | '7d' | '30d' | 'all' | 'custom';

function escapeCsvCell(raw: unknown): string {
  let str = String(raw ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function shiftDateKey(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 86_400_000);
  return formatKarachiDateKey(d);
}

export const RestaurantReportsPage: React.FC = () => {
  const { shopId, shop } = useDashboard();
  const { showToast } = useToast();

  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [payments, setPayments] = useState<RestaurantPayment[]>([]);
  const [categories, setCategories] = useState<RestaurantCategory[]>([]);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [loading, setLoading] = useState(true);

  const [preset, setPreset] = useState<RangePreset>('30d');
  const [fromDate, setFromDate] = useState<string>(() => shiftDateKey(29));
  const [toDate, setToDate] = useState<string>(() => shiftDateKey(0));

  useEffect(() => {
    if (!shopId) return;
    let ready = 0;
    const done = () => {
      ready += 1;
      if (ready >= 4) setLoading(false);
    };
    const u1 = subscribeRestaurantOrders(
      shopId,
      (list) => {
        setOrders(list);
        done();
      },
      () => {
        showToast('Failed to load orders for reports.', 'error');
        done();
      }
    );
    const u2 = subscribeRestaurantPayments(
      shopId,
      (list) => {
        setPayments(list);
        done();
      },
      () => done()
    );
    const u3 = subscribeRestaurantCategories(
      shopId,
      (list) => {
        setCategories(list);
        done();
      },
      () => done()
    );
    const u4 = subscribeRestaurantTables(
      shopId,
      (list) => {
        setTables(list);
        done();
      },
      () => done()
    );
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [shopId]);

  const applyPreset = (next: Exclude<RangePreset, 'custom'>) => {
    setPreset(next);
    const today = shiftDateKey(0);
    if (next === 'today') {
      setFromDate(today);
      setToDate(today);
    } else if (next === '7d') {
      setFromDate(shiftDateKey(6));
      setToDate(today);
    } else if (next === '30d') {
      setFromDate(shiftDateKey(29));
      setToDate(today);
    } else {
      setFromDate('');
      setToDate('');
    }
  };

  const filteredOrders = useMemo(() => {
    if (preset === 'all' && !fromDate && !toDate) return orders;
    return orders.filter((o) => {
      const key = formatKarachiDateKey(o.createdAt);
      if (!key) return false;
      if (fromDate && key < fromDate) return false;
      if (toDate && key > toDate) return false;
      return true;
    });
  }, [orders, preset, fromDate, toDate]);

  const filteredPayments = useMemo(() => {
    if (preset === 'all' && !fromDate && !toDate) return payments;
    return payments.filter((p) => {
      const key = formatKarachiDateKey(p.refundedAt || p.paidAt || p.createdAt);
      if (!key) return false;
      if (fromDate && key < fromDate) return false;
      if (toDate && key > toDate) return false;
      return true;
    });
  }, [payments, preset, fromDate, toDate]);

  const metrics = useMemo(
    () =>
      computeRestaurantReportMetrics({
        orders: filteredOrders,
        payments: filteredPayments,
        categories,
        tables,
      }),
    [filteredOrders, filteredPayments, categories, tables]
  );

  const chartData = useMemo(
    () =>
      metrics.dailySeries.slice(-14).map((pt) => ({
        label: pt.date.slice(5),
        value: Math.round(pt.revenue),
      })),
    [metrics.dailySeries]
  );

  const handleExportCsv = () => {
    if (filteredOrders.length === 0) {
      showToast('No orders in the selected date range to export.', 'info');
      return;
    }
    const headers = [
      'Order Number',
      'Date (PKT)',
      'Table',
      'Customer Name',
      'Customer Phone',
      'Order Status',
      'Payment Method',
      'Payment Provider',
      'Payment Status',
      'Items Count',
      'Subtotal (PKR)',
      'Discount (PKR)',
      'Tax (PKR)',
      'Service Charge (PKR)',
      'Total (PKR)',
      'Transaction Reference',
      'Verified By',
    ];
    const rows = filteredOrders.map((o) => [
      o.orderNumber,
      formatKarachiDateKey(o.createdAt),
      o.tableName,
      o.customerName,
      o.customerPhone || '',
      o.status,
      o.paymentMethod,
      o.paymentProvider,
      o.paymentStatus,
      (o.items || []).reduce((s, it) => s + Number(it.quantity || 0), 0),
      o.subtotal,
      o.discountAmount,
      o.taxAmount,
      o.serviceChargeAmount || 0,
      o.total,
      o.paymentReference || '',
      o.paymentVerifiedByEmail || '',
    ]);
    const csv = [headers, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = shop?.slug || 'restaurant';
    const suffix = fromDate && toDate ? `${fromDate}_to_${toDate}` : 'all-time';
    link.download = `${slug}-orders-${suffix}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredOrders.length} order(s) to CSV.`, 'success');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2 text-[#065F46]" />
        Loading restaurant analytics...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Reports &amp; Analytics</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Collected revenue counts strictly verified <strong className="font-semibold text-slate-700">paid</strong> orders.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054E3A]"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Date Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'today', label: 'Today' },
              { id: '7d', label: 'Last 7 Days' },
              { id: '30d', label: 'Last 30 Days' },
              { id: 'all', label: 'All Time' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                preset === p.id
                  ? 'bg-[#065F46] text-white border-[#065F46]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input
            type="date"
            aria-label="From date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPreset('custom');
            }}
            className="border border-slate-200 rounded-md px-2.5 py-1.5 text-xs text-slate-800"
          />
          <span>to</span>
          <input
            type="date"
            aria-label="To date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPreset('custom');
            }}
            className="border border-slate-200 rounded-md px-2.5 py-1.5 text-xs text-slate-800"
          />
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Collected Revenue</span>
            <TrendingUp className="w-4 h-4 text-[#065F46]" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatPKR(metrics.collectedRevenue)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {metrics.paidOrdersCount} paid order(s)
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Orders</span>
            <ShoppingBag className="w-4 h-4 text-slate-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-2 tabular-nums">{metrics.totalOrders}</p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {metrics.cancelledOrdersCount + metrics.rejectedOrdersCount} cancelled/rejected
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Average Order Value</span>
            <Receipt className="w-4 h-4 text-slate-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatPKR(metrics.averageOrderValue)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Across paid orders</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pending Payment</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatPKR(metrics.pendingPaymentAmount)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {metrics.pendingOrdersCount} active order(s)
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Refunded</span>
            <RotateCcw className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatPKR(metrics.refundedAmount)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Excluded from revenue</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Daily Paid Revenue</h2>
            <span className="text-xs text-slate-500">Asia/Karachi (latest 14 days in range)</span>
          </div>
          {chartData.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-sm text-slate-400">
              No order data for this date range yet.
            </div>
          ) : (
            <div className="pt-4">
              <SimpleBarChart data={chartData} height={180} barColor="#065f46" valuePrefix="Rs. " />
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Verified Revenue by Method</h2>
            <p className="text-xs text-slate-500 mt-0.5">Approved paid orders only</p>
          </div>
          <DistributionMeters
            items={[
              {
                label: `Cash (${formatPKR(metrics.cashPaidRevenue)})`,
                count: Math.round(metrics.cashPaidRevenue),
                color: '#065f46',
              },
              {
                label: `JazzCash Manual (${formatPKR(metrics.jazzcashManualCollected)})`,
                count: Math.round(metrics.jazzcashManualCollected),
                color: '#0f766e',
              },
              {
                label: `Easypaisa Manual (${formatPKR(metrics.easypaisaManualCollected)})`,
                count: Math.round(metrics.easypaisaManualCollected),
                color: '#0d9488',
              },
              {
                label: `Bank Transfer (${formatPKR(metrics.bankTransferCollected)})`,
                count: Math.round(metrics.bankTransferCollected),
                color: '#0284c7',
              },
              {
                label: `Online Gateways (${formatPKR(metrics.onlinePaidRevenue)})`,
                count: Math.round(metrics.onlinePaidRevenue),
                color: '#475569',
              },
            ]}
          />
          <div className="pt-4 border-t border-slate-100 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Today&apos;s Paid Revenue</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {formatPKR(metrics.todayPaidRevenue)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>This Month Paid Revenue</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {formatPKR(metrics.monthPaidRevenue)}
              </span>
            </div>
            <div className="flex justify-between text-amber-800 pt-2 border-t border-slate-100">
              <span>Pending Verification ({metrics.pendingVerificationCount})</span>
              <span className="font-semibold tabular-nums">
                {formatPKR(metrics.pendingVerificationAmount)}
              </span>
            </div>
            <div className="flex justify-between text-red-700">
              <span>Rejected Payments ({metrics.rejectedPaymentCount})</span>
              <span className="font-semibold tabular-nums">
                {formatPKR(metrics.rejectedPaymentAmount)}
              </span>
            </div>
            <div className="flex justify-between text-orange-800">
              <span>Refund Pending ({metrics.refundPendingCount})</span>
              <span className="font-semibold tabular-nums">
                {formatPKR(metrics.refundPendingAmount)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Breakdown Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Best-Selling Products */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Best-Selling Dishes</h2>
          </div>
          {metrics.bestSellingProducts.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">No paid item sales yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {metrics.bestSellingProducts.slice(0, 15).map((p) => (
                <div key={p.menuItemId} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{p.name}</p>
                    <p className="text-slate-500 tabular-nums">{p.quantity} sold</p>
                  </div>
                  <span className="font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatPKR(p.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Category Sales */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Category Sales</h2>
          </div>
          {metrics.categorySales.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">No paid category sales yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {metrics.categorySales.map((c) => (
                <div key={c.categoryId} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{c.categoryName}</p>
                    <p className="text-slate-500 tabular-nums">{c.quantity} item(s)</p>
                  </div>
                  <span className="font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatPKR(c.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Table-Wise Sales */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Table-Wise Sales</h2>
          </div>
          {metrics.tableSales.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">No paid table sales yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {metrics.tableSales.map((t) => (
                <div key={t.tableId} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{t.tableName}</p>
                    <p className="text-slate-500 tabular-nums">{t.orderCount} paid order(s)</p>
                  </div>
                  <span className="font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatPKR(t.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
