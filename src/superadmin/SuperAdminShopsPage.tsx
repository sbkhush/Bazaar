import React, { useEffect, useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  ExternalLink,
  Eye,
  Database,
  Download,
  Trash2,
  CheckCircle2,
  PauseCircle,
  Loader2,
  SlidersHorizontal,
  X,
  Plus,
  RefreshCw,
  UserCheck,
  Clock,
} from 'lucide-react';
import {
  getAllShopsAdmin,
  getSubscriptionPlans,
  updateShopStatus,
  assignShopSubscription,
  extendShopSubscription,
  deleteShopComplete,
  getShopSubscriptionStatus,
  auditShopCnicStatus,
  lookupUserByEmailAdmin,
  createShopAsSuperAdmin,
  checkSlugAvailability,
  migrateAllShopsOwnershipSchemaAdmin,
} from '../services/platformService';
import { migrateLegacyBazaarPKToTenant } from '../services/migrationService';
import { Shop, SubscriptionPlan, MigrationResult, BillingCycle, BusinessType } from '../types';
import { BUSINESS_TYPE_OPTIONS, sanitizeShopSlug } from '../data/seedData';
import { useAuth } from '../context/AuthContext';
import { SafeImage } from '../components/common/SafeImage';
import { CitySelect } from '../components/common/CitySelect';
import { PAKISTAN_LOCATIONS, getPakistanLocation } from '../data/locations';
import { buildIndustryPublicPath, getIndustryGroup, normalizeBusinessType } from '../config/industryConfig';
import { formatCnicInput } from '../utils/cnic';
import { useToast } from '../components/common/Toast';

