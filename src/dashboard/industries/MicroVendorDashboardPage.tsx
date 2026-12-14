import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  BookOpen,
  Loader2,
  Plus,
  Trash2,
  Wallet,
  Zap,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import {
  addMicroVendorEntry,
  computeMicroVendorDailySummary,
  deleteMicroVendorEntry,
  getMicroVendorEntries,
} from '../../services/microVendorService';
import { MicroVendorEntry, MicroVendorEntryType } from '../../types';
import { formatPKR } from '../../data/seedData';
import { useLanguage } from '../../i18n';
import { useToast } from '../../components/common/Toast';

export const MicroVendorQuickPage: React.FC = () => {
  const { shopId, isReadOnly } = useDashboard();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [entries, setEntries] = useState<MicroVendorEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeType, setActiveType] = useState<MicroVendorEntryType>('quick_sale');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [costAmount, setCostAmount] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [saving, setSaving] = useState(false);

  const loadEntries = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      setEntries(await getMicroVendorEntries(shopId));
    } finally {
      setLoading(false);
    }
  }, [shopId]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const summary = computeMicroVendorDailySummary(entries, todayKey);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || isReadOnly) return;
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      showToast(t('validation.invalidAmount'), 'error');
      return;
    }
    setSaving(true);
    try {
      const parsedCost =
        activeType === 'quick_sale' && costAmount.trim() !== '' ? Number(costAmount) : undefined;
      await addMicroVendorEntry(shopId, {
        type: activeType,
        title: title.trim() || activeType.replace('_', ' '),
        amount: numericAmount,
        costAmount: parsedCost,
        customerName: customerName.trim() || undefined,
        paymentMode: activeType === 'udhaar_given' ? 'udhaar' : 'cash',
      });
      setTitle('');
      setAmount('');
      setCostAmount('');
      setCustomerName('');
      showToast(t('common.save'), 'success');
      await loadEntries();
    } catch (err: any) {
      showToast(err?.message || t('errors.generic'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const quickActions: {
    type: MicroVendorEntryType;
    label: string;
    color: string;
    icon: any;
  }[] = [
    { type: 'quick_sale', label: t('microVendor.quickSaleBtn'), color: 'bg-[#065F46] text-white', icon: Zap },
    { type: 'cash_received', label: t('microVendor.cashReceivedBtn'), color: 'bg-sky-700 text-white', icon: ArrowDownCircle },
    { type: 'udhaar_given', label: t('microVendor.udhaarBtn'), color: 'bg-amber-600 text-white', icon: BookOpen },
    { type: 'expense', label: t('microVendor.dailyExpenseBtn'), color: 'bg-rose-700 text-white', icon: ArrowUpCircle },
  ];

  if (loading) {
    return (
      <div className="py-20 flex justify-center text-xs text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" /> {t('common.loading')}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A]">
          {t('microVendor.title')}
        </h2>
        <p className="text-xs sm:text-sm text-[#475569] mt-0.5">{t('microVendor.subtitle')}</p>
      </div>

      {/* Oversized Daily Action Buttons */}
      {!isReadOnly && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {quickActions.map((act) => {
            const active = activeType === act.type;
            return (
              <button
                key={act.type}
                type="button"
                onClick={() => setActiveType(act.type)}
                className={`p-4 rounded-xl text-start font-bold text-sm flex items-center gap-3 transition shadow-xs cursor-pointer ${
                  active
                    ? `${act.color} ring-2 ring-offset-2 ring-[#065F46]`
                    : 'bg-white border border-[#E2E8F0] text-[#0F172A] hover:border-[#065F46]'
                }`}
              >
                <act.icon className="w-5 h-5 shrink-0" />
                <span>{act.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Quick Entry Form */}
      {!isReadOnly && (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('microVendor.itemLabel')}
              className="px-3.5 py-2.5 border border-[#E2E8F0] rounded-xl"
            />
            <input
              required
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={t('microVendor.amountPkr')}
              className="px-3.5 py-2.5 border border-[#E2E8F0] rounded-xl font-bold tabular-nums"
            />
            {activeType === 'quick_sale' ? (
              <input
                type="number"
                min="0"
                value={costAmount}
                onChange={(e) => setCostAmount(e.target.value)}
                placeholder={t('microVendor.optionalCostPrice')}
                className="px-3.5 py-2.5 border border-[#E2E8F0] rounded-xl tabular-nums"
              />
            ) : (
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={t('microVendor.customerOptional')}
                className="px-3.5 py-2.5 border border-[#E2E8F0] rounded-xl"
              />
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-[#065F46] hover:bg-[#047857] text-white rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" /> {saving ? t('common.saving') : t('common.save')}
            </button>
          </div>
        </form>
      )}

      {/* Today's Cash & Sales Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-1">
          <p className="text-[11px] font-semibold text-[#475569] uppercase">{t('microVendor.todaySale')}</p>
          <p className="text-xl font-extrabold text-[#0F172A] tabular-nums">{formatPKR(summary.totalSales)}</p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-1">
          <p className="text-[11px] font-semibold text-[#475569] uppercase">{t('microVendor.todayCash')}</p>
          <p className="text-xl font-extrabold text-sky-700 tabular-nums">{formatPKR(summary.cashReceived)}</p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-1">
          <p className="text-[11px] font-semibold text-[#475569] uppercase">{t('microVendor.todayUdhaar')}</p>
          <p className="text-xl font-extrabold text-amber-700 tabular-nums">{formatPKR(summary.udhaarGiven)}</p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-1">
          <p className="text-[11px] font-semibold text-[#475569] uppercase">{t('microVendor.todayExpense')}</p>
          <p className="text-xl font-extrabold text-rose-700 tabular-nums">{formatPKR(summary.totalExpenses)}</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-1 col-span-2 lg:col-span-1">
          <p className="text-[11px] font-semibold text-emerald-900 uppercase">{t('microVendor.netCashBalance')}</p>
          <p className="text-xl font-extrabold text-[#065F46] tabular-nums">{formatPKR(summary.netCashBalance)}</p>
        </div>
      </div>

      {/* Strictly Conditional Profit Box */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Wallet className="w-5 h-5 text-[#065F46]" />
          <div>
            <p className="text-xs font-bold text-[#0F172A]">{t('microVendor.estimatedProfit')}</p>
            <p className="text-[11px] text-[#475569]">
              {summary.netProfit === null
                ? t('microVendor.profitHiddenHint')
                : `Calculated strictly from ${summary.entryCount} daily entries with cost price.`}
            </p>
          </div>
        </div>
        {summary.netProfit !== null && (
          <span className="text-lg font-extrabold text-[#065F46] tabular-nums">
            {formatPKR(summary.netProfit)}
          </span>
        )}
      </div>

      {/* Recent Entries */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
        <h3 className="font-display text-sm font-bold text-[#0F172A]">Today &amp; Recent Register</h3>
        {entries.length === 0 ? (
          <p className="text-xs text-[#475569] py-6 text-center">{t('common.noRecords')}</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {entries.slice(0, 30).map((entry) => (
              <div key={entry.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-[#0F172A] truncate">{entry.title}</p>
                  <p className="text-[11px] text-[#475569]">
                    {entry.date} · <span className="uppercase font-semibold">{entry.type.replace('_', ' ')}</span>
                    {entry.customerName ? ` · ${entry.customerName}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`font-extrabold text-sm tabular-nums ${
                      entry.type === 'expense'
                        ? 'text-rose-700'
                        : entry.type === 'udhaar_given'
                        ? 'text-amber-700'
                        : 'text-[#065F46]'
                    }`}
                  >
                    {entry.type === 'expense' ? '-' : '+'} {formatPKR(entry.amount)}
                  </span>
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteMicroVendorEntry(shopId, entry.id);
                        await loadEntries();
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                      aria-label={t('common.delete')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const MicroVendorOverviewPage: React.FC = () => <MicroVendorQuickPage />;
