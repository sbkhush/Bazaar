import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  writeBatch,
  orderBy,
  limit,
  runTransaction,
  deleteField,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import {
  db,
  auth,
  functions,
  isCloudFunctionsUnavailable,
  markCloudFunctionsUnavailable,
} from '../firebase/config';
import firebaseConfig from '../../firebase-applet-config.json';
import { apiFetch } from '../utils/apiClient';
import { deleteShopStoragePrefix } from './storageService';
import {
  DUPLICATE_CNIC_ERROR_MESSAGE,
  CNIC_AUDIT_BLOCK_MESSAGE,
  isValidCnic,
  maskCnic,
  normalizeCnic,
} from '../utils/cnic';
import { prioritizeShopLookupResults } from './roleGuard';
import {
  DEFAULT_INITIAL_TABLE_COUNT,
  buildDefaultRestaurantSettings,
  formatRestaurantTokenDocId,
  formatTableNumberName,
  formatTableSlug,
  getEffectiveRestaurantAdminConfig,
} from '../utils/restaurantDomain';
import {
  Shop,
  ShopPublic,
  ShopStatus,
  SubscriptionPlan,
  PlatformSettings,
  PlatformPayment,
  ActivityLog,
  BillingCycle,
  StoreSettings,
  ShopMembership,
  ShopMemberRecord,
  MerchantInvitation,
  StaffMember,
  UserProfile,
} from '../types';
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_FREE_TRIAL_CONFIG,
  INITIAL_SETTINGS,
  ALL_STAFF_PERMISSIONS,
  getDefaultCategoriesForBusinessType,
  sanitizeShopSlug,
  isValidShopSlug,
} from '../data/seedData';
import { getPakistanLocation } from '../data/locations';
import { STOREFRONT_THEMES } from '../config/storefrontThemes';
import {
  BusinessType,
  FreeTrialConfig,
  IndustryCategoryConfig,
  SupportTicket,
} from '../types';
import {
  ALL_INDUSTRY_META,
  getIndustryGroup,
  getIndustryMeta,
  normalizeBusinessType,
} from '../config/industryConfig';
import {
  handleFirestoreError,
  logFirebasePermissionDiagnostic,
  OperationType,
} from '../firebase/errorHandler';
import { normalizeAndValidateSocialLinks, normalizeOptionalHttpUrl } from '../utils/socialLinks';
import {
  recordReferralAttribution,
  verifyReferralAttributionOnShopActivation,
  syncCommissionForApprovedPayment,
  reverseCommissionForPayment,
} from './salesService';

export function stripUndefined<T>(obj: T): T {
  if (Array.isArray(obj)) {
    return obj.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (obj !== null && typeof obj === 'object') {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj as Record<string, any>)) {
      if (value !== undefined) {
        cleaned[key] = stripUndefined(value);
      }
    }
    return cleaned as T;
  }
  return obj;
}

export function resolveValidPublicSlug(shopId: string, candidateSlug?: string): string {
  const candidates = [candidateSlug, shopId].filter(Boolean) as string[];
  for (const raw of candidates) {
    const clean = sanitizeShopSlug(raw);
    if (clean.length >= 2 && clean.length <= 60 && isValidShopSlug(clean)) {
      return clean;
    }
  }
  const fallback = `store-${sanitizeShopSlug(shopId) || 'tenant'}`.slice(0, 60);
  return fallback;
}

export function buildValidShopPublicProjection(
  shopId: string,
  shopData?: Partial<Shop & ShopPublic> | null,
  existingPublic?: Partial<ShopPublic> | null,
  publicSettings?: Partial<StoreSettings> | null,
  overrides?: Partial<ShopPublic>
): ShopPublic {
  const slug = resolveValidPublicSlug(
    shopId,
    overrides?.slug || shopData?.slug || existingPublic?.slug
  );
  const rawStatus = overrides?.status || shopData?.status || existingPublic?.status || 'active';
  const status: ShopStatus =
    rawStatus === 'inactive' || rawStatus === 'suspended' ? rawStatus : 'active';
  const name = (
    overrides?.name ||
    shopData?.name ||
    existingPublic?.name ||
    publicSettings?.siteName ||
    shopId
  ).trim() || shopId;

  const baseTheme = overrides?.theme || shopData?.theme || existingPublic?.theme;
  const theme = baseTheme
    ? stripUndefined({
        primaryColor: baseTheme.primaryColor || publicSettings?.primaryColor || '#065f46',
        accentColor: baseTheme.accentColor || publicSettings?.accentColor || '#d97706',
        heroTitle: baseTheme.heroTitle,
        heroSubtitle: baseTheme.heroSubtitle,
        showTestimonials: baseTheme.showTestimonials,
        showBuyingGuide: baseTheme.showBuyingGuide,
      })
    : undefined;

  const coverImageUrl =
    overrides?.coverImageUrl ?? shopData?.coverImageUrl ?? existingPublic?.coverImageUrl;
  const area = overrides?.area ?? shopData?.area ?? existingPublic?.area;
  const district = overrides?.district ?? shopData?.district ?? existingPublic?.district;
  const province = overrides?.province ?? shopData?.province ?? existingPublic?.province;
  const shortDescription =
    overrides?.shortDescription ?? shopData?.shortDescription ?? existingPublic?.shortDescription;
  const mainCategoryId =
    overrides?.mainCategoryId ?? shopData?.mainCategoryId ?? existingPublic?.mainCategoryId;
  const subcategoryId =
    overrides?.subcategoryId ?? shopData?.subcategoryId ?? existingPublic?.subcategoryId;
  const directoryStatus =
    overrides?.directoryStatus ?? shopData?.directoryStatus ?? existingPublic?.directoryStatus;
  const isVerified =
    overrides?.isVerified ?? shopData?.isVerified ?? existingPublic?.isVerified;
  const isFeatured =
    overrides?.isFeatured ?? shopData?.isFeatured ?? existingPublic?.isFeatured;
  const featuredStartAt =
    overrides?.featuredStartAt !== undefined
      ? overrides.featuredStartAt
      : shopData?.featuredStartAt !== undefined
        ? shopData.featuredStartAt
        : existingPublic?.featuredStartAt;
  const featuredEndAt =
    overrides?.featuredEndAt !== undefined
      ? overrides.featuredEndAt
      : shopData?.featuredEndAt !== undefined
        ? shopData.featuredEndAt
        : existingPublic?.featuredEndAt;
  const featuredPriority =
    overrides?.featuredPriority ?? shopData?.featuredPriority ?? existingPublic?.featuredPriority;
  const featuredSections =
    overrides?.featuredSections ?? shopData?.featuredSections ?? existingPublic?.featuredSections;
  const hasProducts =
    overrides?.hasProducts ?? shopData?.hasProducts ?? existingPublic?.hasProducts;
  const hasMenu = overrides?.hasMenu ?? shopData?.hasMenu ?? existingPublic?.hasMenu;
  const hasServices =
    overrides?.hasServices ?? shopData?.hasServices ?? existingPublic?.hasServices;
  const hasProperties =
    overrides?.hasProperties ?? shopData?.hasProperties ?? existingPublic?.hasProperties;

  return stripUndefined<ShopPublic>({
    id: shopId,
    slug,
    name,
    businessType: overrides?.businessType ?? shopData?.businessType ?? existingPublic?.businessType,
    logoUrl:
      overrides?.logoUrl ??
      publicSettings?.logoUrl ??
      shopData?.logoUrl ??
      existingPublic?.logoUrl ??
      '',
    coverImageUrl,
    city:
      overrides?.city ??
      publicSettings?.city ??
      shopData?.city ??
      existingPublic?.city ??
      '',
    area,
    district,
    province,
    shortDescription,
    publicContactPhone:
      overrides?.publicContactPhone ??
      publicSettings?.contactPhone ??
      shopData?.publicContactPhone ??
      existingPublic?.publicContactPhone,
    publicSupportEmail:
      overrides?.publicSupportEmail ??
      publicSettings?.contactEmail ??
      shopData?.publicSupportEmail ??
      existingPublic?.publicSupportEmail,
    storefrontAddress:
      overrides?.storefrontAddress ??
      publicSettings?.address ??
      shopData?.storefrontAddress ??
      existingPublic?.storefrontAddress ??
      shopData?.address,
    businessHours:
      overrides?.businessHours ??
      publicSettings?.businessHours ??
      shopData?.businessHours ??
      existingPublic?.businessHours,
    seoTitle:
      overrides?.seoTitle ??
      publicSettings?.seoTitle ??
      shopData?.seoTitle ??
      existingPublic?.seoTitle,
    seoDescription:
      overrides?.seoDescription ??
      publicSettings?.seoDescription ??
      shopData?.seoDescription ??
      existingPublic?.seoDescription,
    ogImageUrl:
      overrides?.ogImageUrl ??
      publicSettings?.ogImageUrl ??
      shopData?.ogImageUrl ??
      existingPublic?.ogImageUrl,
    websiteUrl:
      overrides?.websiteUrl ??
      publicSettings?.websiteUrl ??
      shopData?.websiteUrl ??
      existingPublic?.websiteUrl,
    socialLinks:
      overrides?.socialLinks ??
      publicSettings?.socialLinks ??
      shopData?.socialLinks ??
      existingPublic?.socialLinks,
    theme,
    status,
    mainCategoryId,
    subcategoryId,
    directoryStatus,
    isVerified,
    isFeatured,
    featuredStartAt,
    featuredEndAt,
    featuredPriority,
    featuredSections,
    hasProducts,
    hasMenu,
    hasServices,
    hasProperties,
    createdAt: overrides?.createdAt ?? shopData?.createdAt ?? existingPublic?.createdAt,
    updatedAt: overrides?.updatedAt || new Date().toISOString(),
  });
}

/**
 * Maps a master private Shop document into the strict non-PII ShopPublic projection
 * permitted for public storefront reading under firestore.rules.
 */
export function toShopPublic(shop: Shop | ShopPublic, publicSettings?: Partial<StoreSettings>): ShopPublic {
  return buildValidShopPublicProjection(shop.id, shop as Partial<Shop>, shop as Partial<ShopPublic>, publicSettings);
}

export function getShopSubscriptionStatus(shop?: Shop | null, gracePeriodDays = 0) {
  if (!shop) {
    return {
      isSuspended: false,
      isExpired: false,
      inGracePeriod: false,
      isTrial: false,
      isTrialExpired: false,
      isFreePlan: false,
      reminderStage: null as 7 | 3 | 1 | null,
      daysRemaining: 0,
      effectiveStatus: 'unknown' as const,
    };
  }
  const now = new Date();
  const nowMs = now.getTime();
  const sub = shop.subscription;
  const isSuspended = shop.status === 'suspended' || shop.status === 'inactive' || sub?.status === 'suspended';
  const isTrial = Boolean(sub?.status === 'trial' || sub?.isTrial || sub?.planId === 'free-trial');
  const expiryIso = sub?.trialEndDate && isTrial ? sub.trialEndDate : sub?.expiryDate;
  const expiryTime = expiryIso ? new Date(expiryIso).getTime() : 0;
  const isFreeStarter =
    sub?.planId === 'free-starter' && (sub?.status === 'active' || sub?.status === 'free');
  const graceMs = isTrial ? 0 : Math.max(0, gracePeriodDays) * 86400000;

  const pastExpiry = !isFreeStarter && expiryTime > 0 && expiryTime < nowMs;
  const inGracePeriod = Boolean(
    pastExpiry &&
      graceMs > 0 &&
      nowMs <= expiryTime + graceMs &&
      sub?.status !== 'expired' &&
      sub?.status !== 'cancelled' &&
      sub?.status !== 'suspended'
  );
  const isExpired =
    !isFreeStarter &&
    (sub?.status === 'expired' ||
      sub?.status === 'cancelled' ||
      (expiryTime > 0 && nowMs > expiryTime + graceMs));
  const isTrialExpired = Boolean(isTrial && isExpired);

  const daysRemaining = expiryTime > nowMs ? Math.ceil((expiryTime - nowMs) / 86400000) : 0;
  const reminderStage: 7 | 3 | 1 | null =
    isTrial && !isExpired && daysRemaining > 0
      ? daysRemaining <= 1
        ? 1
        : daysRemaining <= 3
        ? 3
        : daysRemaining <= 7
        ? 7
        : null
      : null;

  const effectiveStatus = isSuspended
    ? shop.status === 'inactive'
      ? 'inactive'
      : 'suspended'
    : isExpired
    ? 'expired'
    : isFreeStarter
    ? 'free'
    : isTrial
    ? 'trial'
    : sub?.status || 'active';

  return {
    isSuspended,
    isExpired,
    inGracePeriod,
    isTrial,
    isTrialExpired,
    isFreePlan: isFreeStarter,
    reminderStage,
    daysRemaining,
    effectiveStatus,
  };
}

// ====================================================
// SUBSCRIPTION PLANS & PLATFORM SETTINGS
// ====================================================

const ACTIVE_PLANS_CACHE_KEY = 'sbkhush_active_plans_cache_v1';

export function getCachedActiveSubscriptionPlans(): SubscriptionPlan[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(ACTIVE_PLANS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SubscriptionPlan =>
        Boolean(item && typeof item === 'object' && typeof item.id === 'string' && typeof item.name === 'string')
    );
  } catch {
    return [];
  }
}

