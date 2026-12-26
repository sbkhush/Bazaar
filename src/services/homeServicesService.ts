import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db, auth } from '../firebase/config';
import {
  logFirebasePermissionDiagnostic,
  OperationType,
} from '../firebase/errorHandler';
import type {
  HomeServiceAdminConfig,
  HomeServiceAreaEntry,
  HomeServiceBooking,
  HomeServiceBookingTrackingPublic,
  HomeServiceCategory,
  HomeServiceCustomLocation,
  HomeServiceCustomer,
  HomeServiceItem,
  HomeServiceListingPublic,
  HomeServiceManualPaymentAccount,
  HomeServiceMarketplaceReport,
  HomeServiceMarketplaceSettings,
  HomeServiceNotification,
  HomeServicePayment,
  HomeServicePaymentAuditEntry,
  HomeServiceProviderPublic,
  HomeServiceQuotation,
  HomeServiceReview,
  HomeServiceSettings,
  HomeServiceStatusHistoryEntry,
  HomeServiceTechnician,
  ServiceBookingStatus,
  ServicePaymentMethod,
  ServiceProviderVerificationStatus,
} from '../types/homeServices';
import {
  DEFAULT_HOME_SERVICE_CATEGORIES,
  DEFAULT_HOME_SERVICE_MARKETPLACE_SETTINGS,
  DEFAULT_SERVICE_PAYMENT_TEMPLATES,
  calculateQuotationTotal,
  canTransitionServiceBookingStatus,
  findTechnicianScheduleConflict,
  generateQuotationNumber,
  generateServiceBookingNumber,
  getActiveServicePaymentAccounts,
  normalizePakistanPhone,
  roundServicePkr,
  sanitizeServiceText,
  slugifyServiceValue,
} from '../utils/homeServicesDomain';
import { uploadHomeServiceProof } from './storageService';

function stripUndefined<T extends Record<string, any>>(obj: T): T {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)) {
      out[k] = stripUndefined(v);
    } else {
      out[k] = v;
    }
  }
  return out as T;
}

export async function sha256Hex(input: string): Promise<string> {
  const enc = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSecureToken(bytes = 24): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

function toPhoneKey(rawPhone: string): string {
  const norm = normalizePakistanPhone(rawPhone);
  return norm || rawPhone.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20) || 'unknown';
}

function actorInfo() {
  return {
    actorUid: auth.currentUser?.uid || undefined,
    actorEmail: auth.currentUser?.email || undefined,
  };
}

// ============================================================================
// GLOBAL CATEGORIES, LOCATIONS & MARKETPLACE SETTINGS
// ============================================================================

export async function getHomeServiceMarketplaceSettings(): Promise<HomeServiceMarketplaceSettings> {
  try {
    const snap = await getDoc(doc(db, 'serviceMarketplaceSettings', 'global'));
    if (snap.exists()) {
      const d = snap.data() as Partial<HomeServiceMarketplaceSettings>;
      return {
        ...DEFAULT_HOME_SERVICE_MARKETPLACE_SETTINGS,
        ...d,
        id: 'global',
        defaultLimits: {
          free: {
            ...DEFAULT_HOME_SERVICE_MARKETPLACE_SETTINGS.defaultLimits.free,
            ...(d.defaultLimits?.free || {}),
          },
          basic: {
            ...DEFAULT_HOME_SERVICE_MARKETPLACE_SETTINGS.defaultLimits.basic,
            ...(d.defaultLimits?.basic || {}),
          },
          professional: {
            ...DEFAULT_HOME_SERVICE_MARKETPLACE_SETTINGS.defaultLimits.professional,
            ...(d.defaultLimits?.professional || {}),
          },
          business: {
            ...DEFAULT_HOME_SERVICE_MARKETPLACE_SETTINGS.defaultLimits.business,
            ...(d.defaultLimits?.business || {}),
          },
        },
      };
    }
  } catch (err) {
    console.warn('[homeServices] marketplace settings fallback:', err);
  }
  return DEFAULT_HOME_SERVICE_MARKETPLACE_SETTINGS;
}

export async function saveHomeServiceMarketplaceSettings(
  settings: Omit<HomeServiceMarketplaceSettings, 'id'>
): Promise<HomeServiceMarketplaceSettings> {
  const now = new Date().toISOString();
  const payload: HomeServiceMarketplaceSettings = {
    ...settings,
    id: 'global',
    updatedAt: now,
    updatedBy: auth.currentUser?.email || auth.currentUser?.uid || 'super_admin',
  };
  await setDoc(doc(db, 'serviceMarketplaceSettings', 'global'), stripUndefined(payload), {
    merge: true,
  });
  return payload;
}

export async function listHomeServiceCategories(includeInactive = false): Promise<HomeServiceCategory[]> {
  try {
    const colRef = collection(db, 'serviceCategories');
    const q = includeInactive
      ? query(colRef, orderBy('order', 'asc'), limit(150))
      : query(colRef, where('isActive', '==', true), limit(150));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<HomeServiceCategory, 'id'>) }));
      return items.sort((a, b) => (a.order || 999) - (b.order || 999));
    }
  } catch (err) {
    console.warn('[homeServices] categories read failed, falling back to built-in catalog:', err);
  }
  return includeInactive
    ? DEFAULT_HOME_SERVICE_CATEGORIES
    : DEFAULT_HOME_SERVICE_CATEGORIES.filter((c) => c.isActive);
}

export async function seedDefaultHomeServiceCategories(): Promise<number> {
  const now = new Date().toISOString();
  const batch = writeBatch(db);
  let count = 0;
  for (const cat of DEFAULT_HOME_SERVICE_CATEGORIES) {
    const ref = doc(db, 'serviceCategories', cat.id);
    batch.set(
      ref,
      stripUndefined({
        ...cat,
        createdAt: cat.createdAt || now,
        updatedAt: now,
      }),
      { merge: true }
    );
    count += 1;
  }
  await batch.commit();
  return count;
}

export async function saveHomeServiceCategory(
  input: Omit<HomeServiceCategory, 'id' | 'slug'> & { id?: string; slug?: string }
): Promise<HomeServiceCategory> {
  const now = new Date().toISOString();
  const slug = slugifyServiceValue(input.slug || input.name) || makeId('cat');
  const id = input.id || slug;
  const payload: HomeServiceCategory = {
    id,
    slug,
    name: sanitizeServiceText(input.name, 80),
    nameUr: input.nameUr ? sanitizeServiceText(input.nameUr, 80) : undefined,
    description: input.description ? sanitizeServiceText(input.description, 300) : undefined,
    iconKey: input.iconKey ? sanitizeServiceText(input.iconKey, 40) : undefined,
    suggestedServices: (input.suggestedServices || [])
      .map((s) => sanitizeServiceText(s, 80))
      .filter(Boolean)
      .slice(0, 20),
    order: Number(input.order) || 100,
    isActive: Boolean(input.isActive),
    createdAt: input.createdAt || now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'serviceCategories', id), stripUndefined(payload), { merge: true });
  return payload;
}

export async function deleteHomeServiceCategory(categoryId: string): Promise<void> {
  await deleteDoc(doc(db, 'serviceCategories', categoryId));
}

export async function listCustomServiceLocations(
  includeInactive = false
): Promise<HomeServiceCustomLocation[]> {
  try {
    const colRef = collection(db, 'serviceLocations');
    const q = includeInactive
      ? query(colRef, limit(500))
      : query(colRef, where('isActive', '==', true), limit(500));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<HomeServiceCustomLocation, 'id'>) }))
      .sort((a, b) => `${a.province}${a.city}${a.area || ''}`.localeCompare(`${b.province}${b.city}${b.area || ''}`));
  } catch (err) {
    console.warn('[homeServices] custom locations read failed:', err);
    return [];
  }
}

export async function saveCustomServiceLocation(
  input: Omit<HomeServiceCustomLocation, 'id' | 'provinceSlug' | 'citySlug'> & { id?: string }
): Promise<HomeServiceCustomLocation> {
  const now = new Date().toISOString();
  const province = sanitizeServiceText(input.province, 80);
  const city = sanitizeServiceText(input.city, 80);
  const provinceSlug = slugifyServiceValue(province);
  const citySlug = slugifyServiceValue(city);
  const areaSlug = input.area ? slugifyServiceValue(input.area) : '';
  const id = input.id || [provinceSlug, citySlug, areaSlug || 'city'].filter(Boolean).join('_').slice(0, 100);
  const payload: HomeServiceCustomLocation = {
    id,
    province,
    provinceSlug,
    district: input.district ? sanitizeServiceText(input.district, 80) : undefined,
    city,
    citySlug,
    area: input.area ? sanitizeServiceText(input.area, 100) : undefined,
    locality: input.locality ? sanitizeServiceText(input.locality, 100) : undefined,
    housingSociety: input.housingSociety ? sanitizeServiceText(input.housingSociety, 100) : undefined,
    isActive: Boolean(input.isActive),
    createdAt: input.createdAt || now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'serviceLocations', id), stripUndefined(payload), { merge: true });
  return payload;
}

export async function deleteCustomServiceLocation(locationId: string): Promise<void> {
  await deleteDoc(doc(db, 'serviceLocations', locationId));
}

// ============================================================================
// PUBLIC MARKETPLACE PROVIDERS & SERVICE LISTINGS
// ============================================================================

export interface MarketplaceProviderFilters {
  categoryId?: string;
  province?: string;
  city?: string;
  area?: string;
  emergencyOnly?: boolean;
  verifiedOnly?: boolean;
  entityType?: 'individual' | 'company' | 'agency' | 'team' | '';
  minRating?: number;
  maxPrice?: number;
  search?: string;
  pageSize?: number;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
}

