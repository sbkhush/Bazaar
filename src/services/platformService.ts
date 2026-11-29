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
import {
  DUPLICATE_CNIC_ERROR_MESSAGE,
  CNIC_AUDIT_BLOCK_MESSAGE,
  isValidCnic,
  maskCnic,
  normalizeCnic,
} from '../utils/cnic';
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
  StaffMember,
} from '../types';
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  DEFAULT_PLATFORM_SETTINGS,
  INITIAL_SETTINGS,
  getDefaultCategoriesForBusinessType,
  sanitizeShopSlug,
  isValidShopSlug,
} from '../data/seedData';
import {
  BusinessType,
  IndustryCategoryConfig,
  SupportTicket,
} from '../types';
import { ALL_INDUSTRY_META, getIndustryGroup } from '../config/industryConfig';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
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
    city:
      overrides?.city ??
      publicSettings?.city ??
      shopData?.city ??
      existingPublic?.city ??
      '',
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
      daysRemaining: 0,
      effectiveStatus: 'unknown' as const,
    };
  }
  const now = new Date();
  const isSuspended = shop.status === 'suspended' || shop.status === 'inactive';
  const expiryTime = shop.subscription?.expiryDate ? new Date(shop.subscription.expiryDate).getTime() : 0;
  const isFreeStarter = shop.subscription?.planId === 'free-starter' && shop.subscription?.status === 'active';
  const graceMs = Math.max(0, gracePeriodDays) * 86400000;

  const pastExpiry = !isFreeStarter && expiryTime > 0 && expiryTime < now.getTime();
  const inGracePeriod = Boolean(pastExpiry && graceMs > 0 && now.getTime() <= expiryTime + graceMs && shop.subscription?.status !== 'expired' && shop.subscription?.status !== 'cancelled');
  const isExpired =
    !isFreeStarter &&
    (shop.subscription?.status === 'expired' ||
      shop.subscription?.status === 'cancelled' ||
      (expiryTime > 0 && now.getTime() > expiryTime + graceMs));

  const daysRemaining = expiryTime > now.getTime() ? Math.ceil((expiryTime - now.getTime()) / 86400000) : 0;

  return {
    isSuspended,
    isExpired,
    inGracePeriod,
    daysRemaining,
    effectiveStatus: isSuspended ? shop.status : isExpired ? 'expired' : shop.subscription?.status || 'active',
  };
}

