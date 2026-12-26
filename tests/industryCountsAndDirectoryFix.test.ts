import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildValidShopPublicProjection,
  computeVerticalCategoryCounts,
} from '../src/services/platformService';
import {
  buildIndustryPublicPath,
  getIndustryGroup,
  normalizeBusinessType,
} from '../src/config/industryConfig';
import { resolveBusinessTypeForDirectorySubcategory } from '../src/config/directoryCategories';

const read = (relPath: string) =>
  fs.readFileSync(path.join(process.cwd(), relPath), 'utf8');

describe('Final Industry Functionality & Business Directory Fix', () => {
  it('computes accurate total vs active counts across all 11 categories with legacy aliases, home_services, unmapped tracking, and deduplicated serviceProviders', () => {
    const shops: Array<{ id: string; businessType?: any; status: any; role?: string }> = [
      // Retail & Kiryana (canonical + legacy aliases)
      { id: 'r1', businessType: 'general_store', status: 'active' },
      { id: 'r2', businessType: 'kirana', status: 'inactive' },
      { id: 'r3', businessType: 'clothing', status: 'active' },
      { id: 'r4', businessType: 'pharmacy', status: 'active' },
      // Wholesale / Distributor
      { id: 'w1', businessType: 'wholesaler', status: 'active' },
      { id: 'w2', businessType: 'distribution', status: 'suspended' },
      // Micro-Vendors
      { id: 'm1', businessType: 'micro-vendor', status: 'active' },
      // Home Sellers
      { id: 'h1', businessType: 'home-seller', status: 'active' },
      // Service & Repair (includes service_provider, repair_service, mobile_repair AND home_services!)
      { id: 's1', businessType: 'repair', status: 'active' },
      { id: 's2', businessType: 'mobile-repair', status: 'inactive' },
      { id: 's3', businessType: 'home-services', status: 'active' },
      { id: 's4', businessType: 'service-provider', status: 'active' },
      // Gyms & Fitness
      { id: 'g1', businessType: 'fitness_gym', status: 'active' },
      // Clinics & Medical
      { id: 'c1', businessType: 'clinic_medical', status: 'active' },
      { id: 'c2', businessType: 'clinic', status: 'inactive' },
      // Car Wash
      { id: 'cw1', businessType: 'car_wash', status: 'active' },
      // Car Showrooms
      { id: 'cd1', businessType: 'car-dealer', status: 'active' },
      // Barber & Salons
      { id: 'b1', businessType: 'barber', status: 'active' },
      { id: 'b2', businessType: 'salon', status: 'active' },
      // Dairy & Milk
      { id: 'd1', businessType: 'dairy', status: 'active' },
      { id: 'd2', businessType: 'milk', status: 'inactive' },
      // Restaurants & Real Estate must NOT leak into Retail & Kiryana
      { id: 'rest1', businessType: 'restaurant', status: 'active' },
      { id: 're1', businessType: 'real_estate', status: 'active' },
      // Unknown / missing types must be flagged as unmapped, NOT Retail
      { id: 'u1', businessType: 'mystery_vertical', status: 'active' },
      { id: 'u2', businessType: undefined, status: 'active' },
      // Excluded non-business / deleted records
      { id: 'del1', businessType: 'general_store', status: 'deleted' },
      { id: 'arch1', businessType: 'gym', status: 'archived' },
      { id: 'cust1', businessType: 'general_store', status: 'active', role: 'customer' },
      { id: 'emp1', businessType: 'clinic', status: 'active', role: 'employee' },
    ];

    const serviceProviders = [
      // Duplicate of existing shop s3 -> must NOT double-count
      { id: 's3', shopId: 's3', isActive: true, verificationStatus: 'approved' },
      // Standalone approved active provider -> +1 total, +1 active
      { id: 'sp-only-1', shopId: 'sp-only-1', isActive: true, verificationStatus: 'approved' },
      // Standalone pending provider -> +1 total, +0 active
      { id: 'sp-only-2', shopId: 'sp-only-2', isActive: false, verificationStatus: 'pending' },
      // Duplicate standalone entry in input -> ignored
      { id: 'sp-only-1-dup', shopId: 'sp-only-1', isActive: true, verificationStatus: 'approved' },
      // Deleted provider -> ignored
      { id: 'sp-del', shopId: 'sp-del', status: 'deleted', isActive: false },
    ];

    const res = computeVerticalCategoryCounts(shops, serviceProviders);

    expect(res.totalRetailShops).toBe(4);
    expect(res.activeByKey.retail).toBe(3);

    expect(res.totalWholesaleShops).toBe(2);
    expect(res.activeByKey.wholesale).toBe(1);

    expect(res.totalMicroVendors).toBe(1);
    expect(res.activeByKey.micro_vendor).toBe(1);

    expect(res.totalHomeSellers).toBe(1);
    expect(res.activeByKey.home_seller).toBe(1);

    // 4 shops (s1, s2, s3, s4) + 2 unique standalone providers (sp-only-1, sp-only-2)
    expect(res.totalServiceProviders).toBe(6);
    expect(res.activeByKey.service_provider).toBe(4); // s1, s3, s4, sp-only-1
    expect(res.standaloneServiceProvidersAdded).toBe(2);

    expect(res.totalGyms).toBe(1);
    expect(res.activeByKey.gym).toBe(1);

    expect(res.totalClinics).toBe(2);
    expect(res.activeByKey.clinic).toBe(1);

    expect(res.totalCarWashes).toBe(1);
    expect(res.activeByKey.carwash).toBe(1);

    expect(res.totalCarDealers).toBe(1);
    expect(res.activeByKey.car_dealer).toBe(1);

    expect(res.totalBarberShops).toBe(2);
    expect(res.activeByKey.barber).toBe(2);

    expect(res.totalDairyShops).toBe(2);
    expect(res.activeByKey.milk_shop).toBe(1);

    expect(res.totalRestaurants).toBe(1);
    expect(res.totalRealEstate).toBe(1);
    expect(res.totalUnmappedShops).toBe(2);
    expect(res.unmappedShopIds).toEqual(['u1', 'u2']);

    expect(res.verticalSummary).toHaveLength(11);
    expect(res.verticalSummary.map((v) => v.label)).toEqual([
      'Retail & Kiryana',
      'Wholesale / Distributor',
      'Micro-Vendors',
      'Home Sellers',
      'Service & Repair',
      'Gyms & Fitness',
      'Clinics & Medical',
      'Car Wash',
      'Car Showrooms',
      'Barber & Salons',
      'Dairy & Milk',
    ]);
  });

  it('preserves directory moderation and Featured flags in buildValidShopPublicProjection during settings saves', () => {
    const existingPublic = {
      id: 'al-noor-clinic',
      slug: 'al-noor-clinic',
      name: 'Al-Noor Clinic',
      businessType: 'clinic' as const,
      city: 'Lahore',
      status: 'active' as const,
      mainCategoryId: 'health_beauty',
      subcategoryId: 'clinics',
      directoryStatus: 'published' as const,
      isVerified: true,
      isFeatured: true,
      featuredStartAt: '2026-01-01T00:00:00.000Z',
      featuredEndAt: '2026-12-31T23:59:59.000Z',
      featuredPriority: 90,
      featuredSections: ['featured', 'health_beauty_fitness'],
      area: 'DHA Phase 5',
      district: 'Lahore',
      province: 'Punjab',
      coverImageUrl: 'https://sbkhush.com/cover.jpg',
      shortDescription: 'General & dental clinic',
      hasServices: true,
    };

    const updated = buildValidShopPublicProjection(
      'al-noor-clinic',
      {
        id: 'al-noor-clinic',
        slug: 'al-noor-clinic',
        name: 'Al-Noor Clinic',
        ownerEmail: 'secret@example.com',
        ownerId: 'uid_secret',
        ownerPhone: '03000000000',
        status: 'active',
      },
      existingPublic,
      { siteName: 'Al-Noor Clinic Updated', contactPhone: '03219998888' },
      { name: 'Al-Noor Clinic Updated', publicContactPhone: '03219998888' }
    );

    expect(updated.directoryStatus).toBe('published');
    expect(updated.mainCategoryId).toBe('health_beauty');
    expect(updated.subcategoryId).toBe('clinics');
    expect(updated.isVerified).toBe(true);
    expect(updated.isFeatured).toBe(true);
    expect(updated.featuredStartAt).toBe('2026-01-01T00:00:00.000Z');
    expect(updated.featuredEndAt).toBe('2026-12-31T23:59:59.000Z');
    expect(updated.featuredPriority).toBe(90);
    expect(updated.featuredSections).toEqual(['featured', 'health_beauty_fitness']);
    expect(updated.area).toBe('DHA Phase 5');
    expect(updated.province).toBe('Punjab');
    expect(updated.coverImageUrl).toBe('https://sbkhush.com/cover.jpg');
    expect(updated.hasServices).toBe(true);
    expect((updated as any).ownerEmail).toBeUndefined();
    expect((updated as any).ownerId).toBeUndefined();
    expect((updated as any).ownerPhone).toBeUndefined();

    // Explicit null clears scheduled featuredEndAt cleanly
    const cleared = buildValidShopPublicProjection(
      'al-noor-clinic',
      null,
      existingPublic,
      null,
      { featuredEndAt: null }
    );
    expect(cleared.featuredEndAt).toBeNull();
  });

  it('aligns firestore.rules, composite indexes, and public directory queries on explicit approved/published allowlist', () => {
    const rules = read('firestore.rules');
    expect(rules).toContain(
      "'directoryStatus' in resource.data && resource.data.directoryStatus in ['approved', 'published']"
    );

    const indexes = JSON.parse(read('firestore.indexes.json'));
    const hasDirIndex = indexes.indexes.some(
      (idx: any) =>
        idx.collectionGroup === 'shops_public' &&
        idx.fields?.map((f: any) => f.fieldPath).join(',') === 'status,directoryStatus,__name__'
    );
    expect(hasDirIndex).toBe(true);

    const dirService = read('src/services/unifiedDirectoryService.ts');
    expect(dirService).toContain("where('directoryStatus', 'in', ['approved', 'published'])");
    expect(dirService).toContain('partialError');

    const platformService = read('src/services/platformService.ts');
    expect(platformService).toContain("where('directoryStatus', 'in', ['approved', 'published'])");
  });

  it('maps every core subcategory to the right normalized BusinessType, group, dashboard label, and public storefront URL', () => {
    const cases: Array<{ subId: string; expectedType: string; expectedGroup: string; expectedPath: string }> = [
      { subId: 'grocery_kiryana', expectedType: 'general_store', expectedGroup: 'retail', expectedPath: '/s/demo-shop' },
      { subId: 'restaurants', expectedType: 'restaurant', expectedGroup: 'restaurant', expectedPath: '/r/demo-shop/menu' },
      { subId: 'clinics', expectedType: 'clinic', expectedGroup: 'clinic', expectedPath: '/clinic/demo-shop' },
      { subId: 'barbers', expectedType: 'barber_shop', expectedGroup: 'barber', expectedPath: '/barber/demo-shop' },
      { subId: 'salons', expectedType: 'barber_shop', expectedGroup: 'barber', expectedPath: '/barber/demo-shop' },
      { subId: 'gyms', expectedType: 'gym', expectedGroup: 'gym', expectedPath: '/gym/demo-shop' },
      { subId: 'car_mechanics', expectedType: 'repair_service', expectedGroup: 'service_provider', expectedPath: '/service/demo-shop' },
      { subId: 'car_wash', expectedType: 'carwash', expectedGroup: 'carwash', expectedPath: '/carwash/demo-shop' },
      { subId: 'car_dealers', expectedType: 'car_dealer', expectedGroup: 'car_dealer', expectedPath: '/dealer/demo-shop' },
      { subId: 'auto_parts', expectedType: 'other_retail', expectedGroup: 'retail', expectedPath: '/s/demo-shop' },
      { subId: 'mobile_repair', expectedType: 'mobile_repair', expectedGroup: 'service_provider', expectedPath: '/service/demo-shop' },
      { subId: 'plumbing', expectedType: 'home_services', expectedGroup: 'home_services', expectedPath: '/service-provider/demo-shop' },
      { subId: 'property_dealers', expectedType: 'real_estate', expectedGroup: 'real_estate', expectedPath: '/agency/demo-shop' },
    ];

    for (const c of cases) {
      const bType = resolveBusinessTypeForDirectorySubcategory(c.subId);
      expect(bType).toBe(c.expectedType);
      expect(normalizeBusinessType(bType)).toBe(c.expectedType);
      expect(getIndustryGroup(bType)).toBe(c.expectedGroup);
      expect(buildIndustryPublicPath('demo-shop', bType)).toBe(c.expectedPath);
    }

    // Verify onboarding UI shows real dashboard labels & preserves category draft state
    const selectorSrc = read('src/components/onboarding/AccountTypeSelector.tsx');
    expect(selectorSrc).toContain('getDashboardPreviewLabel');
    expect(selectorSrc).toContain('Clinic Management');
    expect(selectorSrc).toContain('Gym Management');
    expect(selectorSrc).toContain('Vehicle Showroom Dashboard');
    expect(selectorSrc).toContain('Dairy & Deliveries');
    expect(selectorSrc).toContain('Service & Repair Jobs');

    const regSrc = read('src/platform/RegisterShopPage.tsx');
    expect(regSrc).toContain('selectedMainCategoryId');
    expect(regSrc).toContain('selectedSubcategoryId');

    // Verify Super Admin dashboard error state & clickable verticalSummary cards
    const adminDashSrc = read('src/superadmin/SuperAdminDashboardPage.tsx');
    expect(adminDashSrc).toContain('loadError');
    expect(adminDashSrc).toContain('stats.verticalSummary.map');
    expect(adminDashSrc).toContain('/super-admin/shops?group=');

    const adminShopsSrc = read('src/superadmin/SuperAdminShopsPage.tsx');
    expect(adminShopsSrc).toContain('useSearchParams');
    expect(adminShopsSrc).toContain("g === 'service_provider' || g === 'home_services'");
  });
});
