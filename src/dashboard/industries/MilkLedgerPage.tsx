import React, { useEffect, useState } from 'react';
import { Loader2, MessageCircle, Search, Wallet, X } from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import {
  getDairyPayments,
  getMilkSubscriptions,
  recordDairyPayment,
} from '../../services/milkShopService';
import {
  formatWhatsAppReminderUrl,
  getPaymentMethodDisplay,
} from '../../services/industryCommonService';
import {
  DairyPaymentEntry,
  ManualPaymentMethod,
  MilkCustomerSubscription,
} from '../../types';
import { formatPKR } from '../../data/seedData';
import { useToast } from '../../components/common/Toast';

const PAYMENT_METHODS: ManualPaymentMethod[] = [
  'cash',
  'easypaisa',
  'jazzcash',
  'bank_transfer',
  'ibft',
];

export const MilkLedgerPage: React.FC = () => {
  const { shopId, shop, isReadOnly, isExpired, isSuspended } = useDashboard();
  const { showToast } = useToast();
  const canEdit = !isReadOnly && !isExpired && !isSuspended;

  const [subscriptions, setSubscriptions] = useState<MilkCustomerSubscription[]>([]);
  const [payments, setPayments] = useState<DairyPaymentEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [collectingSub, setCollectingSub] = useState<MilkCustomerSubscription | null>(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<ManualPaymentMethod>('cash');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      const [subs, pays] = await Promise.all([
        getMilkSubscriptions(shopId).catch(() => []),
        getDairyPayments(shopId).catch(() => []),
      ]);
      setSubscriptions(subs);
      setPayments(pays);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [shopId]);

  const openCollect = (sub: MilkCustomerSubscription) => {
    setCollectingSub(sub);
    setAmount(String(sub.outstandingBalance || 0));
    setMethod('cash');
    setReference('');
    setNotes('');
  };

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectingSub || !canEdit) return;
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) return;
    setSaving(true);
    try {
      await recordDairyPayment(shopId, {
        subscriptionId: collectingSub.id,
        customerName: collectingSub.customerName,
        customerPhone: collectingSub.customerPhone,
        amount: numericAmount,
        method,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      setCollectingSub(null);
      showToast(`Collected ${formatPKR(numericAmount)} from ${collectingSub.customerName}.`, 'success');
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Failed to record payment.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const totalReceivable = subscriptions.reduce(
    (sum, s) => sum + Math.max(0, Number(s.outstandingBalance || 0)),
    0
  );
  const totalCollected = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const filteredSubs = subscriptions
    .filter((s) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return `${s.customerName} ${s.customerPhone} ${s.deliveryArea || ''} ${s.subscriptionCode || ''}`
        .toLowerCase()
        .includes(q);
    })
    .sort((a, b) => Number(b.outstandingBalance || 0) - Number(a.outstandingBalance || 0));

  return (
    <div className="space-y-6 text-xs">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">
          Customer Milk Ledger &amp; Bill Collection
        </h2>
        <p className="text-slate-500 mt-0.5">
          Track monthly milk balances billed from daily deliveries and settle Cash, EasyPaisa, or
          JazzCash payments.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Total Customer Receivable</p>
          <p className="text-2xl font-extrabold text-red-700 mt-1 tabular-nums">
            {formatPKR(totalReceivable)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Total Settled Payments</p>
          <p className="text-2xl font-extrabold text-[#065F46] mt-1 tabular-nums">
            {formatPKR(totalCollected)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Subscribers With Balance</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {subscriptions.filter((s) => Number(s.outstandingBalance || 0) > 0).length}
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <div className="relative max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, phone or area..."
              className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-14 flex justify-center items-center gap-2 text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading customer balances...
          </div>
        ) : filteredSubs.length === 0 ? (
          <div className="py-14 text-center text-slate-500">No subscriber accounts found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3 text-right">Billed Total</th>
                  <th className="px-4 py-3 text-right">Paid Total</th>
                  <th className="px-4 py-3 text-right">Outstanding</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSubs.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{s.customerName}</p>
                      <p className="text-[11px] text-slate-500">
                        {s.customerPhone} · {s.deliveryArea || s.deliveryAddress}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">
                        {s.quantityPerDelivery} {s.unit} {s.productName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Delivered: {s.totalDeliveredQty || 0} {s.unit}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      {formatPKR(s.totalBilledAmount || 0)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-emerald-700 font-semibold">
                      {formatPKR(s.totalPaidAmount || 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold tabular-nums text-red-700">
                      {formatPKR(s.outstandingBalance || 0)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {Number(s.outstandingBalance || 0) > 0 && (
                          <a
                            href={formatWhatsAppReminderUrl(
                              s.customerPhone,
                              `Assalam-o-Alaikum ${s.customerName}, your current milk bill balance with ${shop?.name || 'our dairy store'} is ${formatPKR(s.outstandingBalance || 0)}. Kindly settle via Cash, EasyPaisa, or JazzCash.`
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2 py-1 border border-emerald-200 bg-emerald-50 text-emerald-800 rounded-md text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <MessageCircle className="w-3 h-3" />
                          </a>
                        )}
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openCollect(s)}
                            className="px-2.5 py-1 bg-[#065F46] text-white rounded-md text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <Wallet className="w-3 h-3" /> Collect
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment Receipt History */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h3 className="text-sm font-extrabold text-slate-900">Recent Dairy Bill Receipts</h3>
        </div>
        {payments.length === 0 ? (
          <div className="py-10 text-center text-slate-500">No dairy bill payments collected yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Method &amp; Ref</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.slice(0, 30).map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 text-slate-500 tabular-nums">
                      {p.createdAt.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{p.customerName}</p>
                      <p className="text-[11px] text-slate-500">
                        {[p.customerPhone, p.notes].filter(Boolean).join(' · ')}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-800">
                        {getPaymentMethodDisplay(p.method)}
                      </span>
                      {p.reference && (
                        <span className="ml-2 font-mono text-[11px] text-slate-500">
                          {p.reference}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold text-[#065F46] tabular-nums">
                      {formatPKR(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {collectingSub && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCollect}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Collect Dairy Bill</h3>
              <button
                type="button"
                onClick={() => setCollectingSub(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-600">
              Customer: <strong>{collectingSub.customerName}</strong> · Due:{' '}
              <strong className="text-red-700 tabular-nums">
                {formatPKR(collectingSub.outstandingBalance || 0)}
              </strong>
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Amount (PKR) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Method
                </label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as ManualPaymentMethod)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {getPaymentMethodDisplay(m)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Optional EasyPaisa / JazzCash / IBFT TID"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
            />
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional note (e.g. June partial bill)"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCollectingSub(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-[#065F46] text-white rounded-lg font-bold"
              >
                {saving ? 'Recording...' : 'Record Payment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