export async function queryPublicServiceProviders(filters: MarketplaceProviderFilters = {}): Promise<{
  providers: HomeServiceProviderPublic[];
  nextCursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}> {
  const pageSize = Math.min(60, Math.max(6, filters.pageSize || 24));
  const constraints: QueryConstraint[] = [
    where('isActive', '==', true),
    where('verificationStatus', '==', 'approved'),
  ];
  if (filters.province) {
    constraints.push(where('province', '==', filters.province));
  }
  if (filters.city) {
    constraints.push(where('city', '==', filters.city));
  }
  if (filters.categoryId) {
    constraints.push(where('categoryIds', 'array-contains', filters.categoryId));
  }
  if (filters.emergencyOnly) {
    constraints.push(where('emergencyAvailable', '==', true));
  }
  if (filters.cursor) {
    constraints.push(startAfter(filters.cursor));
  }
  constraints.push(limit(pageSize + 1));

  const snap = await getDocs(query(collection(db, 'serviceProviders'), ...constraints));
  const hasMore = snap.docs.length > pageSize;
  const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
  let providers = pageDocs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<HomeServiceProviderPublic, 'id'>),
  }));

  if (filters.entityType) {
    providers = providers.filter((p) => p.businessEntityType === filters.entityType);
  }
  if (filters.area) {
    const areaNeedle = filters.area.toLowerCase();
    providers = providers.filter(
      (p) =>
        (p.area || '').toLowerCase().includes(areaNeedle) ||
        (p.coverageAreas || []).some(
          (a) =>
            (a.area || '').toLowerCase().includes(areaNeedle) ||
            (a.label || '').toLowerCase().includes(areaNeedle) ||
            (a.housingSociety || '').toLowerCase().includes(areaNeedle)
        )
    );
  }
  if (filters.minRating && filters.minRating > 0) {
    providers = providers.filter((p) => (p.ratingAvg || 0) >= filters.minRating!);
  }
  if (filters.maxPrice && filters.maxPrice > 0) {
    providers = providers.filter((p) => typeof p.minPrice !== 'number' || p.minPrice <= filters.maxPrice!);
  }
  if (filters.search) {
    const q = filters.search.toLowerCase().trim();
    providers = providers.filter((p) =>
      `${p.businessName} ${p.description} ${p.primaryCategoryName} ${(p.categoryNames || []).join(' ')} ${p.city} ${p.area || ''} ${p.province}`
        .toLowerCase()
        .includes(q)
    );
  }

  providers.sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    if ((b.ratingAvg || 0) !== (a.ratingAvg || 0)) return (b.ratingAvg || 0) - (a.ratingAvg || 0);
    return (b.completedJobsCount || 0) - (a.completedJobsCount || 0);
  });

  return {
    providers,
    nextCursor: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
    hasMore,
  };
}

export async function queryPublicServiceListings(params: {
  categoryId?: string;
  province?: string;
  city?: string;
  emergencyOnly?: boolean;
  maxPrice?: number;
  search?: string;
  limitCount?: number;
}): Promise<HomeServiceListingPublic[]> {
  const maxItems = Math.min(80, Math.max(10, params.limitCount || 40));
  const constraints: QueryConstraint[] = [
    where('isActive', '==', true),
    where('providerIsActive', '==', true),
    where('providerVerified', '==', true),
  ];
  if (params.categoryId) constraints.push(where('categoryId', '==', params.categoryId));
  if (params.province) constraints.push(where('providerProvince', '==', params.province));
  if (params.city) constraints.push(where('providerCity', '==', params.city));
  if (params.emergencyOnly) constraints.push(where('emergencyAvailable', '==', true));
  constraints.push(limit(maxItems));

  const snap = await getDocs(query(collection(db, 'serviceListings'), ...constraints));
  let listings = snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<HomeServiceListingPublic, 'id'>),
  }));

  if (params.maxPrice && params.maxPrice > 0) {
    listings = listings.filter((l) => l.pricingType === 'quotation' || l.price <= params.maxPrice!);
  }
  if (params.search) {
    const q = params.search.toLowerCase().trim();
    listings = listings.filter((l) =>
      `${l.title} ${l.description} ${l.categoryName} ${l.providerName} ${l.providerCity} ${(l.serviceAreas || []).join(' ')}`
        .toLowerCase()
        .includes(q)
    );
  }
  return listings;
}

export async function getServiceProviderBySlug(slug: string): Promise<HomeServiceProviderPublic | null> {
  const clean = slugifyServiceValue(slug);
  if (!clean) return null;
  // Fast direct read when slug === shopId (standard registration flow)
  try {
    const direct = await getDoc(doc(db, 'serviceProviders', clean));
    if (direct.exists()) {
      const data = direct.data() as Omit<HomeServiceProviderPublic, 'id'>;
      if (data.isActive === true && data.verificationStatus === 'approved') {
        return { id: direct.id, ...data };
      }
      return null;
    }
  } catch {
    // May be unapproved or private; fall back to slug query for approved public profile
  }
  try {
    const q = query(
      collection(db, 'serviceProviders'),
      where('slug', '==', clean),
      where('isActive', '==', true),
      where('verificationStatus', '==', 'approved'),
      limit(1)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const d = snap.docs[0];
      return { id: d.id, ...(d.data() as Omit<HomeServiceProviderPublic, 'id'>) };
    }
  } catch (err) {
    console.warn('[homeServices] getServiceProviderBySlug query error:', err);
  }
  return null;
}

export async function getServiceProviderById(shopId: string): Promise<HomeServiceProviderPublic | null> {
  const snap = await getDoc(doc(db, 'serviceProviders', shopId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<HomeServiceProviderPublic, 'id'>) };
}

export async function getPublicProviderPaymentOptions(shopId: string): Promise<{
  cashEnabled: boolean;
  accounts: HomeServiceManualPaymentAccount[];
}> {
  // Public storefront reads safe non-secret payment info from shops/{shopId}/settings/public
  try {
    const pubSnap = await getDoc(doc(db, 'shops', shopId, 'settings', 'public'));
    if (pubSnap.exists()) {
      const hs = pubSnap.data()?.homeServicesPaymentOptions;
      if (hs) {
        return {
          cashEnabled: hs.cashEnabled !== false,
          accounts: getActiveServicePaymentAccounts(hs.manualPaymentAccounts),
        };
      }
    }
  } catch {
    // Fall back to cash-only default if not configured
  }
  return { cashEnabled: true, accounts: [] };
}

// ============================================================================
// PROVIDER PROFILE, SETTINGS & PUBLIC LISTING SYNC
// ============================================================================

export function defaultHomeServiceSettings(shopId: string): HomeServiceSettings {
  return {
    id: 'general',
    shopId,
    bookingPrefix: 'SRV',
    cashEnabled: true,
    allowGuestBookings: true,
    autoConfirmAvailabilityCheck: true,
    whatsappCloudConfigured: false,
    manualPaymentAccounts: {
      jazzcash: { ...DEFAULT_SERVICE_PAYMENT_TEMPLATES.jazzcash },
      easypaisa: { ...DEFAULT_SERVICE_PAYMENT_TEMPLATES.easypaisa },
      bank_transfer: { ...DEFAULT_SERVICE_PAYMENT_TEMPLATES.bank_transfer },
      other_manual: { ...DEFAULT_SERVICE_PAYMENT_TEMPLATES.other_manual },
    },
    branding: {
      primaryColor: '#0f766e',
      accentColor: '#0284c7',
      layout: 'modern',
      tagline: '',
    },
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    workingHours: '09:00 AM - 08:00 PM',
    emergencyAvailable: false,
    coverageAreas: [],
    updatedAt: new Date().toISOString(),
  };
}

export async function getHomeServiceSettings(shopId: string): Promise<HomeServiceSettings> {
  try {
    const snap = await getDoc(doc(db, 'shops', shopId, 'serviceSettings', 'general'));
    if (snap.exists()) {
      const base = defaultHomeServiceSettings(shopId);
      const data = snap.data() as Partial<HomeServiceSettings>;
      return {
        ...base,
        ...data,
        id: 'general',
        shopId,
        branding: { ...base.branding, ...(data.branding || {}) },
        manualPaymentAccounts: {
          ...base.manualPaymentAccounts,
          ...(data.manualPaymentAccounts || {}),
        },
      };
    }
  } catch (err) {
    console.warn('[homeServices] getHomeServiceSettings failed:', err);
  }
  return defaultHomeServiceSettings(shopId);
}

export async function saveHomeServiceSettings(
  shopId: string,
  settings: Partial<HomeServiceSettings>
): Promise<HomeServiceSettings> {
  const existing = await getHomeServiceSettings(shopId);
  const now = new Date().toISOString();
  const merged: HomeServiceSettings = {
    ...existing,
    ...settings,
    id: 'general',
    shopId,
    branding: { ...existing.branding, ...(settings.branding || {}) },
    manualPaymentAccounts: {
      ...existing.manualPaymentAccounts,
      ...(settings.manualPaymentAccounts || {}),
    },
    updatedAt: now,
  };
  try {
    await setDoc(doc(db, 'shops', shopId, 'serviceSettings', 'general'), stripUndefined(merged), {
      merge: true,
    });
  } catch (err) {
    logFirebasePermissionDiagnostic({
      error: err,
      collectionPath: `shops/${shopId}/serviceSettings/general`,
      operationType: OperationType.WRITE,
      step: 'save_service_settings',
      businessId: shopId,
      businessType: 'home_services',
    });
    throw err;
  }

  // Mirror customer-facing manual transfer accounts (explicitly enabled by provider) to public storefront settings
  const activeAccounts = getActiveServicePaymentAccounts(merged.manualPaymentAccounts);
  const activeMap: Partial<Record<Exclude<ServicePaymentMethod, 'cash'>, HomeServiceManualPaymentAccount>> = {};
  for (const acc of activeAccounts) {
    activeMap[acc.method] = acc;
  }
  await setDoc(
    doc(db, 'shops', shopId, 'settings', 'public'),
    stripUndefined({
      homeServicesPaymentOptions: {
        cashEnabled: merged.cashEnabled,
        manualPaymentAccounts: activeMap,
        updatedAt: now,
      },
      updatedAt: now,
    }),
    { merge: true }
  ).catch((err) => {
    logFirebasePermissionDiagnostic({
      error: err,
      collectionPath: `shops/${shopId}/settings/public`,
      operationType: OperationType.WRITE,
      step: 'mirror_service_payment_settings',
      businessId: shopId,
      businessType: 'home_services',
    });
  });

  // Sync non-restricted display fields to serviceProviders if profile exists
  try {
    const providerSnap = await getDoc(doc(db, 'serviceProviders', shopId));
    if (providerSnap.exists()) {
      await updateDoc(
        doc(db, 'serviceProviders', shopId),
        stripUndefined({
          branding: merged.branding,
          workingDays: merged.workingDays,
          workingHours: merged.workingHours,
          emergencyAvailable: merged.emergencyAvailable,
          coverageAreas: merged.coverageAreas,
          whatsappNumber: merged.whatsappContactNumber,
          manualPaymentMethodsActive: activeAccounts.map((a) => a.method),
          updatedAt: now,
        })
      );
    }
  } catch (err) {
    logFirebasePermissionDiagnostic({
      error: err,
      collectionPath: `serviceProviders/${shopId}`,
      operationType: OperationType.UPDATE,
      step: 'sync_service_settings_to_provider',
      businessId: shopId,
      businessType: 'home_services',
    });
  }
  return merged;
}

