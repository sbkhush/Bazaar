import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf-8');

describe('SB Khush Full Platform Audit Regression Guards', () => {
  it('registers /services, /service-provider, /properties, /property, and /agency in public/404.html SPA fallback', () => {
    const html404 = read('public/404.html');
    for (const root of ['services', 'service-provider', 'properties', 'property', 'agency']) {
      expect(html404).toContain(`'${root}'`);
    }
  });

  it('exposes /services in PublicNavbar and PlatformFooter and gates /properties behind FEATURE_FLAGS.REAL_ESTATE_ENABLED', () => {
    const navbar = read('src/platform/components/PublicNavbar.tsx');
    expect(navbar).toContain("to: '/services'");
    expect(navbar).toContain('FEATURE_FLAGS.REAL_ESTATE_ENABLED');
    expect(navbar).toContain('Resources');
    expect(navbar).toContain('RESOURCES_DROPDOWN_LINKS');
    expect(navbar).not.toContain('to="/login"');

    const footerFile = read('src/platform/components/ShowcaseAndPricingSection.tsx');
    expect(footerFile).toContain('to="/services"');
    expect(footerFile).toContain('FEATURE_FLAGS.REAL_ESTATE_ENABLED');
    expect(footerFile).toContain('to="/register?accountType=service_provider"');
    expect(footerFile).toContain('All {SEO_SOLUTIONS.length} Solutions');
    expect(footerFile).not.toContain('All 20 Solutions');

    const features = read('src/platform/components/FeaturesAndSolutionsSection.tsx');
    expect(features).toContain('to="/services"');
    expect(features).toContain('FEATURE_FLAGS.REAL_ESTATE_ENABLED');
    expect(features).toContain('to="/register?accountType=restaurant_owner"');
    expect(features).not.toContain('12 Industry Blueprints');
    expect(features).not.toContain('20 business solutions');

    const about = read('src/pages/PlatformSeoPages.tsx');
    expect(about).not.toContain('12 Industry Blueprints');

    const locationsPage = read('src/pages/BusinessSoftwarePages.tsx');
    expect(locationsPage).not.toContain('Browse All 20 Solutions');

    const multi = read('src/data/seoMultilingualData.ts');
    expect(multi).not.toContain('Explore All 20 Solutions');
  });

  it('unifies HomeServicesMarketplacePage with PublicNavbar and PlatformFooter', () => {
    const src = read('src/pages/HomeServicesMarketplacePage.tsx');
    expect(src).toContain('<PublicNavbar');
    expect(src).toContain('<PlatformFooter');
    expect(src).not.toContain('<footer className="mt-12 border-t border-slate-200 bg-white">');
  });

  it('differentiates Shop, Service Provider, Restaurant, and Customer cards and gates Real Estate behind FEATURE_FLAGS', () => {
    const selector = read('src/components/onboarding/AccountTypeSelector.tsx');
    expect(selector).toContain('How do you want to use SB Khush?');
    expect(selector).toContain('Sell Products / Run a Shop');
    expect(selector).toContain('Offer Services / Get Bookings');
    expect(selector).toContain('FEATURE_FLAGS.REAL_ESTATE_ENABLED');
    expect(selector).toContain('Restaurant / Food Business');
    expect(selector).toContain('Shop & Book as a Customer');
    expect(selector).toContain('Start Selling');
    expect(selector).toContain('Become a Service Provider');
    expect(selector).toContain('Register Restaurant');
    expect(selector).toContain('Create Customer Account');

    const registerPage = read('src/platform/RegisterShopPage.tsx');
    expect(registerPage).toContain('handleSelectRealEstate');
    expect(registerPage).toContain('Real Estate Agency Onboarding');
    expect(registerPage).toContain('FEATURE_FLAGS.REAL_ESTATE_ENABLED');
  });

  it('wires Obsidian Luxe theme tokens, persistent ThemeProvider, and Real Estate default-off flag', () => {
    const css = read('src/index.css');
    expect(css).toContain('@custom-variant dark');
    expect(css).toContain('data-industry-accent');

    const main = read('src/main.tsx');
    expect(main).toContain('ThemeProvider');

    const flags = read('src/config/featureFlags.ts');
    expect(flags).toContain('REAL_ESTATE_ENABLED');
    expect(flags).toContain('VITE_ENABLE_REAL_ESTATE');
  });

  it('hardens firestore.rules reserved slugs, publicProperties moderation/ownership, and realEstateLeads public stage', () => {
    const rules = read('firestore.rules');
    const reservedHits = rules.match(/'properties', 'property', 'agency'/g) || [];
    expect(reservedHits.length).toBeGreaterThanOrEqual(2);

    expect(rules).toContain("moderationStatus == 'approved'");
    expect(rules).toContain('isShopAdmin(existing().shopId)');
    expect(rules).toContain('incoming().shopId == existing().shopId');
    expect(rules).toContain("incoming().stage in ['new', 'site_visit_scheduled']");
  });

  it('reports Not Configured in Super Admin SEO panel when GSC token is unset', () => {
    const seoAdmin = read('src/superadmin/SuperAdminSeoLocationsPage.tsx');
    expect(seoAdmin).toContain('Not Configured');
    expect(seoAdmin).toContain('VITE_GSC_VERIFICATION');
  });
});
