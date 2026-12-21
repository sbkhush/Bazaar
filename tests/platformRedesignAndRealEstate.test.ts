import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  MAIN_BUSINESS_CATEGORIES,
  getMainCategoryForBusinessType,
  searchMainBusinessCategories,
} from '../src/config/businessCategories';
import { BUSINESS_TYPE_OPTIONS } from '../src/data/seedData';
import {
  calculateDealCommission,
  isPropertyPubliclyVisible,
  toPublicRealEstateProperty,
} from '../src/services/realEstateService';
import {
  formatPublicPlanPriceLabel,
  isApprovedPublicPlanPrice,
  sanitizePublicPlanDescription,
} from '../src/utils/pricingDisplay';
import { getOnboardingTasksForBusinessType } from '../src/config/onboardingChecklist';
import { isKnownAppRoute, isNoIndexPath } from '../src/utils/seoRoutes';
import { FEATURE_FLAGS } from '../src/config/featureFlags';
import { RealEstateProperty, SubscriptionPlan } from '../src/types';

describe('6-Category Business Type Redesign', () => {
  it('defines the exact 6 main categories requested', () => {
    expect(MAIN_BUSINESS_CATEGORIES.map((c) => c.name)).toEqual([
      'Retail & Shopping',
      'Food & Hospitality',
      'Property & Real Estate',
      'Home & Professional Services',
      'Health & Fitness',
      'Automotive',
    ]);
  });

  it('maps every BusinessType option exactly once with zero duplicates or omissions', () => {
    const mapped = MAIN_BUSINESS_CATEGORIES.flatMap((c) => c.businessTypes);
    const uniqueMapped = new Set(mapped);
    expect(uniqueMapped.size).toBe(mapped.length);
    expect(uniqueMapped.size).toBe(BUSINESS_TYPE_OPTIONS.length);

    for (const opt of BUSINESS_TYPE_OPTIONS) {
      expect(uniqueMapped.has(opt.value)).toBe(true);
      expect(getMainCategoryForBusinessType(opt.value).businessTypes).toContain(opt.value);
    }
  });

  it('supports case-insensitive partial search across categories and subcategories', () => {
    const propertyHits = searchMainBusinessCategories('real est', BUSINESS_TYPE_OPTIONS);
    expect(propertyHits).toHaveLength(1);
    expect(propertyHits[0].category.id).toBe('property_real_estate');

    const restaurantHits = searchMainBusinessCategories('dine', BUSINESS_TYPE_OPTIONS);
    expect(restaurantHits.some((r) => r.matchingOptions.some((o) => o.value === 'restaurant'))).toBe(true);

    const empty = searchMainBusinessCategories('zzznonexistentxyz', BUSINESS_TYPE_OPTIONS);
    expect(empty).toHaveLength(0);
  });
});

describe('Pricing, Trial Duration & CNIC Public Compliance Audit', () => {
  it('flags unapproved legacy prices and falls back to Contact Us for Pricing', () => {
    expect(isApprovedPublicPlanPrice(799)).toBe(false);
    expect(isApprovedPublicPlanPrice(1499)).toBe(false);
    expect(isApprovedPublicPlanPrice(2499)).toBe(false);
    expect(isApprovedPublicPlanPrice(0)).toBe(true);

    const mockStarter = {
      id: 'starter',
      slug: 'starter',
      name: 'Starter Plan',
      monthlyPrice: 799,
      yearlyPrice: 7990,
    } as SubscriptionPlan;
    const label = formatPublicPlanPriceLabel(mockStarter, 'monthly');
    expect(label.main).toBe('Contact Us for Pricing');
    expect(label.isApproved).toBe(false);

    expect(sanitizePublicPlanDescription('14-day trial (Rs. 0, one per verified CNIC)')).not.toMatch(/14[-\s]?day|CNIC/i);
  });

  it('contains zero unapproved prices or 14-day/CNIC claims in index.html and public SEO data files', () => {
    const filesToCheck = [
      'index.html',
      'src/data/seoMultilingualData.ts',
      'src/data/seoSolutionsData.ts',
      'src/data/seoCitiesData.ts',
      'src/data/seoCategoryLocationData.ts',
      'src/data/seoGuidesData.ts',
      'src/data/pakistanHierarchy.ts',
      'src/utils/seoStaticHtml.ts',
      'src/utils/publicMarkdown.ts',
      'src/components/common/PlanFeatureGate.tsx',
    ];
    for (const rel of filesToCheck) {
      const content = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
      expect(content, `${rel} contains unapproved price/trial/CNIC claim`).not.toMatch(
        /\b799\b|1,?499|2,?499|14[-\s]?day|14\s*دن|per verified CNIC/i
      );
    }
  });
});

