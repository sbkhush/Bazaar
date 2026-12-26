import { FreeTrialConfig, SubscriptionPlan } from '../types';

/**
 * Single authoritative source of truth for SB Khush public pricing and limits.
 * Approved public plans:
 * - Free Trial: 90 days, 100 products, 1 team member, 1000 MB storage
 * - Growth Business: Rs. 1,000/month, 250 products, 5 team members, 500 MB storage
 * - Enterprise Pro: Rs. 2,500/month, 2500 products, 20 team members, 2048 MB storage
 */
export const AUTHORITATIVE_FREE_TRIAL_CONFIG: FreeTrialConfig = {
  enabled: true,
  planId: 'free-trial',
  planName: 'Free Trial',
  durationDays: 90,
  maxProducts: 100,
  maxRecords: 100,
  maxStorageMB: 1000,
  maxStaff: 1,
  allowImageUploads: true,
  allowCategoryFeatures: true,
  allowCustomerManagement: true,
  allowBasicReports: true,
  allowPos: true,
  allowCustomBranding: true,
};

export const AUTHORITATIVE_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'free-trial',
    name: 'Free Trial',
    slug: 'free-trial',
    description:
      '90-day full onboarding trial in PKR with storefront, POS billing, inventory, Khata & industry tools. Up to 100 products, 1 team member, and 1000 MB storage.',
    monthlyPrice: 0,
    yearlyPrice: 0,
    durationDays: 90,
    maxProducts: 100,
    maxRecords: 100,
    maxStorageMB: 1000,
    maxStaff: 1,
    features: {
      customBranding: true,
      coupons: true,
      banners: true,
      analytics: true,
      selfPickup: true,
      buyingGuide: false,
      staffAccounts: false,
      customPages: true,
      pos: true,
      barcode: true,
      suppliersPurchases: true,
      khata: true,
      advancedInventory: true,
      advancedReports: false,
      prioritySupport: false,
      gymModule: true,
      clinicModule: true,
      carwashModule: true,
      dealerModule: true,
      barberModule: true,
      milkModule: true,
      wholesaleModule: true,
      serviceJobsModule: true,
      microVendorModule: true,
      homeSellerModule: true,
      restaurantModule: true,
      homeServicesModule: true,
      qrAttendance: true,
      automatedReminders: true,
    },
    isActive: true,
    isPopular: false,
    order: 0,
  },
  {
    id: 'growth-business',
    name: 'Growth Business',
    slug: 'growth-business',
    description:
      'Monthly business plan in PKR for growing shops and service providers. Includes POS, inventory, Khata, QR ordering, 250 products, 5 team members, and 500 MB storage.',
    monthlyPrice: 1000,
    yearlyPrice: 12000,
    durationDays: 30,
    maxProducts: 250,
    maxRecords: 250,
    maxStorageMB: 500,
    maxStaff: 5,
    features: {
      customBranding: true,
      coupons: true,
      banners: true,
      analytics: true,
      selfPickup: true,
      buyingGuide: true,
      staffAccounts: true,
      customPages: true,
      pos: true,
      barcode: true,
      suppliersPurchases: true,
      khata: true,
      advancedInventory: true,
      advancedReports: true,
      prioritySupport: false,
      gymModule: true,
      clinicModule: true,
      carwashModule: true,
      dealerModule: true,
      barberModule: true,
      milkModule: true,
      wholesaleModule: true,
      serviceJobsModule: true,
      microVendorModule: true,
      homeSellerModule: true,
      restaurantModule: true,
      homeServicesModule: true,
      qrAttendance: true,
      automatedReminders: true,
    },
    isActive: true,
    isPopular: true,
    order: 1,
  },
  {
    id: 'enterprise-pro',
    name: 'Enterprise Pro',
    slug: 'enterprise-pro',
    description:
      'High-capacity monthly plan in PKR for multi-staff operations. Includes up to 2,500 products, 20 team members, 2,048 MB storage, COGS reports, and priority support.',
    monthlyPrice: 2500,
    yearlyPrice: 30000,
    durationDays: 30,
    maxProducts: 2500,
    maxRecords: 2500,
    maxStorageMB: 2048,
    maxStaff: 20,
    features: {
      customBranding: true,
      coupons: true,
      banners: true,
      analytics: true,
      selfPickup: true,
      buyingGuide: true,
      staffAccounts: true,
      customPages: true,
      pos: true,
      barcode: true,
      suppliersPurchases: true,
      khata: true,
      advancedInventory: true,
      advancedReports: true,
      prioritySupport: true,
      gymModule: true,
      clinicModule: true,
      carwashModule: true,
      dealerModule: true,
      barberModule: true,
      milkModule: true,
      wholesaleModule: true,
      serviceJobsModule: true,
      microVendorModule: true,
      homeSellerModule: true,
      restaurantModule: true,
      homeServicesModule: true,
      qrAttendance: true,
      automatedReminders: true,
    },
    isActive: true,
    isPopular: false,
    order: 2,
  },
];

