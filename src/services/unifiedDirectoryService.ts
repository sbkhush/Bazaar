import {
  collection,
  doc,
  documentId,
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
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { buildIndustryPublicPath } from '../config/industryConfig';
import {
  DEFAULT_DIRECTORY_CATEGORIES,
  isDirectoryListingPubliclyVisible,
  isFeaturedListingActive,
  resolveDirectoryCategory,
} from '../config/directoryCategories';
import { FEATURE_FLAGS } from '../config/featureFlags';
import {
  assertFirestorePayloadValid,
  cleanFirestoreData,
  optionalTrimmedString,
} from '../utils/firestoreSanitizer';
import type { ShopPublic } from '../types';
import type { HomeServiceProviderPublic } from '../types/homeServices';
import type {
  DirectoryAuditLogRecord,
  DirectoryCategoryConfig,
  DirectoryLifecycleStatus,
  DirectoryQueryFilters,
  DirectoryReportRecord,
  DirectorySectionKey,
  UnifiedDirectoryListing,
} from '../types/directory';

function sanitizeExternalUrl(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = String(raw).trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return undefined;
}

function normalizeWhatsAppLink(rawPhoneOrWa?: string | null): string | undefined {
  if (!rawPhoneOrWa) return undefined;
  const raw = String(rawPhoneOrWa).trim();
  if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(raw)) return raw;
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 10) return undefined;
  const intl = digits.startsWith('92') ? digits : digits.startsWith('0') ? `92${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
}

function resolveActionMeta(businessType: string, slug: string, pubUrl: string): {
  actionLabel: string;
  actionUrl: string;
  hasProducts: boolean;
  hasMenu: boolean;
  hasServices: boolean;
  hasProperties: boolean;
} {
  if (businessType === 'restaurant') {
    return {
      actionLabel: 'View Menu',
      actionUrl: `/r/${encodeURIComponent(slug)}/menu`,
      hasProducts: false,
      hasMenu: true,
      hasServices: false,
      hasProperties: false,
    };
  }
  if (businessType === 'home_services') {
    return {
      actionLabel: 'Book Service',
      actionUrl: `/service-provider/${encodeURIComponent(slug)}/book`,
      hasProducts: false,
      hasMenu: false,
      hasServices: true,
      hasProperties: false,
    };
  }
  if (businessType === 'real_estate') {
    return {
      actionLabel: 'View Listings',
      actionUrl: `/agency/${encodeURIComponent(slug)}`,
      hasProducts: false,
      hasMenu: false,
      hasServices: false,
      hasProperties: true,
    };
  }
  if (
    ['service_provider', 'repair_service', 'mobile_repair', 'clinic', 'gym', 'barber_shop', 'carwash', 'car_dealer'].includes(
      businessType
    )
  ) {
    return {
      actionLabel: businessType === 'car_dealer' ? 'View Vehicles' : 'Enquire / Book',
      actionUrl: pubUrl,
      hasProducts: businessType === 'car_dealer',
      hasMenu: false,
      hasServices: true,
      hasProperties: false,
    };
  }
  return {
    actionLabel: 'Browse Shop',
    actionUrl: `${pubUrl}/shop`,
    hasProducts: true,
    hasMenu: false,
    hasServices: false,
    hasProperties: false,
  };
}

/**
 * Pure projection converting a public shop record (`shops_public`) into a
 * UnifiedDirectoryListing without touching any private merchant fields.
 */
export function projectShopPublicToDirectoryListing(
  shop: ShopPublic,
  categories: DirectoryCategoryConfig[] = DEFAULT_DIRECTORY_CATEGORIES
): UnifiedDirectoryListing {
  const bType = String(shop.businessType || '').trim() || 'unassigned';
  const resolved = resolveDirectoryCategory(
    bType,
    shop.mainCategoryId,
    shop.subcategoryId,
    null,
    categories
  );

  const pubUrl =
    bType === 'home_services'
      ? `/service-provider/${encodeURIComponent(shop.slug)}`
      : bType === 'restaurant'
        ? `/r/${encodeURIComponent(shop.slug)}/menu`
        : bType === 'real_estate'
          ? `/agency/${encodeURIComponent(shop.slug)}`
          : buildIndustryPublicPath(shop.slug, bType);

  const action = resolveActionMeta(bType, shop.slug, pubUrl);
  const rawLifecycle = shop.directoryStatus;
  const effectiveLifecycle: DirectoryLifecycleStatus =
    shop.status === 'suspended'
      ? 'suspended'
      : shop.status === 'inactive'
        ? 'archived'
        : rawLifecycle || 'published'; // Legacy active shops remain visible safely

  const featuredSections = Array.isArray(shop.featuredSections)
    ? (shop.featuredSections as DirectorySectionKey[])
    : [];

  const shortDesc = String(shop.shortDescription || shop.seoDescription || '').trim().slice(0, 220);
  const city = String(shop.city || '').trim() || 'Pakistan';
  const area = String(shop.area || shop.district || '').trim() || undefined;
  const phone = String(shop.publicContactPhone || '').trim() || undefined;
  const wa = normalizeWhatsAppLink(shop.socialLinks?.whatsapp || phone);

  const searchText = [
    shop.name,
    shop.slug,
    bType.replace(/_/g, ' '),
    resolved.mainCategoryName,
    resolved.subcategoryName,
    city,
    area || '',
    shop.province || '',
    shortDesc,
  ]
    .join(' ')
    .toLowerCase();

  return {
    id: shop.id,
    shopId: shop.id,
    slug: shop.slug,
    source: 'shops_public',
    name: String(shop.name || shop.slug).trim(),
    businessType: bType,
    mainCategoryId: resolved.mainCategoryId,
    mainCategoryName: resolved.mainCategoryName,
    subcategoryId: resolved.subcategoryId,
    subcategoryName: resolved.subcategoryName,
    needsAdminReview: resolved.needsAdminReview,
    shortDescription: shortDesc,
    logoUrl: sanitizeExternalUrl(shop.logoUrl),
    coverImageUrl: sanitizeExternalUrl(shop.coverImageUrl || shop.ogImageUrl),
    city,
    area,
    province: shop.province || undefined,
    publicContactPhone: phone,
    publicWhatsApp: wa,
    publicUrl: pubUrl,
    actionLabel: action.actionLabel,
    actionUrl: action.actionUrl,
    shopStatus: shop.status,
    directoryStatus: effectiveLifecycle,
    isVerified: shop.isVerified === true,
    isFeatured: shop.isFeatured === true,
    featuredStartAt: shop.featuredStartAt ?? null,
    featuredEndAt: shop.featuredEndAt ?? null,
    featuredPriority: Number.isFinite(Number(shop.featuredPriority)) ? Number(shop.featuredPriority) : 0,
    featuredSections,
    sectionKey: resolved.sectionKey,
    hasProducts: shop.hasProducts ?? action.hasProducts,
    hasMenu: shop.hasMenu ?? action.hasMenu,
    hasServices: shop.hasServices ?? action.hasServices,
    hasProperties: shop.hasProperties ?? action.hasProperties,
    searchText,
    createdAt: shop.createdAt,
    updatedAt: shop.updatedAt,
  };
}

/**
 * Pure projection converting an approved `serviceProviders` record into a
 * UnifiedDirectoryListing. Strictly blocks pending/inactive records.
 */
export function projectServiceProviderToDirectoryListing(
  provider: HomeServiceProviderPublic & {
    featuredStartAt?: string | null;
    featuredEndAt?: string | null;
    featuredPriority?: number;
    featuredSections?: string[];
    directoryStatus?: DirectoryLifecycleStatus;
    isVerified?: boolean;
  },
  categories: DirectoryCategoryConfig[] = DEFAULT_DIRECTORY_CATEGORIES
): UnifiedDirectoryListing {
  const catIds = Array.isArray(provider.categoryIds) ? provider.categoryIds : [];
  const resolved = resolveDirectoryCategory(
    'home_services',
    undefined,
    catIds[0] || undefined,
    catIds,
    categories
  );

  const pubUrl = `/service-provider/${encodeURIComponent(provider.slug)}`;
  const isApprovedPublic =
    provider.isActive === true && provider.verificationStatus === 'approved';
  const effectiveLifecycle: DirectoryLifecycleStatus = provider.directoryStatus
    ? provider.directoryStatus
    : isApprovedPublic
      ? 'published'
      : provider.verificationStatus === 'rejected'
        ? 'rejected'
        : provider.verificationStatus === 'suspended'
          ? 'suspended'
          : 'pending_review';

  const shortDesc = String(provider.description || provider.primaryCategoryName || '').trim().slice(0, 220);
  const city = String(provider.city || '').trim() || 'Pakistan';
  const area = String(provider.area || provider.district || '').trim() || undefined;
  const phone = String(provider.publicPhone || '').trim() || undefined;
  const wa = normalizeWhatsAppLink(provider.whatsappNumber || phone);

  const searchText = [
    provider.businessName,
    provider.slug,
    resolved.mainCategoryName,
    resolved.subcategoryName,
    catIds.join(' ').replace(/[-_]/g, ' '),
    city,
    area || '',
    provider.province || '',
    shortDesc,
  ]
    .join(' ')
    .toLowerCase();

  return {
    id: provider.shopId || provider.id,
    shopId: provider.shopId || provider.id,
    slug: provider.slug,
    source: 'serviceProviders',
    name: String(provider.businessName || provider.slug).trim(),
    businessType: 'home_services',
    mainCategoryId: resolved.mainCategoryId,
    mainCategoryName: resolved.mainCategoryName,
    subcategoryId: resolved.subcategoryId,
    subcategoryName: resolved.subcategoryName,
    needsAdminReview: resolved.needsAdminReview,
    shortDescription: shortDesc,
    logoUrl: sanitizeExternalUrl(provider.logoUrl),
    coverImageUrl: sanitizeExternalUrl(provider.coverUrl),
    city,
    area,
    province: provider.province || undefined,
    publicContactPhone: phone,
    publicWhatsApp: wa,
    publicUrl: pubUrl,
    actionLabel: 'Book / Enquire',
    actionUrl: `${pubUrl}/book`,
    shopStatus: provider.isActive ? 'active' : 'suspended',
    directoryStatus: effectiveLifecycle,
    isVerified: provider.verificationStatus === 'approved' || provider.isVerified === true,
    isFeatured: provider.isFeatured === true,
    featuredStartAt: provider.featuredStartAt ?? null,
    featuredEndAt: provider.featuredEndAt ?? null,
    featuredPriority: Number.isFinite(Number(provider.featuredPriority))
      ? Number(provider.featuredPriority)
      : 0,
    featuredSections: Array.isArray(provider.featuredSections)
      ? (provider.featuredSections as DirectorySectionKey[])
      : [],
    sectionKey: resolved.sectionKey,
    hasProducts: false,
    hasMenu: false,
    hasServices: true,
    hasProperties: false,
    ratingAvg:
      typeof provider.ratingAvg === 'number' && provider.ratingCount && provider.ratingCount > 0
        ? provider.ratingAvg
        : undefined,
    ratingCount:
      typeof provider.ratingCount === 'number' && provider.ratingCount > 0
        ? provider.ratingCount
        : undefined,
    searchText,
    createdAt: provider.createdAt,
    updatedAt: provider.updatedAt,
  };
}

/**
 * Merges and deduplicates shop & service provider listings by `shopId`.
 */
export function mergeDirectoryListings(
  shopListings: UnifiedDirectoryListing[],
  serviceListings: UnifiedDirectoryListing[]
): UnifiedDirectoryListing[] {
  const byShopId = new Map<string, UnifiedDirectoryListing>();
  for (const s of shopListings) {
    byShopId.set(s.shopId, s);
  }
  for (const sp of serviceListings) {
    const existing = byShopId.get(sp.shopId);
    if (!existing) {
      byShopId.set(sp.shopId, sp);
    } else {
      // Combine enriched service metadata while preserving Super Admin featured/verified flags
      const mergedFeatured = existing.isFeatured || sp.isFeatured;
      byShopId.set(sp.shopId, {
        ...sp,
        source: 'merged',
        logoUrl: sp.logoUrl || existing.logoUrl,
        coverImageUrl: sp.coverImageUrl || existing.coverImageUrl,
        shortDescription: sp.shortDescription || existing.shortDescription,
        isVerified: sp.isVerified || existing.isVerified,
        isFeatured: mergedFeatured,
        featuredStartAt: existing.featuredStartAt ?? sp.featuredStartAt ?? null,
        featuredEndAt: existing.featuredEndAt ?? sp.featuredEndAt ?? null,
        featuredPriority: Math.max(existing.featuredPriority || 0, sp.featuredPriority || 0),
        featuredSections: Array.from(
          new Set([...(existing.featuredSections || []), ...(sp.featuredSections || [])])
        ),
        directoryStatus:
          existing.directoryStatus !== 'published'
            ? existing.directoryStatus
            : sp.directoryStatus,
        shopStatus:
          existing.shopStatus !== 'active' ? existing.shopStatus : sp.shopStatus,
        searchText: `${existing.searchText} ${sp.searchText}`,
      });
    }
  }
  return Array.from(byShopId.values());
}

/**
 * Client-side filter + sort helper tested directly by unit tests.
 */
export function filterAndSortDirectoryListings(
  listings: UnifiedDirectoryListing[],
  filters: DirectoryQueryFilters = {},
  nowMs: number = Date.now(),
  includeUnpublished = false
): UnifiedDirectoryListing[] {
  const q = String(filters.search || '').trim().toLowerCase();
  const catFilter = String(filters.mainCategoryId || '').trim().toLowerCase();
  const subFilter = String(filters.subcategoryId || '').trim().toLowerCase();
  const cityFilter = String(filters.city || '').trim().toLowerCase();
  const areaFilter = String(filters.area || '').trim().toLowerCase();
  const typeFilter = String(filters.businessType || '').trim().toLowerCase();

  const filtered = listings.filter((item) => {
    if (!includeUnpublished) {
      if (!isDirectoryListingPubliclyVisible(item)) return false;
      if (item.businessType === 'real_estate' && !FEATURE_FLAGS.REAL_ESTATE_ENABLED) return false;
    }
    if (catFilter && item.mainCategoryId.toLowerCase() !== catFilter) return false;
    if (subFilter && String(item.subcategoryId || '').toLowerCase() !== subFilter) return false;
    if (cityFilter && !item.city.toLowerCase().includes(cityFilter)) return false;
    if (areaFilter && !String(item.area || '').toLowerCase().includes(areaFilter)) return false;
    if (typeFilter && String(item.businessType).toLowerCase() !== typeFilter) return false;
    if (filters.featuredOnly && !isFeaturedListingActive(item, nowMs)) return false;
    if (filters.verifiedOnly && !item.isVerified) return false;
    if (q) {
      const terms = q.split(/\s+/).filter(Boolean);
      if (!terms.every((t) => item.searchText.includes(t))) return false;
    }
    return true;
  });

  const sortBy = filters.sortBy || 'featured';
  return filtered.sort((a, b) => {
    if (sortBy === 'name') {
      return a.name.localeCompare(b.name);
    }
    if (sortBy === 'newest') {
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    }
    const aFeat = isFeaturedListingActive(a, nowMs) ? 1 : 0;
    const bFeat = isFeaturedListingActive(b, nowMs) ? 1 : 0;
    if (aFeat !== bFeat) return bFeat - aFeat;
    if (aFeat && bFeat && a.featuredPriority !== b.featuredPriority) {
      return b.featuredPriority - a.featuredPriority;
    }
    if (a.isVerified !== b.isVerified) return a.isVerified ? -1 : 1;
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });
}

// =========================================================================
// FIRESTORE QUERIES (BOUNDED, PAGINATED, PUBLIC-SAFE)
// =========================================================================

export async function listDirectoryCategories(
  includeInactive = false
): Promise<DirectoryCategoryConfig[]> {
  try {
    const q = includeInactive
      ? query(collection(db, 'directoryCategories'), orderBy('order', 'asc'), limit(50))
      : query(
          collection(db, 'directoryCategories'),
          where('isActive', '==', true),
          orderBy('order', 'asc'),
          limit(50)
        );
    const snap = await getDocs(q);
    if (snap.empty) {
      return includeInactive
        ? DEFAULT_DIRECTORY_CATEGORIES
        : DEFAULT_DIRECTORY_CATEGORIES.filter((c) => c.isActive);
    }
    const rows = snap.docs.map((d) => ({
      ...(d.data() as DirectoryCategoryConfig),
      id: d.id,
    }));
    return includeInactive ? rows : rows.filter((c) => c.isActive && !c.mergedIntoId);
  } catch (err) {
    console.warn('[Directory] directoryCategories query warning:', (err as { code?: string })?.code || err);
    return includeInactive
      ? DEFAULT_DIRECTORY_CATEGORIES
      : DEFAULT_DIRECTORY_CATEGORIES.filter((c) => c.isActive);
  }
}

export interface UnifiedDirectoryPageResult {
  listings: UnifiedDirectoryListing[];
  shopsCursor: QueryDocumentSnapshot<DocumentData> | null;
  servicesCursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
  shopsError?: string | null;
  servicesError?: string | null;
  partialError?: string | null;
}

export async function fetchUnifiedPublicDirectoryPage(opts?: {
  pageSize?: number;
  shopsCursor?: QueryDocumentSnapshot<DocumentData> | null;
  servicesCursor?: QueryDocumentSnapshot<DocumentData> | null;
  categories?: DirectoryCategoryConfig[];
}): Promise<UnifiedDirectoryPageResult> {
  const pageSize = Math.min(Math.max(Number(opts?.pageSize) || 36, 12), 60);
  const categories = opts?.categories || DEFAULT_DIRECTORY_CATEGORIES;

  const shopsQuery = opts?.shopsCursor
    ? query(
        collection(db, 'shops_public'),
        where('status', '==', 'active'),
        where('directoryStatus', 'in', ['approved', 'published']),
        orderBy(documentId()),
        startAfter(opts.shopsCursor),
        limit(pageSize)
      )
    : query(
        collection(db, 'shops_public'),
        where('status', '==', 'active'),
        where('directoryStatus', 'in', ['approved', 'published']),
        orderBy(documentId()),
        limit(pageSize)
      );

  const servicesQuery = opts?.servicesCursor
    ? query(
        collection(db, 'serviceProviders'),
        where('isActive', '==', true),
        where('verificationStatus', '==', 'approved'),
        orderBy(documentId()),
        startAfter(opts.servicesCursor),
        limit(pageSize)
      )
    : query(
        collection(db, 'serviceProviders'),
        where('isActive', '==', true),
        where('verificationStatus', '==', 'approved'),
        orderBy(documentId()),
        limit(pageSize)
      );

  let shopsError: string | null = null;
  let servicesError: string | null = null;

  const [shopsSnap, servicesSnap] = await Promise.all([
    getDocs(shopsQuery).catch((err) => {
      shopsError = err?.message || 'Unable to load businesses right now.';
      console.warn('[Directory] shops_public query warning:', shopsError);
      return null;
    }),
    getDocs(servicesQuery).catch((err) => {
      servicesError = err?.message || 'Unable to load home service providers right now.';
      console.warn('[Directory] serviceProviders query warning:', servicesError);
      return null;
    }),
  ]);

  if (!shopsSnap && !servicesSnap && (shopsError || servicesError)) {
    throw new Error(shopsError || servicesError || 'Unable to load the business directory right now.');
  }

  const partialError =
    shopsError && servicesError
      ? 'Some directory sources could not be loaded. Please try again.'
      : shopsError
        ? 'Business storefronts could not be loaded completely. Showing available service providers.'
        : servicesError
          ? 'Home service providers could not be loaded completely. Showing available businesses.'
          : null;

  const shopListings = shopsSnap
    ? shopsSnap.docs
        .map((d) =>
          projectShopPublicToDirectoryListing(
            { id: d.id, ...(d.data() as Omit<ShopPublic, 'id'>) },
            categories
          )
        )
        .filter(isDirectoryListingPubliclyVisible)
    : [];

  const serviceListings = servicesSnap
    ? servicesSnap.docs
        .map((d) =>
          projectServiceProviderToDirectoryListing(
            { id: d.id, ...(d.data() as Omit<HomeServiceProviderPublic, 'id'>) },
            categories
          )
        )
        .filter(isDirectoryListingPubliclyVisible)
    : [];

  const merged = mergeDirectoryListings(shopListings, serviceListings);
  const shopsHasMore = Boolean(shopsSnap && shopsSnap.docs.length === pageSize);
  const servicesHasMore = Boolean(servicesSnap && servicesSnap.docs.length === pageSize);

  return {
    listings: merged,
    shopsCursor: shopsSnap && shopsSnap.docs.length > 0 ? shopsSnap.docs[shopsSnap.docs.length - 1] : null,
    servicesCursor:
      servicesSnap && servicesSnap.docs.length > 0
        ? servicesSnap.docs[servicesSnap.docs.length - 1]
        : null,
    hasMore: shopsHasMore || servicesHasMore,
    shopsError,
    servicesError,
    partialError,
  };
}

// =========================================================================
// PUBLIC REPORT SUBMISSION (VALIDATED)
// =========================================================================

export async function submitDirectoryReport(input: {
  shopId: string;
  businessName: string;
  businessSlug: string;
  reason: string;
  reporterName?: string;
  reporterContact?: string;
}): Promise<string> {
  const cleanReason = String(input.reason || '').trim().slice(0, 1000);
  if (cleanReason.length < 5) {
    throw new Error('Please describe the issue (at least 5 characters).');
  }
  const id = `dr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const reporterName = optionalTrimmedString(input.reporterName, 80);
  const reporterContact = optionalTrimmedString(input.reporterContact, 100);
  const record: DirectoryReportRecord = cleanFirestoreData({
    id,
    shopId: String(input.shopId).trim(),
    businessName: String(input.businessName || '').trim().slice(0, 120),
    businessSlug: String(input.businessSlug || '').trim().slice(0, 80),
    reason: cleanReason,
    ...(reporterName ? { reporterName } : {}),
    ...(reporterContact ? { reporterContact } : {}),
    status: 'open',
    createdAt: new Date().toISOString(),
  });
  assertFirestorePayloadValid(record, `directoryReports/${id}`);
  await setDoc(doc(db, 'directoryReports', id), record);
  return id;
}