export async function createOrUpdateServiceProviderProfile(
  shopId: string,
  input: Omit<
    HomeServiceProviderPublic,
    | 'id'
    | 'shopId'
    | 'verificationStatus'
    | 'isFeatured'
    | 'ratingAvg'
    | 'ratingCount'
    | 'completedJobsCount'
    | 'servicesCount'
    | 'createdAt'
    | 'updatedAt'
  > & {
    verificationStatus?: ServiceProviderVerificationStatus;
  },
  _isInitialCreate = false
): Promise<HomeServiceProviderPublic> {
  const now = new Date().toISOString();
  const ref = doc(db, 'serviceProviders', shopId);
  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (err) {
    logFirebasePermissionDiagnostic({
      error: err,
      collectionPath: `serviceProviders/${shopId}`,
      operationType: OperationType.GET,
      step: 'read_existing_service_provider',
      businessId: shopId,
      businessType: 'home_services',
    });
    throw err;
  }

  // Only run initial create payload when the document truly does not exist.
  // Retrying with setDoc on an existing (or approved) profile would hit immutable verificationStatus/isFeatured rules.
  if (!existingSnap.exists()) {
    const payload: HomeServiceProviderPublic = {
      id: shopId,
      shopId,
      slug: slugifyServiceValue(input.slug),
      businessName: sanitizeServiceText(input.businessName, 120),
      ownerName: sanitizeServiceText(input.ownerName, 100),
      description: sanitizeServiceText(input.description, 1500),
      logoUrl: input.logoUrl,
      coverUrl: input.coverUrl,
      primaryCategoryId: input.primaryCategoryId,
      primaryCategoryName: sanitizeServiceText(input.primaryCategoryName, 80),
      categoryIds: Array.from(new Set([input.primaryCategoryId, ...(input.categoryIds || [])].filter(Boolean))),
      categoryNames: Array.from(new Set([input.primaryCategoryName, ...(input.categoryNames || [])].filter(Boolean))),
      businessEntityType: input.businessEntityType,
      province: sanitizeServiceText(input.province, 80),
      city: sanitizeServiceText(input.city, 80),
      district: input.district ? sanitizeServiceText(input.district, 80) : undefined,
      area: input.area ? sanitizeServiceText(input.area, 100) : undefined,
      address: input.address ? sanitizeServiceText(input.address, 250) : undefined,
      coverageAreas: input.coverageAreas || [],
      yearsExperience: Math.max(0, Math.min(80, Math.round(Number(input.yearsExperience) || 0))),
      workingDays: input.workingDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      workingHours: sanitizeServiceText(input.workingHours || '09:00 AM - 08:00 PM', 80),
      emergencyAvailable: Boolean(input.emergencyAvailable),
      publicPhone: input.publicPhone ? sanitizeServiceText(input.publicPhone, 25) : undefined,
      whatsappNumber: input.whatsappNumber ? sanitizeServiceText(input.whatsappNumber, 25) : undefined,
      verificationStatus: 'pending',
      isActive: input.isActive !== false,
      isFeatured: false,
      ratingAvg: 0,
      ratingCount: 0,
      completedJobsCount: 0,
      servicesCount: 0,
      branding: input.branding || {
        primaryColor: '#0f766e',
        accentColor: '#0284c7',
        layout: 'modern',
      },
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(ref, stripUndefined(payload));
    } catch (err) {
      logFirebasePermissionDiagnostic({
        error: err,
        collectionPath: `serviceProviders/${shopId}`,
        operationType: OperationType.CREATE,
        step: 'create_service_provider',
        businessId: shopId,
        businessType: 'home_services',
      });
      throw err;
    }
    return payload;
  }

  const prev = existingSnap.data() as HomeServiceProviderPublic;
  const updatePayload = stripUndefined({
    businessName: sanitizeServiceText(input.businessName, 120),
    ownerName: sanitizeServiceText(input.ownerName, 100),
    description: sanitizeServiceText(input.description, 1500),
    logoUrl: input.logoUrl,
    coverUrl: input.coverUrl,
    primaryCategoryId: input.primaryCategoryId,
    primaryCategoryName: sanitizeServiceText(input.primaryCategoryName, 80),
    categoryIds: Array.from(new Set([input.primaryCategoryId, ...(input.categoryIds || [])].filter(Boolean))),
    categoryNames: Array.from(new Set([input.primaryCategoryName, ...(input.categoryNames || [])].filter(Boolean))),
    businessEntityType: input.businessEntityType,
    province: sanitizeServiceText(input.province, 80),
    city: sanitizeServiceText(input.city, 80),
    district: input.district ? sanitizeServiceText(input.district, 80) : undefined,
    area: input.area ? sanitizeServiceText(input.area, 100) : undefined,
    address: input.address ? sanitizeServiceText(input.address, 250) : undefined,
    coverageAreas: input.coverageAreas || [],
    yearsExperience: Math.max(0, Math.min(80, Math.round(Number(input.yearsExperience) || 0))),
    workingDays: input.workingDays || prev.workingDays,
    workingHours: sanitizeServiceText(input.workingHours || prev.workingHours, 80),
    emergencyAvailable: Boolean(input.emergencyAvailable),
    publicPhone: input.publicPhone ? sanitizeServiceText(input.publicPhone, 25) : undefined,
    whatsappNumber: input.whatsappNumber ? sanitizeServiceText(input.whatsappNumber, 25) : undefined,
    isActive: input.isActive !== false,
    branding: input.branding || prev.branding,
    updatedAt: now,
  });
  try {
    await updateDoc(ref, updatePayload);
  } catch (err) {
    logFirebasePermissionDiagnostic({
      error: err,
      collectionPath: `serviceProviders/${shopId}`,
      operationType: OperationType.UPDATE,
      step: 'update_service_provider',
      businessId: shopId,
      businessType: 'home_services',
    });
    throw err;
  }
  const updated: HomeServiceProviderPublic = { ...prev, ...updatePayload, id: shopId, shopId };
  await syncAllProviderServiceListings(shopId, updated).catch((e) => {
    logFirebasePermissionDiagnostic({
      error: e,
      collectionPath: `serviceListings/${shopId}_*`,
      operationType: OperationType.WRITE,
      step: 'resync_provider_service_listings',
      businessId: shopId,
      businessType: 'home_services',
    });
  });
  return updated;
}

async function syncSingleServiceListing(
  service: HomeServiceItem,
  provider: HomeServiceProviderPublic | null
): Promise<void> {
  const listingId = `${service.shopId}_${service.id}`;
  if (!provider) return;
  const listing: HomeServiceListingPublic = {
    id: listingId,
    serviceId: service.id,
    shopId: service.shopId,
    providerSlug: provider.slug,
    providerName: provider.businessName,
    providerLogoUrl: provider.logoUrl,
    providerProvince: provider.province,
    providerCity: provider.city,
    providerArea: provider.area,
    providerVerified: provider.verificationStatus === 'approved',
    providerFeatured: Boolean(provider.isFeatured),
    providerEntityType: provider.businessEntityType,
    providerRatingAvg: provider.ratingAvg || 0,
    providerRatingCount: provider.ratingCount || 0,
    providerIsActive: Boolean(provider.isActive),
    title: service.title,
    categoryId: service.categoryId,
    categoryName: service.categoryName,
    description: service.description,
    imageUrl: service.images?.[0],
    pricingType: service.pricingType,
    price: service.price,
    durationMinutes: service.durationMinutes,
    availableDays: service.availableDays,
    serviceAreas: service.serviceAreas,
    emergencyAvailable: service.emergencyAvailable,
    isActive: service.isActive,
    updatedAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'serviceListings', listingId), stripUndefined(listing), { merge: true });
  } catch (err) {
    logFirebasePermissionDiagnostic({
      error: err,
      collectionPath: `serviceListings/${listingId}`,
      operationType: OperationType.WRITE,
      step: 'sync_single_service_listing',
      businessId: service.shopId,
      businessType: 'home_services',
    });
    throw err;
  }
}

export async function syncAllProviderServiceListings(
  shopId: string,
  providerOverride?: HomeServiceProviderPublic
): Promise<void> {
  const provider = providerOverride || (await getServiceProviderById(shopId));
  if (!provider) return;
  const services = await listProviderServices(shopId, true);
  const activeServices = services.filter((s) => s.isActive);
  const pricedServices = activeServices.filter((s) => s.pricingType !== 'quotation' && s.price > 0);
  const minPrice =
    pricedServices.length > 0 ? Math.min(...pricedServices.map((s) => s.price)) : undefined;

  const batch = writeBatch(db);
  const now = new Date().toISOString();
  for (const s of services) {
    const listingId = `${shopId}_${s.id}`;
    batch.set(
      doc(db, 'serviceListings', listingId),
      stripUndefined({
        id: listingId,
        serviceId: s.id,
        shopId,
        providerSlug: provider.slug,
        providerName: provider.businessName,
        providerLogoUrl: provider.logoUrl,
        providerProvince: provider.province,
        providerCity: provider.city,
        providerArea: provider.area,
        providerVerified: provider.verificationStatus === 'approved',
        providerFeatured: Boolean(provider.isFeatured),
        providerEntityType: provider.businessEntityType,
        providerRatingAvg: provider.ratingAvg || 0,
        providerRatingCount: provider.ratingCount || 0,
        providerIsActive: Boolean(provider.isActive),
        title: s.title,
        categoryId: s.categoryId,
        categoryName: s.categoryName,
        description: s.description,
        imageUrl: s.images?.[0],
        pricingType: s.pricingType,
        price: s.price,
        durationMinutes: s.durationMinutes,
        availableDays: s.availableDays,
        serviceAreas: s.serviceAreas,
        emergencyAvailable: s.emergencyAvailable,
        isActive: s.isActive,
        updatedAt: now,
      }),
      { merge: true }
    );
  }
  try {
    await batch.commit();
  } catch (err) {
    logFirebasePermissionDiagnostic({
      error: err,
      collectionPath: `serviceListings/${shopId}_*`,
      operationType: OperationType.WRITE,
      step: 'sync_all_service_listings',
      businessId: shopId,
      businessType: 'home_services',
    });
    throw err;
  }

  await updateDoc(
    doc(db, 'serviceProviders', shopId),
    stripUndefined({
      servicesCount: activeServices.length,
      minPrice,
      updatedAt: now,
    })
  ).catch((err) => {
    logFirebasePermissionDiagnostic({
      error: err,
      collectionPath: `serviceProviders/${shopId}`,
      operationType: OperationType.UPDATE,
      step: 'update_provider_service_counts',
      businessId: shopId,
      businessType: 'home_services',
    });
  });
}

