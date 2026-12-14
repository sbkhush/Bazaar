import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  FileSpreadsheet,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import {
  convertServiceBookingToJobCard,
  convertServiceQuotationToJobCard,
  deleteServiceCatalogItem,
  getServiceBookings,
  getServiceCatalog,
  getServiceJobCards,
  getServiceQuotations,
  recordServiceJobPayment,
  saveServiceCatalogItem,
  saveServiceJobCard,
  saveServiceQuotation,
  SERVICE_JOB_STATUS_FLOW,
  updateServiceJobStatus,
} from '../../services/serviceRepairService';
import {
  ServiceBooking,
  ServiceCatalogItem,
  ServiceJobCard,
  ServiceJobStatus,
  ServiceQuotation,
} from '../../types';
import { formatPKR } from '../../data/seedData';
import { useLanguage } from '../../i18n';
import { useToast } from '../../components/common/Toast';

export const ServiceOverviewPage: React.FC = () => {
  const { shopId, isReadOnly } = useDashboard();
  const { t } = useLanguage();
  const [jobs, setJobs] = useState<ServiceJobCard[]>([]);
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [quotes, setQuotes] = useState<ServiceQuotation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shopId) return;
    setLoading(true);
    Promise.all([
      getServiceJobCards(shopId).catch(() => []),
      getServiceBookings(shopId).catch(() => []),
      getServiceQuotations(shopId).catch(() => []),
    ])
      .then(([j, b, q]) => {
        setJobs(j);
        setBookings(b);
        setQuotes(q);
      })
      .finally(() => setLoading(false));
  }, [shopId]);

  if (loading) {
    return (
      <div className="py-20 flex justify-center text-xs text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" /> {t('common.loading')}
      </div>
    );
  }

  const activeJobs = jobs.filter((j) => j.status !== 'Delivered' && j.status !== 'Cancelled').length;
  const readyJobs = jobs.filter((j) => j.status === 'Ready').length;
  const pendingBookings = bookings.filter((b) => b.status === 'Pending').length;
  const totalRevenue = jobs
    .filter((j) => j.status !== 'Cancelled')
    .reduce((sum, j) => sum + Number(j.paidAmount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A]">
            {t('service.title')}
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Track repair job cards, spare parts, technician assignments, quotations, and public bookings.
          </p>
        </div>
        {!isReadOnly && (
          <div className="flex flex-wrap gap-2">
            <Link
              to="/dashboard/service/catalog"
              className="px-3.5 py-2 border border-[#E2E8F0] bg-white rounded-lg text-xs font-semibold"
            >
              {t('service.catalog')}
            </Link>
            <Link
              to="/dashboard/service/quotations"
              className="px-3.5 py-2 border border-[#E2E8F0] bg-white rounded-lg text-xs font-semibold"
            >
              {t('service.quotations')}
            </Link>
            <Link
              to="/dashboard/service/jobs"
              className="px-4 py-2 bg-[#065F46] hover:bg-[#047857] text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> {t('service.newJobCard')}
            </Link>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t('service.jobCards'), value: activeJobs, sub: `${readyJobs} ready for pickup`, icon: Wrench },
          { label: t('service.bookings'), value: pendingBookings, sub: `${bookings.length} total requests`, icon: CalendarCheck },
          { label: t('service.quotations'), value: quotes.length, sub: 'Estimates & quotes', icon: FileSpreadsheet },
          { label: t('reports.revenue'), value: formatPKR(totalRevenue), sub: 'Collected payments', icon: ClipboardList },
        ].map((kpi, idx) => (
          <div key={idx} className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between text-[#475569]">
              <span className="text-[11px] font-semibold uppercase tracking-wider">{kpi.label}</span>
              <kpi.icon className="w-4 h-4 text-[#065F46]" />
            </div>
            <p className="font-display text-2xl font-extrabold text-[#0F172A] tabular-nums">{kpi.value}</p>
            <p className="text-[11px] text-[#475569]">{kpi.sub}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-[#0F172A]">{t('service.jobCards')}</h3>
          <Link to="/dashboard/service/jobs" className="text-xs font-semibold text-[#065F46] hover:underline">
            {t('common.all')}
          </Link>
        </div>
        {jobs.length === 0 ? (
          <p className="text-xs text-[#475569] py-6 text-center">{t('common.noRecords')}</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {jobs.slice(0, 6).map((j) => (
              <div key={j.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-[#0F172A] truncate">
                    {j.jobNumber} · {j.itemName} ({j.customerName})
                  </p>
                  <p className="text-[11px] text-[#475569] truncate">
                    {j.faultDescription} · {j.status}
                  </p>
                </div>
                <span className="font-bold text-[#065F46] tabular-nums shrink-0">
                  {formatPKR(j.finalAmount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const ServiceJobsPage: React.FC = () => {
  const { shopId, isReadOnly } = useDashboard();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [jobs, setJobs] = useState<ServiceJobCard[]>([]);
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [itemName, setItemName] = useState('');
  const [faultDescription, setFaultDescription] = useState('');
  const [sparePartsCost, setSparePartsCost] = useState('0');
  const [laborCharges, setLaborCharges] = useState('');
  const [warrantyDays, setWarrantyDays] = useState('30');
  const [assignedTechnician, setAssignedTechnician] = useState('');

  const loadData = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      const [j, b] = await Promise.all([
        getServiceJobCards(shopId),
        getServiceBookings(shopId),
      ]);
      setJobs(j);
      setBookings(b);
    } finally {
      setLoading(false);
    }
  }, [shopId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || isReadOnly) return;
    setSaving(true);
    try {
      await saveServiceJobCard(shopId, {
        source: 'walk_in',
        customerName,
        customerPhone,
        itemName,
        faultDescription,
        sparePartsCost: Number(sparePartsCost) || 0,
        laborCharges: Number(laborCharges) || 0,
        estimatedCost: (Number(sparePartsCost) || 0) + (Number(laborCharges) || 0),
        discount: 0,
        paidAmount: 0,
        warrantyDays: Number(warrantyDays) || undefined,
        assignedTechnician: assignedTechnician.trim() || undefined,
        status: 'Received',
      });
      setCustomerName('');
      setCustomerPhone('');
      setItemName('');
      setFaultDescription('');
      setSparePartsCost('0');
      setLaborCharges('');
      setAssignedTechnician('');
      showToast('Job Card created.', 'success');
      await loadData();
    } catch (err: any) {
      showToast(err?.message || 'Unable to create job card.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const pendingBookings = bookings.filter((b) => b.status === 'Pending');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#0F172A]">{t('service.jobCards')}</h2>
        <p className="text-xs text-[#475569]">Received → Diagnosing → Quoted → In Progress → Ready → Delivered</p>
      </div>

      {!isReadOnly && (
        <form onSubmit={handleCreateJob} className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer Name *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
            <input required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Phone (03XX-XXXXXXX) *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
            <input required value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder={`${t('service.deviceOrAsset')} *`} className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
            <input value={assignedTechnician} onChange={(e) => setAssignedTechnician(e.target.value)} placeholder={t('service.assignTechnician')} className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <input required value={faultDescription} onChange={(e) => setFaultDescription(e.target.value)} placeholder={`${t('service.faultDescription')} *`} className="sm:col-span-2 px-3 py-2 border border-[#E2E8F0] rounded-lg" />
            <input type="number" min="0" value={sparePartsCost} onChange={(e) => setSparePartsCost(e.target.value)} placeholder={t('service.sparePartsCost')} className="px-3 py-2 border border-[#E2E8F0] rounded-lg tabular-nums" />
            <input required type="number" min="0" value={laborCharges} onChange={(e) => setLaborCharges(e.target.value)} placeholder={`${t('service.laborCharges')} *`} className="px-3 py-2 border border-[#E2E8F0] rounded-lg tabular-nums" />
            <input type="number" min="0" value={warrantyDays} onChange={(e) => setWarrantyDays(e.target.value)} placeholder={t('service.warrantyDays')} className="px-3 py-2 border border-[#E2E8F0] rounded-lg tabular-nums" />
          </div>
          <button type="submit" disabled={saving} className="px-4 py-2 bg-[#065F46] hover:bg-[#047857] text-white rounded-lg font-bold disabled:opacity-50">
            {saving ? t('common.saving') : t('service.newJobCard')}
          </button>
        </form>
      )}

      {pendingBookings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2.5 text-xs">
          <p className="font-bold text-amber-950">Online Service Bookings ({pendingBookings.length} Pending)</p>
          <div className="divide-y divide-amber-200/70">
            {pendingBookings.map((b) => (
              <div key={b.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#0F172A]">
                    {b.customerName} ({b.customerPhone}) — {b.serviceName}
                  </p>
                  <p className="text-[11px] text-amber-900">
                    {b.itemOrDevice ? `${b.itemOrDevice} · ` : ''}Preferred: {b.preferredDate} {b.preferredTime || ''}
                  </p>
                </div>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={async () => {
                      await convertServiceBookingToJobCard(shopId, b.id);
                      showToast('Converted booking to Job Card.', 'success');
                      await loadData();
                    }}
                    className="px-3 py-1.5 bg-[#065F46] text-white rounded-lg font-bold"
                  >
                    Accept &amp; Open Job Card
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
        {loading ? (
          <p className="text-xs text-[#475569] py-6 text-center">{t('common.loading')}</p>
        ) : jobs.length === 0 ? (
          <p className="text-xs text-[#475569] py-6 text-center">{t('common.noRecords')}</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {jobs.map((job) => {
              const balance = Math.max(0, job.finalAmount - job.paidAmount);
              return (
                <div key={job.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-bold text-[#0F172A]">
                      {job.jobNumber} · {job.itemName} — {job.customerName} ({job.customerPhone})
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      {job.faultDescription}
                      {job.assignedTechnician ? ` · Tech: ${job.assignedTechnician}` : ''}
                      {job.warrantyDays ? ` · ${job.warrantyDays}d Warranty` : ''}
                    </p>
                    <p className="text-[11px] tabular-nums text-[#0F172A]">
                      Parts {formatPKR(job.sparePartsCost)} + Labor {formatPKR(job.laborCharges)} ={' '}
                      <strong>{formatPKR(job.finalAmount)}</strong> · Paid {formatPKR(job.paidAmount)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      disabled={isReadOnly}
                      value={job.status}
                      onChange={async (e) => {
                        await updateServiceJobStatus(shopId, job.id, e.target.value as ServiceJobStatus);
                        await loadData();
                      }}
                      className="px-2.5 py-1.5 border border-[#E2E8F0] rounded-lg bg-[#F8FAFC] font-semibold"
                    >
                      {SERVICE_JOB_STATUS_FLOW.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>

                    {!isReadOnly && balance > 0 && (
                      <button
                        type="button"
                        onClick={async () => {
                          await recordServiceJobPayment(shopId, job.id, balance, 'cash');
                          showToast('Payment collected.', 'success');
                          await loadData();
                        }}
                        className="px-3 py-1.5 bg-[#065F46] text-white rounded-lg font-semibold"
                      >
                        Collect {formatPKR(balance)}
                      </button>
                    )}
                    {balance <= 0 && job.finalAmount > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#065F46]">
                        <ShieldCheck className="w-3.5 h-3.5" /> Paid
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const ServiceQuotationsPage: React.FC = () => {
  const { shopId, isReadOnly } = useDashboard();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [quotes, setQuotes] = useState<ServiceQuotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [itemOrDevice, setItemOrDevice] = useState('');
  const [issueSummary, setIssueSummary] = useState('');
  const [partsEstimate, setPartsEstimate] = useState('0');
  const [laborEstimate, setLaborEstimate] = useState('');
  const [saving, setSaving] = useState(false);

  const loadQuotes = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      setQuotes(await getServiceQuotations(shopId));
    } finally {
      setLoading(false);
    }
  }, [shopId]);

  useEffect(() => {
    loadQuotes();
  }, [loadQuotes]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || isReadOnly) return;
    setSaving(true);
    try {
      await saveServiceQuotation(shopId, {
        customerName,
        customerPhone,
        itemOrDevice,
        issueSummary,
        partsEstimate: Number(partsEstimate) || 0,
        laborEstimate: Number(laborEstimate) || 0,
        status: 'Pending',
      });
      setCustomerName('');
      setCustomerPhone('');
      setItemOrDevice('');
      setIssueSummary('');
      setPartsEstimate('0');
      setLaborEstimate('');
      showToast('Service quotation saved.', 'success');
      await loadQuotes();
    } catch (err: any) {
      showToast(err?.message || 'Unable to create quotation.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#0F172A]">{t('service.quotations')}</h2>
        <p className="text-xs text-[#475569]">Send repair cost estimates and convert approved quotes into active Job Cards.</p>
      </div>

      {!isReadOnly && (
        <form onSubmit={handleSave} className="bg-white border border-[#E2E8F0] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer Name *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
          <input required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Phone *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
          <input required value={itemOrDevice} onChange={(e) => setItemOrDevice(e.target.value)} placeholder={`${t('service.deviceOrAsset')} *`} className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
          <input required value={issueSummary} onChange={(e) => setIssueSummary(e.target.value)} placeholder={`${t('service.faultDescription')} *`} className="sm:col-span-2 px-3 py-2 border border-[#E2E8F0] rounded-lg" />
          <div className="flex gap-2">
            <input type="number" min="0" value={partsEstimate} onChange={(e) => setPartsEstimate(e.target.value)} placeholder="Parts PKR" className="w-1/2 px-3 py-2 border border-[#E2E8F0] rounded-lg tabular-nums" />
            <input required type="number" min="0" value={laborEstimate} onChange={(e) => setLaborEstimate(e.target.value)} placeholder="Labor PKR *" className="w-1/2 px-3 py-2 border border-[#E2E8F0] rounded-lg tabular-nums" />
          </div>
          <button type="submit" disabled={saving} className="sm:col-span-3 justify-self-start px-4 py-2 bg-[#065F46] text-white rounded-lg font-bold disabled:opacity-50">
            {saving ? t('common.saving') : t('common.create')}
          </button>
        </form>
      )}

      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
        {loading ? (
          <p className="text-xs text-[#475569] py-6 text-center">{t('common.loading')}</p>
        ) : quotes.length === 0 ? (
          <p className="text-xs text-[#475569] py-6 text-center">{t('common.noRecords')}</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {quotes.map((q) => (
              <div key={q.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-[#0F172A]">{q.quoteNumber} · {q.itemOrDevice} ({q.customerName})</p>
                  <p className="text-[11px] text-[#475569]">{q.issueSummary} · Status: {q.status}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-[#065F46] tabular-nums">{formatPKR(q.totalEstimate)}</span>
                  {!isReadOnly && q.status !== 'Converted' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await convertServiceQuotationToJobCard(shopId, q.id);
                        showToast('Converted to Job Card.', 'success');
                        await loadQuotes();
                      }}
                      className="px-3 py-1.5 bg-[#0F172A] text-white rounded-lg font-semibold flex items-center gap-1"
                    >
                      Open Job Card <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {q.status === 'Converted' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#065F46]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Converted
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const ServiceCatalogPage: React.FC = () => {
  const { shopId, businessType, isReadOnly } = useDashboard();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [items, setItems] = useState<ServiceCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Repair Service');
  const [basePrice, setBasePrice] = useState('');
  const [estimatedDuration, setEstimatedDuration] = useState('1-2 Hours');
  const [warrantyDays, setWarrantyDays] = useState('15');
  const [saving, setSaving] = useState(false);

  const loadItems = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      setItems(await getServiceCatalog(shopId));
    } finally {
      setLoading(false);
    }
  }, [shopId]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || isReadOnly) return;
    setSaving(true);
    try {
      await saveServiceCatalogItem(shopId, {
        name,
        category,
        basePrice: Number(basePrice) || 0,
        estimatedDuration,
        warrantyDays: Number(warrantyDays) || undefined,
        isActive: true,
        businessType,
      });
      setName('');
      setBasePrice('');
      showToast('Service published to public booking page.', 'success');
      await loadItems();
    } catch (err: any) {
      showToast(err?.message || 'Unable to save service item.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#0F172A]">{t('service.catalog')}</h2>
        <p className="text-xs text-[#475569]">Active services are published automatically to your /service/:slug booking page.</p>
      </div>

      {!isReadOnly && (
        <form onSubmit={handleSave} className="bg-white border border-[#E2E8F0] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Service Name *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
          <input required value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
          <input required type="number" min="0" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} placeholder="Starting Fee (PKR) *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg tabular-nums" />
          <input value={estimatedDuration} onChange={(e) => setEstimatedDuration(e.target.value)} placeholder="Duration (e.g. Same Day)" className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
          <button type="submit" disabled={saving} className="px-4 py-2 bg-[#065F46] text-white rounded-lg font-bold disabled:opacity-50">
            {saving ? t('common.saving') : t('common.add')}
          </button>
        </form>
      )}

      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
        {loading ? (
          <p className="text-xs text-[#475569] py-6 text-center">{t('common.loading')}</p>
        ) : items.length === 0 ? (
          <p className="text-xs text-[#475569] py-6 text-center">{t('common.noRecords')}</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {items.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-[#0F172A]">{item.name}</p>
                  <p className="text-[11px] text-[#475569]">
                    {item.category} · {item.estimatedDuration}
                    {item.warrantyDays ? ` · ${item.warrantyDays}d warranty` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-[#065F46] tabular-nums">{formatPKR(item.basePrice)}</span>
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteServiceCatalogItem(shopId, item.id);
                        await loadItems();
                      }}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                      aria-label={t('common.delete')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
