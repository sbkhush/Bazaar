import React, { useEffect, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Plus,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import {
  BARBER_APPOINTMENT_STATUSES,
  getBarberAppointments,
  getBarberServices,
  getBarberStaff,
  saveBarberAppointment,
  updateBarberAppointmentStatus,
} from '../../services/barberService';
import {
  formatWhatsAppReminderUrl,
  getPaymentMethodDisplay,
  recordIndustryPayment,
} from '../../services/industryCommonService';
import {
  BarberAppointment,
  BarberAppointmentStatus,
  BarberService,
  BarberStaffProfile,
  ManualPaymentMethod,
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

export const BarberAppointmentsPage: React.FC = () => {
  const { shopId, shop, isReadOnly, isExpired, isSuspended } = useDashboard();
  const { showToast } = useToast();
  const canEdit = !isReadOnly && !isExpired && !isSuspended;

  const [appointments, setAppointments] = useState<BarberAppointment[]>([]);
  const [services, setServices] = useState<BarberService[]>([]);
  const [staff, setStaff] = useState<BarberStaffProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<'all' | BarberAppointmentStatus>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [customServiceName, setCustomServiceName] = useState('');
  const [barberId, setBarberId] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [timeSlot, setTimeSlot] = useState('5:00 PM');
  const [serviceFee, setServiceFee] = useState('700');
  const [paidAmount, setPaidAmount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<ManualPaymentMethod>('cash');
  const [source, setSource] = useState<'walk_in' | 'dashboard'>('walk_in');
  const [notes, setNotes] = useState('');

  // Collect payment modal
  const [collectingAppt, setCollectingAppt] = useState<BarberAppointment | null>(null);
  const [collectAmount, setCollectAmount] = useState('');
  const [collectMethod, setCollectMethod] = useState<ManualPaymentMethod>('cash');
  const [collectRef, setCollectRef] = useState('');

  const load = async () => {
    if (!shopId) return;
    setLoading(true);
    setError(null);
    try {
      const [appts, svcs, stf] = await Promise.all([
        getBarberAppointments(shopId),
        getBarberServices(shopId).catch(() => []),
        getBarberStaff(shopId).catch(() => []),
      ]);
      setAppointments(appts);
      setServices(svcs);
      setStaff(stf);
      if (svcs.length > 0 && !serviceId) {
        setServiceId(svcs[0].id);
        setServiceFee(String(svcs[0].price));
      }
      if (stf.length > 0 && !barberId) {
        setBarberId(stf[0].id);
      }
    } catch (err: any) {
      setError(err?.message || 'Could not load appointments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [shopId]);

  const handleSelectService = (id: string) => {
    setServiceId(id);
    const matched = services.find((s) => s.id === id);
    if (matched) {
      setServiceFee(String(matched.price));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || !canEdit) return;
    const svc = services.find((s) => s.id === serviceId);
    const brb = staff.find((b) => b.id === barberId);
    const finalServiceName = svc?.name || customServiceName.trim();
    if (!customerName.trim() || !customerPhone.trim() || !finalServiceName) {
      setError('Customer name, mobile number, and service are required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const fee = Math.max(0, Number(serviceFee || 0));
      const paid = Math.max(0, Number(paidAmount || 0));
      const saved = await saveBarberAppointment(shopId, {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        serviceId: svc?.id,
        serviceName: finalServiceName,
        durationMinutes: svc?.durationMinutes || 30,
        barberId: brb?.id,
        barberName: brb?.name,
        appointmentDate,
        timeSlot: timeSlot.trim() || 'Walk-in',
        serviceFee: fee,
        paidAmount: paid,
        paymentMethod: paid > 0 ? paymentMethod : undefined,
        status: source === 'walk_in' ? 'In Chair' : 'Confirmed',
        source,
        notes: notes.trim() || undefined,
      });

      if (paid > 0) {
        await recordIndustryPayment(shopId, {
          module: 'barber',
          businessType: 'barber_shop',
          industry: 'barber',
          referenceType: 'barber_appointment',
          referenceId: saved.id,
          customerName: saved.customerName,
          customerPhone: saved.customerPhone,
          description: `${saved.serviceName}${saved.barberName ? ` · ${saved.barberName}` : ''}`,
          amount: paid,
          method: paymentMethod,
          status: 'paid',
        }).catch(() => {});
      }

      setShowModal(false);
      setCustomerName('');
      setCustomerPhone('');
      setCustomServiceName('');
      setPaidAmount('0');
      setNotes('');
      showToast('Appointment added to salon queue.', 'success');
      await load();
    } catch (err: any) {
      setError(err?.message || 'Failed to save appointment.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (
    appt: BarberAppointment,
    nextStatus: BarberAppointmentStatus
  ) => {
    if (!canEdit) return;
    try {
      await updateBarberAppointmentStatus(shopId, appt.id, nextStatus);
      setAppointments((prev) =>
        prev.map((a) => (a.id === appt.id ? { ...a, status: nextStatus } : a))
      );
      showToast(`${appt.customerName} updated to ${nextStatus}.`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not update status.', 'error');
    }
  };

  const openCollectModal = (appt: BarberAppointment) => {
    const due = Math.max(0, Number(appt.serviceFee || 0) - Number(appt.paidAmount || 0));
    setCollectingAppt(appt);
    setCollectAmount(String(due || appt.serviceFee || 0));
    setCollectMethod(appt.paymentMethod || 'cash');
    setCollectRef('');
  };

  const handleCollectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectingAppt || !canEdit) return;
    const amt = Math.max(1, Number(collectAmount || 0));
    setSaving(true);
    try {
      const nextPaid = Number(collectingAppt.paidAmount || 0) + amt;
      await saveBarberAppointment(shopId, {
        ...collectingAppt,
        paidAmount: nextPaid,
        paymentMethod: collectMethod,
        status:
          collectingAppt.status === 'Pending' || collectingAppt.status === 'Confirmed'
            ? 'Completed'
            : collectingAppt.status,
      });
      await recordIndustryPayment(shopId, {
        module: 'barber',
        businessType: 'barber_shop',
        industry: 'barber',
        referenceType: 'barber_appointment',
        referenceId: collectingAppt.id,
        customerName: collectingAppt.customerName,
        customerPhone: collectingAppt.customerPhone,
        description: `${collectingAppt.serviceName} (${collectingAppt.appointmentNumber || collectingAppt.id})`,
        amount: amt,
        method: collectMethod,
        status: 'paid',
        transactionRef: collectRef.trim() || undefined,
      });
      setCollectingAppt(null);
      showToast(`Collected ${formatPKR(amt)} from ${collectingAppt.customerName}.`, 'success');
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Failed to record payment.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const filtered = appointments.filter((a) => {
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (dateFilter && a.appointmentDate !== dateFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${a.customerName} ${a.customerPhone} ${a.serviceName} ${a.barberName || ''} ${a.appointmentNumber || ''}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            Appointments &amp; Walk-In Queue
          </h2>
          <p className="text-slate-500 mt-0.5">
            Manage online chair bookings, walk-in tokens, barber assignments &amp; service billing.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="px-4 py-2.5 bg-[#065F46] text-white rounded-xl font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> New Booking / Walk-In
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl">{error}</div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, phone, barber or service..."
              className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="px-2.5 py-2 border border-slate-200 rounded-lg text-slate-600"
            >
              Clear Date
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1 rounded-lg border font-semibold whitespace-nowrap ${
              statusFilter === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'border-slate-200 text-slate-600'
            }`}
          >
            All ({appointments.length})
          </button>
          {BARBER_APPOINTMENT_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-lg border font-semibold whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center items-center gap-2 text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading appointments...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-slate-500 space-y-2">
            <CalendarCheck className="w-7 h-7 mx-auto text-slate-300" />
            <p>No appointments match your current filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Slot &amp; Token</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Service &amp; Barber</th>
                  <th className="px-4 py-3 text-right">Fee / Paid</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((a) => {
                  const balance = Math.max(0, Number(a.serviceFee || 0) - Number(a.paidAmount || 0));
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 tabular-nums">
                        <p className="font-bold text-slate-900">{a.appointmentDate}</p>
                        <p className="text-[11px] text-slate-500">
                          {a.timeSlot} · <span className="font-mono">{a.appointmentNumber}</span>
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{a.customerName}</p>
                        <p className="text-[11px] text-slate-500">{a.customerPhone}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{a.serviceName}</p>
                        <p className="text-[11px] text-slate-500">
                          {a.barberName || 'Any Available Barber'} ·{' '}
                          <span className="capitalize">{a.source.replace('_', ' ')}</span>
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <p className="font-extrabold text-slate-900">{formatPKR(a.serviceFee)}</p>
                        <p
                          className={`text-[11px] font-semibold ${
                            a.feeStatus === 'paid'
                              ? 'text-emerald-700'
                              : balance > 0
                              ? 'text-amber-700'
                              : 'text-slate-500'
                          }`}
                        >
                          Paid {formatPKR(a.paidAmount)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {canEdit ? (
                          <select
                            value={a.status}
                            onChange={(e) =>
                              handleStatusChange(a, e.target.value as BarberAppointmentStatus)
                            }
                            className="px-2 py-1 border border-slate-200 rounded-lg bg-white text-[11px] font-semibold"
                          >
                            {BARBER_APPOINTMENT_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="px-2 py-0.5 rounded border border-slate-200 text-[11px] font-semibold">
                            {a.status}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={formatWhatsAppReminderUrl(
                              a.customerPhone,
                              `Assalam-o-Alaikum ${a.customerName}, your appointment (${a.appointmentNumber}) for ${a.serviceName} at ${shop?.name || 'our salon'} is ${a.status} for ${a.appointmentDate} at ${a.timeSlot}.`
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2 py-1 border border-emerald-200 bg-emerald-50 text-emerald-800 rounded-md text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <MessageCircle className="w-3 h-3" />
                          </a>
                          {canEdit && balance > 0 && a.status !== 'Cancelled' && (
                            <button
                              type="button"
                              onClick={() => openCollectModal(a)}
                              className="px-2.5 py-1 bg-[#065F46] text-white rounded-md text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <Wallet className="w-3 h-3" /> Collect
                            </button>
                          )}
                          {a.feeStatus === 'paid' && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Paid
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Appointment / Walk-In Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                New Appointment / Walk-In
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSource('walk_in')}
                className={`py-2 rounded-lg border font-bold ${
                  source === 'walk_in'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                Walk-In Chair
              </button>
              <button
                type="button"
                onClick={() => setSource('dashboard')}
                className={`py-2 rounded-lg border font-bold ${
                  source === 'dashboard'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                Scheduled Booking
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Client Name *"
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
              <input
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Mobile (03XX-XXXXXXX) *"
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>

            {services.length > 0 ? (
              <select
                value={serviceId}
                onChange={(e) => handleSelectService(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {formatPKR(s.price)} ({s.durationMinutes} mins)
                  </option>
                ))}
              </select>
            ) : (
              <input
                required
                value={customServiceName}
                onChange={(e) => setCustomServiceName(e.target.value)}
                placeholder="Service Name (e.g. Haircut & Beard Trim) *"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={barberId}
                onChange={(e) => setBarberId(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="">Any Barber</option>
                {staff.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
              <input
                required
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                placeholder="Time Slot"
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Service Fee (PKR)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={serviceFee}
                  onChange={(e) => setServiceFee(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Paid Now (PKR)
                </label>
                <input
                  type="number"
                  min="0"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as ManualPaymentMethod)}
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
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional grooming notes..."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 border border-slate-200 rounded-lg font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-[#065F46] text-white rounded-lg font-bold inline-flex items-center gap-1.5"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Appointment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Collect Payment Modal */}
      {collectingAppt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCollectSubmit}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Collect Service Payment</h3>
              <button
                type="button"
                onClick={() => setCollectingAppt(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-600">
              Client: <strong>{collectingAppt.customerName}</strong> · {collectingAppt.serviceName}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Amount (PKR)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={collectAmount}
                  onChange={(e) => setCollectAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Payment Method
                </label>
                <select
                  value={collectMethod}
                  onChange={(e) => setCollectMethod(e.target.value as ManualPaymentMethod)}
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
              value={collectRef}
              onChange={(e) => setCollectRef(e.target.value)}
              placeholder="Optional TID / Reference"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCollectingAppt(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-[#065F46] text-white rounded-lg font-bold"
              >
                {saving ? 'Recording...' : 'Confirm Payment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
