import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UtensilsCrossed,
  Search,
  RefreshCw,
  Loader2,
  Settings,
  Eye,
  ExternalLink,
  X,
  Save,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/common/Toast';
import { formatPKR } from '../data/seedData';
import {
  getSuperAdminRestaurantOverview,
  updateShopRestaurantConfig,
  type SuperAdminRestaurantSummary,
} from '../services/restaurantService';
import { roundPkr } from '../utils/restaurantDomain';

export const SuperAdminRestaurantsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [rows, setRows] = useState<SuperAdminRestaurantSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'enabled' | 'disabled'>('all');

  const [editing, setEditing] = useState<SuperAdminRestaurantSummary | null>(null);
  const [draftEnabled, setDraftEnabled] = useState(true);
  const [draftMaxTables, setDraftMaxTables] = useState(10);
  const [draftOnline, setDraftOnline] = useState(false);
  const [draftWhatsapp, setDraftWhatsapp] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadOverview = async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await getSuperAdminRestaurantOverview();
      setRows(data);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load restaurant tenants.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadOverview(false);
  }, []);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        count: acc.count + 1,
        enabled: acc.enabled + (r.config.enabled ? 1 : 0),
        tables: acc.tables + r.tableCount,
        orders: acc.orders + r.orderCount,
        revenue: roundPkr(acc.revenue + r.paidRevenue),
      }),
      { count: 0, enabled: 0, tables: 0, orders: 0, revenue: 0 }
    );
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter === 'enabled' && !r.config.enabled) return false;
      if (statusFilter === 'disabled' && r.config.enabled) return false;
      if (!q) return true;
      return (
        r.shop.name.toLowerCase().includes(q) ||
        r.shop.slug.toLowerCase().includes(q) ||
        (r.shop.city || '').toLowerCase().includes(q) ||
        (r.shop.ownerEmail || '').toLowerCase().includes(q)
      );
    });
  }, [rows, search, statusFilter]);

  const openConfig = (row: SuperAdminRestaurantSummary) => {
    setEditing(row);
    setDraftEnabled(row.config.enabled);
    setDraftMaxTables(row.config.maxTables);
    setDraftOnline(row.config.onlinePaymentsEnabled);
    setDraftWhatsapp(row.config.whatsappEnabled);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const updated = await updateShopRestaurantConfig(
        editing.shop.id,
        {
          enabled: draftEnabled,
          maxTables: Math.max(1, Math.min(500, Math.floor(Number(draftMaxTables || 10)))),
          onlinePaymentsEnabled: draftOnline,
          whatsappEnabled: draftWhatsapp,
        },
        currentUser?.email || currentUser?.uid || 'super_admin'
      );
      setRows((prev) =>
        prev.map((r) => (r.shop.id === editing.shop.id ? { ...r, config: updated } : r))
      );
      showToast(`Updated restaurant settings for ${editing.shop.name}.`, 'success');
      setEditing(null);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update restaurant config.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <UtensilsCrossed className="w-6 h-6 text-[#065F46]" />
            Restaurants &amp; QR Ordering
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Control module access, table limits, online payments, and WhatsApp alerts for restaurant tenants.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadOverview(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Restaurants</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{totals.count}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Module Enabled</p>
          <p className="text-2xl font-bold text-[#065F46] mt-1 tabular-nums">{totals.enabled}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Tables</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{totals.tables}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Orders</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{totals.orders}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 col-span-2 sm:col-span-1">
          <p className="text-xs font-medium text-slate-500">Paid Revenue</p>
          <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatPKR(totals.revenue)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, slug, city, or email..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#065F46]"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {(['all', 'enabled', 'disabled'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border ${
                statusFilter === st
                  ? 'bg-[#065F46] text-white border-[#065F46]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center text-slate-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin mr-2 text-[#065F46]" />
            Loading restaurant accounts...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500">
            No restaurant accounts match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Restaurant</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Module</th>
                  <th className="px-4 py-3 text-right">Tables</th>
                  <th className="px-4 py-3 text-right">Dishes</th>
                  <th className="px-4 py-3 text-right">Orders</th>
                  <th className="px-4 py-3 text-right">Paid Revenue</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((row) => (
                  <tr key={row.shop.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{row.shop.name}</p>
                      <p className="text-xs text-slate-500">
                        /{row.shop.slug}
                        {row.shop.city ? ` · ${row.shop.city}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p className="text-slate-800 font-medium">{row.shop.ownerName || '—'}</p>
                      <p className="truncate max-w-[180px]">{row.shop.ownerEmail}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${
                          row.config.enabled
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {row.config.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {row.config.onlinePaymentsEnabled ? 'Online ON' : 'Cash only'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700 whitespace-nowrap">
                      {row.tableCount} / {row.config.maxTables}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      {row.menuItemCount}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      {row.orderCount}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {formatPKR(row.paidRevenue)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openConfig(row)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          Configure
                        </button>
                        <Link
                          to={`/dashboard/restaurant?inspectShopId=${encodeURIComponent(row.shop.id)}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          title="Inspect restaurant dashboard"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          to={`/super-admin/shops/${encodeURIComponent(row.shop.id)}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          title="Shop details"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Configure Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveConfig}
            className="bg-white rounded-xl border border-slate-200 w-full max-w-md p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Configure Restaurant Module</h2>
                <p className="text-xs text-slate-500">{editing.shop.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 pt-1">
              <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-slate-900">Module Enabled</p>
                  <p className="text-xs text-slate-500">Allow QR ordering &amp; restaurant tools</p>
                </div>
                <input
                  type="checkbox"
                  checked={draftEnabled}
                  onChange={(e) => setDraftEnabled(e.target.checked)}
                  className="rounded border-slate-300 text-[#065F46] focus:ring-[#065F46]"
                />
              </label>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Maximum Tables Allowed (1 – 500)
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  required
                  value={draftMaxTables}
                  onChange={(e) => setDraftMaxTables(Number(e.target.value || 10))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#065F46]"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Currently using {editing.tableCount} table(s).
                </p>
              </div>

              <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-slate-900">Online Payments Allowed</p>
                  <p className="text-xs text-slate-500">Requires configured server gateway keys</p>
                </div>
                <input
                  type="checkbox"
                  checked={draftOnline}
                  onChange={(e) => setDraftOnline(e.target.checked)}
                  className="rounded border-slate-300 text-[#065F46] focus:ring-[#065F46]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-slate-900">WhatsApp Notifications Allowed</p>
                  <p className="text-xs text-slate-500">Cloud API &amp; click-to-chat alerts</p>
                </div>
                <input
                  type="checkbox"
                  checked={draftWhatsapp}
                  onChange={(e) => setDraftWhatsapp(e.target.checked)}
                  className="rounded border-slate-300 text-[#065F46] focus:ring-[#065F46]"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054E3A] disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Config
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
