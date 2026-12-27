import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  BadgeCheck,
  CheckCircle2,
  FolderKanban,
  History,
  Loader2,
  Merge,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Star,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  DEFAULT_DIRECTORY_CATEGORIES,
  DIRECTORY_SECTION_LABELS,
  getLifecycleStatusLabel,
  isFeaturedListingActive,
} from '../config/directoryCategories';
import {
  adminFetchDirectoryAuditLogs,
  adminFetchDirectoryReports,
  adminMergeDirectoryCategories,
  adminReviewDirectoryReport,
  adminSaveDirectoryCategory,
  adminUpdateListingCategory,
  adminUpdateListingFeatured,
  adminUpdateListingLifecycle,
  canDeleteDirectoryCategory,
  fetchAllListingsForAdmin,
  listDirectoryCategories,
} from '../services/unifiedDirectoryService';
import type {
  DirectoryAuditLogRecord,
  DirectoryCategoryConfig,
  DirectoryLifecycleStatus,
  DirectoryReportRecord,
  DirectorySectionKey,
  DirectorySubcategory,
  UnifiedDirectoryListing,
} from '../types/directory';

type AdminTab = 'listings' | 'categories' | 'reports';

const ALL_SECTION_KEYS: DirectorySectionKey[] = [
  'featured',
  'popular_near_you',
  'shops_retailers',
  'restaurants_food',
  'professional_services',
  'property_real_estate',
  'automotive_workshops',
  'health_beauty_fitness',
  'recently_added',
];

const LIFECYCLE_BADGE: Record<DirectoryLifecycleStatus, string> = {
  draft: 'bg-slate-200/70 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  submitted: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
  pending_review: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  published: 'bg-[#00A889]/15 text-[#006955] dark:text-[#00A889]',
  rejected: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
  suspended: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300',
  archived: 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300',
};

