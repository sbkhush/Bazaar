import { BusinessType, Shop } from '../types';
import { getMainCategoryForBusinessType } from './businessCategories';
import { buildIndustryPublicPath, getIndustryMeta } from './industryConfig';
import { AccountType } from './registration';

export type ResolvedDashboardType =
  | 'retail_pos'
  | 'wholesale_b2b'
  | 'micro_vendor'
  | 'home_seller'
  | 'restaurant_pos'
  | 'service_booking'
  | 'service_jobs'
  | 'clinic_portal'
  | 'gym_portal'
  | 'carwash_queue'
  | 'car_showroom'
  | 'barber_booking'
  | 'dairy_delivery'
  | 'real_estate_crm';

export type ResolvedFrontendType =
  | 'retail_storefront'
  | 'b2b_storefront'
  | 'whatsapp_catalog'
  | 'restaurant_menu'
  | 'service_profile'
  | 'clinic_profile'
  | 'gym_profile'
  | 'carwash_profile'
  | 'car_showroom_profile'
  | 'barber_profile'
  | 'dairy_storefront'
  | 'property_agency';

export interface ResolvedBusinessIdentity {
  mainCategoryId: string;
  subcategoryId: string;
  businessType: BusinessType;
  accountType: AccountType;
  dashboardType: ResolvedDashboardType;
  frontendType: ResolvedFrontendType;
  publicRoute: string;
  enabledModules: string[];
  ownerId: string;
  isLegacyAlias: boolean;
  requiresAdminReview: false;
}

export interface UnresolvedBusinessIdentity {
  rawBusinessType: string;
  mainCategoryId: string;
  subcategoryId: string;
  ownerId: string;
  businessType: null;
  requiresAdminReview: true;
  error: string;
}

export type BusinessResolutionResult =
  | ResolvedBusinessIdentity
  | UnresolvedBusinessIdentity;

export class UnknownBusinessTypeError extends Error {
  public readonly rawBusinessType: string;
  constructor(rawBusinessType: string) {
    super(
      `Unknown business type "${rawBusinessType || '(empty)'}". It cannot be routed automatically and requires Super Admin review.`
    );
    this.name = 'UnknownBusinessTypeError';
    this.rawBusinessType = rawBusinessType;
  }
}

export const CANONICAL_BUSINESS_TYPES: readonly BusinessType[] = [
  'general_store',
  'clothing',
  'cosmetics',
  'electronics',
  'pharmacy',
  'other_retail',
  'wholesaler',
  'distributor',
  'micro_vendor',
  'home_seller',
  'restaurant',
  'service_provider',
  'repair_service',
  'mobile_repair',
  'home_services',
  'gym',
  'clinic',
  'carwash',
  'car_dealer',
  'barber_shop',
  'milk_shop',
  'real_estate',
] as const;

const CANONICAL_SET = new Set<string>(CANONICAL_BUSINESS_TYPES);

/**
 * Backward-compatible legacy alias dictionary for historic records and URLs.
 * Never maps unknown/invalid categories to general_store.
 */
const LEGACY_BUSINESS_TYPE_ALIASES: Record<string, BusinessType> = {
  kiryana: 'general_store',
  grocery: 'general_store',
  general: 'general_store',
  supermarket: 'general_store',
  fashion: 'clothing',
  apparel: 'clothing',
  beauty: 'cosmetics',
  mobile_shop: 'electronics',
  medical_store: 'pharmacy',
  chemist: 'pharmacy',
  wholesale: 'wholesaler',
  mandi: 'wholesaler',
  distribution: 'distributor',
  thelay_walay: 'micro_vendor',
  micro: 'micro_vendor',
  home_based: 'home_seller',
  instagram_seller: 'home_seller',
  cafe: 'restaurant',
  bakery: 'restaurant',
  food: 'restaurant',
  service: 'home_services',
  services: 'home_services',
  home_service: 'home_services',
  home_maintenance: 'home_services',
  plumbing: 'home_services',
  electrical: 'home_services',
  ac_hvac: 'home_services',
  solar: 'home_services',
  carpentry: 'home_services',
  painting: 'home_services',
  cleaning: 'home_services',
  pest_control: 'home_services',
  service_repair: 'repair_service',
  'service-repair': 'repair_service',
  appliance_repair: 'repair_service',
  repair: 'repair_service',
  laptop_repair: 'mobile_repair',
  fitness: 'gym',
  medical: 'clinic',
  doctor: 'clinic',
  hospital: 'clinic',
  car_wash: 'carwash',
  auto_detailing: 'carwash',
  auto_dealer: 'car_dealer',
  car_showroom: 'car_dealer',
  car_dealership: 'car_dealer',
  barber: 'barber_shop',
  salon: 'barber_shop',
  dairy: 'milk_shop',
  milk: 'milk_shop',
  property: 'real_estate',
  property_dealer: 'real_estate',
  real_estate_agency: 'real_estate',
};

function mapAccountType(businessType: BusinessType): AccountType {
  if (businessType === 'restaurant') return 'restaurant_owner';
  if (businessType === 'home_services' || businessType === 'service_provider') {
    return 'service_provider';
  }
  return 'merchant';
}

