import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_INDUSTRY_META,
  buildIndustryPublicPath,
  getSidebarNavForIndustry,
  normalizeBusinessType,
  tryGetIndustryMeta,
} from '../src/config/industryConfig';
import { findMainCategoryForBusinessType } from '../src/config/businessCategories';

const read = (relPath: string) =>
  fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');

describe('Business type & storefront routing fixes', () => {
  it('recognizes all 22 BusinessType IDs without silent fallback', () => {
    expect(ALL_INDUSTRY_META.length).toBe(22);
    for (const meta of ALL_INDUSTRY_META) {
      expect(normalizeBusinessType(meta.id)).toBe(meta.id);
      expect(tryGetIndustryMeta(meta.id)?.id).toBe(meta.id);
      expect(findMainCategoryForBusinessType(meta.id)).not.toBeNull();
    }
  });

  it('normalizes safe legacy aliases and returns null for unknown values', () => {
    expect(normalizeBusinessType('real-estate')).toBe('real_estate');
    expect(normalizeBusinessType('Real Estate')).toBe('real_estate');
    expect(normalizeBusinessType('restaurant_owner')).toBe('restaurant');
    expect(normalizeBusinessType('dairy')).toBe('milk_shop');
    expect(normalizeBusinessType('car-wash')).toBe('carwash');
    expect(normalizeBusinessType('home-services')).toBe('home_services');
    expect(normalizeBusinessType('barber')).toBe('barber_shop');

    expect(normalizeBusinessType('mystery_vertical_xyz')).toBeNull();
    expect(tryGetIndustryMeta('mystery_vertical_xyz')).toBeNull();
    expect(findMainCategoryForBusinessType('mystery_vertical_xyz')).toBeNull();
  });

  it('builds exact industry public storefront paths', () => {
    expect(buildIndustryPublicPath('demo-shop', 'general_store')).toBe('/s/demo-shop');
    expect(buildIndustryPublicPath('spice-hub', 'restaurant')).toBe('/r/spice-hub/menu');
    expect(buildIndustryPublicPath('lahore-estates', 'real_estate')).toBe('/agency/lahore-estates');
    expect(buildIndustryPublicPath('fixit-pros', 'home_services')).toBe('/service-provider/fixit-pros');
    expect(buildIndustryPublicPath('iron-club', 'gym')).toBe('/gym/iron-club');
    expect(buildIndustryPublicPath('care-clinic', 'clinic')).toBe('/clinic/care-clinic');
    expect(buildIndustryPublicPath('shine-wash', 'carwash')).toBe('/carwash/shine-wash');
    expect(buildIndustryPublicPath('prime-motors', 'car_dealer')).toBe('/dealer/prime-motors');
    expect(buildIndustryPublicPath('fade-studio', 'barber_shop')).toBe('/barber/fade-studio');
    expect(buildIndustryPublicPath('fresh-milk', 'milk_shop')).toBe('/dairy/fresh-milk');
    expect(buildIndustryPublicPath('tech-repair', 'mobile_repair')).toBe('/service/tech-repair');
  });

  it('guards DashboardContext and ShopDashboardLayout against unknown business types', () => {
    const dashCtx = read('src/dashboard/DashboardContext.tsx');
    const layout = read('src/dashboard/ShopDashboardLayout.tsx');
    const tenantCtx = read('src/context/TenantContext.tsx');

    expect(dashCtx).toContain('businessTypeInvalid');
    expect(dashCtx).toContain('normalizeBusinessType');
    expect(layout).toContain('Business Type Needs Configuration');
    expect(tenantCtx).toContain("'/agency'");
    expect(tenantCtx).toContain("'/r'");
    expect(tenantCtx).toContain("'/service-provider'");
  });
});

describe('Real estate marketplace & agency portal fixes', () => {
  it('constrains listPublicProperties by public statuses matching firestore.rules', () => {
    const svc = read('src/services/realEstateService.ts');
    const rules = read('firestore.rules');
    const indexes = JSON.parse(read('firestore.indexes.json'));

    expect(svc).toContain("where('status', 'in', PUBLIC_PROPERTY_STATUSES)");
    expect(svc).toContain('getPublicAgencyProfile');
    expect(rules).toContain("resource.data.status in ['published', 'under_offer', 'sold', 'rented']");

    const propIndexes = (indexes.indexes || []).filter(
      (idx: any) => idx.collectionGroup === 'publicProperties'
    );
    const secondFields = propIndexes.map((idx: any) => idx.fields?.[1]?.fieldPath);
    expect(secondFields).toContain('agencySlug');
    expect(secondFields).toContain('purpose');
    expect(secondFields).toContain('category');
    expect(secondFields).toContain('isFeatured');
  });

  it('loads real agency profile and surfaces query errors on public pages', () => {
    const market = read('src/pages/RealEstateMarketplacePage.tsx');
    const agencyPage = read('src/pages/RealEstateAgencyStorefrontPage.tsx');
    const dashProps = read('src/dashboard/realEstate/RealEstatePropertiesPage.tsx');

    expect(market).toContain('setError(');
    expect(market).toContain('Reset filters');
    expect(agencyPage).toContain('getPublicAgencyProfile');
    expect(agencyPage).toContain('setError(');
    expect(dashProps).toContain('View Agency Page');
    expect(dashProps).toContain("buildIndustryPublicPath(shop.slug, 'real_estate')");
    expect(dashProps).toContain('existingModerationStatus');
  });
});

describe('Dedicated Restaurant POS & SEO route wiring', () => {
  it('wires RestaurantPosPage into App.tsx and Restaurant sidebar navigation', () => {
    const app = read('src/App.tsx');
    const posNav = getSidebarNavForIndustry('restaurant').find(
      (item) => item.to === '/dashboard/restaurant/pos'
    );
    expect(posNav).toBeDefined();
    expect(posNav?.perm).toBe('restaurant_orders');
    expect(app).toContain('path="restaurant/pos"');
    expect(app).toContain('RestaurantPosPage');
  });

  it('keeps manual transfers as pending_verification in createPosRestaurantOrder', () => {
    const svc = read('src/services/restaurantService.ts');
    expect(svc).toContain("params.paymentMethod === 'manual' ? 'pending_verification' : 'unpaid'");
    expect(svc).toContain('transferRestaurantOrderTable');
  });

  it('registers canonical redirects for short SEO solution slugs', () => {
    const app = read('src/App.tsx');
    expect(app).toContain('path="/solutions/restaurant-pos"');
    expect(app).toContain('path="/solutions/general-store"');
    expect(app).toContain('path="/solutions/real-estate"');
    expect(app).toContain('path="/solutions/home-services"');
  });

  it('keeps single AdSense & GTM scripts in index.html and zero ad units in dashboards', () => {
    const html = read('index.html');
    const adsMatches = html.match(/ca-pub-6594668384590195/g) || [];
    expect(adsMatches.length).toBe(1);
    const gtmMatches = html.match(/GTM-NDBR6WDF/g) || [];
    expect(gtmMatches.length).toBe(2);

    const posPage = read('src/dashboard/restaurant/RestaurantPosPage.tsx');
    expect(posPage).not.toContain('adsbygoogle');
  });
});
