import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Clock,
  ExternalLink,
  Loader2,
  MessageCircle,
  Scissors,
  Sparkles,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import {
  computeBarberDashboardMetrics,
  getBarberAppointments,
  getBarberServices,
  getBarberStaff,
  updateBarberAppointmentStatus,
} from '../../services/barberService';
import {
  formatWhatsAppReminderUrl,
  getIndustryPayments,
} from '../../services/industryCommonService';
import {
  BarberAppointment,
  BarberService,
  BarberStaffProfile,
  IndustryPaymentRecord,
} from '../../types';
import { formatPKR } from '../../data/seedData';
import { useToast } from '../../components/common/Toast';

export const BarberOverviewPage: React.FC = () => {
  const { shopId, shop, publicStorePath, isReadOnly, isExpired, isSuspended, trialInfo } =
    useDashboard();
  const { showToast } = useToast();
  const canEdit = !isReadOnly && !isExpired && !isSuspended;

  const [appointments, setAppointments] = useState<BarberAppointment[]>([]);
  const [services, setServices] = useState<BarberService[]>([]);
  const [staff, setStaff] = useState<BarberStaffProfile[]>([]);
  const [payments, setPayments] = useState<IndustryPaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    if (!shopId || shop?.id !== shopId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [appts, svcs, stf, pays] = await Promise.all([
        getBarberAppointments(shopId).catch(() => []),
        getBarberServices(shopId).catch(() => []),
        getBarberStaff(shopId).catch(() => []),
        getIndustryPayments(shopId).catch(() => []),
      ]);
      setAppointments(appts);
      setServices(svcs);
      setStaff(stf);
      setPayments(pays);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [shopId, shop?.id]);

  if (loading) {
    return (
      <div className="py-20 flex justify-center items-center gap-2 text-xs text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" /> Loading Salon Dashboard...
      </div>
    );
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const metrics = computeBarberDashboardMetrics(appointments, payments, todayIso);
  const activeQueue = appointments.filter(
    (a) => a.status === 'Pending' || a.status === 'Confirmed' || a.status === 'In Chair'
  );

  const handleQuickStatus = async (
    appt: BarberAppointment,
    nextStatus: BarberAppointment['status']
  ) => {
    if (!canEdit) return;
    setBusyId(appt.id);
    try {
      await updateBarberAppointmentStatus(shopId, appt.id, nextStatus);
      showToast(`${appt.customerName} moved to ${nextStatus}.`, 'success');
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update status.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {shop?.name || 'Barber & Grooming'} — Salon Overview
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Chair queue, grooming services, barber schedules &amp; daily PKR collections.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/dashboard/barber/appointments"
            className="px-3.5 py-2 bg-[#065F46] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <CalendarCheck className="w-3.5 h-3.5" /> Appointments &amp; Walk-ins
          </Link>
          <Link
            to="/dashboard/barber/services"
            className="px-3.5 py-2 border border-slate-200 bg-white rounded-xl text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Scissors className="w-3.5 h-3.5 text-[#065F46]" /> Services Menu ({services.length})
          </Link>
          <Link
            to={publicStorePath}
            target="_blank"
            className="px-3.5 py-2 border border-slate-200 bg-white rounded-xl text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            Public Booking Page <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {trialInfo.isTrial && !trialInfo.isTrialExpired && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-emerald-900 font-semibold">
            Free Trial Active · <strong className="tabular-nums">{trialInfo.daysRemaining}</strong>{' '}
            {trialInfo.daysRemaining === 1 ? 'day' : 'days'} remaining · All salon booking &amp;
            catalog tools unlocked.
          </span>
          <Link
            to="/dashboard/subscription"
            className="px-3 py-1 bg-[#065F46] text-white rounded-lg font-bold whitespace-nowrap"
          >
            View Plans
          </Link>
        </div>
      )}

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Today&apos;s Bookings</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {metrics.todayAppointments}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Pending Queue</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1 tabular-nums">
            {metrics.pendingQueue}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">In Chair Now</p>
          <p className="text-2xl font-extrabold text-sky-700 mt-1 tabular-nums">
            {metrics.inChairCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Completed Today</p>
          <p className="text-2xl font-extrabold text-[#065F46] mt-1 tabular-nums">
            {metrics.completedToday}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Today&apos;s Revenue</p>
          <p className="text-lg font-extrabold text-slate-900 mt-1 tabular-nums">
            {formatPKR(metrics.todayRevenue)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500">Unpaid Bills</p>
          <p className="text-lg font-extrabold text-red-700 mt-1 tabular-nums">
            {formatPKR(metrics.unpaidBalance)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Live Chair & Upcoming Queue */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#065F46]" /> Upcoming &amp; Active Chair Queue
            </h3>
            <Link
              to="/dashboard/barber/appointments"
              className="text-xs font-semibold text-[#065F46]"
            >
              Manage Queue
            </Link>
          </div>
          {activeQueue.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No pending or in-chair appointments right now. Add a walk-in or share your booking link.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {activeQueue.slice(0, 6).map((appt) => (
                <div key={appt.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900">
                      {appt.customerName}{' '}
                      <span className="font-mono text-[11px] text-slate-400">
                        · {appt.appointmentDate} {appt.timeSlot}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {appt.serviceName}
                      {appt.barberName ? ` · Barber: ${appt.barberName}` : ''} ·{' '}
                      <span className="font-semibold text-slate-700 tabular-nums">
                        {formatPKR(appt.serviceFee)}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <a
                      href={formatWhatsAppReminderUrl(
                        appt.customerPhone,
                        `Assalam-o-Alaikum ${appt.customerName}, reminder for your ${appt.serviceName} appointment at ${shop?.name || 'our salon'} on ${appt.appointmentDate} at ${appt.timeSlot}.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 border border-emerald-200 bg-emerald-50 text-emerald-800 rounded-lg font-semibold inline-flex items-center gap-1"
                    >
                      <MessageCircle className="w-3 h-3" /> WhatsApp
                    </a>
                    {canEdit && appt.status !== 'In Chair' && (
                      <button
                        type="button"
                        disabled={busyId === appt.id}
                        onClick={() => handleQuickStatus(appt, 'In Chair')}
                        className="px-2.5 py-1 bg-slate-900 text-white rounded-lg font-semibold whitespace-nowrap"
                      >
                        Seat in Chair
                      </button>
                    )}
                    {canEdit && appt.status === 'In Chair' && (
                      <button
                        type="button"
                        disabled={busyId === appt.id}
                        onClick={() => handleQuickStatus(appt, 'Completed')}
                        className="px-2.5 py-1 bg-[#065F46] text-white rounded-lg font-semibold whitespace-nowrap"
                      >
                        Mark Done
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Barber Roster & Popular Services */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#065F46]" /> Active Barbers ({staff.filter((s) => s.isActive).length})
            </h3>
            <Link to="/dashboard/barber/staff" className="text-xs font-semibold text-[#065F46]">
              Manage Barbers
            </Link>
          </div>
          {staff.length === 0 ? (
            <div className="py-8 text-center space-y-2 text-xs">
              <p className="text-slate-500">
                Add barber profiles so walk-ins and online customers can pick their stylist.
              </p>
              <Link
                to="/dashboard/barber/staff"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#065F46] text-white rounded-lg font-bold"
              >
                Add First Barber
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {staff.slice(0, 6).map((b) => (
                <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900">{b.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {b.specialty} · {b.shiftTimings || '10:00 AM – 10:00 PM'}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                      b.isActive
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  >
                    {b.isActive ? 'On Duty' : 'Off'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <Link
          to="/dashboard/barber/services"
          className="bg-white border border-slate-200 rounded-2xl p-4 hover:border-[#065F46] transition flex items-center gap-3"
        >
          <Sparkles className="w-5 h-5 text-[#065F46]" />
          <div>
            <p className="font-bold text-slate-900">Grooming Services Menu</p>
            <p className="text-[11px] text-slate-500">Haircuts, fades, shaves &amp; bridal packages</p>
          </div>
        </Link>
        <Link
          to="/dashboard/barber/customers"
          className="bg-white border border-slate-200 rounded-2xl p-4 hover:border-[#065F46] transition flex items-center gap-3"
        >
          <Users className="w-5 h-5 text-[#065F46]" />
          <div>
            <p className="font-bold text-slate-900">Repeat Clients &amp; History</p>
            <p className="text-[11px] text-slate-500">Visit frequency, favorite barber &amp; spend</p>
          </div>
        </Link>
        <Link
          to="/dashboard/payments"
          className="bg-white border border-slate-200 rounded-2xl p-4 hover:border-[#065F46] transition flex items-center gap-3"
        >
          <Wallet className="w-5 h-5 text-[#065F46]" />
          <div>
            <p className="font-bold text-slate-900">Cash &amp; Wallet Collection</p>
            <p className="text-[11px] text-slate-500">Cash, EasyPaisa, JazzCash &amp; IBFT records</p>
          </div>
        </Link>
      </div>
    </div>
  );
};
