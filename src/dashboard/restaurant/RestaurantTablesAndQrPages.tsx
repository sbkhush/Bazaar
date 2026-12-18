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
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import { useToast } from '../../components/common/Toast';
import {
  createRestaurantTable,
  deleteRestaurantTable,
  getRestaurantAppBasePath,
  getRestaurantAppOrigin,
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
} from '../../utils/restaurantDomain';
import type { RestaurantOrder, RestaurantTable } from '../../types/restaurant';

export const RestaurantTablesPage: React.FC = () => {
  const { shopId, shop, isReadOnly } = useDashboard();
  const { showToast } = useToast();

  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [initializing, setInitializing] = useState(false);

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
  const origin = getRestaurantAppOrigin();
  const basePath = getRestaurantAppBasePath();
  const shopSlug = shop?.slug || shopId;

  const openCreate = () => {
    setEditing(null);
    setName(`Table ${String(tables.length + 1).padStart(2, '0')}`);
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
      await regenerateTableQrToken(shopId, confirmRegen);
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Table Management</h1>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
            {tables.length} of {adminConfig.maxTables} tables used · Each table has its own revocable QR token.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/dashboard/restaurant/qr-codes"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 min-h-[44px]"
          >
            <QrCode className="w-4 h-4 text-[#065F46]" />
            QR Codes & Print
          </Link>
          {tables.length < Math.min(10, adminConfig.maxTables) && (
            <button
              type="button"
              onClick={handleInit10}
              disabled={initializing || isReadOnly}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-[#065F46] text-sm font-semibold hover:bg-emerald-100 disabled:opacity-50 min-h-[44px]"
            >
              {initializing ? <Loader2 className="w-4 h-4 animate-spin" /> : <LayoutGrid className="w-4 h-4" />}
              Fill Table 01–{String(Math.min(10, adminConfig.maxTables)).padStart(2, '0')}
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            disabled={isReadOnly || tables.length >= adminConfig.maxTables}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054d39] disabled:opacity-50 min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            Add Table
          </button>
        </div>
      </div>

      {tables.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <LayoutGrid className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-900">No tables configured yet</h2>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Click below to auto-create Table 01 through Table {String(Math.min(10, adminConfig.maxTables)).padStart(2, '0')} with unique QR ordering links.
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
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Table</th>
                  <th className="px-4 py-3">Capacity</th>
                  <th className="px-4 py-3">Zone</th>
                  <th className="px-4 py-3">Active Orders</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tables.map((t) => {
                  const delCheck = canSafelyDeleteRestaurantTable(t.id, orders);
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
                      <td className="px-4 py-3 tabular-nums text-slate-700">{t.capacity || 4} seats</td>
                      <td className="px-4 py-3 text-slate-600">{t.zone || 'Main Hall'}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {delCheck.activeOrderCount > 0 ? (
                          <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-xs font-semibold">
                            {delCheck.activeOrderCount} open
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">0</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={busyId === t.id || isReadOnly}
                          onClick={() => handleToggleActive(t)}
                          className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
                            t.isActive
                              ? 'bg-emerald-50 text-[#065F46] hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {t.isActive ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(t)}
                            title="Copy ordering link"
                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            {copiedId === t.id ? <Check className="w-4 h-4 text-[#065F46]" /> : <Copy className="w-4 h-4" />}
                          </button>
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open ordering page"
                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => setConfirmRegen(t)}
                            disabled={isReadOnly || busyId === t.id}
                            title="Regenerate QR token"
                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(t)}
                            disabled={isReadOnly}
                            title="Edit table"
                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(t)}
                            disabled={isReadOnly || !delCheck.allowed || busyId === t.id}
                            title={delCheck.allowed ? 'Delete table' : delCheck.reason}
                            className="p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 disabled:opacity-35"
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
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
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

      {/* Confirm Regenerate QR Modal */}
      {confirmRegen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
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
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Delete {confirmDelete.name}?</h2>
            <p className="text-sm text-slate-600">
              This removes the table and revokes its QR ordering link permanently. Past order records remain intact in Reports.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === confirmDelete.id}
                onClick={handleDelete}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-50"
              >
                {busyId === confirmDelete.id && <Loader2 className="w-4 h-4 animate-spin" />}
                Delete Table
              </button>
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
