import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildHomeServicesMarketplaceSeoTags,
  buildPlatformSeoTags,
  buildRestaurantMenuSeoTags,
  buildServiceProviderSeoTags,
  buildShopSeoTags,
} from '../src/utils/seo';
import { isKnownAppRoute, isNoIndexPath } from '../src/utils/seoRoutes';
import {
  buildAgentLinkHeader,
  renderPublicPageMarkdown,
  wantsMarkdownResponse,
} from '../src/utils/publicMarkdown';
import {
  isWebMcpSupported,
  PUBLIC_WEBMCP_TOOL_NAMES,
  registerPublicWebMcpTools,
} from '../src/utils/webmcp';
import {
  getGtmContainerId,
  getMeasurementId,
  initAnalytics,
  trackBeginCheckout,
  trackContactSubmission,
  trackLogin,
  trackPurchase,
  trackSeoLandingCta,
  trackSignUp,
  trackSubscriptionSelection,
} from '../src/utils/analytics';
import { SEO_SOLUTIONS } from '../src/data/seoSolutionsData';
import {
  ALL_PAKISTAN_LOCATION_NODES,
  ALL_PAKISTAN_PROVINCES,
  buildCategoryLocationPath,
  buildLocationPath,
  buildProvincePath,
  getIndexEligibleLocations,
  resolveLegacyCityRedirectPath,
} from '../src/data/pakistanHierarchy';
import {
  FEATURED_CATEGORY_LOCATION_COMBOS,
  SEO_BUSINESS_CATEGORIES,
  resolveCategoryLocationPageData,
} from '../src/data/seoCategoryLocationData';
import { SEO_GUIDES } from '../src/data/seoGuidesData';
import { getHreflangAlternatesForSubPage, MULTILINGUAL_SEO_PAGES } from '../src/data/seoMultilingualData';
import { applyStaticSeoHtmlMutations, getAllStaticPrerenderPaths } from '../src/utils/seoStaticHtml';
import { isKnownBusinessType } from '../src/config/industryConfig';

const ROOT = process.cwd();

