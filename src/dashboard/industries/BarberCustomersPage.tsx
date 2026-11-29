import React, { useEffect, useState } from 'react';
import { Loader2, MessageCircle, Search, Users } from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import {
  buildBarberCustomerSummaries,
  getBarberAppointments,
} from '../../services/barberService';
import { formatWhatsAppReminderUrl } from '../../services/industryCommonService';
import { BarberCustomerSummary } from '../../types';
import { formatPKR } from '../../data/seedData';

export const BarberCustomersPage: React.FC = () => {
  const { shopId, shop } = useDashboard();
  const [customers, setCustomers] = useState<BarberCustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!shopId) return;
    setLoading(true);
    getBarberAppointments(shopId)
      .then((appts) => setCustomers(buildBarberCustomerSummaries(shopId, appts)))
      .catch(() => setCustomers([]))
      .finally(() => setLoading(false));
  }, [shopId]);

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${c.name} ${c.phone} ${c.favoriteBarber || ''} ${c.favoriteService || ''}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-6 text-xs">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">Salon Clients &amp; Visit History</h2>
        <p className="text-slate-500 mt-0.5">
          Automatically built from completed and scheduled salon appointments.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <div className="relative max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client name, phone, favorite barber..."
              className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-16 flex justify-center items-center gap-2 text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading client history...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-slate-500 space-y-2">
            <Users className="w-7 h-7 mx-auto text-slate-300" />
            <p>No salon client records yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Favorite Service &amp; Barber</th>
                  <th className="px-4 py-3 text-center">Visits</th>
                  <th className="px-4 py-3 text-right">Total Spent</th>
                  <th className="px-4 py-3">Last Visit</th>
                  <th className="px-4 py-3 text-right">Follow-Up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{c.name}</p>
                      <p className="text-[11px] text-slate-500">{c.phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">
                        {c.favoriteService || 'Grooming Service'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {c.favoriteBarber ? `Barber: ${c.favoriteBarber}` : 'Any barber'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-center font-extrabold text-slate-900 tabular-nums">
                      {c.totalVisits}
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold text-[#065F46] tabular-nums">
                      {formatPKR(c.totalSpent)}
                    </td>
                    <td className="px-4 py-3 text-slate-500 tabular-nums">
                      {c.lastVisitAt.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <a
                        href={formatWhatsAppReminderUrl(
                          c.phone,
                          `Assalam-o-Alaikum ${c.name}, we would love to welcome you back at ${shop?.name || 'our salon'} for your next grooming session!`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 border border-emerald-200 bg-emerald-50 text-emerald-800 rounded-md text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3 h-3" /> WhatsApp
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
