import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import {
  Plus,
  QrCode,
  Download,
  Printer,
  RefreshCw,
  Trash2,
  Edit3,
  ExternalLink,
  Loader2,
  Check,
  X,
  LayoutGrid,
  Copy,
  FileDown,
  Search,
  History,
  RotateCw,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import { useToast } from '../../components/common/Toast';
import {
  createRestaurantTable,
  deleteRestaurantTable,
  getRestaurantAppBasePath,
  getRestaurantAppOrigin,
  getRestaurantTables,
  initializeRestaurantTablesClient,
  regenerateTableQrToken,
  subscribeRestaurantOrders,
  subscribeRestaurantTables,
  updateRestaurantTable,
} from '../../services/restaurantService';
import {
  buildRestaurantTableQrUrl,
  canSafelyDeleteRestaurantTable,
  getEffectiveRestaurantAdminConfig,
  isActiveRestaurantOrderStatus,
  MAX_ALLOWED_RESTAURANT_TABLES,
  RESTAURANT_ORDER_STATUS_LABELS,
} from '../../utils/restaurantDomain';
import type { RestaurantOrder, RestaurantTable } from '../../types/restaurant';

function getNextTableNumber(tables: RestaurantTable[]): number {
  let maxNum = 0;
  for (const t of tables) {
    const nameMatch = String(t.name || '').match(/(\d+)\s*$/);
    const slugMatch = String(t.slug || '').match(/(\d+)\s*$/);
    const candidate = Math.max(
      nameMatch ? Number(nameMatch[1]) : 0,
      slugMatch ? Number(slugMatch[1]) : 0
    );
    if (Number.isFinite(candidate) && candidate > maxNum) {
      maxNum = candidate;
    }
  }
  return Math.max(tables.length + 1, maxNum + 1);
}

const ORDER_STATUS_BADGE_CLASS: Record<RestaurantOrder['status'], string> = {
  new: 'bg-amber-50 text-amber-800 border-amber-200',
  accepted: 'bg-sky-50 text-sky-800 border-sky-200',
  preparing: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  ready: 'bg-emerald-50 text-[#065F46] border-emerald-200',
  served: 'bg-slate-100 text-slate-700 border-slate-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const RestaurantTablesPage: React.FC = () => {
  const { shopId, shop, isReadOnly } = useDashboard();
  const { showToast } = useToast();

  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [initializing, setInitializing] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RestaurantTable | null>(null);
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState('4');
  const [zone, setZone] = useState('');
  const [notes, setNotes] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const [confirmRegen, setConfirmRegen] = useState<RestaurantTable | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<RestaurantTable | null>(null);
  const [qrPreviewTarget, setQrPreviewTarget] = useState<RestaurantTable | null>(null);
  const [qrPreviewDataUrl, setQrPreviewDataUrl] = useState('');
  const [qrPreviewLoading, setQrPreviewLoading] = useState(false);
  const [historyTarget, setHistoryTarget] = useState<RestaurantTable | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!shopId) return;
    let c = 0;
    const done = () => { c += 1; if (c >= 2) setLoading(false); };
    const u1 = subscribeRestaurantTables(shopId, (d) => { setTables(d); done(); }, () => done());
    const u2 = subscribeRestaurantOrders(shopId, (d) => { setOrders(d); done(); }, () => done());
    return () => { u1(); u2(); };
  }, [shopId]);

  const adminConfig = useMemo(() => getEffectiveRestaurantAdminConfig(shop?.restaurantConfig), [shop]);
  const hasExplicitPlanCap =
    Number.isFinite(Number(shop?.restaurantConfig?.maxTables)) &&
    Number(shop?.restaurantConfig?.maxTables) > 0 &&
    Number(shop?.restaurantConfig?.maxTables) < MAX_ALLOWED_RESTAURANT_TABLES;

  const origin = getRestaurantAppOrigin();
  const basePath = getRestaurantAppBasePath();
  const shopSlug = shop?.slug || shopId;
  const restaurantName = shop?.name || 'Restaurant';

  // Generate QR preview on demand when modal opens or token updates
  useEffect(() => {
    if (!qrPreviewTarget) {
      setQrPreviewDataUrl('');
      return;
    }
    let cancelled = false;
    setQrPreviewLoading(true);
    const url = buildRestaurantTableQrUrl({
      origin,
      basePath,
      shopSlug,
      tableSlug: qrPreviewTarget.slug,
      qrToken: qrPreviewTarget.qrToken,
    });
    QRCode.toDataURL(url, {
      width: 640,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((dataUrl) => {
        if (!cancelled) setQrPreviewDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) {
          setQrPreviewDataUrl('');
          showToast('Could not generate QR preview image.', 'error');
        }
      })
      .finally(() => {
        if (!cancelled) setQrPreviewLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [qrPreviewTarget, origin, basePath, shopSlug, showToast]);

  const ordersByTableId = useMemo(() => {
    const map = new Map<string, RestaurantOrder[]>();
    for (const o of orders) {
      const list = map.get(o.tableId) || [];
      list.push(o);
      map.set(o.tableId, list);
    }
    return map;
  }, [orders]);

  const filteredTables = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return tables.filter((t) => {
      if (statusFilter === 'active' && !t.isActive) return false;
      if (statusFilter === 'inactive' && t.isActive) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        String(t.zone || '').toLowerCase().includes(q)
      );
    });
  }, [tables, searchTerm, statusFilter]);

  const activeCount = useMemo(() => tables.filter((t) => t.isActive).length, [tables]);
  const inactiveCount = tables.length - activeCount;

  const openCreate = () => {
    const nextNum = getNextTableNumber(tables);
    setEditing(null);
    setName(`Table ${String(nextNum).padStart(2, '0')}`);
    setCapacity('4');
    setZone('');
    setNotes('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (t: RestaurantTable) => {
    setEditing(t);
    setName(t.name);
    setCapacity(String(t.capacity || 4));
    setZone(t.zone || '');
    setNotes(t.notes || '');
    setIsActive(t.isActive);
    setModalOpen(true);
  };

  const handleRefresh = async () => {
    if (!shopId || refreshing) return;
    setRefreshing(true);
    try {
      const fresh = await getRestaurantTables(shopId);
      setTables(fresh);
      showToast('Tables refreshed.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not refresh tables.', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || isReadOnly) return;
    setSaving(true);
    try {
      if (editing) {
        await updateRestaurantTable(shopId, editing, {
          name,
          capacity: Number(capacity) || 4,
          zone,
          notes,
          isActive,
        });
        showToast('Table updated.', 'success');
      } else {
        await createRestaurantTable(
          shopId,
          { name, capacity: Number(capacity) || 4, zone, notes, isActive },
          tables,
          adminConfig.maxTables
        );
        showToast('Table created with unique QR code.', 'success');
      }
      setModalOpen(false);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save table.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleInit10 = async () => {
    if (!shopId || isReadOnly) return;
    setInitializing(true);
    try {
      const res = await initializeRestaurantTablesClient(shopId, shop);
      showToast(`Created ${res.createdCount} table(s).`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Initialization failed.', 'error');
    } finally {
      setInitializing(false);
    }
  };

  const handleToggleActive = async (t: RestaurantTable) => {
    if (!shopId || isReadOnly) return;
    setBusyId(t.id);
    try {
      await updateRestaurantTable(shopId, t, { isActive: !t.isActive });
      showToast(`${t.name} ${!t.isActive ? 'activated' : 'disabled'}.`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update table.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRegenerate = async () => {
    if (!shopId || !confirmRegen || isReadOnly) return;
    setBusyId(confirmRegen.id);
    try {
      const updated = await regenerateTableQrToken(shopId, confirmRegen);
      if (qrPreviewTarget?.id === updated.id) {
        setQrPreviewTarget(updated);
      }
      showToast(`New QR token generated for ${confirmRegen.name}. Previous QR code is now invalid.`, 'success');
      setConfirmRegen(null);
    } catch (err: any) {
      showToast(err?.message || 'Failed to regenerate QR token.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!shopId || !confirmDelete || isReadOnly) return;
    setBusyId(confirmDelete.id);
    try {
      await deleteRestaurantTable(shopId, confirmDelete, orders);
      showToast(`${confirmDelete.name} deleted.`, 'success');
      setConfirmDelete(null);
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete table.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyUrl = async (t: RestaurantTable) => {
    const url = buildRestaurantTableQrUrl({ origin, basePath, shopSlug, tableSlug: t.slug, qrToken: t.qrToken });
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(t.id);
      setTimeout(() => setCopiedId(null), 1800);
      showToast('Table ordering link copied.', 'success');
    } catch {
      showToast('Unable to copy link in this browser.', 'error');
    }
  };

  const handleDownloadPreviewPng = () => {
    if (!qrPreviewTarget || !qrPreviewDataUrl) return;
    const link = document.createElement('a');
    link.href = qrPreviewDataUrl;
    link.download = `${shopSlug}-${qrPreviewTarget.slug}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Downloaded ${qrPreviewTarget.name} QR PNG.`, 'success');
  };

  const historyOrders = useMemo(() => {
    if (!historyTarget) return [];
    return (ordersByTableId.get(historyTarget.id) || []).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }, [historyTarget, ordersByTableId]);

  const confirmDeleteCheck = confirmDelete
    ? canSafelyDeleteRestaurantTable(confirmDelete.id, orders)
    : null;
  const confirmDeleteTotalHistory = confirmDelete
    ? (ordersByTableId.get(confirmDelete.id) || []).length
    : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" />
        <span className="text-sm font-medium">Loading tables…</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Table Management</h1>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
            {hasExplicitPlanCap
              ? `${tables.length} of ${adminConfig.maxTables} tables used (plan limit) · Each table has its own revocable QR token.`
              : `${tables.length} table${tables.length === 1 ? '' : 's'} configured · Add unlimited tables (up to ${adminConfig.maxTables}) with unique QR codes.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 min-h-[44px] whitespace-nowrap"
          >
            <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/dashboard/restaurant/qr-codes"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 min-h-[44px] whitespace-nowrap"
          >
            <QrCode className="w-4 h-4 text-[#065F46]" />
            All QR Codes
          </Link>
          {tables.length < Math.min(10, adminConfig.maxTables) && (
            <button
              type="button"
              onClick={handleInit10}
              disabled={initializing || isReadOnly}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-[#065F46] text-sm font-semibold hover:bg-emerald-100 disabled:opacity-50 min-h-[44px] whitespace-nowrap"
            >
              {initializing ? <Loader2 className="w-4 h-4 animate-spin" /> : <LayoutGrid className="w-4 h-4" />}
              Fill Table 01–{String(Math.min(10, adminConfig.maxTables)).padStart(2, '0')}
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            disabled={isReadOnly || tables.length >= adminConfig.maxTables}
            title={
              tables.length >= adminConfig.maxTables
                ? `Maximum table limit (${adminConfig.maxTables}) reached.`
                : 'Add a new table'
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054d39] disabled:opacity-50 min-h-[44px] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Table
          </button>
        </div>
      </div>

      {/* Search & Status Filters */}
      {tables.length > 0 && (
        <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by table name, slug, or zone…"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46]"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                { id: 'all', label: `All (${tables.length})` },
                { id: 'active', label: `Active (${activeCount})` },
                { id: 'inactive', label: `Disabled (${inactiveCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition min-h-[38px] tabular-nums ${
                  statusFilter === opt.id
                    ? 'bg-[#065F46] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {tables.length === 0 ? (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-12 text-center">
          <LayoutGrid className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-900">No tables configured yet</h2>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Click below to auto-create Table 01 through Table {String(Math.min(10, adminConfig.maxTables)).padStart(2, '0')} with unique QR ordering links. You can add more tables anytime.
          </p>
          <button
            type="button"
            onClick={handleInit10}
            disabled={initializing || isReadOnly}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054d39] disabled:opacity-50"
          >
            {initializing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Initialize Tables
          </button>
        </div>
      ) : filteredTables.length === 0 ? (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-700">No tables match your filter.</p>
          <button
            type="button"
            onClick={() => { setSearchTerm(''); setStatusFilter('all'); }}
            className="text-xs font-semibold text-[#065F46] hover:underline"
          >
            Clear search & filters
          </button>
        </div>
      ) : (
        <div className="no-print bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[760px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Table</th>
                  <th className="px-4 py-3">Capacity</th>
                  <th className="px-4 py-3">Zone</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTables.map((t) => {
                  const delCheck = canSafelyDeleteRestaurantTable(t.id, orders);
                  const tableOrders = ordersByTableId.get(t.id) || [];
                  const url = buildRestaurantTableQrUrl({
                    origin,
                    basePath,
                    shopSlug,
                    tableSlug: t.slug,
                    qrToken: t.qrToken,
                  });
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{t.name}</p>
                        <p className="text-xs font-mono text-slate-400">{t.slug}</p>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-700 whitespace-nowrap">
                        {t.capacity || 4} seats
                      </td>
                      <td className="px-4 py-3 text-slate-600">{t.zone || 'Main Hall'}</td>
                      <td className="px-4 py-3 tabular-nums">
                        <button
                          type="button"
                          onClick={() => setHistoryTarget(t)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                          title="View orders & history for this table"
                        >
                          {delCheck.activeOrderCount > 0 ? (
                            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                              {delCheck.activeOrderCount} open
                            </span>
                          ) : (
                            <span className="text-slate-600">{tableOrders.length} total</span>
                          )}
                          <History className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={busyId === t.id || isReadOnly}
                          onClick={() => handleToggleActive(t)}
                          className={`px-2.5 py-1 rounded text-xs font-semibold transition whitespace-nowrap ${
                            t.isActive
                              ? 'bg-emerald-50 text-[#065F46] hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {t.isActive ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setQrPreviewTarget(t)}
                            title="Preview, download, or print QR code"
                            aria-label={`QR code for ${t.name}`}
                            className="p-2 rounded-lg border border-slate-200 text-[#065F46] hover:bg-emerald-50 min-w-[36px] min-h-[36px] flex items-center justify-center"
                          >
                            <QrCode className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(t)}
                            title="Copy ordering link"
                            aria-label={`Copy link for ${t.name}`}
                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 min-w-[36px] min-h-[36px] flex items-center justify-center"
                          >
                            {copiedId === t.id ? <Check className="w-4 h-4 text-[#065F46]" /> : <Copy className="w-4 h-4" />}
                          </button>
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open ordering page"
                            aria-label={`Open ordering page for ${t.name}`}
                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 min-w-[36px] min-h-[36px] flex items-center justify-center"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => setConfirmRegen(t)}
                            disabled={isReadOnly || busyId === t.id}
                            title="Regenerate QR token"
                            aria-label={`Regenerate QR for ${t.name}`}
                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 min-w-[36px] min-h-[36px] flex items-center justify-center"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(t)}
                            disabled={isReadOnly}
                            title="Edit table"
                            aria-label={`Edit ${t.name}`}
                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 min-w-[36px] min-h-[36px] flex items-center justify-center"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(t)}
                            disabled={isReadOnly || busyId === t.id}
                            title={delCheck.allowed ? 'Delete table' : delCheck.reason}
                            aria-label={`Delete ${t.name}`}
                            className={`p-2 rounded-lg border border-slate-200 min-w-[36px] min-h-[36px] flex items-center justify-center ${
                              delCheck.allowed
                                ? 'text-rose-600 hover:bg-rose-50'
                                : 'text-slate-300 cursor-not-allowed'
                            } disabled:opacity-35`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{editing ? 'Edit Table' : 'Add Table'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Table Name</label>
              <input
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Table 11 or VIP Cabin 1"
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Seating Capacity</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Zone / Floor</label>
                <input
                  type="text"
                  maxLength={60}
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  placeholder="Family Hall, Rooftop"
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Internal Note</label>
              <input
                type="text"
                maxLength={240}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional note"
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46]"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-slate-300 text-[#065F46] focus:ring-[#065F46]"
              />
              Table is active and accepting QR orders
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054d39] disabled:opacity-50"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {editing ? 'Save Changes' : 'Create Table'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Per-Table QR Preview / Download / Print Modal */}
      {qrPreviewTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 print:bg-white flex items-center justify-center p-4 print:p-0">
          <div className="bg-white rounded-xl print:rounded-none border border-slate-200 print:border-0 max-w-sm w-full overflow-hidden shadow-xl">
            <div className="no-print flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <span className="font-bold text-sm text-slate-900">QR Code — {qrPreviewTarget.name}</span>
              <button
                type="button"
                onClick={() => setQrPreviewTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-[#065F46] text-white px-5 py-4 text-center">
              <p className="text-xs font-semibold opacity-90 truncate">{restaurantName}</p>
              <p className="text-2xl font-bold mt-0.5">{qrPreviewTarget.name}</p>
              {qrPreviewTarget.zone && (
                <p className="text-xs opacity-85 mt-0.5">{qrPreviewTarget.zone}</p>
              )}
            </div>
            <div className="p-6 flex flex-col items-center text-center">
              {qrPreviewLoading ? (
                <div className="w-56 h-56 flex items-center justify-center bg-slate-50 rounded-lg">
                  <Loader2 className="w-6 h-6 animate-spin text-[#065F46]" />
                </div>
              ) : qrPreviewDataUrl ? (
                <img
                  src={qrPreviewDataUrl}
                  alt={`QR code for ${qrPreviewTarget.name}`}
                  className="w-56 h-56 object-contain"
                />
              ) : (
                <p className="text-xs text-rose-600 py-10">Could not generate QR preview.</p>
              )}
              <p className="text-sm font-semibold text-slate-800 mt-3">
                Scan QR to View Menu &amp; Order
              </p>
              <p className="text-[11px] font-mono text-slate-400 mt-1 break-all">
                /r/{shopSlug}/t/{qrPreviewTarget.slug}
              </p>
            </div>
            <div className="no-print px-4 py-3 border-t border-slate-100 bg-slate-50 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadPreviewPng}
                disabled={!qrPreviewDataUrl}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#065F46] text-white text-xs font-semibold hover:bg-[#054d39] disabled:opacity-50 min-h-[40px]"
              >
                <Download className="w-3.5 h-3.5" />
                Download PNG
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                disabled={!qrPreviewDataUrl}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 disabled:opacity-50 min-h-[40px]"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Card
              </button>
              <button
                type="button"
                onClick={() => handleCopyUrl(qrPreviewTarget)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 min-h-[38px]"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Link
              </button>
              <button
                type="button"
                disabled={isReadOnly}
                onClick={() => setConfirmRegen(qrPreviewTarget)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 disabled:opacity-40 min-h-[38px]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Regenerate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table Order History Modal */}
      {historyTarget && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {historyTarget.name} — Orders &amp; History
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {historyOrders.filter((o) => isActiveRestaurantOrderStatus(o.status)).length} active ·{' '}
                  {historyOrders.length} total recorded order(s)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1 space-y-3">
              {historyOrders.length === 0 ? (
                <div className="text-center py-12 text-slate-500">
                  <History className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-medium">No orders recorded for {historyTarget.name} yet.</p>
                </div>
              ) : (
                historyOrders.map((o) => (
                  <div
                    key={o.id}
                    className="border border-slate-200 rounded-lg p-3.5 space-y-2 bg-slate-50/50"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-sm text-slate-900">
                          {o.orderNumber}
                        </span>
                        <span className="text-xs text-slate-500 ml-2">
                          {o.customerName} · {new Date(o.createdAt).toLocaleString('en-PK')}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                          ORDER_STATUS_BADGE_CLASS[o.status]
                        }`}
                      >
                        {RESTAURANT_ORDER_STATUS_LABELS[o.status]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {o.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
                    </p>
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/70">
                      <span className="uppercase text-slate-500 font-semibold">
                        {o.paymentMethod} · {o.paymentStatus}
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        Rs. {Math.round(o.total).toLocaleString('en-PK')}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <Link
                to="/dashboard/restaurant/orders"
                className="text-xs font-semibold text-[#065F46] hover:underline"
              >
                Manage in Live Orders →
              </Link>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Regenerate QR Modal */}
      {confirmRegen && (
        <div className="no-print fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Regenerate QR Code?</h2>
            <p className="text-sm text-slate-600">
              Regenerating the QR token for <strong>{confirmRegen.name}</strong> will immediately invalidate the previously printed QR code. Guests will need the new printed code.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmRegen(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === confirmRegen.id}
                onClick={handleRegenerate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700 disabled:opacity-50"
              >
                {busyId === confirmRegen.id && <Loader2 className="w-4 h-4 animate-spin" />}
                Regenerate QR
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmDelete && confirmDeleteCheck && (
        <div className="no-print fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">
              {confirmDeleteCheck.allowed ? `Delete ${confirmDelete.name}?` : `Cannot delete ${confirmDelete.name}`}
            </h2>
            {confirmDeleteCheck.allowed ? (
              <p className="text-sm text-slate-600">
                This removes the table and revokes its QR ordering link permanently.
                {confirmDeleteTotalHistory > 0
                  ? ` Its ${confirmDeleteTotalHistory} past order record(s) will remain safely preserved in Reports.`
                  : ' Past order records always remain intact in Reports.'}
              </p>
            ) : (
              <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                {confirmDeleteCheck.reason} Complete or cancel active orders first, or disable this table to stop new orders safely.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700"
              >
                {confirmDeleteCheck.allowed ? 'Cancel' : 'Close'}
              </button>
              {!confirmDeleteCheck.allowed && confirmDelete.isActive && (
                <button
                  type="button"
                  disabled={busyId === confirmDelete.id}
                  onClick={async () => {
                    await handleToggleActive(confirmDelete);
                    setConfirmDelete(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700"
                >
                  Disable Table Instead
                </button>
              )}
              {confirmDeleteCheck.allowed && (
                <button
                  type="button"
                  disabled={busyId === confirmDelete.id}
                  onClick={handleDelete}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-50"
                >
                  {busyId === confirmDelete.id && <Loader2 className="w-4 h-4 animate-spin" />}
                  Delete Table
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const RestaurantQrCodesPage: React.FC = () => {
  const { shopId, shop, isReadOnly } = useDashboard();
  const { showToast } = useToast();

  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [qrDataUrls, setQrDataUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [regenTarget, setRegenTarget] = useState<RestaurantTable | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const origin = getRestaurantAppOrigin();
  const basePath = getRestaurantAppBasePath();
  const shopSlug = shop?.slug || shopId;
  const restaurantName = shop?.name || 'Restaurant';

  useEffect(() => {
    if (!shopId) return;
    return subscribeRestaurantTables(
      shopId,
      (list) => {
        setTables(list);
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [shopId]);

  useEffect(() => {
    let cancelled = false;
    const generateAll = async () => {
      const next: Record<string, string> = {};
      for (const t of tables) {
        const url = buildRestaurantTableQrUrl({
          origin,
          basePath,
          shopSlug,
          tableSlug: t.slug,
          qrToken: t.qrToken,
        });
        try {
          next[t.id] = await QRCode.toDataURL(url, {
            width: 512,
            margin: 2,
            errorCorrectionLevel: 'M',
            color: { dark: '#0F172A', light: '#FFFFFF' },
          });
        } catch {
          // ignore
        }
      }
      if (!cancelled) setQrDataUrls(next);
    };
    if (tables.length > 0) generateAll();
    else setQrDataUrls({});
    return () => { cancelled = true; };
  }, [tables, origin, basePath, shopSlug]);

  const handleDownloadPng = (t: RestaurantTable) => {
    const dataUrl = qrDataUrls[t.id];
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${shopSlug}-${t.slug}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadAllPdf = async () => {
    if (tables.length === 0) return;
    setExportingPdf(true);
    try {
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = 210;
      const pageH = 297;
      const margin = 12;
      const gap = 8;
      const cardW = (pageW - margin * 2 - gap) / 2;
      const cardH = (pageH - margin * 2 - gap) / 2;

      for (let i = 0; i < tables.length; i++) {
        if (i > 0 && i % 4 === 0) pdf.addPage();
        const slot = i % 4;
        const col = slot % 2;
        const row = Math.floor(slot / 2);
        const x = margin + col * (cardW + gap);
        const y = margin + row * (cardH + gap);
        const t = tables[i];

        pdf.setDrawColor(203, 213, 225);
        pdf.setLineWidth(0.5);
        pdf.roundedRect(x, y, cardW, cardH, 4, 4);

        pdf.setFillColor(6, 95, 70);
        pdf.roundedRect(x, y, cardW, 18, 4, 4, 'F');
        pdf.rect(x, y + 12, cardW, 6, 'F');

        pdf.setTextColor(255, 255, 255);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(12);
        pdf.text(restaurantName.slice(0, 28), x + cardW / 2, y + 11.5, { align: 'center' });

        pdf.setTextColor(15, 23, 42);
        pdf.setFontSize(18);
        pdf.text(t.name, x + cardW / 2, y + 31, { align: 'center' });

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(10);
        pdf.setTextColor(71, 85, 105);
        pdf.text('Scan QR to View Menu & Order', x + cardW / 2, y + 38, { align: 'center' });

        const dataUrl = qrDataUrls[t.id];
        if (dataUrl) {
          const qrSize = 66;
          pdf.addImage(dataUrl, 'PNG', x + (cardW - qrSize) / 2, y + 44, qrSize, qrSize);
        }

        pdf.setFontSize(8.5);
        pdf.setTextColor(100, 116, 139);
        pdf.text(t.zone ? `${t.zone} · ${t.slug}` : t.slug, x + cardW / 2, y + cardH - 12, { align: 'center' });
        pdf.text('Powered by SB Khush', x + cardW / 2, y + cardH - 6, { align: 'center' });
      }
      pdf.save(`${shopSlug}-table-qr-codes.pdf`);
      showToast('Downloaded printable PDF with all table QR cards.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'PDF export failed.', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleConfirmRegen = async () => {
    if (!shopId || !regenTarget || isReadOnly) return;
    setBusyId(regenTarget.id);
    try {
      await regenerateTableQrToken(shopId, regenTarget);
      showToast(`QR regenerated for ${regenTarget.name}.`, 'success');
      setRegenTarget(null);
    } catch (err: any) {
      showToast(err?.message || 'Failed to regenerate QR.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" />
        <span className="text-sm font-medium">Generating QR codes…</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">QR Code Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Download PNG images, export a 4-per-page A4 PDF, or print table tent cards directly.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            disabled={tables.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 min-h-[44px]"
          >
            <Printer className="w-4 h-4" />
            Print Cards
          </button>
          <button
            type="button"
            onClick={handleDownloadAllPdf}
            disabled={tables.length === 0 || exportingPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054d39] disabled:opacity-50 min-h-[44px]"
          >
            {exportingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
            Download All PDF
          </button>
        </div>
      </div>

      {tables.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <QrCode className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-700">No tables available</p>
          <Link
            to="/dashboard/restaurant/tables"
            className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#065F46] text-white text-sm font-semibold"
          >
            Go to Table Management
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 print:grid-cols-2 print:gap-4">
          {tables.map((t) => {
            const url = buildRestaurantTableQrUrl({
              origin,
              basePath,
              shopSlug,
              tableSlug: t.slug,
              qrToken: t.qrToken,
            });
            return (
              <div
                key={t.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col break-inside-avoid"
              >
                <div className="bg-[#065F46] text-white px-4 py-2.5 text-center">
                  <p className="text-xs font-semibold truncate opacity-90">{restaurantName}</p>
                  <p className="text-base font-bold">{t.name}</p>
                </div>
                <div className="p-4 flex flex-col items-center flex-1">
                  {qrDataUrls[t.id] ? (
                    <img
                      src={qrDataUrls[t.id]}
                      alt={`QR code for ${t.name}`}
                      className="w-44 h-44 object-contain"
                    />
                  ) : (
                    <div className="w-44 h-44 bg-slate-100 rounded-lg flex items-center justify-center">
                      <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                    </div>
                  )}
                  <p className="text-xs font-medium text-slate-600 mt-2">Scan to view menu & order</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {t.zone ? `${t.zone} · ` : ''}
                    {t.isActive ? 'Active' : 'Disabled'}
                  </p>
                </div>
                <div className="no-print px-3 py-2.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleDownloadPng(t)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PNG
                  </button>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    title="Preview table ordering page"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setRegenTarget(t)}
                    disabled={isReadOnly || busyId === t.id}
                    className="p-2 rounded-lg border border-slate-200 bg-white text-amber-700 hover:bg-amber-50 disabled:opacity-40"
                    title="Regenerate QR token"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {regenTarget && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Regenerate {regenTarget.name} QR?</h2>
            <p className="text-sm text-slate-600">
              The old QR code will stop working immediately. Reprint and replace the table card after regenerating.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRegenTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === regenTarget.id}
                onClick={handleConfirmRegen}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-semibold"
              >
                {busyId === regenTarget.id && <Loader2 className="w-4 h-4 animate-spin" />}
                Regenerate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