describe('SB Khush Technical & On-Page SEO Audit', () => {
  it('configures index.html with canonical, meta tags, non-blocking fonts, and valid JSON-LD @graph', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');

    expect(html).toContain('SB Khush – Business Management &amp; POS Software in Pakistan');
    expect(html).toContain(
      'Manage your business with SB Khush. Create an online store, manage POS billing, inventory, customer Khata, orders and business operations from one platform.'
    );
    expect(html).toContain('<link rel="canonical" href="https://sbkhush.com/" />');
    expect(html).toContain('<meta name="robots" content="index, follow');
    expect(html).toContain('property="og:image" content="https://sbkhush.com/pwa-512x512.png"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toContain('media="print"');

    const jsonLdMatch = html.match(
      /<script id="dynamic-seo-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/
    );
    expect(jsonLdMatch).toBeTruthy();
    const parsed = JSON.parse(jsonLdMatch![1]);
    expect(parsed['@context']).toBe('https://schema.org');
    const types = parsed['@graph'].map((node: any) => node['@type']);
    expect(types).toContain('Organization');
    expect(types).toContain('WebSite');
    expect(types).toContain('SoftwareApplication');
  });

  it('configures robots.txt with public allows, private disallows, Content-Signal, and sitemap reference', () => {
    const robots = fs.readFileSync(path.join(ROOT, 'public/robots.txt'), 'utf-8');
    expect(robots).toContain('Content-Signal: search=yes, ai-train=no');
    expect(robots).toContain('Allow: /features');
    expect(robots).toContain('Allow: /pricing');
    expect(robots).toContain('Allow: /about');
    expect(robots).toContain('Allow: /contact');
    expect(robots).toContain('Allow: /faq');
    expect(robots).toContain('Allow: /services');
    expect(robots).toContain('Allow: /service-provider/');
    expect(robots).toContain('Allow: /r/*/menu');
    expect(robots).toContain('Disallow: /super-admin');
    expect(robots).toContain('Disallow: /dashboard');
    expect(robots).toContain('Disallow: /login');
    expect(robots).toContain('Disallow: /register');
    expect(robots).toContain('Disallow: /services/register');
    expect(robots).toContain('Disallow: /service-provider/*/track');
    expect(robots).toContain('Disallow: /service-provider/*/book');
    expect(robots).toContain('Disallow: /r/*/t/');
    expect(robots).toContain('Disallow: /checkout');
    expect(robots).toContain('Disallow: /api/');
    expect(robots).toContain('Sitemap: https://sbkhush.com/sitemap.xml');
  });

  it('configures modular sitemapindex & sub-sitemaps for all platform, industry, quality-gated Pakistan locations, guides, and multilingual URLs', () => {
    const sitemapIndex = fs.readFileSync(path.join(ROOT, 'public/sitemap.xml'), 'utf-8');
    expect(sitemapIndex).toContain('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');

    const childSitemapNames = [
      'sitemap-core.xml',
      'sitemap-industries.xml',
      'sitemap-services.xml',
      'sitemap-locations.xml',
      'sitemap-guides.xml',
      'sitemap-multilingual.xml',
    ];
    for (const name of childSitemapNames) {
      expect(sitemapIndex).toContain(`https://sbkhush.com/${name}`);
      expect(fs.existsSync(path.join(ROOT, 'public', name))).toBe(true);
    }

    const coreXml = fs.readFileSync(path.join(ROOT, 'public/sitemap-core.xml'), 'utf-8');
    const industriesXml = fs.readFileSync(path.join(ROOT, 'public/sitemap-industries.xml'), 'utf-8');
    const servicesXml = fs.readFileSync(path.join(ROOT, 'public/sitemap-services.xml'), 'utf-8');
    const locationsXml = fs.readFileSync(path.join(ROOT, 'public/sitemap-locations.xml'), 'utf-8');
    const guidesXml = fs.readFileSync(path.join(ROOT, 'public/sitemap-guides.xml'), 'utf-8');
    const multiXml = fs.readFileSync(path.join(ROOT, 'public/sitemap-multilingual.xml'), 'utf-8');

    const extractUrls = (xml: string) => [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    const allUrls = [
      ...extractUrls(coreXml),
      ...extractUrls(industriesXml),
      ...extractUrls(servicesXml),
      ...extractUrls(locationsXml),
      ...extractUrls(guidesXml),
      ...extractUrls(multiXml),
    ];

    expect(coreXml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(multiXml).toContain('xhtml:link rel="alternate" hreflang="ur"');
    expect(multiXml).toContain('xhtml:link rel="alternate" hreflang="ur-Latn"');
    expect(allUrls.length).toBe(getAllStaticPrerenderPaths().length);

    const expectedCore = [
      'https://sbkhush.com/',
      'https://sbkhush.com/features',
      'https://sbkhush.com/pricing',
      'https://sbkhush.com/about',
      'https://sbkhush.com/contact',
      'https://sbkhush.com/faq',
      'https://sbkhush.com/privacy-policy',
      'https://sbkhush.com/terms-and-conditions',
      'https://sbkhush.com/solutions',
      'https://sbkhush.com/business-software',
      'https://sbkhush.com/guides',
    ];
    for (const u of expectedCore) {
      expect(allUrls).toContain(u);
    }
    for (const s of SEO_SOLUTIONS) {
      expect(allUrls).toContain(`https://sbkhush.com/solutions/${s.slug}`);
    }
    for (const p of ALL_PAKISTAN_PROVINCES) {
      expect(allUrls).toContain(`https://sbkhush.com${buildProvincePath(p.slug)}`);
    }
    for (const loc of getIndexEligibleLocations()) {
      expect(allUrls).toContain(`https://sbkhush.com${buildLocationPath(loc.provinceSlug, loc.slug)}`);
    }
    for (const combo of FEATURED_CATEGORY_LOCATION_COMBOS) {
      expect(allUrls).toContain(
        `https://sbkhush.com${buildCategoryLocationPath(combo.provinceSlug, combo.locationSlug, combo.categorySlug)}`
      );
    }
    // Thin, non-enriched location nodes must NOT be published in XML sitemaps
    expect(locationsXml).not.toContain('/business-software/punjab/burewala');
    expect(locationsXml).not.toContain('/business-software/balochistan/panjgur');

    for (const g of SEO_GUIDES) {
      expect(allUrls).toContain(`https://sbkhush.com/guides/${g.slug}`);
    }
    for (const m of MULTILINGUAL_SEO_PAGES) {
      expect(allUrls).toContain(`https://sbkhush.com${m.path}`);
    }

    const joined = coreXml + industriesXml + servicesXml + locationsXml + guidesXml + multiXml;
    expect(joined).toContain('https://sbkhush.com/services');
    expect(joined).toContain('https://sbkhush.com/services/plumber');
    expect(joined).not.toContain('/register');
    expect(joined).not.toContain('/login');
    expect(joined).not.toContain('/dashboard');
    expect(joined).not.toContain('/track');
  });

  it('classifies known routes vs real 404 paths accurately across All-Pakistan hierarchy', () => {
    expect(isKnownAppRoute('/')).toBe(true);
    expect(isKnownAppRoute('/features')).toBe(true);
    expect(isKnownAppRoute('/pricing')).toBe(true);
    expect(isKnownAppRoute('/about')).toBe(true);
    expect(isKnownAppRoute('/contact')).toBe(true);
    expect(isKnownAppRoute('/faq')).toBe(true);
    expect(isKnownAppRoute('/login')).toBe(true);
    expect(isKnownAppRoute('/dashboard/orders')).toBe(true);
    expect(isKnownAppRoute('/s/karachi-mart')).toBe(true);
    expect(isKnownAppRoute('/s/karachi-mart/product/prod-1')).toBe(true);
    expect(isKnownAppRoute('/s/karachi-mart/checkout')).toBe(true);
    expect(isKnownAppRoute('/gym/iron-house')).toBe(true);
    expect(isKnownAppRoute('/solutions')).toBe(true);
    expect(isKnownAppRoute('/solutions/online-store-builder-pakistan')).toBe(true);
    expect(isKnownAppRoute('/business-software')).toBe(true);
    expect(isKnownAppRoute('/business-software/punjab')).toBe(true);
    expect(isKnownAppRoute('/business-software/gilgit-baltistan/gilgit')).toBe(true);
    expect(isKnownAppRoute('/business-software/azad-jammu-kashmir/mirpur-ajk')).toBe(true);
    expect(isKnownAppRoute('/business-software/punjab/chichawatni')).toBe(true);
    expect(isKnownAppRoute('/business-software/punjab/burewala')).toBe(true);
    expect(isKnownAppRoute('/business-software/punjab/rawalpindi/gym-management-software')).toBe(true);
    expect(isKnownAppRoute('/business-software/punjab/lahore/clinic-management-software')).toBe(true);
    expect(isKnownAppRoute('/business-software/sindh/karachi/car-wash-management-software')).toBe(true);
    expect(isKnownAppRoute('/sitemap-locations.xml')).toBe(true);
    expect(isKnownAppRoute('/cities')).toBe(true);
    expect(isKnownAppRoute('/cities/karachi')).toBe(true);
    expect(isKnownAppRoute('/guides')).toBe(true);
    expect(isKnownAppRoute('/guides/how-to-start-online-store-pakistan-2026')).toBe(true);
    expect(isKnownAppRoute('/ur')).toBe(true);
    expect(isKnownAppRoute('/roman-urdu/pricing')).toBe(true);

    expect(isKnownAppRoute('/solutions/nonexistent-solution-slug')).toBe(false);
    expect(isKnownAppRoute('/business-software/nonexistent-province')).toBe(false);
    expect(isKnownAppRoute('/business-software/punjab/nonexistent-city')).toBe(false);
    expect(isKnownAppRoute('/business-software/punjab/lahore/invalid-category')).toBe(false);
    expect(isKnownAppRoute('/cities/nonexistent-city')).toBe(false);
    expect(isKnownAppRoute('/guides/missing-guide')).toBe(false);
    expect(isKnownAppRoute('/does-not-exist-404')).toBe(false);
    expect(isKnownAppRoute('/random/nested/missing-url')).toBe(false);
    expect(isKnownAppRoute('/s/karachi-mart/nonexistent-subpage')).toBe(false);
  });

  it('enforces noindex on private, auth, admin, account, and checkout paths', () => {
    expect(isNoIndexPath('/login')).toBe(true);
    expect(isNoIndexPath('/merchant/login')).toBe(true);
    expect(isNoIndexPath('/register')).toBe(true);
    expect(isNoIndexPath('/select-shop')).toBe(true);
    expect(isNoIndexPath('/activate-shop')).toBe(true);
    expect(isNoIndexPath('/restricted')).toBe(true);
    expect(isNoIndexPath('/super-admin')).toBe(true);
    expect(isNoIndexPath('/admin/shops')).toBe(true);
    expect(isNoIndexPath('/dashboard')).toBe(true);
    expect(isNoIndexPath('/dashboard/orders')).toBe(true);
    expect(isNoIndexPath('/salesman/leads')).toBe(true);
    expect(isNoIndexPath('/sales-manager')).toBe(true);
    expect(isNoIndexPath('/referral')).toBe(true);
    expect(isNoIndexPath('/cart')).toBe(true);
    expect(isNoIndexPath('/checkout')).toBe(true);
    expect(isNoIndexPath('/s/demo-shop/cart')).toBe(true);
    expect(isNoIndexPath('/s/demo-shop/checkout')).toBe(true);
    expect(isNoIndexPath('/s/demo-shop/account')).toBe(true);
    expect(isNoIndexPath('/s/demo-shop/tracking')).toBe(true);
    expect(isNoIndexPath('/s/demo-shop/order-success/ord-1')).toBe(true);

    expect(isNoIndexPath('/')).toBe(false);
    expect(isNoIndexPath('/features')).toBe(false);
    expect(isNoIndexPath('/pricing')).toBe(false);
    expect(isNoIndexPath('/about')).toBe(false);
    expect(isNoIndexPath('/contact')).toBe(false);
    expect(isNoIndexPath('/faq')).toBe(false);
    expect(isNoIndexPath('/business-software')).toBe(false);
    expect(isNoIndexPath('/business-software/punjab/chichawatni')).toBe(false);
    expect(isNoIndexPath('/business-software/punjab/rawalpindi/gym-management-software')).toBe(false);
    expect(isNoIndexPath('/business-software/punjab/burewala')).toBe(true);
    expect(isNoIndexPath('/business-software/punjab/lahore/dairy-milk-shop-software')).toBe(true);
    expect(isNoIndexPath('/r/karachi-cafe/menu')).toBe(false);
    expect(isNoIndexPath('/r/karachi-cafe/t/table-1')).toBe(true);
    expect(isNoIndexPath('/r/karachi-cafe/t/table-1/order/ord-123')).toBe(true);
    expect(isNoIndexPath('/r/REF123')).toBe(true);
    expect(isNoIndexPath('/services')).toBe(false);
    expect(isNoIndexPath('/services/plumber')).toBe(false);
    expect(isNoIndexPath('/services/register')).toBe(true);
    expect(isNoIndexPath('/service-provider/ali-plumbing')).toBe(false);
    expect(isNoIndexPath('/service-provider/ali-plumbing/track')).toBe(true);
    expect(isNoIndexPath('/service-provider/ali-plumbing/book')).toBe(true);
    expect(isNoIndexPath('/s/demo-shop')).toBe(false);
    expect(isNoIndexPath('/s/demo-shop/shop')).toBe(false);
    expect(isNoIndexPath('/s/demo-shop/product/item-1')).toBe(false);
  });

  it('builds structured Schema.org @graph without fabricated reviews, addresses, or placeholder phones', () => {
    const tags = buildPlatformSeoTags({
      canonicalUrl: 'https://sbkhush.com/',
      platformSettings: {
        platformName: 'SB Khush',
        supportEmail: 'support@sbkhush.com',
        supportPhone: '+92 300 0000000',
      },
      faqs: [
        { q: 'What is included?', a: 'POS billing and storefront management.' },
      ],
      breadcrumbs: [
        { name: 'Home', url: 'https://sbkhush.com/' },
      ],
    });

    expect(tags.title).toBe('SB Khush – Business Management & POS Software in Pakistan');
    expect(tags.description).toBe(
      'Manage your business with SB Khush. Create an online store, manage POS billing, inventory, customer Khata, orders and business operations from one platform.'
    );
    expect(tags.noindex).toBe(false);
    expect(tags.jsonLd['@type']).toBe('WebApplication');
    expect(tags.jsonLd.name).toBe('SB Khush');
    const graph = tags.extraJsonLd?.['@graph'] || [];
    const org = graph.find((n: any) => n['@type'] === 'Organization');
    const software = graph.find((n: any) => n['@type'] === 'SoftwareApplication');
    const faq = graph.find((n: any) => n['@type'] === 'FAQPage');
    const crumbs = graph.find((n: any) => n['@type'] === 'BreadcrumbList');

    expect(org).toBeTruthy();
    expect(org.telephone).toBeUndefined();
    expect(org.address).toBeUndefined();
    expect(software.aggregateRating).toBeUndefined();
    expect(software.offers).toBeUndefined();
    expect(faq.mainEntity).toHaveLength(1);
    expect(crumbs.itemListElement).toHaveLength(1);
  });

  it('omits JSON-LD when noindex is true on private or 404 routes and strips shop placeholder phones', () => {
    const privateTags = buildPlatformSeoTags({
      canonicalUrl: 'https://sbkhush.com/login',
      noindex: true,
    });
    expect(privateTags.noindex).toBe(true);
    expect(privateTags.jsonLd).toEqual({});
    expect(privateTags.extraJsonLd).toBeUndefined();

    const shopTags = buildShopSeoTags({
      shop: {
        id: 'demo',
        name: 'Lahore Mart',
        slug: 'lahore-mart',
        city: 'Lahore',
        publicContactPhone: '+92 300 0000000',
        status: 'active',
      },
      canonicalUrl: 'https://sbkhush.com/s/lahore-mart',
    });
    expect(shopTags.jsonLd?.telephone).toBeUndefined();
    expect(shopTags.jsonLd?.['@type']).toBe('Store');

    const homeServiceTags = buildShopSeoTags({
      shop: {
        id: 'hs-1',
        name: 'Lahore Fixers',
        slug: 'lahore-fixers',
        city: 'Lahore',
        businessType: 'home_services',
        status: 'active',
      },
      canonicalUrl: 'https://sbkhush.com/service-provider/lahore-fixers',
    });
    expect(homeServiceTags.jsonLd?.['@type']).toBe('LocalBusiness');

    const marketplaceTags = buildHomeServicesMarketplaceSeoTags({
      categoryName: 'Plumbers',
      categorySlug: 'plumber',
      categoryDescription: 'Pipe repair and bathroom fittings',
    });
    expect(marketplaceTags.title).toContain('Plumbers in Pakistan');
    expect(marketplaceTags.jsonLd['@graph'].some((n: any) => n['@type'] === 'Service')).toBe(true);

    const newProviderTags = buildServiceProviderSeoTags({
      provider: {
        businessName: 'Ali Plumbing',
        slug: 'ali-plumbing',
        primaryCategoryName: 'Plumbers',
        city: 'Karachi',
        ratingAvg: 0,
        ratingCount: 0,
      },
    });
    expect(newProviderTags.jsonLd?.['@type']).toBe('LocalBusiness');
    expect(newProviderTags.jsonLd?.aggregateRating).toBeUndefined();

    const ratedProviderTags = buildServiceProviderSeoTags({
      provider: {
        businessName: 'Star Electric',
        slug: 'star-electric',
        primaryCategoryName: 'Electricians',
        city: 'Lahore',
        ratingAvg: 4.8,
        ratingCount: 6,
      },
    });
    expect(ratedProviderTags.jsonLd?.aggregateRating?.ratingValue).toBe(4.8);
    expect(ratedProviderTags.jsonLd?.aggregateRating?.reviewCount).toBe(6);

    const restTags = buildRestaurantMenuSeoTags({
      restaurantName: 'Spice Garden',
      restaurantSlug: 'spice-garden',
      city: 'Islamabad',
      phone: '+92 300 0000000',
    });
    expect(restTags.jsonLd?.['@type']).toBe('Restaurant');
    expect(restTags.jsonLd?.telephone).toBeUndefined();
    expect(restTags.jsonLd?.aggregateRating).toBeUndefined();
  });

  it('keeps optimized WebP hero asset in place and heavy JPEG removed', () => {
    const webpPath = path.join(ROOT, 'src/assets/images/hero_editorial_commerce_1797010115997.webp');
    const jpgPath = path.join(ROOT, 'src/assets/images/hero_editorial_commerce_1797010115997.jpg');

    expect(fs.existsSync(webpPath)).toBe(true);
    expect(fs.existsSync(jpgPath)).toBe(false);
    expect(fs.statSync(webpPath).size).toBeLessThan(200 * 1024);
  });

  it('handles GA4 analytics initialization and non-PII event helpers safely with G-GQQ2HEMF7C', () => {
    expect(getMeasurementId()).toBe('G-GQQ2HEMF7C');
    expect(getGtmContainerId()).toBe('GTM-NDBR6WDF');
    expect(initAnalytics()).toBe(false); // SSR/Node safe when window is undefined
    expect(() => trackSignUp({ method: 'email', businessType: 'general_store', planId: 'free-trial' })).not.toThrow();
    expect(() => trackLogin({ method: 'google', portal: 'merchant' })).not.toThrow();
    expect(() =>
      trackSubscriptionSelection({ planId: 'business', planName: 'Business Plan', billingCycle: 'monthly', pricePkr: 1499 })
    ).not.toThrow();
    expect(() => trackBeginCheckout({ valuePkr: 2500, itemCount: 2, fulfillmentMethod: 'delivery' })).not.toThrow();
    expect(() =>
      trackPurchase({
        transactionId: 'PK-123456',
        valuePkr: 2500,
        paymentMethod: 'cod',
        fulfillmentMethod: 'delivery',
        itemCount: 2,
      })
    ).not.toThrow();
    expect(() => trackContactSubmission({ scope: 'platform' })).not.toThrow();
  });

  it('installs exactly one official Google Tag Manager container (GTM-NDBR6WDF) in index.html and preserves it on prerendered routes', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');
    const headMatch = html.match(/<head>([\s\S]*?)<\/head>/i);
    const bodyMatch = html.match(/<body>([\s\S]*?)<\/body>/i);
    expect(headMatch).toBeTruthy();
    expect(bodyMatch).toBeTruthy();

    // Head snippet present exactly once with dataLayer init and exact container ID
    const headGtmMatches = headMatch![1].match(/googletagmanager\.com\/gtm\.js/g) || [];
    expect(headGtmMatches).toHaveLength(1);
    expect(headMatch![1]).toContain("'GTM-NDBR6WDF'");
    expect(headMatch![1]).toContain("w[l]=w[l]||[];w[l].push({'gtm.start':");

    // Official noscript iframe immediately after opening <body> tag
    expect(bodyMatch![1].trimStart()).toMatch(
      /^<!-- Google Tag Manager \(noscript\) -->\s*<noscript><iframe src="https:\/\/www\.googletagmanager\.com\/ns\.html\?id=GTM-NDBR6WDF"/
    );
    const noscriptGtmMatches = bodyMatch![1].match(/googletagmanager\.com\/ns\.html\?id=GTM-NDBR6WDF/g) || [];
    expect(noscriptGtmMatches).toHaveLength(1);

    // Total GTM references strictly 2 (1 head script + 1 body noscript iframe)
    expect((html.match(/GTM-NDBR6WDF/g) || [])).toHaveLength(2);

    // Prerendered static route preserves exact single GTM installation
    const pricingHtml = applyStaticSeoHtmlMutations(html, '/pricing', false);
    expect((pricingHtml.match(/googletagmanager\.com\/gtm\.js/g) || [])).toHaveLength(1);
    expect((pricingHtml.match(/googletagmanager\.com\/ns\.html\?id=GTM-NDBR6WDF/g) || [])).toHaveLength(1);
    expect((pricingHtml.match(/GTM-NDBR6WDF/g) || [])).toHaveLength(2);

    // Private/noindex route also retains global GTM container (no duplicate)
    const privateHtml = applyStaticSeoHtmlMutations(html, '/missing-page', true);
    expect((privateHtml.match(/googletagmanager\.com\/gtm\.js/g) || [])).toHaveLength(1);
    expect((privateHtml.match(/GTM-NDBR6WDF/g) || [])).toHaveLength(2);

    // Verify GA4 helper prevents duplicate page_view (send_page_view: false)
    const analyticsSrc = fs.readFileSync(path.join(ROOT, 'src/utils/analytics.ts'), 'utf-8');
    expect(analyticsSrc).toContain('send_page_view: false');
    expect(analyticsSrc).toContain('hasExistingGtmInstallation');
  });

  it('prevents 5-to-3 pricing card flash by avoiding eager DEFAULT_SUBSCRIPTION_PLANS state and supporting localStorage cache', async () => {
    const landingSrc = fs.readFileSync(path.join(ROOT, 'src/platform/PlatformLandingPage.tsx'), 'utf-8');
    const seoPagesSrc = fs.readFileSync(path.join(ROOT, 'src/pages/PlatformSeoPages.tsx'), 'utf-8');
    const showcaseSrc = fs.readFileSync(
      path.join(ROOT, 'src/platform/components/ShowcaseAndPricingSection.tsx'),
      'utf-8'
    );

    expect(landingSrc).toContain('getCachedActiveSubscriptionPlans()');
    expect(landingSrc).not.toContain('useState<SubscriptionPlan[]>(() =>\n    DEFAULT_SUBSCRIPTION_PLANS');
    expect(seoPagesSrc).toContain('getCachedActiveSubscriptionPlans()');
    expect(showcaseSrc).toContain('plansLoading');
    expect(showcaseSrc).not.toContain('animate-pulse');

    const { getCachedActiveSubscriptionPlans } = await import('../src/services/platformService');
    expect(getCachedActiveSubscriptionPlans()).toEqual([]);
  });

  it('publishes /public/llms.txt in exact Markdown format with main and legal page links', () => {
    const llms = fs.readFileSync(path.join(ROOT, 'public/llms.txt'), 'utf-8');
    expect(llms).toContain('# SB Khush');
    expect(llms).toContain(
      '> SB Khush is a smart business and shop management platform that helps businesses manage their operations digitally.'
    );
    expect(llms).toContain('## Main Pages');
    expect(llms).toContain('[Homepage](https://sbkhush.com/)');
    expect(llms).toContain('[Features](https://sbkhush.com/features)');
    expect(llms).toContain('[Pricing](https://sbkhush.com/pricing)');
    expect(llms).toContain('[About](https://sbkhush.com/about)');
    expect(llms).toContain('[Contact](https://sbkhush.com/contact)');
    expect(llms).toContain('[FAQ](https://sbkhush.com/faq)');
    expect(llms).toContain('## Legal Pages');
    expect(llms).toContain('[Privacy Policy](https://sbkhush.com/privacy-policy)');
    expect(llms).toContain('[Terms and Conditions](https://sbkhush.com/terms-and-conditions)');
  });

  it('uses exact requested homepage H1 and exposes About, Contact, Privacy, and Terms footer links', () => {
    const heroSrc = fs.readFileSync(path.join(ROOT, 'src/platform/components/Hero3DShowcase.tsx'), 'utf-8');
    const showcaseSrc = fs.readFileSync(
      path.join(ROOT, 'src/platform/components/ShowcaseAndPricingSection.tsx'),
      'utf-8'
    );

    expect(heroSrc).toContain('SB Khush – Smart Business &amp; Shop Management Platform');
    expect((heroSrc.match(/<h1[\s>]/g) || []).length).toBe(1);
    expect(showcaseSrc).toContain('to="/about"');
    expect(showcaseSrc).toContain('to="/contact"');
    expect(showcaseSrc).toContain('to="/privacy-policy"');
    expect(showcaseSrc).toContain('to="/terms-and-conditions"');
  });

  it('filters Organization.sameAs strictly to verified social profiles and ignores placeholders', () => {
    const withPlaceholder = buildPlatformSeoTags({
      canonicalUrl: 'https://sbkhush.com/',
      platformSettings: {
        socialLinks: {
          facebook: 'https://facebook.com',
          instagram: 'https://instagram.com/sbkhush.official',
          youtube: 'https://youtube.com/@sbkhush',
          whatsapp: 'https://wa.me/923001234567',
        },
      },
    });
    const org = withPlaceholder.extraJsonLd?.['@graph']?.find(
      (n: any) => n['@type'] === 'Organization'
    );
    expect(org?.sameAs).toEqual([
      'https://instagram.com/sbkhush.official',
      'https://youtube.com/@sbkhush',
    ]);

    const withoutSocial = buildPlatformSeoTags({
      canonicalUrl: 'https://sbkhush.com/',
      platformSettings: { socialLinks: {} },
    });
    const orgEmpty = withoutSocial.extraJsonLd?.['@graph']?.find(
      (n: any) => n['@type'] === 'Organization'
    );
    expect(orgEmpty?.sameAs).toBeUndefined();
  });

  it('negotiates Markdown only when requested and advertises RFC 8288 Link headers', () => {
    expect(wantsMarkdownResponse('text/markdown')).toBe(true);
    expect(wantsMarkdownResponse('text/markdown, text/html;q=0.9')).toBe(true);
    expect(wantsMarkdownResponse('text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8')).toBe(false);
    expect(wantsMarkdownResponse('')).toBe(false);

    const homeMd = renderPublicPageMarkdown('/');
    expect(homeMd).toContain('# SB Khush – Smart Business & Shop Management Platform');
    expect(homeMd).toContain('https://sbkhush.com/llms.txt');
    expect(renderPublicPageMarkdown('/pricing')).toContain('Active Subscription Plans');
    expect(renderPublicPageMarkdown('/dashboard')).toBeNull();

    const linkHeader = buildAgentLinkHeader('/features');
    expect(linkHeader).toContain('<https://sbkhush.com/llms.txt>; rel="describedby"; type="text/plain"');
    expect(linkHeader).toContain('<https://sbkhush.com/features>; rel="alternate"; type="text/markdown"');
  });

  it('registers read-only WebMCP tools via document.modelContext (with navigator fallback) and falls back cleanly on unsupported browsers', async () => {
    const webmcpSrc = fs.readFileSync(path.join(ROOT, 'src/utils/webmcp.ts'), 'utf-8');
    expect(webmcpSrc).toContain('document.modelContext');
    expect(webmcpSrc).toContain('navigator.modelContext');
    expect(webmcpSrc).toContain('waitForToolsUntil');

    // Unsupported environment (Node / non-WebMCP browser)
    expect(isWebMcpSupported()).toBe(false);
    const fallbackResult = await registerPublicWebMcpTools();
    expect(fallbackResult).toEqual({
      supported: false,
      surface: 'unsupported',
      registeredTools: [],
    });

    // Mocked modern document.modelContext browser support
    const registered: any[] = [];
    const prevDoc = (globalThis as any).document;
    (globalThis as any).document = {
      modelContext: {
        registerTool: async (tool: any) => {
          registered.push(tool);
        },
      },
    };
    try {
      expect(isWebMcpSupported()).toBe(true);
      const res = await registerPublicWebMcpTools();
      expect(res.supported).toBe(true);
      expect(res.surface).toBe('document.modelContext');
      expect(res.registeredTools).toEqual([...PUBLIC_WEBMCP_TOOL_NAMES]);
      expect(registered.every((t) => t.annotations?.readOnlyHint === true)).toBe(true);
      expect(registered.every((t) => t.annotations?.consequentialHint === false)).toBe(true);

      const pricingTool = registered.find((t) => t.name === 'get_sbkhush_pricing');
      const pricingPayload = await pricingTool.execute({ billingCycle: 'monthly' });
      expect(pricingPayload.currency).toBe('PKR');
      expect(pricingPayload.plans.length).toBeGreaterThanOrEqual(1);
    } finally {
      if (prevDoc === undefined) {
        delete (globalThis as any).document;
      } else {
        (globalThis as any).document = prevDoc;
      }
    }
  });

  it('does not publish a fake MCP server card and ensures unknown .well-known paths return 404', () => {
    expect(fs.existsSync(path.join(ROOT, 'public/.well-known/mcp/server-card.json'))).toBe(false);
    expect(isKnownAppRoute('/.well-known/mcp/server-card.json')).toBe(false);
    expect(isKnownAppRoute('/nonexistent-agent-probe')).toBe(false);
  });

  it('covers all 7 Pakistan administrative units, 20 categories, 27 solutions, 20 guides, and 18 multilingual pages without 13-city restrictions', () => {
    expect(SEO_SOLUTIONS).toHaveLength(27);
    expect(new Set(SEO_SOLUTIONS.map((s) => s.slug)).size).toBe(27);
    expect(new Set(SEO_SOLUTIONS.map((s) => s.metaTitle)).size).toBe(27);
    for (const sol of SEO_SOLUTIONS) {
      expect(isKnownBusinessType(sol.businessType)).toBe(true);
      expect(sol.h1.length).toBeGreaterThan(10);
      expect(sol.metaDescription.length).toBeGreaterThan(50);
    }

    expect(ALL_PAKISTAN_PROVINCES).toHaveLength(7);
    expect(ALL_PAKISTAN_LOCATION_NODES.length).toBeGreaterThanOrEqual(80);
    expect(getIndexEligibleLocations().length).toBeGreaterThanOrEqual(20);
    expect(getIndexEligibleLocations().some((l) => l.slug === 'mardan')).toBe(true);
    expect(SEO_BUSINESS_CATEGORIES.length).toBeGreaterThanOrEqual(19);
    expect(resolveLegacyCityRedirectPath('karachi')).toBe('/business-software/sindh/karachi');
    expect(resolveLegacyCityRedirectPath('mirpur')).toBe('/business-software/azad-jammu-kashmir/mirpur-ajk');

    const rwpGym = resolveCategoryLocationPageData('punjab', 'rawalpindi', 'gym-management-software');
    expect(rwpGym?.indexEligible).toBe(true);
    expect(rwpGym?.h1).toContain('Gym Management Software in Rawalpindi');

    const llms = fs.readFileSync(path.join(ROOT, 'public/llms.txt'), 'utf-8');
    expect(llms).not.toContain('13 Pakistani City');
    expect(llms).toContain('https://sbkhush.com/business-software');

    const multilingualSrc = fs.readFileSync(
      path.join(ROOT, 'src/pages/MultilingualSeoPages.tsx'),
      'utf-8'
    );
    expect(multilingualSrc).toContain('formatPublicPlanPriceLabel');
    expect(multilingualSrc).not.toContain('formatPKR(p.monthlyPrice)');

    const seoUtilsSrc = fs.readFileSync(path.join(ROOT, 'src/utils/seo.ts'), 'utf-8');
    expect(seoUtilsSrc).not.toContain('19+ Industry Blueprints');
    const seoStaticSrc = fs.readFileSync(
      path.join(ROOT, 'src/utils/seoStaticHtml.ts'),
      'utf-8'
    );
    expect(seoStaticSrc).not.toContain('12 industry storefronts');

    expect(SEO_GUIDES).toHaveLength(20);
    expect(new Set(SEO_GUIDES.map((g) => g.slug)).size).toBe(20);
    expect(new Set(SEO_GUIDES.map((g) => g.metaTitle)).size).toBe(20);

    expect(MULTILINGUAL_SEO_PAGES).toHaveLength(18);
    expect(MULTILINGUAL_SEO_PAGES.filter((p) => p.dir === 'rtl')).toHaveLength(6);
    expect(MULTILINGUAL_SEO_PAGES.filter((p) => p.langAttr === 'ur-Latn' && p.dir === 'ltr')).toHaveLength(6);
    expect(getHreflangAlternatesForSubPage('home')).toHaveLength(4);
    expect(() =>
      trackSeoLandingCta({
        sourceType: 'solution',
        sourceSlug: 'digital-dukaan-pakistan',
        ctaLabel: 'Launch Digital Dukaan',
        targetPath: '/register?type=general_store',
      })
    ).not.toThrow();
  });

  it('mutates static SEO HTML per route with accurate lang/dir, canonical, hreflang, Service/Article schemas, and noindex on thin/private/404 paths', () => {
    const baseHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');
    expect(getAllStaticPrerenderPaths().length).toBeGreaterThanOrEqual(105);

    const urHtml = applyStaticSeoHtmlMutations(baseHtml, '/ur', false);
    expect(urHtml).toContain('<html lang="ur" dir="rtl">');
    expect(urHtml).toContain('<link rel="canonical" href="https://sbkhush.com/ur" />');
    expect(urHtml).toContain('hreflang="ur"');

    const guideHtml = applyStaticSeoHtmlMutations(
      baseHtml,
      '/guides/how-to-start-online-store-pakistan-2026',
      false
    );
    expect(guideHtml).toContain('"@type":"Article"');
    expect(guideHtml).toContain('<meta property="og:type" content="article" />');

    const locationHtml = applyStaticSeoHtmlMutations(baseHtml, '/business-software/punjab/lahore', false);
    expect(locationHtml).toContain('"@type":"Service"');
    expect(locationHtml).toContain('"Lahore"');

    const comboHtml = applyStaticSeoHtmlMutations(
      baseHtml,
      '/business-software/punjab/rawalpindi/gym-management-software',
      false
    );
    expect(comboHtml).toContain('"@type":"Service"');
    expect(comboHtml).toContain('Gym Management Software in Rawalpindi');

    const thinHtml = applyStaticSeoHtmlMutations(baseHtml, '/business-software/punjab/burewala', false);
    expect(thinHtml).toContain('content="noindex, nofollow"');
    expect(thinHtml).not.toContain('<link rel="canonical"');

    const notFoundHtml = applyStaticSeoHtmlMutations(baseHtml, '/missing-page', true);
    expect(notFoundHtml).toContain('content="noindex, nofollow"');
    expect(notFoundHtml).not.toContain('<link rel="canonical"');
  });
});