// ====================================================
// SUBSCRIPTION PLANS & PLATFORM SETTINGS
// ====================================================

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
    return activeOnly ? sorted.filter((p) => p.isActive) : sorted;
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
    await logPlatformActivity('Deleted Plan', 'plan', planId, `Deleted plan ${planId}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `platform_plans/${planId}`);
  }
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

  try {
    const existing = await getPlatformSettings();
    const updatedAt = new Date().toISOString();
    await setDoc(
      doc(db, 'platform_settings', 'general'),
      stripUndefined({ ...normalizedPayload, updatedAt }),
      { merge: true }
    );
    await logPlatformActivity('Updated Platform Settings', 'settings', 'general', 'Updated Super Admin billing & platform info');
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
    const q = query(collection(db, 'shops_public'), where('status', '==', 'active'));
    const snap = await getDocs(q);
    const list: ShopPublic[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as ShopPublic), id: d.id }));
    return list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  } catch {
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
  const q = query(collection(db, 'shops'), where('ownerId', '==', ownerUid));
  const snap = await getDocs(q);
  const shops: Shop[] = [];
  snap.forEach((d) => shops.push({ ...(d.data() as Shop), id: d.id }));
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
  city: string;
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
  const businessType: BusinessType = input.businessType || 'general_store';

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
    city: input.city.trim(),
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
      const freePlan =
        plans.find((p) => p.id === 'free-starter') || DEFAULT_SUBSCRIPTION_PLANS[0];
      const expiryDate = new Date(
        now.getTime() + (freePlan.durationDays || 36500) * 24 * 60 * 60 * 1000
      ).toISOString();
      const ownerEmailLower = payload.ownerEmail.toLowerCase();
      const isServiceIndustry = ['gym', 'clinic', 'carwash', 'car_dealer'].includes(businessType);

      const newShop = stripUndefined<Shop>({
        id: shopId,
        slug: cleanSlug,
        name: payload.shopName,
        businessType,
        ownerId: input.ownerId,
        ownerName: payload.ownerName,
        ownerEmail: ownerEmailLower,
        ownerPhone: payload.ownerPhone,
        city: payload.city,
        address: payload.address,
        cnicHash,
        cnicMasked,
        cnicLast4,
        cnicVerified: true,
        cnicStatus: 'verified',
        cnicUpdatedAt: nowIso,
        logoUrl: '',
        status: 'active',
        subscription: {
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
          primaryColor: '#065f46',
          accentColor: '#d97706',
          heroTitle: `Welcome to ${payload.shopName}`,
          heroSubtitle:
            'Authentic curated essentials delivered across Pakistan with Cash on Delivery & Self-Pickup.',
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
        const bCode = String(batchErr?.code || '').toLowerCase();
        const bMsg = String(batchErr?.message || '').toLowerCase();
        if (
          bCode.includes('permission-denied') ||
          bCode.includes('already-exists') ||
          bMsg.includes('permission') ||
          bMsg.includes('insufficient permissions')
        ) {
          const existingSlug = await getDoc(doc(db, 'shop_slugs', cleanSlug)).catch(() => null);
          if (existingSlug?.exists()) {
            throw new Error('This shop URL slug is already taken.');
          }
          throw new Error(DUPLICATE_CNIC_ERROR_MESSAGE);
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
        permissions: [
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
        ],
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
        logoUrl: '',
        primaryColor: '#065f46',
        accentColor: '#d97706',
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
        codEnabled: true,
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

      const commitStep2 = async () => {
        const batch2 = writeBatch(db);
        batch2.set(doc(db, 'shops_public', shopId), cleanPublicShop);
        batch2.set(doc(db, 'shops', shopId, 'staff', input.ownerId), stripUndefined(ownerStaffPayload));
        batch2.set(doc(db, 'users', input.ownerId, 'shopMemberships', shopId), stripUndefined(membershipPayload));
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
      } catch {
        // Retry Step 2 once in case Firestore propagation lags slightly after Step 1
        await commitStep2();
      }

      registeredShop = newShop;
    } catch (fallbackErr: any) {
      const msg = String(fallbackErr?.message || '');
      if (
        msg === DUPLICATE_CNIC_ERROR_MESSAGE ||
        msg.toLowerCase().includes('slug') ||
        msg.toLowerCase().includes('already taken') ||
        msg.toLowerCase().includes('already associated')
      ) {
        throw fallbackErr;
      }
      throw new Error(
        'Shop registration verification service is temporarily unreachable. Please try again or contact SB Khush Support.'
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
      batch.update(doc(db, 'shops', shopId), { status, updatedAt: now });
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

      tx.update(shopRef, {
        'subscription.expiryDate': nextExpiry,
        'subscription.status': 'active',
        updatedAt: nowIso,
      });
    });
    await logPlatformActivity('Extended Subscription', 'shop', shopId, `Extended shop ${shopId} by ${extraDays} days`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `shops/${shopId}`);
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

export async function deleteShopComplete(shopId: string): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Super Admin authentication required to delete a shop.');
  }
  try {
    const deleteFn = httpsCallable<{ shopId: string }, { ok: boolean }>(
      functions,
      'deleteShopCompleteAdmin'
    );
    await deleteFn({ shopId });
  } catch (err: any) {
    const msg = String(err?.message || '');
    throw new Error(
      msg ||
        'Complete shop deletion requires the deployed Super Admin Cloud Function (deleteShopCompleteAdmin).'
    );
  }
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

export async function getPaymentsByShop(shopId: string): Promise<PlatformPayment[]> {
  try {
    const q = query(collection(db, 'platform_payments'), where('shopId', '==', shopId));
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

      tx.update(shopRef, {
        status: 'active',
        subscription: stripUndefined({
          planId: payment.planId,
          planName: payment.planName,
          status: 'active',
          billingCycle: payment.billingCycle,
          pricePaid: Number(payment.amount || 0),
          startDate: isRenewSamePlan && currentSub?.startDate ? currentSub.startDate : nowIso,
          expiryDate: nextExpiryIso,
          isFreeOverride: false,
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

export interface PlatformAnalyticsSummary {
  totalShops: number;
  activeShops: number;
  inactiveShops: number;
  suspendedShops: number;
  freeShops: number;
  paidShops: number;
  trialShops: number;
  expiredSubscriptions: number;
  pendingPaymentsCount: number;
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
  industryBreakdown: { id: BusinessType; label: string; count: number }[];
  monthlyRegistrationsChart: { label: string; count: number }[];
  planBreakdown: { planName: string; count: number }[];
}

export async function getPlatformAnalytics(): Promise<PlatformAnalyticsSummary> {
  const [shops, payments, plans] = await Promise.all([
    getAllShopsAdmin(),
    getAllPlatformPayments(),
    getSubscriptionPlans(),
  ]);

  const now = new Date();
  const thisMonthPrefix = now.toISOString().slice(0, 7);
  const planMap = new Map(plans.map((p) => [p.id, p]));

  let activeShops = 0;
  let inactiveShops = 0;
  let suspendedShops = 0;
  let freeShops = 0;
  let paidShops = 0;
  let trialShops = 0;
  let expiredSubscriptions = 0;
  let monthlyRecurringRevenue = 0;
  let shopsRegisteredThisMonth = 0;
  let totalProductsAcrossShops = 0;
  let totalOrdersAcrossShops = 0;
  let totalRetailShops = 0;
  let totalGyms = 0;
  let totalClinics = 0;
  let totalCarWashes = 0;
  let totalCarDealers = 0;
  const uniqueOwners = new Set<string>();
  const planCounts = new Map<string, number>();
  const industryCounts = new Map<BusinessType, number>();

  for (const s of shops) {
    if (s.ownerId) uniqueOwners.add(s.ownerId);
    if (s.status === 'active') activeShops++;
    else if (s.status === 'suspended') suspendedShops++;
    else inactiveShops++;

    const bType = (s.businessType || 'general_store') as BusinessType;
    industryCounts.set(bType, (industryCounts.get(bType) || 0) + 1);
    const group = getIndustryGroup(bType);
    if (group === 'gym') totalGyms++;
    else if (group === 'clinic') totalClinics++;
    else if (group === 'carwash') totalCarWashes++;
    else if (group === 'car_dealer') totalCarDealers++;
    else totalRetailShops++;

    const sub = s.subscription;
    const plan = planMap.get(sub?.planId || '');
    const { isExpired } = getShopSubscriptionStatus(s);

    if (isExpired) expiredSubscriptions++;
    if (sub?.status === 'trial') trialShops++;

    if (!plan || plan.monthlyPrice === 0 || sub?.isFreeOverride) {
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

  const approvedPayments = payments.filter((p) => p.status === 'approved');
  const pendingPaymentsCount = payments.filter((p) => p.status === 'pending').length;
  const totalSubscriptionRevenue = approvedPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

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
    count: industryCounts.get(m.id) || 0,
  }));

  return {
    totalShops: shops.length,
    activeShops,
    inactiveShops,
    suspendedShops,
    freeShops,
    paidShops,
    trialShops,
    expiredSubscriptions,
    pendingPaymentsCount,
    totalSubscriptionRevenue,
    monthlyRecurringRevenue,
    shopsRegisteredThisMonth,
    totalProductsAcrossShops,
    totalOrdersAcrossShops,
    totalRegisteredOwners: uniqueOwners.size,
    totalRetailShops,
    totalGyms,
    totalClinics,
    totalCarWashes,
    totalCarDealers,
    industryBreakdown,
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
    const colRef = collection(db, 'support_tickets');
    const q = uid
      ? query(colRef, where('shopId', '==', shopId), where('userId', '==', uid))
      : query(colRef, where('shopId', '==', shopId));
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
