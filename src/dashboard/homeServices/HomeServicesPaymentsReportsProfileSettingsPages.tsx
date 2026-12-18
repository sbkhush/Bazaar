import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  Eye,
  Loader2,
  Printer,
  QrCode,
  Settings,
  ShieldCheck,
  Store,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { useDashboard } from '../DashboardContext';
import { ALL_PAKISTAN_PROVINCES } from '../../data/pakistanHierarchy';
import type {
  HomeServiceBooking,
  HomeServiceCategory,
  HomeServiceManualPaymentAccount,
  HomeServicePayment,
  HomeServiceProviderPublic,
  HomeServiceQuotation,
  HomeServiceReview,
  HomeServiceSettings,
  HomeServiceTechnician,
  ServicePaymentMethod,
  ServiceProviderEntityType,
  ServiceStorefrontLayout,
} from '../../types/homeServices';
import {
  DEFAULT_HOME_SERVICE_CATEGORIES,
  DEFAULT_SERVICE_PAYMENT_TEMPLATES,
  HOME_SERVICE_WEEKDAYS,
  MANUAL_SERVICE_PAYMENT_METHODS,
  SERVICE_PAYMENT_METHOD_LABELS,
  SERVICE_PAYMENT_STATUS_LABELS,
  buildServiceProviderPublicUrl,
  computeHomeServiceMetrics,
  formatCsvCellSafe,
} from '../../utils/homeServicesDomain';
import {
  createOrUpdateServiceProviderProfile,
  defaultHomeServiceSettings,
  getHomeServiceSettings,
  getServiceProviderById,
  listHomeServiceCategories,
  listProviderBookings,
  listProviderPayments,
  listProviderQuotations,
  listProviderReviews,
  listProviderTechnicians,
  recordCashOrManualProviderPayment,
  reviewManualServicePayment,
  saveHomeServiceSettings,
} from '../../services/homeServicesService';
import {
  loadPrivateHomeServiceProofBlob,
  uploadShopImage,
} from '../../services/storageService';