function toDateInputValue(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function dateInputToIso(val: string, endOfDay = false): string | null {
  if (!val) return null;
  const suffix = endOfDay ? 'T23:59:59.999Z' : 'T00:00:00.000Z';
  const parsed = new Date(`${val}${suffix}`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export const SuperAdminDirectoryPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('listings');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [listings, setListings] = useState<UnifiedDirectoryListing[]>([]);
  const [categories, setCategories] = useState<DirectoryCategoryConfig[]>(DEFAULT_DIRECTORY_CATEGORIES);
  const [reports, setReports] = useState<DirectoryReportRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<DirectoryAuditLogRecord[]>([]);

  // Listing filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [needsReviewOnly, setNeedsReviewOnly] = useState(false);

  // Featured modal state
  const [featuredTarget, setFeaturedTarget] = useState<UnifiedDirectoryListing | null>(null);
  const [featEnabled, setFeatEnabled] = useState(false);
  const [featStart, setFeatStart] = useState('');
  const [featEnd, setFeatEnd] = useState('');
  const [featPriority, setFeatPriority] = useState('10');
  const [featSections, setFeatSections] = useState<DirectorySectionKey[]>(['featured']);
  const [featNote, setFeatNote] = useState('');

  // Category merge & create state
  const [mergeSourceId, setMergeSourceId] = useState('');
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [newSubParentId, setNewSubParentId] = useState('retail_shopping');
  const [newSubName, setNewSubName] = useState('');
  const [newSubDesc, setNewSubDesc] = useState('');

  const actor = useMemo(
    () => ({
      uid: currentUser?.uid || 'unknown',
      email: currentUser?.email || 'super-admin',
    }),
    [currentUser]
  );

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 4000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const cats = await listDirectoryCategories(true);
      setCategories(cats);
      const [allListings, allReports, allLogs] = await Promise.all([
        fetchAllListingsForAdmin(cats),
        adminFetchDirectoryReports().catch(() => []),
        adminFetchDirectoryAuditLogs().catch(() => []),
      ]);
      setListings(allListings);
      setReports(allReports);
      setAuditLogs(allLogs);
    } catch (err: any) {
      setError(err?.message || 'Failed to load directory management data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const cities = useMemo(() => {
    const set = new Set<string>();
    listings.forEach((l) => {
      if (l.city) set.add(l.city);
    });
    return Array.from(set).sort();
  }, [listings]);

  const kpis = useMemo(() => {
    const now = Date.now();
    return {
      total: listings.length,
      published: listings.filter((l) => l.shopStatus === 'active' && (l.directoryStatus === 'published' || l.directoryStatus === 'approved')).length,
      pending: listings.filter((l) => l.directoryStatus === 'pending_review' || l.directoryStatus === 'submitted').length,
      featured: listings.filter((l) => isFeaturedListingActive(l, now)).length,
      needsReview: listings.filter((l) => l.needsAdminReview).length,
      openReports: reports.filter((r) => r.status === 'open').length,
    };
  }, [listings, reports]);

  const filteredListings = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return listings.filter((l) => {
      if (needsReviewOnly && !l.needsAdminReview) return false;
      if (statusFilter !== 'all' && l.directoryStatus !== statusFilter) return false;
      if (categoryFilter !== 'all' && l.mainCategoryId !== categoryFilter) return false;
      if (cityFilter !== 'all' && l.city !== cityFilter) return false;
      if (q && !l.searchText.includes(q) && !l.shopId.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [listings, searchTerm, statusFilter, categoryFilter, cityFilter, needsReviewOnly]);

  const dependentCountByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    listings.forEach((l) => {
      map[l.mainCategoryId] = (map[l.mainCategoryId] || 0) + 1;
    });
    return map;
  }, [listings]);

  const activeCountByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    listings.forEach((l) => {
      if (l.shopStatus === 'active' && (l.directoryStatus === 'published' || l.directoryStatus === 'approved')) {
        map[l.mainCategoryId] = (map[l.mainCategoryId] || 0) + 1;
      }
    });
    return map;
  }, [listings]);

  const handleLifecycleAction = async (
    listing: UnifiedDirectoryListing,
    nextStatus: DirectoryLifecycleStatus,
    isVerified?: boolean
  ) => {
    setBusyId(listing.shopId);
    setError(null);
    try {
      await adminUpdateListingLifecycle({ listing, nextStatus, isVerified, actor });
      showToast(`${listing.name} updated to ${getLifecycleStatusLabel(nextStatus)}.`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to update listing status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCategoryReassign = async (
    listing: UnifiedDirectoryListing,
    mainCategoryId: string
  ) => {
    setBusyId(listing.shopId);
    setError(null);
    try {
      await adminUpdateListingCategory({ listing, mainCategoryId, actor });
      showToast(`Category updated for ${listing.name}.`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to reassign category.');
    } finally {
      setBusyId(null);
    }
  };

  const openFeaturedModal = (listing: UnifiedDirectoryListing) => {
    setFeaturedTarget(listing);
    setFeatEnabled(listing.isFeatured);
    setFeatStart(toDateInputValue(listing.featuredStartAt));
    setFeatEnd(toDateInputValue(listing.featuredEndAt));
    setFeatPriority(String(listing.featuredPriority || 10));
    setFeatSections(
      listing.featuredSections && listing.featuredSections.length > 0
        ? listing.featuredSections
        : ['featured']
    );
    setFeatNote('');
  };

  const handleSaveFeatured = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!featuredTarget) return;
    setBusyId(featuredTarget.shopId);
    setError(null);
    try {
      const trimmedFeatNote = featNote.trim();
      await adminUpdateListingFeatured({
        listing: featuredTarget,
        isFeatured: featEnabled,
        featuredStartAt: featEnabled ? dateInputToIso(featStart, false) : null,
        featuredEndAt: featEnabled ? dateInputToIso(featEnd, true) : null,
        featuredPriority: featEnabled ? Number(featPriority) || 0 : 0,
        featuredSections: featEnabled ? (featSections.length ? featSections : ['featured']) : [],
        ...(trimmedFeatNote ? { note: trimmedFeatNote } : {}),
        actor,
      });
      showToast(
        featEnabled
          ? `${featuredTarget.name} marked as Featured.`
          : `${featuredTarget.name} removed from Featured.`
      );
      setFeaturedTarget(null);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to save featured schedule.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleCategoryActive = async (cat: DirectoryCategoryConfig) => {
    setBusyId(cat.id);
    setError(null);
    try {
      await adminSaveDirectoryCategory({ ...cat, isActive: !cat.isActive }, actor, false);
      showToast(`${cat.name} ${!cat.isActive ? 'enabled' : 'disabled'}.`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to update category.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddSubcategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newSubName.trim();
    if (cleanName.length < 2) {
      setError('Enter a valid subcategory name.');
      return;
    }
    const parent = categories.find((c) => c.id === newSubParentId);
    if (!parent) return;

    const slug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const id = slug.replace(/-/g, '_');

    const newSub: DirectorySubcategory = {
      id,
      parentId: parent.id as DirectorySubcategory['parentId'],
      name: cleanName,
      slug,
      description: newSubDesc.trim() || `${cleanName} businesses in ${parent.name}.`,
      legacyAliases: [slug, id],
      order: parent.subcategories.length + 1,
      isActive: true,
    };

    setBusyId(parent.id);
    setError(null);
    try {
      await adminSaveDirectoryCategory(
        { ...parent, subcategories: [...parent.subcategories, newSub] },
        actor,
        false
      );
      setNewSubName('');
      setNewSubDesc('');
      showToast(`Added "${cleanName}" under ${parent.name}.`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to add subcategory.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMergeCategories = async () => {
    if (!mergeSourceId || !mergeTargetId || mergeSourceId === mergeTargetId) {
      setError('Select two different categories to merge.');
      return;
    }
    const source = categories.find((c) => c.id === mergeSourceId);
    const target = categories.find((c) => c.id === mergeTargetId);
    if (!source || !target) return;

    setBusyId(source.id);
    setError(null);
    try {
      await adminMergeDirectoryCategories({ sourceCategory: source, targetCategory: target, actor });
      setMergeSourceId('');
      setMergeTargetId('');
      showToast(`Merged ${source.name} into ${target.name}.`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to merge categories.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCheckDeleteCategory = (cat: DirectoryCategoryConfig) => {
    const count = dependentCountByCategory[cat.id] || 0;
    const check = canDeleteDirectoryCategory(count);
    if (!check.allowed) {
      setError(check.reason || 'Cannot delete category with dependent listings.');
      return;
    }
    handleToggleCategoryActive(cat);
  };

  const handleReviewReport = async (
    report: DirectoryReportRecord,
    nextStatus: DirectoryReportRecord['status']
  ) => {
    setBusyId(report.id);
    setError(null);
    try {
      await adminReviewDirectoryReport({ report, nextStatus, actor });
      showToast(`Report marked as ${nextStatus}.`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to update report.');
    } finally {
      setBusyId(null);
    }
  };

  const toggleSectionCheckbox = (section: DirectorySectionKey) => {
    setFeatSections((prev) =>
      prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0B1412] dark:text-[#F3E9D7]">
            Unified Directory Management
          </h1>
          <p className="text-xs text-[#545861] dark:text-[#A3A8B2] mt-1">
            Approve listings, schedule Featured placements independently of paid subscriptions, manage centralized categories, and audit moderation reports.
          </p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] px-3.5 py-2 text-xs font-semibold text-[#0B1412] dark:text-[#F3E9D7] hover:border-[#C9A24D] cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {toast && (
        <div className="rounded-lg border border-[#00A889]/40 bg-[#00A889]/10 px-4 py-3 text-xs font-semibold text-[#006955] dark:text-[#00A889] flex items-center justify-between">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs font-medium text-rose-800 dark:text-rose-200 flex items-start justify-between gap-3">
          <span className="inline-flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </span>
          <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Listings', value: kpis.total, accent: '' },
          { label: 'Published', value: kpis.published, accent: 'text-[#007B64] dark:text-[#00A889]' },
          { label: 'Pending Review', value: kpis.pending, accent: 'text-amber-700 dark:text-amber-400' },
          { label: 'Featured Active', value: kpis.featured, accent: 'text-[#9A793E] dark:text-[#C9A24D]' },
          { label: 'Needs Cat. Review', value: kpis.needsReview, accent: kpis.needsReview > 0 ? 'text-rose-700 dark:text-rose-400' : '' },
          { label: 'Open Reports', value: kpis.openReports, accent: kpis.openReports > 0 ? 'text-rose-700 dark:text-rose-400' : '' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-4"
          >
            <p className="text-[11px] font-medium text-[#545861] dark:text-[#A3A8B2]">{stat.label}</p>
            <p className={`mt-1 text-2xl font-extrabold tabular-nums text-[#0B1412] dark:text-[#F3E9D7] ${stat.accent}`}>
              {loading ? '—' : stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#DFD7C8] dark:border-[#252C36]">
        {[
          { id: 'listings' as AdminTab, label: 'Listings & Featured', icon: Store },
          { id: 'categories' as AdminTab, label: 'Categories & Subcategories', icon: FolderKanban },
          { id: 'reports' as AdminTab, label: `Reports & Audit Logs (${kpis.openReports})`, icon: ShieldAlert },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                active
                  ? 'border-[#00A889] text-[#0B1412] dark:text-[#F3E9D7]'
                  : 'border-transparent text-[#545861] dark:text-[#A3A8B2] hover:text-[#0B1412] dark:hover:text-[#F3E9D7]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: LISTINGS & FEATURED */}
      {activeTab === 'listings' && (
        <div className="space-y-4">
          {/* Category-wise Total vs Active Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {categories.map((cat) => {
              const total = dependentCountByCategory[cat.id] || 0;
              const active = activeCountByCategory[cat.id] || 0;
              const isSelected = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(isSelected ? 'all' : cat.id)}
                  className={`rounded-lg border px-2.5 py-2 text-left transition cursor-pointer ${
                    isSelected
                      ? 'border-[#00A889] bg-[#00A889]/10 text-[#0B1412] dark:text-[#F3E9D7]'
                      : 'border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] hover:border-[#C9A24D]'
                  }`}
                >
                  <p className="text-[10px] font-semibold text-[#545861] dark:text-[#A3A8B2] truncate">
                    {cat.name}
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold tabular-nums text-[#0B1412] dark:text-[#F3E9D7]">
                    {loading ? '—' : total}{' '}
                    <span className="text-[10px] font-medium text-[#007B64] dark:text-[#00A889]">
                      ({loading ? '—' : active} live)
                    </span>
                  </p>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#7A7E87]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search business name, slug, city, category..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-white dark:bg-[#0B0D10] text-xs text-[#0B1412] dark:text-[#F3E9D7] focus:outline-none focus:border-[#00A889]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-white dark:bg-[#0B0D10] px-3 py-2 text-xs text-[#0B1412] dark:text-[#F3E9D7]"
            >
              <option value="all">All Statuses</option>
              <option value="pending_review">Pending Review</option>
              <option value="approved">Approved</option>
              <option value="published">Published</option>
              <option value="rejected">Rejected</option>
              <option value="suspended">Suspended</option>
              <option value="archived">Archived</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-white dark:bg-[#0B0D10] px-3 py-2 text-xs text-[#0B1412] dark:text-[#F3E9D7]"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              <option value="unmapped">Needs Admin Review</option>
            </select>

            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              aria-label="Filter by city"
              className="rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-white dark:bg-[#0B0D10] px-3 py-2 text-xs text-[#0B1412] dark:text-[#F3E9D7]"
            >
              <option value="all">All Cities</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>

            <label className="sm:col-span-2 lg:col-span-5 inline-flex items-center gap-2 text-xs font-medium text-[#545861] dark:text-[#A3A8B2] cursor-pointer">
              <input
                type="checkbox"
                checked={needsReviewOnly}
                onChange={(e) => setNeedsReviewOnly(e.target.checked)}
                className="rounded border-[#DFD7C8]"
              />
              Show only unmapped / legacy listings needing category review ({kpis.needsReview})
            </label>
          </div>

          {loading ? (
            <div className="py-16 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#00A889]" />
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-12 text-center text-xs text-[#545861] dark:text-[#A3A8B2]">
              No directory listings match your current filters.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DFD7C8] dark:border-[#252C36] bg-[#FAF6EE] dark:bg-[#0D1715] text-[11px] font-bold uppercase tracking-wider text-[#545861] dark:text-[#A3A8B2]">
                    <th className="py-3 px-4">Business</th>
                    <th className="py-3 px-4">Category Mapping</th>
                    <th className="py-3 px-4">City</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Featured</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE2D3] dark:divide-[#1E2B27]">
                  {filteredListings.map((item) => {
                    const isBusy = busyId === item.shopId;
                    const featActive = isFeaturedListingActive(item);
                    return (
                      <tr key={item.shopId} className="hover:bg-[#FAF6EE]/60 dark:hover:bg-[#16201D]/60">
                        <td className="py-3 px-4 align-top">
                          <div className="flex items-start gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-[#0B1412] dark:text-[#F3E9D7] flex items-center gap-1.5">
                                <span className="truncate">{item.name}</span>
                                {item.isVerified && (
                                  <BadgeCheck className="w-3.5 h-3.5 text-[#00A889] shrink-0" />
                                )}
                              </p>
                              <p className="text-[11px] text-[#7A7E87] font-mono">
                                {item.slug} · {item.source}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 align-top">
                          <div className="space-y-1">
                            {item.needsAdminReview && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 dark:text-rose-400">
                                <AlertTriangle className="w-3 h-3" /> Needs review
                              </span>
                            )}
                            <select
                              value={item.mainCategoryId === 'unmapped' ? '' : item.mainCategoryId}
                              disabled={isBusy}
                              onChange={(e) => {
                                if (e.target.value) handleCategoryReassign(item, e.target.value);
                              }}
                              aria-label={`Assign category for ${item.name}`}
                              className="block w-full max-w-[190px] rounded border border-[#DFD7C8] dark:border-[#252C36] bg-white dark:bg-[#0B0D10] px-2 py-1 text-[11px]"
                            >
                              <option value="">Select category…</option>
                              {categories.filter((c) => c.isActive).map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                            <p className="text-[10px] text-[#7A7E87]">{item.subcategoryName}</p>
                          </div>
                        </td>
                        <td className="py-3 px-4 align-top text-[#545861] dark:text-[#A3A8B2]">
                          {item.city}
                          {item.area ? `, ${item.area}` : ''}
                        </td>
                        <td className="py-3 px-4 align-top">
                          <span
                            className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                              LIFECYCLE_BADGE[item.directoryStatus]
                            }`}
                          >
                            {getLifecycleStatusLabel(item.directoryStatus)}
                          </span>
                        </td>
                        <td className="py-3 px-4 align-top">
                          {item.isFeatured ? (
                            <div className="space-y-0.5 text-[11px]">
                              <span
                                className={`inline-flex items-center gap-1 font-bold ${
                                  featActive
                                    ? 'text-[#9A793E] dark:text-[#C9A24D]'
                                    : 'text-[#7A7E87]'
                                }`}
                              >
                                <Star className="w-3 h-3 fill-current" />
                                {featActive ? `Active (P${item.featuredPriority})` : 'Scheduled / Expired'}
                              </span>
                              {item.featuredEndAt && (
                                <p className="text-[10px] text-[#7A7E87]">
                                  Ends {toDateInputValue(item.featuredEndAt)}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#7A7E87]">Standard</span>
                          )}
                        </td>
                        <td className="py-3 px-4 align-top">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => openFeaturedModal(item)}
                              className="rounded border border-[#C9A24D]/60 px-2 py-1 text-[11px] font-semibold text-[#8C6D2B] dark:text-[#C9A24D] hover:bg-[#C9A24D]/10 cursor-pointer"
                            >
                              Featured
                            </button>
                            {item.directoryStatus !== 'published' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleLifecycleAction(item, 'published', true)}
                                className="rounded bg-[#00A889] px-2 py-1 text-[11px] font-bold text-[#0B1412] hover:opacity-90 cursor-pointer"
                              >
                                Publish
                              </button>
                            )}
                            {item.directoryStatus !== 'suspended' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleLifecycleAction(item, 'suspended')}
                                className="rounded border border-rose-300 dark:border-rose-800 px-2 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              >
                                Suspend
                              </button>
                            )}
                            {item.directoryStatus !== 'archived' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleLifecycleAction(item, 'archived')}
                                title="Archive listing"
                                className="rounded border border-[#DFD7C8] dark:border-[#252C36] p-1 text-[#545861] hover:text-[#0B1412] cursor-pointer"
                              >
                                <Archive className="w-3.5 h-3.5" />
                              </button>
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
      )}

      {/* TAB 2: CATEGORIES & SUBCATEGORIES */}
      {activeTab === 'categories' && (
        <div className="space-y-5">
          {/* Add Subcategory & Merge Tools */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <form
              onSubmit={handleAddSubcategory}
              className="rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-5 space-y-3"
            >
              <h2 className="text-sm font-bold text-[#0B1412] dark:text-[#F3E9D7] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#00A889]" /> Add Subcategory
              </h2>
              <select
                value={newSubParentId}
                onChange={(e) => setNewSubParentId(e.target.value)}
                className="w-full rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-white dark:bg-[#0B0D10] px-3 py-2 text-xs"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="Subcategory name (e.g. Dry Cleaning)"
                className="w-full rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-white dark:bg-[#0B0D10] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={newSubDesc}
                onChange={(e) => setNewSubDesc(e.target.value)}
                placeholder="Short description (optional)"
                className="w-full rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-white dark:bg-[#0B0D10] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={busyId !== null}
                className="rounded-lg bg-[#0B1412] dark:bg-[#00A889] px-4 py-2 text-xs font-bold text-[#F3E9D7] dark:text-[#0B1412] cursor-pointer disabled:opacity-60"
              >
                Save Subcategory
              </button>
            </form>

            <div className="rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#0B1412] dark:text-[#F3E9D7] flex items-center gap-2">
                <Merge className="w-4 h-4 text-[#C9A24D]" /> Merge Duplicate Categories
              </h2>
              <p className="text-[11px] text-[#545861] dark:text-[#A3A8B2]">
                Moves unique subcategories into the target parent and safely marks the source category inactive with a merge redirect.
              </p>
              <select
                value={mergeSourceId}
                onChange={(e) => setMergeSourceId(e.target.value)}
                className="w-full rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-white dark:bg-[#0B0D10] px-3 py-2 text-xs"
              >
                <option value="">Source category to merge…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({dependentCountByCategory[c.id] || 0} listings)
                  </option>
                ))}
              </select>
              <select
                value={mergeTargetId}
                onChange={(e) => setMergeTargetId(e.target.value)}
                className="w-full rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-white dark:bg-[#0B0D10] px-3 py-2 text-xs"
              >
                <option value="">Target category…</option>
                {categories.filter((c) => c.id !== mergeSourceId).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busyId !== null || !mergeSourceId || !mergeTargetId}
                onClick={handleMergeCategories}
                className="rounded-lg border border-[#C9A24D] px-4 py-2 text-xs font-bold text-[#8C6D2B] dark:text-[#C9A24D] hover:bg-[#C9A24D]/10 cursor-pointer disabled:opacity-50"
              >
                Merge Categories
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categories.map((cat) => {
              const count = dependentCountByCategory[cat.id] || 0;
              return (
                <div
                  key={cat.id}
                  className="rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#0B1412] dark:text-[#F3E9D7]">
                        {cat.name}
                      </h3>
                      <p className="text-[11px] text-[#7A7E87] font-mono tabular-nums">
                        Order {cat.order} · {count} business(es) · {cat.isActive ? 'Active' : 'Disabled'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === cat.id}
                        onClick={() => handleToggleCategoryActive(cat)}
                        className="rounded border border-[#DFD7C8] dark:border-[#252C36] px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                      >
                        {cat.isActive ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === cat.id}
                        onClick={() => handleCheckDeleteCategory(cat)}
                        title="Check dependent businesses before removing"
                        className="rounded border border-rose-300 dark:border-rose-800 p-1 text-rose-700 dark:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {cat.subcategories.map((sub) => (
                      <span
                        key={sub.id}
                        className="rounded border border-[#EAE2D3] dark:border-[#243430] bg-[#FAF6EE] dark:bg-[#0D1715] px-2 py-1 text-[11px] font-medium text-[#0B1412] dark:text-[#F3E9D7]"
                      >
                        {sub.name}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: REPORTS & AUDIT LOGS */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#0B1412] dark:text-[#F3E9D7] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" /> Reported Listings
            </h2>
            {reports.length === 0 ? (
              <p className="text-xs text-[#545861] dark:text-[#A3A8B2]">No directory reports submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="rounded-lg border border-[#EAE2D3] dark:border-[#243430] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-[#0B1412] dark:text-[#F3E9D7]">
                        {rep.businessName}{' '}
                        <span className="font-mono font-normal text-[#7A7E87]">({rep.businessSlug})</span>
                      </p>
                      <p className="text-[#545861] dark:text-[#A3A8B2]">{rep.reason}</p>
                      <p className="text-[10px] text-[#7A7E87]">
                        Status: <strong className="uppercase">{rep.status}</strong> · {rep.createdAt.slice(0, 16).replace('T', ' ')}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(['reviewed', 'resolved', 'dismissed'] as DirectoryReportRecord['status'][]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={busyId === rep.id || rep.status === st}
                          onClick={() => handleReviewReport(rep, st)}
                          className="rounded border border-[#DFD7C8] dark:border-[#252C36] px-2.5 py-1 text-[11px] font-semibold capitalize hover:border-[#00A889] disabled:opacity-40 cursor-pointer"
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#0B1412] dark:text-[#F3E9D7] flex items-center gap-2">
              <History className="w-4 h-4 text-[#C9A24D]" /> Immutable Directory Audit Logs
            </h2>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-[#545861] dark:text-[#A3A8B2]">No directory audit events recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#EAE2D3] dark:border-[#243430] text-[10px] font-bold uppercase tracking-wider text-[#7A7E87]">
                      <th className="py-2 pr-4">Time</th>
                      <th className="py-2 pr-4">Actor</th>
                      <th className="py-2 pr-4">Action</th>
                      <th className="py-2 pr-4">Target</th>
                      <th className="py-2">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE2D3] dark:divide-[#1E2B27]">
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2 pr-4 font-mono text-[11px] text-[#7A7E87] whitespace-nowrap">
                          {log.createdAt.slice(0, 16).replace('T', ' ')}
                        </td>
                        <td className="py-2 pr-4 text-[#0B1412] dark:text-[#F3E9D7]">{log.actorEmail}</td>
                        <td className="py-2 pr-4 font-mono text-[11px] text-[#007B64] dark:text-[#00A889]">
                          {log.action}
                        </td>
                        <td className="py-2 pr-4">{log.targetName}</td>
                        <td className="py-2 text-[#545861] dark:text-[#A3A8B2]">{log.note || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* FEATURED SCHEDULE MODAL */}
      {featuredTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1412]/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="featured-modal-title"
        >
          <form
            onSubmit={handleSaveFeatured}
            className="w-full max-w-lg rounded-2xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 id="featured-modal-title" className="text-base font-bold text-[#0B1412] dark:text-[#F3E9D7]">
                  Manage Featured Placement
                </h2>
                <p className="text-xs text-[#545861] dark:text-[#A3A8B2]">
                  {featuredTarget.name} — independent of paid subscription plans.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFeaturedTarget(null)}
                aria-label="Close featured modal"
                className="p-1 text-[#7A7E87] hover:text-[#0B1412]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="flex items-center gap-2.5 text-xs font-semibold text-[#0B1412] dark:text-[#F3E9D7] cursor-pointer">
              <input
                type="checkbox"
                checked={featEnabled}
                onChange={(e) => setFeatEnabled(e.target.checked)}
                className="rounded border-[#DFD7C8]"
              />
              Mark as Featured Business in Public Directory
            </label>

            {featEnabled && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#545861] dark:text-[#A3A8B2] mb-1">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={featStart}
                      onChange={(e) => setFeatStart(e.target.value)}
                      className="w-full rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-white dark:bg-[#0B0D10] px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#545861] dark:text-[#A3A8B2] mb-1">
                      Expiry Date
                    </label>
                    <input
                      type="date"
                      value={featEnd}
                      onChange={(e) => setFeatEnd(e.target.value)}
                      className="w-full rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-white dark:bg-[#0B0D10] px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#545861] dark:text-[#A3A8B2] mb-1">
                      Priority (0–999)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      value={featPriority}
                      onChange={(e) => setFeatPriority(e.target.value)}
                      className="w-full rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-white dark:bg-[#0B0D10] px-2.5 py-2 text-xs tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-[#545861] dark:text-[#A3A8B2] mb-1.5">
                    Target Directory Sections
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {ALL_SECTION_KEYS.map((key) => (
                      <label
                        key={key}
                        className="inline-flex items-center gap-2 text-[11px] text-[#0B1412] dark:text-[#F3E9D7] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={featSections.includes(key)}
                          onChange={() => toggleSectionCheckbox(key)}
                        />
                        {DIRECTORY_SECTION_LABELS[key]}
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#545861] dark:text-[#A3A8B2] mb-1">
                    Audit Note (optional)
                  </label>
                  <input
                    type="text"
                    value={featNote}
                    onChange={(e) => setFeatNote(e.target.value)}
                    placeholder="Reason for featuring or campaign reference"
                    className="w-full rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-white dark:bg-[#0B0D10] px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-[#EAE2D3] dark:border-[#243430]">
              <button
                type="button"
                onClick={() => setFeaturedTarget(null)}
                className="rounded-lg border border-[#DFD7C8] dark:border-[#252C36] px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === featuredTarget.shopId}
                className="rounded-lg bg-[#00A889] px-4 py-2 text-xs font-bold text-[#0B1412] cursor-pointer disabled:opacity-60"
              >
                Save Featured Settings
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