export const SuperAdminShopsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [shops, setShops] = useState<Shop[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'suspended'>('all');
  const [provinceFilter, setProvinceFilter] = useState<string>('all');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [businessTypeFilter, setBusinessTypeFilter] = useState<'all' | BusinessType>('all');
  const [groupFilter, setGroupFilter] = useState<string>(() => searchParams.get('group') || 'all');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [subFilter, setSubFilter] = useState<'all' | 'free' | 'paid' | 'trial' | 'expired' | 'active_sub'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'name' | 'products' | 'orders'>('newest');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    const paramGroup = searchParams.get('group') || 'all';
    setGroupFilter(paramGroup);
    setPage(1);
  }, [searchParams]);

  const matchesGroup = (shop: Shop, targetGroup: string): boolean => {
    const norm = normalizeBusinessType(shop.businessType);
    if (!norm) return false;
    const g = getIndustryGroup(norm);
    if (targetGroup === 'service_provider') {
      return g === 'service_provider' || g === 'home_services';
    }
    return g === targetGroup;
  };

  // Migration state
  const [migrateModalOpen, setMigrateModalOpen] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [migrationResult, setMigrationResult] = useState<MigrationResult | null>(null);
  const [migrationError, setMigrationError] = useState<string | null>(null);

  // Plan modal state
  const [planModalShop, setPlanModalShop] = useState<Shop | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState('starter');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [extraDays, setExtraDays] = useState(30);
  const [freeOverride, setFreeOverride] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<Shop | null>(null);
  const [deleteConfirmSlug, setDeleteConfirmSlug] = useState('');

  // Create & Assign Shop modal state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [creatingShop, setCreatingShop] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [newShopName, setNewShopName] = useState('');
  const [newShopSlug, setNewShopSlug] = useState('');
  const [newSlugTouched, setNewSlugTouched] = useState(false);
  const [newBusinessType, setNewBusinessType] = useState<BusinessType>('general_store');
  const [newMerchantEmail, setNewMerchantEmail] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newOwnerPhone, setNewOwnerPhone] = useState('');
  const [newOwnerCnic, setNewOwnerCnic] = useState('');
  const [newCity, setNewCity] = useState('Karachi');
  const [newAddress, setNewAddress] = useState('');
  const [newPlanId, setNewPlanId] = useState('free-trial');
  const [newBillingCycle, setNewBillingCycle] = useState<BillingCycle>('monthly');
  const [emailLookupLoading, setEmailLookupLoading] = useState(false);
  const [emailLookupInfo, setEmailLookupInfo] = useState<{
    checkedEmail: string;
    found: boolean;
    uid?: string;
    displayName?: string;
  } | null>(null);
  const [schemaSyncing, setSchemaSyncing] = useState(false);

  const loadShops = async () => {
    setLoading(true);
    setActionError(null);
    try {
      const [sList, pList] = await Promise.all([getAllShopsAdmin(), getSubscriptionPlans()]);
      setShops(sList);
      setPlans(pList);
    } catch (err: any) {
      setActionError(err?.message || 'Could not load tenant stores directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShops();
  }, []);

  const filtered = useMemo(() => {
    let res = [...shops];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      res = res.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.slug.toLowerCase().includes(q) ||
          s.ownerEmail.toLowerCase().includes(q) ||
          s.ownerName.toLowerCase().includes(q)
      );
    }
    if (statusFilter !== 'all') {
      res = res.filter((s) => s.status === statusFilter);
    }
    if (provinceFilter !== 'all') {
      res = res.filter((s) => {
        const prov = (s.province || getPakistanLocation(s.city)?.province || 'Other').toLowerCase();
        return prov === provinceFilter.toLowerCase();
      });
    }
    if (cityFilter !== 'all') {
      res = res.filter((s) => (s.city || '').toLowerCase() === cityFilter.toLowerCase());
    }
    if (groupFilter !== 'all') {
      res = res.filter((s) => matchesGroup(s, groupFilter));
    }
    if (businessTypeFilter !== 'all') {
      res = res.filter((s) => normalizeBusinessType(s.businessType) === businessTypeFilter);
    }
    if (planFilter !== 'all') {
      res = res.filter((s) => s.subscription?.planId === planFilter);
    }
    if (subFilter !== 'all') {
      const planMap = new Map(plans.map((p) => [p.id, p]));
      res = res.filter((s) => {
        const planObj = planMap.get(s.subscription?.planId || '');
        const subStats = getShopSubscriptionStatus(s);
        const isFree = !planObj || planObj.monthlyPrice === 0 || s.subscription?.isFreeOverride;
        if (subFilter === 'free') return isFree;
        if (subFilter === 'paid') return !isFree;
        if (subFilter === 'trial') return s.subscription?.status === 'trial';
        if (subFilter === 'expired') return subStats.isExpired;
        if (subFilter === 'active_sub') return !subStats.isExpired && !subStats.isSuspended;
        return true;
      });
    }
    res.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'products') return (b.usage?.productsCount || 0) - (a.usage?.productsCount || 0);
      if (sortBy === 'orders') return (b.usage?.ordersCount || 0) - (a.usage?.ordersCount || 0);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return res;
  }, [shops, plans, searchQuery, statusFilter, provinceFilter, cityFilter, groupFilter, businessTypeFilter, planFilter, subFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleRunMigration = async () => {
    setMigrating(true);
    setMigrationError(null);
    try {
      const res = await migrateLegacyBazaarPKToTenant({
        ownerUid: currentUser?.uid,
        ownerEmail: currentUser?.email || undefined,
        ownerName: currentUser?.displayName || undefined,
      });
      setMigrationResult(res);
      setMigrateModalOpen(false);
      await loadShops();
    } catch (err: any) {
      setMigrationError(err?.message || 'Legacy migration failed.');
    } finally {
      setMigrating(false);
    }
  };

  const downloadBackup = () => {
    if (!migrationResult?.backupJson) return;
    const blob = new Blob([migrationResult.backupJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sbkhush-legacy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShopStatusChange = async (shop: Shop, nextStatus: 'active' | 'suspended') => {
    setActionError(null);
    setActionBusy(true);
    try {
      await updateShopStatus(shop.id, nextStatus);
      await loadShops();
    } catch (err: any) {
      setActionError(err?.message || `Could not update status for ${shop.name}.`);
    } finally {
      setActionBusy(false);
    }
  };

  const handleApplyPlan = async () => {
    if (!planModalShop) return;
    setActionError(null);
    setActionBusy(true);
    try {
      await assignShopSubscription(planModalShop.id, {
        planId: selectedPlanId,
        billingCycle,
        durationDays: extraDays,
        isFreeOverride: freeOverride,
        status: 'active',
      });
      setPlanModalShop(null);
      await loadShops();
    } catch (err: any) {
      setActionError(err?.message || 'Failed to update subscription plan.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleQuickExtend = async () => {
    if (!planModalShop) return;
    setActionError(null);
    setActionBusy(true);
    try {
      await extendShopSubscription(planModalShop.id, 30);
      setPlanModalShop(null);
      await loadShops();
    } catch (err: any) {
      setActionError(err?.message || 'Failed to extend subscription.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteShop = async () => {
    if (!deleteTarget || deleteConfirmSlug !== deleteTarget.slug) return;
    const deletedName = deleteTarget.name;
    setActionError(null);
    setActionBusy(true);
    try {
      const res = await deleteShopComplete(deleteTarget.id);
      setDeleteTarget(null);
      setDeleteConfirmSlug('');
      const preserved = res?.preservedOrdersCount
        ? ` (${res.preservedOrdersCount} order ledger record(s) archived)`
        : '';
      showToast(`Deleted "${deletedName}" cleanly${preserved}.`, 'success');
      await loadShops();
    } catch (err: any) {
      const errMsg = err?.message || 'Failed to delete shop.';
      setActionError(errMsg);
      showToast(errMsg, 'error');
      setDeleteTarget(null);
      setDeleteConfirmSlug('');
    } finally {
      setActionBusy(false);
    }
  };

  const handleLookupMerchantEmail = async (emailVal?: string) => {
    const clean = (emailVal ?? newMerchantEmail).trim().toLowerCase();
    if (!clean || !clean.includes('@')) {
      setEmailLookupInfo(null);
      return;
    }
    setEmailLookupLoading(true);
    try {
      const res = await lookupUserByEmailAdmin(clean);
      setEmailLookupInfo({
        checkedEmail: clean,
        found: res.found,
        uid: res.uid,
        displayName: res.displayName,
      });
      if (res.found && res.displayName && !newOwnerName.trim()) {
        setNewOwnerName(res.displayName);
      }
      if (res.found && res.phoneNumber && !newOwnerPhone.trim()) {
        setNewOwnerPhone(res.phoneNumber);
      }
    } catch {
      setEmailLookupInfo(null);
    } finally {
      setEmailLookupLoading(false);
    }
  };

  const resetCreateForm = () => {
    setNewShopName('');
    setNewShopSlug('');
    setNewSlugTouched(false);
    setNewBusinessType('general_store');
    setNewMerchantEmail('');
    setNewOwnerName('');
    setNewOwnerPhone('');
    setNewOwnerCnic('');
    setNewCity('Karachi');
    setNewAddress('');
    setNewPlanId('free-trial');
    setNewBillingCycle('monthly');
    setEmailLookupInfo(null);
    setCreateError(null);
  };

  const handleCreateAssignedShop = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!newShopName.trim() || !newMerchantEmail.trim()) {
      setCreateError('Store name and merchant email are required.');
      return;
    }
    const slugToUse = sanitizeShopSlug(newShopSlug || newShopName);
    if (slugToUse.length < 3) {
      setCreateError('Store URL slug must be at least 3 characters.');
      return;
    }
    setCreatingShop(true);
    try {
      const slugCheck = await checkSlugAvailability(slugToUse);
      if (!slugCheck.available) {
        throw new Error(slugCheck.reason || 'Store URL slug is already in use.');
      }
      const res = await createShopAsSuperAdmin({
        shopName: newShopName.trim(),
        shopSlug: slugCheck.cleanSlug,
        businessType: newBusinessType,
        city: newCity.trim() || 'Karachi',
        address: newAddress.trim() || `${newCity.trim() || 'Karachi'} Main Market`,
        merchantEmail: newMerchantEmail.trim().toLowerCase(),
        ownerName: newOwnerName.trim() || undefined,
        ownerPhone: newOwnerPhone.trim() || undefined,
        cnic: newOwnerCnic.trim() || undefined,
        planId: newPlanId,
        billingCycle: newBillingCycle,
      });
      showToast(
        res.assignedImmediately
          ? `Created "${res.shop.name}" and assigned directly to ${res.shop.merchantEmail}.`
          : `Created "${res.shop.name}" with Pending Activation invite for ${res.shop.merchantEmail}.`,
        'success'
      );
      setCreateModalOpen(false);
      resetCreateForm();
      await loadShops();
    } catch (err: any) {
      setCreateError(err?.message || 'Failed to create and assign shop.');
    } finally {
      setCreatingShop(false);
    }
  };

  const handleSyncOwnershipSchema = async () => {
    setSchemaSyncing(true);
    setActionError(null);
    try {
      const res = await migrateAllShopsOwnershipSchemaAdmin();
      showToast(
        `Ownership sync complete: ${res.updatedShops}/${res.totalShops} shop(s) normalized, ${res.syncedMembers} member record(s) synced.`,
        'success'
      );
      await loadShops();
    } catch (err: any) {
      const msg = err?.message || 'Failed to sync ownership schema.';
      setActionError(msg);
      showToast(msg, 'error');
    } finally {
      setSchemaSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Shops Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create &amp; assign stores, inspect tenant dashboards, manage subscriptions, or migrate legacy data.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              resetCreateForm();
              setCreateModalOpen(true);
            }}
            className="px-4 py-2.5 bg-[#065F46] hover:bg-emerald-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            Create &amp; Assign Shop
          </button>
          <button
            type="button"
            onClick={handleSyncOwnershipSchema}
            disabled={schemaSyncing}
            className="px-3.5 py-2.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-50"
          >
            {schemaSyncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            Sync Ownership Schema
          </button>
          <button
            type="button"
            onClick={() => setMigrateModalOpen(true)}
            disabled={migrating}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition"
          >
            {migrating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
            Migrate Legacy Store -&gt; Tenant
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-red-500 hover:text-red-800 font-bold"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {migrationError && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
          {migrationError}
        </div>
      )}

      {/* Migration Summary Card */}
      {migrationResult && (
        <div className="bg-white border border-emerald-300 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Legacy Migration Report ({migrationResult.shopSlug}) —{' '}
                <span className={migrationResult.success ? 'text-emerald-700' : 'text-amber-700'}>
                  {migrationResult.success ? 'Verified Success' : 'Completed With Warnings'}
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                Idempotent transfer complete ({migrationResult.migratedCounts.orderTracking} tracking docs indexed). Legacy collections preserved untouched.
              </p>
            </div>
            <button
              type="button"
              onClick={downloadBackup}
              className="px-3.5 py-2 border border-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" />
              Download Legacy JSON Backup
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
            <div className="p-2.5 bg-slate-50 rounded-lg">Products: <strong>{migrationResult.migratedCounts.products}</strong></div>
            <div className="p-2.5 bg-slate-50 rounded-lg">Categories: <strong>{migrationResult.migratedCounts.categories}</strong></div>
            <div className="p-2.5 bg-slate-50 rounded-lg">Banners: <strong>{migrationResult.migratedCounts.banners}</strong></div>
            <div className="p-2.5 bg-slate-50 rounded-lg">Orders: <strong>{migrationResult.migratedCounts.orders}</strong></div>
            <div className="p-2.5 bg-slate-50 rounded-lg">Coupons: <strong>{migrationResult.migratedCounts.coupons}</strong></div>
          </div>

          {Object.keys(migrationResult.verifiedCounts || {}).length > 0 && (
            <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-600 flex flex-wrap gap-3">
              {Object.entries(migrationResult.verifiedCounts).map(([col, v]) => (
                <span key={col} className={v.matched ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                  {col}: {v.actual}/{v.expectedMin} {v.matched ? 'OK' : 'MISMATCH'}
                </span>
              ))}
            </div>
          )}

          {Object.values(migrationResult.skippedRecords || {}).some((n) => n > 0) && (
            <p className="text-[11px] text-slate-500">
              Already-present records skipped idempotently:{' '}
              {Object.entries(migrationResult.skippedRecords)
                .filter(([, count]) => count > 0)
                .map(([col, count]) => `${col} (${count})`)
                .join(', ')}
            </p>
          )}

          {(migrationResult.failedRecords?.length > 0 || migrationResult.errors?.length > 0) && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 space-y-1">
              {migrationResult.failedRecords?.map((f, i) => (
                <p key={i}>
                  Failed {f.collection}/{f.id}: {f.error}
                </p>
              ))}
              {migrationResult.errors?.map((e, i) => (
                <p key={`err-${i}`}>{e}</p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Industry Totals Banner (Clickable Vertical Filters) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-xs">
        {[
          { key: 'retail', label: 'Retail & Kiryana' },
          { key: 'wholesale', label: 'Wholesale / Dist.' },
          { key: 'micro_vendor', label: 'Micro-Vendors' },
          { key: 'home_seller', label: 'Home Sellers' },
          { key: 'service_provider', label: 'Service & Repair' },
          { key: 'gym', label: 'Gyms & Fitness' },
          { key: 'clinic', label: 'Clinics & Medical' },
          { key: 'carwash', label: 'Car Wash' },
          { key: 'car_dealer', label: 'Car Showrooms' },
          { key: 'barber', label: 'Barber & Salons' },
          { key: 'milk_shop', label: 'Dairy & Milk' },
        ].map((v) => {
          const matching = shops.filter((s) => matchesGroup(s, v.key));
          const activeCount = matching.filter((s) => s.status === 'active').length;
          const isSelected = groupFilter === v.key;
          return (
            <button
              key={v.key}
              type="button"
              onClick={() => {
                const next = isSelected ? 'all' : v.key;
                setGroupFilter(next);
                setBusinessTypeFilter('all');
                setPage(1);
                if (next === 'all') {
                  const copy = new URLSearchParams(searchParams);
                  copy.delete('group');
                  setSearchParams(copy, { replace: true });
                } else {
                  const copy = new URLSearchParams(searchParams);
                  copy.set('group', next);
                  setSearchParams(copy, { replace: true });
                }
              }}
              className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between text-left transition cursor-pointer ${
                isSelected
                  ? 'bg-[#065F46] border-[#065F46] text-white'
                  : 'bg-white border-slate-200 hover:border-[#065F46] text-slate-900'
              }`}
            >
              <div className="min-w-0 pr-2">
                <p className={`font-semibold truncate ${isSelected ? 'text-white' : 'text-slate-600'}`}>{v.label}</p>
                <p className={`text-[10px] tabular-nums ${isSelected ? 'text-emerald-100' : 'text-emerald-700'}`}>
                  {activeCount} active
                </p>
              </div>
              <span className="font-extrabold tabular-nums text-sm">{matching.length}</span>
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            placeholder="Search shop, slug, or owner email..."
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-[#065F46] focus:outline-none"
          />
        </div>
        <select
          value={provinceFilter}
          onChange={(e) => { setProvinceFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
        >
          <option value="all">All Provinces</option>
          {Array.from(new Set(PAKISTAN_LOCATIONS.map((l) => l.province))).sort().map((prov) => (
            <option key={prov} value={prov}>{prov}</option>
          ))}
        </select>
        <CitySelect
          value={cityFilter}
          onChange={(v) => { setCityFilter(v); setPage(1); }}
          includeAllOption
          allLabel="All Cities"
          placeholder="Filter city..."
        />
        <select
          value={businessTypeFilter}
          onChange={(e) => { setBusinessTypeFilter(e.target.value as any); setPage(1); }}
          className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
        >
          <option value="all">All Store Types</option>
          {BUSINESS_TYPE_OPTIONS.map((bt) => (
            <option key={bt.value} value={bt.value}>{bt.label}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value as any); setPage(1); }}
          className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
        >
          <option value="all">All Shop Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
        </select>
        <select
          value={subFilter}
          onChange={(e) => { setSubFilter(e.target.value as any); setPage(1); }}
          className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
        >
          <option value="all">All Subscription States</option>
          <option value="active_sub">Active Subscription</option>
          <option value="trial">Trial Stores</option>
          <option value="paid">Paid Tiers</option>
          <option value="free">Free / Comp Tier</option>
          <option value="expired">Expired</option>
        </select>
        <select
          value={planFilter}
          onChange={(e) => { setPlanFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
        >
          <option value="all">All Plans</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
        >
          <option value="newest">Sort: Newest Registered</option>
          <option value="name">Sort: Shop Name (A-Z)</option>
          <option value="products">Sort: Most Products</option>
          <option value="orders">Sort: Most Orders</option>
        </select>
      </div>

      {/* Shops Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center text-xs text-slate-500 gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" /> Loading shops...
          </div>
        ) : paginated.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500">
            No matching tenant shops found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Shop &amp; Slug</th>
                  <th className="py-3 px-4">Owner</th>
                  <th className="py-3 px-4">Plan &amp; Expiry</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Products / Orders</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        {s.logoUrl ? (
                          <SafeImage src={s.logoUrl} alt={s.name} className="w-9 h-9 rounded-lg object-cover border border-slate-200" />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-[#065F46] text-white flex items-center justify-center font-bold">
                            {s.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <Link to={`/super-admin/shops/${s.id}`} className="font-bold text-slate-900 hover:text-[#065F46]">
                            {s.name}
                          </Link>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[11px] font-mono text-slate-500">
                              {buildIndustryPublicPath(s.slug, s.businessType)}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                              {BUSINESS_TYPE_OPTIONS.find((b) => b.value === (s.businessType || 'general_store'))?.label || 'General Store'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800">{s.ownerName || 'Merchant'}</p>
                      <p className="text-[11px] text-slate-500">{s.merchantEmail || s.ownerEmail}</p>
                      {(s.ownerUid || s.merchantUid || s.ownerId) && (
                        <p className="text-[10px] font-mono text-slate-400">
                          UID: {String(s.ownerUid || s.merchantUid || s.ownerId).slice(0, 12)}...
                        </p>
                      )}
                      <p className="text-[11px] text-slate-400">
                        {s.ownerPhone || 'No phone'} · {s.city || 'N/A'}
                      </p>
                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        {(() => {
                          const cnicAudit = auditShopCnicStatus(s);
                          return (
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                cnicAudit === 'verified'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : cnicAudit === 'released'
                                  ? 'bg-slate-100 text-slate-600'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {cnicAudit === 'verified'
                                ? `CNIC: ${s.cnicMasked || 'Verified'}`
                                : cnicAudit === 'released'
                                ? 'CNIC Released'
                                : 'CNIC Audit Pending'}
                            </span>
                          );
                        })()}
                        {(() => {
                          const hasUid = Boolean(s.ownerUid || s.merchantUid || s.ownerId);
                          const assignState =
                            s.assignmentStatus ||
                            (hasUid ? 'assigned' : s.merchantEmail || s.ownerEmail ? 'pending_merchant_activation' : 'unassigned');
                          return (
                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                assignState === 'assigned'
                                  ? 'bg-sky-100 text-sky-800'
                                  : assignState === 'pending_merchant_activation'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {assignState === 'assigned' ? (
                                <>
                                  <UserCheck className="w-2.5 h-2.5" /> Assigned
                                </>
                              ) : assignState === 'pending_merchant_activation' ? (
                                <>
                                  <Clock className="w-2.5 h-2.5" /> Pending Activation
                                </>
                              ) : (
                                'Unassigned'
                              )}
                            </span>
                          );
                        })()}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {(() => {
                        const st = getShopSubscriptionStatus(s);
                        return (
                          <>
                            <p className="font-semibold text-slate-900">
                              {s.subscription?.planName || 'Starter'}
                              {st.isTrial && !st.isTrialExpired && ` · ${st.daysRemaining}d trial`}
                              {st.isTrialExpired && ' · Trial Expired'}
                              {s.subscription?.convertedFromTrial && ' · Converted'}
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              Exp: {s.subscription?.expiryDate ? new Date(s.subscription.expiryDate).toLocaleDateString('en-PK') : 'N/A'}
                            </p>
                          </>
                        );
                      })()}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 font-bold uppercase text-[11px] ${
                          s.status === 'active'
                            ? 'text-emerald-700'
                            : s.status === 'suspended'
                            ? 'text-red-600'
                            : 'text-amber-700'
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">
                      <span className="font-bold text-slate-900">{s.usage?.productsCount || 0}</span> prod ·{' '}
                      <span className="font-bold text-slate-900">{s.usage?.ordersCount || 0}</span> ord
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/super-admin/shops/${s.id}`}
                          title="10-Tab Shop Profile"
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          to={`/dashboard?inspectShopId=${s.id}`}
                          title="Inspect Dashboard (Read-Only)"
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          to={buildIndustryPublicPath(s.slug, s.businessType)}
                          target="_blank"
                          title="Open Public Portal"
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        {s.status === 'active' ? (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => handleShopStatusChange(s, 'suspended')}
                            title="Suspend Shop"
                            className="p-1.5 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50 disabled:opacity-40"
                          >
                            <PauseCircle className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => handleShopStatusChange(s, 'active')}
                            title="Activate Shop"
                            className="p-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setPlanModalShop(s);
                            setSelectedPlanId(s.subscription?.planId || 'starter');
                          }}
                          className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold"
                        >
                          Plan
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(s)}
                          title="Delete Shop"
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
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
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>
              Page {page} of {totalPages} ({filtered.length} shops)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 border border-slate-200 rounded-lg disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 border border-slate-200 rounded-lg disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Change / Extend Plan Modal */}
      {planModalShop && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">
              Manage Subscription: {planModalShop.name}
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Subscription Plan</label>
                <select
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} (Rs. {p.monthlyPrice}/mo)</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cycle</label>
                  <select
                    value={billingCycle}
                    onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Duration (Days)</label>
                  <input
                    type="number"
                    min={1}
                    value={extraDays}
                    onChange={(e) => setExtraDays(Number(e.target.value) || 30)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={freeOverride}
                  onChange={(e) => setFreeOverride(e.target.checked)}
                />
                Assign as Free Comp / Override (Rs. 0)
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleQuickExtend}
                className="px-3 py-2 border border-emerald-300 text-emerald-800 rounded-lg text-xs font-bold hover:bg-emerald-50 mr-auto disabled:opacity-40"
              >
                +30 Days Quick Extend
              </button>
              <button
                type="button"
                onClick={() => setPlanModalShop(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleApplyPlan}
                className="px-4 py-2 bg-[#065F46] text-white rounded-lg text-xs font-bold"
              >
                {actionBusy ? 'Saving...' : 'Save Subscription'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Shop Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-red-200 max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-extrabold text-red-700">Delete Shop Permanently</h3>
            <p className="text-xs text-slate-600">
              This removes <strong>{deleteTarget.name}</strong> and all products, orders, settings, and slug reservation. Type{' '}
              <code className="font-mono font-bold text-slate-900">{deleteTarget.slug}</code> to confirm.
            </p>
            <input
              type="text"
              value={deleteConfirmSlug}
              onChange={(e) => setDeleteConfirmSlug(e.target.value)}
              placeholder={deleteTarget.slug}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => { setDeleteTarget(null); setDeleteConfirmSlug(''); }}
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy || deleteConfirmSlug !== deleteTarget.slug}
                onClick={handleDeleteShop}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold"
              >
                {actionBusy ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Migration Confirmation Modal */}
      {migrateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">Confirm Legacy Store Migration</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will idempotently copy legacy top-level collections (products, categories, banners, coupons, orders, settings) into the isolated legacy flagship tenant (<code className="font-mono font-bold">/shops/bazaarpk</code>), generate non-PII tracking tokens, sync its public mirror, and generate a downloadable JSON backup. Existing tenant documents are skipped safely.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMigrateModalOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={migrating}
                onClick={handleRunMigration}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold disabled:opacity-50"
              >
                {migrating ? 'Migrating & Verifying...' : 'Run Idempotent Migration'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create & Assign Shop Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateAssignedShop}
            className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-6 space-y-4 my-8"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Create &amp; Assign Shop (Super Admin)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Binds registered accounts immediately via Firebase UID, or sends a verified activation invitation for new emails.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium">
                {createError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Store Name *</label>
                <input
                  type="text"
                  required
                  value={newShopName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewShopName(val);
                    if (!newSlugTouched) setNewShopSlug(sanitizeShopSlug(val));
                  }}
                  placeholder="Karachi Optics Store"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Store URL Slug *</label>
                <input
                  type="text"
                  required
                  value={newShopSlug}
                  onChange={(e) => {
                    setNewSlugTouched(true);
                    setNewShopSlug(sanitizeShopSlug(e.target.value));
                  }}
                  placeholder="karachi-optics"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">
                  Merchant Login Email *
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={newMerchantEmail}
                    onChange={(e) => {
                      setNewMerchantEmail(e.target.value);
                      if (emailLookupInfo && emailLookupInfo.checkedEmail !== e.target.value.trim().toLowerCase()) {
                        setEmailLookupInfo(null);
                      }
                    }}
                    onBlur={() => handleLookupMerchantEmail()}
                    placeholder="merchant@example.com"
                    className="flex-1 px-3 py-2 border border-slate-200 rounded-lg"
                  />
                  <button
                    type="button"
                    disabled={emailLookupLoading}
                    onClick={() => handleLookupMerchantEmail()}
                    className="px-3 py-2 border border-slate-300 hover:bg-slate-50 rounded-lg font-semibold whitespace-nowrap"
                  >
                    {emailLookupLoading ? 'Checking...' : 'Check UID'}
                  </button>
                </div>
                {emailLookupInfo && (
                  <p
                    className={`mt-1 text-[11px] font-semibold ${
                      emailLookupInfo.found ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {emailLookupInfo.found
                      ? `Registered user found (UID: ${emailLookupInfo.uid}) — store will open immediately on login.`
                      : 'No registered user found yet — store will be created with Pending Activation invitation until the owner verifies this email.'}
                  </p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Business Industry *</label>
                <select
                  value={newBusinessType}
                  onChange={(e) => setNewBusinessType(e.target.value as BusinessType)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {BUSINESS_TYPE_OPTIONS.map((bt) => (
                    <option key={bt.value} value={bt.value}>
                      {bt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Owner Name</label>
                <input
                  type="text"
                  value={newOwnerName}
                  onChange={(e) => setNewOwnerName(e.target.value)}
                  placeholder="Owner full name"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Owner Mobile / WhatsApp</label>
                <input
                  type="tel"
                  value={newOwnerPhone}
                  onChange={(e) => setNewOwnerPhone(e.target.value)}
                  placeholder="0300 1234567"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Owner CNIC (Optional)</label>
                <input
                  type="text"
                  maxLength={15}
                  value={newOwnerCnic}
                  onChange={(e) => setNewOwnerCnic(formatCnicInput(e.target.value))}
                  placeholder="35202-1234567-1"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">City *</label>
                <CitySelect value={newCity} onChange={setNewCity} required placeholder="Select city..." />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="Plot 12, Gulberg, Lahore"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Initial Subscription Plan</label>
                <select
                  value={newPlanId}
                  onChange={(e) => setNewPlanId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.monthlyPrice === 0 ? 'Free / Trial' : `Rs. ${p.monthlyPrice}/mo`})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Billing Cycle</label>
                <select
                  value={newBillingCycle}
                  onChange={(e) => setNewBillingCycle(e.target.value as BillingCycle)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingShop}
                className="px-4 py-2 bg-[#065F46] hover:bg-emerald-900 disabled:opacity-50 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
              >
                {creatingShop && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {creatingShop ? 'Provisioning...' : 'Create & Assign Shop'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