function writeActiveSubscriptionPlansCache(plans: SubscriptionPlan[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(ACTIVE_PLANS_CACHE_KEY, JSON.stringify(plans));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

export function clearActiveSubscriptionPlansCache(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(ACTIVE_PLANS_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function getSubscriptionPlans(activeOnly = false): Promise<SubscriptionPlan[]> {
  try {
    const snap = await getDocs(collection(db, 'platform_plans'));
    if (snap.empty) {
      return activeOnly
        ? DEFAULT_SUBSCRIPTION_PLANS.filter((p) => p.isActive)
        : DEFAULT_SUBSCRIPTION_PLANS;
    }
    const list: SubscriptionPlan[] = [];
    snap.forEach((d) => {
      list.push({ ...(d.data() as SubscriptionPlan), id: d.id });
    });
    const sorted = list.sort((a, b) => (a.order || 0) - (b.order || 0));
    const activePlans = sorted.filter((p) => p.isActive);
    writeActiveSubscriptionPlansCache(activePlans);
    return activeOnly ? activePlans : sorted;
  } catch (err) {
    console.warn('Could not load subscription plans from Firestore, using defaults:', err);
    return activeOnly
      ? DEFAULT_SUBSCRIPTION_PLANS.filter((p) => p.isActive)
      : DEFAULT_SUBSCRIPTION_PLANS;
  }
}

export async function seedDefaultPlansIfEmpty(): Promise<void> {
  try {
    const snap = await getDocs(collection(db, 'platform_plans'));
    if (snap.empty) {
      const batch = writeBatch(db);
      for (const plan of DEFAULT_SUBSCRIPTION_PLANS) {
        batch.set(doc(db, 'platform_plans', plan.id), stripUndefined({
          ...plan,
          createdAt: new Date().toISOString(),
        }));
      }
      await batch.commit();
    }
  } catch (err) {
    console.warn('Seed default plans note:', err);
  }
}

export async function saveSubscriptionPlan(plan: Partial<SubscriptionPlan>): Promise<string> {
  const id = plan.id || sanitizeShopSlug(plan.name || `plan-${Date.now()}`);
  const now = new Date().toISOString();
  const payload = stripUndefined<SubscriptionPlan>({
    id,
    name: plan.name || 'Custom Plan',
    slug: plan.slug || id,
    description: plan.description || '',
    monthlyPrice: Number(plan.monthlyPrice) || 0,
    yearlyPrice: Number(plan.yearlyPrice) || 0,
    durationDays: Number(plan.durationDays) || 30,
    maxProducts: plan.maxProducts !== undefined ? Number(plan.maxProducts) : 50,
    maxRecords: plan.maxRecords !== undefined ? Number(plan.maxRecords) : (plan.maxProducts !== undefined ? Number(plan.maxProducts) : 120),
    maxStorageMB: Number(plan.maxStorageMB) || 100,
    maxStaff: Number(plan.maxStaff) || 1,
    features: plan.features || DEFAULT_SUBSCRIPTION_PLANS[1].features,
    isActive: plan.isActive !== false,
    isPopular: Boolean(plan.isPopular),
    order: Number(plan.order) || 1,
    createdAt: plan.createdAt || now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'platform_plans', id), payload, { merge: true });
    clearActiveSubscriptionPlansCache();
    await logPlatformActivity('Updated Plan', 'plan', id, `Saved plan ${payload.name} (Rs. ${payload.monthlyPrice}/mo)`);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `platform_plans/${id}`);
  }
}

export async function deleteSubscriptionPlan(planId: string): Promise<void> {
  const shops = await getAllShopsAdmin();
  const inUse = shops.some((s) => s.subscription?.planId === planId);
  if (inUse) {
    throw new Error('Cannot delete a subscription plan currently assigned to active shops. Disable it instead.');
  }
  try {
    await deleteDoc(doc(db, 'platform_plans', planId));
    clearActiveSubscriptionPlansCache();
    await logPlatformActivity('Deleted Plan', 'plan', planId, `Deleted plan ${planId}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `platform_plans/${planId}`);
  }
}

export function normalizeFreeTrialConfig(raw?: Partial<FreeTrialConfig> | null): FreeTrialConfig {
  const durationDays = Math.max(1, Math.min(90, Number(raw?.durationDays ?? DEFAULT_FREE_TRIAL_CONFIG.durationDays) || 14));
  return {
    ...DEFAULT_FREE_TRIAL_CONFIG,
    ...(raw || {}),
    enabled: raw?.enabled !== undefined ? Boolean(raw.enabled) : DEFAULT_FREE_TRIAL_CONFIG.enabled,
    planId: 'free-trial',
    planName: (raw?.planName || DEFAULT_FREE_TRIAL_CONFIG.planName).trim() || 'Free Trial',
    durationDays,
    maxProducts: raw?.maxProducts !== undefined ? Number(raw.maxProducts) : DEFAULT_FREE_TRIAL_CONFIG.maxProducts,
    maxRecords: raw?.maxRecords !== undefined ? Number(raw.maxRecords) : DEFAULT_FREE_TRIAL_CONFIG.maxRecords,
    maxStorageMB: Math.max(10, Number(raw?.maxStorageMB ?? DEFAULT_FREE_TRIAL_CONFIG.maxStorageMB) || 150),
    maxStaff: Math.max(1, Number(raw?.maxStaff ?? DEFAULT_FREE_TRIAL_CONFIG.maxStaff) || 2),
    allowImageUploads: raw?.allowImageUploads !== false,
    allowCategoryFeatures: raw?.allowCategoryFeatures !== false,
    allowCustomerManagement: raw?.allowCustomerManagement !== false,
    allowBasicReports: raw?.allowBasicReports !== false,
    allowPos: raw?.allowPos !== false,
    allowCustomBranding: raw?.allowCustomBranding !== false,
  };
}

export async function getPlatformSettings(): Promise<PlatformSettings> {
  try {
    const snap = await getDoc(doc(db, 'platform_settings', 'general'));
    if (snap.exists()) {
      const data = snap.data() as Partial<PlatformSettings>;
      return {
        ...DEFAULT_PLATFORM_SETTINGS,
        ...data,
        socialLinks: {
          ...(DEFAULT_PLATFORM_SETTINGS.socialLinks || {}),
          ...(data.socialLinks || {}),
        },
        easypaisaDetails: {
          ...DEFAULT_PLATFORM_SETTINGS.easypaisaDetails,
          ...(data.easypaisaDetails || {}),
        },
        jazzcashDetails: {
          ...DEFAULT_PLATFORM_SETTINGS.jazzcashDetails,
          ...(data.jazzcashDetails || {}),
        },
        bankDetails: {
          ...DEFAULT_PLATFORM_SETTINGS.bankDetails,
          ...(data.bankDetails || {}),
        },
        freeTrialConfig: normalizeFreeTrialConfig(data.freeTrialConfig),
      };
    }
    return DEFAULT_PLATFORM_SETTINGS;
  } catch (err) {
    console.warn('Could not load platform settings from Firestore, falling back to defaults:', err);
    return DEFAULT_PLATFORM_SETTINGS;
  }
}

export async function getPlatformSettingsStrict(): Promise<{ settings: PlatformSettings; fromFirestore: boolean; error?: string }> {
  try {
    const snap = await getDoc(doc(db, 'platform_settings', 'general'));
    if (snap.exists()) {
      const data = snap.data() as Partial<PlatformSettings>;
      return {
        fromFirestore: true,
        settings: {
          ...DEFAULT_PLATFORM_SETTINGS,
          ...data,
          socialLinks: {
            ...(DEFAULT_PLATFORM_SETTINGS.socialLinks || {}),
            ...(data.socialLinks || {}),
          },
          easypaisaDetails: {
            ...DEFAULT_PLATFORM_SETTINGS.easypaisaDetails,
            ...(data.easypaisaDetails || {}),
          },
          jazzcashDetails: {
            ...DEFAULT_PLATFORM_SETTINGS.jazzcashDetails,
            ...(data.jazzcashDetails || {}),
          },
          bankDetails: {
            ...DEFAULT_PLATFORM_SETTINGS.bankDetails,
            ...(data.bankDetails || {}),
          },
          freeTrialConfig: normalizeFreeTrialConfig(data.freeTrialConfig),
        },
      };
    }
    return { fromFirestore: false, settings: DEFAULT_PLATFORM_SETTINGS };
  } catch (err: any) {
    return {
      fromFirestore: false,
      settings: DEFAULT_PLATFORM_SETTINGS,
      error: err?.message || 'Failed to read platform settings from Firestore.',
    };
  }
}

export async function updatePlatformSettings(settings: Partial<PlatformSettings>): Promise<PlatformSettings> {
  const normalizedPayload: Partial<PlatformSettings> = { ...settings };
  if (settings.socialLinks !== undefined) {
    normalizedPayload.socialLinks = normalizeAndValidateSocialLinks(settings.socialLinks);
  }
  if (settings.websiteUrl !== undefined) {
    normalizedPayload.websiteUrl = normalizeOptionalHttpUrl(settings.websiteUrl, 'Platform Website URL');
  }
  if (settings.freeTrialConfig !== undefined) {
    normalizedPayload.freeTrialConfig = {
      ...normalizeFreeTrialConfig(settings.freeTrialConfig),
      updatedAt: new Date().toISOString(),
    };
  }

  try {
    const existing = await getPlatformSettings();
    const updatedAt = new Date().toISOString();
    await setDoc(
      doc(db, 'platform_settings', 'general'),
      stripUndefined({ ...normalizedPayload, updatedAt }),
      { merge: true }
    );
    await logPlatformActivity('Updated Platform Settings', 'settings', 'general', 'Updated Super Admin billing, trial & platform settings');
    return {
      ...existing,
      ...normalizedPayload,
      socialLinks: normalizedPayload.socialLinks ?? existing.socialLinks,
      easypaisaDetails: {
        ...existing.easypaisaDetails,
        ...(normalizedPayload.easypaisaDetails || {}),
      },
      jazzcashDetails: {
        ...existing.jazzcashDetails,
        ...(normalizedPayload.jazzcashDetails || {}),
      },
      bankDetails: {
        ...existing.bankDetails,
        ...(normalizedPayload.bankDetails || {}),
      },
      freeTrialConfig: normalizedPayload.freeTrialConfig ?? existing.freeTrialConfig,
      updatedAt,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'platform_settings/general');
  }
}

// ====================================================
// SHOP RESOLUTION, REGISTRATION & MANAGEMENT
// ====================================================

export async function checkSlugAvailability(rawSlug: string): Promise<{ available: boolean; cleanSlug: string; reason?: string }> {
  const cleanSlug = sanitizeShopSlug(rawSlug);
  if (!isValidShopSlug(cleanSlug)) {
    return {
      available: false,
      cleanSlug,
      reason: 'Slug must be 3–50 lowercase letters, numbers, or hyphens (cannot be a reserved route).',
    };
  }
  try {
    const [slugSnap, publicSnap] = await Promise.all([
      getDoc(doc(db, 'shop_slugs', cleanSlug)),
      getDoc(doc(db, 'shops_public', cleanSlug)),
    ]);
    if (slugSnap.exists() || publicSnap.exists()) {
      return { available: false, cleanSlug, reason: 'This shop URL slug is already taken.' };
    }
    return { available: true, cleanSlug };
  } catch (err) {
    console.warn('Slug check warning:', err);
    return { available: true, cleanSlug };
  }
}

/**
 * Public-safe storefront lookup: reads ONLY /shop_slugs/{slug} + /shops_public/{shopId}.
 * Never touches private /shops/{shopId} documents containing owner PII or billing data.
 */
export async function getShopPublicBySlug(slug: string): Promise<ShopPublic | null> {
  const cleanSlug = sanitizeShopSlug(slug);
  if (!cleanSlug) return null;
  try {
    const slugSnap = await getDoc(doc(db, 'shop_slugs', cleanSlug));
    if (slugSnap.exists()) {
      const shopId = slugSnap.data().shopId;
      const pubSnap = await getDoc(doc(db, 'shops_public', shopId));
      if (pubSnap.exists()) {
        return { ...(pubSnap.data() as ShopPublic), id: pubSnap.id };
      }
    }
    const directPubSnap = await getDoc(doc(db, 'shops_public', cleanSlug));
    if (directPubSnap.exists()) {
      return { ...(directPubSnap.data() as ShopPublic), id: directPubSnap.id };
    }
    return null;
  } catch (err) {
    console.warn('getShopPublicBySlug error:', err);
    return null;
  }
}

export async function getShopPublicById(shopId: string): Promise<ShopPublic | null> {
  try {
    const pubSnap = await getDoc(doc(db, 'shops_public', shopId));
    return pubSnap.exists() ? { ...(pubSnap.data() as ShopPublic), id: pubSnap.id } : null;
  } catch {
    return null;
  }
}

export async function getActiveDirectoryShopsPublic(): Promise<ShopPublic[]> {
  try {
    const q = query(
      collection(db, 'shops_public'),
      where('status', '==', 'active'),
      where('directoryStatus', 'in', ['approved', 'published'])
    );
    const snap = await getDocs(q);
    const list: ShopPublic[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as ShopPublic), id: d.id }));
    return list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  } catch (err: any) {
    console.warn('[shops_public] getActiveDirectoryShopsPublic query error:', err?.message || err);
    return [];
  }
}

export async function getShopBySlug(slug: string): Promise<Shop | null> {
  const cleanSlug = sanitizeShopSlug(slug);
  if (!cleanSlug) return null;
  try {
    const slugSnap = await getDoc(doc(db, 'shop_slugs', cleanSlug));
    if (slugSnap.exists()) {
      const shopId = slugSnap.data().shopId;
      const shopSnap = await getDoc(doc(db, 'shops', shopId));
      if (shopSnap.exists()) {
        return { ...(shopSnap.data() as Shop), id: shopSnap.id };
      }
    }
    const directSnap = await getDoc(doc(db, 'shops', cleanSlug));
    if (directSnap.exists()) {
      return { ...(directSnap.data() as Shop), id: directSnap.id };
    }
    return null;
  } catch (err) {
    console.warn('getShopBySlug note:', err);
    return null;
  }
}

export async function getShopById(shopId: string): Promise<Shop | null> {
  try {
    const snap = await getDoc(doc(db, 'shops', shopId));
    return snap.exists() ? { ...(snap.data() as Shop), id: snap.id } : null;
  } catch {
    return null;
  }
}

export async function getActiveDirectoryShops(): Promise<ShopPublic[]> {
  return getActiveDirectoryShopsPublic();
}

export async function getAllShopsAdmin(): Promise<Shop[]> {
  try {
    const snap = await getDocs(collection(db, 'shops'));
    const list: Shop[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as Shop), id: d.id }));
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'shops');
  }
}

export async function getShopsByOwner(ownerUid: string): Promise<Shop[]> {
  if (!ownerUid) return [];
  const results = await Promise.allSettled([
    getDocs(query(collection(db, 'shops'), where('ownerUid', '==', ownerUid))),
    getDocs(query(collection(db, 'shops'), where('merchantUid', '==', ownerUid))),
    getDocs(query(collection(db, 'shops'), where('ownerId', '==', ownerUid))),
  ]);

  const firstRejected = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
  if (results.every((r) => r.status === 'rejected') && firstRejected) {
    throw firstRejected.reason;
  }

  const mapSnap = (res: PromiseSettledResult<Awaited<ReturnType<typeof getDocs>>>): Shop[] => {
    if (res.status !== 'fulfilled') return [];
    const list: Shop[] = [];
    res.value.forEach((d) => list.push({ ...(d.data() as Shop), id: d.id }));
    return list;
  };

  const { shops } = prioritizeShopLookupResults({
    uid: ownerUid,
    shopsByOwnerUid: mapSnap(results[0]),
    shopsByMerchantUid: mapSnap(results[1]),
    shopsByOwnerId: mapSnap(results[2]),
  });

  return shops;
}

export function auditShopCnicStatus(shop?: Partial<Shop> | null): 'verified' | 'pending_audit' | 'released' {
  if (!shop) return 'pending_audit';
  if (shop.cnicStatus === 'released') return 'released';
  if (shop.cnicHash && shop.cnicVerified !== false) return 'verified';
  return 'pending_audit';
}

export async function ownerHasPendingCnicAudit(ownerUid: string): Promise<boolean> {
  if (!ownerUid) return false;
  try {
    const owned = await getShopsByOwner(ownerUid);
    return owned.some(
      (s: Shop) => String(s.status) !== 'deleted' && auditShopCnicStatus(s) === 'pending_audit'
    );
  } catch {
    return false;
  }
}

async function computeCnicRegistryHash(normalizedCnic: string): Promise<string> {
  const input = `sbkhush-cnic-v1:${firebaseConfig.projectId}:${normalizedCnic}`;
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  throw new Error('Secure Web Crypto SHA-256 is required to verify CNIC.');
}

function isCloudFunctionReachabilityError(err: any): boolean {
  const code = String(err?.code || '').toLowerCase();
  const msg = String(err?.message || '').toLowerCase();
  return (
    code.includes('internal') ||
    code.includes('unavailable') ||
    code.includes('not-found') ||
    code.includes('unimplemented') ||
    !code ||
    /fetch|cors|network|failed to fetch/i.test(msg)
  );
}

export async function registerNewShop(input: {
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  cnic: string;
  shopName: string;
  shopSlug: string;
  businessType?: BusinessType;
  mainCategoryId?: string;
  subcategoryId?: string;
  configurableBusinessLabel?: string;
  enabledModules?: string[];
  industrySettings?: Record<string, string | number | boolean>;
  city: string;
  province?: string;
  address: string;
  planId: string;
  billingCycle: BillingCycle;
  referralCode?: string;
  referralSource?: 'referral_link' | 'qr_scan' | 'manual_assisted' | 'code_entry';
  referralCapturedAt?: string;
  leadId?: string;
  paymentProof?: {
    method: 'easypaisa' | 'jazzcash' | 'bank_transfer';
    transactionId: string;
    senderNumber: string;
    proofUrl: string;
  };
}): Promise<Shop> {
  const cnicCheck = isValidCnic(input.cnic);
  if (!cnicCheck.valid) {
    throw new Error(cnicCheck.error || 'Please enter a valid 13-digit Pakistani CNIC.');
  }

  const slugCheck = await checkSlugAvailability(input.shopSlug);
  if (!slugCheck.available) {
    throw new Error(slugCheck.reason || 'Shop URL slug is unavailable.');
  }

  const hasPendingAudit = await ownerHasPendingCnicAudit(input.ownerId);
  if (hasPendingAudit) {
    throw new Error(CNIC_AUDIT_BLOCK_MESSAGE);
  }

  const plans = await getSubscriptionPlans();
  const requestedPlan = plans.find((p) => p.id === input.planId) || plans[0] || DEFAULT_SUBSCRIPTION_PLANS[0];
  const businessType: BusinessType = normalizeBusinessType(input.businessType) || 'general_store';
  const industryMeta = getIndustryMeta(businessType);
  const resolvedProvince =
    input.province?.trim() || getPakistanLocation(input.city.trim())?.province || undefined;

  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== input.ownerId) {
    throw new Error('Please sign in with the shop owner account before registering.');
  }

  let registeredShop: Shop | null = null;

  const payload = {
    ownerName: input.ownerName.trim(),
    ownerEmail: input.ownerEmail.trim(),
    ownerPhone: input.ownerPhone.trim(),
    cnic: cnicCheck.normalized,
    shopName: input.shopName.trim(),
    shopSlug: slugCheck.cleanSlug,
    businessType,
    mainCategoryId: input.mainCategoryId || undefined,
    subcategoryId: input.subcategoryId || undefined,
    configurableBusinessLabel: input.configurableBusinessLabel?.trim() || undefined,
    enabledModules: input.enabledModules || industryMeta.enabledModules,
    industrySettings: input.industrySettings,
    city: input.city.trim(),
    province: resolvedProvince,
    address: input.address.trim(),
    planId: input.planId,
    billingCycle: input.billingCycle,
  };

  // Tier 1: Firebase Cloud Function registerShopWithCnic (server-side HMAC + transaction)
  if (!isCloudFunctionsUnavailable()) {
    try {
      const registerFn = httpsCallable<typeof payload, { shop: Shop }>(functions, 'registerShopWithCnic');
      const result = await registerFn(payload);
      if (result?.data?.shop) {
        registeredShop = result.data.shop;
      }
    } catch (cfErr: any) {
      const code = String(cfErr?.code || '');
      const msg = String(cfErr?.message || '');
      // Reject duplicates, slug conflicts, or audit blocks immediately — NEVER bypass!
      if (
        code.includes('already-exists') ||
        msg.includes('Only one shop can be registered against one CNIC')
      ) {
        throw new Error(
          msg.toLowerCase().includes('slug') ? msg : DUPLICATE_CNIC_ERROR_MESSAGE
        );
      }
      if (
        code.includes('invalid-argument') ||
        code.includes('permission-denied') ||
        code.includes('failed-precondition') ||
        code.includes('unauthenticated')
      ) {
        throw new Error(msg || 'CNIC shop registration rejected.');
      }
      if (isCloudFunctionReachabilityError(cfErr)) {
        markCloudFunctionsUnavailable();
      }
    }
  }

  // Tier 2: Express backend /api/shops/register (Cloud Run / VPS full-stack deployments)
  if (!registeredShop) {
    let backendReachable = false;
    try {
      const idToken = await currentUser.getIdToken();
      const apiRes = await apiFetch('/api/shops/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(payload),
      });
      const contentType = String(apiRes.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('application/json')) {
        backendReachable = true;
        const json = await apiRes.json();
        if (!apiRes.ok) {
          if (apiRes.status === 409 && json?.code === 'DUPLICATE_CNIC') {
            throw new Error(DUPLICATE_CNIC_ERROR_MESSAGE);
          }
          throw new Error(json?.error || 'Failed to verify CNIC and register shop.');
        }
        registeredShop = json.shop as Shop;
      }
    } catch (apiErr: any) {
      if (apiErr?.isUnconfiguredBackend || apiErr instanceof TypeError) {
        backendReachable = false;
      } else if (backendReachable) {
        throw apiErr;
      } else if (
        apiErr?.status === 400 ||
        apiErr?.status === 401 ||
        apiErr?.status === 403 ||
        apiErr?.status === 409
      ) {
        throw apiErr;
      }
    }
  }

  // Tier 3: Atomic 2-step Firestore batch fallback enforced by firestore.rules
  // (for static Spark deployments like GitHub Pages where neither Cloud Functions nor Express API is hosted)
  if (!registeredShop) {
    try {
      const cnicHash = await computeCnicRegistryHash(cnicCheck.normalized);
      const cnicMasked = maskCnic(cnicCheck.normalized);
      const cnicLast4 = cnicCheck.normalized.slice(-4);
      const cleanSlug = slugCheck.cleanSlug;
      const shopId = cleanSlug;
      const now = new Date();
      const nowIso = now.toISOString();
      const platformSettings = await getPlatformSettings().catch(() => DEFAULT_PLATFORM_SETTINGS);
      const trialCfg = normalizeFreeTrialConfig(platformSettings.freeTrialConfig);
      const freePlan =
        plans.find((p) => p.id === 'free-starter') ||
        DEFAULT_SUBSCRIPTION_PLANS.find((p) => p.id === 'free-starter') ||
        DEFAULT_SUBSCRIPTION_PLANS[0];
      const useAutoTrial = Boolean(trialCfg.enabled);
      const trialDays = trialCfg.durationDays || 14;
      const expiryDate = new Date(
        now.getTime() + (useAutoTrial ? trialDays : freePlan.durationDays || 36500) * 24 * 60 * 60 * 1000
      ).toISOString();
      const ownerEmailLower = payload.ownerEmail.toLowerCase();
      const isServiceIndustry = industryMeta.isServiceIndustry;
      const themeProfile = STOREFRONT_THEMES[businessType] || STOREFRONT_THEMES.general_store;

      const newShop = stripUndefined<Shop>({
        id: shopId,
        shopId,
        slug: cleanSlug,
        name: payload.shopName,
        businessType,
        mainCategoryId: payload.mainCategoryId,
        subcategoryId: payload.subcategoryId,
        configurableBusinessLabel: payload.configurableBusinessLabel,
        enabledModules: payload.enabledModules,
        industrySettings: payload.industrySettings,
        ownerId: input.ownerId,
        ownerUid: input.ownerId,
        merchantUid: input.ownerId,
        ownerName: payload.ownerName,
        ownerEmail: ownerEmailLower,
        merchantEmail: ownerEmailLower,
        ownerPhone: payload.ownerPhone,
        city: payload.city,
        province: resolvedProvince,
        address: payload.address,
        cnicHash,
        cnicMasked,
        cnicLast4,
        cnicVerified: true,
        cnicStatus: 'verified',
        cnicUpdatedAt: nowIso,
        logoUrl: '',
        status: 'active',
        shopStatus: 'active',
        subscriptionStatus: useAutoTrial ? 'trial' : 'active',
        assignmentStatus: 'assigned',
        activatedAt: nowIso,
        merchantLastLoginAt: nowIso,
        subscription: useAutoTrial
          ? {
              planId: 'free-trial',
              planName: trialCfg.planName || 'Free Trial',
              status: 'trial',
              billingCycle: 'monthly',
              pricePaid: 0,
              startDate: nowIso,
              expiryDate,
              autoRenew: false,
              isTrial: true,
              trialStartDate: nowIso,
              trialEndDate: expiryDate,
              trialDurationDays: trialDays,
              isTrialUsed: true,
            }
          : {
              planId: 'free-starter',
              planName: freePlan.name || 'Free Plan',
              status: 'active',
              billingCycle: 'monthly',
              pricePaid: 0,
              startDate: nowIso,
              expiryDate,
              autoRenew: false,
            },
        usage: {
          productsCount: 0,
          ordersCount: 0,
          storageBytes: 0,
          staffCount: 1,
        },
        theme: {
          primaryColor: themeProfile.defaultPrimary,
          accentColor: themeProfile.defaultAccent,
          heroTitle: `Welcome to ${payload.shopName}`,
          heroSubtitle: industryMeta.description,
          showTestimonials: true,
          showBuyingGuide: Boolean(freePlan.features?.buyingGuide),
        },
        onboardingChecklist: {
          accountCreated: true,
          logoUploaded: false,
          paymentConfigured: false,
          firstProductAdded: false,
        },
        lastActivityAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      const cnicRegistryPayload = {
        hmacKey: cnicHash,
        cnicLast4,
        cnicMasked,
        shopId,
        shopSlug: cleanSlug,
        shopName: payload.shopName,
        ownerId: input.ownerId,
        status: 'active',
        freeTrialUsed: useAutoTrial,
        freeTrialUsedAt: useAutoTrial ? nowIso : undefined,
        freeTrialShopId: useAutoTrial ? shopId : undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const slugPayload = {
        slug: cleanSlug,
        shopId,
        ownerId: input.ownerId,
        name: payload.shopName,
        createdAt: nowIso,
      };

      // Step 1: Atomic Firestore writeBatch with existsAfter / getAfter cross-doc enforcement in firestore.rules
      const batch1 = writeBatch(db);
      batch1.set(doc(db, 'cnic_registry', cnicHash), stripUndefined(cnicRegistryPayload));
      batch1.set(doc(db, 'shop_slugs', cleanSlug), stripUndefined(slugPayload));
      batch1.set(doc(db, 'shops', shopId), newShop);

      try {
        await batch1.commit();
      } catch (batchErr: any) {
        const diag = logFirebasePermissionDiagnostic({
          error: batchErr,
          collectionPath: `shops/${shopId}, shop_slugs/${cleanSlug}, cnic_registry/[redacted]`,
          operationType: OperationType.CREATE,
          step: 'tier3_batch1_cnic_slug_shop',
          uid: input.ownerId,
          businessId: shopId,
          businessType,
        });
        const bCode = String(batchErr?.code || '').toLowerCase();
        const bMsg = String(batchErr?.message || '').toLowerCase();
        if (bCode.includes('already-exists')) {
          const existingSlug = await getDoc(doc(db, 'shop_slugs', cleanSlug)).catch(() => null);
          if (existingSlug?.exists()) {
            throw new Error('This shop URL slug is already taken.');
          }
          throw new Error(DUPLICATE_CNIC_ERROR_MESSAGE);
        }
        if (
          bCode.includes('permission-denied') ||
          bMsg.includes('permission') ||
          bMsg.includes('insufficient permissions')
        ) {
          const existingSlug = await getDoc(doc(db, 'shop_slugs', cleanSlug)).catch(() => null);
          if (existingSlug?.exists()) {
            throw new Error('This shop URL slug is already taken.');
          }
          throw new Error(
            `Business registration was blocked by Firestore security rules [step: ${diag.step}, code: ${diag.errorCode}]. If this CNIC is already registered, sign in to your existing business account; otherwise check deployed Firestore rules and retry.`
          );
        }
        throw batchErr;
      }

      // Step 2: Provision public mirror, owner RBAC staff, memberships, settings, categories & audit log
      const cleanPublicShop = buildValidShopPublicProjection(
        shopId,
        newShop,
        undefined,
        undefined,
        { status: 'active', updatedAt: nowIso }
      );

      const ownerStaffPayload: StaffMember = {
        uid: input.ownerId,
        email: ownerEmailLower,
        name: payload.ownerName,
        role: 'shop_owner',
        permissions: ALL_STAFF_PERMISSIONS.map((p) => p.key),
        status: 'active',
        createdAt: nowIso,
      };

      const membershipPayload: ShopMembership = {
        shopId,
        shopName: payload.shopName,
        shopSlug: cleanSlug,
        role: 'shop_owner',
        joinedAt: nowIso,
      };

      const publicSettingsPayload = stripUndefined({
        siteName: payload.shopName,
        configurableBusinessLabel: payload.configurableBusinessLabel,
        whatsappOrderOnly: Boolean(payload.industrySettings?.whatsappOrderOnly),
        minimumOrderValue:
          payload.industrySettings?.minimumOrderValue !== undefined
            ? Number(payload.industrySettings.minimumOrderValue)
            : undefined,
        deliveryRadiusKm:
          payload.industrySettings?.deliveryRadiusKm !== undefined
            ? Number(payload.industrySettings.deliveryRadiusKm)
            : undefined,
        logoUrl: '',
        primaryColor: themeProfile.defaultPrimary,
        accentColor: themeProfile.defaultAccent,
        announcement: isServiceIndustry
          ? `Welcome to ${payload.shopName} — Book online or reach us on WhatsApp.`
          : INITIAL_SETTINGS.announcement,
        contactPhone: payload.ownerPhone,
        whatsappNumber: payload.ownerPhone,
        contactEmail: ownerEmailLower,
        address: `${payload.address}, ${payload.city}`,
        city: payload.city,
        shippingFee: INITIAL_SETTINGS.shippingFee,
        freeShippingThreshold: INITIAL_SETTINGS.freeShippingThreshold,
        currency: INITIAL_SETTINGS.currency,
        currencySymbol: INITIAL_SETTINGS.currencySymbol,
        codEnabled: payload.industrySettings?.codEnabled !== false,
        aboutUs: INITIAL_SETTINGS.aboutUs,
        selfPickupDetails: {
          ...INITIAL_SETTINGS.selfPickupDetails,
          title: `${payload.shopName} Outlet (${payload.city})`,
          address: payload.address,
          city: payload.city,
          contactPhone: payload.ownerPhone,
        },
        socialLinks: INITIAL_SETTINGS.socialLinks,
        easypaisaDetails: { enabled: false, accountTitle: '', accountNumber: '' },
        jazzcashDetails: { enabled: false, accountTitle: '', accountNumber: '' },
        bankDetails: { ...INITIAL_SETTINGS.bankDetails, accountTitle: payload.shopName },
        updatedAt: nowIso,
      });

      const privateSettingsPayload = stripUndefined({
        bankDetails: { ...INITIAL_SETTINGS.bankDetails, accountTitle: payload.shopName },
        easypaisaDetails: {
          ...INITIAL_SETTINGS.easypaisaDetails,
          accountTitle: payload.shopName,
          accountNumber: payload.ownerPhone,
        },
        jazzcashDetails: {
          ...INITIAL_SETTINGS.jazzcashDetails,
          accountTitle: payload.shopName,
          accountNumber: payload.ownerPhone,
        },
        ownerBillingEmail: ownerEmailLower,
        ownerPrivatePhone: payload.ownerPhone,
        updatedAt: nowIso,
      });

      const shopMemberPayload: ShopMemberRecord = {
        id: `${shopId}_${input.ownerId}`,
        shopId,
        shopName: payload.shopName,
        shopSlug: cleanSlug,
        uid: input.ownerId,
        email: ownerEmailLower,
        displayName: payload.ownerName,
        role: 'shop_owner',
        permissions: ownerStaffPayload.permissions,
        status: 'active',
        assignmentStatus: 'assigned',
        joinedAt: nowIso,
        updatedAt: nowIso,
      };

      const commitStep2 = async () => {
        const batch2 = writeBatch(db);
        const initialDirectoryPublicDoc = stripUndefined({
          ...cleanPublicShop,
          mainCategoryId: input.mainCategoryId || undefined,
          subcategoryId: input.subcategoryId || undefined,
          directoryStatus: 'pending_review' as const,
          isFeatured: false,
          isVerified: false,
        });
        batch2.set(doc(db, 'shops_public', shopId), initialDirectoryPublicDoc);
        batch2.set(doc(db, 'shops', shopId, 'staff', input.ownerId), stripUndefined(ownerStaffPayload));
        batch2.set(doc(db, 'users', input.ownerId, 'shopMemberships', shopId), stripUndefined(membershipPayload));
        batch2.set(doc(db, 'shopMembers', `${shopId}_${input.ownerId}`), stripUndefined(shopMemberPayload));
        batch2.set(doc(db, 'shops', shopId, 'settings', 'public'), publicSettingsPayload);
        batch2.set(doc(db, 'shops', shopId, 'settings', 'private'), privateSettingsPayload);

        for (const cat of getDefaultCategoriesForBusinessType(businessType)) {
          const catId = `cat_${cat.slug}`;
          batch2.set(
            doc(db, 'shops', shopId, 'categories', catId),
            stripUndefined({ ...cat, id: catId, shopId })
          );
        }

        const logId = `plog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        batch2.set(doc(db, 'platform_activity_logs', logId), {
          id: logId,
          actorId: input.ownerId,
          actorEmail: ownerEmailLower,
          action: 'Registered Shop (CNIC Verified)',
          targetType: 'shop',
          targetId: shopId,
          details: `Registered ${payload.shopName} in ${payload.city} with CNIC ${cnicMasked}`,
          createdAt: nowIso,
        });

        await batch2.commit();
      };

      try {
        await commitStep2();
      } catch (firstB2Err: any) {
        logFirebasePermissionDiagnostic({
          error: firstB2Err,
          collectionPath: `shops_public/${shopId}, shops/${shopId}/staff/${input.ownerId}, users/${input.ownerId}/shopMemberships/${shopId}, shopMembers/${shopId}_${input.ownerId}, shops/${shopId}/settings/{public,private}, platform_activity_logs`,
          operationType: OperationType.WRITE,
          step: 'tier3_batch2_projection_rbac_settings_attempt1',
          uid: input.ownerId,
          businessId: shopId,
          businessType,
        });
        // Retry Step 2 once in case Firestore propagation lags slightly after Step 1
        try {
          await commitStep2();
        } catch (b2Err: any) {
          const diag = logFirebasePermissionDiagnostic({
            error: b2Err,
            collectionPath: `shops_public/${shopId}, shops/${shopId}/staff/${input.ownerId}, users/${input.ownerId}/shopMemberships/${shopId}, shopMembers/${shopId}_${input.ownerId}, shops/${shopId}/settings/{public,private}, platform_activity_logs`,
            operationType: OperationType.WRITE,
            step: 'tier3_batch2_projection_rbac_settings',
            uid: input.ownerId,
            businessId: shopId,
            businessType,
          });
          throw new Error(
            `Business profile setup failed due to Firestore permissions or write validation [step: ${diag.step}, code: ${diag.errorCode}].`
          );
        }
      }

      registeredShop = newShop;
    } catch (fallbackErr: any) {
      const msg = String(fallbackErr?.message || '');
      if (
        msg === DUPLICATE_CNIC_ERROR_MESSAGE ||
        msg.includes('[step:') ||
        msg.toLowerCase().includes('slug') ||
        msg.toLowerCase().includes('already taken') ||
        msg.toLowerCase().includes('already associated')
      ) {
        throw fallbackErr;
      }
      const diag = logFirebasePermissionDiagnostic({
        error: fallbackErr,
        collectionPath: `shops/${slugCheck.cleanSlug}`,
        operationType: OperationType.WRITE,
        step: 'tier3_registration_fallback',
        uid: input.ownerId,
        businessId: slugCheck.cleanSlug,
        businessType,
      });
      throw new Error(
        `Shop registration failed [step: ${diag.step}, code: ${diag.errorCode}]. Please try again or contact SB Khush Support.`
      );
    }
  }

  if (!registeredShop) {
    throw new Error(
      'Shop registration verification service is temporarily unreachable. Please try again or contact SB Khush Support.'
    );
  }

  // Refresh Firebase Auth custom claims so the new owner immediately receives shopRoles claims
  await currentUser.getIdToken(true).catch(() => {});

  // Idempotently ensure Table 01..Table 10 and default restaurant settings exist for new restaurant shops
  if (businessType === 'restaurant') {
    try {
      const existingTables = await getDocs(
        query(collection(db, 'shops', registeredShop.id, 'restaurantTables'), limit(1))
      );
      if (existingTables.empty) {
        const cfg = getEffectiveRestaurantAdminConfig(registeredShop.restaurantConfig);
        const count = Math.min(DEFAULT_INITIAL_TABLE_COUNT, cfg.maxTables);
        const initNow = new Date().toISOString();
        const rBatch = writeBatch(db);
        const settingsRef = doc(db, 'shops', registeredShop.id, 'restaurantSettings', 'general');
        const settingsSnap = await getDoc(settingsRef);
        if (!settingsSnap.exists()) {
          rBatch.set(
            settingsRef,
            buildDefaultRestaurantSettings({
              shopId: registeredShop.id,
              name: registeredShop.name,
              contactPhone: input.ownerPhone,
              contactEmail: input.ownerEmail,
              address: input.address,
              city: input.city,
              nowIso: initNow,
            })
          );
        }
        const encoder = new TextEncoder();
        for (let i = 1; i <= count; i++) {
          const bytes = new Uint8Array(24);
          crypto.getRandomValues(bytes);
          const qrToken = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
          const hashBuf = await crypto.subtle.digest('SHA-256', encoder.encode(qrToken));
          const qrTokenHash = Array.from(new Uint8Array(hashBuf), (b) => b.toString(16).padStart(2, '0')).join('');
          const slug = formatTableSlug(i);
          const name = formatTableNumberName(i);
          const tableId = `tbl_${slug}`;
          rBatch.set(doc(db, 'shops', registeredShop.id, 'restaurantTables', tableId), {
            id: tableId,
            shopId: registeredShop.id,
            name,
            slug,
            qrToken,
            qrTokenHash,
            isActive: true,
            capacity: 4,
            sortOrder: i,
            createdAt: initNow,
            updatedAt: initNow,
          });
          const tokenDocId = formatRestaurantTokenDocId(qrTokenHash);
          rBatch.set(doc(db, 'shops', registeredShop.id, 'restaurantTableTokens', tokenDocId), {
            id: tokenDocId,
            shopId: registeredShop.id,
            tableId,
            tableName: name,
            tableSlug: slug,
            isActive: true,
            capacity: 4,
            updatedAt: initNow,
          });
        }
        await rBatch.commit();
      }
    } catch (initErr) {
      console.warn('Restaurant table auto-initialization note:', initErr);
    }
  }

  if (requestedPlan.monthlyPrice > 0 && input.paymentProof) {
    const amount = input.billingCycle === 'yearly' ? requestedPlan.yearlyPrice : requestedPlan.monthlyPrice;
    await submitSubscriptionPayment({
      shopId: registeredShop.id,
      shopName: registeredShop.name,
      shopSlug: registeredShop.slug,
      ownerId: input.ownerId,
      ownerEmail: input.ownerEmail,
      planId: requestedPlan.id,
      planName: requestedPlan.name,
      billingCycle: input.billingCycle,
      amount,
      method: input.paymentProof.method,
      transactionId: input.paymentProof.transactionId,
      senderNumber: input.paymentProof.senderNumber,
      proofUrl: input.paymentProof.proofUrl,
    });
  }

  if (input.referralCode?.trim()) {
    await recordReferralAttribution({
      referralCode: input.referralCode.trim(),
      shopId: registeredShop.id,
      shopSlug: registeredShop.slug,
      shopName: registeredShop.name,
      ownerId: input.ownerId,
      ownerEmail: input.ownerEmail,
      ownerPhone: input.ownerPhone,
      city: registeredShop.city,
      industry: businessType,
      leadId: input.leadId,
      source: input.referralSource || 'code_entry',
      capturedAt: input.referralCapturedAt,
    }).catch((e) => console.warn('Referral attribution note:', e));
  }

  return registeredShop;
}

export async function updateShopStatus(shopId: string, status: ShopStatus): Promise<void> {
  const now = new Date().toISOString();
  try {
    let handledByAdminFn = false;
    if (!isCloudFunctionsUnavailable()) {
      try {
        const fn = httpsCallable<{ shopId: string; status: ShopStatus }, { ok: boolean }>(
          functions,
          'updateShopStatusAdmin'
        );
        const res = await fn({ shopId, status });
        if (res?.data?.ok) {
          handledByAdminFn = true;
        }
      } catch (cfErr: any) {
        const code = String(cfErr?.code || '');
        if (code.includes('invalid-argument') || code.includes('not-found')) {
          throw cfErr;
        }
        if (isCloudFunctionReachabilityError(cfErr)) {
          markCloudFunctionsUnavailable();
        }
      }
    }

    if (!handledByAdminFn) {
      const [shopSnap, pubSnap, settingsPubSnap] = await Promise.all([
        getDoc(doc(db, 'shops', shopId)),
        getDoc(doc(db, 'shops_public', shopId)).catch(() => null),
        getDoc(doc(db, 'shops', shopId, 'settings', 'public')).catch(() => null),
      ]);
      if (!shopSnap.exists()) {
        throw new Error(`Shop "${shopId}" was not found.`);
      }
      const shopData = { ...(shopSnap.data() as Shop), id: shopId };
      const existingPublic = pubSnap?.exists() ? (pubSnap.data() as ShopPublic) : null;
      const publicSettings = settingsPubSnap?.exists() ? (settingsPubSnap.data() as Partial<StoreSettings>) : null;
      const cleanPublicDoc = buildValidShopPublicProjection(
        shopId,
        shopData,
        existingPublic,
        publicSettings,
        { status, updatedAt: now }
      );

      const batch = writeBatch(db);
      batch.update(doc(db, 'shops', shopId), { status, shopStatus: status, updatedAt: now });
      batch.set(doc(db, 'shops_public', shopId), cleanPublicDoc);
      await batch.commit();
    }

    if (status === 'active') {
      await verifyReferralAttributionOnShopActivation(shopId).catch(() => {});
    }
    await logPlatformActivity(`Shop ${status}`, 'shop', shopId, `Changed shop ${shopId} status to ${status}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `shops/${shopId}`);
  }
}

export async function assignShopSubscription(
  shopId: string,
  params: {
    planId: string;
    billingCycle: BillingCycle;
    durationDays?: number;
    isFreeOverride?: boolean;
    status?: 'active' | 'trial' | 'expired' | 'cancelled';
    pricePaid?: number;
  }
): Promise<void> {
  const plans = await getSubscriptionPlans();
  const plan = plans.find((p) => p.id === params.planId) || DEFAULT_SUBSCRIPTION_PLANS[0];
  const days = params.durationDays || (params.billingCycle === 'yearly' ? 365 : plan.durationDays || 30);
  const now = new Date();
  const startDate = now.toISOString();
  const expiryDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();

  const subscription = {
    planId: plan.id,
    planName: plan.name,
    status: params.status || 'active',
    billingCycle: params.billingCycle,
    pricePaid: params.isFreeOverride ? 0 : (params.pricePaid ?? (params.billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice)),
    startDate,
    expiryDate,
    isFreeOverride: Boolean(params.isFreeOverride),
  };

  try {
    let handledByAdminFn = false;
    if (!isCloudFunctionsUnavailable()) {
      try {
        const fn = httpsCallable<
          {
            shopId: string;
            planId: string;
            billingCycle: BillingCycle;
            durationDays?: number;
            isFreeOverride?: boolean;
            status?: string;
            pricePaid?: number;
          },
          { ok: boolean }
        >(functions, 'assignShopSubscriptionAdmin');
        const res = await fn({
          shopId,
          planId: plan.id,
          billingCycle: params.billingCycle,
          durationDays: days,
          isFreeOverride: Boolean(params.isFreeOverride),
          status: params.status || 'active',
          pricePaid: subscription.pricePaid,
        });
        if (res?.data?.ok) {
          handledByAdminFn = true;
        }
      } catch (cfErr: any) {
        const code = String(cfErr?.code || '');
        if (code.includes('invalid-argument')) {
          throw cfErr;
        }
        if (isCloudFunctionReachabilityError(cfErr)) {
          markCloudFunctionsUnavailable();
        }
      }
    }

    if (!handledByAdminFn) {
      const [shopSnap, pubSnap, settingsPubSnap] = await Promise.all([
        getDoc(doc(db, 'shops', shopId)),
        getDoc(doc(db, 'shops_public', shopId)).catch(() => null),
        getDoc(doc(db, 'shops', shopId, 'settings', 'public')).catch(() => null),
      ]);
      if (!shopSnap.exists()) {
        throw new Error(`Shop "${shopId}" was not found.`);
      }
      const shopData = { ...(shopSnap.data() as Shop), id: shopId };
      const existingPublic = pubSnap?.exists() ? (pubSnap.data() as ShopPublic) : null;
      const publicSettings = settingsPubSnap?.exists() ? (settingsPubSnap.data() as Partial<StoreSettings>) : null;
      const cleanPublicDoc = buildValidShopPublicProjection(
        shopId,
        shopData,
        existingPublic,
        publicSettings,
        { status: 'active', updatedAt: startDate }
      );

      const batch = writeBatch(db);
      batch.update(doc(db, 'shops', shopId), {
        subscription: stripUndefined(subscription),
        status: 'active',
        shopStatus: 'active',
        subscriptionStatus: subscription.status,
        updatedAt: startDate,
      });
      batch.set(doc(db, 'shops_public', shopId), cleanPublicDoc);
      await batch.commit();
    }

    await logPlatformActivity(
      'Updated Shop Plan',
      'shop',
      shopId,
      `Assigned ${plan.name} (${params.billingCycle}, ${days}d${params.isFreeOverride ? ' FREE OVERRIDE' : ''})`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `shops/${shopId}`);
  }
}

export async function extendShopSubscription(shopId: string, extraDays: number): Promise<void> {
  try {
    await runTransaction(db, async (tx) => {
      const shopRef = doc(db, 'shops', shopId);
      const snap = await tx.get(shopRef);
      if (!snap.exists()) throw new Error('Shop not found');
      const shop = snap.data() as Shop;
      const now = new Date();
      const currentExpiry = shop.subscription?.expiryDate ? new Date(shop.subscription.expiryDate) : now;
      const baseDate = currentExpiry > now ? currentExpiry : now;
      const nextExpiry = new Date(baseDate.getTime() + extraDays * 24 * 60 * 60 * 1000).toISOString();
      const nowIso = now.toISOString();
      const keepTrialStatus = shop.subscription?.isTrial || shop.subscription?.planId === 'free-trial';

      tx.update(shopRef, {
        'subscription.expiryDate': nextExpiry,
        ...(keepTrialStatus ? { 'subscription.trialEndDate': nextExpiry } : {}),
        'subscription.status': keepTrialStatus ? 'trial' : 'active',
        subscriptionStatus: keepTrialStatus ? 'trial' : 'active',
        updatedAt: nowIso,
      });
    });
    await logPlatformActivity('Extended Subscription', 'shop', shopId, `Extended shop ${shopId} by ${extraDays} days`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `shops/${shopId}`);
  }
}

export async function manageShopTrial(params: {
  shopId: string;
  action: 'extend' | 'activate' | 'terminate';
  extraDays?: number;
  allowOverrideDuplicateCnic?: boolean;
}): Promise<{ ok: boolean; status: string; expiryDate?: string }> {
  if (!auth.currentUser) {
    throw new Error('Super Admin authentication required.');
  }
  const cleanShopId = String(params.shopId || '').trim();
  const extraDays = Math.max(1, Math.min(90, Math.floor(Number(params.extraDays) || 7)));

  if (!isCloudFunctionsUnavailable()) {
    try {
      const fn = httpsCallable<
        typeof params,
        { ok: boolean; status: string; expiryDate?: string }
      >(functions, 'manageShopTrialAdmin');
      const res = await fn({ ...params, shopId: cleanShopId, extraDays });
      if (res?.data?.ok) {
        return res.data;
      }
    } catch (cfErr: any) {
      const code = String(cfErr?.code || '');
      if (
        code.includes('invalid-argument') ||
        code.includes('permission-denied') ||
        code.includes('already-exists') ||
        code.includes('failed-precondition') ||
        code.includes('not-found')
      ) {
        throw new Error(cfErr?.message || 'Trial update rejected.');
      }
      if (isCloudFunctionReachabilityError(cfErr)) {
        markCloudFunctionsUnavailable();
      }
    }
  }

  try {
    const token = await auth.currentUser.getIdToken().catch(() => '');
    const apiRes = await apiFetch(`/api/super-admin/shops/${encodeURIComponent(cleanShopId)}/trial`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ ...params, extraDays }),
    });
    const ct = apiRes.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const json = await apiRes.json();
      if (!apiRes.ok) {
        throw new Error(json?.error || 'Failed to update shop trial.');
      }
      return json;
    }
  } catch (apiErr: any) {
    if (apiErr?.status === 400 || apiErr?.status === 403 || apiErr?.status === 404 || apiErr?.status === 409) {
      throw apiErr;
    }
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const shopRef = doc(db, 'shops', cleanShopId);
  const shopSnap = await getDoc(shopRef);
  if (!shopSnap.exists()) {
    throw new Error(`Shop "${cleanShopId}" not found.`);
  }
  const shop = { ...(shopSnap.data() as Shop), id: cleanShopId };
  const sub = shop.subscription;

  if (params.action === 'activate') {
    if (shop.cnicHash && !params.allowOverrideDuplicateCnic) {
      const cnicSnap = await getDoc(doc(db, 'cnic_registry', shop.cnicHash)).catch(() => null);
      if (cnicSnap?.exists() && cnicSnap.data()?.freeTrialUsed === true && !sub?.isTrial) {
        throw new Error(
          'This CNIC has already claimed its one-time Free Trial. Enable admin override to force a manual trial.'
        );
      }
    }
    const trialEnd = new Date(now.getTime() + extraDays * 86400000).toISOString();
    const settings = await getPlatformSettings();
    const trialCfg = normalizeFreeTrialConfig(settings.freeTrialConfig);
    await updateDoc(shopRef, {
      status: 'active',
      shopStatus: 'active',
      subscriptionStatus: 'trial',
      subscription: stripUndefined({
        planId: 'free-trial',
        planName: trialCfg.planName || 'Free Trial',
        status: 'trial',
        billingCycle: 'monthly',
        pricePaid: 0,
        startDate: nowIso,
        expiryDate: trialEnd,
        autoRenew: false,
        isTrial: true,
        trialStartDate: nowIso,
        trialEndDate: trialEnd,
        trialDurationDays: extraDays,
        isTrialUsed: true,
        convertedFromTrial: false,
      }),
      updatedAt: nowIso,
    });
    if (shop.cnicHash) {
      await setDoc(
        doc(db, 'cnic_registry', shop.cnicHash),
        { freeTrialUsed: true, freeTrialUsedAt: nowIso, freeTrialShopId: cleanShopId, updatedAt: nowIso },
        { merge: true }
      ).catch(() => {});
    }
    await logPlatformActivity('Activated Free Trial', 'shop', cleanShopId, `Manually activated ${extraDays}-day Free Trial`);
    return { ok: true, status: 'trial', expiryDate: trialEnd };
  }

  if (params.action === 'extend') {
    const baseMs = sub?.expiryDate && new Date(sub.expiryDate).getTime() > now.getTime()
      ? new Date(sub.expiryDate).getTime()
      : now.getTime();
    const nextExpiry = new Date(baseMs + extraDays * 86400000).toISOString();
    await updateDoc(shopRef, {
      status: 'active',
      shopStatus: 'active',
      subscriptionStatus: 'trial',
      'subscription.status': 'trial',
      'subscription.isTrial': true,
      'subscription.expiryDate': nextExpiry,
      'subscription.trialEndDate': nextExpiry,
      'subscription.trialDurationDays': (Number(sub?.trialDurationDays) || 14) + extraDays,
      updatedAt: nowIso,
    });
    await logPlatformActivity('Extended Free Trial', 'shop', cleanShopId, `Extended Free Trial by ${extraDays} days until ${nextExpiry.slice(0, 10)}`);
    return { ok: true, status: 'trial', expiryDate: nextExpiry };
  }

  // Terminate trial -> expired (preserving all shop data)
  await updateDoc(shopRef, {
    subscriptionStatus: 'expired',
    'subscription.status': 'expired',
    'subscription.expiryDate': nowIso,
    'subscription.trialEndDate': nowIso,
    'subscription.trialEndedReason': 'terminated',
    updatedAt: nowIso,
  });
  await logPlatformActivity('Terminated Free Trial', 'shop', cleanShopId, `Terminated Free Trial for ${cleanShopId}`);
  return { ok: true, status: 'expired', expiryDate: nowIso };
}

/**
 * Syncs deduplicated 7-day, 3-day, 1-day, and expiry notifications into shops/{shopId}/notifications
 * when a merchant opens the dashboard (without requiring write access to shops/{shopId}.subscription).
 */
export async function syncShopTrialNotifications(shop: Shop | null | undefined): Promise<void> {
  if (!shop || !shop.id) return;
  const statusInfo = getShopSubscriptionStatus(shop);
  if (!statusInfo.isTrial) return;

  const trialKey = String(shop.subscription?.trialStartDate || shop.subscription?.startDate || 'v1')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 14);
  const nowIso = new Date().toISOString();

  let notifId: string | null = null;
  let title = '';
  let message = '';

  if (statusInfo.isTrialExpired) {
    notifId = `trial_expired_${trialKey}`;
    title = 'Free Trial Expired — Upgrade to Resume Editing';
    message =
      'Your Free Trial has ended. All products, orders, customers, and store settings are safely preserved. Upgrade your plan to resume full access.';
  } else if (statusInfo.reminderStage === 1) {
    notifId = `trial_rem_1d_${trialKey}`;
    title = 'Final Day: Free Trial Ends Tomorrow';
    message =
      'Only 1 day left on your SB Khush Free Trial. Upgrade via EasyPaisa, JazzCash, or Bank Transfer to avoid dashboard interruption.';
  } else if (statusInfo.reminderStage === 3) {
    notifId = `trial_rem_3d_${trialKey}`;
    title = `3 Days Left in Your Free Trial (${statusInfo.daysRemaining}d remaining)`;
    message =
      'Your SB Khush Free Trial ends soon. Choose Starter, Business, or Professional to keep orders, products, and reports running uninterrupted.';
  } else if (statusInfo.reminderStage === 7) {
    notifId = `trial_rem_7d_${trialKey}`;
    title = `7-Day Trial Reminder (${statusInfo.daysRemaining} days left)`;
    message =
      'You are halfway through your Free Trial! Review paid subscription options anytime from the Subscription page.';
  }

  if (!notifId) return;

  try {
    const notifRef = doc(db, 'shops', shop.id, 'notifications', notifId);
    const existing = await getDoc(notifRef);
    if (existing.exists()) return;

    await setDoc(notifRef, {
      id: notifId,
      title,
      message,
      type: 'subscription',
      isRead: false,
      link: '/dashboard/subscription',
      createdAt: nowIso,
    });
  } catch {
    // Non-blocking notification helper
  }
}

export async function manageShopCnic(params: {
  shopId: string;
  action: 'assign' | 'release';
  cnic?: string;
  reason?: string;
}): Promise<{ ok: boolean; cnicStatus: string; cnicMasked: string }> {
  const cleanPayload = {
    shopId: params.shopId,
    action: params.action,
    cnic: params.cnic ? normalizeCnic(params.cnic) : undefined,
    reason: params.reason?.trim() || 'Super Admin CNIC audit action',
  };

  if (params.action === 'assign') {
    const check = isValidCnic(cleanPayload.cnic || '');
    if (!check.valid) {
      throw new Error(check.error || 'Valid 13-digit CNIC is required.');
    }
  }

  try {
    const manageFn = httpsCallable<typeof cleanPayload, { ok: boolean; cnicStatus: string; cnicMasked: string }>(
      functions,
      'manageShopCnicAdmin'
    );
    const res = await manageFn(cleanPayload);
    return res.data;
  } catch (cfErr: any) {
    const code = String(cfErr?.code || '');
    const msg = String(cfErr?.message || '');
    if (code.includes('already-exists') || msg.includes('Only one shop can be registered against one CNIC')) {
      throw new Error(DUPLICATE_CNIC_ERROR_MESSAGE);
    }
    if (code.includes('permission-denied') || code.includes('invalid-argument') || code.includes('not-found')) {
      throw new Error(msg || 'CNIC audit update failed.');
    }

    const token = await auth.currentUser?.getIdToken().catch(() => '');
    const res = await apiFetch('/api/super-admin/cnic/manage', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(cleanPayload),
    });
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      throw new Error('Could not reach CNIC management backend.');
    }
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error || 'CNIC management failed.');
    }
    return json;
  }
}

const TENANT_SUBCOLLECTIONS_FOR_DELETE = [
  'products',
  'categories',
  'banners',
  'settings',
  'pages',
  'coupons',
  'carts',
  'wishlists',
  'pickup_slots',
  'newsletter_subscribers',
  'payment_receipts',
  'suppliers',
  'purchases',
  'pos_sales',
  'stock_movements',
  'khata_ledger',
  'expenses',
  'orders',
  'order_tracking',
  'reviews',
  'inventory_logs',
  'contact_messages',
  'customers',
  'staff',
  'notifications',
  'activity_logs',
  'public_offerings',
  'industry_payments',
  'gym_plans',
  'gym_members',
  'gym_attendance',
  'gym_trainers',
  'gym_workout_plans',
  'clinic_doctors',
  'clinic_patients',
  'clinic_appointments',
  'carwash_packages',
  'carwash_customers',
  'carwash_vehicles',
  'carwash_jobs',
  'vehicles',
  'publicVehicles',
  'dealer_inquiries',
  'dealer_leads',
  'dealer_deals',
  'barber_services',
  'barber_staff',
  'barber_appointments',
  'milk_subscription_plans',
  'milk_subscriptions',
  'milk_deliveries',
  'dairy_payments',
];

async function deleteShopCompleteViaFirestore(
  shopId: string
): Promise<{ clearedStaffCount: number; preservedOrdersCount: number }> {
  const actorEmail = auth.currentUser?.email || 'Super Admin';
  const shopRef = doc(db, 'shops', shopId);
  const shopSnap = await getDoc(shopRef);
  if (!shopSnap.exists()) {
    throw new Error(`Shop "${shopId}" was not found or has already been deleted.`);
  }

  const shopData = shopSnap.data() as Shop;
  const nowIso = new Date().toISOString();

  const [staffSnap, ordersSnap, invitesSnap, shopMembersSnap, merchantInvitesSnap, leadsSnap, attrSnap] = await Promise.all([
    getDocs(collection(db, 'shops', shopId, 'staff')).catch(() => null),
    getDocs(collection(db, 'shops', shopId, 'orders')).catch(() => null),
    getDocs(query(collection(db, 'shop_invites'), where('shopId', '==', shopId))).catch(() => null),
    getDocs(query(collection(db, 'shopMembers'), where('shopId', '==', shopId))).catch(() => null),
    getDocs(query(collection(db, 'merchantInvitations'), where('shopId', '==', shopId))).catch(() => null),
    getDocs(query(collection(db, 'salesLeads'), where('convertedShopId', '==', shopId))).catch(() => null),
    getDoc(doc(db, 'referralAttributions', shopId)).catch(() => null),
  ]);

  const affectedUids = new Set<string>();
  if (shopData.ownerId) affectedUids.add(String(shopData.ownerId));
  if (shopData.ownerUid) affectedUids.add(String(shopData.ownerUid));
  if (shopData.merchantUid) affectedUids.add(String(shopData.merchantUid));
  staffSnap?.forEach((d) => {
    affectedUids.add(d.id);
    const uid = d.data()?.uid;
    if (uid) affectedUids.add(String(uid));
  });
  shopMembersSnap?.forEach((d) => {
    const uid = d.data()?.uid;
    if (uid) affectedUids.add(String(uid));
  });

  // Preserve legally/operationally important order ledger records before deleting subcollections
  const preservableOrders = (ordersSnap?.docs || []).filter(
    (d) => String(d.data()?.orderStatus || '') !== 'Cancelled'
  );
  await setDoc(
    doc(db, 'archived_shops', shopId),
    stripUndefined({
      shopId,
      slug: shopData.slug || shopId,
      name: shopData.name || shopId,
      businessType: shopData.businessType || 'general_store',
      city: shopData.city || '',
      cnicHash: shopData.cnicHash || null,
      cnicMasked: shopData.cnicMasked || null,
      preservedOrdersCount: preservableOrders.length,
      deletedBy: actorEmail,
      deletedAt: nowIso,
    })
  );

  for (let i = 0; i < preservableOrders.length; i += 400) {
    const batch = writeBatch(db);
    preservableOrders.slice(i, i + 400).forEach((oSnap) => {
      const oData = oSnap.data() || {};
      batch.set(
        doc(db, 'archived_shops', shopId, 'orders', oSnap.id),
        stripUndefined({
          id: oSnap.id,
          shopId,
          orderNumber: oData.orderNumber || oSnap.id,
          orderStatus: oData.orderStatus || 'Completed',
          paymentMethod: oData.paymentMethod || 'cod',
          paymentStatus: oData.paymentStatus || 'pending',
          fulfillmentMethod: oData.fulfillmentMethod || 'delivery',
          subtotal: Number(oData.subtotal || 0),
          shippingFee: Number(oData.shippingFee || 0),
          discount: Number(oData.discount || 0),
          total: Number(oData.total || 0),
          customerName: oData.customer?.name || '',
          customerCity: oData.customer?.city || '',
          createdAt: oData.createdAt || nowIso,
          archivedAt: nowIso,
        })
      );
    });
    await batch.commit();
  }

  if (shopData.cnicHash) {
    await setDoc(
      doc(db, 'cnic_registry', String(shopData.cnicHash)),
      {
        status: 'retained_after_shop_delete',
        shopDeletedAt: nowIso,
        updatedAt: nowIso,
      },
      { merge: true }
    );
  }

  // Delete all subcollections in chunks
  const refsToDelete: ReturnType<typeof doc>[] = [];
  for (const sub of TENANT_SUBCOLLECTIONS_FOR_DELETE) {
    const subSnap = await getDocs(collection(db, 'shops', shopId, sub)).catch(() => null);
    subSnap?.forEach((d) => refsToDelete.push(d.ref));
  }
  invitesSnap?.forEach((d) => refsToDelete.push(d.ref));
  shopMembersSnap?.forEach((d) => refsToDelete.push(d.ref));
  merchantInvitesSnap?.forEach((d) => refsToDelete.push(d.ref));
  refsToDelete.push(doc(db, 'shops_public', shopId));
  if (shopData.slug) {
    refsToDelete.push(doc(db, 'shop_slugs', shopData.slug));
  }
  affectedUids.forEach((uid) => {
    refsToDelete.push(doc(db, 'users', uid, 'shopMemberships', shopId));
    refsToDelete.push(doc(db, 'shopMembers', `${shopId}_${uid}`));
  });
  refsToDelete.push(shopRef);

  for (let i = 0; i < refsToDelete.length; i += 400) {
    const batch = writeBatch(db);
    refsToDelete.slice(i, i + 400).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }

  // Unlink sales leads & update referral attribution safely
  if ((leadsSnap && !leadsSnap.empty) || attrSnap?.exists()) {
    const refBatch = writeBatch(db);
    leadsSnap?.forEach((d) => {
      refBatch.update(d.ref, {
        convertedShopId: deleteField(),
        convertedShopName: deleteField(),
        leadStatus: 'shop_deleted',
        updatedAt: nowIso,
      });
    });
    if (attrSnap?.exists()) {
      refBatch.set(
        attrSnap.ref,
        {
          attributionStatus: 'shop_deleted',
          shopDeletedAt: nowIso,
          updatedAt: nowIso,
        },
        { merge: true }
      );
    }
    await refBatch.commit().catch(() => {});
  }

  await deleteShopStoragePrefix(shopId).catch(() => 0);

  await logPlatformActivity(
    'Deleted Shop Permanently',
    'shop',
    shopId,
    `Deleted shop "${shopData.name || shopId}", preserved ${preservableOrders.length} order ledger record(s), cleared ${affectedUids.size} staff membership(s), cleaned invites & sales associations`
  );

  return {
    clearedStaffCount: affectedUids.size,
    preservedOrdersCount: preservableOrders.length,
  };
}

export async function deleteShopComplete(
  shopId: string
): Promise<{ ok: boolean; clearedStaffCount?: number; preservedOrdersCount?: number }> {
  if (!auth.currentUser) {
    throw new Error('Super Admin authentication required to delete a shop.');
  }
  const cleanShopId = String(shopId || '').trim();
  if (!cleanShopId) {
    throw new Error('Valid shop ID is required for deletion.');
  }

  // 1. Primary path: Deployed Cloud Function
  if (!isCloudFunctionsUnavailable()) {
    try {
      const deleteFn = httpsCallable<
        { shopId: string },
        { ok: boolean; clearedStaffCount?: number; preservedOrdersCount?: number }
      >(functions, 'deleteShopCompleteAdmin');
      const res = await deleteFn({ shopId: cleanShopId });
      return res.data;
    } catch (cfErr: any) {
      const code = String(cfErr?.code || '').toLowerCase();
      const msg = String(cfErr?.message || '');
      if (code.includes('permission-denied') || code.includes('not-found') || code.includes('invalid-argument')) {
        throw new Error(msg || 'Shop deletion denied or shop not found.');
      }
      if (
        code.includes('internal') ||
        code.includes('unavailable') ||
        code.includes('unimplemented') ||
        !code ||
        /fetch|cors|network/i.test(msg)
      ) {
        markCloudFunctionsUnavailable();
      }
    }
  }

  // 2. Secondary path: Express Backend Admin API (when Node server is hosting)
  try {
    const token = await auth.currentUser.getIdToken().catch(() => '');
    const res = await apiFetch(`/api/super-admin/shops/${encodeURIComponent(cleanShopId)}`, {
      method: 'DELETE',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || `Shop deletion failed (${res.status}).`);
      }
      await deleteShopStoragePrefix(cleanShopId).catch(() => 0);
      return json;
    }
  } catch (apiErr: any) {
    const msg = String(apiErr?.message || '');
    if (/Forbidden|not found/i.test(msg)) {
      throw apiErr;
    }
  }

  // 3. Authoritative Super Admin Firestore Cascade Cleanup (Static Hosting / GitHub Pages)
  const fallbackRes = await deleteShopCompleteViaFirestore(cleanShopId);
  return { ok: true, ...fallbackRes };
}

// ====================================================
// SUBSCRIPTION PAYMENT PROOFS & TRANSACTIONAL APPROVALS
// ====================================================

export async function submitSubscriptionPayment(
  data: Omit<PlatformPayment, 'id' | 'status' | 'createdAt'>
): Promise<string> {
  const id = `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const payload = stripUndefined<PlatformPayment>({
    ...data,
    id,
    status: 'pending',
    createdAt: now,
  });
  try {
    await setDoc(doc(db, 'platform_payments', id), payload);
    await logPlatformActivity(
      'Submitted Subscription Payment',
      'payment',
      id,
      `${data.shopName} submitted Rs. ${data.amount} via ${data.method.toUpperCase()} (TID: ${data.transactionId})`
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `platform_payments/${id}`);
  }
}

export async function getAllPlatformPayments(): Promise<PlatformPayment[]> {
  try {
    const snap = await getDocs(collection(db, 'platform_payments'));
    const list: PlatformPayment[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as PlatformPayment), id: d.id }));
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'platform_payments');
  }
}