export const HomeServicesPaymentsPage: React.FC = () => {
  const { shopId } = useDashboard();
  const [payments, setPayments] = useState<HomeServicePayment[]>([]);
  const [bookings, setBookings] = useState<HomeServiceBooking[]>([]);
  const [settings, setSettings] = useState<HomeServiceSettings>(() =>
    defaultHomeServiceSettings(shopId)
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Proof modal (authenticated private blob ONLY; revoked on close/unmount)
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [proofMime, setProofMime] = useState('');
  const [proofLoading, setProofLoading] = useState(false);
  const [proofPayment, setProofPayment] = useState<HomeServicePayment | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Record manual/cash payment
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [recBookingId, setRecBookingId] = useState('');
  const [recMethod, setRecMethod] = useState<ServicePaymentMethod>('cash');
  const [recAmount, setRecAmount] = useState('');
  const [recRef, setRecRef] = useState('');
  const [recNotes, setRecNotes] = useState('');

  const revokeProofUrl = useCallback(() => {
    setProofUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  useEffect(() => {
    return () => {
      if (proofUrl) URL.revokeObjectURL(proofUrl);
    };
  }, [proofUrl]);

  const load = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      const [pays, bks, setts] = await Promise.all([
        listProviderPayments(shopId),
        listProviderBookings(shopId),
        getHomeServiceSettings(shopId),
      ]);
      setPayments(pays);
      setBookings(bks);
      setSettings(setts);
    } catch (err: any) {
      setError(err?.message || 'Could not load payments.');
    } finally {
      setLoading(false);
    }
  }, [shopId]);

  useEffect(() => {
    load();
  }, [load]);

  const metrics = useMemo(
    () =>
      computeHomeServiceMetrics({
        bookings,
        quotations: [],
        payments,
        reviews: [],
        technicians: [],
      }),
    [bookings, payments]
  );

  const openPrivateProof = async (p: HomeServicePayment) => {
    revokeProofUrl();
    setProofPayment(p);
    setRejectReason('');
    setProofLoading(true);
    setError(null);
    try {
      const res = await loadPrivateHomeServiceProofBlob({
        shopId,
        storagePath: p.proofStoragePath,
        storageBackend: p.proofStorageBackend,
        proofDocId: p.proofDocId,
        fallbackMimeType: p.proofMimeType,
      });
      const objUrl = URL.createObjectURL(res.blob);
      setProofMime(res.mimeType);
      setProofUrl(objUrl);
    } catch (err: any) {
      setError(err?.message || 'Could not load private payment receipt.');
    } finally {
      setProofLoading(false);
    }
  };

  const handleDecision = async (
    p: HomeServicePayment,
    decision: 'approve' | 'reject' | 'refund'
  ) => {
    const bk = bookings.find((b) => b.id === p.bookingId);
    if (!bk) {
      setError('Linked booking not found.');
      return;
    }
    setError(null);
    try {
      await reviewManualServicePayment({
        shopId,
        payment: p,
        booking: bk,
        decision,
        reason: rejectReason || undefined,
      });
      setNotice(`Payment marked ${decision}d.`);
      revokeProofUrl();
      setProofPayment(null);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Action failed.');
    }
  };

  const updateAccountField = (
    method: Exclude<ServicePaymentMethod, 'cash'>,
    patch: Partial<HomeServiceManualPaymentAccount>
  ) => {
    setSettings((prev) => ({
      ...prev,
      manualPaymentAccounts: {
        ...prev.manualPaymentAccounts,
        [method]: {
          ...DEFAULT_SERVICE_PAYMENT_TEMPLATES[method],
          ...(prev.manualPaymentAccounts?.[method] || {}),
          ...patch,
          id: method,
          method,
        },
      },
    }));
  };

  const saveAccounts = async () => {
    setError(null);
    try {
      await saveHomeServiceSettings(shopId, {
        cashEnabled: settings.cashEnabled,
        manualPaymentAccounts: settings.manualPaymentAccounts,
      });
      setNotice('Manual payment transfer details saved and synced to your storefront.');
    } catch (err: any) {
      setError(err?.message || 'Could not save payment accounts.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900">
            <Wallet className="h-5 w-5 text-teal-700" />
            Payments &amp; Manual Verification
          </h1>
          <p className="text-xs text-slate-600">
            Cash &amp; manual JazzCash / Easypaisa / Bank transfer verification queue. Proofs remain strictly private — never public URLs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setRecBookingId(bookings[0]?.id || '');
            setRecAmount(String(bookings[0]?.finalAmount || bookings[0]?.estimatedPrice || ''));
            setShowRecordModal(true);
          }}
          className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white"
        >
          + Record Cash / Payment
        </button>
      </div>

      {notice && <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</div>}
      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
          <AlertTriangle className="h-4 w-4" />
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] text-slate-500">Recorded Earnings</div>
          <div className="mt-1 text-base font-bold text-slate-900">
            Rs. {metrics.totalRecordedEarnings.toLocaleString('en-PK')}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
          <div className="text-[11px] text-emerald-800">Verified Received</div>
          <div className="mt-1 text-base font-bold text-emerald-900">
            Rs. {metrics.verifiedReceivedPayments.toLocaleString('en-PK')}
          </div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
          <div className="text-[11px] text-amber-800">Pending Verification</div>
          <div className="mt-1 text-base font-bold text-amber-900">
            Rs. {metrics.pendingVerificationAmount.toLocaleString('en-PK')} ({metrics.pendingVerificationCount})
          </div>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4">
          <div className="text-[11px] text-rose-800">Refunded / Rejected</div>
          <div className="mt-1 text-base font-bold text-rose-900">
            Rs. {(metrics.refundedAmount + metrics.rejectedPaymentsAmount).toLocaleString('en-PK')}
          </div>
        </div>
      </div>

      {/* Verification Queue */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900">Payment Ledger &amp; Proof Queue</h2>
        {loading ? (
          <div className="py-8 text-center">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-teal-700" />
          </div>
        ) : payments.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">No payments recorded yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Booking</th>
                  <th className="py-2 pr-3">Method</th>
                  <th className="py-2 pr-3">Ref ID</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3 text-right">Amount</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-3">
                      <div className="font-bold text-slate-900">{p.bookingNumber}</div>
                      <div className="text-[11px] text-slate-500">{p.customerName}</div>
                    </td>
                    <td className="py-2.5 pr-3">{SERVICE_PAYMENT_METHOD_LABELS[p.method]}</td>
                    <td className="py-2.5 pr-3 font-mono text-[11px]">{p.transactionRef || '—'}</td>
                    <td className="py-2.5 pr-3">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold">
                        {SERVICE_PAYMENT_STATUS_LABELS[p.status]}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-right font-bold">
                      Rs. {(p.amount || 0).toLocaleString('en-PK')}
                    </td>
                    <td className="py-2.5 text-right">
                      {p.proofStoragePath ? (
                        <button
                          type="button"
                          onClick={() => openPrivateProof(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700"
                        >
                          <Eye className="h-3.5 w-3.5" /> View Proof
                        </button>
                      ) : p.status === 'paid' ? (
                        <button
                          type="button"
                          onClick={() => handleDecision(p, 'refund')}
                          className="text-[11px] font-semibold text-rose-600 hover:underline"
                        >
                          Refund
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Configure Manual Payment Transfer Accounts */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Your Manual Transfer Accounts</h2>
            <p className="text-xs text-slate-500">
              Only enabled and configured accounts appear on your customer booking checkout.
            </p>
          </div>
          <button
            type="button"
            onClick={saveAccounts}
            className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white"
          >
            Save Payment Setup
          </button>
        </div>

        <label className="mt-4 flex items-center gap-2 text-xs font-semibold text-slate-800">
          <input
            type="checkbox"
            checked={settings.cashEnabled}
            onChange={(e) => setSettings((p) => ({ ...p, cashEnabled: e.target.checked }))}
          />
          Accept Cash on Completion
        </label>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {MANUAL_SERVICE_PAYMENT_METHODS.map((method) => {
            const acc = {
              ...DEFAULT_SERVICE_PAYMENT_TEMPLATES[method],
              ...(settings.manualPaymentAccounts?.[method] || {}),
            };
            return (
              <div key={method} className="space-y-2 rounded-xl border border-slate-200 p-4 text-xs">
                <label className="flex items-center justify-between font-bold text-slate-900">
                  <span>{SERVICE_PAYMENT_METHOD_LABELS[method]}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(acc.enabled)}
                    onChange={(e) => updateAccountField(method, { enabled: e.target.checked })}
                  />
                </label>
                {method === 'bank_transfer' && (
                  <input
                    value={acc.bankName || ''}
                    onChange={(e) => updateAccountField(method, { bankName: e.target.value })}
                    placeholder="Bank Name (e.g. Meezan Bank)"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                  />
                )}
                <input
                  value={acc.accountTitle || ''}
                  onChange={(e) => updateAccountField(method, { accountTitle: e.target.value })}
                  placeholder="Account Title"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  value={acc.accountNumber || ''}
                  onChange={(e) => updateAccountField(method, { accountNumber: e.target.value })}
                  placeholder="Account / Mobile Number"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                />
                {method === 'bank_transfer' && (
                  <input
                    value={acc.iban || ''}
                    onChange={(e) => updateAccountField(method, { iban: e.target.value })}
                    placeholder="IBAN (optional)"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                  />
                )}
                <input
                  value={acc.instructions || ''}
                  onChange={(e) => updateAccountField(method, { instructions: e.target.value })}
                  placeholder="Customer instructions"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Private Proof Viewer Modal */}
      {proofPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Private Proof — {proofPayment.bookingNumber}
              </h3>
              <button
                type="button"
                onClick={() => {
                  revokeProofUrl();
                  setProofPayment(null);
                }}
              >
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="mt-2 text-xs text-slate-600">
              Ref: <strong>{proofPayment.transactionRef}</strong> · Rs. {(proofPayment.amount || 0).toLocaleString('en-PK')}
            </div>
            <div className="mt-3 flex min-h-[200px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-2">
              {proofLoading ? (
                <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
              ) : proofUrl ? (
                proofMime === 'application/pdf' ? (
                  <iframe title="Payment Proof PDF" src={proofUrl} className="h-80 w-full rounded" />
                ) : (
                  <img src={proofUrl} alt="Payment receipt proof" className="max-h-80 rounded object-contain" />
                )
              ) : (
                <span className="text-xs text-slate-400">Preview unavailable</span>
              )}
            </div>
            {proofPayment.status === 'pending_verification' && (
              <div className="mt-4 space-y-2">
                <input
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Rejection reason (required if rejecting)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleDecision(proofPayment, 'approve')}
                    className="flex-1 rounded-lg bg-emerald-700 py-2 text-xs font-bold text-white"
                  >
                    Approve &amp; Mark Paid
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision(proofPayment, 'reject')}
                    className="flex-1 rounded-lg bg-rose-600 py-2 text-xs font-bold text-white"
                  >
                    Reject Proof
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Record Cash/Manual Modal */}
      {showRecordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Record Payment</h3>
              <button type="button" onClick={() => setShowRecordModal(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const bk = bookings.find((b) => b.id === recBookingId);
                if (!bk) return;
                await recordCashOrManualProviderPayment({
                  shopId,
                  booking: bk,
                  method: recMethod,
                  amount: Number(recAmount) || 0,
                  transactionRef: recRef || undefined,
                  notes: recNotes || undefined,
                });
                setShowRecordModal(false);
                setNotice('Payment recorded and verified.');
                await load();
              }}
              className="mt-4 space-y-3"
            >
              <select
                required
                value={recBookingId}
                onChange={(e) => {
                  setRecBookingId(e.target.value);
                  const b = bookings.find((x) => x.id === e.target.value);
                  if (b) setRecAmount(String(b.finalAmount || b.estimatedPrice || ''));
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                {bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bookingNumber} — {b.customerName}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select value={recMethod} onChange={(e) => setRecMethod(e.target.value as ServicePaymentMethod)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
                  {(Object.keys(SERVICE_PAYMENT_METHOD_LABELS) as ServicePaymentMethod[]).map((m) => (
                    <option key={m} value={m}>{SERVICE_PAYMENT_METHOD_LABELS[m]}</option>
                  ))}
                </select>
                <input required type="number" min={1} value={recAmount} onChange={(e) => setRecAmount(e.target.value)} placeholder="Amount (PKR)" className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
              </div>
              <input value={recRef} onChange={(e) => setRecRef(e.target.value)} placeholder="Reference ID (optional)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
              <input value={recNotes} onChange={(e) => setRecNotes(e.target.value)} placeholder="Notes (optional)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
              <button type="submit" className="w-full rounded-lg bg-teal-700 py-2 text-xs font-bold text-white">
                Save Verified Payment
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const HomeServicesReportsPage: React.FC = () => {
  const { shopId, shop } = useDashboard();
  const [bookings, setBookings] = useState<HomeServiceBooking[]>([]);
  const [quotations, setQuotations] = useState<HomeServiceQuotation[]>([]);
  const [payments, setPayments] = useState<HomeServicePayment[]>([]);
  const [reviews, setReviews] = useState<HomeServiceReview[]>([]);
  const [technicians, setTechnicians] = useState<HomeServiceTechnician[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shopId) return;
    setLoading(true);
    Promise.all([
      listProviderBookings(shopId),
      listProviderQuotations(shopId),
      listProviderPayments(shopId),
      listProviderReviews(shopId, true),
      listProviderTechnicians(shopId),
    ])
      .then(([b, q, p, r, t]) => {
        setBookings(b);
        setQuotations(q);
        setPayments(p);
        setReviews(r);
        setTechnicians(t);
      })
      .finally(() => setLoading(false));
  }, [shopId]);

  const metrics = useMemo(
    () => computeHomeServiceMetrics({ bookings, quotations, payments, reviews, technicians }),
    [bookings, quotations, payments, reviews, technicians]
  );

  const exportCsv = () => {
    const headers = ['Booking #', 'Date', 'Customer', 'Service', 'Status', 'Payment Status', 'Final Amount (PKR)', 'Paid (PKR)'];
    const rows = bookings.map((b) =>
      [b.bookingNumber, b.preferredDate, b.customerName, b.serviceTitle, b.status, b.paymentStatus, b.finalAmount || b.estimatedPrice, b.paidAmount]
        .map(formatCsvCellSafe)
        .join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sbkhush-services-report-${shopId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = () => {
    const pdf = new jsPDF();
    pdf.setFontSize(16);
    pdf.text(`${shop?.name || 'Service Provider'} — Performance Report`, 14, 18);
    pdf.setFontSize(10);
    pdf.text(`Generated: ${new Date().toISOString().slice(0, 10)}`, 14, 25);
    pdf.text(`Total Bookings: ${metrics.totalBookings} | Completed: ${metrics.completedCount} | Cancelled: ${metrics.cancelledCount}`, 14, 34);
    pdf.text(`Recorded Earnings (Completed): Rs. ${metrics.totalRecordedEarnings.toLocaleString('en-PK')}`, 14, 41);
    pdf.text(`Verified Received Payments: Rs. ${metrics.verifiedReceivedPayments.toLocaleString('en-PK')}`, 14, 48);
    pdf.text(`Pending Proof Verification: Rs. ${metrics.pendingVerificationAmount.toLocaleString('en-PK')}`, 14, 55);
    pdf.text(`Cash Received: Rs. ${metrics.cashReceivedAmount.toLocaleString('en-PK')} | Manual Transfers: Rs. ${metrics.manualTransferReceivedAmount.toLocaleString('en-PK')}`, 14, 62);
    pdf.text(`Average Rating: ${metrics.averageRating} (${metrics.reviewsCount} verified reviews)`, 14, 69);
    pdf.save(`sbkhush-services-report-${shopId}.pdf`);
  };

  if (loading) {
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900">
            <BarChart3 className="h-5 w-5 text-teal-700" />
            Service Reports &amp; Exports
          </h1>
          <p className="text-xs text-slate-600">
            Clear separation between completed job value and verified received payments.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700">
            <Download className="h-4 w-4" /> Export CSV
          </button>
          <button type="button" onClick={exportPdf} className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white">
            <Download className="h-4 w-4" /> Export PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border bg-white p-4"><div className="text-[11px] text-slate-500">Cash Received</div><div className="mt-1 font-bold">Rs. {metrics.cashReceivedAmount.toLocaleString('en-PK')}</div></div>
        <div className="rounded-2xl border bg-white p-4"><div className="text-[11px] text-slate-500">Manual Transfers</div><div className="mt-1 font-bold">Rs. {metrics.manualTransferReceivedAmount.toLocaleString('en-PK')}</div></div>
        <div className="rounded-2xl border bg-white p-4"><div className="text-[11px] text-slate-500">Recorded Earnings</div><div className="mt-1 font-bold">Rs. {metrics.totalRecordedEarnings.toLocaleString('en-PK')}</div></div>
        <div className="rounded-2xl border bg-white p-4"><div className="text-[11px] text-slate-500">Verified Received</div><div className="mt-1 font-bold text-emerald-700">Rs. {metrics.verifiedReceivedPayments.toLocaleString('en-PK')}</div></div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900">Popular Services Breakdown</h2>
          <div className="mt-3 space-y-2 text-xs">
            {metrics.serviceBreakdown.slice(0, 8).map((s) => (
              <div key={s.serviceTitle} className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                <span className="font-medium text-slate-800">{s.serviceTitle}</span>
                <span className="text-slate-600">{s.bookings} jobs · Rs. {s.revenue.toLocaleString('en-PK')}</span>
              </div>
            ))}
            {metrics.serviceBreakdown.length === 0 && <p className="text-slate-400">No data yet.</p>}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900">Technician Performance</h2>
          <div className="mt-3 space-y-2 text-xs">
            {metrics.technicianPerformance.map((t) => (
              <div key={t.technicianId} className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                <span className="font-medium text-slate-800">{t.name}</span>
                <span className="text-slate-600">{t.completed}/{t.assigned} done · Rs. {t.revenue.toLocaleString('en-PK')}</span>
              </div>
            ))}
            {metrics.technicianPerformance.length === 0 && <p className="text-slate-400">No technician assignments yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export const HomeServicesProfilePage: React.FC = () => {
  const { shopId, shop } = useDashboard();
  const [provider, setProvider] = useState<HomeServiceProviderPublic | null>(null);
  const [categories, setCategories] = useState<HomeServiceCategory[]>(DEFAULT_HOME_SERVICE_CATEGORIES);
  const [businessName, setBusinessName] = useState(shop?.name || '');
  const [description, setDescription] = useState('');
  const [primaryCategoryId, setPrimaryCategoryId] = useState('plumber');
  const [entityType, setEntityType] = useState<ServiceProviderEntityType>('individual');
  const [province, setProvince] = useState(shop?.province || 'Punjab');
  const [city, setCity] = useState(shop?.city || 'Lahore');
  const [area, setArea] = useState('');
  const [phone, setPhone] = useState(shop?.ownerPhone || '');
  const [whatsapp, setWhatsapp] = useState(shop?.ownerPhone || '');
  const [logoUrl, setLogoUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#0f766e');
  const [layout, setLayout] = useState<ServiceStorefrontLayout>('modern');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!shopId) return;
    Promise.all([getServiceProviderById(shopId), listHomeServiceCategories(false)]).then(
      ([prov, cats]) => {
        setCategories(cats);
        if (prov) {
          setProvider(prov);
          setBusinessName(prov.businessName);
          setDescription(prov.description);
          setPrimaryCategoryId(prov.primaryCategoryId);
          setEntityType(prov.businessEntityType);
          setProvince(prov.province);
          setCity(prov.city);
          setArea(prov.area || '');
          setPhone(prov.publicPhone || '');
          setWhatsapp(prov.whatsappNumber || '');
          setLogoUrl(prov.logoUrl || '');
          setCoverUrl(prov.coverUrl || '');
          setPrimaryColor(prov.branding?.primaryColor || '#0f766e');
          setLayout(prov.branding?.layout || 'modern');
        }
      }
    );
  }, [shopId]);

  const publicUrl = buildServiceProviderPublicUrl(provider?.slug || shop?.slug || shopId);

  useEffect(() => {
    QRCode.toDataURL(publicUrl, { width: 320, margin: 2 }).then(setQrDataUrl).catch(() => {});
  }, [publicUrl]);

  const handleUpload = async (file: File, target: 'logo' | 'cover') => {
    const res = await uploadShopImage(file, { shopId, folder: 'service_provider', subPath: target });
    if (target === 'logo') setLogoUrl(res.url);
    else setCoverUrl(res.url);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const cat = categories.find((c) => c.id === primaryCategoryId) || categories[0];
      const saved = await createOrUpdateServiceProviderProfile(
        shopId,
        {
          slug: provider?.slug || shop?.slug || shopId,
          businessName: businessName.trim(),
          ownerName: shop?.ownerName || businessName.trim(),
          description: description.trim(),
          logoUrl: logoUrl || undefined,
          coverUrl: coverUrl || undefined,
          primaryCategoryId: cat.id,
          primaryCategoryName: cat.name,
          categoryIds: provider?.categoryIds?.includes(cat.id)
            ? provider.categoryIds
            : [cat.id, ...(provider?.categoryIds || [])],
          categoryNames: provider?.categoryNames?.includes(cat.name)
            ? provider.categoryNames
            : [cat.name, ...(provider?.categoryNames || [])],
          businessEntityType: entityType,
          province,
          city,
          area: area || undefined,
          coverageAreas: provider?.coverageAreas || [],
          yearsExperience: provider?.yearsExperience || 0,
          workingDays: provider?.workingDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          workingHours: provider?.workingHours || '09:00 AM - 08:00 PM',
          emergencyAvailable: provider?.emergencyAvailable || false,
          publicPhone: phone || undefined,
          whatsappNumber: whatsapp || undefined,
          isActive: provider?.isActive !== false,
          branding: { primaryColor, accentColor: '#0284c7', layout },
        },
        !provider
      );
      setProvider(saved);
      setNotice('Business profile & branding saved!');
    } finally {
      setSaving(false);
    }
  };

  const downloadQrPdf = () => {
    if (!qrDataUrl) return;
    const pdf = new jsPDF();
    pdf.setFontSize(18);
    pdf.text(businessName || 'SB Khush Service Provider', 105, 28, { align: 'center' });
    pdf.addImage(qrDataUrl, 'PNG', 55, 42, 100, 100);
    pdf.setFontSize(10);
    pdf.text('Scan to view services & book online', 105, 154, { align: 'center' });
    pdf.text(publicUrl, 105, 162, { align: 'center' });
    pdf.save(`${provider?.slug || 'provider'}-qr.pdf`);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
        <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <Store className="h-5 w-5 text-teal-700" />
          Business Profile &amp; Branding
        </h1>
        {notice && <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</div>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input required value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Business Name" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <select value={primaryCategoryId} onChange={(e) => setPrimaryCategoryId(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={province} onChange={(e) => setProvince(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            {ALL_PAKISTAN_PROVINCES.map((p) => <option key={p.slug} value={p.nameEn}>{p.nameEn}</option>)}
          </select>
          <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Main Area" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <select value={entityType} onChange={(e) => setEntityType(e.target.value as ServiceProviderEntityType)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="individual">Individual</option>
            <option value="team">Team</option>
            <option value="company">Company</option>
            <option value="agency">Agency</option>
          </select>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Public Phone" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="WhatsApp Number" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="About your business..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="flex items-center gap-2 rounded-lg border border-dashed p-3 cursor-pointer">
            <Upload className="h-4 w-4 text-teal-700" />
            <span>{logoUrl ? 'Replace Logo' : 'Upload Logo'}</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], 'logo')} />
          </label>
          <label className="flex items-center gap-2 rounded-lg border border-dashed p-3 cursor-pointer">
            <Upload className="h-4 w-4 text-teal-700" />
            <span>{coverUrl ? 'Replace Cover' : 'Upload Cover'}</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], 'cover')} />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="flex items-center gap-2">
            Brand Color
            <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="h-7 w-10 rounded" />
          </label>
          <select value={layout} onChange={(e) => setLayout(e.target.value as ServiceStorefrontLayout)} className="rounded-lg border border-slate-300 px-2.5 py-1.5">
            <option value="modern">Modern Layout</option>
            <option value="compact">Compact Layout</option>
            <option value="classic">Classic Layout</option>
          </select>
        </div>
        <button type="submit" disabled={saving} className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white">
          {saving ? 'Saving...' : 'Save Business Profile'}
        </button>
      </form>

      <aside className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm lg:col-span-4">
        <h2 className="flex items-center justify-center gap-1.5 text-sm font-bold text-slate-900">
          <QrCode className="h-4 w-4 text-teal-700" /> Booking QR Card
        </h2>
        {qrDataUrl && <img src={qrDataUrl} alt="QR Code" className="mx-auto mt-3 h-48 w-48 rounded-xl border p-2" />}
        <p className="mt-2 break-all text-[11px] text-slate-500">{publicUrl}</p>
        <div className="mt-3 flex flex-col gap-2">
          {qrDataUrl && (
            <a href={qrDataUrl} download={`${provider?.slug || 'provider'}-qr.png`} className="rounded-lg border border-slate-300 py-2 text-xs font-bold text-slate-700">
              Download PNG
            </a>
          )}
          <button type="button" onClick={downloadQrPdf} className="rounded-lg bg-teal-700 py-2 text-xs font-bold text-white">
            Download Printable PDF
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-100 py-2 text-xs font-semibold text-slate-700">
            <Printer className="h-3.5 w-3.5" /> Print
          </button>
        </div>
      </aside>
    </div>
  );
};

export const HomeServicesSettingsPage: React.FC = () => {
  const { shopId } = useDashboard();
  const [settings, setSettings] = useState<HomeServiceSettings>(() =>
    defaultHomeServiceSettings(shopId)
  );
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!shopId) return;
    getHomeServiceSettings(shopId).then(setSettings).catch(() => {});
  }, [shopId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    await saveHomeServiceSettings(shopId, settings);
    setSaving(false);
    setNotice('Operational settings saved.');
  };

  return (
    <form onSubmit={handleSave} className="max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900">
        <Settings className="h-5 w-5 text-teal-700" />
        Service Operations Settings
      </h1>
      {notice && <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800"><CheckCircle2 className="h-4 w-4" />{notice}</div>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="text-xs font-semibold text-slate-700">
          Booking Reference Prefix
          <input value={settings.bookingPrefix} onChange={(e) => setSettings((p) => ({ ...p, bookingPrefix: e.target.value.toUpperCase().slice(0, 6) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </label>
        <label className="text-xs font-semibold text-slate-700">
          Working Hours
          <input value={settings.workingHours} onChange={(e) => setSettings((p) => ({ ...p, workingHours: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </label>
      </div>

      <div>
        <div className="text-xs font-semibold text-slate-700">Working Days</div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {HOME_SERVICE_WEEKDAYS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() =>
                setSettings((p) => ({
                  ...p,
                  workingDays: p.workingDays.includes(d)
                    ? p.workingDays.filter((x) => x !== d)
                    : [...p.workingDays, d],
                }))
              }
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                settings.workingDays.includes(d) ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
        <input type="checkbox" checked={settings.emergencyAvailable} onChange={(e) => setSettings((p) => ({ ...p, emergencyAvailable: e.target.checked }))} />
        Accept emergency / urgent service bookings
      </label>

      <label className="block text-xs font-semibold text-slate-700">
        WhatsApp Click-to-Chat Number
        <input value={settings.whatsappContactNumber || ''} onChange={(e) => setSettings((p) => ({ ...p, whatsappContactNumber: e.target.value }))} placeholder="03001234567" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
      </label>

      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
        <div className="flex items-center gap-1.5 font-bold">
          <ShieldCheck className="h-4 w-4 text-amber-700" />
          WhatsApp Cloud API Automated Messaging: <span className="rounded bg-amber-200 px-2 py-0.5 text-[10px] uppercase">Not Connected</span>
        </div>
        <p className="mt-1 text-[11px] text-amber-800">
          Direct WhatsApp click-to-chat buttons work everywhere on the free plan. Automated Cloud API messages require Blaze plan server credentials and remain inactive until configured.
        </p>
      </div>

      <button type="submit" disabled={saving} className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white">
        {saving ? 'Saving...' : 'Save Settings'}
      </button>
    </form>
  );
};
