import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DIRECTORY_CATEGORIES,
  getServiceProfileTitle,
  mapDirectorySubcategoryToHomeServiceCategoryId,
  resolveBusinessTypeForDirectorySubcategory,
} from '../src/config/directoryCategories';
import {
  buildIndustryPublicPath,
  getIndustryGroup,
  getIndustryMeta,
  getSidebarNavForIndustry,
  normalizeBusinessType,
} from '../src/config/industryConfig';
import { DEFAULT_HOME_SERVICE_CATEGORIES } from '../src/utils/homeServicesDomain';
import { getDefaultCategoriesForBusinessType } from '../src/data/seedData';

const WORKSPACE_ROOT = path.resolve(__dirname, '..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(WORKSPACE_ROOT, relPath), 'utf8');
}

describe('Home & Professional Services — End-to-End Mapping & Routing Regression', () => {
  const homeServicesCategory = DEFAULT_DIRECTORY_CATEGORIES.find(
    (c) => c.id === 'home_professional_services'
  );

  const ALL_10_CASES = [
    {
      subId: 'plumbing',
      expectedBusinessType: 'home_services',
      expectedGroup: 'home_services',
      expectedHomeCatId: 'plumber',
      expectedPath: '/service-provider/plumber-business',
      expectedProfileTitle: 'Plumbing Service Profile',
      slug: 'plumber-business',
      mustContainNavPath: '/dashboard/home-services/bookings',
    },
    {
      subId: 'electrical',
      expectedBusinessType: 'home_services',
      expectedGroup: 'home_services',
      expectedHomeCatId: 'electrician',
      expectedPath: '/service-provider/electrician-business',
      expectedProfileTitle: 'Electrical Service Profile',
      slug: 'electrician-business',
      mustContainNavPath: '/dashboard/home-services/bookings',
    },
    {
      subId: 'ac_hvac',
      expectedBusinessType: 'home_services',
      expectedGroup: 'home_services',
      expectedHomeCatId: 'ac-technician',
      expectedPath: '/service-provider/ac-service-business',
      expectedProfileTitle: 'AC Service Profile',
      slug: 'ac-service-business',
      mustContainNavPath: '/dashboard/home-services/bookings',
    },
    {
      subId: 'solar_installation',
      expectedBusinessType: 'home_services',
      expectedGroup: 'home_services',
      expectedHomeCatId: 'solar-installation',
      expectedPath: '/service-provider/solar-business',
      expectedProfileTitle: 'Solar Service Profile',
      slug: 'solar-business',
      mustContainNavPath: '/dashboard/home-services/bookings',
    },
    {
      subId: 'carpentry',
      expectedBusinessType: 'home_services',
      expectedGroup: 'home_services',
      expectedHomeCatId: 'carpenter',
      expectedPath: '/service-provider/carpentry-business',
      expectedProfileTitle: 'Carpentry Service Profile',
      slug: 'carpentry-business',
      mustContainNavPath: '/dashboard/home-services/bookings',
    },
    {
      subId: 'painting',
      expectedBusinessType: 'home_services',
      expectedGroup: 'home_services',
      expectedHomeCatId: 'painter',
      expectedPath: '/service-provider/painting-business',
      expectedProfileTitle: 'Painting Service Profile',
      slug: 'painting-business',
      mustContainNavPath: '/dashboard/home-services/bookings',
    },
    {
      subId: 'cleaning',
      expectedBusinessType: 'home_services',
      expectedGroup: 'home_services',
      expectedHomeCatId: 'home-cleaning',
      expectedPath: '/service-provider/cleaning-business',
      expectedProfileTitle: 'Cleaning Service Profile',
      slug: 'cleaning-business',
      mustContainNavPath: '/dashboard/home-services/bookings',
    },
    {
      subId: 'pest_control',
      expectedBusinessType: 'home_services',
      expectedGroup: 'home_services',
      expectedHomeCatId: 'pest-control',
      expectedPath: '/service-provider/pest-control-business',
      expectedProfileTitle: 'Pest Control Service Profile',
      slug: 'pest-control-business',
      mustContainNavPath: '/dashboard/home-services/bookings',
    },
    {
      subId: 'appliance_repair',
      expectedBusinessType: 'repair_service',
      expectedGroup: 'service_provider',
      expectedHomeCatId: 'appliance-repair',
      expectedPath: '/service/appliance-repair-business',
      expectedProfileTitle: 'Appliance Repair & Jobs Profile',
      slug: 'appliance-repair-business',
      mustContainNavPath: '/dashboard/service/jobs',
    },
    {
      subId: 'other_home_services',
      expectedBusinessType: 'home_services',
      expectedGroup: 'home_services',
      expectedHomeCatId: 'other-services',
      expectedPath: '/service-provider/other-services-business',
      expectedProfileTitle: 'Professional Services Profile',
      slug: 'other-services-business',
      mustContainNavPath: '/dashboard/home-services/bookings',
    },
  ] as const;

  it('contains all 10 required subcategories inside home_professional_services', () => {
    expect(homeServicesCategory).toBeDefined();
    const ids = (homeServicesCategory?.subcategories || []).map((s) => s.id);
    for (const tc of ALL_10_CASES) {
      expect(ids).toContain(tc.subId);
    }
  });

  it('maps all 10 subcategories to exact businessType, dashboard group, home-service category, public URL, and never general_store', () => {
    const validHomeCatIds = new Set(DEFAULT_HOME_SERVICE_CATEGORIES.map((c) => c.id));

    for (const tc of ALL_10_CASES) {
      const businessType = resolveBusinessTypeForDirectorySubcategory(tc.subId);
      expect(businessType).toBe(tc.expectedBusinessType);
      expect(businessType).not.toBe('general_store');

      // Normalize round-trip (refresh persistence)
      const normalized = normalizeBusinessType(businessType);
      expect(normalized).toBe(tc.expectedBusinessType);

      // Dashboard group & sidebar navigation
      expect(getIndustryGroup(normalized)).toBe(tc.expectedGroup);
      expect(getIndustryMeta(normalized).isServiceIndustry).toBe(true);
      const navPaths = getSidebarNavForIndustry(normalized).map((n) => n.to);
      expect(navPaths).toContain(tc.mustContainNavPath);

      // Public storefront URL & profile title
      expect(buildIndustryPublicPath(tc.slug, normalized)).toBe(tc.expectedPath);
      expect(getServiceProfileTitle(tc.subId, normalized)).toBe(tc.expectedProfileTitle);

      // Default grocery categories must NEVER be seeded for home/repair services
      expect(getDefaultCategoriesForBusinessType(businessType)).toEqual([]);

      // HomeServiceCategory mapping must resolve to a real built-in service category
      const homeCatId = mapDirectorySubcategoryToHomeServiceCategoryId(tc.subId);
      expect(homeCatId).toBe(tc.expectedHomeCatId);
      expect(validHomeCatIds.has(homeCatId)).toBe(true);
    }
  });

  it('normalizes legacy and conceptual aliases (service_repair, home-services) without falling back to general_store', () => {
    expect(normalizeBusinessType('service_repair')).toBe('repair_service');
    expect(normalizeBusinessType('service-repair')).toBe('repair_service');
    expect(normalizeBusinessType('home-services')).toBe('home_services');
    expect(normalizeBusinessType('home_services')).toBe('home_services');
    expect(normalizeBusinessType('service_provider')).toBe('service_provider');
  });

  it('keeps Cloud Functions and Express server in sync with home_services, real_estate, and service_repair', () => {
    const functionsSrc = readRepoFile('functions/src/index.ts');
    expect(functionsSrc).toContain("'home_services'");
    expect(functionsSrc).toContain("'real_estate'");
    expect(functionsSrc).toContain("service_repair: 'repair_service'");
    expect(functionsSrc).toMatch(/case 'home_services':[\s\S]*?return \[\];/);
    expect(functionsSrc).toContain('normalizeServerBusinessType(data.businessType)');
    expect(functionsSrc).toContain('mainCategoryId,');
    expect(functionsSrc).toContain('subcategoryId,');

    const serverSrc = readRepoFile('server.ts');
    expect(serverSrc).toContain("'home_services'");
    expect(serverSrc).toContain("'real_estate'");
    expect(serverSrc).toContain("rawServerBusinessType === 'service_repair'");
    expect(serverSrc).toContain('mainCategoryId,');
    expect(serverSrc).toContain('subcategoryId,');
  });

  it('forwards selectedMainCategoryId and selectedSubcategoryId from RegisterShopPage to ServiceProviderRegisterPage and registerNewShop', () => {
    const registerPageSrc = readRepoFile('src/platform/RegisterShopPage.tsx');
    expect(registerPageSrc).toContain('initialMainCategoryId={selectedMainCategoryId}');
    expect(registerPageSrc).toContain('initialSubcategoryId={selectedSubcategoryId}');

    const spRegisterSrc = readRepoFile('src/pages/ServiceProviderRegisterPage.tsx');
    expect(spRegisterSrc).toContain('mapDirectorySubcategoryToHomeServiceCategoryId(initialSubcategoryId)');
    expect(spRegisterSrc).toContain("mainCategoryId: initialMainCategoryId || 'home_professional_services'");
    expect(spRegisterSrc).toContain('subcategoryId: initialSubcategoryId || primaryCat.id');

    const platformServiceSrc = readRepoFile('src/services/platformService.ts');
    expect(platformServiceSrc).toContain('normalizeBusinessType(input.businessType)');
    expect(platformServiceSrc).toContain('mainCategoryId: payload.mainCategoryId');
    expect(platformServiceSrc).toContain('subcategoryId: payload.subcategoryId');
  });

  it('guards /s/:slug and /service/:slug so home_services NEVER falls into General Store or Gym Membership', () => {
    const appSrc = readRepoFile('src/App.tsx');
    expect(appSrc).toContain("if (group === 'home_services' && shop?.slug)");
    expect(appSrc).toContain('return <Navigate to={`/service-provider/${shop.slug}`} replace />;');

    const industryPublicSrc = readRepoFile('src/pages/IndustryPublicPage.tsx');
    expect(industryPublicSrc).toContain("if (industryGroup === 'home_services' && (shop?.slug || shopId))");
    expect(industryPublicSrc).toContain('return <Navigate to={`/service-provider/${shop?.slug || shopId}`} replace />;');
    expect(industryPublicSrc).toContain('getServiceProfileTitle(shop?.subcategoryId, businessType)');
  });

  it('preserves distinct public routes and dashboard groups across all 9 other core categories', () => {
    const otherCategories = [
      { businessType: 'general_store', group: 'retail', path: '/s/demo-biz' },
      { businessType: 'restaurant', group: 'restaurant', path: '/r/demo-biz/menu' },
      { businessType: 'clinic', group: 'clinic', path: '/clinic/demo-biz' },
      { businessType: 'barber_shop', group: 'barber', path: '/barber/demo-biz' },
      { businessType: 'gym', group: 'gym', path: '/gym/demo-biz' },
      { businessType: 'repair_service', group: 'service_provider', path: '/service/demo-biz' },
      { businessType: 'carwash', group: 'carwash', path: '/carwash/demo-biz' },
      { businessType: 'car_dealer', group: 'car_dealer', path: '/dealer/demo-biz' },
      { businessType: 'milk_shop', group: 'milk_shop', path: '/dairy/demo-biz' },
    ] as const;

    for (const c of otherCategories) {
      expect(getIndustryGroup(c.businessType)).toBe(c.group);
      expect(buildIndustryPublicPath('demo-biz', c.businessType)).toBe(c.path);
    }
  });
});
