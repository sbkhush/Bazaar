import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Droplets,
  Loader2,
  RefreshCw,
  Search,
  SkipForward,
  XCircle,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import {
  generateDailyMilkDeliverySheet,
  getMilkDeliveries,
  getMilkSubscriptions,
  markMilkDeliveryStatus,
} from '../../services/milkShopService';
import {
  MilkCustomerSubscription,
  MilkDeliveryLog,
  MilkDeliveryStatus,
} from '../../types';
import { formatPKR } from '../../data/seedData';
import { useToast } from '../../components/common/Toast';

export const MilkDeliveriesPage: React.FC = () => {
  const { shopId, isReadOnly, isExpired, isSuspended } = useDashboard();
  const { showToast } = useToast();
  const canEdit = !isReadOnly && !isExpired && !isSuspended;

  const [dateYmd, setDateYmd] = useState(() => new Date().toISOString().slice(0, 10));
  const [shift, setShift] = useState<'morning' | 'evening'>('morning');
  const [deliveries, setDeliveries] = useState<MilkDeliveryLog[]>([]);
  const [subscriptions, setSubscriptions] = useState<MilkCustomerSubscription[]>([]);
  const [areaSearch, setAreaSearch] = useState('');
  const [qtyEdits, setQtyEdits] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      const [dels, subs] = await Promise.all([
        getMilkDeliveries(shopId),
        getMilkSubscriptions(shopId).catch(() => []),
      ]);
      setDeliveries(dels);
      setSubscriptions(subs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [shopId]);

  const handleGenerate = async () => {
    if (!shopId || !canEdit) return;
    setGenerating(true);
    try {
      const result = await generateDailyMilkDeliverySheet(
        shopId,
        dateYmd,
        shift,
        subscriptions
      );
      setDeliveries(result.deliveries);
      showToast(
        result.createdCount > 0
          ? `Generated ${result.createdCount} ${shift} delivery entries for ${dateYmd}.`
          : `All eligible ${shift} deliveries for ${dateYmd} are already on the sheet.`,
        'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'Could not generate delivery sheet.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleMarkStatus = async (
    entry: MilkDeliveryLog,
    nextStatus: MilkDeliveryStatus
  ) => {
    if (!canEdit) return;
    setBusyId(entry.id);
    try {
      const rawOverride = qtyEdits[entry.id];
      const overrideVal =
        rawOverride !== undefined && rawOverride !== '' ? Number(rawOverride) : undefined;
      await markMilkDeliveryStatus(shopId, entry.id, nextStatus, overrideVal);
      showToast(`${entry.customerName} marked ${nextStatus}.`, 'success');
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update delivery status.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const sheetItems = deliveries.filter((d) => {
    if (d.date !== dateYmd || d.shift !== shift) return false;
    const q = areaSearch.trim().toLowerCase();
    if (!q) return true;
    return `${d.customerName} ${d.customerPhone} ${d.deliveryArea || ''} ${d.deliveryAddress}`
      .toLowerCase()
      .includes(q);
  });

  const deliveredCount = sheetItems.filter((d) => d.status === 'Delivered').length;
  const pendingCount = sheetItems.filter((d) => d.status === 'Pending').length;
  const totalQty = sheetItems
    .filter((d) => d.status === 'Delivered')
    .reduce((sum, d) => sum + Number(d.deliveredQuantity || 0), 0);

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            Daily Morning &amp; Evening Milk Delivery Sheet
          </h2>
          <p className="text-slate-500 mt-0.5">
            Marking a delivery as Delivered automatically bills the customer&apos;s monthly dairy
            ledger.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="px-4 py-2.5 bg-[#065F46] text-white rounded-xl font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            Generate {shift === 'morning' ? 'Morning' : 'Evening'} Sheet
          </button>
        )}
      </div>

      {/* Filter & Shift Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            value={dateYmd}
            onChange={(e) => setDateYmd(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg font-medium"
          />
          <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setShift('morning')}
              className={`px-3.5 py-2 font-bold ${
                shift === 'morning' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'
              }`}
            >
              Morning Shift
            </button>
            <button
              type="button"
              onClick={() => setShift('evening')}
              className={`px-3.5 py-2 font-bold ${
                shift === 'evening' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'
              }`}
            >
              Evening Shift
            </button>
          </div>
        </div>

        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={areaSearch}
            onChange={(e) => setAreaSearch(e.target.value)}
            placeholder="Filter by area, street, customer..."
            className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Pending Stops</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1 tabular-nums">{pendingCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Delivered Stops</p>
          <p className="text-2xl font-extrabold text-[#065F46] mt-1 tabular-nums">
            {deliveredCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Delivered Volume / Units</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{totalQty}</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center items-center gap-2 text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading route sheet...
          </div>
        ) : sheetItems.length === 0 ? (
          <div className="py-16 text-center text-slate-500 space-y-2">
            <Droplets className="w-7 h-7 mx-auto text-slate-300" />
            <p className="font-semibold text-slate-800">
              No {shift} route entries for {dateYmd}
            </p>
            <p className="text-[11px]">
              Click &quot;Generate {shift === 'morning' ? 'Morning' : 'Evening'} Sheet&quot; above
              to populate stops from your active milk subscribers.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Customer &amp; Route Address</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Actual Qty</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Mark Stop</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sheetItems.map((entry) => {
                  const qtyVal =
                    qtyEdits[entry.id] !== undefined
                      ? qtyEdits[entry.id]
                      : String(entry.deliveredQuantity || entry.plannedQuantity);
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{entry.customerName}</p>
                        <p className="text-[11px] text-slate-500">
                          {entry.deliveryArea ? `${entry.deliveryArea} · ` : ''}
                          {entry.deliveryAddress} · {entry.customerPhone}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{entry.productName}</p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          Planned: {entry.plannedQuantity} {entry.unit} @ {formatPKR(entry.unitPrice)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            step="0.5"
                            min="0.25"
                            disabled={!canEdit}
                            value={qtyVal}
                            onChange={(e) =>
                              setQtyEdits((prev) => ({ ...prev, [entry.id]: e.target.value }))
                            }
                            className="w-20 px-2 py-1 border border-slate-200 rounded-md tabular-nums"
                          />
                          <span className="text-[11px] text-slate-500">{entry.unit}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-slate-900 tabular-nums">
                        {formatPKR(
                          Math.round((Number(qtyVal) || entry.plannedQuantity) * entry.unitPrice)
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${
                            entry.status === 'Delivered'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : entry.status === 'Pending'
                              ? 'bg-amber-50 border-amber-200 text-amber-800'
                              : 'bg-slate-100 border-slate-200 text-slate-600'
                          }`}
                        >
                          {entry.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {canEdit && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busyId === entry.id}
                              onClick={() => handleMarkStatus(entry, 'Delivered')}
                              className="px-2.5 py-1 bg-[#065F46] text-white rounded-md text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Delivered
                            </button>
                            <button
                              type="button"
                              disabled={busyId === entry.id}
                              onClick={() => handleMarkStatus(entry, 'Skipped')}
                              className="px-2 py-1 border border-slate-200 text-slate-700 rounded-md text-[11px] font-semibold inline-flex items-center gap-1"
                              title="Customer paused / skipped today"
                            >
                              <SkipForward className="w-3 h-3" /> Skip
                            </button>
                            <button
                              type="button"
                              disabled={busyId === entry.id}
                              onClick={() => handleMarkStatus(entry, 'Missed')}
                              className="px-2 py-1 border border-red-200 text-red-700 rounded-md text-[11px] font-semibold inline-flex items-center gap-1"
                              title="Missed stop"
                            >
                              <XCircle className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