export async function getPaymentsByShop(shopId: string, ownerUid?: string): Promise<PlatformPayment[]> {
  try {
    const colRef = collection(db, 'platform_payments');
    const q = ownerUid
      ? query(colRef, where('shopId', '==', shopId), where('ownerId', '==', ownerUid))
      : query(colRef, where('shopId', '==', shopId));
    const snap = await getDocs(q);
    const list: PlatformPayment[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as PlatformPayment), id: d.id }));
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch {
    return [];
  }
}

/**
 * Atomic transactional payment approval: guards against concurrent double approvals,
 * preserves/extends remaining days when renewing an active plan, and updates shops_public.
 */
export async function approvePlatformPayment(paymentId: string): Promise<void> {
  const reviewer = auth.currentUser?.email || 'Super Admin';
  const plans = await getSubscriptionPlans();

  try {
    let logMsg = '';
    await runTransaction(db, async (tx) => {
      const paymentRef = doc(db, 'platform_payments', paymentId);
      const paySnap = await tx.get(paymentRef);
      if (!paySnap.exists()) {
        throw new Error('Payment request not found');
      }
      const payment = paySnap.data() as PlatformPayment;
      if (payment.status !== 'pending') {
        throw new Error(`Payment ${paymentId} has already been processed (${payment.status}).`);
      }

      const shopRef = doc(db, 'shops', payment.shopId);
      const shopPubRef = doc(db, 'shops_public', payment.shopId);
      const [shopSnap, pubSnap] = await Promise.all([tx.get(shopRef), tx.get(shopPubRef)]);
      if (!shopSnap.exists()) {
        throw new Error(`Target shop "${payment.shopId}" no longer exists.`);
      }

      const shopData = shopSnap.data() as Shop;
      const existingPublic = pubSnap.exists() ? (pubSnap.data() as ShopPublic) : null;
      const plan = plans.find((p) => p.id === payment.planId) || DEFAULT_SUBSCRIPTION_PLANS[1];
      const cycleDays = payment.billingCycle === 'yearly' ? 365 : plan.durationDays || 30;
      const now = new Date();
      const nowIso = now.toISOString();

      const currentSub = shopData.subscription;
      const currentExpiry = currentSub?.expiryDate ? new Date(currentSub.expiryDate) : now;
      const isRenewSamePlan =
        currentSub?.planId === payment.planId &&
        currentSub?.status === 'active' &&
        currentExpiry > now;
      const baseTime = isRenewSamePlan ? currentExpiry.getTime() : now.getTime();
      const nextExpiryIso = new Date(baseTime + cycleDays * 86400000).toISOString();

      const cleanPublicDoc = buildValidShopPublicProjection(
        payment.shopId,
        { ...shopData, id: payment.shopId },
        existingPublic,
        undefined,
        { status: 'active', updatedAt: nowIso }
      );

      tx.update(paymentRef, {
        status: 'approved',
        reviewedBy: reviewer,
        reviewedAt: nowIso,
      });

      const wasTrial = Boolean(
        currentSub?.status === 'trial' ||
          currentSub?.isTrial ||
          currentSub?.planId === 'free-trial' ||
          currentSub?.convertedFromTrial
      );

      tx.update(shopRef, {
        status: 'active',
        shopStatus: 'active',
        subscriptionStatus: 'active',
        subscription: stripUndefined({
          planId: payment.planId,
          planName: payment.planName,
          status: 'active',
          billingCycle: payment.billingCycle,
          pricePaid: Number(payment.amount || 0),
          startDate: isRenewSamePlan && currentSub?.startDate ? currentSub.startDate : nowIso,
          expiryDate: nextExpiryIso,
          isFreeOverride: false,
          isTrial: false,
          isTrialUsed: currentSub?.isTrialUsed ?? wasTrial,
          trialStartDate: currentSub?.trialStartDate,
          trialEndDate: currentSub?.trialEndDate,
          trialDurationDays: currentSub?.trialDurationDays,
          convertedFromTrial: wasTrial || undefined,
          convertedAt: currentSub?.convertedAt || (wasTrial ? nowIso : undefined),
          trialEndedReason: wasTrial ? 'converted' : currentSub?.trialEndedReason,
        }),
        updatedAt: nowIso,
      });

      tx.set(shopPubRef, cleanPublicDoc);
      logMsg = `Approved Rs. ${payment.amount} for ${payment.shopName} (${payment.planName})`;
    });

    await syncCommissionForApprovedPayment(paymentId).catch((e) => console.warn('Commission sync note:', e));

    await logPlatformActivity('Approved Payment', 'payment', paymentId, logMsg);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `platform_payments/${paymentId}`);
  }
}

