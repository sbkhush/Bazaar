import React, { useEffect, useMemo, useState } from 'react';
import { Banknote, Plus, X } from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import { RealEstateDeal, RealEstatePurpose } from '../../types';
import {
  calculateDealCommission,
  createShopDeal,
  listShopDeals,
} from '../../services/realEstateService';
import { formatPKR } from '../../data/seedData';

export const RealEstateDealsPage: React.FC = () => {
  const { shop } = useDashboard();
  const [deals, setDeals] = useState<RealEstateDeal[]>([]);
  const [open, setOpen] = useState(false);
  const [propertyTitle, setPropertyTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [dealType, setDealType] = useState<RealEstatePurpose>('sale');
  const [dealAmount, setDealAmount] = useState('');
  const [commissionPercent, setCommissionPercent] = useState(
    String(shop?.realEstateConfig?.defaultCommissionPercent || 2)
  );
  const [agentName, setAgentName] = useState('');
  const [agentSharePercent, setAgentSharePercent] = useState('30');

  const load = async () => {
    if (!shop?.id) return;
    setDeals(await listShopDeals(shop.id));
  };

  useEffect(() => {
    load().catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop?.id]);

  const preview = useMemo(
    () =>
      calculateDealCommission(
        Number(dealAmount) || 0,
        Number(commissionPercent) || 0,
        Number(agentSharePercent) || 0
      ),
    [dealAmount, commissionPercent, agentSharePercent]
  );

  const totals = useMemo(
    () =>
      deals.reduce(
        (acc, d) => ({
          volume: acc.volume + d.dealAmount,
          commission: acc.commission + d.commissionAmount,
        }),
        { volume: 0, commission: 0 }
      ),
    [deals]
  );

  if (!shop) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyTitle.trim() || !clientName.trim() || !Number(dealAmount)) return;
    await createShopDeal(shop.id, {
      propertyTitle,
      clientName,
      dealType,
      dealAmount: Number(dealAmount),
      commissionPercent: Number(commissionPercent) || 0,
      agentName: agentName.trim() || undefined,
      agentSharePercent: Number(agentSharePercent) || 0,
      closedAt: new Date().toISOString(),
    });
    setOpen(false);
    setPropertyTitle('');
    setClientName('');
    setDealAmount('');
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Banknote className="w-6 h-6 text-[#065F46]" />
            Deals &amp; Commissions
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Private brokerage ledger for closed sale/rental transactions and agent commission splits.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="px-4 py-2.5 bg-[#065F46] hover:bg-emerald-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 self-start"
        >
          <Plus className="w-4 h-4" /> Record Deal
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Closed Deals</p>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">{deals.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Total Deal Volume</p>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">{formatPKR(totals.volume)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Total Commission Earned</p>
          <p className="text-2xl font-extrabold text-[#065F46] tabular-nums mt-1">{formatPKR(totals.commission)}</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="p-3 font-bold">Property</th>
              <th className="p-3 font-bold">Client</th>
              <th className="p-3 font-bold">Type</th>
              <th className="p-3 font-bold">Amount</th>
              <th className="p-3 font-bold">Commission</th>
              <th className="p-3 font-bold">Agent Share</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {deals.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  No deals recorded yet.
                </td>
              </tr>
            ) : (
              deals.map((d) => (
                <tr key={d.id}>
                  <td className="p-3 font-bold text-slate-900">{d.propertyTitle}</td>
                  <td className="p-3 text-slate-700">{d.clientName}</td>
                  <td className="p-3 uppercase font-semibold text-slate-600">{d.dealType}</td>
                  <td className="p-3 tabular-nums font-semibold">{formatPKR(d.dealAmount)}</td>
                  <td className="p-3 tabular-nums font-bold text-[#065F46]">
                    {formatPKR(d.commissionAmount)} ({d.commissionPercent}%)
                  </td>
                  <td className="p-3 tabular-nums text-slate-600">
                    {d.agentName ? `${d.agentName}: ` : ''}{formatPKR(d.agentShareAmount || 0)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">Record Closed Deal</h2>
              <button type="button" onClick={() => setOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <input required value={propertyTitle} onChange={(e) => setPropertyTitle(e.target.value)} placeholder="Property Title *" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl" />
            <input required value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Client Name *" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl" />
            <div className="grid grid-cols-2 gap-2">
              <select value={dealType} onChange={(e) => setDealType(e.target.value as RealEstatePurpose)} className="px-3 py-2.5 border border-slate-200 rounded-xl bg-white">
                <option value="sale">Sale</option>
                <option value="rent">Rent</option>
              </select>
              <input required type="number" min="1" value={dealAmount} onChange={(e) => setDealAmount(e.target.value)} placeholder="Deal Amount (PKR) *" className="px-3 py-2.5 border border-slate-200 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min="0" max="100" step="0.5" value={commissionPercent} onChange={(e) => setCommissionPercent(e.target.value)} placeholder="Commission %" className="px-3 py-2.5 border border-slate-200 rounded-xl" />
              <input type="number" min="0" max="100" step="1" value={agentSharePercent} onChange={(e) => setAgentSharePercent(e.target.value)} placeholder="Agent Share %" className="px-3 py-2.5 border border-slate-200 rounded-xl" />
            </div>
            <input value={agentName} onChange={(e) => setAgentName(e.target.value)} placeholder="Assigned Agent Name" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl" />
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950">
              Agency Commission: <strong>{formatPKR(preview.commissionAmount)}</strong> · Agent Share: <strong>{formatPKR(preview.agentShareAmount)}</strong>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 border border-slate-200 rounded-xl font-semibold">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-[#065F46] text-white rounded-xl font-bold">Save Deal</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
