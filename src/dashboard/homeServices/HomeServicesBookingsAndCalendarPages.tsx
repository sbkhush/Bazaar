import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  MessageCircle,
  UserPlus,
  X,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import { useAuth } from '../../context/AuthContext';
import type {
  HomeServiceBooking,
  HomeServiceTechnician,
  ServiceBookingStatus,
} from '../../types/homeServices';
import {
  SERVICE_BOOKING_STATUS_LABELS,
  SERVICE_BOOKING_TRANSITIONS,
  SERVICE_PAYMENT_STATUS_LABELS,
  buildProviderWhatsAppUrl,
} from '../../utils/homeServicesDomain';
import {
  assignTechnicianToBooking,
  listProviderBookings,
  listProviderTechnicians,
  updateBookingStatus,
} from '../../services/homeServicesService';

export const HomeServicesBookingsPage: React.FC = () => {
  const { shopId, userRole } = useDashboard();
  const { currentUser } = useAuth();
  const isTech = userRole === 'technician';

  const [bookings, setBookings] = useState<HomeServiceBooking[]>([]);
  const [technicians, setTechnicians] = useState<HomeServiceTechnician[]>([]);
  const [statusFilter, setStatusFilter] = useState<ServiceBookingStatus | ''>('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selected, setSelected] = useState<HomeServiceBooking | null>(null);
  const [nextStatus, setNextStatus] = useState<ServiceBookingStatus>('accepted');
  const [statusNote, setStatusNote] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [finalAmount, setFinalAmount] = useState('');
  const [reschedDate, setReschedDate] = useState('');
  const [reschedTime, setReschedTime] = useState('');
  const [techId, setTechId] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      const [bks, techs] = await Promise.all([
        listProviderBookings(shopId, isTech ? currentUser?.uid : undefined),
        listProviderTechnicians(shopId).catch(() => []),
      ]);
      setBookings(bks);
      setTechnicians(techs);
    } catch (err: any) {
      setError(err?.message || 'Could not load bookings.');
    } finally {
      setLoading(false);
    }
  }, [shopId, isTech, currentUser?.uid]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      if (statusFilter && b.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return `${b.bookingNumber} ${b.customerName} ${b.customerPhone} ${b.serviceTitle} ${b.area} ${b.city}`
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
  }, [bookings, statusFilter, search]);

  const openDetail = (b: HomeServiceBooking) => {
    setSelected(b);
    const allowed = SERVICE_BOOKING_TRANSITIONS[b.status] || [];
    setNextStatus(allowed[0] || b.status);
    setStatusNote('');
    setCancelReason(b.cancellationReason || '');
    setFinalAmount(String(b.finalAmount || b.estimatedPrice || 0));
    setReschedDate(b.preferredDate);
    setReschedTime(b.preferredTime);
    setTechId(b.assignedTechnicianId || '');
    setError(null);
    setNotice(null);
  };

  const handleStatusUpdate = async () => {
    if (!shopId || !selected) return;
    setBusy(true);
    setError(null);
    try {
      await updateBookingStatus(shopId, selected, nextStatus, {
        note: statusNote || undefined,
        cancellationReason:
          nextStatus === 'cancelled' || nextStatus === 'rejected'
            ? cancelReason || 'Updated by provider'
            : undefined,
        finalAmount: finalAmount ? Number(finalAmount) : undefined,
        preferredDate: nextStatus === 'rescheduled' ? reschedDate : undefined,
        preferredTime: nextStatus === 'rescheduled' ? reschedTime : undefined,
      });
      setNotice(`Booking ${selected.bookingNumber} updated to ${SERVICE_BOOKING_STATUS_LABELS[nextStatus]}.`);
      setSelected(null);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Status update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleAssignTech = async () => {
    if (!shopId || !selected || !techId) return;
    const tech = technicians.find((t) => t.id === techId);
    if (!tech) return;
    setBusy(true);
    setError(null);
    try {
      await assignTechnicianToBooking(shopId, selected, tech);
      setNotice(`${tech.name} assigned to ${selected.bookingNumber}.`);
      setSelected(null);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Could not assign technician.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Service Bookings</h1>
        <p className="text-xs text-slate-600">
          {isTech
            ? 'Your assigned service jobs and live status updates.'
            : 'Review requests, assign technicians (with overlap checks), reschedule, and update job statuses.'}
        </p>
      </div>

      {notice && <div className="rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-800">{notice}</div>}
      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search ref, customer, phone, service..."
          className="w-full max-w-xs rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
        >
          <option value="">All Statuses</option>
          {(Object.keys(SERVICE_BOOKING_STATUS_LABELS) as ServiceBookingStatus[]).map((k) => (
            <option key={k} value={k}>
              {SERVICE_BOOKING_STATUS_LABELS[k]}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex min-h-[200px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          No bookings found matching your filters.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Booking</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Schedule</th>
                <th className="px-4 py-3">Technician</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{b.bookingNumber}</div>
                    <div className="text-[11px] text-slate-500">{b.serviceTitle}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{b.customerName}</div>
                    <div className="text-[11px] text-slate-500">{b.customerPhone} · {b.area}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {b.preferredDate}<br />
                    <span className="text-[11px] text-slate-500">{b.preferredTime} ({b.durationMinutes}m)</span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {b.assignedTechnicianName || <span className="text-slate-400">Unassigned</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                      {SERVICE_BOOKING_STATUS_LABELS[b.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">
                      Rs. {(b.finalAmount || b.estimatedPrice || 0).toLocaleString('en-PK')}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {SERVICE_PAYMENT_STATUS_LABELS[b.paymentStatus]}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openDetail(b)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Eye className="h-3.5 w-3.5" /> Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {selected.bookingNumber} — {selected.serviceTitle}
                </h2>
                <p className="text-xs text-slate-500">
                  {selected.customerName} · {selected.customerPhone}
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-3.5 text-xs">
              <div><strong>Address:</strong> {selected.address}, {selected.area}, {selected.city}</div>
              <div><strong>Problem:</strong> {selected.problemDescription}</div>
              <div><strong>Schedule:</strong> {selected.preferredDate} at {selected.preferredTime} ({selected.durationMinutes} min)</div>
              {selected.coordinates && (
                <a
                  href={`https://maps.google.com/?q=${selected.coordinates.lat},${selected.coordinates.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-semibold text-teal-700 underline"
                >
                  Open Pinned GPS Location
                </a>
              )}
              <div>
                <a
                  href={buildProviderWhatsAppUrl(
                    selected.customerWhatsapp || selected.customerPhone,
                    `Assalam-o-Alaikum ${selected.customerName}, regarding your booking ${selected.bookingNumber} for ${selected.serviceTitle} on ${selected.preferredDate} at ${selected.preferredTime}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Customer
                </a>
              </div>
            </div>

            {!isTech && technicians.length > 0 && (
              <div className="mt-4 rounded-xl border border-slate-200 p-4">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <UserPlus className="h-3.5 w-3.5 text-teal-700" />
                  Assign Technician
                </label>
                <div className="mt-2 flex gap-2">
                  <select
                    value={techId}
                    onChange={(e) => setTechId(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="">Select technician...</option>
                    {technicians.filter((t) => t.isActive).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.availabilityStatus})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy || !techId}
                    onClick={handleAssignTech}
                    className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                  >
                    Assign
                  </button>
                </div>
              </div>
            )}

            {(SERVICE_BOOKING_TRANSITIONS[selected.status] || []).length > 0 && (
              <div className="mt-4 space-y-2.5 rounded-xl border border-slate-200 p-4">
                <label className="block text-xs font-bold text-slate-900">Update Job Status</label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as ServiceBookingStatus)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  >
                    {(SERVICE_BOOKING_TRANSITIONS[selected.status] || [])
                      .filter((s) => (!isTech ? true : ['technician_assigned', 'scheduled', 'in_progress', 'completed'].includes(s)))
                      .map((s) => (
                        <option key={s} value={s}>
                          {SERVICE_BOOKING_STATUS_LABELS[s]}
                        </option>
                      ))}
                  </select>
                  {!isTech && (
                    <input
                      type="number"
                      min={0}
                      value={finalAmount}
                      onChange={(e) => setFinalAmount(e.target.value)}
                      placeholder="Final Amount (PKR)"
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  )}
                </div>
                {nextStatus === 'rescheduled' && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={reschedDate}
                      onChange={(e) => setReschedDate(e.target.value)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="time"
                      value={reschedTime}
                      onChange={(e) => setReschedTime(e.target.value)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                )}
                {(nextStatus === 'cancelled' || nextStatus === 'rejected') && (
                  <input
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Reason for cancellation / rejection"
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                )}
                <input
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Optional status note"
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleStatusUpdate}
                  className="w-full rounded-lg bg-teal-700 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {busy ? 'Saving...' : 'Save Status Update'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const HomeServicesCalendarPage: React.FC = () => {
  const { shopId, userRole } = useDashboard();
  const { currentUser } = useAuth();
  const isTech = userRole === 'technician';

  const [bookings, setBookings] = useState<HomeServiceBooking[]>([]);
  const [technicians, setTechnicians] = useState<HomeServiceTechnician[]>([]);
  const [techFilter, setTechFilter] = useState('');
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('week');
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shopId) return;
    setLoading(true);
    Promise.all([
      listProviderBookings(shopId, isTech ? currentUser?.uid : undefined),
      listProviderTechnicians(shopId).catch(() => []),
    ])
      .then(([bks, techs]) => {
        setBookings(bks.filter((b) => b.status !== 'cancelled' && b.status !== 'rejected'));
        setTechnicians(techs);
      })
      .finally(() => setLoading(false));
  }, [shopId, isTech, currentUser?.uid]);

  const dateKeys = useMemo(() => {
    const out: string[] = [];
    const base = new Date(Date.UTC(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate()));
    if (viewMode === 'day') {
      out.push(base.toISOString().slice(0, 10));
    } else if (viewMode === 'week') {
      const day = base.getUTCDay() || 7;
      base.setUTCDate(base.getUTCDate() - day + 1);
      for (let i = 0; i < 7; i++) {
        const d = new Date(base);
        d.setUTCDate(base.getUTCDate() + i);
        out.push(d.toISOString().slice(0, 10));
      }
    } else {
      const y = base.getUTCFullYear();
      const m = base.getUTCMonth();
      const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      for (let i = 1; i <= days; i++) {
        out.push(new Date(Date.UTC(y, m, i)).toISOString().slice(0, 10));
      }
    }
    return out;
  }, [anchorDate, viewMode]);

  const shiftDate = (dir: -1 | 1) => {
    const d = new Date(anchorDate);
    if (viewMode === 'day') d.setDate(d.getDate() + dir);
    else if (viewMode === 'week') d.setDate(d.getDate() + dir * 7);
    else d.setMonth(d.getMonth() + dir);
    setAnchorDate(d);
  };

  const visibleBookings = useMemo(
    () =>
      bookings.filter((b) => {
        if (techFilter && b.assignedTechnicianId !== techFilter) return false;
        return dateKeys.includes(b.preferredDate);
      }),
    [bookings, techFilter, dateKeys]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900">
            <CalendarIcon className="h-5 w-5 text-teal-700" />
            Service Calendar
          </h1>
          <p className="text-xs text-slate-600">
            Day, week, and month schedule with technician filtering.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex overflow-hidden rounded-lg border border-slate-200 bg-white text-xs font-semibold">
            {(['day', 'week', 'month'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`px-3 py-1.5 capitalize ${
                  viewMode === m ? 'bg-teal-700 text-white' : 'text-slate-600'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          {!isTech && (
            <select
              value={techFilter}
              onChange={(e) => setTechFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="">All Technicians</option>
              {technicians.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
            <button type="button" onClick={() => shiftDate(-1)} className="rounded p-1 hover:bg-slate-100">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 text-xs font-semibold">
              {dateKeys[0]}
              {dateKeys.length > 1 ? ` – ${dateKeys[dateKeys.length - 1]}` : ''}
            </span>
            <button type="button" onClick={() => shiftDate(1)} className="rounded p-1 hover:bg-slate-100">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[200px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
        </div>
      ) : (
        <div
          className={`grid gap-3 ${
            viewMode === 'day'
              ? 'grid-cols-1'
              : viewMode === 'week'
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7'
                : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7'
          }`}
        >
          {dateKeys.map((dk) => {
            const dayJobs = visibleBookings
              .filter((b) => b.preferredDate === dk)
              .sort((a, b) => a.preferredTime.localeCompare(b.preferredTime));
            return (
              <div
                key={dk}
                className="min-h-[120px] rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 text-xs font-bold text-slate-700">
                  <span>{dk.slice(5)}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px]">
                    {dayJobs.length}
                  </span>
                </div>
                <div className="mt-2 space-y-1.5">
                  {dayJobs.map((j) => (
                    <div
                      key={j.id}
                      className="rounded-lg border border-teal-100 bg-teal-50/70 p-2 text-[11px]"
                    >
                      <div className="font-bold text-teal-900">
                        {j.preferredTime} · {j.serviceTitle}
                      </div>
                      <div className="text-slate-600">{j.customerName}</div>
                      {j.assignedTechnicianName && (
                        <div className="text-[10px] font-medium text-teal-700">
                          {j.assignedTechnicianName}
                        </div>
                      )}
                    </div>
                  ))}
                  {dayJobs.length === 0 && (
                    <p className="text-[10px] text-slate-400">Open</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