export async function rejectPlatformPayment(paymentId: string, reason: string): Promise<void> {
  const reviewer = auth.currentUser?.email || 'Super Admin';
  try {
    await runTransaction(db, async (tx) => {
      const paymentRef = doc(db, 'platform_payments', paymentId);
      const paySnap = await tx.get(paymentRef);
      if (!paySnap.exists()) throw new Error('Payment request not found');
      if (paySnap.data()?.status !== 'pending') {
        throw new Error(`Payment ${paymentId} has already been processed (${paySnap.data()?.status}).`);
      }
      tx.update(paymentRef, {
        status: 'rejected',
        rejectionReason: reason || 'Payment verification failed or TID invalid.',
        reviewedBy: reviewer,
        reviewedAt: new Date().toISOString(),
      });
    });
    await reverseCommissionForPayment(paymentId, reason).catch(() => {});
    await logPlatformActivity('Rejected Payment', 'payment', paymentId, `Rejected payment ${paymentId}: ${reason}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `platform_payments/${paymentId}`);
  }
}

// ====================================================
// PLATFORM ANALYTICS & ACTIVITY LOGS
// ====================================================

export async function logPlatformActivity(
  action: string,
  targetType: ActivityLog['targetType'],
  targetId: string,
  details: string
): Promise<void> {
  try {
    const id = `plog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const payload: ActivityLog = {
      id,
      actorId: auth.currentUser?.uid || 'system',
      actorEmail: auth.currentUser?.email || 'system',
      action,
      targetType,
      targetId,
      details,
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'platform_activity_logs', id), payload);
  } catch (err) {
    console.warn('Could not log platform activity:', err);
  }
}

