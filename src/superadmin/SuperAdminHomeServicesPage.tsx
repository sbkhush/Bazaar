import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import {
  Wrench,
  ShieldCheck,
  ShieldAlert,
  Star,
  MapPin,
  Flag,
  Settings,
  Layers,
  Search,
  CheckCircle2,
  XCircle,
  Ban,
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  Loader2,
  RefreshCw,
  X,
  Save,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { db } from '../firebase/config';
import type {
  HomeServiceAdminConfig,
  HomeServiceCategory,
  HomeServiceCustomLocation,
  HomeServiceMarketplaceReport,
  HomeServiceMarketplaceSettings,
  HomeServiceProviderPublic,
  HomeServiceTierLimits,
  ServiceProviderVerificationStatus,
} from '../types/homeServices';
import {
  adminListAllServiceProviders,
  adminListMarketplaceReports,
  adminResolveMarketplaceReport,
  adminUpdateServiceProviderModeration,
  deleteCustomServiceLocation,
  deleteHomeServiceCategory,
  getHomeServiceMarketplaceSettings,
  listCustomServiceLocations,
  listHomeServiceCategories,
  saveCustomServiceLocation,
  saveHomeServiceCategory,
  saveHomeServiceMarketplaceSettings,
  seedDefaultHomeServiceCategories,
} from '../services/homeServicesService';
import { DEFAULT_HOME_SERVICE_MARKETPLACE_SETTINGS } from '../utils/homeServicesDomain';
import { ALL_PAKISTAN_PROVINCES } from '../data/pakistanHierarchy';

type TabKey = 'overview' | 'providers' | 'categories' | 'locations' | 'reports' | 'settings';

const STATUS_BADGES: Record<ServiceProviderVerificationStatus, string> = {
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  suspended: 'bg-slate-100 text-slate-700 border-slate-300',
};

const TIER_KEYS: Array<keyof HomeServiceMarketplaceSettings['defaultLimits']> = [
  'free',
  'basic',
  'professional',
  'business',
];

const TIER_LABELS: Record<keyof HomeServiceMarketplaceSettings['defaultLimits'], string> = {
  free: 'Free Tier',
  basic: 'Basic Plan',
  professional: 'Professional Plan',
  business: 'Business Plan',
};

const emptyCategoryForm = {
  id: undefined as string | undefined,
  name: '',
  nameUr: '',
  slug: '',
  description: '',
  iconKey: 'wrench',
  suggestedServicesText: '',
  order: 50,
  isActive: true,
};

const emptyLocationForm = {
  id: undefined as string | undefined,
  province: 'Punjab',
  district: '',
  city: '',
  area: '',
  locality: '',
  housingSociety: '',
  isActive: true,
};

export const SuperAdminHomeServicesPage: React.FC = () => {
  const [tab, setTab] = useState<TabKey>('overview');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [providers, setProviders] = useState<HomeServiceProviderPublic[]>([]);
  const [categories, setCategories] = useState<HomeServiceCategory[]>([]);
  const [locations, setLocations] = useState<HomeServiceCustomLocation[]>([]);
  const [reports, setReports] = useState<HomeServiceMarketplaceReport[]>([]);
  const [settings, setSettings] = useState<HomeServiceMarketplaceSettings>(
    DEFAULT_HOME_SERVICE_MARKETPLACE_SETTINGS
  );

  // Filters
  const [providerSearch, setProviderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ServiceProviderVerificationStatus>('all');
  const [reportFilter, setReportFilter] = useState<'all' | 'open' | 'resolved' | 'dismissed'>('open');

  // Category modal / form
  const [catForm, setCatForm] = useState(emptyCategoryForm);
  const [catModalOpen, setCatModalOpen] = useState(false);

  // Location modal / form
  const [locForm, setLocForm] = useState(emptyLocationForm);
  const [locModalOpen, setLocModalOpen] = useState(false);

  // Provider Limits Modal
  const [limitsProvider, setLimitsProvider] = useState<HomeServiceProviderPublic | null>(null);
  const [limitsForm, setLimitsForm] = useState<HomeServiceAdminConfig>({
    enabled: true,
    verified: false,
    featured: false,
    maxServices: 20,
    maxTechnicians: 10,
    maxBookingsPerMonth: 300,
    maxServiceAreas: 15,
    quotationsEnabled: true,
    calendarEnabled: true,
    advancedReportsEnabled: true,
    customBrandingEnabled: true,
  });
  const [limitsLoading, setLimitsLoading] = useState(false);

  // Rejection / moderation note modal
  const [noteModal, setNoteModal] = useState<{
    provider: HomeServiceProviderPublic;
    targetStatus: 'rejected' | 'suspended';
    note: string;
  } | null>(null);

  // Report resolution modal
  const [reportModal, setReportModal] = useState<{
    report: HomeServiceMarketplaceReport;
    status: 'resolved' | 'dismissed';
    note: string;
    hideReview: boolean;
  } | null>(null);

  const showSuccess = (text: string) => {
    setBanner({ type: 'success', text });
  };

  const showError = (err: unknown, fallback = 'Operation failed. Please try again.') => {
    const msg = err instanceof Error ? err.message : fallback;
    setBanner({ type: 'error', text: msg });
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [provs, cats, locs, reps, sets] = await Promise.all([
        adminListAllServiceProviders().catch(() => []),
        listHomeServiceCategories(true).catch(() => []),
        listCustomServiceLocations(true).catch(() => []),
        adminListMarketplaceReports().catch(() => []),
        getHomeServiceMarketplaceSettings(),
      ]);
      setProviders(provs);
      setCategories(cats);
      setLocations(locs);
      setReports(reps);
      setSettings(sets);
    } catch (err) {
      showError(err, 'Failed to load marketplace administration data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const stats = useMemo(() => {
    const verified = providers.filter((p) => p.verificationStatus === 'approved').length;
    const pending = providers.filter((p) => p.verificationStatus === 'pending').length;
    const suspended = providers.filter((p) => p.verificationStatus === 'suspended').length;
    const featured = providers.filter((p) => p.isFeatured).length;
    const openReports = reports.filter((r) => r.status === 'open').length;
    const activeCats = categories.filter((c) => c.isActive).length;
    return {
      total: providers.length,
      verified,
      pending,
      suspended,
      featured,
      activeCats,
      totalCats: categories.length,
      openReports,
      locations: locations.length,
    };
  }, [providers, categories, reports, locations]);

  const filteredProviders = useMemo(() => {
    const q = providerSearch.trim().toLowerCase();
    return providers.filter((p) => {
      if (statusFilter !== 'all' && p.verificationStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        p.businessName.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.province.toLowerCase().includes(q) ||
        p.primaryCategoryName.toLowerCase().includes(q)
      );
    });
  }, [providers, providerSearch, statusFilter]);

  const filteredReports = useMemo(() => {
    if (reportFilter === 'all') return reports;
    return reports.filter((r) => r.status === reportFilter);
  }, [reports, reportFilter]);

  const handleQuickModeration = async (
    provider: HomeServiceProviderPublic,
    patch: {
      verificationStatus?: ServiceProviderVerificationStatus;
      verificationNote?: string;
      isActive?: boolean;
      isFeatured?: boolean;
    },
    successMsg: string
  ) => {
    setBusyId(provider.shopId);
    setBanner(null);
    try {
      await adminUpdateServiceProviderModeration({
        shopId: provider.shopId,
        ...patch,
      });
      setProviders((prev) =>
        prev.map((p) =>
          p.shopId === provider.shopId
            ? {
                ...p,
                ...(patch.verificationStatus !== undefined
                  ? { verificationStatus: patch.verificationStatus }
                  : {}),
                ...(patch.verificationNote !== undefined
                  ? { verificationNote: patch.verificationNote }
                  : {}),
                ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
                ...(patch.isFeatured !== undefined ? { isFeatured: patch.isFeatured } : {}),
              }
            : p
        )
      );
      showSuccess(successMsg);
    } catch (err) {
      showError(err);
    } finally {
      setBusyId(null);
    }
  };

  const openLimitsModal = async (provider: HomeServiceProviderPublic) => {
    setLimitsProvider(provider);
    setLimitsLoading(true);
    setBanner(null);
    try {
      const shopSnap = await getDoc(doc(db, 'shops', provider.shopId));
      const existing = shopSnap.exists()
        ? (shopSnap.data()?.homeServicesConfig as HomeServiceAdminConfig | undefined)
        : undefined;
      setLimitsForm({
        enabled: existing?.enabled ?? provider.isActive,
        verified: existing?.verified ?? provider.verificationStatus === 'approved',
        featured: existing?.featured ?? provider.isFeatured,
        maxServices: existing?.maxServices ?? settings.defaultLimits.basic.maxServices,
        maxTechnicians: existing?.maxTechnicians ?? settings.defaultLimits.basic.maxTechnicians,
        maxBookingsPerMonth:
          existing?.maxBookingsPerMonth ?? settings.defaultLimits.basic.maxBookingsPerMonth,
        maxServiceAreas: existing?.maxServiceAreas ?? settings.defaultLimits.basic.maxServiceAreas,
        quotationsEnabled:
          existing?.quotationsEnabled ?? settings.defaultLimits.basic.quotationsEnabled,
        calendarEnabled: existing?.calendarEnabled ?? settings.defaultLimits.basic.calendarEnabled,
        advancedReportsEnabled:
          existing?.advancedReportsEnabled ?? settings.defaultLimits.basic.advancedReportsEnabled,
        customBrandingEnabled:
          existing?.customBrandingEnabled ?? settings.defaultLimits.basic.customBrandingEnabled,
      });
    } catch (err) {
      showError(err, 'Could not load existing provider overrides. Showing default limits.');
    } finally {
      setLimitsLoading(false);
    }
  };

  const handleSaveLimits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!limitsProvider) return;
    setBusyId(limitsProvider.shopId);
    setBanner(null);
    try {
      await adminUpdateServiceProviderModeration({
        shopId: limitsProvider.shopId,
        isFeatured: limitsForm.featured,
        isActive: limitsForm.enabled,
        adminConfig: limitsForm,
      });
      setProviders((prev) =>
        prev.map((p) =>
          p.shopId === limitsProvider.shopId
            ? {
                ...p,
                isFeatured: Boolean(limitsForm.featured),
                isActive: Boolean(limitsForm.enabled),
              }
            : p
        )
      );
      setLimitsProvider(null);
      showSuccess(`Updated custom limits and feature toggles for ${limitsProvider.businessName}.`);
    } catch (err) {
      showError(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleSeedCategories = async () => {
    setBusyId('seed_cats');
    setBanner(null);
    try {
      const count = await seedDefaultHomeServiceCategories();
      const updated = await listHomeServiceCategories(true);
      setCategories(updated);
      showSuccess(`Seeded ${count} default Pakistan home service categories into Firestore.`);
    } catch (err) {
      showError(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm.name.trim()) {
      showError(new Error('Category name is required.'));
      return;
    }
    setBusyId('save_cat');
    setBanner(null);
    try {
      const suggestedServices = catForm.suggestedServicesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await saveHomeServiceCategory({
        id: catForm.id,
        slug: catForm.slug || undefined,
        name: catForm.name,
        nameUr: catForm.nameUr || undefined,
        description: catForm.description || undefined,
        iconKey: catForm.iconKey || 'wrench',
        suggestedServices,
        order: Number(catForm.order) || 100,
        isActive: catForm.isActive,
      });
      const updated = await listHomeServiceCategories(true);
      setCategories(updated);
      setCatModalOpen(false);
      setCatForm(emptyCategoryForm);
      showSuccess(catForm.id ? 'Category updated successfully.' : 'New category created successfully.');
    } catch (err) {
      showError(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCategory = async (cat: HomeServiceCategory) => {
    setBusyId(cat.id);
    setBanner(null);
    try {
      await deleteHomeServiceCategory(cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      showSuccess(`Deleted category "${cat.name}".`);
    } catch (err) {
      showError(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locForm.province.trim() || !locForm.city.trim()) {
      showError(new Error('Province and City are required.'));
      return;
    }
    setBusyId('save_loc');
    setBanner(null);
    try {
      await saveCustomServiceLocation({
        id: locForm.id,
        province: locForm.province,
        district: locForm.district || undefined,
        city: locForm.city,
        area: locForm.area || undefined,
        locality: locForm.locality || undefined,
        housingSociety: locForm.housingSociety || undefined,
        isActive: locForm.isActive,
      });
      const updated = await listCustomServiceLocations(true);
      setLocations(updated);
      setLocModalOpen(false);
      setLocForm(emptyLocationForm);
      showSuccess(locForm.id ? 'Custom location updated.' : 'Custom location added.');
    } catch (err) {
      showError(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteLocation = async (loc: HomeServiceCustomLocation) => {
    setBusyId(loc.id);
    setBanner(null);
    try {
      await deleteCustomServiceLocation(loc.id);
      setLocations((prev) => prev.filter((l) => l.id !== loc.id));
      showSuccess(`Removed location ${loc.area ? `${loc.area}, ` : ''}${loc.city}.`);
    } catch (err) {
      showError(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('save_settings');
    setBanner(null);
    try {
      const saved = await saveHomeServiceMarketplaceSettings({
        enabled: settings.enabled,
        requireVerificationForPublic: settings.requireVerificationForPublic,
        allowGuestBookings: settings.allowGuestBookings,
        featuredProviderIds: settings.featuredProviderIds || [],
        defaultLimits: settings.defaultLimits,
      });
      setSettings(saved);
      showSuccess('Global marketplace settings and default tier limits saved.');
    } catch (err) {
      showError(err);
    } finally {
      setBusyId(null);
    }
  };

  const updateTierLimit = <K extends keyof HomeServiceTierLimits>(
    tier: keyof HomeServiceMarketplaceSettings['defaultLimits'],
    key: K,
    value: HomeServiceTierLimits[K]
  ) => {
    setSettings((prev) => ({
      ...prev,
      defaultLimits: {
        ...prev.defaultLimits,
        [tier]: {
          ...prev.defaultLimits[tier],
          [key]: value,
        },
      },
    }));
  };

  const handleSubmitNoteModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteModal) return;
    await handleQuickModeration(
      noteModal.provider,
      {
        verificationStatus: noteModal.targetStatus,
        verificationNote: noteModal.note.trim() || undefined,
        ...(noteModal.targetStatus === 'suspended' ? { isActive: false } : {}),
      },
      `${noteModal.provider.businessName} marked as ${noteModal.targetStatus}.`
    );
    setNoteModal(null);
  };

  const handleSubmitReportModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportModal) return;
    setBusyId(reportModal.report.id);
    setBanner(null);
    try {
      await adminResolveMarketplaceReport({
        reportId: reportModal.report.id,
        status: reportModal.status,
        adminNote: reportModal.note.trim() || undefined,
        hideReview:
          reportModal.hideReview && reportModal.report.targetType === 'review'
            ? {
                shopId: reportModal.report.shopId,
                reviewId: reportModal.report.targetId,
              }
            : undefined,
      });
      setReports((prev) =>
        prev.map((r) =>
          r.id === reportModal.report.id
            ? { ...r, status: reportModal.status, adminNote: reportModal.note.trim() || undefined }
            : r
        )
      );
      showSuccess(`Report marked ${reportModal.status}${reportModal.hideReview ? ' and review hidden' : ''}.`);
      setReportModal(null);
    } catch (err) {
      showError(err);
    } finally {
      setBusyId(null);
    }
  };

  const tabs: Array<{ key: TabKey; label: string; icon: React.ComponentType<any>; badge?: number }> = [
    { key: 'overview', label: 'Overview', icon: Wrench },
    { key: 'providers', label: 'Providers', icon: ShieldCheck, badge: stats.pending || undefined },
    { key: 'categories', label: 'Categories', icon: Layers },
    { key: 'locations', label: 'Locations', icon: MapPin },
    { key: 'reports', label: 'Reports', icon: Flag, badge: stats.openReports || undefined },
    { key: 'settings', label: 'Marketplace Settings', icon: Settings },
  ];

  const provinceNames = useMemo(() => ALL_PAKISTAN_PROVINCES.map((p) => p.nameEn), []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Wrench className="w-6 h-6 text-[#065F46]" />
            Home &amp; Professional Services Marketplace
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Verify providers, manage nationwide categories &amp; locations, moderate reports, and configure tier limits.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/services"
            target="_blank"
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
          >
            Open Public Marketplace <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {banner && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span className="flex items-center gap-2">
            {banner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            {banner.text}
          </span>
          <button type="button" onClick={() => setBanner(null)} className="opacity-70 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-2.5 rounded-t-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-2 transition border-b-2 ${
              tab === t.key
                ? 'border-[#065F46] text-[#065F46] bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
            {t.badge !== undefined && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] leading-none font-bold">
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-20 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" />
          Loading marketplace administration data...
        </div>
      ) : (
        <>
          {/* ======================== OVERVIEW TAB ======================== */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Providers', value: stats.total, sub: `${stats.featured} featured`, color: 'text-slate-900' },
                  { label: 'Verified Providers', value: stats.verified, sub: `${stats.total ? Math.round((stats.verified / stats.total) * 100) : 0}% of total`, color: 'text-emerald-700' },
                  { label: 'Pending Approval', value: stats.pending, sub: 'Awaiting review', color: 'text-amber-700' },
                  { label: 'Suspended', value: stats.suspended, sub: 'Hidden from directory', color: 'text-rose-700' },
                  { label: 'Featured', value: stats.featured, sub: 'Boosted on /services', color: 'text-indigo-700' },
                  { label: 'Categories', value: stats.totalCats, sub: `${stats.activeCats} active`, color: 'text-slate-900' },
                  { label: 'Custom Locations', value: stats.locations, sub: 'Added beyond base list', color: 'text-slate-900' },
                  { label: 'Open Reports', value: stats.openReports, sub: `${reports.length} total reports`, color: stats.openReports > 0 ? 'text-rose-700' : 'text-emerald-700' },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      {kpi.label}
                    </p>
                    <p className={`text-2xl font-black tabular-nums ${kpi.color}`}>{kpi.value}</p>
                    <p className="text-[11px] text-slate-500">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">Pending Provider Approvals</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('pending');
                        setTab('providers');
                      }}
                      className="text-xs font-semibold text-[#065F46] hover:underline"
                    >
                      Review all
                    </button>
                  </div>
                  {providers.filter((p) => p.verificationStatus === 'pending').length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      No providers are waiting for verification right now.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 text-xs">
                      {providers
                        .filter((p) => p.verificationStatus === 'pending')
                        .slice(0, 5)
                        .map((p) => (
                          <div key={p.shopId} className="py-3 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate">{p.businessName}</p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {p.primaryCategoryName} · {p.city}, {p.province}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={busyId === p.shopId}
                              onClick={() =>
                                handleQuickModeration(
                                  p,
                                  { verificationStatus: 'approved', isActive: true },
                                  `Approved ${p.businessName}.`
                                )
                              }
                              className="px-3 py-1.5 rounded-lg bg-[#065F46] hover:bg-emerald-800 text-white font-semibold shrink-0 disabled:opacity-60"
                            >
                              Approve
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">Quick Setup Actions</h3>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <button
                      type="button"
                      disabled={busyId === 'seed_cats'}
                      onClick={handleSeedCategories}
                      className="w-full p-3 rounded-xl border border-slate-200 hover:border-[#065F46] bg-slate-50 flex items-center justify-between gap-2 text-left transition disabled:opacity-60"
                    >
                      <span className="flex items-center gap-2.5">
                        <Sparkles className="w-4 h-4 text-[#065F46]" />
                        <span>
                          <span className="font-bold text-slate-900 block">
                            Seed 25 Default Pakistan Categories
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Creates/updates Electrician, Plumber, AC Repair, Solar, Cleaning &amp; more.
                          </span>
                        </span>
                      </span>
                      {busyId === 'seed_cats' && <Loader2 className="w-4 h-4 animate-spin text-[#065F46]" />}
                    </button>
                    <div className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900">Marketplace Public Status</p>
                        <p className="text-[11px] text-slate-500">
                          {settings.enabled ? 'Enabled nationwide' : 'Currently disabled'} ·{' '}
                          {settings.requireVerificationForPublic
                            ? 'Verification required to list publicly'
                            : 'Auto-listed without verification'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('settings')}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700 shrink-0"
                      >
                        Configure
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================== PROVIDERS TAB ======================== */}
          {tab === 'providers' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={providerSearch}
                    onChange={(e) => setProviderSearch(e.target.value)}
                    placeholder="Search provider name, owner, city, or category..."
                    className="w-full ps-9 pe-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:border-[#065F46]"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white font-semibold text-slate-700"
                >
                  <option value="all">All Statuses ({providers.length})</option>
                  <option value="pending">Pending ({stats.pending})</option>
                  <option value="approved">Approved ({stats.verified})</option>
                  <option value="rejected">Rejected</option>
                  <option value="suspended">Suspended ({stats.suspended})</option>
                </select>
              </div>

              {filteredProviders.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-500">
                  No service providers match your current filter.
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Provider</th>
                          <th className="px-4 py-3">Category &amp; Type</th>
                          <th className="px-4 py-3">Location</th>
                          <th className="px-4 py-3">Stats</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredProviders.map((p) => {
                          const isBusy = busyId === p.shopId;
                          return (
                            <tr key={p.shopId} className="hover:bg-slate-50/70">
                              <td className="px-4 py-3 min-w-[200px]">
                                <div className="flex items-center gap-2.5">
                                  {p.logoUrl ? (
                                    <img
                                      src={p.logoUrl}
                                      alt={p.businessName}
                                      className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                                    />
                                  ) : (
                                    <div className="w-9 h-9 rounded-lg bg-emerald-50 text-[#065F46] font-bold flex items-center justify-center shrink-0">
                                      {p.businessName.charAt(0).toUpperCase()}
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <p className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                                      {p.businessName}
                                      {p.isFeatured && (
                                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                                      )}
                                    </p>
                                    <p className="text-[11px] text-slate-500 truncate">
                                      {p.ownerName} · /{p.slug}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-semibold text-slate-800">{p.primaryCategoryName}</p>
                                <p className="text-[11px] text-slate-500 capitalize">{p.businessEntityType}</p>
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-medium text-slate-800">{p.city}</p>
                                <p className="text-[11px] text-slate-500">{p.province}</p>
                              </td>
                              <td className="px-4 py-3 tabular-nums">
                                <p className="font-semibold text-slate-800">
                                  {p.servicesCount} services · {p.completedJobsCount} jobs
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  Rating {p.ratingAvg ? p.ratingAvg.toFixed(1) : '—'} ({p.ratingCount})
                                </p>
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-semibold capitalize ${
                                    STATUS_BADGES[p.verificationStatus]
                                  }`}
                                >
                                  {p.verificationStatus}
                                </span>
                                {!p.isActive && (
                                  <span className="block text-[10px] text-rose-600 font-semibold mt-1">
                                    Inactive
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap justify-end gap-1.5">
                                  {p.verificationStatus !== 'approved' && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        handleQuickModeration(
                                          p,
                                          { verificationStatus: 'approved', isActive: true },
                                          `Approved ${p.businessName}.`
                                        )
                                      }
                                      className="px-2.5 py-1.5 rounded-lg bg-[#065F46] hover:bg-emerald-800 text-white font-semibold disabled:opacity-60 inline-flex items-center gap-1"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                                    </button>
                                  )}
                                  {p.verificationStatus === 'pending' && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        setNoteModal({ provider: p, targetStatus: 'rejected', note: '' })
                                      }
                                      className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold disabled:opacity-60 inline-flex items-center gap-1"
                                    >
                                      <XCircle className="w-3.5 h-3.5" /> Reject
                                    </button>
                                  )}
                                  {p.verificationStatus !== 'suspended' ? (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        setNoteModal({ provider: p, targetStatus: 'suspended', note: '' })
                                      }
                                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold disabled:opacity-60 inline-flex items-center gap-1"
                                    >
                                      <Ban className="w-3.5 h-3.5" /> Suspend
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        handleQuickModeration(
                                          p,
                                          { verificationStatus: 'approved', isActive: true },
                                          `Reactivated ${p.businessName}.`
                                        )
                                      }
                                      className="px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold disabled:opacity-60"
                                    >
                                      Reactivate
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      handleQuickModeration(
                                        p,
                                        { isFeatured: !p.isFeatured },
                                        p.isFeatured
                                          ? `Removed ${p.businessName} from featured.`
                                          : `Featured ${p.businessName} on the marketplace.`
                                      )
                                    }
                                    className={`px-2.5 py-1.5 rounded-lg border font-semibold disabled:opacity-60 inline-flex items-center gap-1 ${
                                      p.isFeatured
                                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                    }`}
                                    title="Toggle Featured"
                                  >
                                    <Star className="w-3.5 h-3.5" />
                                    {p.isFeatured ? 'Featured' : 'Feature'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openLimitsModal(p)}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold"
                                  >
                                    Limits
                                  </button>
                                  <Link
                                    to={`/service-provider/${p.slug}`}
                                    target="_blank"
                                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                                    title="View Public Storefront"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </Link>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ======================== CATEGORIES TAB ======================== */}
          {tab === 'categories' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600">
                  Manage dynamic service categories shown on <code className="font-mono">/services</code> and provider onboarding.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyId === 'seed_cats'}
                    onClick={handleSeedCategories}
                    className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {busyId === 'seed_cats' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    Seed 25 Default Pakistan Categories
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCatForm({ ...emptyCategoryForm, order: categories.length + 1 });
                      setCatModalOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#065F46] hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Category
                  </button>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Order</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Slug</th>
                        <th className="px-4 py-3">Suggested Services</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {categories.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 tabular-nums text-slate-600">{c.order}</td>
                          <td className="px-4 py-3">
                            <p className="font-bold text-slate-900">{c.name}</p>
                            {c.nameUr && <p className="text-[11px] text-slate-500">{c.nameUr}</p>}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-slate-600">{c.slug}</td>
                          <td className="px-4 py-3 max-w-xs truncate text-slate-600">
                            {(c.suggestedServices || []).join(', ') || '—'}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                c.isActive
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {c.isActive ? 'Active' : 'Hidden'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setCatForm({
                                    id: c.id,
                                    name: c.name,
                                    nameUr: c.nameUr || '',
                                    slug: c.slug,
                                    description: c.description || '',
                                    iconKey: c.iconKey || 'wrench',
                                    suggestedServicesText: (c.suggestedServices || []).join(', '),
                                    order: c.order,
                                    isActive: c.isActive,
                                  });
                                  setCatModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                                title="Edit Category"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={busyId === c.id}
                                onClick={() => handleDeleteCategory(c)}
                                className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-700 disabled:opacity-60"
                                title="Delete Category"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================== LOCATIONS TAB ======================== */}
          {tab === 'locations' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600">
                  Extend the built-in Pakistan hierarchy with custom cities, districts, areas, or housing societies.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setLocForm(emptyLocationForm);
                    setLocModalOpen(true);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#065F46] hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Custom Location
                </button>
              </div>

              {locations.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-500">
                  No custom locations added yet. Built-in Pakistan provinces and cities remain available automatically.
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Province</th>
                          <th className="px-4 py-3">District</th>
                          <th className="px-4 py-3">City</th>
                          <th className="px-4 py-3">Area / Society</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {locations.map((loc) => (
                          <tr key={loc.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 font-medium text-slate-800">{loc.province}</td>
                            <td className="px-4 py-3 text-slate-600">{loc.district || '—'}</td>
                            <td className="px-4 py-3 font-bold text-slate-900">{loc.city}</td>
                            <td className="px-4 py-3 text-slate-600">
                              {[loc.housingSociety, loc.locality, loc.area].filter(Boolean).join(', ') || '—'}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                  loc.isActive
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                {loc.isActive ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLocForm({
                                      id: loc.id,
                                      province: loc.province,
                                      district: loc.district || '',
                                      city: loc.city,
                                      area: loc.area || '',
                                      locality: loc.locality || '',
                                      housingSociety: loc.housingSociety || '',
                                      isActive: loc.isActive,
                                    });
                                    setLocModalOpen(true);
                                  }}
                                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === loc.id}
                                  onClick={() => handleDeleteLocation(loc)}
                                  className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-700 disabled:opacity-60"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ======================== REPORTS TAB ======================== */}
          {tab === 'reports' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600">
                  Review customer-reported providers, services, or reviews.
                </p>
                <select
                  value={reportFilter}
                  onChange={(e) => setReportFilter(e.target.value as any)}
                  className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white font-semibold text-slate-700"
                >
                  <option value="open">Open ({stats.openReports})</option>
                  <option value="resolved">Resolved</option>
                  <option value="dismissed">Dismissed</option>
                  <option value="all">All ({reports.length})</option>
                </select>
              </div>

              {filteredReports.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-500">
                  No reports in this queue.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredReports.map((r) => (
                    <div
                      key={r.id}
                      className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                            {r.targetType}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full border font-semibold capitalize text-[10px] ${
                              r.status === 'open'
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : r.status === 'resolved'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {r.status}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {new Date(r.createdAt).toLocaleString('en-PK')}
                          </span>
                        </div>
                        <p className="font-bold text-slate-900">{r.targetName}</p>
                        <p className="text-slate-700 leading-relaxed">{r.reason}</p>
                        {(r.reporterName || r.reporterContact) && (
                          <p className="text-[11px] text-slate-500">
                            Reported by: {r.reporterName || 'Anonymous'}
                            {r.reporterContact ? ` · ${r.reporterContact}` : ''}
                          </p>
                        )}
                        {r.adminNote && (
                          <p className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-100 rounded-lg px-2.5 py-1.5 mt-1">
                            Admin Note: {r.adminNote}
                          </p>
                        )}
                      </div>
                      {r.status === 'open' && (
                        <div className="flex flex-wrap gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setReportModal({
                                report: r,
                                status: 'resolved',
                                note: '',
                                hideReview: r.targetType === 'review',
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-[#065F46] hover:bg-emerald-800 text-white font-semibold"
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setReportModal({
                                report: r,
                                status: 'dismissed',
                                note: '',
                                hideReview: false,
                              })
                            }
                            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold"
                          >
                            Dismiss
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ======================== SETTINGS TAB ======================== */}
          {tab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-slate-900">Global Marketplace Controls</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.enabled}
                      onChange={(e) => setSettings((p) => ({ ...p, enabled: e.target.checked }))}
                      className="mt-0.5 accent-[#065F46]"
                    />
                    <span>
                      <span className="font-bold text-slate-900 block">Enable Marketplace</span>
                      <span className="text-[11px] text-slate-500">
                        Allow customers to browse providers and book services nationwide.
                      </span>
                    </span>
                  </label>
                  <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.requireVerificationForPublic}
                      onChange={(e) =>
                        setSettings((p) => ({
                          ...p,
                          requireVerificationForPublic: e.target.checked,
                        }))
                      }
                      className="mt-0.5 accent-[#065F46]"
                    />
                    <span>
                      <span className="font-bold text-slate-900 block">Require Verification</span>
                      <span className="text-[11px] text-slate-500">
                        Only Super Admin approved providers appear publicly in search.
                      </span>
                    </span>
                  </label>
                  <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.allowGuestBookings}
                      onChange={(e) =>
                        setSettings((p) => ({ ...p, allowGuestBookings: e.target.checked }))
                      }
                      className="mt-0.5 accent-[#065F46]"
                    />
                    <span>
                      <span className="font-bold text-slate-900 block">Allow Guest Bookings</span>
                      <span className="text-[11px] text-slate-500">
                        Customers can request services without creating a platform account.
                      </span>
                    </span>
                  </label>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Default Subscription Tier Limits</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Use <code className="font-mono">-1</code> for unlimited quotas. Individual providers can be overridden in the Providers tab.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {TIER_KEYS.map((tier) => {
                    const tVal = settings.defaultLimits[tier];
                    return (
                      <div key={tier} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3 text-xs">
                        <p className="font-bold text-slate-900 text-sm">{TIER_LABELS[tier]}</p>
                        <div className="grid grid-cols-2 gap-3">
                          <label className="space-y-1">
                            <span className="text-[11px] font-semibold text-slate-600">Max Services</span>
                            <input
                              type="number"
                              value={tVal.maxServices}
                              onChange={(e) => updateTierLimit(tier, 'maxServices', Number(e.target.value))}
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-[11px] font-semibold text-slate-600">Max Technicians</span>
                            <input
                              type="number"
                              value={tVal.maxTechnicians}
                              onChange={(e) => updateTierLimit(tier, 'maxTechnicians', Number(e.target.value))}
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-[11px] font-semibold text-slate-600">Bookings / Month</span>
                            <input
                              type="number"
                              value={tVal.maxBookingsPerMonth}
                              onChange={(e) =>
                                updateTierLimit(tier, 'maxBookingsPerMonth', Number(e.target.value))
                              }
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-[11px] font-semibold text-slate-600">Max Service Areas</span>
                            <input
                              type="number"
                              value={tVal.maxServiceAreas}
                              onChange={(e) => updateTierLimit(tier, 'maxServiceAreas', Number(e.target.value))}
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                            />
                          </label>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          {(
                            [
                              ['quotationsEnabled', 'Quotations'],
                              ['calendarEnabled', 'Calendar'],
                              ['advancedReportsEnabled', 'Advanced Reports'],
                              ['customBrandingEnabled', 'Custom Branding'],
                            ] as const
                          ).map(([key, label]) => (
                            <label key={key} className="flex items-center gap-2 cursor-pointer text-[11px] font-medium text-slate-700">
                              <input
                                type="checkbox"
                                checked={tVal[key]}
                                onChange={(e) => updateTierLimit(tier, key, e.target.checked)}
                                className="accent-[#065F46]"
                              />
                              {label}
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busyId === 'save_settings'}
                  className="px-5 py-2.5 rounded-xl bg-[#065F46] hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {busyId === 'save_settings' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Save Marketplace Settings
                </button>
              </div>
            </form>
          )}
        </>
      )}

      {/* ======================== CATEGORY MODAL ======================== */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCategory}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {catForm.id ? 'Edit Service Category' : 'Add Service Category'}
              </h3>
              <button type="button" onClick={() => setCatModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Category Name *</span>
                <input
                  type="text"
                  required
                  value={catForm.name}
                  onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  placeholder="e.g. AC Repair & Service"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Urdu Label (optional)</span>
                <input
                  type="text"
                  value={catForm.nameUr}
                  onChange={(e) => setCatForm((p) => ({ ...p, nameUr: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  placeholder="اے سی مرمت"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Slug (auto if blank)</span>
                <input
                  type="text"
                  value={catForm.slug}
                  onChange={(e) => setCatForm((p) => ({ ...p, slug: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono"
                  placeholder="ac-repair"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Display Order</span>
                <input
                  type="number"
                  value={catForm.order}
                  onChange={(e) => setCatForm((p) => ({ ...p, order: Number(e.target.value) }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </label>
            </div>
            <label className="space-y-1 block">
              <span className="font-semibold text-slate-700">Description</span>
              <textarea
                rows={2}
                value={catForm.description}
                onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </label>
            <label className="space-y-1 block">
              <span className="font-semibold text-slate-700">Suggested Services (comma-separated)</span>
              <input
                type="text"
                value={catForm.suggestedServicesText}
                onChange={(e) => setCatForm((p) => ({ ...p, suggestedServicesText: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                placeholder="AC Gas Refill, AC General Service, Inverter PCB Repair"
              />
            </label>
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={catForm.isActive}
                onChange={(e) => setCatForm((p) => ({ ...p, isActive: e.target.checked }))}
                className="accent-[#065F46]"
              />
              Active &amp; visible on public marketplace
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === 'save_cat'}
                className="px-4 py-2 rounded-xl bg-[#065F46] hover:bg-emerald-800 text-white font-bold disabled:opacity-60"
              >
                {busyId === 'save_cat' ? 'Saving...' : 'Save Category'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ======================== LOCATION MODAL ======================== */}
      {locModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveLocation}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {locForm.id ? 'Edit Custom Location' : 'Add Custom Location'}
              </h3>
              <button type="button" onClick={() => setLocModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Province / Territory *</span>
                <select
                  value={locForm.province}
                  onChange={(e) => setLocForm((p) => ({ ...p, province: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  {provinceNames.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">District (optional)</span>
                <input
                  type="text"
                  value={locForm.district}
                  onChange={(e) => setLocForm((p) => ({ ...p, district: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  placeholder="e.g. Lahore"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">City / Town *</span>
                <input
                  type="text"
                  required
                  value={locForm.city}
                  onChange={(e) => setLocForm((p) => ({ ...p, city: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  placeholder="e.g. Lahore"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Area / Sector</span>
                <input
                  type="text"
                  value={locForm.area}
                  onChange={(e) => setLocForm((p) => ({ ...p, area: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  placeholder="e.g. Johar Town"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Locality / Phase</span>
                <input
                  type="text"
                  value={locForm.locality}
                  onChange={(e) => setLocForm((p) => ({ ...p, locality: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  placeholder="e.g. Block G"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Housing Society</span>
                <input
                  type="text"
                  value={locForm.housingSociety}
                  onChange={(e) => setLocForm((p) => ({ ...p, housingSociety: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  placeholder="e.g. Bahria Town"
                />
              </label>
            </div>
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={locForm.isActive}
                onChange={(e) => setLocForm((p) => ({ ...p, isActive: e.target.checked }))}
                className="accent-[#065F46]"
              />
              Active location
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLocModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === 'save_loc'}
                className="px-4 py-2 rounded-xl bg-[#065F46] hover:bg-emerald-800 text-white font-bold disabled:opacity-60"
              >
                {busyId === 'save_loc' ? 'Saving...' : 'Save Location'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ======================== LIMITS OVERRIDE MODAL ======================== */}
      {limitsProvider && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveLimits}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Provider Limits &amp; Features</h3>
                <p className="text-[11px] text-slate-500">{limitsProvider.businessName}</p>
              </div>
              <button type="button" onClick={() => setLimitsProvider(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            {limitsLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#065F46]" /> Loading current limits...
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Max Services (-1 unlimited)</span>
                    <input
                      type="number"
                      value={limitsForm.maxServices ?? -1}
                      onChange={(e) => setLimitsForm((p) => ({ ...p, maxServices: Number(e.target.value) }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Max Technicians</span>
                    <input
                      type="number"
                      value={limitsForm.maxTechnicians ?? -1}
                      onChange={(e) => setLimitsForm((p) => ({ ...p, maxTechnicians: Number(e.target.value) }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Max Bookings / Month</span>
                    <input
                      type="number"
                      value={limitsForm.maxBookingsPerMonth ?? -1}
                      onChange={(e) =>
                        setLimitsForm((p) => ({ ...p, maxBookingsPerMonth: Number(e.target.value) }))
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Max Service Areas</span>
                    <input
                      type="number"
                      value={limitsForm.maxServiceAreas ?? -1}
                      onChange={(e) => setLimitsForm((p) => ({ ...p, maxServiceAreas: Number(e.target.value) }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  {(
                    [
                      ['enabled', 'Marketplace Enabled'],
                      ['featured', 'Featured Provider'],
                      ['quotationsEnabled', 'Quotations Module'],
                      ['calendarEnabled', 'Calendar View'],
                      ['advancedReportsEnabled', 'Advanced Reports'],
                      ['customBrandingEnabled', 'Custom Branding'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(limitsForm[key])}
                        onChange={(e) => setLimitsForm((p) => ({ ...p, [key]: e.target.checked }))}
                        className="accent-[#065F46]"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLimitsProvider(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={limitsLoading || busyId === limitsProvider.shopId}
                className="px-4 py-2 rounded-xl bg-[#065F46] hover:bg-emerald-800 text-white font-bold disabled:opacity-60"
              >
                Save Limits
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ======================== MODERATION NOTE MODAL ======================== */}
      {noteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitNoteModal}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                {noteModal.targetStatus === 'rejected' ? 'Reject Provider' : 'Suspend Provider'}
              </h3>
              <button type="button" onClick={() => setNoteModal(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-slate-600">
              Provider: <strong className="text-slate-900">{noteModal.provider.businessName}</strong>
            </p>
            <label className="space-y-1 block">
              <span className="font-semibold text-slate-700">Reason / Verification Note</span>
              <textarea
                rows={3}
                value={noteModal.note}
                onChange={(e) => setNoteModal((p) => (p ? { ...p, note: e.target.value } : null))}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                placeholder="Explain why the provider is being rejected or suspended..."
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNoteModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === noteModal.provider.shopId}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold disabled:opacity-60"
              >
                Confirm {noteModal.targetStatus === 'rejected' ? 'Reject' : 'Suspend'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ======================== REPORT RESOLUTION MODAL ======================== */}
      {reportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReportModal}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {reportModal.status === 'resolved' ? 'Resolve Report' : 'Dismiss Report'}
              </h3>
              <button type="button" onClick={() => setReportModal(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-slate-600">
              Target: <strong className="text-slate-900">{reportModal.report.targetName}</strong>
            </p>
            {reportModal.status === 'resolved' && reportModal.report.targetType === 'review' && (
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
                <input
                  type="checkbox"
                  checked={reportModal.hideReview}
                  onChange={(e) =>
                    setReportModal((p) => (p ? { ...p, hideReview: e.target.checked } : null))
                  }
                  className="accent-rose-600"
                />
                Hide this reported review from the public storefront
              </label>
            )}
            <label className="space-y-1 block">
              <span className="font-semibold text-slate-700">Admin Note (optional)</span>
              <textarea
                rows={3}
                value={reportModal.note}
                onChange={(e) => setReportModal((p) => (p ? { ...p, note: e.target.value } : null))}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                placeholder="Document the moderation action taken..."
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === reportModal.report.id}
                className="px-4 py-2 rounded-xl bg-[#065F46] hover:bg-emerald-800 text-white font-bold disabled:opacity-60"
              >
                Confirm
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
