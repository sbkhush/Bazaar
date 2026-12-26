import { BillingCycle, SubscriptionPlan } from '../types';
import { APPROVED_PUBLIC_PLAN_PRICES } from '../config/pricing';

/**
 * Unapproved legacy default prices that MUST NOT be published as confirmed
 * official subscription pricing in public UI, SEO metadata, or JSON-LD.
 */
const UNAPPROVED_LEGACY_PRICES = new Set([799, 1499, 2499, 7990, 14990, 24990]);

export const PUBLIC_PRICING_FALLBACK_LABEL = 'Contact Us for Pricing';
export const PUBLIC_PRICING_COMING_SOON_LABEL = 'Pricing information coming soon';

export function isApprovedPublicPlanPrice(price: number | undefined | null): boolean {
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) return false;
  const rounded = Math.round(price);
  if (UNAPPROVED_LEGACY_PRICES.has(rounded)) return false;
  if (APPROVED_PUBLIC_PLAN_PRICES.has(rounded)) return true;
  return rounded > 0;
}

export function sanitizePublicPlanDescription(description: string | undefined): string {
  if (!description) return '';
  return description
    .replace(/\b14[-\s]?day\b/gi, '90-day')
    .replace(/\(Rs\.\s*0,\s*one per verified CNIC\)/gi, '')
    .replace(/\bone per verified CNIC\b/gi, '')
    .replace(/\bRs\.\s*(?:799|1,?499|2,?499)(?:\/mo|\/month)?\b/gi, PUBLIC_PRICING_FALLBACK_LABEL)
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function formatPublicPlanPriceLabel(
  plan: SubscriptionPlan,
  billingCycle: BillingCycle
): { main: string; sub: string; isApproved: boolean } {
  const price = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
  if (plan.id === 'free-trial' || plan.slug === 'free-trial') {
    const days = Number(plan.durationDays) > 0 ? Number(plan.durationDays) : 90;
    return {
      main: 'PKR 0',
      sub: `${days}-day Free Trial • ${plan.maxProducts} products, ${plan.maxStaff} user, ${plan.maxStorageMB} MB`,
      isApproved: true,
    };
  }
  if (price === 0) {
    return {
      main: 'PKR 0',
      sub: 'Free Starter Plan',
      isApproved: true,
    };
  }
  if (!isApprovedPublicPlanPrice(price)) {
    return {
      main: PUBLIC_PRICING_FALLBACK_LABEL,
      sub: PUBLIC_PRICING_COMING_SOON_LABEL,
      isApproved: false,
    };
  }
  return {
    main: `Rs. ${price.toLocaleString('en-PK')}`,
    sub: billingCycle === 'yearly' ? 'PKR /year (billed annually)' : 'PKR /month (monthly billing)',
    isApproved: true,
  };
}