export async function getPlatformActivityLogs(maxItems = 50): Promise<ActivityLog[]> {
  try {
    const q = query(collection(db, 'platform_activity_logs'), orderBy('createdAt', 'desc'), limit(maxItems));
    const snap = await getDocs(q);
    const list: ActivityLog[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as ActivityLog), id: d.id }));
    return list;
  } catch {
    return [];
  }
}

export interface PlatformAnalyticsFilter {
  dateRange?: '7d' | '30d' | '90d' | 'this_month' | 'all';
  province?: string;
  city?: string;
  businessType?: BusinessType | 'all';
  planId?: string;
  status?: 'all' | 'active' | 'inactive' | 'suspended' | 'trial' | 'expired';
}

export type VerticalCategoryKey =
  | 'retail'
  | 'wholesale'
  | 'micro_vendor'
  | 'home_seller'
  | 'service_provider'
  | 'gym'
  | 'clinic'
  | 'carwash'
  | 'car_dealer'
  | 'barber'
  | 'milk_shop';

export interface VerticalCategoryCount {
  key: VerticalCategoryKey;
  label: string;
  total: number;
  active: number;
  filterParam: string;
}

export interface VerticalCategoryCountsResult {
  totalRetailShops: number;
  totalWholesaleShops: number;
  totalMicroVendors: number;
  totalHomeSellers: number;
  totalServiceProviders: number;
  totalGyms: number;
  totalClinics: number;
  totalCarWashes: number;
  totalCarDealers: number;
  totalBarberShops: number;
  totalDairyShops: number;
  totalRestaurants: number;
  totalRealEstate: number;
  totalUnmappedShops: number;
  activeByKey: Record<VerticalCategoryKey, number>;
  standaloneServiceProvidersAdded: number;
  industryCounts: Map<BusinessType, number>;
  activeIndustryCounts: Map<BusinessType, number>;
  unmappedShopIds: string[];
  verticalSummary: VerticalCategoryCount[];
}

export interface ServiceProviderCountInput {
  id?: string;
  shopId?: string;
  isActive?: boolean;
  verificationStatus?: string;
  status?: string;
}

/**
 * Pure, unit-testable aggregator computing accurate Total vs Active counts across
 * all 11 SB Khush business category cards plus Restaurants, Real Estate, and unmapped records.
 * - Normalizes legacy businessType aliases via normalizeBusinessType()
 * - Includes home_services inside Service & Repair (never Retail!)
 * - Deduplicates standalone serviceProviders records against shops by shopId
 * - Excludes deleted/customer/employee stray records
 * - Flags unknown/missing business types in unmappedShopIds instead of guessing general_store
 */
export function computeVerticalCategoryCounts(
  shops: Array<Partial<Shop> & { id: string; role?: string }>,
  serviceProviders: ServiceProviderCountInput[] = []
): VerticalCategoryCountsResult {
  const counts: Record<VerticalCategoryKey, number> = {
    retail: 0,
    wholesale: 0,
    micro_vendor: 0,
    home_seller: 0,
    service_provider: 0,
    gym: 0,
    clinic: 0,
    carwash: 0,
    car_dealer: 0,
    barber: 0,
    milk_shop: 0,
  };
  const activeByKey: Record<VerticalCategoryKey, number> = {
    retail: 0,
    wholesale: 0,
    micro_vendor: 0,
    home_seller: 0,
    service_provider: 0,
    gym: 0,
    clinic: 0,
    carwash: 0,
    car_dealer: 0,
    barber: 0,
    milk_shop: 0,
  };

  let totalRestaurants = 0;
  let totalRealEstate = 0;
  let totalUnmappedShops = 0;
  let standaloneServiceProvidersAdded = 0;
  const industryCounts = new Map<BusinessType, number>();
  const activeIndustryCounts = new Map<BusinessType, number>();
  const unmappedShopIds: string[] = [];
  const countedShopIds = new Set<string>();

  for (const s of shops) {
    const rawStatus = String(s.status || '').trim().toLowerCase();
    const rawRole = String(s.role || '').trim().toLowerCase();
    if (rawStatus === 'deleted' || rawStatus === 'archived') continue;
    if (rawRole === 'customer' || rawRole === 'employee' || rawRole === 'staff') continue;

    if (s.id) countedShopIds.add(s.id);
    const isActive = rawStatus === 'active';
    const normalized = normalizeBusinessType(s.businessType);

    if (!normalized) {
      totalUnmappedShops++;
      if (s.id) unmappedShopIds.push(s.id);
      continue;
    }

    industryCounts.set(normalized, (industryCounts.get(normalized) || 0) + 1);
    if (isActive) {
      activeIndustryCounts.set(normalized, (activeIndustryCounts.get(normalized) || 0) + 1);
    }

    const group = getIndustryGroup(normalized);
    if (group === 'gym') {
      counts.gym++;
      if (isActive) activeByKey.gym++;
    } else if (group === 'clinic') {
      counts.clinic++;
      if (isActive) activeByKey.clinic++;
    } else if (group === 'carwash') {
      counts.carwash++;
      if (isActive) activeByKey.carwash++;
    } else if (group === 'car_dealer') {
      counts.car_dealer++;
      if (isActive) activeByKey.car_dealer++;
    } else if (group === 'barber') {
      counts.barber++;
      if (isActive) activeByKey.barber++;
    } else if (group === 'milk_shop') {
      counts.milk_shop++;
      if (isActive) activeByKey.milk_shop++;
    } else if (group === 'wholesale') {
      counts.wholesale++;
      if (isActive) activeByKey.wholesale++;
    } else if (group === 'micro_vendor') {
      counts.micro_vendor++;
      if (isActive) activeByKey.micro_vendor++;
    } else if (group === 'home_seller') {
      counts.home_seller++;
      if (isActive) activeByKey.home_seller++;
    } else if (group === 'service_provider' || group === 'home_services') {
      counts.service_provider++;
      if (isActive) activeByKey.service_provider++;
    } else if (group === 'restaurant') {
      totalRestaurants++;
    } else if (group === 'real_estate') {
      totalRealEstate++;
    } else if (group === 'retail') {
      counts.retail++;
      if (isActive) activeByKey.retail++;
    } else {
      totalUnmappedShops++;
      if (s.id) unmappedShopIds.push(s.id);
    }
  }

  // Merge standalone serviceProviders records (deduplicated against shops by shopId / id)
  const seenSpIds = new Set<string>();
  for (const sp of serviceProviders) {
    const spStatus = String(sp.status || sp.verificationStatus || '').trim().toLowerCase();
    if (spStatus === 'deleted' || spStatus === 'archived') continue;
    const key = String(sp.shopId || sp.id || '').trim();
    if (!key || countedShopIds.has(key) || seenSpIds.has(key)) continue;
    seenSpIds.add(key);

    counts.service_provider++;
    standaloneServiceProvidersAdded++;
    industryCounts.set('home_services', (industryCounts.get('home_services') || 0) + 1);
    const spActive = sp.isActive === true && sp.verificationStatus === 'approved';
    if (spActive) {
      activeByKey.service_provider++;
      activeIndustryCounts.set('home_services', (activeIndustryCounts.get('home_services') || 0) + 1);
    }
  }

  const verticalSummary: VerticalCategoryCount[] = [
    { key: 'retail', label: 'Retail & Kiryana', total: counts.retail, active: activeByKey.retail, filterParam: 'retail' },
    { key: 'wholesale', label: 'Wholesale / Distributor', total: counts.wholesale, active: activeByKey.wholesale, filterParam: 'wholesale' },
    { key: 'micro_vendor', label: 'Micro-Vendors', total: counts.micro_vendor, active: activeByKey.micro_vendor, filterParam: 'micro_vendor' },
    { key: 'home_seller', label: 'Home Sellers', total: counts.home_seller, active: activeByKey.home_seller, filterParam: 'home_seller' },
    { key: 'service_provider', label: 'Service & Repair', total: counts.service_provider, active: activeByKey.service_provider, filterParam: 'service_provider' },
    { key: 'gym', label: 'Gyms & Fitness', total: counts.gym, active: activeByKey.gym, filterParam: 'gym' },
    { key: 'clinic', label: 'Clinics & Medical', total: counts.clinic, active: activeByKey.clinic, filterParam: 'clinic' },
    { key: 'carwash', label: 'Car Wash', total: counts.carwash, active: activeByKey.carwash, filterParam: 'carwash' },
    { key: 'car_dealer', label: 'Car Showrooms', total: counts.car_dealer, active: activeByKey.car_dealer, filterParam: 'car_dealer' },
    { key: 'barber', label: 'Barber & Salons', total: counts.barber, active: activeByKey.barber, filterParam: 'barber' },
    { key: 'milk_shop', label: 'Dairy & Milk', total: counts.milk_shop, active: activeByKey.milk_shop, filterParam: 'milk_shop' },
  ];

  return {
    totalRetailShops: counts.retail,
    totalWholesaleShops: counts.wholesale,
    totalMicroVendors: counts.micro_vendor,
    totalHomeSellers: counts.home_seller,
    totalServiceProviders: counts.service_provider,
    totalGyms: counts.gym,
    totalClinics: counts.clinic,
    totalCarWashes: counts.carwash,
    totalCarDealers: counts.car_dealer,
    totalBarberShops: counts.barber,
    totalDairyShops: counts.milk_shop,
    totalRestaurants,
    totalRealEstate,
    totalUnmappedShops,
    activeByKey,
    standaloneServiceProvidersAdded,
    industryCounts,
    activeIndustryCounts,
    unmappedShopIds,
    verticalSummary,
  };
}

export interface PlatformAnalyticsSummary {
  totalShops: number;
  activeShops: number;
  inactiveShops: number;
  suspendedShops: number;
  freeShops: number;
  paidShops: number;
  trialShops: number;
  activeTrials: number;
  expiredTrials: number;
  convertedTrials: number;
  trialConversionRate: number;
  expiredSubscriptions: number;
  pendingPaymentsCount: number;
  renewalsCount: number;
  totalSubscriptionRevenue: number;
  monthlyRecurringRevenue: number;
  shopsRegisteredThisMonth: number;
  totalProductsAcrossShops: number;
  totalOrdersAcrossShops: number;
  totalRegisteredOwners: number;
  totalRetailShops: number;
  totalGyms: number;
  totalClinics: number;
  totalCarWashes: number;
  totalCarDealers: number;
  totalBarberShops: number;
  totalDairyShops: number;
  totalWholesaleShops: number;
  totalMicroVendors: number;
  totalHomeSellers: number;
  totalServiceProviders: number;
  totalRestaurants: number;
  totalRealEstate: number;
  totalUnmappedShops: number;
  verticalSummary: VerticalCategoryCount[];
  industryBreakdown: { id: BusinessType; label: string; count: number; activeCount: number }[];
  provinceBreakdown: { province: string; count: number }[];
  cityBreakdown: { city: string; count: number }[];
  availableProvinces: string[];
  availableCities: string[];
  supportTicketsStats: { total: number; open: number; resolved: number };
  salesTeamSummary: { totalMembers: number; activeMembers: number; managersCount: number };
  monthlyRegistrationsChart: { label: string; count: number }[];
  planBreakdown: { planName: string; count: number }[];
}