// ============================================================================
// SERVICES CATALOG CRUD
// ============================================================================

export async function listProviderServices(
  shopId: string,
  includeInactive = true
): Promise<HomeServiceItem[]> {
  const colRef = collection(db, 'shops', shopId, 'services');
  const q = includeInactive
    ? query(colRef, limit(200))
    : query(colRef, where('isActive', '==', true), limit(200));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<HomeServiceItem, 'id'>) }))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function saveProviderService(
  shopId: string,
  input: Omit<HomeServiceItem, 'id' | 'shopId' | 'createdAt' | 'updatedAt'> & {
    id?: string;
    createdAt?: string;
  },
  maxServicesLimit = -1
): Promise<HomeServiceItem> {
  if (!input.id && maxServicesLimit >= 0) {
    const existing = await listProviderServices(shopId, true);
    if (existing.length >= maxServicesLimit) {
      throw new Error(
        `Your plan allows up to ${maxServicesLimit} services. Upgrade your plan or contact support to add more.`
      );
    }
  }
  const now = new Date().toISOString();
  const id = input.id || makeId('svc');
  const price =
    input.pricingType === 'quotation' ? 0 : roundServicePkr(Math.max(0, Number(input.price) || 0));
  const payload: HomeServiceItem = {
    id,
    shopId,
    providerSlug: input.providerSlug,
    title: sanitizeServiceText(input.title, 120),
    categoryId: input.categoryId,
    categoryName: sanitizeServiceText(input.categoryName, 80),
    description: sanitizeServiceText(input.description, 1500),
    images: (input.images || []).filter(Boolean).slice(0, 6),
    pricingType: input.pricingType,
    price,
    durationMinutes: Math.max(15, Math.min(1440, Math.round(Number(input.durationMinutes) || 60))),
    availableDays: input.availableDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    serviceAreas: (input.serviceAreas || []).filter(Boolean).slice(0, 40),
    emergencyAvailable: Boolean(input.emergencyAvailable),
    isActive: input.isActive !== false,
    bookingsCount: Number(input.bookingsCount || 0),
    createdAt: input.createdAt || now,
    updatedAt: now,
  };
  try {
    await setDoc(doc(db, 'shops', shopId, 'services', id), stripUndefined(payload), { merge: true });
  } catch (err) {
    logFirebasePermissionDiagnostic({
      error: err,
      collectionPath: `shops/${shopId}/services/${id}`,
      operationType: OperationType.WRITE,
      step: 'save_provider_service',
      businessId: shopId,
      businessType: 'home_services',
    });
    throw err;
  }
  const provider = await getServiceProviderById(shopId).catch(() => null);
  await syncSingleServiceListing(payload, provider).catch((e) => {
    logFirebasePermissionDiagnostic({
      error: e,
      collectionPath: `serviceListings/${shopId}_${id}`,
      operationType: OperationType.WRITE,
      step: 'sync_listing_after_service_save',
      businessId: shopId,
      businessType: 'home_services',
    });
  });
  if (provider) {
    const all = await listProviderServices(shopId, true).catch(() => []);
    const active = all.filter((s) => s.isActive);
    const priced = active.filter((s) => s.pricingType !== 'quotation' && s.price > 0);
    await updateDoc(
      doc(db, 'serviceProviders', shopId),
      stripUndefined({
        servicesCount: active.length,
        minPrice: priced.length ? Math.min(...priced.map((s) => s.price)) : undefined,
        updatedAt: now,
      })
    ).catch((err) => {
      logFirebasePermissionDiagnostic({
        error: err,
        collectionPath: `serviceProviders/${shopId}`,
        operationType: OperationType.UPDATE,
        step: 'update_provider_counts_after_service_save',
        businessId: shopId,
        businessType: 'home_services',
      });
    });
  }
  return payload;
}

export async function deleteProviderService(shopId: string, serviceId: string): Promise<void> {
  await deleteDoc(doc(db, 'shops', shopId, 'services', serviceId));
  await deleteDoc(doc(db, 'serviceListings', `${shopId}_${serviceId}`)).catch(() => {});
}

// ============================================================================
// BOOKINGS, IDEMPOTENCY, TRACKING & CUSTOMER CRM
// ============================================================================

async function createServiceNotification(
  shopId: string,
  payload: Omit<HomeServiceNotification, 'id' | 'shopId' | 'isRead' | 'createdAt'>
): Promise<void> {
  const id = makeId('hsnotif');
  const docData: HomeServiceNotification = {
    id,
    shopId,
    type: payload.type,
    title: sanitizeServiceText(payload.title, 120),
    message: sanitizeServiceText(payload.message, 400),
    entityId: payload.entityId,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(db, 'shops', shopId, 'serviceNotifications', id), stripUndefined(docData)).catch(
    (e) => console.warn('[homeServices] notif write note:', e)
  );
}

