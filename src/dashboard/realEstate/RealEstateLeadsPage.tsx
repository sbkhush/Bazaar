import React, { useEffect, useState } from 'react';
import { Calendar, MessageSquare, Phone, Plus, Users, X } from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import { useAuth } from '../../context/AuthContext';
import {
  REAL_ESTATE_LEAD_STAGES,
  RealEstateLead,
  RealEstateLeadStage,
} from '../../types';
import {
  addLeadNote,
  createShopLead,
  listShopLeads,
  updateLeadStage,
} from '../../services/realEstateService';

export const RealEstateLeadsPage: React.FC = () => {
  const { shop } = useDashboard();
  const { currentUser } = useAuth();
  const [leads, setLeads] = useState<RealEstateLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState<RealEstateLead | null>(null);
  const [noteText, setNoteText] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [propertyTitle, setPropertyTitle] = useState('');
  const [siteVisitDate, setSiteVisitDate] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    if (!shop?.id) return;
    setLoading(true);
    try {
      const list = await listShopLeads(shop.id);
      setLeads(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop?.id]);

  if (!shop) return null;

  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim()) return;
    await createShopLead(shop.id, {
      customerName,
      customerPhone,
      propertyTitle: propertyTitle.trim() || undefined,
      source: 'phone',
      stage: siteVisitDate ? 'site_visit_scheduled' : 'new',
      siteVisitDate: siteVisitDate || undefined,
      followUpDate: followUpDate || undefined,
      message: message.trim() || undefined,
      authorId: currentUser?.uid,
      authorName: currentUser?.displayName || 'Agent',
    });
    setCustomerName('');
    setCustomerPhone('');
    setPropertyTitle('');
    setSiteVisitDate('');
    setFollowUpDate('');
    setMessage('');
    setShowAdd(false);
    await load();
  };

  const handleStageChange = async (leadId: string, stage: RealEstateLeadStage) => {
    await updateLeadStage(shop.id, leadId, stage);
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, stage } : l)));
    if (selectedLead?.id === leadId) setSelectedLead({ ...selectedLead, stage });
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !noteText.trim()) return;
    const nextNotes = await addLeadNote(
      shop.id,
      selectedLead,
      noteText,
      currentUser?.uid || 'agent',
      currentUser?.displayName || 'Agent'
    );
    const updated = { ...selectedLead, notes: nextNotes };
    setSelectedLead(updated);
    setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
    setNoteText('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-[#065F46]" />
            CRM Leads &amp; Site Visits
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Track buyer inquiries, follow-ups, site visit schedules, and deal progression.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="px-4 py-2.5 bg-[#065F46] hover:bg-emerald-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 self-start"
        >
          <Plus className="w-4 h-4" /> Add Lead
        </button>
      </div>

      {loading ? (
        <div className="p-10 text-center text-xs text-slate-500 bg-white border border-slate-200 rounded-2xl">
          Loading CRM pipeline...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {REAL_ESTATE_LEAD_STAGES.map((stage) => {
            const stageLeads = leads.filter((l) => l.stage === stage.id);
            return (
              <div key={stage.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2.5 min-h-[160px]">
                <div className="flex items-center justify-between px-1">
                  <span className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${stage.colorClass}`}>
                    {stage.label}
                  </span>
                  <span className="text-xs font-bold text-slate-500 tabular-nums">{stageLeads.length}</span>
                </div>
                {stageLeads.map((lead) => (
                  <button
                    key={lead.id}
                    type="button"
                    onClick={() => setSelectedLead(lead)}
                    className="w-full text-left p-3 rounded-xl bg-white border border-slate-200 hover:border-[#065F46] transition space-y-1"
                  >
                    <p className="text-xs font-extrabold text-slate-900 truncate">{lead.customerName}</p>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Phone className="w-3 h-3" /> {lead.customerPhone}
                    </p>
                    {lead.propertyTitle && (
                      <p className="text-[11px] text-[#065F46] font-semibold truncate">{lead.propertyTitle}</p>
                    )}
                    {lead.siteVisitDate && (
                      <p className="text-[10px] text-amber-800 flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> Visit: {lead.siteVisitDate}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleAddLead} className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">New Buyer / Tenant Lead</h2>
              <button type="button" onClick={() => setShowAdd(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer Name *" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl" />
            <input required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Phone Number *" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl" />
            <input value={propertyTitle} onChange={(e) => setPropertyTitle(e.target.value)} placeholder="Property / Requirement" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl" />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={siteVisitDate} onChange={(e) => setSiteVisitDate(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl" title="Site visit date" />
              <input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl" title="Follow-up date" />
            </div>
            <textarea rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Notes / Inquiry message" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 border border-slate-200 rounded-xl font-semibold">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-[#065F46] text-white rounded-xl font-bold">Save Lead</button>
            </div>
          </form>
        </div>
      )}

      {selectedLead && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg p-6 space-y-4 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">{selectedLead.customerName}</h2>
                <p className="text-slate-500">{selectedLead.customerPhone}</p>
              </div>
              <button type="button" onClick={() => setSelectedLead(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Pipeline Stage</label>
              <select
                value={selectedLead.stage}
                onChange={(e) => handleStageChange(selectedLead.id, e.target.value as RealEstateLeadStage)}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white"
              >
                {REAL_ESTATE_LEAD_STAGES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>

            {selectedLead.message && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
                {selectedLead.message}
              </div>
            )}

            <div className="space-y-2">
              <p className="font-bold text-slate-900 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-[#065F46]" /> Notes &amp; Follow-Ups
              </p>
              {(selectedLead.notes || []).length === 0 ? (
                <p className="text-slate-400">No notes yet.</p>
              ) : (
                selectedLead.notes.map((n) => (
                  <div key={n.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    <p className="text-slate-800">{n.text}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{n.authorName} · {new Date(n.createdAt).toLocaleString()}</p>
                  </div>
                ))
              )}
              <form onSubmit={handleAddNote} className="flex gap-2">
                <input value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Add follow-up note..." className="flex-1 px-3 py-2 border border-slate-200 rounded-xl" />
                <button type="submit" className="px-4 py-2 bg-[#065F46] text-white rounded-xl font-bold">Add</button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