function mapDashboardAndFrontend(
  businessType: BusinessType,
  subcategoryId?: string
): { dashboardType: ResolvedDashboardType; frontendType: ResolvedFrontendType } {
  const cleanSub = String(subcategoryId || '').trim().toLowerCase();
  if (
    businessType === 'home_services' &&
    (cleanSub === 'appliance_repair' || cleanSub === 'appliance-repair')
  ) {
    return { dashboardType: 'service_jobs', frontendType: 'service_profile' };
  }

  switch (businessType) {
    case 'restaurant':
      return { dashboardType: 'restaurant_pos', frontendType: 'restaurant_menu' };
    case 'home_services':
    case 'service_provider':
      return { dashboardType: 'service_booking', frontendType: 'service_profile' };
    case 'repair_service':
    case 'mobile_repair':
      return { dashboardType: 'service_jobs', frontendType: 'service_profile' };
    case 'clinic':
      return { dashboardType: 'clinic_portal', frontendType: 'clinic_profile' };
    case 'gym':
      return { dashboardType: 'gym_portal', frontendType: 'gym_profile' };
    case 'carwash':
      return { dashboardType: 'carwash_queue', frontendType: 'carwash_profile' };
    case 'car_dealer':
      return { dashboardType: 'car_showroom', frontendType: 'car_showroom_profile' };
    case 'barber_shop':
      return { dashboardType: 'barber_booking', frontendType: 'barber_profile' };
    case 'milk_shop':
      return { dashboardType: 'dairy_delivery', frontendType: 'dairy_storefront' };
    case 'wholesaler':
    case 'distributor':
      return { dashboardType: 'wholesale_b2b', frontendType: 'b2b_storefront' };
    case 'micro_vendor':
      return { dashboardType: 'micro_vendor', frontendType: 'whatsapp_catalog' };
    case 'home_seller':
      return { dashboardType: 'home_seller', frontendType: 'whatsapp_catalog' };
    case 'real_estate':
      return { dashboardType: 'real_estate_crm', frontendType: 'property_agency' };
    case 'general_store':
    case 'clothing':
    case 'cosmetics':
    case 'electronics':
    case 'pharmacy':
    case 'other_retail':
      return { dashboardType: 'retail_pos', frontendType: 'retail_storefront' };
  }
}

/**
 * Central authoritative resolver for business type, account type, dashboard,
 * public storefront route, and enabled modules.
 *
 * STRICT SAFETY: Unknown business types return `requiresAdminReview: true`
 * and NEVER silently fall back to `general_store`.
 */
export function resolveBusinessIdentity(input: {
  businessType?: string | null;
  mainCategoryId?: string | null;
  subcategoryId?: string | null;
  slug?: string | null;
  ownerId?: string | null;
  enabledModules?: string[] | null;
}): BusinessResolutionResult {
  const raw = String(input.businessType || '').trim().toLowerCase();
  const ownerId = String(input.ownerId || '').trim();
  const mainCategoryIdInput = String(input.mainCategoryId || '').trim();
  const subcategoryIdInput = String(input.subcategoryId || '').trim();

  if (!raw) {
    return {
      rawBusinessType: '',
      mainCategoryId: mainCategoryIdInput,
      subcategoryId: subcategoryIdInput,
      ownerId,
      businessType: null,
      requiresAdminReview: true,
      error: 'Business type is missing. Please select a valid category or contact Super Admin.',
    };
  }

  let canonical: BusinessType | null = null;
  let isLegacyAlias = false;

  if (CANONICAL_SET.has(raw)) {
    canonical = raw as BusinessType;
  } else if (Object.prototype.hasOwnProperty.call(LEGACY_BUSINESS_TYPE_ALIASES, raw)) {
    canonical = LEGACY_BUSINESS_TYPE_ALIASES[raw];
    isLegacyAlias = true;
  }

  if (!canonical) {
    return {
      rawBusinessType: raw,
      mainCategoryId: mainCategoryIdInput,
      subcategoryId: subcategoryIdInput,
      ownerId,
      businessType: null,
      requiresAdminReview: true,
      error: `Unknown business type "${raw}". Flagged for Super Admin review — refusing to default to General Store.`,
    };
  }

  const meta = getIndustryMeta(canonical);
  const mainCat = getMainCategoryForBusinessType(canonical);
  const { dashboardType, frontendType } = mapDashboardAndFrontend(canonical, subcategoryIdInput);
  const slug = String(input.slug || '').trim() || 'your-store';
  const publicRoute = buildIndustryPublicPath(slug, canonical);
  const enabledModules =
    Array.isArray(input.enabledModules) && input.enabledModules.length > 0
      ? Array.from(new Set(input.enabledModules))
      : [...meta.enabledModules];

  return {
    mainCategoryId: mainCategoryIdInput || mainCat.id,
    subcategoryId: subcategoryIdInput || canonical,
    businessType: canonical,
    accountType: mapAccountType(canonical),
    dashboardType,
    frontendType,
    publicRoute,
    enabledModules,
    ownerId,
    isLegacyAlias,
    requiresAdminReview: false,
  };
}

export function resolveShopIdentityOrThrow(
  shop: Pick<Shop, 'businessType' | 'mainCategoryId' | 'subcategoryId' | 'slug' | 'ownerId' | 'enabledModules'>
): ResolvedBusinessIdentity {
  const result = resolveBusinessIdentity(shop);
  if (result.requiresAdminReview) {
    throw new UnknownBusinessTypeError(result.rawBusinessType);
  }
  return result;
}