export async function submitPublicServiceBooking(params: {
  shopId: string;
  providerName: string;
  providerSlug: string;
  source?: 'public_marketplace' | 'provider_storefront' | 'dashboard';
  serviceId?: string;
  serviceTitle: string;
  categoryId?: string;
  categoryName?: string;
  customerName: string;
  customerPhone: string;
  customerWhatsapp?: string;
  province: string;
  city: string;
  area: string;
  address: string;
  coordinates?: { lat: number; lng: number };
  preferredDate: string;
  preferredTime: string;
  durationMinutes?: number;
  problemDescription: string;
  homeVisitRequired?: boolean;
  estimatedPrice: number;
  paymentMethod: ServicePaymentMethod;
  transactionRef?: string;
  manualProofFile?: File | null;
  problemPhotoFile?: File | null;
  idempotencySeed?: string;
  bookingPrefix?: string;
  onUploadProgress?: (percent: number) => void;
}): Promise<{
  bookingId: string;
  bookingNumber: string;
  trackingId: string;
  trackingToken: string;
  duplicatePrevented?: boolean;
}> {
  const now = new Date().toISOString();
  const isManualTransfer = params.paymentMethod !== 'cash';
  const cleanRef = sanitizeServiceText(params.transactionRef || '', 80);

  if (isManualTransfer && params.manualProofFile && cleanRef.length < 4) {
    throw new Error('Please enter a valid Transaction / Reference ID (minimum 4 characters).');
  }

  // Idempotency check
  const rawSeed =
    params.idempotencySeed ||
    `${params.shopId}|${params.serviceId || 'custom'}|${normalizePakistanPhone(params.customerPhone)}|${params.preferredDate}|${params.preferredTime}`;
  const idemHash = await sha256Hex(rawSeed);
  const idemDocId = `sbid_${idemHash}`;
  try {
    const idemSnap = await getDoc(doc(db, 'shops', params.shopId, 'serviceBookingIdempotency', idemDocId));
    if (idemSnap.exists()) {
      const ex = idemSnap.data();
      return {
        bookingId: ex.bookingId,
        bookingNumber: ex.bookingNumber,
        trackingId: ex.trackingId,
        trackingToken: '',
        duplicatePrevented: true,
      };
    }
  } catch {
    // Proceed cleanly
  }

  const bookingId = makeId('hsb');
  const bookingNumber = generateServiceBookingNumber(params.bookingPrefix || 'SRV');
  const trackingToken = generateSecureToken(24);
  const trackingTokenHash = await sha256Hex(trackingToken);
  const trackingId = `sbt_${trackingTokenHash}`;
  const estimatedPrice = roundServicePkr(Math.max(0, Number(params.estimatedPrice) || 0));

  // Private upload for optional problem photo (NEVER calls getDownloadURL)
  const problemImagePaths: string[] = [];
  if (params.problemPhotoFile) {
    const uploadedProb = await uploadHomeServiceProof({
      shopId: params.shopId,
      bookingId,
      trackingTokenHash,
      purpose: 'home_service_problem_photo',
      file: params.problemPhotoFile,
    });
    problemImagePaths.push(uploadedProb.storagePath);
  }

  // Private upload for optional manual payment proof
  let uploadedProof: Awaited<ReturnType<typeof uploadHomeServiceProof>> | null = null;
  if (isManualTransfer && params.manualProofFile) {
    uploadedProof = await uploadHomeServiceProof({
      shopId: params.shopId,
      bookingId,
      trackingTokenHash,
      purpose: 'home_service_payment_proof',
      file: params.manualProofFile,
      onProgress: params.onUploadProgress,
    });
  }

  const initialPaymentStatus =
    isManualTransfer && uploadedProof ? 'pending_verification' : 'unpaid';
  const phoneNormalized = toPhoneKey(params.customerPhone);
  const customerId = `hsc_${phoneNormalized}`;
  const paymentId = uploadedProof ? makeId('hspay') : undefined;

  const historyEntry: HomeServiceStatusHistoryEntry = {
    status: 'new_request',
    at: now,
    note:
      params.source === 'dashboard'
        ? 'Booking created from provider dashboard'
        : 'Booking request submitted by customer',
  };

  const bookingDoc: HomeServiceBooking = {
    id: bookingId,
    shopId: params.shopId,
    bookingNumber,
    trackingId,
    trackingTokenHash,
    source: params.source || 'provider_storefront',
    customerId,
    customerName: sanitizeServiceText(params.customerName, 120),
    customerPhone: sanitizeServiceText(params.customerPhone, 25),
    customerWhatsapp: params.customerWhatsapp
      ? sanitizeServiceText(params.customerWhatsapp, 25)
      : sanitizeServiceText(params.customerPhone, 25),
    serviceId: params.serviceId,
    serviceTitle: sanitizeServiceText(params.serviceTitle, 140),
    categoryId: params.categoryId,
    categoryName: params.categoryName ? sanitizeServiceText(params.categoryName, 80) : undefined,
    province: sanitizeServiceText(params.province, 80),
    city: sanitizeServiceText(params.city, 80),
    area: sanitizeServiceText(params.area, 120),
    address: sanitizeServiceText(params.address, 300),
    coordinates: params.coordinates,
    preferredDate: params.preferredDate,
    preferredTime: params.preferredTime,
    durationMinutes: Math.max(15, Number(params.durationMinutes) || 60),
    problemDescription: sanitizeServiceText(params.problemDescription, 1500),
    problemImagePaths: problemImagePaths.length > 0 ? problemImagePaths : undefined,
    homeVisitRequired: params.homeVisitRequired !== false,
    status: 'new_request',
    statusHistory: [historyEntry],
    estimatedPrice,
    finalAmount: estimatedPrice,
    paidAmount: 0,
    paymentMethod: params.paymentMethod,
    paymentStatus: initialPaymentStatus,
    latestPaymentId: paymentId,
    paymentReference: uploadedProof ? cleanRef : undefined,
    idempotencyKey: idemDocId,
    createdAt: now,
    updatedAt: now,
  };

  const trackingDoc: HomeServiceBookingTrackingPublic = {
    id: trackingId,
    shopId: params.shopId,
    bookingId,
    bookingNumber,
    providerName: params.providerName,
    providerSlug: params.providerSlug,
    serviceTitle: bookingDoc.serviceTitle,
    preferredDate: bookingDoc.preferredDate,
    preferredTime: bookingDoc.preferredTime,
    durationMinutes: bookingDoc.durationMinutes,
    city: bookingDoc.city,
    area: bookingDoc.area,
    status: 'new_request',
    estimatedPrice,
    finalAmount: estimatedPrice,
    paidAmount: 0,
    paymentMethod: params.paymentMethod,
    paymentStatus: initialPaymentStatus,
    paymentReference: uploadedProof ? cleanRef : undefined,
    reviewSubmitted: false,
    createdAt: now,
    updatedAt: now,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'shops', params.shopId, 'serviceBookings', bookingId), stripUndefined(bookingDoc));
  batch.set(
    doc(db, 'shops', params.shopId, 'serviceBookingTracking', trackingId),
    stripUndefined(trackingDoc)
  );
  batch.set(doc(db, 'shops', params.shopId, 'serviceBookingIdempotency', idemDocId), {
    id: idemDocId,
    shopId: params.shopId,
    bookingId,
    bookingNumber,
    trackingId,
    createdAt: now,
  });

  if (uploadedProof && paymentId) {
    const payDoc: HomeServicePayment = {
      id: paymentId,
      shopId: params.shopId,
      bookingId,
      bookingNumber,
      customerName: bookingDoc.customerName,
      serviceTitle: bookingDoc.serviceTitle,
      method: params.paymentMethod,
      status: 'pending_verification',
      amount: estimatedPrice,
      expectedBookingAmount: estimatedPrice,
      transactionRef: cleanRef,
      proofStoragePath: uploadedProof.storagePath,
      proofStorageBackend: uploadedProof.storageBackend,
      proofDocId: uploadedProof.proofDocId,
      proofFileName: uploadedProof.fileName,
      proofMimeType: uploadedProof.mimeType,
      proofSizeBytes: uploadedProof.bytes,
      proofUploadedAt: now,
      trackingTokenHash,
      isPrivateProof: true,
      auditHistory: [
        {
          id: makeId('aud'),
          action: 'submitted',
          nextStatus: 'pending_verification',
          note: `Manual payment proof uploaded (Ref: ${cleanRef})`,
          at: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    batch.set(doc(db, 'shops', params.shopId, 'servicePayments', paymentId), stripUndefined(payDoc));
  }

  await batch.commit();

  // Best-effort CRM upsert (staff can always update later)
  try {
    const custRef = doc(db, 'shops', params.shopId, 'serviceCustomers', customerId);
    const custSnap = await getDoc(custRef).catch(() => null);
    if (custSnap && custSnap.exists()) {
      const prev = custSnap.data() as HomeServiceCustomer;
      await updateDoc(
        custRef,
        stripUndefined({
          name: bookingDoc.customerName,
          city: bookingDoc.city,
          area: bookingDoc.area,
          address: bookingDoc.address,
          bookingsCount: (prev.bookingsCount || 0) + 1,
          totalRecordedSpending: roundServicePkr((prev.totalRecordedSpending || 0) + estimatedPrice),
          lastBookingAt: now,
          updatedAt: now,
        })
      ).catch(() => {});
    } else {
      const custDoc: HomeServiceCustomer = {
        id: customerId,
        shopId: params.shopId,
        name: bookingDoc.customerName,
        phone: bookingDoc.customerPhone,
        phoneNormalized,
        whatsapp: bookingDoc.customerWhatsapp,
        city: bookingDoc.city,
        area: bookingDoc.area,
        address: bookingDoc.address,
        bookingsCount: 1,
        completedBookingsCount: 0,
        totalRecordedSpending: estimatedPrice,
        totalPaidAmount: 0,
        lastBookingAt: now,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(custRef, stripUndefined(custDoc)).catch(() => {});
    }
  } catch {
    // Public user cannot read existing CRM (expected for privacy)
  }

  await createServiceNotification(params.shopId, {
    type: uploadedProof ? 'payment_submitted' : 'new_booking',
    title: uploadedProof
      ? `New Booking + Payment Proof (${bookingNumber})`
      : `New Booking Request (${bookingNumber})`,
    message: `${bookingDoc.customerName} requested ${bookingDoc.serviceTitle} in ${bookingDoc.area || bookingDoc.city} on ${bookingDoc.preferredDate} at ${bookingDoc.preferredTime}.`,
    entityId: bookingId,
  });

  return { bookingId, bookingNumber, trackingId, trackingToken };
}

export async function getPublicBookingTrackingByToken(
  shopId: string,
  token: string
): Promise<HomeServiceBookingTrackingPublic | null> {
  const clean = String(token || '').trim().toLowerCase();
  if (!/^[a-f0-9]{48,64}$/.test(clean)) return null;
  const hash = await sha256Hex(clean);
  const trackingId = `sbt_${hash}`;
  const snap = await getDoc(doc(db, 'shops', shopId, 'serviceBookingTracking', trackingId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<HomeServiceBookingTrackingPublic, 'id'>) };
}

export async function listProviderBookings(
  shopId: string,
  assignedTechnicianUid?: string
): Promise<HomeServiceBooking[]> {
  const colRef = collection(db, 'shops', shopId, 'serviceBookings');
  const q = assignedTechnicianUid
    ? query(colRef, where('assignedTechnicianUid', '==', assignedTechnicianUid), limit(250))
    : query(colRef, limit(400));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<HomeServiceBooking, 'id'>) }))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function updateBookingStatus(
  shopId: string,
  booking: HomeServiceBooking,
  nextStatus: ServiceBookingStatus,
  options?: {
    note?: string;
    cancellationReason?: string;
    finalAmount?: number;
    preferredDate?: string;
    preferredTime?: string;
  }
): Promise<void> {
  if (!canTransitionServiceBookingStatus(booking.status, nextStatus)) {
    throw new Error(
      `Cannot move booking from "${booking.status}" to "${nextStatus}".`
    );
  }
  const now = new Date().toISOString();
  const actor = actorInfo();
  const entry: HomeServiceStatusHistoryEntry = {
    status: nextStatus,
    at: now,
    actorUid: actor.actorUid,
    actorEmail: actor.actorEmail,
    note: options?.note ? sanitizeServiceText(options.note, 250) : undefined,
  };
  const nextDate = options?.preferredDate || booking.preferredDate;
  const nextTime = options?.preferredTime || booking.preferredTime;

  if (
    booking.assignedTechnicianId &&
    (options?.preferredDate || options?.preferredTime) &&
    (nextStatus === 'rescheduled' || nextStatus === 'scheduled')
  ) {
    const allBookings = await listProviderBookings(shopId);
    const conflict = findTechnicianScheduleConflict({
      bookings: allBookings,
      technicianId: booking.assignedTechnicianId,
      date: nextDate,
      time: nextTime,
      durationMinutes: booking.durationMinutes,
      excludeBookingId: booking.id,
    });
    if (conflict) {
      throw new Error(
        `Technician schedule conflict with booking ${conflict.bookingNumber} at ${conflict.preferredDate} ${conflict.preferredTime}.`
      );
    }
  }

  const nextFinalAmount =
    options?.finalAmount !== undefined
      ? roundServicePkr(Math.max(0, Number(options.finalAmount) || 0))
      : booking.finalAmount;

  const batch = writeBatch(db);
  batch.update(
    doc(db, 'shops', shopId, 'serviceBookings', booking.id),
    stripUndefined({
      status: nextStatus,
      statusHistory: [...(booking.statusHistory || []), entry],
      preferredDate: nextDate,
      preferredTime: nextTime,
      finalAmount: nextFinalAmount,
      cancellationReason: options?.cancellationReason
        ? sanitizeServiceText(options.cancellationReason, 250)
        : booking.cancellationReason,
      updatedAt: now,
    })
  );
  batch.update(
    doc(db, 'shops', shopId, 'serviceBookingTracking', booking.trackingId),
    stripUndefined({
      status: nextStatus,
      preferredDate: nextDate,
      preferredTime: nextTime,
      finalAmount: nextFinalAmount,
      cancellationReason: options?.cancellationReason
        ? sanitizeServiceText(options.cancellationReason, 250)
        : booking.cancellationReason,
      updatedAt: now,
    })
  );
  await batch.commit();

  if (nextStatus === 'completed') {
    if (booking.assignedTechnicianId) {
      const tRef = doc(db, 'shops', shopId, 'serviceTechnicians', booking.assignedTechnicianId);
      const tSnap = await getDoc(tRef).catch(() => null);
      if (tSnap && tSnap.exists()) {
        await updateDoc(tRef, {
          completedJobsCount: Number(tSnap.data().completedJobsCount || 0) + 1,
          updatedAt: now,
        }).catch(() => {});
      }
    }
    const pRef = doc(db, 'serviceProviders', shopId);
    const pSnap = await getDoc(pRef).catch(() => null);
    if (pSnap && pSnap.exists()) {
      await updateDoc(pRef, {
        completedJobsCount: Number(pSnap.data().completedJobsCount || 0) + 1,
        updatedAt: now,
      }).catch(() => {});
    }
    await createServiceNotification(shopId, {
      type: 'job_completed',
      title: `Job Completed (${booking.bookingNumber})`,
      message: `${booking.serviceTitle} for ${booking.customerName} is marked completed.`,
      entityId: booking.id,
    });
  } else if (nextStatus === 'accepted') {
    await createServiceNotification(shopId, {
      type: 'booking_accepted',
      title: `Booking Accepted (${booking.bookingNumber})`,
      message: `${booking.customerName} • ${nextDate} ${nextTime}`,
      entityId: booking.id,
    });
  } else if (nextStatus === 'rejected') {
    await createServiceNotification(shopId, {
      type: 'booking_rejected',
      title: `Booking Rejected (${booking.bookingNumber})`,
      message: options?.cancellationReason || `${booking.customerName} request declined.`,
      entityId: booking.id,
    });
  } else if (nextStatus === 'rescheduled') {
    await createServiceNotification(shopId, {
      type: 'booking_rescheduled',
      title: `Booking Rescheduled (${booking.bookingNumber})`,
      message: `Moved to ${nextDate} at ${nextTime}.`,
      entityId: booking.id,
    });
  }
}

