import {
  BusinessType,
  FreeTrialConfig,
  PlanFeatures,
  Shop,
  SubscriptionPlan,
} from '../types';
import {
  DashboardLayoutMode,
  getIndustryMeta,
  getRequiredPlanFeatureForIndustry,
} from '../config/industryConfig';

export interface EntitlementResult {
  allowed: boolean;
  reason?: 'suspended' | 'expired' | 'plan_locked' | 'quota_exceeded';
  message?: string;
  requiredPlanHint?: string;
}

export function resolveEffectivePlanFeatures(
  plan: SubscriptionPlan,
  freeTrialConfig?: FreeTrialConfig | null,
  isOnTrial = false
): PlanFeatures {
  const base = plan.features;
  if (!isOnTrial || !freeTrialConfig) {
    return {
      ...base,
      wholesaleModule: base.wholesaleModule ?? true,
      serviceJobsModule: base.serviceJobsModule ?? true,
      microVendorModule: base.microVendorModule ?? true,
      homeSellerModule: base.homeSellerModule ?? true,
      restaurantModule: base.restaurantModule ?? true,
      homeServicesModule: base.homeServicesModule ?? true,
    };
  }

  return {
    ...base,
    customBranding: freeTrialConfig.allowCustomBranding,
    pos: freeTrialConfig.allowPos,
    analytics: freeTrialConfig.allowBasicReports,
    gymModule: freeTrialConfig.allowCategoryFeatures,
    clinicModule: freeTrialConfig.allowCategoryFeatures,
    carwashModule: freeTrialConfig.allowCategoryFeatures,
    dealerModule: freeTrialConfig.allowCategoryFeatures,
    barberModule: freeTrialConfig.allowCategoryFeatures,
    milkModule: freeTrialConfig.allowCategoryFeatures,
    wholesaleModule: freeTrialConfig.allowCategoryFeatures,
    serviceJobsModule: freeTrialConfig.allowCategoryFeatures,
    microVendorModule: true,
    homeSellerModule: true,
    restaurantModule: freeTrialConfig.allowCategoryFeatures,
    homeServicesModule: freeTrialConfig.allowCategoryFeatures,
  };
}

export function checkFeatureEntitlement(
  ctx: {
    shop?: Shop | null;
    plan?: SubscriptionPlan | null;
    isSuspended?: boolean;
    isExpired?: boolean;
  },
  featureKey: keyof PlanFeatures
): EntitlementResult {
  if (ctx.isSuspended) {
    return {
      allowed: false,
      reason: 'suspended',
      message: 'This shop workspace is currently suspended. Contact SB Khush Support to restore access.',
    };
  }
  if (ctx.isExpired) {
    return {
      allowed: false,
      reason: 'expired',
      message: 'Your subscription or trial period has expired. Existing records remain preserved—upgrade or renew to resume mutations.',
      requiredPlanHint: 'Renew or upgrade plan',
    };
  }

  const features = ctx.plan?.features;
  if (!features) {
    return { allowed: true };
  }

  if (featureKey === 'restaurantModule' && ctx.shop?.restaurantConfig?.enabled === false) {
    return {
      allowed: false,
      reason: 'plan_locked',
      message: 'The Restaurant module is currently disabled for this workspace by Super Admin.',
      requiredPlanHint: 'Contact SB Khush Support',
    };
  }

  if (featureKey === 'homeServicesModule' && ctx.shop?.homeServicesConfig?.enabled === false) {
    return {
      allowed: false,
      reason: 'plan_locked',
      message: 'The Home & Professional Services module is currently disabled for this workspace by Super Admin.',
      requiredPlanHint: 'Contact SB Khush Support',
    };
  }

  // Backward compatibility: optional vertical module keys default to true unless explicitly disabled
  if (
    (featureKey === 'wholesaleModule' ||
      featureKey === 'serviceJobsModule' ||
      featureKey === 'microVendorModule' ||
      featureKey === 'homeSellerModule' ||
      featureKey === 'restaurantModule' ||
      featureKey === 'homeServicesModule') &&
    features[featureKey] === undefined
  ) {
    return { allowed: true };
  }

  if (!features[featureKey]) {
    return {
      allowed: false,
      reason: 'plan_locked',
      message: `This feature requires a higher plan tier than ${ctx.plan?.name || 'your current plan'}.`,
      requiredPlanHint: 'Business Plan',
    };
  }

  return { allowed: true };
}

export function checkRecordQuota(params: {
  plan?: SubscriptionPlan | null;
  currentCount: number;
  isServiceIndustry?: boolean;
}): EntitlementResult {
  const { plan, currentCount, isServiceIndustry } = params;
  if (!plan) return { allowed: true };
  const limit = isServiceIndustry
    ? plan.maxRecords ?? plan.maxProducts
    : plan.maxProducts;

  if (limit === -1 || limit === undefined) {
    return { allowed: true };
  }

  if (currentCount >= limit) {
    return {
      allowed: false,
      reason: 'quota_exceeded',
      message: `Plan limit reached (${currentCount}/${limit}). Upgrade your subscription to add more entries.`,
      requiredPlanHint: 'Starter / Business Plan',
    };
  }

  return { allowed: true };
}

export function checkIndustryEntitlement(ctx: {
  businessType?: BusinessType | string | null;
  shop?: Shop | null;
  plan?: SubscriptionPlan | null;
  isSuspended?: boolean;
  isExpired?: boolean;
}): EntitlementResult {
  const reqFeature = getRequiredPlanFeatureForIndustry(ctx.businessType);
  if (!reqFeature) {
    if (ctx.isSuspended) {
      return { allowed: false, reason: 'suspended', message: 'Workspace is suspended.' };
    }
    if (ctx.isExpired) {
      return { allowed: false, reason: 'expired', message: 'Subscription expired.' };
    }
    return { allowed: true };
  }
  return checkFeatureEntitlement(ctx, reqFeature);
}

export function getDashboardLayoutMode(businessType?: BusinessType | string | null): DashboardLayoutMode {
  return getIndustryMeta(businessType).dashboardLayout;
}
