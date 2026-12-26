import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DIRECTORY_CATEGORIES,
  LEGACY_TO_UNIFIED_MAPPING,
  getLifecycleStatusLabel,
  isDirectoryListingPubliclyVisible,
  isFeaturedListingActive,
  resolveBusinessTypeForDirectorySubcategory,
  resolveDirectoryCategory,
} from '../src/config/directoryCategories';
import {
  canDeleteDirectoryCategory,
  filterAndSortDirectoryListings,
  mergeDirectoryListings,
  projectServiceProviderToDirectoryListing,
  projectShopPublicToDirectoryListing,
} from '../src/services/unifiedDirectoryService';

const read = (relPath: string) =>
  fs.readFileSync(path.join(process.cwd(), relPath), 'utf8');

describe('SB Khush Unified Business Directory & Security Upgrade', () => {
  it('defines the 8 centralized parent categories with unique IDs and active subcategories', () => {
    const ids = DEFAULT_DIRECTORY_CATEGORIES.map((c) => c.id);
    expect(ids).toEqual([
      'retail_shopping',
      'food_restaurants',
      'home_professional_services',
      'automotive',
      'property_real_estate',
      'health_beauty',
      'technology_repair',
      'other_businesses',
    ]);
    expect(new Set(ids).size).toBe(8);
    for (const parent of DEFAULT_DIRECTORY_CATEGORIES) {
      expect(parent.subcategories.length).toBeGreaterThan(0);
    }
    expect(LEGACY_TO_UNIFIED_MAPPING.length).toBeGreaterThanOrEqual(20);
  });

  it('merges legacy aliases cleanly and flags unknown categories for admin review instead of guessing general_store', () => {
    expect(resolveDirectoryCategory('home_services', null, 'home-cleaning').subcategoryId).toBe('cleaning');
    expect(resolveDirectoryCategory('home_services', null, 'deep-cleaning').subcategoryId).toBe('cleaning');
    expect(resolveDirectoryCategory('home_services', null, 'ac-technician').subcategoryId).toBe('ac_hvac');
    expect(resolveDirectoryCategory('wholesaler').subcategoryId).toBe('wholesale_distribution');
    expect(resolveDirectoryCategory('distributor').subcategoryId).toBe('wholesale_distribution');
    expect(resolveDirectoryCategory('pharmacy').mainCategoryId).toBe('health_beauty');
    expect(resolveDirectoryCategory('mobile_repair').mainCategoryId).toBe('technology_repair');

    const unknown = resolveDirectoryCategory('mystery_legacy_vertical');
    expect(unknown.mainCategoryId).toBe('unmapped');
    expect(unknown.needsAdminReview).toBe(true);
    expect(unknown.mainCategoryId).not.toBe('retail_shopping');
  });

  it('routes unified signup subcategories to the matching BusinessType', () => {
    expect(resolveBusinessTypeForDirectorySubcategory('grocery_kiryana')).toBe('general_store');
    expect(resolveBusinessTypeForDirectorySubcategory('restaurants')).toBe('restaurant');
    expect(resolveBusinessTypeForDirectorySubcategory('property_dealers')).toBe('real_estate');
    expect(resolveBusinessTypeForDirectorySubcategory('plumbing')).toBe('home_services');
    expect(resolveBusinessTypeForDirectorySubcategory('car_mechanics')).toBe('repair_service');
    expect(resolveBusinessTypeForDirectorySubcategory('denting_painting')).toBe('repair_service');
    expect(resolveBusinessTypeForDirectorySubcategory('auto_electricians')).toBe('repair_service');
    expect(resolveBusinessTypeForDirectorySubcategory('auto_parts')).toBe('other_retail');
    expect(resolveBusinessTypeForDirectorySubcategory('salons')).toBe('barber_shop');
    expect(resolveBusinessTypeForDirectorySubcategory('car_dealers')).toBe('car_dealer');
    expect(resolveBusinessTypeForDirectorySubcategory('mobile_repair')).toBe('mobile_repair');
  });

  it('enforces listing lifecycle visibility and blocks unpublished statuses', () => {
    const blocked = ['draft', 'submitted', 'pending_review', 'rejected', 'suspended', 'archived'] as const;
    for (const st of blocked) {
      expect(isDirectoryListingPubliclyVisible({ shopStatus: 'active', directoryStatus: st })).toBe(false);
    }
    expect(isDirectoryListingPubliclyVisible({ shopStatus: 'suspended', directoryStatus: 'published' })).toBe(false);
    expect(isDirectoryListingPubliclyVisible({ shopStatus: 'active', directoryStatus: 'approved' })).toBe(true);
    expect(isDirectoryListingPubliclyVisible({ shopStatus: 'active', directoryStatus: 'published' })).toBe(true);
    expect(getLifecycleStatusLabel('pending_review')).toBe('Pending Review');
  });

  it('evaluates Featured start and expiry timestamps strictly', () => {
    const now = Date.parse('2026-06-15T12:00:00.000Z');
    expect(
      isFeaturedListingActive(
        {
          isFeatured: true,
          featuredStartAt: '2026-06-01T00:00:00.000Z',
          featuredEndAt: '2026-06-30T23:59:59.000Z',
        },
        now
      )
    ).toBe(true);
    expect(
      isFeaturedListingActive(
        {
          isFeatured: true,
          featuredStartAt: '2026-07-01T00:00:00.000Z',
          featuredEndAt: '2026-07-31T23:59:59.000Z',
        },
        now
      )
    ).toBe(false);
    expect(
      isFeaturedListingActive(
        {
          isFeatured: true,
          featuredStartAt: '2026-05-01T00:00:00.000Z',
          featuredEndAt: '2026-06-10T23:59:59.000Z',
        },
        now
      )
    ).toBe(false);
    expect(isFeaturedListingActive({ isFeatured: false }, now)).toBe(false);
  });

  it('projects, sanitizes URLs, deduplicates, filters and sorts unified directory listings', () => {
    const shopDoc = projectShopPublicToDirectoryListing({
      id: 'lahore-kiryana',
      slug: 'lahore-kiryana',
      name: 'Al-Noor Kiryana Mart',
      businessType: 'general_store',
      city: 'Lahore',
      area: 'Gulberg',
      status: 'active',
      logoUrl: 'javascript:alert(1)',
      coverImageUrl: 'data:text/html,<script>alert(1)</script>',
      isFeatured: true,
      featuredPriority: 50,
      isVerified: true,
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    expect(shopDoc.logoUrl).toBeUndefined();
    expect(shopDoc.coverImageUrl).toBeUndefined();
    expect(shopDoc.mainCategoryId).toBe('retail_shopping');
    expect(shopDoc.directoryStatus).toBe('published'); // backward-compatible legacy active shop

    const pendingShop = projectShopPublicToDirectoryListing({
      id: 'new-shop',
      slug: 'new-shop',
      name: 'Pending New Shop',
      businessType: 'clothing',
      city: 'Karachi',
      status: 'active',
      directoryStatus: 'pending_review',
    });
    expect(pendingShop.directoryStatus).toBe('pending_review');

    const serviceProviderDoc = projectServiceProviderToDirectoryListing({
      id: 'sp-1',
      shopId: 'sp-1',
      slug: 'master-plumber',
      businessName: 'Master Plumber Services',
      categoryIds: ['plumber'],
      city: 'Islamabad',
      area: 'F-10',
      publicPhone: '03001234567',
      isActive: true,
      verificationStatus: 'approved',
      isFeatured: false,
      createdAt: '2026-03-01T00:00:00.000Z',
    } as any);
    expect(serviceProviderDoc.mainCategoryId).toBe('home_professional_services');
    expect(serviceProviderDoc.subcategoryId).toBe('plumbing');
    expect(serviceProviderDoc.publicWhatsApp).toBe('https://wa.me/923001234567');

    // Duplicate merge keeps Featured & Verified flags
    const dupService = projectServiceProviderToDirectoryListing({
      id: 'lahore-kiryana',
      shopId: 'lahore-kiryana',
      slug: 'lahore-kiryana',
      businessName: 'Al-Noor Kiryana Mart',
      categoryIds: ['grocery'],
      city: 'Lahore',
      isActive: true,
      verificationStatus: 'approved',
      isFeatured: false,
    } as any);

    const merged = mergeDirectoryListings([shopDoc, pendingShop], [serviceProviderDoc, dupService]);
    expect(merged.length).toBe(3);
    const mergedKiryana = merged.find((m) => m.shopId === 'lahore-kiryana');
    expect(mergedKiryana?.isFeatured).toBe(true);
    expect(mergedKiryana?.isVerified).toBe(true);

    const publicOnly = filterAndSortDirectoryListings(merged);
    expect(publicOnly.map((m) => m.shopId)).toEqual(['lahore-kiryana', 'sp-1']);

    const lahoreFeatured = filterAndSortDirectoryListings(merged, {
      city: 'Lahore',
      featuredOnly: true,
      search: 'gulberg',
    });
    expect(lahoreFeatured.length).toBe(1);
    expect(lahoreFeatured[0].shopId).toBe('lahore-kiryana');
  });

  it('blocks deleting categories that have dependent business listings', () => {
    const blocked = canDeleteDirectoryCategory(4);
    expect(blocked.allowed).toBe(false);
    expect(blocked.reason).toContain('4 business record(s)');

    const allowed = canDeleteDirectoryCategory(0);
    expect(allowed.allowed).toBe(true);
  });

  it('hardens firestore.rules for directory lifecycle, Featured fields, serviceListings anti-spoofing, and immutable audit logs', () => {
    const rules = read('firestore.rules');
    expect(rules).toContain("'directoryStatus'");
    expect(rules).toContain("'featuredStartAt'");
    expect(rules).toContain("'featuredEndAt'");
    expect(rules).toContain("'featuredPriority'");
    expect(rules).toContain("'featuredSections'");
    expect(rules).toContain("'isVerified'");
    expect(rules).toContain('validSvcParent');
    expect(rules).toContain('match /directoryCategories/{categoryId}');
    expect(rules).toContain('match /directoryReports/{reportId}');
    expect(rules).toContain('match /directoryAuditLogs/{logId}');
    expect(rules).toContain('allow update, delete: if false;');
  });

  it('wires /services to UnifiedBusinessDirectoryPage, /super-admin/directory to SuperAdminDirectoryPage, and removes innerHTML in main.tsx', () => {
    const appSrc = read('src/App.tsx');
    expect(appSrc).toContain('UnifiedBusinessDirectoryPage');
    expect(appSrc).toContain('SuperAdminDirectoryPage');
    expect(appSrc).toContain('<Route path="directory" element={<SuperAdminDirectoryPage />} />');

    const mainSrc = read('src/main.tsx');
    expect(mainSrc).not.toContain('innerHTML');
    expect(mainSrc).toContain('textContent');

    const indexes = JSON.parse(read('firestore.indexes.json'));
    const groups = new Set(indexes.indexes.map((i: any) => i.collectionGroup));
    expect(groups.has('shops_public')).toBe(true);
    expect(groups.has('directoryCategories')).toBe(true);
    expect(groups.has('directoryReports')).toBe(true);
    expect(groups.has('directoryAuditLogs')).toBe(true);
  });
});