export async function assignTechnicianToBooking(
  shopId: string,
  booking: HomeServiceBooking,
  technician: HomeServiceTechnician
): Promise<void> {
  const allBookings = await listProviderBookings(shopId);
  const conflict = findTechnicianScheduleConflict({
    bookings: allBookings,
    technicianId: technician.id,
    date: booking.preferredDate,
    time: booking.preferredTime,
    durationMinutes: booking.durationMinutes,
    excludeBookingId: booking.id,
  });
  if (conflict) {
    throw new Error(
      `${technician.name} already has overlapping booking ${conflict.bookingNumber} on ${conflict.preferredDate} at ${conflict.preferredTime}. Choose another technician or reschedule.`
    );
  }

  const now = new Date().toISOString();
  const nextStatus: ServiceBookingStatus =
    booking.status === 'new_request' || booking.status === 'accepted'
      ? 'technician_assigned'
      : booking.status;
  const actor = actorInfo();
  const history = [...(booking.statusHistory || [])];
  if (nextStatus !== booking.status) {
    history.push({
      status: nextStatus,
      at: now,
      actorUid: actor.actorUid,
      actorEmail: actor.actorEmail,
      note: `Assigned to ${technician.name}`,
    });
  }

  const batch = writeBatch(db);
  batch.update(
    doc(db, 'shops', shopId, 'serviceBookings', booking.id),
    stripUndefined({
      assignedTechnicianId: technician.id,
      assignedTechnicianName: technician.name,
      assignedTechnicianUid: technician.uid,
      status: nextStatus,
      statusHistory: history,
      updatedAt: now,
    })
  );
  batch.update(
    doc(db, 'shops', shopId, 'serviceBookingTracking', booking.trackingId),
    stripUndefined({
      assignedTechnicianName: technician.name,
      status: nextStatus,
      updatedAt: now,
    })
  );
  await batch.commit();

  await createServiceNotification(shopId, {
    type: 'technician_assigned',
    title: `Technician Assigned (${booking.bookingNumber})`,
    message: `${technician.name} assigned to ${booking.serviceTitle}.`,
    entityId: booking.id,
  });
}

// ============================================================================
// QUOTATIONS & CUSTOMER ACCEPT/REJECT
// ============================================================================

export async function listProviderQuotations(shopId: string): Promise<HomeServiceQuotation[]> {
  const snap = await getDocs(query(collection(db, 'shops', shopId, 'serviceQuotations'), limit(250)));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<HomeServiceQuotation, 'id'>) }))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function submitPublicQuotationRequest(params: {
  shopId: string;
  customerName: string;
  customerPhone: string;
  customerWhatsapp?: string;
  serviceId?: string;
  serviceTitle: string;
  city?: string;
  area?: string;
  address?: string;
  problemDescription: string;
}): Promise<{ quotationId: string; quotationNumber: string }> {
  const now = new Date().toISOString();
  const quotationId = makeId('hsq');
  const quotationNumber = generateQuotationNumber();
  const docData: HomeServiceQuotation = {
    id: quotationId,
    shopId: params.shopId,
    quotationNumber,
    customerName: sanitizeServiceText(params.customerName, 120),
    customerPhone: sanitizeServiceText(params.customerPhone, 25),
    customerWhatsapp: params.customerWhatsapp
      ? sanitizeServiceText(params.customerWhatsapp, 25)
      : undefined,
    serviceId: params.serviceId,
    serviceTitle: sanitizeServiceText(params.serviceTitle, 140),
    city: params.city ? sanitizeServiceText(params.city, 80) : undefined,
    area: params.area ? sanitizeServiceText(params.area, 120) : undefined,
    address: params.address ? sanitizeServiceText(params.address, 250) : undefined,
    problemDescription: sanitizeServiceText(params.problemDescription, 1500),
    estimatedPrice: 0,
    laborCharges: 0,
    materialCharges: 0,
    additionalCharges: 0,
    totalAmount: 0,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'shops', params.shopId, 'serviceQuotations', quotationId), stripUndefined(docData));
  await createServiceNotification(params.shopId, {
    type: 'quotation_requested',
    title: `Quotation Requested (${quotationNumber})`,
    message: `${docData.customerName} requested a quote for ${docData.serviceTitle}.`,
    entityId: quotationId,
  });
  return { quotationId, quotationNumber };
}

export async function saveProviderQuotation(
  shopId: string,
  input: Omit<HomeServiceQuotation, 'id' | 'shopId' | 'quotationNumber' | 'totalAmount' | 'createdAt' | 'updatedAt'> & {
    id?: string;
    quotationNumber?: string;
    createdAt?: string;
  },
  linkedBooking?: HomeServiceBooking | null
): Promise<HomeServiceQuotation> {
  const now = new Date().toISOString();
  const id = input.id || makeId('hsq');
  const quotationNumber = input.quotationNumber || generateQuotationNumber();
  const totalAmount = calculateQuotationTotal({
    estimatedPrice: input.estimatedPrice,
    laborCharges: input.laborCharges,
    materialCharges: input.materialCharges,
    additionalCharges: input.additionalCharges,
  });
  const payload: HomeServiceQuotation = {
    ...input,
    id,
    shopId,
    quotationNumber,
    bookingId: linkedBooking?.id || input.bookingId,
    trackingId: linkedBooking?.trackingId || input.trackingId,
    trackingTokenHash: linkedBooking?.trackingTokenHash || input.trackingTokenHash,
    totalAmount,
    createdAt: input.createdAt || now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'shops', shopId, 'serviceQuotations', id), stripUndefined(payload), {
    merge: true,
  });

  if (linkedBooking && payload.trackingId) {
    const batch = writeBatch(db);
    batch.update(doc(db, 'shops', shopId, 'serviceBookings', linkedBooking.id), {
      quotationId: id,
      finalAmount: payload.status === 'accepted' ? totalAmount : linkedBooking.finalAmount,
      updatedAt: now,
    });
    batch.update(
      doc(db, 'shops', shopId, 'serviceBookingTracking', payload.trackingId),
      stripUndefined({
        quotation: {
          id,
          quotationNumber,
          status: payload.status,
          estimatedPrice: payload.estimatedPrice,
          laborCharges: payload.laborCharges,
          materialCharges: payload.materialCharges,
          additionalCharges: payload.additionalCharges,
          totalAmount,
          notes: payload.notes,
          expiryDate: payload.expiryDate,
        },
        updatedAt: now,
      })
    );
    await batch.commit();
  }

  if (payload.status === 'sent') {
    await createServiceNotification(shopId, {
      type: 'quotation_sent',
      title: `Quotation Sent (${quotationNumber})`,
      message: `Rs. ${totalAmount.toLocaleString('en-PK')} quote sent to ${payload.customerName}.`,
      entityId: id,
    });
  }
  return payload;
}

export async function respondToQuotationByCustomer(params: {
  shopId: string;
  trackingToken: string;
  decision: 'accepted' | 'rejected';
}): Promise<void> {
  const clean = params.trackingToken.trim().toLowerCase();
  const hash = await sha256Hex(clean);
  const trackingId = `sbt_${hash}`;
  const tRef = doc(db, 'shops', params.shopId, 'serviceBookingTracking', trackingId);
  const tSnap = await getDoc(tRef);
  if (!tSnap.exists()) throw new Error('Booking tracking record not found.');
  const tracking = tSnap.data() as HomeServiceBookingTrackingPublic;
  if (!tracking.quotation || tracking.quotation.status !== 'sent') {
    throw new Error('This quotation is not awaiting a response.');
  }
  const now = new Date().toISOString();
  const updatedQuote = {
    ...tracking.quotation,
    status: params.decision,
  };
  await updateDoc(tRef, {
    quotation: updatedQuote,
    finalAmount:
      params.decision === 'accepted' ? tracking.quotation.totalAmount : tracking.finalAmount,
    updatedAt: now,
  });
  await createServiceNotification(params.shopId, {
    type: 'quotation_accepted',
    title: `Quotation ${params.decision === 'accepted' ? 'Accepted' : 'Rejected'} (${tracking.quotation.quotationNumber})`,
    message: `Customer ${params.decision} quote of Rs. ${tracking.quotation.totalAmount.toLocaleString('en-PK')} for booking ${tracking.bookingNumber}.`,
    entityId: tracking.quotation.id,
  });
}

// ============================================================================
// TECHNICIANS & CUSTOMER CRM
// ============================================================================

export async function listProviderTechnicians(shopId: string): Promise<HomeServiceTechnician[]> {
  const snap = await getDocs(query(collection(db, 'shops', shopId, 'serviceTechnicians'), limit(150)));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<HomeServiceTechnician, 'id'>) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function saveProviderTechnician(
  shopId: string,
  input: Omit<HomeServiceTechnician, 'id' | 'shopId' | 'createdAt' | 'updatedAt' | 'completedJobsCount'> & {
    id?: string;
    completedJobsCount?: number;
    createdAt?: string;
  },
  maxTechniciansLimit = -1
): Promise<HomeServiceTechnician> {
  if (!input.id && maxTechniciansLimit >= 0) {
    const existing = await listProviderTechnicians(shopId);
    if (existing.length >= maxTechniciansLimit) {
      throw new Error(
        `Your plan allows up to ${maxTechniciansLimit} technicians. Upgrade your plan to add more staff.`
      );
    }
  }
  const now = new Date().toISOString();
  const id = input.id || makeId('hstech');
  const payload: HomeServiceTechnician = {
    id,
    shopId,
    uid: input.uid ? sanitizeServiceText(input.uid, 128) : undefined,
    name: sanitizeServiceText(input.name, 100),
    phone: sanitizeServiceText(input.phone, 25),
    email: input.email ? sanitizeServiceText(input.email, 120) : undefined,
    role: input.role === 'manager' ? 'manager' : 'technician',
    skills: (input.skills || []).map((s) => sanitizeServiceText(s, 60)).filter(Boolean).slice(0, 20),
    assignedServiceIds: (input.assignedServiceIds || []).filter(Boolean),
    serviceAreas: (input.serviceAreas || []).filter(Boolean),
    workingHours: sanitizeServiceText(input.workingHours || '09:00 AM - 08:00 PM', 80),
    availabilityStatus: input.availabilityStatus || 'available',
    isActive: input.isActive !== false,
    completedJobsCount: Number(input.completedJobsCount || 0),
    createdAt: input.createdAt || now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'shops', shopId, 'serviceTechnicians', id), stripUndefined(payload), {
    merge: true,
  });
  return payload;
}