export async function getPlatformAnalytics(
  filter: PlatformAnalyticsFilter = {}
): Promise<PlatformAnalyticsSummary> {
  const [allShops, payments, plans, ticketsSnap, salesSnap, serviceProvidersSnap] = await Promise.all([
    getAllShopsAdmin(),
    getAllPlatformPayments(),
    getSubscriptionPlans(),
    getDocs(collection(db, 'support_tickets')).catch(() => null),
    getDocs(collection(db, 'sales_members')).catch(() => null),
    getDocs(collection(db, 'serviceProviders')).catch(() => null),
  ]);

  const now = new Date();
  const thisMonthPrefix = now.toISOString().slice(0, 7);
  const planMap = new Map(plans.map((p) => [p.id, p]));

  const resolveShopProvince = (shop: Shop): string =>
    (shop.province && shop.province.trim()) ||
    getPakistanLocation(shop.city)?.province ||
    'Other';

  const provinceSet = new Set<string>();
  const citySet = new Set<string>();
  for (const s of allShops) {
    provinceSet.add(resolveShopProvince(s));
    if (s.city?.trim()) citySet.add(s.city.trim());
  }

  let dateCutoffMs = 0;
  if (filter.dateRange === '7d') {
    dateCutoffMs = now.getTime() - 7 * 86400000;
  } else if (filter.dateRange === '30d') {
    dateCutoffMs = now.getTime() - 30 * 86400000;
  } else if (filter.dateRange === '90d') {
    dateCutoffMs = now.getTime() - 90 * 86400000;
  } else if (filter.dateRange === 'this_month') {
    dateCutoffMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  }

  const normalizedFilterType =
    filter.businessType && filter.businessType !== 'all'
      ? normalizeBusinessType(filter.businessType) || filter.businessType
      : null;

  const shops = allShops.filter((s) => {
    if (dateCutoffMs > 0) {
      const createdMs = s.createdAt ? new Date(s.createdAt).getTime() : 0;
      if (!createdMs || createdMs < dateCutoffMs) return false;
    }
    if (filter.province && filter.province !== 'all') {
      if (resolveShopProvince(s).toLowerCase() !== filter.province.toLowerCase()) return false;
    }
    if (filter.city && filter.city !== 'all') {
      if ((s.city || '').trim().toLowerCase() !== filter.city.trim().toLowerCase()) return false;
    }
    if (normalizedFilterType) {
      const shopNorm = normalizeBusinessType(s.businessType);
      if (shopNorm !== normalizedFilterType) return false;
    }
    if (filter.planId && filter.planId !== 'all') {
      if ((s.subscription?.planId || '') !== filter.planId) return false;
    }
    if (filter.status && filter.status !== 'all') {
      const subSt = getShopSubscriptionStatus(s);
      if (filter.status === 'trial') {
        if (!subSt.isTrial) return false;
      } else if (filter.status === 'expired') {
        if (!subSt.isExpired) return false;
      } else if (s.status !== filter.status) {
        return false;
      }
    }
    return true;
  });

  const filteredShopIds = new Set(shops.map((s) => s.id));
  const hasAnyShopFilter =
    Boolean(filter.dateRange && filter.dateRange !== 'all') ||
    Boolean(filter.province && filter.province !== 'all') ||
    Boolean(filter.city && filter.city !== 'all') ||
    Boolean(filter.businessType && filter.businessType !== 'all') ||
    Boolean(filter.planId && filter.planId !== 'all') ||
    Boolean(filter.status && filter.status !== 'all');

  const rawServiceProviders: Array<ServiceProviderCountInput & { city?: string; province?: string; createdAt?: string }> = [];
  if (serviceProvidersSnap) {
    serviceProvidersSnap.forEach((d) => {
      const data = d.data() as Record<string, any>;
      rawServiceProviders.push({
        id: d.id,
        shopId: data.shopId || d.id,
        isActive: data.isActive === true,
        verificationStatus: data.verificationStatus,
        status: data.status,
        city: data.city,
        province: data.province,
        createdAt: data.createdAt,
      });
    });
  }

  const scopedServiceProviders = hasAnyShopFilter
    ? rawServiceProviders.filter((sp) => {
        if (dateCutoffMs > 0) {
          const createdMs = sp.createdAt ? new Date(sp.createdAt).getTime() : 0;
          if (!createdMs || createdMs < dateCutoffMs) return false;
        }
        if (filter.province && filter.province !== 'all') {
          const prov = (sp.province || getPakistanLocation(sp.city || '')?.province || 'Other').toLowerCase();
          if (prov !== filter.province.toLowerCase()) return false;
        }
        if (filter.city && filter.city !== 'all') {
          if ((sp.city || '').trim().toLowerCase() !== filter.city.trim().toLowerCase()) return false;
        }
        if (normalizedFilterType && normalizedFilterType !== 'home_services') {
          return false;
        }
        if (filter.status && filter.status !== 'all') {
          const spActive = sp.isActive === true && sp.verificationStatus === 'approved';
          if (filter.status === 'active' && !spActive) return false;
          if (filter.status !== 'active' && spActive) return false;
        }
        return true;
      })
    : rawServiceProviders;

  const verticalCounts = computeVerticalCategoryCounts(shops, scopedServiceProviders);

  let activeShops = 0;
  let inactiveShops = 0;
  let suspendedShops = 0;
  let freeShops = 0;
  let paidShops = 0;
  let trialShops = 0;
  let activeTrials = 0;
  let expiredTrials = 0;
  let convertedTrials = 0;
  let expiredSubscriptions = 0;
  let monthlyRecurringRevenue = 0;
  let shopsRegisteredThisMonth = 0;
  let totalProductsAcrossShops = 0;
  let totalOrdersAcrossShops = 0;
  const uniqueOwners = new Set<string>();
  const planCounts = new Map<string, number>();
  const provinceCounts = new Map<string, number>();
  const cityCounts = new Map<string, number>();

  for (const s of shops) {
    if (s.ownerId) uniqueOwners.add(s.ownerId);
    if (s.status === 'active') activeShops++;
    else if (s.status === 'suspended') suspendedShops++;
    else inactiveShops++;

    const prov = resolveShopProvince(s);
    provinceCounts.set(prov, (provinceCounts.get(prov) || 0) + 1);
    const cityName = (s.city || 'Unspecified').trim() || 'Unspecified';
    cityCounts.set(cityName, (cityCounts.get(cityName) || 0) + 1);

    const sub = s.subscription;
    const plan = planMap.get(sub?.planId || '');
    const subStatus = getShopSubscriptionStatus(s);
    const { isExpired } = subStatus;

    if (isExpired) expiredSubscriptions++;
    if (sub?.convertedFromTrial) convertedTrials++;
    if (subStatus.isTrial) {
      trialShops++;
      if (subStatus.isTrialExpired) {
        expiredTrials++;
      } else {
        activeTrials++;
      }
    }

    if (!plan || plan.monthlyPrice === 0 || sub?.isFreeOverride || subStatus.isTrial) {
      freeShops++;
    } else {
      paidShops++;
      if (!isExpired && s.status === 'active') {
        monthlyRecurringRevenue += sub.billingCycle === 'yearly' ? Math.round(plan.yearlyPrice / 12) : plan.monthlyPrice;
      }
    }

    const pName = sub?.planName || 'Starter Free';
    planCounts.set(pName, (planCounts.get(pName) || 0) + 1);

    if (s.createdAt?.startsWith(thisMonthPrefix)) {
      shopsRegisteredThisMonth++;
    }

    totalProductsAcrossShops += Number(s.usage?.productsCount || 0);
    totalOrdersAcrossShops += Number(s.usage?.ordersCount || 0);
  }

  const totalTrialCohort = trialShops + convertedTrials;
  const trialConversionRate =
    totalTrialCohort > 0 ? Math.round((convertedTrials / totalTrialCohort) * 100) : 0;

  const scopedPayments = hasAnyShopFilter
    ? payments.filter((p) => filteredShopIds.has(p.shopId))
    : payments;
  const approvedPayments = scopedPayments.filter((p) => p.status === 'approved');
  const pendingPaymentsCount = scopedPayments.filter((p) => p.status === 'pending').length;
  const totalSubscriptionRevenue = approvedPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  // Renewals = subsequent approved payments for an existing shop OR shops marked convertedFromTrial
  const approvedPerShop = new Map<string, number>();
  approvedPayments.forEach((p) => {
    approvedPerShop.set(p.shopId, (approvedPerShop.get(p.shopId) || 0) + 1);
  });
  let renewalsCount = 0;
  approvedPerShop.forEach((cnt) => {
    if (cnt > 1) renewalsCount += cnt - 1;
  });

  // Support Tickets summary
  let ticketTotal = 0;
  let ticketOpen = 0;
  let ticketResolved = 0;
  if (ticketsSnap) {
    ticketsSnap.forEach((d) => {
      const data = d.data() as SupportTicket;
      if (hasAnyShopFilter && data.shopId && !filteredShopIds.has(data.shopId)) return;
      ticketTotal++;
      if (data.status === 'resolved') ticketResolved++;
      else ticketOpen++;
    });
  }

  // Sales Team summary
  let salesTotal = 0;
  let salesActive = 0;
  let salesManagers = 0;
  if (salesSnap) {
    salesSnap.forEach((d) => {
      const data = d.data() as any;
      if (filter.city && filter.city !== 'all' && String(data.city || '').toLowerCase() !== filter.city.toLowerCase()) {
        return;
      }
      salesTotal++;
      if (data.accountStatus === 'active') salesActive++;
      if (data.role === 'sales_manager') salesManagers++;
    });
  }

  const monthlyRegistrationsChart: { label: string; count: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short' });
    const count = shops.filter((s) => s.createdAt?.startsWith(key)).length;
    monthlyRegistrationsChart.push({ label, count });
  }

  const planBreakdown = Array.from(planCounts.entries()).map(([planName, count]) => ({
    planName,
    count,
  }));

  const industryBreakdown = ALL_INDUSTRY_META.map((m) => ({
    id: m.id,
    label: m.label,
    count: verticalCounts.industryCounts.get(m.id) || 0,
    activeCount: verticalCounts.activeIndustryCounts.get(m.id) || 0,
  }));

  const provinceBreakdown = Array.from(provinceCounts.entries())
    .map(([province, count]) => ({ province, count }))
    .sort((a, b) => b.count - a.count);

  const cityBreakdown = Array.from(cityCounts.entries())
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  return {
    totalShops: shops.length,
    activeShops,
    inactiveShops,
    suspendedShops,
    freeShops,
    paidShops,
    trialShops,
    activeTrials,
    expiredTrials,
    convertedTrials,
    trialConversionRate,
    expiredSubscriptions,
    pendingPaymentsCount,
    renewalsCount,
    totalSubscriptionRevenue,
    monthlyRecurringRevenue,
    shopsRegisteredThisMonth,
    totalProductsAcrossShops,
    totalOrdersAcrossShops,
    totalRegisteredOwners: uniqueOwners.size,
    totalRetailShops: verticalCounts.totalRetailShops,
    totalGyms: verticalCounts.totalGyms,
    totalClinics: verticalCounts.totalClinics,
    totalCarWashes: verticalCounts.totalCarWashes,
    totalCarDealers: verticalCounts.totalCarDealers,
    totalBarberShops: verticalCounts.totalBarberShops,
    totalDairyShops: verticalCounts.totalDairyShops,
    totalWholesaleShops: verticalCounts.totalWholesaleShops,
    totalMicroVendors: verticalCounts.totalMicroVendors,
    totalHomeSellers: verticalCounts.totalHomeSellers,
    totalServiceProviders: verticalCounts.totalServiceProviders,
    totalRestaurants: verticalCounts.totalRestaurants,
    totalRealEstate: verticalCounts.totalRealEstate,
    totalUnmappedShops: verticalCounts.totalUnmappedShops,
    verticalSummary: verticalCounts.verticalSummary,
    industryBreakdown,
    provinceBreakdown,
    cityBreakdown,
    availableProvinces: Array.from(provinceSet).sort(),
    availableCities: Array.from(citySet).sort(),
    supportTicketsStats: {
      total: ticketTotal,
      open: ticketOpen,
      resolved: ticketResolved,
    },
    salesTeamSummary: {
      totalMembers: salesTotal,
      activeMembers: salesActive,
      managersCount: salesManagers,
    },
    monthlyRegistrationsChart,
    planBreakdown,
  };
}

export async function getIndustryCategoryConfigs(): Promise<IndustryCategoryConfig[]> {
  const defaults: IndustryCategoryConfig[] = ALL_INDUSTRY_META.map((m) => ({
    id: m.id,
    label: m.label,
    group: m.group,
    publicPrefix: m.publicPrefix,
    description: m.description,
    enabled: true,
    defaultMaxRecords: m.isServiceIndustry ? 20 : 50,
  }));

  try {
    const snap = await getDoc(doc(db, 'platform_settings', 'industries'));
    if (!snap.exists()) return defaults;
    const savedMap = (snap.data()?.categories || {}) as Record<string, Partial<IndustryCategoryConfig>>;
    return defaults.map((def) => ({
      ...def,
      ...(savedMap[def.id] || {}),
      id: def.id,
      group: def.group,
      publicPrefix: def.publicPrefix,
    }));
  } catch {
    return defaults;
  }
}

export async function saveIndustryCategoryConfigs(configs: IndustryCategoryConfig[]): Promise<void> {
  const nowIso = new Date().toISOString();
  const categories: Record<string, IndustryCategoryConfig> = {};
  configs.forEach((c) => {
    categories[c.id] = stripUndefined(c);
  });
  try {
    await setDoc(
      doc(db, 'platform_settings', 'industries'),
      { categories, updatedAt: nowIso },
      { merge: true }
    );
    await logPlatformActivity(
      'Updated Industry Categories',
      'settings',
      'industries',
      `Updated availability and record limits for ${configs.length} business categories`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'platform_settings/industries');
  }
}

export async function updateShopAdminNotes(shopId: string, adminNotes: string): Promise<void> {
  try {
    await setDoc(
      doc(db, 'shops', shopId),
      {
        adminNotes,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    await logPlatformActivity('Updated Admin Notes', 'shop', shopId, `Updated internal Super Admin notes for ${shopId}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `shops/${shopId}`);
  }
}

// ====================================================
// PLATFORM SUPPORT TICKETS
// ====================================================

export async function createSupportTicket(
  input: Omit<SupportTicket, 'id' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = `tkt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const payload = stripUndefined<SupportTicket>({
    ...input,
    id,
    status: 'open',
    createdAt: now,
    updatedAt: now,
  });
  try {
    await setDoc(doc(db, 'support_tickets', id), payload);
    await logPlatformActivity('Created Support Ticket', 'ticket', id, `${input.userEmail}: ${input.subject}`);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `support_tickets/${id}`);
  }
}

export async function getAllSupportTickets(): Promise<SupportTicket[]> {
  try {
    const snap = await getDocs(collection(db, 'support_tickets'));
    const list: SupportTicket[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as SupportTicket), id: d.id }));
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'support_tickets');
  }
}

export async function getShopSupportTickets(shopId: string): Promise<SupportTicket[]> {
  try {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    const colRef = collection(db, 'support_tickets');
    const q = query(colRef, where('shopId', '==', shopId), where('userId', '==', uid));
    const snap = await getDocs(q);
    const list: SupportTicket[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as SupportTicket), id: d.id }));
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch {
    return [];
  }
}

