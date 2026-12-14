import React, { useEffect, useMemo, useState } from 'react';
import { Filter, Loader2, RotateCcw } from 'lucide-react';
import {
  getPlatformAnalytics,
  getPlatformActivityLogs,
  getSubscriptionPlans,
  PlatformAnalyticsFilter,
  PlatformAnalyticsSummary,
} from '../services/platformService';
import { ActivityLog, BusinessType, SubscriptionPlan } from '../types';
import { ALL_INDUSTRY_META } from '../config/industryConfig';
import { PAKISTAN_LOCATIONS } from '../data/locations';
import { formatPKR } from '../data/seedData';
import { SimpleBarChart, DistributionMeters } from '../components/common/SimpleCharts';

const DEFAULT_FILTER: PlatformAnalyticsFilter = {
  dateRange: 'all',
  province: 'all',
  city: 'all',
  businessType: 'all',
  planId: 'all',
  status: 'all',
};

export const SuperAdminAnalyticsPage: React.FC = () => {
  const [filter, setFilter] = useState<PlatformAnalyticsFilter>(DEFAULT_FILTER);
  const [stats, setStats] = useState<PlatformAnalyticsSummary | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const provinceOptions = useMemo(() => {
    const base = new Set(PAKISTAN_LOCATIONS.map((l) => l.province));
    stats?.availableProvinces?.forEach((p) => {
      if (p) base.add(p);
    });
    return Array.from(base).sort();
  }, [stats?.availableProvinces]);

  const cityOptions = useMemo(() => {
    const base = new Set(
      PAKISTAN_LOCATIONS.filter(
        (l) => !filter.province || filter.province === 'all' || l.province === filter.province
      ).map((l) => l.city)
    );
    if (!filter.province || filter.province === 'all') {
      stats?.availableCities?.forEach((c) => {
        if (c) base.add(c);
      });
    }
    return Array.from(base).sort();
  }, [filter.province, stats?.availableCities]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      getPlatformAnalytics(filter),
      getPlatformActivityLogs(60),
      plans.length > 0 ? Promise.resolve(plans) : getSubscriptionPlans(),
    ])
      .then(([s, l, p]) => {
        if (!active) return;
        setStats(s);
        setLogs(l);
        if (plans.length === 0) setPlans(p);
      })
      .catch((err: any) => {
        if (!active) return;
        setError(err?.message || 'Could not load platform analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter]);

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">National Platform &amp; Audit Analytics</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time Pakistan-wide revenue, province &amp; city reach, 19-industry tenant mix, support &amp; sales metrics.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFilter(DEFAULT_FILTER)}
          className="self-start px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
        </button>
      </div>

      {/* Combined Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
          <Filter className="w-3.5 h-3.5 text-[#065F46]" /> Combined National Filters
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Date Window</label>
            <select
              value={filter.dateRange || 'all'}
              onChange={(e) => setFilter((f) => ({ ...f, dateRange: e.target.value as any }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              <option value="all">All Time</option>
              <option value="this_month">This Month</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Province / Region</label>
            <select
              value={filter.province || 'all'}
              onChange={(e) => setFilter((f) => ({ ...f, province: e.target.value, city: 'all' }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              <option value="all">All Provinces</option>
              {provinceOptions.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">City</label>
            <select
              value={filter.city || 'all'}
              onChange={(e) => setFilter((f) => ({ ...f, city: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              <option value="all">All Cities</option>
              {cityOptions.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Business Type</label>
            <select
              value={filter.businessType || 'all'}
              onChange={(e) => setFilter((f) => ({ ...f, businessType: e.target.value as BusinessType | 'all' }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              <option value="all">All 19 Industries</option>
              {ALL_INDUSTRY_META.map((ind) => (
                <option key={ind.id} value={ind.id}>
                  {ind.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Plan Tier</label>
            <select
              value={filter.planId || 'all'}
              onChange={(e) => setFilter((f) => ({ ...f, planId: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              <option value="all">All Plans</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Shop Status</label>
            <select
              value={filter.status || 'all'}
              onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value as any }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="trial">Trial</option>
              <option value="suspended">Suspended</option>
              <option value="expired">Expired Subscription</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {loading || !stats ? (
        <div className="py-20 flex justify-center text-xs text-slate-500 gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" /> Loading national analytics...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] font-semibold text-slate-500">Matched Shops</p>
              <p className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">{stats.totalShops}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{stats.activeShops} active · {stats.trialShops} trial</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] font-semibold text-slate-500">Collected Revenue</p>
              <p className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
                {formatPKR(stats.totalSubscriptionRevenue)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">{stats.pendingPaymentsCount} pending proofs</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] font-semibold text-slate-500">Monthly Recurring (MRR)</p>
              <p className="text-xl font-extrabold text-[#065F46] mt-1 tabular-nums">
                {formatPKR(stats.monthlyRecurringRevenue)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">{stats.paidShops} paid · {stats.freeShops} free/trial</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] font-semibold text-slate-500">Renewals / Trial Conv.</p>
              <p className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
                {stats.renewalsCount} / {stats.trialConversionRate}%
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">{stats.convertedTrials} converted trials</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] font-semibold text-slate-500">Support Tickets</p>
              <p className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
                {stats.supportTicketsStats.open} open / {stats.supportTicketsStats.total}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">{stats.supportTicketsStats.resolved} resolved</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] font-semibold text-slate-500">Sales Force / Catalog</p>
              <p className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
                {stats.salesTeamSummary.activeMembers}/{stats.salesTeamSummary.totalMembers} reps
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {stats.totalProductsAcrossShops} items · {stats.totalOrdersAcrossShops} orders
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-4">6-Month Shop Registration Velocity</h3>
              <SimpleBarChart
                data={stats.monthlyRegistrationsChart.map((m) => ({ label: m.label, value: m.count }))}
                barColor="#065F46"
              />
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-4">Tenant Distribution by Tier</h3>
              <DistributionMeters
                items={stats.planBreakdown.map((p, i) => ({
                  label: p.planName,
                  count: p.count,
                  color: ['#065F46', '#0f172a', '#d97706'][i % 3],
                }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-4">Province Distribution</h3>
              {stats.provinceBreakdown.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No province data for selected filter.</p>
              ) : (
                <DistributionMeters
                  items={stats.provinceBreakdown.map((p, idx) => ({
                    label: p.province,
                    count: p.count,
                    color: ['#065F46', '#0284c7', '#7c3aed', '#d97706', '#0f172a'][idx % 5],
                  }))}
                />
              )}
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-4">Top Cities Across Pakistan</h3>
              {stats.cityBreakdown.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No city data for selected filter.</p>
              ) : (
                <DistributionMeters
                  items={stats.cityBreakdown.map((c, idx) => ({
                    label: c.city,
                    count: c.count,
                    color: ['#0f172a', '#065F46', '#0284c7', '#d97706', '#059669'][idx % 5],
                  }))}
                />
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-4">Tenants Across All 19 Business Industries</h3>
            <DistributionMeters
              items={stats.industryBreakdown.map((ind, idx) => ({
                label: ind.label,
                count: ind.count,
                color: ['#065F46', '#0f172a', '#d97706', '#0284c7', '#7c3aed'][idx % 5],
              }))}
            />
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Platform Audit Trail</h3>
            {logs.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No platform logs recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {logs.map((log) => (
                  <div key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900">{log.action}</span>{' '}
                      <span className="text-slate-600">— {log.details}</span>
                      <p className="text-[11px] text-slate-400">Actor: {log.actorEmail}</p>
                    </div>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