export async function deleteProviderTechnician(shopId: string, techId: string): Promise<void> {
  await deleteDoc(doc(db, 'shops', shopId, 'serviceTechnicians', techId));
}

export async function listProviderCustomers(shopId: string): Promise<HomeServiceCustomer[]> {
  const snap = await getDocs(query(collection(db, 'shops', shopId, 'serviceCustomers'), limit(300)));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<HomeServiceCustomer, 'id'>) }))
    .sort((a, b) => (b.lastBookingAt || '').localeCompare(a.lastBookingAt || ''));
}

export async function updateProviderCustomerNotes(
  shopId: string,
  customerId: string,
  notes: string
): Promise<void> {
  await updateDoc(doc(db, 'shops', shopId, 'serviceCustomers', customerId), {
    notes: sanitizeServiceText(notes, 1000),
    updatedAt: new Date().toISOString(),
  });
}

// ============================================================================
// MANUAL PAYMENTS & VERIFICATION QUEUE
// ============================================================================

export async function listProviderPayments(shopId: string): Promise<HomeServicePayment[]> {
  const snap = await getDocs(query(collection(db, 'shops', shopId, 'servicePayments'), limit(300)));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<HomeServicePayment, 'id'>) }))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function resubmitCustomerManualPaymentProof(params: {
  shopId: string;
  trackingToken: string;
  method: Exclude<ServicePaymentMethod, 'cash'>;
  transactionRef: string;
  file: File;
  onProgress?: (percent: number) => void;
}): Promise<void> {
  const cleanRef = sanitizeServiceText(params.transactionRef, 80);
  if (cleanRef.length < 4) {
    throw new Error('Please enter a valid Transaction ID (minimum 4 characters).');
  }
  const tokenHash = await sha256Hex(params.trackingToken.trim().toLowerCase());
  const trackingId = `sbt_${tokenHash}`;
  const tSnap = await getDoc(doc(db, 'shops', params.shopId, 'serviceBookingTracking', trackingId));
  if (!tSnap.exists()) throw new Error('Booking tracking record not found.');
  const tracking = tSnap.data() as HomeServiceBookingTrackingPublic;
  if (tracking.paymentStatus !== 'rejected') {
    throw new Error('A replacement receipt can only be uploaded when the previous proof was rejected.');
  }

  const uploaded = await uploadHomeServiceProof({
    shopId: params.shopId,
    bookingId: tracking.bookingId,
    trackingTokenHash: tokenHash,
    purpose: 'home_service_payment_proof',
    file: params.file,
    onProgress: params.onProgress,
  });

  const now = new Date().toISOString();
  const paymentId = makeId('hspay');
  const payDoc: HomeServicePayment = {
    id: paymentId,
    shopId: params.shopId,
    bookingId: tracking.bookingId,
    bookingNumber: tracking.bookingNumber,
    customerName: tracking.providerName ? 'Customer' : 'Customer',
    serviceTitle: tracking.serviceTitle,
    method: params.method,
    status: 'pending_verification',
    amount: Math.max(0, (tracking.finalAmount || tracking.estimatedPrice) - (tracking.paidAmount || 0)),
    expectedBookingAmount: tracking.finalAmount || tracking.estimatedPrice,
    transactionRef: cleanRef,
    proofStoragePath: uploaded.storagePath,
    proofStorageBackend: uploaded.storageBackend,
    proofDocId: uploaded.proofDocId,
    proofFileName: uploaded.fileName,
    proofMimeType: uploaded.mimeType,
    proofSizeBytes: uploaded.bytes,
    proofUploadedAt: now,
    trackingTokenHash: tokenHash,
    isPrivateProof: true,
    auditHistory: [
      {
        id: makeId('aud'),
        action: 'resubmitted',
        previousStatus: 'rejected',
        nextStatus: 'pending_verification',
        note: `Replacement receipt uploaded (Ref: ${cleanRef})`,
        at: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'shops', params.shopId, 'servicePayments', paymentId), stripUndefined(payDoc));
  batch.update(doc(db, 'shops', params.shopId, 'serviceBookings', tracking.bookingId), {
    paymentStatus: 'pending_verification',
    paymentReference: cleanRef,
    latestPaymentId: paymentId,
    paymentRejectionReason: '',
    trackingTokenHash: tokenHash,
    updatedAt: now,
  });
  batch.update(doc(db, 'shops', params.shopId, 'serviceBookingTracking', trackingId), {
    paymentStatus: 'pending_verification',
    paymentReference: cleanRef,
    paymentRejectionReason: '',
    updatedAt: now,
  });
  await batch.commit();

  await createServiceNotification(params.shopId, {
    type: 'payment_submitted',
    title: `Replacement Proof Uploaded (${tracking.bookingNumber})`,
    message: `New transaction reference ${cleanRef} submitted for verification.`,
    entityId: paymentId,
  });
}

export async function recordCashOrManualProviderPayment(params: {
  shopId: string;
  booking: HomeServiceBooking;
  method: ServicePaymentMethod;
  amount: number;
  transactionRef?: string;
  notes?: string;
  markAsPaid?: boolean;
}): Promise<HomeServicePayment> {
  const amt = roundServicePkr(Math.max(0, Number(params.amount) || 0));
  if (amt <= 0) throw new Error('Payment amount must be greater than zero.');
  const now = new Date().toISOString();
  const actor = actorInfo();
  const paymentId = makeId('hspay');
  const nextPaidTotal = roundServicePkr((params.booking.paidAmount || 0) + amt);
  const expected = Math.max(params.booking.finalAmount || 0, params.booking.estimatedPrice || 0);
  const nextBookingPayStatus =
    nextPaidTotal >= expected && expected > 0 ? 'paid' : 'partially_paid';

  const payDoc: HomeServicePayment = {
    id: paymentId,
    shopId: params.shopId,
    bookingId: params.booking.id,
    bookingNumber: params.booking.bookingNumber,
    customerName: params.booking.customerName,
    serviceTitle: params.booking.serviceTitle,
    method: params.method,
    status: params.markAsPaid === false ? 'partially_paid' : nextBookingPayStatus,
    amount: amt,
    expectedBookingAmount: expected,
    transactionRef: params.transactionRef ? sanitizeServiceText(params.transactionRef, 80) : undefined,
    isPrivateProof: true,
    verifiedByUid: actor.actorUid,
    verifiedByEmail: actor.actorEmail,
    verifiedAt: now,
    notes: params.notes ? sanitizeServiceText(params.notes, 300) : undefined,
    auditHistory: [
      {
        id: makeId('aud'),
        action: params.method === 'cash' ? 'cash_recorded' : 'approved',
        previousStatus: params.booking.paymentStatus,
        nextStatus: nextBookingPayStatus,
        actorUid: actor.actorUid,
        actorEmail: actor.actorEmail,
        note: params.notes || `Recorded Rs. ${amt.toLocaleString('en-PK')} (${params.method})`,
        at: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'shops', params.shopId, 'servicePayments', paymentId), stripUndefined(payDoc));
  batch.update(doc(db, 'shops', params.shopId, 'serviceBookings', params.booking.id), {
    paidAmount: nextPaidTotal,
    paymentStatus: nextBookingPayStatus,
    latestPaymentId: paymentId,
    updatedAt: now,
  });
  batch.update(doc(db, 'shops', params.shopId, 'serviceBookingTracking', params.booking.trackingId), {
    paidAmount: nextPaidTotal,
    paymentStatus: nextBookingPayStatus,
    updatedAt: now,
  });
  await batch.commit();

  if (params.booking.customerId) {
    const cRef = doc(db, 'shops', params.shopId, 'serviceCustomers', params.booking.customerId);
    const cSnap = await getDoc(cRef).catch(() => null);
    if (cSnap && cSnap.exists()) {
      await updateDoc(cRef, {
        totalPaidAmount: roundServicePkr(Number(cSnap.data().totalPaidAmount || 0) + amt),
        updatedAt: now,
      }).catch(() => {});
    }
  }
  return payDoc;
}

export async function reviewManualServicePayment(params: {
  shopId: string;
  payment: HomeServicePayment;
  booking: HomeServiceBooking;
  decision: 'approve' | 'reject' | 'refund';
  reason?: string;
}): Promise<void> {
  const now = new Date().toISOString();
  const actor = actorInfo();

  if (params.decision === 'reject' && !sanitizeServiceText(params.reason, 250)) {
    throw new Error('Please provide a clear rejection reason for the customer.');
  }

  let nextPaymentStatus: HomeServicePayment['status'];
  let nextPaidAmount = params.booking.paidAmount || 0;
  let action: HomeServicePaymentAuditEntry['action'];
  if (params.decision === 'approve') {
    nextPaidAmount = roundServicePkr((params.booking.paidAmount || 0) + (params.payment.amount || 0));
    const expected = Math.max(params.booking.finalAmount || 0, params.booking.estimatedPrice || 0);
    nextPaymentStatus = nextPaidAmount >= expected && expected > 0 ? 'paid' : 'partially_paid';
    action = 'approved';
  } else if (params.decision === 'reject') {
    nextPaymentStatus = 'rejected';
    action = 'rejected';
  } else {
    nextPaidAmount = Math.max(0, roundServicePkr((params.booking.paidAmount || 0) - (params.payment.amount || 0)));
    nextPaymentStatus = 'refunded';
    action = 'refunded';
  }

  const auditEntry: HomeServicePaymentAuditEntry = {
    id: makeId('aud'),
    action,
    previousStatus: params.payment.status,
    nextStatus: nextPaymentStatus,
    actorUid: actor.actorUid,
    actorEmail: actor.actorEmail,
    note: params.reason ? sanitizeServiceText(params.reason, 250) : undefined,
    at: now,
  };

  const batch = writeBatch(db);
  batch.update(
    doc(db, 'shops', params.shopId, 'servicePayments', params.payment.id),
    stripUndefined({
      status: nextPaymentStatus,
      verifiedByUid: actor.actorUid,
      verifiedByEmail: actor.actorEmail,
      verifiedAt: now,
      rejectionReason: params.decision === 'reject' ? sanitizeServiceText(params.reason, 250) : undefined,
      auditHistory: [...(params.payment.auditHistory || []), auditEntry],
      updatedAt: now,
    })
  );
  batch.update(
    doc(db, 'shops', params.shopId, 'serviceBookings', params.booking.id),
    stripUndefined({
      paidAmount: nextPaidAmount,
      paymentStatus: nextPaymentStatus,
      paymentRejectionReason:
        params.decision === 'reject' ? sanitizeServiceText(params.reason, 250) : '',
      updatedAt: now,
    })
  );
  batch.update(
    doc(db, 'shops', params.shopId, 'serviceBookingTracking', params.booking.trackingId),
    stripUndefined({
      paidAmount: nextPaidAmount,
      paymentStatus: nextPaymentStatus,
      paymentRejectionReason:
        params.decision === 'reject' ? sanitizeServiceText(params.reason, 250) : '',
      updatedAt: now,
    })
  );
  await batch.commit();

  if (params.decision === 'approve' && params.booking.customerId) {
    const cRef = doc(db, 'shops', params.shopId, 'serviceCustomers', params.booking.customerId);
    const cSnap = await getDoc(cRef).catch(() => null);
    if (cSnap && cSnap.exists()) {
      await updateDoc(cRef, {
        totalPaidAmount: roundServicePkr(Number(cSnap.data().totalPaidAmount || 0) + (params.payment.amount || 0)),
        updatedAt: now,
      }).catch(() => {});
    }
  }

  await createServiceNotification(params.shopId, {
    type: params.decision === 'approve' ? 'payment_verified' : 'payment_rejected',
    title: `Payment ${params.decision === 'approve' ? 'Verified' : params.decision === 'reject' ? 'Rejected' : 'Refunded'} (${params.booking.bookingNumber})`,
    message:
      params.reason ||
      `Rs. ${(params.payment.amount || 0).toLocaleString('en-PK')} ${params.decision}d.`,
    entityId: params.payment.id,
  });
}

// ============================================================================
// VERIFIED REVIEWS & RATINGS
// ============================================================================

export async function listProviderReviews(
  shopId: string,
  includeHidden = false
): Promise<HomeServiceReview[]> {
  const colRef = collection(db, 'shops', shopId, 'serviceReviews');
  const q = includeHidden
    ? query(colRef, limit(200))
    : query(colRef, where('isHidden', '==', false), limit(200));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<HomeServiceReview, 'id'>) }))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function submitVerifiedServiceReview(params: {
  shopId: string;
  trackingToken: string;
  customerName: string;
  rating: number;
  comment: string;
}): Promise<HomeServiceReview> {
  const cleanToken = params.trackingToken.trim().toLowerCase();
  const tokenHash = await sha256Hex(cleanToken);
  const trackingId = `sbt_${tokenHash}`;
  const tSnap = await getDoc(doc(db, 'shops', params.shopId, 'serviceBookingTracking', trackingId));
  if (!tSnap.exists()) throw new Error('Booking not found for review verification.');
  const tracking = tSnap.data() as HomeServiceBookingTrackingPublic;
  if (tracking.status !== 'completed') {
    throw new Error('Verified reviews can only be submitted after the job is marked completed.');
  }
  if (tracking.reviewSubmitted) {
    throw new Error('A review has already been submitted for this booking.');
  }

  const cleanComment = sanitizeServiceText(params.comment, 1000);
  if (cleanComment.length < 3) {
    throw new Error('Please write at least a brief comment about the service.');
  }
  const cleanRating = Math.min(5, Math.max(1, Math.round(Number(params.rating) || 5)));
  const now = new Date().toISOString();
  const reviewId = `rev_${tracking.bookingId}`;

  const reviewDoc: HomeServiceReview = {
    id: reviewId,
    shopId: params.shopId,
    providerName: tracking.providerName,
    bookingId: tracking.bookingId,
    bookingNumber: tracking.bookingNumber,
    customerName: sanitizeServiceText(params.customerName, 80) || 'Verified Customer',
    serviceTitle: tracking.serviceTitle,
    rating: cleanRating,
    comment: cleanComment,
    isVerified: true,
    isHidden: false,
    trackingTokenHash: tokenHash,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(doc(db, 'shops', params.shopId, 'serviceReviews', reviewId), {
    ...stripUndefined(reviewDoc),
    trackingId,
  });
  await updateDoc(doc(db, 'shops', params.shopId, 'serviceBookingTracking', trackingId), {
    reviewSubmitted: true,
    updatedAt: now,
  }).catch(() => {});

  // Recompute provider average rating
  try {
    const reviews = await listProviderReviews(params.shopId, false);
    if (reviews.length > 0) {
      const avg = Number(
        (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      );
      await updateDoc(doc(db, 'serviceProviders', params.shopId), {
        ratingAvg: avg,
        ratingCount: reviews.length,
        updatedAt: now,
      });
    }
  } catch (err) {
    console.warn('[homeServices] rating recompute note:', err);
  }

  await createServiceNotification(params.shopId, {
    type: 'review_posted',
    title: `New ${cleanRating}-Star Verified Review`,
    message: `${reviewDoc.customerName} reviewed ${reviewDoc.serviceTitle}: "${cleanComment.slice(0, 80)}"`,
    entityId: reviewId,
  });

  return reviewDoc;
}

export async function replyToServiceReview(
  shopId: string,
  reviewId: string,
  reply: string
): Promise<void> {
  await updateDoc(doc(db, 'shops', shopId, 'serviceReviews', reviewId), {
    providerResponse: sanitizeServiceText(reply, 1000),
    providerRespondedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
}

export async function listProviderNotifications(shopId: string): Promise<HomeServiceNotification[]> {
  const snap = await getDocs(
    query(collection(db, 'shops', shopId, 'serviceNotifications'), limit(100))
  );
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<HomeServiceNotification, 'id'>) }))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function markServiceNotificationRead(shopId: string, notifId: string): Promise<void> {
  await updateDoc(doc(db, 'shops', shopId, 'serviceNotifications', notifId), { isRead: true });
}

// ============================================================================
// ABUSE REPORTING & SUPER ADMIN MODERATION
// ============================================================================

export async function submitMarketplaceReport(input: {
  targetType: 'provider' | 'service' | 'review';
  targetId: string;
  shopId: string;
  targetName: string;
  reason: string;
  reporterName?: string;
  reporterContact?: string;
}): Promise<void> {
  const reason = sanitizeServiceText(input.reason, 1000);
  if (reason.length < 5) {
    throw new Error('Please describe the issue (at least 5 characters).');
  }
  const id = makeId('hsrep');
  const report: HomeServiceMarketplaceReport = {
    id,
    targetType: input.targetType,
    targetId: input.targetId,
    shopId: input.shopId,
    targetName: sanitizeServiceText(input.targetName, 140),
    reason,
    reporterName: input.reporterName ? sanitizeServiceText(input.reporterName, 100) : undefined,
    reporterContact: input.reporterContact
      ? sanitizeServiceText(input.reporterContact, 80)
      : undefined,
    status: 'open',
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(db, 'serviceReports', id), stripUndefined(report));
}

export async function adminListAllServiceProviders(): Promise<HomeServiceProviderPublic[]> {
  const snap = await getDocs(query(collection(db, 'serviceProviders'), limit(300)));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<HomeServiceProviderPublic, 'id'>) }))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function adminUpdateServiceProviderModeration(params: {
  shopId: string;
  verificationStatus?: ServiceProviderVerificationStatus;
  verificationNote?: string;
  isActive?: boolean;
  isFeatured?: boolean;
  adminConfig?: HomeServiceAdminConfig;
}): Promise<void> {
  const now = new Date().toISOString();
  const providerUpdate: Record<string, any> = { updatedAt: now };
  if (params.verificationStatus !== undefined) {
    providerUpdate.verificationStatus = params.verificationStatus;
  }
  if (params.verificationNote !== undefined) {
    providerUpdate.verificationNote = sanitizeServiceText(params.verificationNote, 300);
  }
  if (params.isActive !== undefined) {
    providerUpdate.isActive = params.isActive;
  }
  if (params.isFeatured !== undefined) {
    providerUpdate.isFeatured = params.isFeatured;
  }
  await updateDoc(doc(db, 'serviceProviders', params.shopId), stripUndefined(providerUpdate));

  if (params.adminConfig) {
    await updateDoc(doc(db, 'shops', params.shopId), {
      homeServicesConfig: stripUndefined({
        ...params.adminConfig,
        updatedAt: now,
        updatedBy: auth.currentUser?.email || auth.currentUser?.uid || 'super_admin',
      }),
      updatedAt: now,
    }).catch(() => {});
  }

  // Re-sync listing visibility flags immediately
  const provider = await getServiceProviderById(params.shopId).catch(() => null);
  if (provider) {
    await syncAllProviderServiceListings(params.shopId, provider).catch(() => {});
  }
}