export async function updateSupportTicket(
  ticketId: string,
  updates: { status: SupportTicket['status']; adminReply?: string }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'support_tickets', ticketId), {
      ...stripUndefined(updates),
      updatedAt: new Date().toISOString(),
    });
    await logPlatformActivity('Updated Support Ticket', 'ticket', ticketId, `Set status to ${updates.status}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `support_tickets/${ticketId}`);
  }
}

// ====================================================
// SUPER ADMIN FULL PLATFORM DATA PURGE (PRODUCTION ADMIN ONLY)
// ====================================================

export interface PurgePlatformDataResult {
  ok: boolean;
  deletedCounts?: Record<string, number>;
  purgedAt?: string;
}

async function purgeStoragePrefixClient(prefix: string): Promise<number> {
  try {
    const { ref, listAll, deleteObject } = await import('firebase/storage');
    const { storage } = await import('../firebase/config');
    let deleted = 0;
    const walk = async (folderRef: ReturnType<typeof ref>) => {
      const listing = await listAll(folderRef);
      for (const item of listing.items) {
        await deleteObject(item).catch(() => {});
        deleted += 1;
      }
      for (const sub of listing.prefixes) {
        await walk(sub);
      }
    };
    await walk(ref(storage, prefix));
    return deleted;
  } catch {
    return 0;
  }
}

async function deleteCollectionClientChunked(colPathSegments: string[]): Promise<number> {
  try {
    const colRef = collection(db, colPathSegments[0], ...colPathSegments.slice(1));
    const snap = await getDocs(colRef);
    if (snap.empty) return 0;
    for (let i = 0; i < snap.docs.length; i += 400) {
      const chunk = snap.docs.slice(i, i + 400);
      const batch = writeBatch(db);
      chunk.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    return snap.size;
  } catch {
    return 0;
  }
}

async function executeDirectSuperAdminClientPurge(): Promise<PurgePlatformDataResult> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Super Admin authentication required.');
  }
  const email = String(user.email || '').trim().toLowerCase();
  const [adminDoc, legacyAdminDoc] = await Promise.all([
    getDoc(doc(db, 'platform_admins', user.uid)).catch(() => null),
    getDoc(doc(db, 'admins', user.uid)).catch(() => null),
  ]);
  const isVerifiedSuperAdmin =
    email === 'hasanaamir815@gmail.com' ||
    Boolean(adminDoc?.exists()) ||
    Boolean(legacyAdminDoc?.exists() && legacyAdminDoc.data()?.role === 'super_admin');
  if (!isVerifiedSuperAdmin) {
    throw new Error('Forbidden: Super Admin privileges required to purge platform data.');
  }

  const deletedCounts: Record<string, number> = {};
  const shopSubcollections = [
    'products',
    'categories',
    'banners',
    'settings',
    'pages',
    'coupons',
    'carts',
    'wishlists',
    'pickup_slots',
    'newsletter_subscribers',
    'payment_receipts',
    'suppliers',
    'purchases',
    'pos_sales',
    'stock_movements',
    'khata_ledger',
    'expenses',
    'orders',
    'order_tracking',
    'reviews',
    'inventory_logs',
    'contact_messages',
    'customers',
    'staff',
    'notifications',
    'activity_logs',
    'gym_plans',
    'gym_trainers',
    'gym_workout_plans',
    'gym_members',
    'gym_attendance',
    'clinic_doctors',
    'clinic_patients',
    'clinic_medical_notes',
    'clinic_appointments',
    'carwash_packages',
    'carwash_customers',
    'carwash_vehicles',
    'carwash_jobs',
    'vehicles',
    'publicVehicles',
    'dealer_inquiries',
    'dealer_leads',
    'dealer_deals',
    'barber_services',
    'barber_staff',
    'barber_appointments',
    'milk_subscription_plans',
    'milk_subscriptions',
    'milk_deliveries',
    'dairy_payments',
    'industry_payments',
    'auditLogs',
    'public_offerings',
  ];

  // 1. Delete all shops and their subcollections
  const shopsSnap = await getDocs(collection(db, 'shops')).catch(() => null);
  let shopsDeleted = 0;
  if (shopsSnap && !shopsSnap.empty) {
    for (const sDoc of shopsSnap.docs) {
      for (const sub of shopSubcollections) {
        await deleteCollectionClientChunked(['shops', sDoc.id, sub]);
      }
      await deleteDoc(doc(db, 'shops', sDoc.id)).catch(() => {});
      shopsDeleted += 1;
    }
  }
  deletedCounts.shops = shopsDeleted;

  // 2. Delete flat operational, sales, referral, payment, support, log, and legacy collections
  const flatCollections = [
    'shops_public',
    'shop_slugs',
    'shop_invites',
    'shopMembers',
    'merchantInvitations',
    'cnic_registry',
    'archived_shops',
    'platform_payments',
    'platform_payment_receipts',
    'platform_activity_logs',
    'support_tickets',
    'salesMembers',
    'salesTeams',
    'salesLeads',
    'salesTargets',
    'salesActivities',
    'salesReferralIndex',
    'referralAttributions',
    'commissionLedger',
    'commissionPayouts',
    'salesExpenses',
    'salesBonusRecommendations',
    'salesMaterials',
    'salesNotifications',
    'salesQrEvents',
    'salesSettings',
    'products',
    'categories',
    'banners',
    'settings',
    'coupons',
    'orders',
    'order_tracking',
    'reviews',
    'inventory_logs',
    'contact_messages',
  ];

  for (const colName of flatCollections) {
    const count = await deleteCollectionClientChunked([colName]);
    if (count > 0) {
      deletedCounts[colName] = count;
    }
  }

  // 3. Delete non-admin users and their shopMemberships
  const [usersSnap, adminsSnap] = await Promise.all([
    getDocs(collection(db, 'users')).catch(() => null),
    getDocs(collection(db, 'platform_admins')).catch(() => null),
  ]);
  const adminUids = new Set<string>(adminsSnap?.docs.map((d) => d.id) || []);
  adminUids.add(user.uid);

  let nonAdminUsersDeleted = 0;
  if (usersSnap && !usersSnap.empty) {
    for (const uDoc of usersSnap.docs) {
      const uEmail = String(uDoc.data()?.email || '').trim().toLowerCase();
      if (adminUids.has(uDoc.id) || uEmail === 'hasanaamir815@gmail.com') {
        continue;
      }
      await deleteCollectionClientChunked(['users', uDoc.id, 'shopMemberships']);
      await deleteDoc(doc(db, 'users', uDoc.id)).catch(() => {});
      nonAdminUsersDeleted += 1;
    }
  }
  deletedCounts.users = nonAdminUsersDeleted;

  // 4. Best-effort Storage prefix cleanup
  let storageDeleted = 0;
  for (const prefix of ['shops', 'platform/payments', 'sales']) {
    storageDeleted += await purgeStoragePrefixClient(prefix);
  }
  if (storageDeleted > 0) {
    deletedCounts.storageFiles = storageDeleted;
  }

  const purgedAt = new Date().toISOString();
  await logPlatformActivity(
    'Purged All Platform Data',
    'settings',
    'platform',
    'Purged all shops, operational records, sales/referral data, non-admin users, and storage assets.'
  ).catch(() => {});

  return {
    ok: true,
    deletedCounts,
    purgedAt,
  };
}

export async function triggerPurgeAllPlatformData(
  confirmPhrase: string
): Promise<PurgePlatformDataResult> {
  if (confirmPhrase !== 'PURGE ALL DATA') {
    throw new Error('Please type PURGE ALL DATA exactly to confirm.');
  }
  if (!auth.currentUser) {
    throw new Error('Super Admin authentication required to purge platform data.');
  }

  try {
    const fn = httpsCallable<{ confirm: string }, PurgePlatformDataResult>(
      functions,
      'purgeAllPlatformDataAdmin'
    );
    const res = await fn({ confirm: confirmPhrase });
    return res.data;
  } catch (cfErr: any) {
    const code = String(cfErr?.code || '');
    if (code.includes('permission-denied') || code.includes('invalid-argument')) {
      throw new Error(cfErr?.message || 'Unauthorized or invalid purge confirmation.');
    }
    try {
      const token = await auth.currentUser?.getIdToken().catch(() => '');
      const apiRes = await apiFetch('/api/admin/purge-all', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ confirm: confirmPhrase }),
      });
      const ct = apiRes.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const json = await apiRes.json();
        if (!apiRes.ok) {
          throw new Error(json?.error || 'Failed to purge platform data.');
        }
        return json as PurgePlatformDataResult;
      }
    } catch (apiErr: any) {
      if (apiErr?.status === 401 || apiErr?.status === 403 || apiErr?.status === 400) {
        throw apiErr;
      }
    }

    return executeDirectSuperAdminClientPurge();
  }
}

// ====================================================
// MERCHANT OWNERSHIP, SUPER ADMIN ASSIGNMENT & INVITATIONS
// ====================================================

export const FULL_SHOP_OWNER_PERMISSIONS = [
  'overview',
  'products',
  'categories',
  'orders',
  'customers',
  'inventory',
  'coupons',
  'banners',
  'marketing_qr',
  'appearance',
  'settings',
  'staff',
  'reports',
  'subscription',
  'pos',
  'suppliers',
  'purchases',
  'khata',
  'payments_record',
  'gym_members',
  'gym_attendance',
  'gym_trainers',
  'clinic_appointments',
  'clinic_patients',
  'clinic_notes',
  'clinic_doctors',
  'carwash_queue',
  'carwash_vehicles',
  'carwash_packages',
  'dealer_vehicles',
  'dealer_private_pricing',
  'dealer_leads',
  'dealer_deals',
  'barber_services',
  'barber_staff',
  'barber_appointments',
  'barber_customers',
  'dairy_subscriptions',
  'dairy_deliveries',
  'dairy_ledger',
] as const;

export interface LookedUpMerchantAccount {
  found: boolean;
  uid?: string;
  email: string;
  displayName?: string;
  phoneNumber?: string;
  emailVerified?: boolean;
  role?: string;
}

export async function lookupUserByEmailAdmin(rawEmail: string): Promise<LookedUpMerchantAccount> {
  const email = rawEmail.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  if (!auth.currentUser) {
    throw new Error('Super Admin authentication required.');
  }

  // Tier 1: Cloud Function
  if (!isCloudFunctionsUnavailable()) {
    try {
      const fn = httpsCallable<{ email: string }, LookedUpMerchantAccount>(
        functions,
        'lookupUserByEmailAdmin'
      );
      const res = await fn({ email });
      if (res?.data) return { ...res.data, email };
    } catch (cfErr: any) {
      const code = String(cfErr?.code || '');
      if (code.includes('permission-denied') || code.includes('invalid-argument')) {
        throw new Error(cfErr?.message || 'Unable to lookup user.');
      }
      if (isCloudFunctionReachabilityError(cfErr)) {
        markCloudFunctionsUnavailable();
      }
    }
  }

  // Tier 2: Express API
  try {
    const token = await auth.currentUser.getIdToken().catch(() => '');
    const apiRes = await apiFetch('/api/super-admin/users/lookup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ email }),
    });
    const ct = apiRes.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const json = await apiRes.json();
      if (!apiRes.ok) throw new Error(json?.error || 'User lookup failed.');
      return { ...(json as LookedUpMerchantAccount), email };
    }
  } catch (apiErr: any) {
    if (apiErr?.status === 400 || apiErr?.status === 401 || apiErr?.status === 403) {
      throw apiErr;
    }
  }

  // Tier 3: Direct Firestore /users query fallback
  const [byLowerSnap, byExactSnap] = await Promise.all([
    getDocs(query(collection(db, 'users'), where('emailLower', '==', email), limit(1))).catch(() => null),
    getDocs(query(collection(db, 'users'), where('email', '==', email), limit(1))).catch(() => null),
  ]);

  const matchDoc = byLowerSnap?.docs?.[0] || byExactSnap?.docs?.[0];
  if (matchDoc && matchDoc.exists()) {
    const u = matchDoc.data() as UserProfile;
    return {
      found: true,
      uid: matchDoc.id,
      email,
      displayName: u.displayName || email.split('@')[0],
      phoneNumber: u.phoneNumber,
      emailVerified: Boolean(u.emailVerified),
      role: u.role,
    };
  }

  return { found: false, email };
}

export async function createShopAsSuperAdmin(input: {
  shopName: string;
  shopSlug: string;
  businessType: BusinessType;
  city: string;
  address: string;
  merchantEmail: string;
  ownerName?: string;
  ownerPhone?: string;
  cnic?: string;
  planId?: string;
  billingCycle?: BillingCycle;
  trialDays?: number;
}): Promise<{ shop: Shop; assignedImmediately: boolean; invitation?: MerchantInvitation | null }> {
  if (!auth.currentUser) {
    throw new Error('Super Admin authentication required.');
  }

  const merchantEmail = input.merchantEmail.trim().toLowerCase();
  if (!merchantEmail || !merchantEmail.includes('@')) {
    throw new Error('Valid merchant login email is required.');
  }

  const slugCheck = await checkSlugAvailability(input.shopSlug);
  if (!slugCheck.available) {
    throw new Error(slugCheck.reason || 'Shop URL slug is already taken or invalid.');
  }

  let normalizedCnic: string | undefined;
  if (input.cnic?.trim()) {
    const cnicRes = isValidCnic(input.cnic);
    if (!cnicRes.valid) {
      throw new Error(cnicRes.error || 'Invalid CNIC format.');
    }
    normalizedCnic = cnicRes.normalized;
  }

  const payload = {
    shopName: input.shopName.trim(),
    shopSlug: slugCheck.cleanSlug,
    businessType: normalizeBusinessType(input.businessType) || 'general_store',
    city: input.city.trim(),
    address: input.address.trim(),
    merchantEmail,
    ownerName: input.ownerName?.trim() || '',
    ownerPhone: input.ownerPhone?.trim() || '',
    cnic: normalizedCnic,
    planId: input.planId || 'free-trial',
    billingCycle: input.billingCycle || 'monthly',
    trialDays: input.trialDays,
  };

  // Tier 1: Cloud Function
  if (!isCloudFunctionsUnavailable()) {
    try {
      const fn = httpsCallable<
        typeof payload,
        { shop: Shop; assignedImmediately: boolean; invitation?: MerchantInvitation | null }
      >(functions, 'createShopAndAssignMerchantAdmin');
      const res = await fn(payload);
      if (res?.data?.shop) return res.data;
    } catch (cfErr: any) {
      const code = String(cfErr?.code || '');
      if (
        code.includes('already-exists') ||
        code.includes('invalid-argument') ||
        code.includes('permission-denied')
      ) {
        throw new Error(cfErr?.message || 'Unable to create assigned shop.');
      }
      if (isCloudFunctionReachabilityError(cfErr)) {
        markCloudFunctionsUnavailable();
      }
    }
  }

  // Tier 2: Express API
  try {
    const token = await auth.currentUser.getIdToken().catch(() => '');
    const apiRes = await apiFetch('/api/super-admin/shops/create-assigned', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    const ct = apiRes.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const json = await apiRes.json();
      if (!apiRes.ok) throw new Error(json?.error || 'Failed to create assigned shop.');
      return json as { shop: Shop; assignedImmediately: boolean; invitation?: MerchantInvitation | null };
    }
  } catch (apiErr: any) {
    if (
      apiErr?.status === 400 ||
      apiErr?.status === 401 ||
      apiErr?.status === 403 ||
      apiErr?.status === 409
    ) {
      throw apiErr;
    }
  }

  // Tier 3: Direct Super Admin Firestore transaction/batch
  const lookup = await lookupUserByEmailAdmin(merchantEmail);
  const now = new Date();
  const nowIso = now.toISOString();
  const cleanSlug = slugCheck.cleanSlug;
  const shopId = cleanSlug;
  const plans = await getSubscriptionPlans();
  const platformSettings = await getPlatformSettings().catch(() => DEFAULT_PLATFORM_SETTINGS);
  const trialCfg = normalizeFreeTrialConfig(platformSettings.freeTrialConfig);
  const requestedPlan = plans.find((p) => p.id === payload.planId);
  const isTrialPlan = payload.planId === 'free-trial' || (!requestedPlan && trialCfg.enabled);
  const durationDays = isTrialPlan
    ? Number(payload.trialDays) || trialCfg.durationDays || 14
    : payload.billingCycle === 'yearly'
    ? 365
    : requestedPlan?.durationDays || 30;
  const expiryDate = new Date(now.getTime() + durationDays * 86400000).toISOString();

  let cnicHash: string | undefined;
  let cnicMasked: string | undefined;
  let cnicLast4: string | undefined;
  if (normalizedCnic) {
    cnicHash = await computeCnicRegistryHash(normalizedCnic);
    cnicMasked = maskCnic(normalizedCnic);
    cnicLast4 = normalizedCnic.slice(-4);
    const existingCnic = await getDoc(doc(db, 'cnic_registry', cnicHash)).catch(() => null);
    if (existingCnic?.exists() && existingCnic.data()?.status === 'active') {
      throw new Error(DUPLICATE_CNIC_ERROR_MESSAGE);
    }
  }

  const assignedUid = lookup.found && lookup.uid ? lookup.uid : '';
  const assignedImmediately = Boolean(assignedUid);
  const ownerDisplayName = payload.ownerName || lookup.displayName || merchantEmail.split('@')[0];
  const ownerPhone = payload.ownerPhone || lookup.phoneNumber || '';
  const isServiceIndustry = getIndustryMeta(payload.businessType).isServiceIndustry || payload.businessType === 'milk_shop';
  const subStatus = isTrialPlan ? 'trial' : 'active';

  const newShop = stripUndefined<Shop>({
    id: shopId,
    shopId,
    slug: cleanSlug,
    name: payload.shopName,
    businessType: payload.businessType,
    ownerId: assignedUid,
    ownerUid: assignedUid,
    merchantUid: assignedUid,
    ownerName: ownerDisplayName,
    ownerEmail: merchantEmail,
    merchantEmail,
    ownerPhone,
    city: payload.city,
    address: payload.address,
    cnicHash,
    cnicMasked,
    cnicLast4,
    cnicVerified: Boolean(cnicHash),
    cnicStatus: cnicHash ? 'verified' : 'pending_audit',
    cnicUpdatedAt: cnicHash ? nowIso : undefined,
    logoUrl: '',
    status: 'active',
    shopStatus: 'active',
    subscriptionStatus: subStatus,
    assignmentStatus: assignedImmediately ? 'assigned' : 'pending_merchant_activation',
    invitedAt: nowIso,
    activatedAt: assignedImmediately ? nowIso : undefined,
    subscription: stripUndefined({
      planId: isTrialPlan ? 'free-trial' : requestedPlan?.id || 'free-starter',
      planName: isTrialPlan ? trialCfg.planName || 'Free Trial' : requestedPlan?.name || 'Starter Plan',
      status: subStatus,
      billingCycle: payload.billingCycle,
      pricePaid: 0,
      startDate: nowIso,
      expiryDate,
      autoRenew: false,
      isFreeOverride: !isTrialPlan,
      isTrial: isTrialPlan,
      trialStartDate: isTrialPlan ? nowIso : undefined,
      trialEndDate: isTrialPlan ? expiryDate : undefined,
      trialDurationDays: isTrialPlan ? durationDays : undefined,
      isTrialUsed: isTrialPlan || undefined,
    }),
    usage: {
      productsCount: 0,
      ordersCount: 0,
      storageBytes: 0,
      staffCount: assignedImmediately ? 1 : 0,
    },
    theme: {
      primaryColor: '#065f46',
      accentColor: '#d97706',
      heroTitle: `Welcome to ${payload.shopName}`,
      heroSubtitle: 'Trusted store on SB Khush Pakistan.',
      showTestimonials: true,
      showBuyingGuide: Boolean(requestedPlan?.features?.buyingGuide),
    },
    onboardingChecklist: {
      accountCreated: assignedImmediately,
      logoUploaded: false,
      paymentConfigured: false,
      firstProductAdded: false,
    },
    lastActivityAt: nowIso,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  const cleanPublicShop = buildValidShopPublicProjection(
    shopId,
    newShop,
    undefined,
    undefined,
    { status: 'active', updatedAt: nowIso }
  );

  const batch = writeBatch(db);
  batch.set(doc(db, 'shops', shopId), newShop);
  batch.set(doc(db, 'shops_public', shopId), cleanPublicShop);
  batch.set(doc(db, 'shop_slugs', cleanSlug), {
    slug: cleanSlug,
    shopId,
    ownerId: assignedUid,
    name: payload.shopName,
    createdAt: nowIso,
  });

  if (cnicHash) {
    batch.set(
      doc(db, 'cnic_registry', cnicHash),
      stripUndefined({
        hmacKey: cnicHash,
        cnicLast4,
        cnicMasked,
        shopId,
        shopSlug: cleanSlug,
        shopName: payload.shopName,
        ownerId: assignedUid,
        status: 'active',
        freeTrialUsed: isTrialPlan,
        freeTrialUsedAt: isTrialPlan ? nowIso : undefined,
        freeTrialShopId: isTrialPlan ? shopId : undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      })
    );
  }

  batch.set(
    doc(db, 'shops', shopId, 'settings', 'public'),
    stripUndefined({
      siteName: payload.shopName,
      logoUrl: '',
      primaryColor: '#065f46',
      accentColor: '#d97706',
      announcement: isServiceIndustry
        ? `Welcome to ${payload.shopName} — Book online or reach us on WhatsApp.`
        : INITIAL_SETTINGS.announcement,
      contactPhone: ownerPhone,
      whatsappNumber: ownerPhone,
      contactEmail: merchantEmail,
      address: `${payload.address}, ${payload.city}`,
      city: payload.city,
      shippingFee: INITIAL_SETTINGS.shippingFee,
      freeShippingThreshold: INITIAL_SETTINGS.freeShippingThreshold,
      currency: INITIAL_SETTINGS.currency,
      currencySymbol: INITIAL_SETTINGS.currencySymbol,
      codEnabled: true,
      aboutUs: INITIAL_SETTINGS.aboutUs,
      selfPickupDetails: {
        ...INITIAL_SETTINGS.selfPickupDetails,
        title: `${payload.shopName} Outlet (${payload.city})`,
        address: payload.address,
        city: payload.city,
        contactPhone: ownerPhone,
      },
      socialLinks: INITIAL_SETTINGS.socialLinks,
      easypaisaDetails: { enabled: false, accountTitle: '', accountNumber: '' },
      jazzcashDetails: { enabled: false, accountTitle: '', accountNumber: '' },
      bankDetails: { ...INITIAL_SETTINGS.bankDetails, accountTitle: payload.shopName },
      updatedAt: nowIso,
    })
  );

  batch.set(
    doc(db, 'shops', shopId, 'settings', 'private'),
    stripUndefined({
      bankDetails: { ...INITIAL_SETTINGS.bankDetails, accountTitle: payload.shopName },
      easypaisaDetails: {
        ...INITIAL_SETTINGS.easypaisaDetails,
        accountTitle: payload.shopName,
        accountNumber: ownerPhone,
      },
      jazzcashDetails: {
        ...INITIAL_SETTINGS.jazzcashDetails,
        accountTitle: payload.shopName,
        accountNumber: ownerPhone,
      },
      ownerBillingEmail: merchantEmail,
      ownerPrivatePhone: ownerPhone,
      updatedAt: nowIso,
    })
  );

  for (const cat of getDefaultCategoriesForBusinessType(payload.businessType)) {
    const catId = `cat_${cat.slug}`;
    batch.set(
      doc(db, 'shops', shopId, 'categories', catId),
      stripUndefined({ ...cat, id: catId, shopId })
    );
  }

  let invitation: MerchantInvitation | null = null;
  if (assignedImmediately && assignedUid) {
    batch.set(
      doc(db, 'shops', shopId, 'staff', assignedUid),
      stripUndefined({
        uid: assignedUid,
        email: merchantEmail,
        name: ownerDisplayName,
        role: 'shop_owner',
        permissions: [...FULL_SHOP_OWNER_PERMISSIONS],
        status: 'active',
        createdAt: nowIso,
      })
    );
    batch.set(
      doc(db, 'users', assignedUid, 'shopMemberships', shopId),
      stripUndefined({
        shopId,
        shopName: payload.shopName,
        shopSlug: cleanSlug,
        role: 'shop_owner',
        joinedAt: nowIso,
      })
    );
    batch.set(
      doc(db, 'shopMembers', `${shopId}_${assignedUid}`),
      stripUndefined({
        id: `${shopId}_${assignedUid}`,
        shopId,
        shopName: payload.shopName,
        shopSlug: cleanSlug,
        uid: assignedUid,
        email: merchantEmail,
        displayName: ownerDisplayName,
        role: 'shop_owner',
        permissions: [...FULL_SHOP_OWNER_PERMISSIONS],
        status: 'active',
        assignmentStatus: 'assigned',
        joinedAt: nowIso,
        updatedAt: nowIso,
      })
    );
  } else {
    const inviteId = `minv_${shopId}_${Date.now()}`;
    invitation = stripUndefined<MerchantInvitation>({
      id: inviteId,
      shopId,
      shopName: payload.shopName,
      shopSlug: cleanSlug,
      businessType: payload.businessType,
      merchantEmail,
      ownerName: ownerDisplayName,
      ownerPhone,
      role: 'shop_owner',
      status: 'pending',
      invitedByUid: auth.currentUser.uid,
      invitedByEmail: String(auth.currentUser.email || '').toLowerCase(),
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    batch.set(doc(db, 'merchantInvitations', inviteId), invitation);
  }

  await batch.commit();
  await logPlatformActivity(
    assignedImmediately ? 'Created & Assigned Shop' : 'Created Shop (Pending Activation)',
    'shop',
    shopId,
    `Created shop "${payload.shopName}" for ${merchantEmail} (${assignedImmediately ? `UID ${assignedUid}` : 'pending activation invite'})`
  );

  return { shop: newShop, assignedImmediately, invitation };
}

export async function assignShopOwnerAdmin(params: {
  shopId: string;
  targetEmail: string;
  ownerName?: string;
  ownerPhone?: string;
  removePreviousOwner?: boolean;
}): Promise<{
  ok: boolean;
  assignedImmediately: boolean;
  ownerUid?: string;
  merchantEmail: string;
  invitation?: MerchantInvitation | null;
}> {
  if (!auth.currentUser) {
    throw new Error('Super Admin authentication required.');
  }

  const targetEmail = params.targetEmail.trim().toLowerCase();
  if (!targetEmail || !targetEmail.includes('@')) {
    throw new Error('Valid target merchant email is required.');
  }

  const payload = {
    shopId: params.shopId.trim(),
    targetEmail,
    ownerName: params.ownerName?.trim(),
    ownerPhone: params.ownerPhone?.trim(),
    removePreviousOwner: Boolean(params.removePreviousOwner),
  };

  if (!isCloudFunctionsUnavailable()) {
    try {
      const fn = httpsCallable<
        typeof payload,
        {
          ok: boolean;
          assignedImmediately: boolean;
          ownerUid?: string;
          merchantEmail: string;
          invitation?: MerchantInvitation | null;
        }
      >(functions, 'assignOrTransferShopOwnerAdmin');
      const res = await fn(payload);
      if (res?.data?.ok) return res.data;
    } catch (cfErr: any) {
      const code = String(cfErr?.code || '');
      if (
        code.includes('invalid-argument') ||
        code.includes('not-found') ||
        code.includes('permission-denied')
      ) {
        throw new Error(cfErr?.message || 'Failed to assign shop owner.');
      }
      if (isCloudFunctionReachabilityError(cfErr)) {
        markCloudFunctionsUnavailable();
      }
    }
  }

  try {
    const token = await auth.currentUser.getIdToken().catch(() => '');
    const apiRes = await apiFetch(`/api/super-admin/shops/${encodeURIComponent(payload.shopId)}/assign-owner`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    const ct = apiRes.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const json = await apiRes.json();
      if (!apiRes.ok) throw new Error(json?.error || 'Failed to assign shop owner.');
      return json;
    }
  } catch (apiErr: any) {
    if (
      apiErr?.status === 400 ||
      apiErr?.status === 401 ||
      apiErr?.status === 403 ||
      apiErr?.status === 404
    ) {
      throw apiErr;
    }
  }

  // Tier 3: Direct Firestore update
  const shopRef = doc(db, 'shops', payload.shopId);
  const shopSnap = await getDoc(shopRef);
  if (!shopSnap.exists()) {
    throw new Error(`Shop "${payload.shopId}" not found.`);
  }
  const shopData = { ...(shopSnap.data() as Shop), id: shopSnap.id };
  const lookup = await lookupUserByEmailAdmin(targetEmail);
  const nowIso = new Date().toISOString();

  const existingInvitesSnap = await getDocs(
    query(collection(db, 'merchantInvitations'), where('shopId', '==', payload.shopId))
  ).catch(() => null);

  const batch = writeBatch(db);
  existingInvitesSnap?.forEach((d) => {
    if (d.data()?.status === 'pending') {
      batch.update(d.ref, {
        status: 'revoked',
        revokedAt: nowIso,
        updatedAt: nowIso,
      });
    }
  });

  const previousOwnerUid = shopData.ownerUid || shopData.merchantUid || shopData.ownerId;
  if (payload.removePreviousOwner && previousOwnerUid && previousOwnerUid !== lookup.uid) {
    batch.delete(doc(db, 'shops', payload.shopId, 'staff', previousOwnerUid));
    batch.delete(doc(db, 'users', previousOwnerUid, 'shopMemberships', payload.shopId));
    batch.delete(doc(db, 'shopMembers', `${payload.shopId}_${previousOwnerUid}`));
  }

  const nextOwnerName = payload.ownerName || lookup.displayName || shopData.ownerName || targetEmail.split('@')[0];
  const nextOwnerPhone = payload.ownerPhone || lookup.phoneNumber || shopData.ownerPhone || '';

  if (lookup.found && lookup.uid) {
    const nextUid = lookup.uid;
    batch.update(
      shopRef,
      stripUndefined({
        shopId: payload.shopId,
        ownerId: nextUid,
        ownerUid: nextUid,
        merchantUid: nextUid,
        ownerEmail: targetEmail,
        merchantEmail: targetEmail,
        ownerName: nextOwnerName,
        ownerPhone: nextOwnerPhone,
        assignmentStatus: 'assigned',
        activatedAt: nowIso,
        updatedAt: nowIso,
      })
    );
    batch.set(
      doc(db, 'shops', payload.shopId, 'staff', nextUid),
      stripUndefined({
        uid: nextUid,
        email: targetEmail,
        name: nextOwnerName,
        role: 'shop_owner',
        permissions: [...FULL_SHOP_OWNER_PERMISSIONS],
        status: 'active',
        createdAt: nowIso,
      }),
      { merge: true }
    );
    batch.set(
      doc(db, 'users', nextUid, 'shopMemberships', payload.shopId),
      stripUndefined({
        shopId: payload.shopId,
        shopName: shopData.name || payload.shopId,
        shopSlug: shopData.slug || payload.shopId,
        role: 'shop_owner',
        joinedAt: nowIso,
      }),
      { merge: true }
    );
    batch.set(
      doc(db, 'shopMembers', `${payload.shopId}_${nextUid}`),
      stripUndefined({
        id: `${payload.shopId}_${nextUid}`,
        shopId: payload.shopId,
        shopName: shopData.name || payload.shopId,
        shopSlug: shopData.slug || payload.shopId,
        uid: nextUid,
        email: targetEmail,
        displayName: nextOwnerName,
        role: 'shop_owner',
        permissions: [...FULL_SHOP_OWNER_PERMISSIONS],
        status: 'active',
        assignmentStatus: 'assigned',
        joinedAt: nowIso,
        updatedAt: nowIso,
      }),
      { merge: true }
    );
    batch.set(
      doc(db, 'shop_slugs', shopData.slug || payload.shopId),
      { ownerId: nextUid },
      { merge: true }
    );
    await batch.commit();
    await logPlatformActivity(
      'Assigned Shop Owner',
      'shop',
      payload.shopId,
      `Assigned ownership of ${payload.shopId} to ${targetEmail} (UID ${nextUid})`
    );
    return {
      ok: true,
      assignedImmediately: true,
      ownerUid: nextUid,
      merchantEmail: targetEmail,
      invitation: null,
    };
  }

  // Unregistered email -> pending activation invitation
  const inviteId = `minv_${payload.shopId}_${Date.now()}`;
  const invitation = stripUndefined<MerchantInvitation>({
    id: inviteId,
    shopId: payload.shopId,
    shopName: shopData.name || payload.shopId,
    shopSlug: shopData.slug || payload.shopId,
    businessType: shopData.businessType,
    merchantEmail: targetEmail,
    ownerName: nextOwnerName,
    ownerPhone: nextOwnerPhone,
    role: 'shop_owner',
    status: 'pending',
    invitedByUid: auth.currentUser.uid,
    invitedByEmail: String(auth.currentUser.email || '').toLowerCase(),
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  batch.update(
    shopRef,
    stripUndefined({
      shopId: payload.shopId,
      ownerId: '',
      ownerUid: '',
      merchantUid: '',
      ownerEmail: targetEmail,
      merchantEmail: targetEmail,
      ownerName: nextOwnerName,
      ownerPhone: nextOwnerPhone,
      assignmentStatus: 'pending_merchant_activation',
      invitedAt: nowIso,
      updatedAt: nowIso,
    })
  );
  batch.set(doc(db, 'merchantInvitations', inviteId), invitation);
  await batch.commit();

  await logPlatformActivity(
    'Invited Shop Owner',
    'shop',
    payload.shopId,
    `Created pending merchant activation invitation for ${targetEmail} on ${payload.shopId}`
  );

  return {
    ok: true,
    assignedImmediately: false,
    merchantEmail: targetEmail,
    invitation,
  };
}

export async function getShopMembersAdmin(shopId: string): Promise<ShopMemberRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'shopMembers'), where('shopId', '==', shopId)));
    const members: ShopMemberRecord[] = [];
    snap.forEach((d) => members.push({ ...(d.data() as ShopMemberRecord), id: d.id }));
    return members;
  } catch {
    return [];
  }
}

export async function getMerchantInvitationsForShopAdmin(shopId: string): Promise<MerchantInvitation[]> {
  try {
    const snap = await getDocs(query(collection(db, 'merchantInvitations'), where('shopId', '==', shopId)));
    const list: MerchantInvitation[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as MerchantInvitation), id: d.id }));
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch {
    return [];
  }
}

export async function resendMerchantInvitationAdmin(
  shopId: string
): Promise<{ ok: boolean; invitation: MerchantInvitation }> {
  if (!auth.currentUser) {
    throw new Error('Super Admin authentication required.');
  }

  if (!isCloudFunctionsUnavailable()) {
    try {
      const fn = httpsCallable<{ shopId: string }, { ok: boolean; invitation: MerchantInvitation }>(
        functions,
        'resendMerchantInvitationAdmin'
      );
      const res = await fn({ shopId });
      if (res?.data?.ok) return res.data;
    } catch (cfErr: any) {
      if (isCloudFunctionReachabilityError(cfErr)) {
        markCloudFunctionsUnavailable();
      } else {
        throw new Error(cfErr?.message || 'Failed to resend merchant invitation.');
      }
    }
  }

  try {
    const token = await auth.currentUser.getIdToken().catch(() => '');
    const apiRes = await apiFetch(`/api/super-admin/shops/${encodeURIComponent(shopId)}/invitations/resend`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const ct = apiRes.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const json = await apiRes.json();
      if (!apiRes.ok) throw new Error(json?.error || 'Failed to resend invitation.');
      return json;
    }
  } catch (apiErr: any) {
    if (apiErr?.status === 400 || apiErr?.status === 403 || apiErr?.status === 404) {
      throw apiErr;
    }
  }

  const shopSnap = await getDoc(doc(db, 'shops', shopId));
  if (!shopSnap.exists()) throw new Error('Shop not found.');
  const shopData = shopSnap.data() as Shop;
  const merchantEmail = (shopData.merchantEmail || shopData.ownerEmail || '').trim().toLowerCase();
  if (!merchantEmail) throw new Error('No merchant email is configured for this shop.');

  const nowIso = new Date().toISOString();
  const existingInvitesSnap = await getDocs(
    query(collection(db, 'merchantInvitations'), where('shopId', '==', shopId))
  ).catch(() => null);

  const pendingDoc = existingInvitesSnap?.docs.find((d) => d.data()?.status === 'pending');
  if (pendingDoc) {
    const updated = stripUndefined<MerchantInvitation>({
      ...(pendingDoc.data() as MerchantInvitation),
      id: pendingDoc.id,
      merchantEmail,
      resentAt: nowIso,
      updatedAt: nowIso,
    });
    await setDoc(pendingDoc.ref, { resentAt: nowIso, updatedAt: nowIso }, { merge: true });
    return { ok: true, invitation: updated };
  }

  const inviteId = `minv_${shopId}_${Date.now()}`;
  const invitation = stripUndefined<MerchantInvitation>({
    id: inviteId,
    shopId,
    shopName: shopData.name || shopId,
    shopSlug: shopData.slug || shopId,
    businessType: shopData.businessType,
    merchantEmail,
    ownerName: shopData.ownerName || '',
    ownerPhone: shopData.ownerPhone || '',
    role: 'shop_owner',
    status: 'pending',
    invitedByUid: auth.currentUser.uid,
    invitedByEmail: String(auth.currentUser.email || '').toLowerCase(),
    resentAt: nowIso,
    createdAt: nowIso,
    updatedAt: nowIso,
  });
  await setDoc(doc(db, 'merchantInvitations', inviteId), invitation);
  return { ok: true, invitation };
}

export async function revokeMerchantInvitationAdmin(inviteId: string): Promise<{ ok: boolean }> {
  if (!auth.currentUser) {
    throw new Error('Super Admin authentication required.');
  }

  if (!isCloudFunctionsUnavailable()) {
    try {
      const fn = httpsCallable<{ inviteId: string }, { ok: boolean }>(
        functions,
        'revokeMerchantInvitationAdmin'
      );
      const res = await fn({ inviteId });
      if (res?.data?.ok) return res.data;
    } catch (cfErr: any) {
      if (isCloudFunctionReachabilityError(cfErr)) {
        markCloudFunctionsUnavailable();
      } else {
        throw new Error(cfErr?.message || 'Failed to revoke invitation.');
      }
    }
  }

  try {
    const token = await auth.currentUser.getIdToken().catch(() => '');
    const apiRes = await apiFetch(`/api/super-admin/invitations/${encodeURIComponent(inviteId)}/revoke`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const ct = apiRes.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const json = await apiRes.json();
      if (!apiRes.ok) throw new Error(json?.error || 'Failed to revoke invitation.');
      return json;
    }
  } catch (apiErr: any) {
    if (apiErr?.status === 400 || apiErr?.status === 403 || apiErr?.status === 404) {
      throw apiErr;
    }
  }

  await updateDoc(doc(db, 'merchantInvitations', inviteId), {
    status: 'revoked',
    revokedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  return { ok: true };
}

export async function claimMerchantInvitationForUser(
  inviteId?: string
): Promise<{ claimedCount: number; shopIds: string[] }> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Authentication with a valid email is required.');
  }
  if (!user.emailVerified) {
    throw new Error('Please verify your email address before activating your assigned store.');
  }

  // Tier 1: Cloud Function
  if (!isCloudFunctionsUnavailable()) {
    try {
      const fn = httpsCallable<{ inviteId?: string }, { claimedCount: number; shopIds: string[] }>(
        functions,
        'claimMerchantInvitation'
      );
      const res = await fn({ inviteId });
      if (res?.data) {
        await user.getIdToken(true).catch(() => {});
        return res.data;
      }
    } catch (cfErr: any) {
      const code = String(cfErr?.code || '');
      if (code.includes('permission-denied') || code.includes('failed-precondition')) {
        throw new Error(cfErr?.message || 'Unable to activate store invitation.');
      }
      if (isCloudFunctionReachabilityError(cfErr)) {
        markCloudFunctionsUnavailable();
      }
    }
  }

  // Tier 2: Express API
  try {
    const token = await user.getIdToken().catch(() => '');
    const apiRes = await apiFetch('/api/merchant/invitations/claim', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ inviteId }),
    });
    const ct = apiRes.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const json = await apiRes.json();
      if (!apiRes.ok) {
        const err = new Error(json?.error || 'Failed to activate assigned shop.') as Error & {
          status?: number;
        };
        err.status = apiRes.status;
        throw err;
      }
      await user.getIdToken(true).catch(() => {});
      const shopIds = Array.isArray(json?.shopIds)
        ? (json.shopIds as string[])
        : Array.isArray(json?.activatedShopIds)
        ? (json.activatedShopIds as string[])
        : [];
      const claimedCount =
        typeof json?.claimedCount === 'number' ? json.claimedCount : shopIds.length;
      return { claimedCount, shopIds };
    }
  } catch (apiErr: any) {
    if (apiErr?.status === 400 || apiErr?.status === 401 || apiErr?.status === 403) {
      throw apiErr;
    }
  }

  // Tier 3: Verified-email atomic Firestore batch activation (enforced by firestore.rules)
  const rawEmailTrimmed = user.email.trim();
  const emailLower = rawEmailTrimmed.toLowerCase();
  const inviteQueries = [
    getDocs(
      query(
        collection(db, 'merchantInvitations'),
        where('merchantEmail', '==', emailLower),
        where('status', '==', 'pending')
      )
    ),
  ];
  if (rawEmailTrimmed !== emailLower) {
    inviteQueries.push(
      getDocs(
        query(
          collection(db, 'merchantInvitations'),
          where('merchantEmail', '==', rawEmailTrimmed),
          where('status', '==', 'pending')
        )
      )
    );
  }
  const inviteSnaps = await Promise.all(inviteQueries);
  const invDocMap = new Map<string, (typeof inviteSnaps)[0]['docs'][0]>();
  for (const snap of inviteSnaps) {
    snap.docs.forEach((d) => {
      if (!invDocMap.has(d.id)) invDocMap.set(d.id, d);
    });
  }
  const allInvDocs = Array.from(invDocMap.values());
  if (allInvDocs.length === 0) {
    return { claimedCount: 0, shopIds: [] };
  }

  const targetDocs = inviteId
    ? allInvDocs.filter((d) => d.id === inviteId)
    : allInvDocs;

  const nowIso = new Date().toISOString();
  const claimedShopIds: string[] = [];

  for (const invDoc of targetDocs) {
    const inv = invDoc.data() as MerchantInvitation;
    const shopRef = doc(db, 'shops', inv.shopId);
    const publicSnap = await getDoc(doc(db, 'shops_public', inv.shopId)).catch(() => null);
    const publicData = publicSnap?.exists() ? (publicSnap.data() as { name?: string; slug?: string }) : null;

    const batch = writeBatch(db);
    const resolvedShopName = publicData?.name || inv.shopName || inv.shopId;
    const resolvedShopSlug = publicData?.slug || inv.shopSlug || inv.shopId;
    const ownerName =
      user.displayName || inv.ownerName || inv.merchantName || emailLower.split('@')[0];

    batch.update(shopRef, {
      ownerId: user.uid,
      ownerUid: user.uid,
      merchantUid: user.uid,
      ownerName,
      assignmentStatus: 'assigned',
      activatedAt: nowIso,
      merchantLastLoginAt: nowIso,
      updatedAt: nowIso,
    });

    batch.set(
      doc(db, 'shops', inv.shopId, 'staff', user.uid),
      stripUndefined({
        uid: user.uid,
        email: emailLower,
        name: ownerName,
        role: 'shop_owner',
        permissions: [...FULL_SHOP_OWNER_PERMISSIONS],
        status: 'active',
        createdAt: nowIso,
      })
    );

    batch.set(
      doc(db, 'users', user.uid, 'shopMemberships', inv.shopId),
      stripUndefined({
        shopId: inv.shopId,
        shopName: resolvedShopName,
        shopSlug: resolvedShopSlug,
        role: 'shop_owner',
        joinedAt: nowIso,
      })
    );

    batch.set(
      doc(db, 'shopMembers', `${inv.shopId}_${user.uid}`),
      stripUndefined({
        id: `${inv.shopId}_${user.uid}`,
        shopId: inv.shopId,
        shopName: resolvedShopName,
        shopSlug: resolvedShopSlug,
        uid: user.uid,
        email: emailLower,
        displayName: ownerName,
        role: 'shop_owner',
        permissions: [...FULL_SHOP_OWNER_PERMISSIONS],
        status: 'active',
        assignmentStatus: 'assigned',
        joinedAt: nowIso,
        updatedAt: nowIso,
      })
    );

    batch.update(invDoc.ref, {
      status: 'accepted',
      acceptedAt: nowIso,
      acceptedByUid: user.uid,
      updatedAt: nowIso,
    });

    await batch.commit();
    claimedShopIds.push(inv.shopId);
  }

  if (claimedShopIds.length > 0) {
    await user.getIdToken(true).catch(() => {});
  }

  return { claimedCount: claimedShopIds.length, shopIds: claimedShopIds };
}

export async function migrateAllShopsOwnershipSchemaAdmin(): Promise<{
  totalShops: number;
  updatedShops: number;
  syncedMembers: number;
}> {
  if (!auth.currentUser) {
    throw new Error('Super Admin authentication required.');
  }

  if (!isCloudFunctionsUnavailable()) {
    try {
      const fn = httpsCallable<
        Record<string, never>,
        { totalShops: number; updatedShops: number; syncedMembers: number }
      >(functions, 'migrateShopOwnershipSchemaAdmin');
      const res = await fn({});
      if (res?.data) return res.data;
    } catch (cfErr: any) {
      if (isCloudFunctionReachabilityError(cfErr)) {
        markCloudFunctionsUnavailable();
      } else {
        throw new Error(cfErr?.message || 'Schema migration failed.');
      }
    }
  }

  try {
    const token = await auth.currentUser.getIdToken().catch(() => '');
    const apiRes = await apiFetch('/api/super-admin/shops/migrate-ownership', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const ct = apiRes.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const json = await apiRes.json();
      if (!apiRes.ok) throw new Error(json?.error || 'Schema migration failed.');
      return json;
    }
  } catch (apiErr: any) {
    if (apiErr?.status === 401 || apiErr?.status === 403) {
      throw apiErr;
    }
  }

  const shopsSnap = await getDocs(collection(db, 'shops'));
  const nowIso = new Date().toISOString();
  let updatedShops = 0;
  let syncedMembers = 0;

  for (const sDoc of shopsSnap.docs) {
    const s = sDoc.data() as Shop;
    const ownerUid = String(s.ownerUid || s.merchantUid || s.ownerId || '').trim();
    const merchantEmail = String(s.merchantEmail || s.ownerEmail || '').trim().toLowerCase();
    const shopStatus = s.shopStatus || s.status || 'active';
    const subscriptionStatus = s.subscriptionStatus || s.subscription?.status || 'active';
    const assignmentStatus =
      s.assignmentStatus ||
      (ownerUid ? 'assigned' : merchantEmail ? 'pending_merchant_activation' : 'unassigned');

    await setDoc(
      sDoc.ref,
      stripUndefined({
        shopId: sDoc.id,
        ownerId: ownerUid,
        ownerUid,
        merchantUid: ownerUid,
        ownerEmail: merchantEmail,
        merchantEmail,
        shopStatus,
        subscriptionStatus,
        assignmentStatus,
        updatedAt: nowIso,
      }),
      { merge: true }
    );
    updatedShops += 1;

    if (ownerUid) {
      await setDoc(
        doc(db, 'shopMembers', `${sDoc.id}_${ownerUid}`),
        stripUndefined({
          id: `${sDoc.id}_${ownerUid}`,
          shopId: sDoc.id,
          shopName: s.name || sDoc.id,
          shopSlug: s.slug || sDoc.id,
          uid: ownerUid,
          email: merchantEmail,
          displayName: s.ownerName || merchantEmail.split('@')[0] || 'Merchant',
          role: 'shop_owner',
          permissions: [...FULL_SHOP_OWNER_PERMISSIONS],
          status: 'active',
          assignmentStatus: 'assigned',
          joinedAt: s.createdAt || nowIso,
          updatedAt: nowIso,
        }),
        { merge: true }
      );
      await setDoc(
        doc(db, 'users', ownerUid, 'shopMemberships', sDoc.id),
        stripUndefined({
          shopId: sDoc.id,
          shopName: s.name || sDoc.id,
          shopSlug: s.slug || sDoc.id,
          role: 'shop_owner',
          joinedAt: s.createdAt || nowIso,
        }),
        { merge: true }
      );
      syncedMembers += 1;
    }

    const staffSnap = await getDocs(collection(db, 'shops', sDoc.id, 'staff')).catch(() => null);
    if (staffSnap) {
      for (const st of staffSnap.docs) {
        const stData = st.data() as StaffMember;
        const stUid = stData.uid || st.id;
        await setDoc(
          doc(db, 'shopMembers', `${sDoc.id}_${stUid}`),
          stripUndefined({
            id: `${sDoc.id}_${stUid}`,
            shopId: sDoc.id,
            shopName: s.name || sDoc.id,
            shopSlug: s.slug || sDoc.id,
            uid: stUid,
            email: (stData.email || '').toLowerCase(),
            displayName: stData.name || '',
            role: stData.role,
            permissions: stData.permissions || [],
            status: stData.status || 'active',
            assignmentStatus: 'assigned',
            joinedAt: stData.createdAt || nowIso,
            updatedAt: nowIso,
          }),
          { merge: true }
        );
        syncedMembers += 1;
      }
    }
  }

  await logPlatformActivity(
    'Synced Shop Ownership Schema',
    'settings',
    'shops',
    `Synchronized ${updatedShops} shop(s) and ${syncedMembers} shopMembers records.`
  );

  return {
    totalShops: shopsSnap.size,
    updatedShops,
    syncedMembers,
  };
}