export const APPROVED_PUBLIC_PLAN_PRICES = new Set<number>([0, 1000, 2500, 12000, 30000]);

/**
 * Backward-compatible alias map for shops created before plan standardization.
 * Never exposes legacy unapproved prices in public UI.
 */
export const LEGACY_PLAN_ID_MAP: Record<string, 'free-trial' | 'growth-business' | 'enterprise-pro'> = {
  'free-trial': 'free-trial',
  'free-starter': 'free-trial',
  starter: 'growth-business',
  business: 'growth-business',
  'growth-business': 'growth-business',
  professional: 'enterprise-pro',
  'enterprise-pro': 'enterprise-pro',
};

export function resolveAuthoritativePlan(
  planId: string | null | undefined,
  livePlans?: SubscriptionPlan[] | null
): SubscriptionPlan {
  const cleanId = String(planId || 'free-trial').trim().toLowerCase();
  if (Array.isArray(livePlans) && livePlans.length > 0) {
    const exactLive = livePlans.find(
      (p) => p.id.toLowerCase() === cleanId || p.slug.toLowerCase() === cleanId
    );
    if (exactLive) return exactLive;
  }
  const canonicalId = LEGACY_PLAN_ID_MAP[cleanId] || 'free-trial';
  return (
    AUTHORITATIVE_SUBSCRIPTION_PLANS.find((p) => p.id === canonicalId) ||
    AUTHORITATIVE_SUBSCRIPTION_PLANS[0]
  );
}

export type ResourceLimitKind = 'products' | 'staff' | 'storageMB';

export function checkPlanResourceLimit(params: {
  plan: SubscriptionPlan | null | undefined;
  resource: ResourceLimitKind;
  currentUsage: number;
  increment?: number;
}): { allowed: boolean; limit: number; projectedUsage: number; message?: string } {
  const plan = params.plan || AUTHORITATIVE_SUBSCRIPTION_PLANS[0];
  const inc = Math.max(0, Number(params.increment ?? 1));
  const current = Math.max(0, Number(params.currentUsage || 0));
  const projectedUsage = current + inc;

  const limit =
    params.resource === 'products'
      ? plan.maxProducts
      : params.resource === 'staff'
        ? plan.maxStaff
        : plan.maxStorageMB;

  if (limit === -1 || !Number.isFinite(limit)) {
    return { allowed: true, limit: -1, projectedUsage };
  }

  if (projectedUsage > limit) {
    const label =
      params.resource === 'products'
        ? 'products'
        : params.resource === 'staff'
          ? 'team members'
          : 'MB storage';
    return {
      allowed: false,
      limit,
      projectedUsage,
      message: `${plan.name} limit reached (${current}/${limit} ${label}). Upgrade your plan to continue.`,
    };
  }

  return { allowed: true, limit, projectedUsage };
}

export const PRICING_COMPARISON_ROWS: Array<{
  label: string;
  key: string;
  getValue: (plan: SubscriptionPlan) => string | boolean;
}> = [
  {
    label: 'Duration / Billing',
    key: 'billing',
    getValue: (p) => (p.id === 'free-trial' ? `${p.durationDays} days trial` : 'Monthly (PKR)'),
  },
  {
    label: 'Products / Catalog Limit',
    key: 'products',
    getValue: (p) => (p.maxProducts === -1 ? 'Unlimited' : `${p.maxProducts.toLocaleString('en-PK')}`),
  },
  {
    label: 'Team Members',
    key: 'staff',
    getValue: (p) => `${p.maxStaff}`,
  },
  {
    label: 'Media Storage',
    key: 'storage',
    getValue: (p) => `${p.maxStorageMB.toLocaleString('en-PK')} MB`,
  },
  {
    label: 'POS Billing & Barcode',
    key: 'pos',
    getValue: (p) => Boolean(p.features?.pos),
  },
  {
    label: 'Customer Khata / Udhaar',
    key: 'khata',
    getValue: (p) => Boolean(p.features?.khata),
  },
  {
    label: 'Suppliers & Purchases',
    key: 'suppliers',
    getValue: (p) => Boolean(p.features?.suppliersPurchases),
  },
  {
    label: 'Advanced COGS & Profit Reports',
    key: 'reports',
    getValue: (p) => Boolean(p.features?.advancedReports),
  },
  {
    label: 'Staff Role Accounts (RBAC)',
    key: 'rbac',
    getValue: (p) => Boolean(p.features?.staffAccounts),
  },
  {
    label: 'Priority Support',
    key: 'support',
    getValue: (p) => Boolean(p.features?.prioritySupport),
  },
];