export async function adminListMarketplaceReports(): Promise<HomeServiceMarketplaceReport[]> {
  const snap = await getDocs(query(collection(db, 'serviceReports'), limit(200)));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<HomeServiceMarketplaceReport, 'id'>) }))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function adminResolveMarketplaceReport(params: {
  reportId: string;
  status: 'open' | 'resolved' | 'dismissed';
  adminNote?: string;
  hideReview?: { shopId: string; reviewId: string };
}): Promise<void> {
  const now = new Date().toISOString();
  await updateDoc(
    doc(db, 'serviceReports', params.reportId),
    stripUndefined({
      status: params.status,
      adminNote: params.adminNote ? sanitizeServiceText(params.adminNote, 400) : undefined,
      updatedAt: now,
    })
  );
  if (params.hideReview) {
    await updateDoc(
      doc(db, 'shops', params.hideReview.shopId, 'serviceReviews', params.hideReview.reviewId),
      { isHidden: true, updatedAt: now }
    ).catch(() => {});
  }
}

export function buildAreaLabel(area: Partial<HomeServiceAreaEntry>): string {
  return [area.housingSociety, area.locality, area.area, area.city, area.province]
    .map((s) => sanitizeServiceText(s || '', 80))
    .filter(Boolean)
    .join(', ');
}