// =========================================================================
// SUPER ADMIN DIRECTORY MANAGEMENT & AUDIT LOGGING
// =========================================================================

export interface AdminActor {
  uid: string;
  email: string;
}

export function buildDirectoryAuditLogPayload(
  entry: Omit<DirectoryAuditLogRecord, 'id' | 'createdAt'>,
  options?: { id?: string; createdAt?: string }
): DirectoryAuditLogRecord {
  const id = options?.id || `dal_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const createdAt = options?.createdAt || new Date().toISOString();
  const trimmedNote = optionalTrimmedString(entry.note);
  const { note: _rawNote, ...restEntry } = entry;
  const payload = cleanFirestoreData<DirectoryAuditLogRecord>({
    ...restEntry,
    id,
    ...(trimmedNote ? { note: trimmedNote } : {}),
    createdAt,
  });
  assertFirestorePayloadValid(payload, `directoryAuditLogs/${id}`);
  return payload;
}

async function writeDirectoryAuditLog(
  entry: Omit<DirectoryAuditLogRecord, 'id' | 'createdAt'>
): Promise<void> {
  const payload = buildDirectoryAuditLogPayload(entry);
  assertFirestorePayloadValid(payload, `directoryAuditLogs/${payload.id}`);
  await setDoc(doc(db, 'directoryAuditLogs', payload.id), payload);
}

export async function fetchAllListingsForAdmin(
  categories: DirectoryCategoryConfig[] = DEFAULT_DIRECTORY_CATEGORIES
): Promise<UnifiedDirectoryListing[]> {
  const [shopsSnap, servicesSnap] = await Promise.all([
    getDocs(query(collection(db, 'shops_public'), limit(300))),
    getDocs(query(collection(db, 'serviceProviders'), limit(300))).catch(() => null),
  ]);
  const shops = shopsSnap.docs.map((d) =>
    projectShopPublicToDirectoryListing(
      { id: d.id, ...(d.data() as Omit<ShopPublic, 'id'>) },
      categories
    )
  );
  const services = servicesSnap
    ? servicesSnap.docs.map((d) =>
        projectServiceProviderToDirectoryListing(
          { id: d.id, ...(d.data() as Omit<HomeServiceProviderPublic, 'id'>) },
          categories
        )
      )
    : [];
  return mergeDirectoryListings(shops, services);
}

export async function adminUpdateListingLifecycle(params: {
  listing: UnifiedDirectoryListing;
  nextStatus: DirectoryLifecycleStatus;
  isVerified?: boolean;
  note?: string;
  actor: AdminActor;
}): Promise<void> {
  const { listing, nextStatus, isVerified, note, actor } = params;
  const now = new Date().toISOString();
  const nextShopStatus =
    nextStatus === 'suspended'
      ? 'suspended'
      : nextStatus === 'archived' || nextStatus === 'rejected'
        ? 'inactive'
        : 'active';
  const batch = writeBatch(db);

  if (listing.source === 'shops_public' || listing.source === 'merged') {
    const pubPatch: Record<string, unknown> = {
      directoryStatus: nextStatus,
      status: nextShopStatus,
      updatedAt: now,
    };
    if (typeof isVerified === 'boolean') pubPatch.isVerified = isVerified;
    batch.update(doc(db, 'shops_public', listing.shopId), cleanFirestoreData(pubPatch));
  }

  if (listing.source === 'serviceProviders' || listing.source === 'merged') {
    const spPatch: Record<string, unknown> = {
      directoryStatus: nextStatus,
      isActive: nextShopStatus === 'active',
      verificationStatus:
        nextStatus === 'approved' || nextStatus === 'published'
          ? 'approved'
          : nextStatus === 'rejected'
            ? 'rejected'
            : nextStatus === 'suspended'
              ? 'suspended'
              : 'pending',
      updatedAt: now,
    };
    if (typeof isVerified === 'boolean') spPatch.isVerified = isVerified;
    batch.update(doc(db, 'serviceProviders', listing.shopId), cleanFirestoreData(spPatch));
  }

  await batch.commit();

  const actionMap: Record<DirectoryLifecycleStatus, DirectoryAuditLogRecord['action']> = {
    approved: 'approve_listing',
    published: 'publish_listing',
    rejected: 'reject_listing',
    suspended: 'suspend_listing',
    archived: 'archive_listing',
    draft: 'update_category_mapping',
    submitted: 'update_category_mapping',
    pending_review: 'update_category_mapping',
  };

  const trimmedNote = optionalTrimmedString(note);
  await writeDirectoryAuditLog({
    action: actionMap[nextStatus],
    targetType: 'listing',
    targetId: listing.shopId,
    targetName: listing.name,
    actorUid: actor.uid,
    actorEmail: actor.email,
    previousValue: {
      directoryStatus: listing.directoryStatus,
      shopStatus: listing.shopStatus,
      isVerified: listing.isVerified,
    },
    newValue: {
      directoryStatus: nextStatus,
      shopStatus: nextShopStatus,
      isVerified: typeof isVerified === 'boolean' ? isVerified : listing.isVerified,
    },
    ...(trimmedNote ? { note: trimmedNote } : {}),
  });
}

export async function adminUpdateListingFeatured(params: {
  listing: UnifiedDirectoryListing;
  isFeatured: boolean;
  featuredStartAt?: string | null;
  featuredEndAt?: string | null;
  featuredPriority?: number;
  featuredSections?: DirectorySectionKey[];
  note?: string;
  actor: AdminActor;
}): Promise<void> {
  const { listing, isFeatured, featuredStartAt, featuredEndAt, featuredPriority, featuredSections, note, actor } = params;
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = {
    isFeatured,
    featuredStartAt: isFeatured ? (featuredStartAt || null) : null,
    featuredEndAt: isFeatured ? (featuredEndAt || null) : null,
    featuredPriority: isFeatured ? Math.max(0, Math.min(999, Math.round(Number(featuredPriority) || 0))) : 0,
    featuredSections: isFeatured ? (featuredSections || ['featured']) : [],
    updatedAt: now,
  };

  const batch = writeBatch(db);
  const cleanPatch = cleanFirestoreData(patch);
  if (listing.source === 'shops_public' || listing.source === 'merged') {
    batch.update(doc(db, 'shops_public', listing.shopId), cleanPatch);
  }
  if (listing.source === 'serviceProviders' || listing.source === 'merged') {
    batch.update(doc(db, 'serviceProviders', listing.shopId), cleanPatch);
  }
  await batch.commit();

  const trimmedNote = optionalTrimmedString(note);
  await writeDirectoryAuditLog({
    action: isFeatured ? (listing.isFeatured ? 'update_featured_schedule' : 'set_featured') : 'remove_featured',
    targetType: 'listing',
    targetId: listing.shopId,
    targetName: listing.name,
    actorUid: actor.uid,
    actorEmail: actor.email,
    previousValue: {
      isFeatured: listing.isFeatured,
      featuredStartAt: listing.featuredStartAt ?? null,
      featuredEndAt: listing.featuredEndAt ?? null,
      featuredPriority: listing.featuredPriority,
      featuredSections: listing.featuredSections,
    },
    newValue: cleanPatch,
    ...(trimmedNote ? { note: trimmedNote } : {}),
  });
}

export async function adminUpdateListingCategory(params: {
  listing: UnifiedDirectoryListing;
  mainCategoryId: string;
  subcategoryId?: string;
  actor: AdminActor;
}): Promise<void> {
  const { listing, mainCategoryId, subcategoryId, actor } = params;
  const now = new Date().toISOString();
  const patch = cleanFirestoreData({
    mainCategoryId,
    subcategoryId: subcategoryId || null,
    updatedAt: now,
  });
  const batch = writeBatch(db);
  if (listing.source === 'shops_public' || listing.source === 'merged') {
    batch.update(doc(db, 'shops_public', listing.shopId), patch);
  }
  await batch.commit();

  await writeDirectoryAuditLog({
    action: 'update_category_mapping',
    targetType: 'listing',
    targetId: listing.shopId,
    targetName: listing.name,
    actorUid: actor.uid,
    actorEmail: actor.email,
    previousValue: { mainCategoryId: listing.mainCategoryId, subcategoryId: listing.subcategoryId ?? null },
    newValue: patch,
  });
}

export async function adminSaveDirectoryCategory(
  category: DirectoryCategoryConfig,
  actor: AdminActor,
  isNew = false
): Promise<void> {
  const now = new Date().toISOString();
  const payload: DirectoryCategoryConfig = cleanFirestoreData({
    ...category,
    updatedAt: now,
    updatedBy: actor.email,
  });
  assertFirestorePayloadValid(payload, `directoryCategories/${category.id}`);
  await setDoc(doc(db, 'directoryCategories', category.id), payload, { merge: true });
  await writeDirectoryAuditLog({
    action: isNew ? 'create_category' : 'update_category',
    targetType: 'category',
    targetId: category.id,
    targetName: category.name,
    actorUid: actor.uid,
    actorEmail: actor.email,
    newValue: { isActive: category.isActive, order: category.order, subCount: category.subcategories.length },
  });
}

export async function adminMergeDirectoryCategories(params: {
  sourceCategory: DirectoryCategoryConfig;
  targetCategory: DirectoryCategoryConfig;
  actor: AdminActor;
}): Promise<void> {
  const { sourceCategory, targetCategory, actor } = params;
  if (sourceCategory.id === targetCategory.id) {
    throw new Error('Source and target categories must be different.');
  }
  const now = new Date().toISOString();
  const existingSubIds = new Set(targetCategory.subcategories.map((s) => s.id));
  const mergedSubs = [
    ...targetCategory.subcategories,
    ...sourceCategory.subcategories
      .filter((s) => !existingSubIds.has(s.id))
      .map((s, idx) => ({
        ...s,
        parentId: targetCategory.id as DirectoryCategoryConfig['subcategories'][number]['parentId'],
        order: targetCategory.subcategories.length + idx + 1,
      })),
  ];

  const batch = writeBatch(db);
  batch.set(
    doc(db, 'directoryCategories', targetCategory.id),
    cleanFirestoreData({
      ...targetCategory,
      subcategories: mergedSubs,
      updatedAt: now,
      updatedBy: actor.email,
    }),
    { merge: true }
  );
  batch.set(
    doc(db, 'directoryCategories', sourceCategory.id),
    cleanFirestoreData({
      ...sourceCategory,
      isActive: false,
      mergedIntoId: targetCategory.id,
      updatedAt: now,
      updatedBy: actor.email,
    }),
    { merge: true }
  );
  await batch.commit();

  await writeDirectoryAuditLog({
    action: 'merge_category',
    targetType: 'category',
    targetId: sourceCategory.id,
    targetName: `${sourceCategory.name} -> ${targetCategory.name}`,
    actorUid: actor.uid,
    actorEmail: actor.email,
    previousValue: { sourceId: sourceCategory.id, sourceActive: sourceCategory.isActive },
    newValue: { mergedIntoId: targetCategory.id, mergedSubCount: mergedSubs.length },
  });
}

export function canDeleteDirectoryCategory(dependentListingsCount: number): {
  allowed: boolean;
  reason?: string;
} {
  if (dependentListingsCount > 0) {
    return {
      allowed: false,
      reason: `Cannot delete this category because ${dependentListingsCount} business record(s) depend on it. Disable or merge it instead.`,
    };
  }
  return { allowed: true };
}

export async function adminFetchDirectoryReports(): Promise<DirectoryReportRecord[]> {
  const snap = await getDocs(
    query(collection(db, 'directoryReports'), orderBy('createdAt', 'desc'), limit(100))
  );
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DirectoryReportRecord, 'id'>) }));
}

export async function adminReviewDirectoryReport(params: {
  report: DirectoryReportRecord;
  nextStatus: DirectoryReportRecord['status'];
  adminNote?: string;
  actor: AdminActor;
}): Promise<void> {
  const now = new Date().toISOString();
  const trimmedNote = optionalTrimmedString(params.adminNote);
  await updateDoc(
    doc(db, 'directoryReports', params.report.id),
    cleanFirestoreData({
      status: params.nextStatus,
      adminNote: trimmedNote || '',
      updatedAt: now,
      reviewedBy: params.actor.email,
    })
  );
  await writeDirectoryAuditLog({
    action: 'review_report',
    targetType: 'report',
    targetId: params.report.id,
    targetName: params.report.businessName,
    actorUid: params.actor.uid,
    actorEmail: params.actor.email,
    previousValue: { status: params.report.status },
    newValue: { status: params.nextStatus },
    ...(trimmedNote ? { note: trimmedNote } : {}),
  });
}

export async function adminFetchDirectoryAuditLogs(): Promise<DirectoryAuditLogRecord[]> {
  const snap = await getDocs(
    query(collection(db, 'directoryAuditLogs'), orderBy('createdAt', 'desc'), limit(150))
  );
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<DirectoryAuditLogRecord, 'id'>),
  }));
}