describe('Real Estate Module Domain & Privacy Isolation', () => {
  const sampleProp: RealEstateProperty = {
    id: 'prop-1',
    shopId: 'agency-1',
    agencySlug: 'lahore-estates',
    agencyName: 'Lahore Estates',
    title: '10 Marla House in DHA Phase 6',
    description: 'Brand new modern house.',
    category: 'house',
    purpose: 'sale',
    price: 45000000,
    currency: 'PKR',
    city: 'Lahore',
    area: 'DHA Phase 6',
    address: 'Street 12, Sector K',
    areaValue: 10,
    areaUnit: 'marla',
    bedrooms: 5,
    bathrooms: 6,
    images: [],
    amenities: ['Electricity', 'Gas'],
    status: 'pending_approval',
    moderationStatus: 'pending',
    privateOwnerName: 'Secret Owner',
    privateOwnerPhone: '03009998887',
    privateCommissionPercent: 2.5,
    privateInternalNotes: 'Seller will accept 4.35 Cr',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  it('keeps unapproved listings strictly private', () => {
    expect(isPropertyPubliclyVisible(sampleProp)).toBe(false);
    expect(isPropertyPubliclyVisible({ status: 'published', moderationStatus: 'pending' })).toBe(false);
    expect(isPropertyPubliclyVisible({ status: 'draft', moderationStatus: 'approved' })).toBe(false);
    expect(isPropertyPubliclyVisible({ status: 'published', moderationStatus: 'approved' })).toBe(true);
  });

  it('strips all private owner, commission, and internal fields from public projections', () => {
    const pub = toPublicRealEstateProperty({ ...sampleProp, status: 'published', moderationStatus: 'approved' }, true) as Record<string, any>;
    expect(pub.privateOwnerName).toBeUndefined();
    expect(pub.privateOwnerPhone).toBeUndefined();
    expect(pub.privateCommissionPercent).toBeUndefined();
    expect(pub.privateInternalNotes).toBeUndefined();
    expect(pub.address).toBeUndefined();
    expect(pub.agencyVerified).toBe(true);
  });

  it('calculates brokerage commission and agent share accurately', () => {
    const result = calculateDealCommission(50000000, 2, 30);
    expect(result.commissionAmount).toBe(1000000);
    expect(result.agentShareAmount).toBe(300000);
  });
});

describe('Onboarding Checklist & Public SEO Routes', () => {
  it('provides tailored setup tasks for Real Estate, Restaurant, Home Services, and Retail', () => {
    expect(getOnboardingTasksForBusinessType('real_estate').some((t) => t.id === 'first_property')).toBe(true);
    expect(getOnboardingTasksForBusinessType('restaurant').some((t) => t.id === 'tables_qr')).toBe(true);
    expect(getOnboardingTasksForBusinessType('home_services').some((t) => t.id === 'hs_services')).toBe(true);
    expect(getOnboardingTasksForBusinessType('general_store').some((t) => t.id === 'first_product')).toBe(true);
  });

  it('recognizes /properties, /property/:id, and /agency/:slug and gates indexability by feature flag', () => {
    expect(isKnownAppRoute('/properties')).toBe(true);
    expect(isKnownAppRoute('/property/prop-123')).toBe(true);
    expect(isKnownAppRoute('/agency/lahore-estates')).toBe(true);
    const expectedNoIndex = !FEATURE_FLAGS.REAL_ESTATE_ENABLED;
    expect(isNoIndexPath('/properties')).toBe(expectedNoIndex);
    expect(isNoIndexPath('/property/prop-123')).toBe(expectedNoIndex);
    expect(isNoIndexPath('/agency/lahore-estates')).toBe(expectedNoIndex);
  });
});
