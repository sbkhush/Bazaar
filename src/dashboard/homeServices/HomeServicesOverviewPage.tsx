import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Loader2,
  QrCode,
  ShieldAlert,
  Star,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useDashboard } from '../DashboardContext';
import { useAuth } from '../../context/AuthContext';
import type {
  HomeServiceBooking,
  HomeServiceNotification,
  HomeServicePayment,
  HomeServiceProviderPublic,
  HomeServiceQuotation,
  HomeServiceReview,
  HomeServiceTechnician,
} from '../../types/homeServices';
import {
  SERVICE_BOOKING_STATUS_LABELS,
  buildServiceProviderPublicUrl,
  computeHomeServiceMetrics,
} from '../../utils/homeServicesDomain';
import {
  getServiceProviderById,
  listProviderBookings,
  listProviderNotifications,
  listProviderPayments,
  listProviderQuotations,
  listProviderReviews,
  listProviderTechnicians,
  markServiceNotificationRead,
} from '../../services/homeServicesService';

export const HomeServicesOverviewPage: React.FC = () => {
  const { shopId, shop, userRole } = useDashboard();
  const { currentUser } = useAuth();
  const isTechnicianOnly = userRole === 'technician';

  const [provider, setProvider] = useState<HomeServiceProviderPublic | null>(null);
  const [bookings, setBookings] = useState<HomeServiceBooking[]>([]);
  const [quotations, setQuotations] = useState<HomeServiceQuotation[]>([]);
  const [payments, setPayments] = useState<HomeServicePayment[]>([]);
  const [reviews, setReviews] = useState<HomeServiceReview[]>([]);
  const [technicians, setTechnicians] = useState<HomeServiceTechnician[]>([]);
  const [notifications, setNotifications] = useState<HomeServiceNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const loadData = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    setError(null);
    try {
      const assignedUid = isTechnicianOnly ? currentUser?.uid : undefined;
      const [prov, bks, notifs] = await Promise.all([
        getServiceProviderById(shopId).catch(() => null),
        listProviderBookings(shopId, assignedUid).catch(() => []),
        listProviderNotifications(shopId).catch(() => []),
      ]);
      setProvider(prov);
      setBookings(bks);
      setNotifications(notifs);
      if (!isTechnicianOnly) {
        const [qts, pays, revs, techs] = await Promise.all([
          listProviderQuotations(shopId).catch(() => []),
          listProviderPayments(shopId).catch(() => []),
          listProviderReviews(shopId, true).catch(() => []),
          listProviderTechnicians(shopId).catch(() => []),
        ]);
        setQuotations(qts);
        setPayments(pays);
        setReviews(revs);
        setTechnicians(techs);
      }
    } catch (err: any) {
      setError(err?.message || 'Could not load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, [shopId, isTechnicianOnly, currentUser?.uid]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const metrics = useMemo(
    () =>
      computeHomeServiceMetrics({
        bookings,
        quotations,
        payments,
        reviews,
        technicians,
      }),
    [bookings, quotations, payments, reviews, technicians]
  );

  const publicUrl = provider
    ? buildServiceProviderPublicUrl(provider.slug)
    : shop?.slug
      ? buildServiceProviderPublicUrl(shop.slug)
      : '';

  useEffect(() => {
    if (showQr && publicUrl) {
      QRCode.toDataURL(publicUrl, { width: 300, margin: 2 })
        .then(setQrUrl)
        .catch(() => {});
    }
  }, [showQr, publicUrl]);

  const unreadNotifs = notifications.filter((n) => !n.isRead).slice(0, 6);
  const recentBookings = bookings.slice(0, 6);

  const copyLink = async () => {
    if (!publicUrl) return;
    await navigator.clipboard.writeText(publicUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (loading) {
    return (
      <div className="flex min-h-[260px] items-center justify-center text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
        <span className="ml-2 text-sm">Loading service dashboard...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">
              {provider?.businessName || shop?.name || 'Service Provider Dashboard'}
            </h1>
            {provider?.verificationStatus === 'approved' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                <BadgeCheck className="h-3.5 w-3.5" /> Verified &amp; Live
              </span>
            ) : provider?.verificationStatus === 'suspended' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                <ShieldAlert className="h-3.5 w-3.5" /> Suspended
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                <Clock className="h-3.5 w-3.5" /> Verification Pending
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-600">
            {isTechnicianOnly
              ? 'View your assigned jobs and update work progress in real time.'
              : 'Track bookings, quotations, technician assignments, manual payment proofs, and verified reviews.'}
          </p>
        </div>

        {publicUrl && !isTechnicianOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? 'Copied!' : 'Copy Booking Link'}
            </button>
            <button
              type="button"
              onClick={() => setShowQr(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <QrCode className="h-3.5 w-3.5" />
              QR Code
            </button>
            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Open Public Page <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}
      </div>

      {!provider && !isTechnicianOnly && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-bold">Complete your public provider profile</p>
              <p className="mt-0.5">
                Set your primary category, coverage areas, and description so Super Admin can verify and list you on the marketplace.
              </p>
            </div>
          </div>
          <Link
            to="/dashboard/home-services/profile"
            className="rounded-lg bg-amber-700 px-3 py-1.5 font-bold text-white hover:bg-amber-800"
          >
            Setup Profile
          </Link>
        </div>
      )}

      {provider?.verificationStatus === 'pending' && !isTechnicianOnly && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-xs text-sky-900">
          <strong>Marketplace Review:</strong> Your provider profile is awaiting Super Admin approval. You can add services, payment methods, and technicians now — your public storefront will appear in marketplace search as soon as approved.
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">{error}</div>
      )}

      {/* 11 Real Firestore KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <KpiCard label="Total Bookings" value={metrics.totalBookings} icon={ClipboardList} tone="slate" />
        <KpiCard label="New Requests" value={metrics.newRequestsCount} icon={Bell} tone="amber" />
        <KpiCard label="Accepted / Scheduled" value={metrics.acceptedCount} icon={CheckCircle2} tone="sky" />
        <KpiCard label="Today Appointments" value={metrics.todayAppointmentsCount} icon={Calendar} tone="teal" />
        <KpiCard label="In Progress" value={metrics.inProgressCount} icon={Wrench} tone="indigo" />
        <KpiCard label="Completed Jobs" value={metrics.completedCount} icon={CheckCircle2} tone="emerald" />
        <KpiCard label="Cancelled / Rejected" value={metrics.cancelledCount + metrics.rejectedCount} icon={AlertTriangle} tone="rose" />
        {!isTechnicianOnly && (
          <>
            <KpiCard label="Pending Quotations" value={metrics.pendingQuotationsCount} icon={FileText} tone="sky" />
            <KpiCard
              label="Recorded Earnings"
              value={`Rs. ${metrics.totalRecordedEarnings.toLocaleString('en-PK')}`}
              icon={Wallet}
              tone="slate"
              sub="Completed jobs value"
            />
            <KpiCard
              label="Verified Payments"
              value={`Rs. ${metrics.verifiedReceivedPayments.toLocaleString('en-PK')}`}
              icon={Wallet}
              tone="emerald"
              sub={`${metrics.pendingVerificationCount} pending proof`}
            />
            <KpiCard
              label="Avg Rating"
              value={metrics.reviewsCount > 0 ? `${metrics.averageRating} / 5` : '—'}
              icon={Star}
              tone="amber"
              sub={`${metrics.reviewsCount} verified reviews`}
            />
            <KpiCard
              label="Active Technicians"
              value={metrics.activeTechniciansCount}
              icon={Users}
              tone="teal"
            />
          </>
        )}
      </div>

      {/* Quick Actions */}
      {!isTechnicianOnly && (
        <div className="flex flex-wrap gap-2">
          <Link
            to="/dashboard/home-services/services"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-teal-500"
          >
            + Add Service
          </Link>
          <Link
            to="/dashboard/home-services/bookings"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-teal-500"
          >
            Manage Bookings
          </Link>
          <Link
            to="/dashboard/home-services/payments"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-teal-500"
          >
            Verify Payments ({metrics.pendingVerificationCount})
          </Link>
          <Link
            to="/dashboard/home-services/technicians"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-teal-500"
          >
            + Add Technician
          </Link>
          <Link
            to="/dashboard/home-services/calendar"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-teal-500"
          >
            Open Schedule
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Recent Bookings */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Recent Service Bookings</h2>
            <Link
              to="/dashboard/home-services/bookings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentBookings.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              No service bookings yet. Share your public booking link to start receiving customer requests.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Booking</th>
                    <th className="py-2 pr-3">Customer</th>
                    <th className="py-2 pr-3">Schedule</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentBookings.map((b) => (
                    <tr key={b.id}>
                      <td className="py-2.5 pr-3">
                        <div className="font-bold text-slate-900">{b.bookingNumber}</div>
                        <div className="text-[11px] text-slate-500">{b.serviceTitle}</div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-800">{b.customerName}</div>
                        <div className="text-[11px] text-slate-500">{b.area || b.city}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {b.preferredDate}
                        <br />
                        <span className="text-[11px]">{b.preferredTime}</span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {SERVICE_BOOKING_STATUS_LABELS[b.status]}
                        </span>
                      </td>
                      <td className="py-2.5 text-right font-semibold text-slate-900">
                        Rs. {(b.finalAmount || b.estimatedPrice || 0).toLocaleString('en-PK')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Notifications */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Bell className="h-4 w-4 text-teal-700" />
            Unread Alerts ({unreadNotifs.length})
          </h2>
          {unreadNotifs.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">All caught up! No unread alerts.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {unreadNotifs.map((n) => (
                <div key={n.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="font-bold text-slate-900">{n.title}</div>
                  <p className="mt-0.5 text-slate-600">{n.message}</p>
                  <button
                    type="button"
                    onClick={async () => {
                      await markServiceNotificationRead(shopId, n.id).catch(() => {});
                      setNotifications((prev) =>
                        prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x))
                      );
                    }}
                    className="mt-1.5 text-[11px] font-semibold text-teal-700 hover:underline"
                  >
                    Mark as read
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* QR Modal */}
      {showQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-xs rounded-2xl bg-white p-6 text-center shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Booking Page QR</h3>
              <button type="button" onClick={() => setShowQr(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            {qrUrl && (
              <img
                src={qrUrl}
                alt="Booking QR"
                className="mx-auto mt-4 h-48 w-48 rounded-xl border border-slate-200 p-2"
              />
            )}
            <p className="mt-2 break-all text-[11px] text-slate-500">{publicUrl}</p>
            <button
              type="button"
              onClick={copyLink}
              className="mt-3 w-full rounded-lg bg-teal-700 py-2 text-xs font-bold text-white"
            >
              {copied ? 'Copied!' : 'Copy Booking Link'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const TONE_MAP: Record<string, string> = {
  slate: 'bg-slate-100 text-slate-700',
  amber: 'bg-amber-50 text-amber-700',
  sky: 'bg-sky-50 text-sky-700',
  teal: 'bg-teal-50 text-teal-700',
  indigo: 'bg-indigo-50 text-indigo-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  rose: 'bg-rose-50 text-rose-700',
};

const KpiCard: React.FC<{
  label: string;
  value: string | number;
  icon: React.FC<{ className?: string }>;
  tone: string;
  sub?: string;
}> = ({ label, value, icon: Icon, tone, sub }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="flex items-center justify-between">
      <span className="text-[11px] font-semibold text-slate-500">{label}</span>
      <span className={`rounded-lg p-1.5 ${TONE_MAP[tone] || TONE_MAP.slate}`}>
        <Icon className="h-3.5 w-3.5" />
      </span>
    </div>
    <div className="mt-2 text-lg font-bold text-slate-900">{value}</div>
    {sub && <div className="mt-0.5 text-[11px] text-slate-500">{sub}</div>}
  </div>
);

export default HomeServicesOverviewPage;
