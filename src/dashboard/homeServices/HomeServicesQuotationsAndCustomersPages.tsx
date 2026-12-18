import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Edit2,
  FileText,
  Loader2,
  MessageCircle,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import type {
  HomeServiceBooking,
  HomeServiceCustomer,
  HomeServiceQuotation,
  ServiceQuotationStatus,
} from '../../types/homeServices';
import {
  SERVICE_QUOTATION_STATUS_LABELS,
  buildProviderWhatsAppUrl,
  calculateQuotationTotal,
} from '../../utils/homeServicesDomain';
import {
  listProviderBookings,
  listProviderCustomers,
  listProviderQuotations,
  saveProviderQuotation,
  updateProviderCustomerNotes,
} from '../../services/homeServicesService';

export const HomeServicesQuotationsPage: React.FC = () => {
  const { shopId } = useDashboard();
  const [quotations, setQuotations] = useState<HomeServiceQuotation[]>([]);
  const [bookings, setBookings] = useState<HomeServiceBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<HomeServiceQuotation | null>(null);

  const [bookingId, setBookingId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [serviceTitle, setServiceTitle] = useState('');
  const [problemDescription, setProblemDescription] = useState('');
  const [estimatedPrice, setEstimatedPrice] = useState('0');
  const [laborCharges, setLaborCharges] = useState('0');
  const [materialCharges, setMaterialCharges] = useState('0');
  const [additionalCharges, setAdditionalCharges] = useState('0');
  const [notes, setNotes] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [status, setStatus] = useState<ServiceQuotationStatus>('sent');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      const [qts, bks] = await Promise.all([
        listProviderQuotations(shopId),
        listProviderBookings(shopId),
      ]);
      setQuotations(qts);
      setBookings(bks);
    } catch (err: any) {
      setError(err?.message || 'Could not load quotations.');
    } finally {
      setLoading(false);
    }
  }, [shopId]);

  useEffect(() => {
    load();
  }, [load]);

  const totalPreview = calculateQuotationTotal({
    estimatedPrice: Number(estimatedPrice) || 0,
    laborCharges: Number(laborCharges) || 0,
    materialCharges: Number(materialCharges) || 0,
    additionalCharges: Number(additionalCharges) || 0,
  });

  const openCreate = () => {
    setEditing(null);
    setBookingId('');
    setCustomerName('');
    setCustomerPhone('');
    setServiceTitle('');
    setProblemDescription('');
    setEstimatedPrice('0');
    setLaborCharges('0');
    setMaterialCharges('0');
    setAdditionalCharges('0');
    setNotes('');
    setExpiryDate('');
    setStatus('sent');
    setShowModal(true);
  };

  const openEdit = (q: HomeServiceQuotation) => {
    setEditing(q);
    setBookingId(q.bookingId || '');
    setCustomerName(q.customerName);
    setCustomerPhone(q.customerPhone);
    setServiceTitle(q.serviceTitle);
    setProblemDescription(q.problemDescription);
    setEstimatedPrice(String(q.estimatedPrice || 0));
    setLaborCharges(String(q.laborCharges || 0));
    setMaterialCharges(String(q.materialCharges || 0));
    setAdditionalCharges(String(q.additionalCharges || 0));
    setNotes(q.notes || '');
    setExpiryDate(q.expiryDate || '');
    setStatus(q.status);
    setShowModal(true);
  };

  const handleLinkBooking = (id: string) => {
    setBookingId(id);
    const b = bookings.find((x) => x.id === id);
    if (b) {
      setCustomerName(b.customerName);
      setCustomerPhone(b.customerPhone);
      setServiceTitle(b.serviceTitle);
      setProblemDescription(b.problemDescription);
      setEstimatedPrice(String(b.estimatedPrice || 0));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId) return;
    setSaving(true);
    setError(null);
    try {
      const linked = bookings.find((b) => b.id === bookingId) || null;
      await saveProviderQuotation(
        shopId,
        {
          id: editing?.id,
          quotationNumber: editing?.quotationNumber,
          createdAt: editing?.createdAt,
          bookingId: editing?.bookingId,
          trackingId: editing?.trackingId,
          trackingTokenHash: editing?.trackingTokenHash,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          serviceTitle: serviceTitle.trim(),
          problemDescription: problemDescription.trim(),
          estimatedPrice: Number(estimatedPrice) || 0,
          laborCharges: Number(laborCharges) || 0,
          materialCharges: Number(materialCharges) || 0,
          additionalCharges: Number(additionalCharges) || 0,
          notes: notes.trim() || undefined,
          expiryDate: expiryDate || undefined,
          status,
        },
        linked
      );
      setShowModal(false);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Could not save quotation.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900">
            <FileText className="h-5 w-5 text-teal-700" />
            Quotations &amp; Estimates
          </h1>
          <p className="text-xs text-slate-600">
            Build itemized quotes with labor, material, and additional charges. Linked quotes appear directly on the customer&apos;s tracking page.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" /> New Quotation
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
          <AlertTriangle className="h-4 w-4" />
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[180px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
        </div>
      ) : quotations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          No quotations created or requested yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Quote #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quotations.map((q) => (
                <tr key={q.id}>
                  <td className="px-4 py-3 font-bold text-slate-900">{q.quotationNumber}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{q.customerName}</div>
                    <div className="text-[11px] text-slate-500">{q.customerPhone}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{q.serviceTitle}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">
                      {SERVICE_QUOTATION_STATUS_LABELS[q.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">
                    Rs. {(q.totalAmount || 0).toLocaleString('en-PK')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <a
                        href={buildProviderWhatsAppUrl(
                          q.customerWhatsapp || q.customerPhone,
                          `Assalam-o-Alaikum ${q.customerName}, your quotation ${q.quotationNumber} for ${q.serviceTitle} is Rs. ${(q.totalAmount || 0).toLocaleString('en-PK')}.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                        title="Send on WhatsApp"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => openEdit(q)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? `Edit ${editing.quotationNumber}` : 'Create Quotation'}
              </h2>
              <button type="button" onClick={() => setShowModal(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-3">
              {!editing && bookings.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Link to Booking (optional)
                  </label>
                  <select
                    value={bookingId}
                    onChange={(e) => handleLinkBooking(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="">Standalone quote...</option>
                    {bookings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bookingNumber} — {b.customerName} ({b.serviceTitle})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer Name *"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Phone *"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <input
                required
                value={serviceTitle}
                onChange={(e) => setServiceTitle(e.target.value)}
                placeholder="Service Title *"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                value={problemDescription}
                onChange={(e) => setProblemDescription(e.target.value)}
                placeholder="Scope of work"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-3">
                <label className="text-[11px] font-semibold text-slate-600">
                  Base / Visit (PKR)
                  <input
                    type="number"
                    min={0}
                    value={estimatedPrice}
                    onChange={(e) => setEstimatedPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </label>
                <label className="text-[11px] font-semibold text-slate-600">
                  Labor (PKR)
                  <input
                    type="number"
                    min={0}
                    value={laborCharges}
                    onChange={(e) => setLaborCharges(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </label>
                <label className="text-[11px] font-semibold text-slate-600">
                  Materials (PKR)
                  <input
                    type="number"
                    min={0}
                    value={materialCharges}
                    onChange={(e) => setMaterialCharges(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </label>
                <label className="text-[11px] font-semibold text-slate-600">
                  Additional (PKR)
                  <input
                    type="number"
                    min={0}
                    value={additionalCharges}
                    onChange={(e) => setAdditionalCharges(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </label>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 text-right text-sm font-bold text-slate-900">
                Total Estimate: Rs. {totalPreview.toLocaleString('en-PK')}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ServiceQuotationStatus)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {(Object.keys(SERVICE_QUOTATION_STATUS_LABELS) as ServiceQuotationStatus[]).map((k) => (
                    <option key={k} value={k}>
                      {SERVICE_QUOTATION_STATUS_LABELS[k]}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Warranty terms or notes"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Quotation'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const HomeServicesCustomersPage: React.FC = () => {
  const { shopId } = useDashboard();
  const [customers, setCustomers] = useState<HomeServiceCustomer[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<HomeServiceCustomer | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      const list = await listProviderCustomers(shopId);
      setCustomers(list);
    } finally {
      setLoading(false);
    }
  }, [shopId]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      customers.filter((c) => {
        if (!search) return true;
        return `${c.name} ${c.phone} ${c.city || ''} ${c.area || ''}`
          .toLowerCase()
          .includes(search.toLowerCase());
      }),
    [customers, search]
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <Users className="h-5 w-5 text-teal-700" />
          Customer CRM
        </h1>
        <p className="text-xs text-slate-600">
          Private customer directory automatically populated from bookings. Never publicly exposed.
        </p>
      </div>

      <div className="relative max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, area..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs"
        />
      </div>

      {loading ? (
        <div className="flex min-h-[180px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          No customer records yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3 text-center">Bookings</th>
                <th className="px-4 py-3 text-right">Recorded Value</th>
                <th className="px-4 py-3 text-right">Verified Paid</th>
                <th className="px-4 py-3 text-right">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{c.name}</div>
                    <div className="text-[11px] text-slate-500">{c.phone}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {c.area ? `${c.area}, ` : ''}
                    {c.city}
                  </td>
                  <td className="px-4 py-3 text-center font-semibold">{c.bookingsCount}</td>
                  <td className="px-4 py-3 text-right text-slate-700">
                    Rs. {(c.totalRecordedSpending || 0).toLocaleString('en-PK')}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-700">
                    Rs. {(c.totalPaidAmount || 0).toLocaleString('en-PK')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(c);
                        setNoteDraft(c.notes || '');
                      }}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {c.notes ? 'Edit Note' : 'Add Note'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Notes for {editing.name}</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <textarea
              rows={4}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Internal notes (gate instructions, equipment installed, follow-up date)..."
              className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                await updateProviderCustomerNotes(shopId, editing.id, noteDraft);
                setEditing(null);
                setSaving(false);
                await load();
              }}
              className="mt-3 w-full rounded-lg bg-teal-700 py-2 text-xs font-bold text-white"
            >
              {saving ? 'Saving...' : 'Save Note'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
