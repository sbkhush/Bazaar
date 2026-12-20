import {
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_SUBSCRIPTION_PLANS,
} from '../data/seedData';
import { getSeoCityBySlug, SEO_CITIES } from '../data/seoCitiesData';
import { getSeoGuideBySlug, SEO_GUIDES } from '../data/seoGuidesData';
import {
  getHreflangAlternatesForSubPage,
  getMultilingualSeoPage,
  MULTILINGUAL_SEO_PAGES,
  SeoLocaleSlug,
  SeoSubPageKey,
} from '../data/seoMultilingualData';
import { getSeoSolutionBySlug, SEO_SOLUTIONS } from '../data/seoSolutionsData';
import {
  ALL_PAKISTAN_PROVINCES,
  buildLocationPath,
  buildProvincePath,
  getIndexEligibleLocations,
  getLocationNodeBySlugs,
  getLocationsByProvince,
  getProvinceBySlug,
  resolveLegacyCityRedirectPath,
} from '../data/pakistanHierarchy';
import {
  FEATURED_CATEGORY_LOCATION_COMBOS,
  resolveCategoryLocationPageData,
} from '../data/seoCategoryLocationData';
import { PlatformSettings, SubscriptionPlan } from '../types';
import {
  getCanonicalPublicPath,
  isPublicMarkdownSupportedPath,
} from './publicMarkdown';
import {
  buildHomeServicesMarketplaceSeoTags,
  buildPlatformSeoTags,
  GeneratedSeoTags,
} from './seo';
import { DEFAULT_HOME_SERVICE_CATEGORIES } from './homeServicesDomain';
import { isNoIndexPath, normalizePathname } from './seoRoutes';
import { FEATURE_FLAGS } from '../config/featureFlags';

export interface StaticSeoRouteSpec {
  path: string;
  tags: GeneratedSeoTags;
  noscriptHeading?: string;
  noscriptSummary?: string;
  noscriptLinks?: Array<{ href: string; label: string }>;
}

const CORE_NOSCRIPT_LINKS = [
  { href: '/features', label: 'Features' },
  { href: '/solutions', label: 'Solutions' },
  { href: '/services', label: 'Services Marketplace' },
  ...(FEATURE_FLAGS.REAL_ESTATE_ENABLED
    ? [{ href: '/properties', label: 'Properties Marketplace' }]
    : []),
  { href: '/business-software', label: 'All Pakistan Locations' },
  { href: '/guides', label: 'Merchant Guides' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
  { href: '/faq', label: 'FAQ' },
  { href: '/ur', label: 'اردو' },
  { href: '/roman-urdu', label: 'Roman Urdu' },
  { href: '/privacy-policy', label: 'Privacy Policy' },
  { href: '/terms-and-conditions', label: 'Terms and Conditions' },
];

export function escapeHtmlAttr(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function escapeHtmlText(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function resolveStaticSeoRouteSpec(
  rawPath: string,
  liveMeta?: { platformSettings?: Partial<PlatformSettings> | null; plans?: SubscriptionPlan[] }
): StaticSeoRouteSpec | null {
  const canonicalPath = getCanonicalPublicPath(rawPath);
  const stg = liveMeta?.platformSettings || DEFAULT_PLATFORM_SETTINGS;
  const plans =
    liveMeta?.plans && liveMeta.plans.length > 0
      ? liveMeta.plans
      : DEFAULT_SUBSCRIPTION_PLANS;
  const brandName = (stg.platformName || 'SB Khush').trim();
  const routeUrl = `https://sbkhush.com${canonicalPath === '/' ? '/' : canonicalPath}`;

  switch (canonicalPath) {
    case '/':
      return {
        path: '/',
        tags: buildPlatformSeoTags({
          platformSettings: stg,
          plans,
          canonicalUrl: 'https://sbkhush.com/',
          hreflangAlternates: getHreflangAlternatesForSubPage('home'),
        }),
        noscriptHeading: 'SB Khush – Business Management & POS Software in Pakistan',
        noscriptSummary:
          'Manage your business with SB Khush. Create an online store, manage POS billing, inventory, customer Khata, orders and business operations from one platform.',
        noscriptLinks: CORE_NOSCRIPT_LINKS,
      };

    case '/features':
      return {
        path: '/features',
        tags: buildPlatformSeoTags({
          platformSettings: stg,
          plans,
          canonicalUrl: routeUrl,
          pageTitle: `Features – Ecommerce Admin Dashboard, POS & Inventory Software | ${brandName}`,
          pageDescription:
            'Explore SB Khush ecommerce management software features: POS software Pakistan, inventory management, customer Khata, EasyPaisa/JazzCash/COD checkout, and 22 industry modules.',
          breadcrumbs: [
            { name: 'Home', url: 'https://sbkhush.com/' },
            { name: 'Features', url: routeUrl },
          ],
          hreflangAlternates: getHreflangAlternatesForSubPage('features'),
        }),
        noscriptHeading: 'Ecommerce Management Software Built for Retail & Service Growth',
        noscriptSummary:
          'Online storefronts, barcode counter POS, Piece/KG/Litre stock control, customer Khata ledger, and multi-tenant staff permissions.',
        noscriptLinks: CORE_NOSCRIPT_LINKS,
      };

    case '/pricing':
      return {
        path: '/pricing',
        tags: buildPlatformSeoTags({
          platformSettings: stg,
          plans,
          canonicalUrl: routeUrl,
          pageTitle: `Pricing – PKR Ecommerce & POS Subscription Plans | ${brandName}`,
          pageDescription:
            'Explore SB Khush business management software plans in PKR. Contact us for finalized pricing and onboarding options for Starter, Business, and Professional tiers.',
          breadcrumbs: [
            { name: 'Home', url: 'https://sbkhush.com/' },
            { name: 'Pricing', url: routeUrl },
          ],
          hreflangAlternates: getHreflangAlternatesForSubPage('pricing'),
        }),
        noscriptHeading: 'Ecommerce & POS Plans That Grow With Your Business',
        noscriptSummary:
          'Compare Starter, Business, and Professional plans for retail, restaurants, services, and real estate. Contact us for current pricing.',
        noscriptLinks: CORE_NOSCRIPT_LINKS,
      };

    case '/about':
      return {
        path: '/about',
        tags: buildPlatformSeoTags({
          platformSettings: stg,
          plans,
          canonicalUrl: routeUrl,
          pageTitle: `About ${brandName} – Business Management & Ecommerce Platform`,
          pageDescription:
            'Learn how SB Khush helps retail stores, pharmacies, clinics, gyms, and service centers run isolated storefronts, POS billing, and inventory management software.',
          breadcrumbs: [
            { name: 'Home', url: 'https://sbkhush.com/' },
            { name: 'About', url: routeUrl },
          ],
          hreflangAlternates: getHreflangAlternatesForSubPage('about'),
        }),
        noscriptHeading: 'Unified Commerce Infrastructure Built for Local Reality',
        noscriptSummary:
          'Isolated multi-tenant Firestore workspaces and practical business tools built for Pakistan.',
        noscriptLinks: CORE_NOSCRIPT_LINKS,
      };

    case '/contact':
      return {
        path: '/contact',
        tags: buildPlatformSeoTags({
          platformSettings: stg,
          plans,
          canonicalUrl: routeUrl,
          pageTitle: `Contact ${brandName} – Onboarding, Sales & Merchant Support`,
          pageDescription:
            'Contact SB Khush onboarding and support team for assistance launching your online store, counter POS setup, or subscription pricing details.',
          breadcrumbs: [
            { name: 'Home', url: 'https://sbkhush.com/' },
            { name: 'Contact', url: routeUrl },
          ],
          hreflangAlternates: getHreflangAlternatesForSubPage('contact'),
        }),
        noscriptHeading: `Talk With the ${brandName} Onboarding Team`,
        noscriptSummary:
          'Reach our support desk at support@sbkhush.com for store setup, catalog migration, wallet verification, and POS onboarding.',
        noscriptLinks: CORE_NOSCRIPT_LINKS,
      };

    case '/faq':
      return {
        path: '/faq',
        tags: buildPlatformSeoTags({
          platformSettings: stg,
          plans,
          canonicalUrl: routeUrl,
          pageTitle: `FAQ – Ecommerce Software, POS & Billing Questions | ${brandName}`,
          pageDescription:
            'Answers to common questions about SB Khush onboarding, POS billing, EasyPaisa/JazzCash/COD payments, staff permissions, and multi-tenant data isolation.',
          breadcrumbs: [
            { name: 'Home', url: 'https://sbkhush.com/' },
            { name: 'FAQ', url: routeUrl },
          ],
          hreflangAlternates: getHreflangAlternatesForSubPage('faq'),
        }),
        noscriptHeading: `Common Questions About ${brandName}`,
        noscriptSummary:
          'Answers covering onboarding, real-time POS + web stock sync, COD/EasyPaisa/JazzCash payments, and multi-tenant privacy.',
        noscriptLinks: CORE_NOSCRIPT_LINKS,
      };

    case '/privacy-policy':
      return {
        path: '/privacy-policy',
        tags: buildPlatformSeoTags({
          platformSettings: stg,
          plans,
          canonicalUrl: routeUrl,
          pageTitle: `Privacy Policy | ${brandName}`,
          pageDescription:
            'Read how SB Khush handles account credentials, isolated merchant store data, customer orders, and payment confirmation proofs securely.',
          breadcrumbs: [
            { name: 'Home', url: 'https://sbkhush.com/' },
            { name: 'Privacy Policy', url: routeUrl },
          ],
        }),
        noscriptHeading: `${brandName} Privacy Policy`,
        noscriptSummary:
          'Learn how merchant tenant isolation, authentication, and customer transaction data are protected on SB Khush.',
        noscriptLinks: CORE_NOSCRIPT_LINKS,
      };

    case '/terms-and-conditions':
      return {
        path: '/terms-and-conditions',
        tags: buildPlatformSeoTags({
          platformSettings: stg,
          plans,
          canonicalUrl: routeUrl,
          pageTitle: `Terms & Conditions | ${brandName}`,
          pageDescription:
            'Review the platform terms and merchant responsibilities for using SB Khush storefronts, POS billing, inventory management, and PKR plans.',
          breadcrumbs: [
            { name: 'Home', url: 'https://sbkhush.com/' },
            { name: 'Terms & Conditions', url: routeUrl },
          ],
        }),
        noscriptHeading: `${brandName} Terms & Conditions`,
        noscriptSummary:
          'Platform usage terms, subscription rules, and merchant data responsibilities for SB Khush.',
        noscriptLinks: CORE_NOSCRIPT_LINKS,
      };

    case '/solutions':
      return {
        path: '/solutions',
        tags: buildPlatformSeoTags({
          platformSettings: stg,
          plans,
          canonicalUrl: routeUrl,
          pageTitle: `All ${SEO_SOLUTIONS.length} Business, Ecommerce & POS Solutions | ${brandName}`,
          pageDescription:
            'Explore SB Khush solutions for Pakistani retail shops, online stores, digital dukaan, POS billing, restaurants, services marketplace, gyms, clinics, car washes, showrooms, salons, pharmacies, wholesale & dairy.',
          breadcrumbs: [
            { name: 'Home', url: 'https://sbkhush.com/' },
            { name: 'Solutions', url: routeUrl },
          ],
        }),
        noscriptHeading: 'Ecommerce, POS & Industry Solutions Across Pakistan',
        noscriptSummary:
          `Explore all ${SEO_SOLUTIONS.length} tailored business management, online store, POS, restaurant, and service workflows on SB Khush.`,
        noscriptLinks: [
          ...SEO_SOLUTIONS.map((s) => ({ href: `/solutions/${s.slug}`, label: s.navLabel })),
          ...CORE_NOSCRIPT_LINKS,
        ],
      };

    case '/services':
      return {
        path: '/services',
        tags: buildHomeServicesMarketplaceSeoTags({ canonicalUrl: routeUrl }),
        noscriptHeading: 'Home & Professional Services Marketplace Across Pakistan',
        noscriptSummary:
          'Find verified plumbers, electricians, AC technicians, solar installers, CCTV experts, cleaners, and mechanics across Pakistan.',
        noscriptLinks: [
          ...DEFAULT_HOME_SERVICE_CATEGORIES.slice(0, 16).map((c) => ({
            href: `/services/${c.slug}`,
            label: c.name,
          })),
          ...CORE_NOSCRIPT_LINKS,
        ],
      };

    case '/properties':
      return {
        path: '/properties',
        tags: buildPlatformSeoTags({
          platformSettings: stg,
          plans,
          canonicalUrl: routeUrl,
          pageTitle: `Pakistan Property & Real Estate Marketplace | ${brandName}`,
          pageDescription:
            'Browse approved houses, residential plots, commercial plots, flats, shops, offices, farmhouses, warehouses, and rentals across Pakistan on SB Khush.',
          breadcrumbs: [
            { name: 'Home', url: 'https://sbkhush.com/' },
            { name: 'Properties', url: routeUrl },
          ],
        }),
        noscriptHeading: 'Verified Real Estate & Property Listings Across Pakistan',
        noscriptSummary:
          'Browse approved houses, plots, flats, shops, offices, and rentals listed by registered real estate agencies on SB Khush.',
        noscriptLinks: CORE_NOSCRIPT_LINKS,
      };

    case '/business-software':
      return {
        path: '/business-software',
        tags: buildPlatformSeoTags({
          platformSettings: stg,
          plans,
          canonicalUrl: routeUrl,
          pageTitle: `Business, Ecommerce & POS Software Across All Pakistan | ${brandName}`,
          pageDescription:
            'Nationwide business management, online stores, POS billing, Khata ledger & industry software covering Punjab, Sindh, Khyber Pakhtunkhwa, Balochistan, Islamabad, Gilgit-Baltistan & Azad Kashmir.',
          service: {
            name: `${brandName} Nationwide Pakistan Business Software`,
            serviceType: 'Ecommerce, POS & Multi-Industry SaaS Across Pakistan',
            description:
              'Serving businesses across every province, division, district, tehsil, and town in Pakistan.',
            areaServed: ['Pakistan'],
          },
          breadcrumbs: [
            { name: 'Home', url: 'https://sbkhush.com/' },
            { name: 'All Pakistan', url: routeUrl },
          ],
        }),
        noscriptHeading: 'Business, Storefront & POS Software Across All Pakistan',
        noscriptSummary:
          'Serving businesses across Punjab, Sindh, Khyber Pakhtunkhwa, Balochistan, Islamabad Capital Territory, Gilgit-Baltistan, and Azad Jammu & Kashmir.',
        noscriptLinks: [
          ...ALL_PAKISTAN_PROVINCES.map((p) => ({
            href: buildProvincePath(p.slug),
            label: `${p.nameEn} (${p.nameUr})`,
          })),
          ...CORE_NOSCRIPT_LINKS,
        ],
      };

    case '/cities':
      return {
        path: '/cities',
        tags: buildPlatformSeoTags({
          platformSettings: stg,
          plans,
          canonicalUrl: 'https://sbkhush.com/business-software',
          pageTitle: `All Pakistan Business & Ecommerce Solutions | ${brandName}`,
          pageDescription:
            'Explore SB Khush across all 7 provinces and territories, divisions, districts, tehsils, and commercial hubs in Pakistan.',
          breadcrumbs: [
            { name: 'Home', url: 'https://sbkhush.com/' },
            { name: 'All Pakistan', url: 'https://sbkhush.com/business-software' },
          ],
        }),
        noscriptHeading: 'Built for Businesses Across All Pakistan',
        noscriptSummary:
          'Cloud storefronts, counter POS billing, Khata ledgers, and service workflows tailored to every province, division, district, tehsil, and city in Pakistan.',
        noscriptLinks: [
          ...ALL_PAKISTAN_PROVINCES.map((p) => ({
            href: buildProvincePath(p.slug),
            label: p.nameEn,
          })),
          ...CORE_NOSCRIPT_LINKS,
        ],
      };

    case '/guides':
      return {
        path: '/guides',
        tags: buildPlatformSeoTags({
          platformSettings: stg,
          plans,
          canonicalUrl: routeUrl,
          pageTitle: `Merchant Guides, Ecommerce & Khata Playbooks | ${brandName}`,
          pageDescription:
            'Practical step-by-step guides for Pakistani shopkeepers and service providers on online stores, EasyPaisa/JazzCash/COD checkout, digital Khata & POS stock sync.',
          breadcrumbs: [
            { name: 'Home', url: 'https://sbkhush.com/' },
            { name: 'Guides', url: routeUrl },
          ],
        }),
        noscriptHeading: 'Practical Digital Commerce Playbooks for Pakistani Merchants',
        noscriptSummary:
          `${SEO_GUIDES.length} practical guides covering store setup, digital Khata, POS selection, QR menus, restaurants, real estate, local wallets, dairy, gyms, clinics, and workshops.`,
        noscriptLinks: [
          ...SEO_GUIDES.map((g) => ({ href: `/guides/${g.slug}`, label: g.h1 })),
          ...CORE_NOSCRIPT_LINKS,
        ],
      };

    default: {
      const segments = canonicalPath.split('/').filter(Boolean);
      if (segments.length === 2 && segments[0] === 'solutions') {
        const sol = getSeoSolutionBySlug(segments[1]);
        if (!sol) return null;
        return {
          path: canonicalPath,
          tags: buildPlatformSeoTags({
            platformSettings: stg,
            plans,
            canonicalUrl: routeUrl,
            pageTitle: sol.metaTitle,
            pageDescription: sol.metaDescription,
            faqs: sol.faqs,
            service: {
              name: sol.navLabel,
              serviceType: sol.category,
              description: sol.heroSummary,
              areaServed: ['Pakistan'],
            },
            breadcrumbs: [
              { name: 'Home', url: 'https://sbkhush.com/' },
              { name: 'Solutions', url: 'https://sbkhush.com/solutions' },
              { name: sol.navLabel, url: routeUrl },
            ],
          }),
          noscriptHeading: sol.h1,
          noscriptSummary: sol.heroSummary,
          noscriptLinks: [
            ...sol.relatedSolutionSlugs
              .map((slug) => getSeoSolutionBySlug(slug))
              .filter((s): s is NonNullable<typeof s> => Boolean(s))
              .map((s) => ({ href: `/solutions/${s.slug}`, label: s.navLabel })),
            ...CORE_NOSCRIPT_LINKS,
          ],
        };
      }

      if (segments[0] === 'business-software') {
        if (segments.length === 2) {
          const prov = getProvinceBySlug(segments[1]);
          if (!prov) return null;
          const locs = getLocationsByProvince(prov.slug);
          return {
            path: canonicalPath,
            tags: buildPlatformSeoTags({
              platformSettings: stg,
              plans,
              canonicalUrl: routeUrl,
              pageTitle: prov.metaTitle,
              pageDescription: prov.metaDescription,
              faqs: prov.faqs,
              service: {
                name: `${brandName} Business Software in ${prov.nameEn}`,
                serviceType: `Ecommerce, POS & Industry SaaS in ${prov.nameEn}`,
                description: prov.heroSummary,
                areaServed: [prov.nameEn, 'Pakistan'],
              },
              breadcrumbs: [
                { name: 'Home', url: 'https://sbkhush.com/' },
                { name: 'All Pakistan', url: 'https://sbkhush.com/business-software' },
                { name: prov.nameEn, url: routeUrl },
              ],
            }),
            noscriptHeading: prov.h1,
            noscriptSummary: prov.heroSummary,
            noscriptLinks: [
              ...locs.slice(0, 18).map((l) => ({
                href: buildLocationPath(prov.slug, l.slug),
                label: `${l.nameEn} (${l.districtName})`,
              })),
              ...CORE_NOSCRIPT_LINKS,
            ],
          };
        }

        if (segments.length === 3) {
          const prov = getProvinceBySlug(segments[1]);
          const node = getLocationNodeBySlugs(segments[1], segments[2]);
          if (!prov || !node) return null;
          return {
            path: canonicalPath,
            tags: buildPlatformSeoTags({
              platformSettings: stg,
              plans,
              noindex: !node.indexEligible,
              canonicalUrl: routeUrl,
              pageTitle: `Ecommerce, POS & Shop Software in ${node.nameEn} | ${brandName}`,
              pageDescription: node.heroSummary,
              faqs: node.faqs,
              service: {
                name: `${brandName} Business & Ecommerce Software – ${node.nameEn}`,
                serviceType: `Business, Storefront & POS Software in ${node.nameEn}`,
                description: node.heroSummary,
                areaServed: [node.nameEn, node.districtName, prov.nameEn, 'Pakistan'],
              },
              breadcrumbs: [
                { name: 'Home', url: 'https://sbkhush.com/' },
                { name: 'All Pakistan', url: 'https://sbkhush.com/business-software' },
                { name: prov.nameEn, url: `https://sbkhush.com${buildProvincePath(prov.slug)}` },
                { name: node.nameEn, url: routeUrl },
              ],
            }),
            noscriptHeading: `Ecommerce, POS & Business Management Software in ${node.nameEn}, ${prov.shortProvinceCode}`,
            noscriptSummary: node.heroSummary,
            noscriptLinks: CORE_NOSCRIPT_LINKS,
          };
        }

        if (segments.length === 4) {
          const catLoc = resolveCategoryLocationPageData(segments[1], segments[2], segments[3]);
          if (!catLoc) return null;
          return {
            path: canonicalPath,
            tags: buildPlatformSeoTags({
              platformSettings: stg,
              plans,
              noindex: !catLoc.indexEligible,
              canonicalUrl: routeUrl,
              pageTitle: catLoc.metaTitle,
              pageDescription: catLoc.metaDescription,
              faqs: catLoc.faqs,
              service: {
                name: catLoc.h1,
                serviceType: catLoc.category.label,
                description: catLoc.heroSummary,
                areaServed: [catLoc.location.nameEn, catLoc.location.districtName, catLoc.provinceName, 'Pakistan'],
              },
              breadcrumbs: [
                { name: 'Home', url: 'https://sbkhush.com/' },
                { name: 'All Pakistan', url: 'https://sbkhush.com/business-software' },
                { name: catLoc.provinceName, url: `https://sbkhush.com${buildProvincePath(catLoc.provinceSlug)}` },
                { name: catLoc.location.nameEn, url: `https://sbkhush.com${buildLocationPath(catLoc.provinceSlug, catLoc.location.slug)}` },
                { name: catLoc.category.shortLabel, url: routeUrl },
              ],
            }),
            noscriptHeading: catLoc.h1,
            noscriptSummary: catLoc.heroSummary,
            noscriptLinks: CORE_NOSCRIPT_LINKS,
          };
        }
      }

      if (segments.length === 2 && segments[0] === 'cities') {
        const city = getSeoCityBySlug(segments[1]);
        if (!city) return null;
        const canonicalTarget = resolveLegacyCityRedirectPath(city.slug);
        return {
          path: canonicalPath,
          tags: buildPlatformSeoTags({
            platformSettings: stg,
            plans,
            canonicalUrl: `https://sbkhush.com${canonicalTarget}`,
            pageTitle: city.metaTitle,
            pageDescription: city.metaDescription,
            faqs: city.faqs,
            service: {
              name: `SB Khush Cloud Business Software – ${city.cityName}`,
              serviceType: 'Ecommerce & POS SaaS Platform',
              description: city.heroSummary,
              areaServed: [city.cityName, city.province, 'Pakistan'],
            },
            breadcrumbs: [
              { name: 'Home', url: 'https://sbkhush.com/' },
              { name: 'All Pakistan', url: 'https://sbkhush.com/business-software' },
              { name: city.cityName, url: `https://sbkhush.com${canonicalTarget}` },
            ],
          }),
          noscriptHeading: city.h1,
          noscriptSummary: city.heroSummary,
          noscriptLinks: [
            ...city.topIndustries.map((ind) => ({
              href: `/solutions/${ind.solutionSlug}`,
              label: ind.label,
            })),
            ...CORE_NOSCRIPT_LINKS,
          ],
        };
      }

      if (segments.length === 2 && segments[0] === 'guides') {
        const guide = getSeoGuideBySlug(segments[1]);
        if (!guide) return null;
        return {
          path: canonicalPath,
          tags: buildPlatformSeoTags({
            platformSettings: stg,
            plans,
            canonicalUrl: routeUrl,
            pageTitle: guide.metaTitle,
            pageDescription: guide.metaDescription,
            faqs: guide.faqs,
            article: {
              headline: guide.h1,
              description: guide.metaDescription,
              datePublished: guide.datePublished,
              dateModified: guide.dateModified,
              section: guide.category,
              keywords: guide.keywords,
            },
            breadcrumbs: [
              { name: 'Home', url: 'https://sbkhush.com/' },
              { name: 'Guides', url: 'https://sbkhush.com/guides' },
              { name: guide.h1, url: routeUrl },
            ],
          }),
          noscriptHeading: guide.h1,
          noscriptSummary: guide.summary,
          noscriptLinks: [
            { href: `/solutions/${guide.recommendedSolutionSlug}`, label: 'Recommended Solution' },
            ...CORE_NOSCRIPT_LINKS,
          ],
        };
      }

      if (['en', 'ur', 'roman-urdu'].includes(segments[0])) {
        const locale = segments[0] as SeoLocaleSlug;
        const subKey = (segments[1] || 'home') as SeoSubPageKey;
        const page = getMultilingualSeoPage(locale, subKey);
        if (!page) return null;
        return {
          path: canonicalPath,
          tags: buildPlatformSeoTags({
            platformSettings: stg,
            plans,
            canonicalUrl: routeUrl,
            pageTitle: page.metaTitle,
            pageDescription: page.metaDescription,
            locale: page.langAttr,
            hreflangAlternates: getHreflangAlternatesForSubPage(page.subPageKey),
            faqs: page.faqs,
            breadcrumbs: [
              { name: 'Home', url: 'https://sbkhush.com/' },
              { name: page.h1, url: routeUrl },
            ],
          }),
          noscriptHeading: page.h1,
          noscriptSummary: page.heroSummary,
          noscriptLinks: CORE_NOSCRIPT_LINKS,
        };
      }

      if (segments.length === 2 && segments[0] === 'services') {
        const cat = DEFAULT_HOME_SERVICE_CATEGORIES.find((c) => c.slug === segments[1]);
        if (!cat) return null;
        return {
          path: canonicalPath,
          tags: buildHomeServicesMarketplaceSeoTags({
            categoryName: cat.name,
            categorySlug: cat.slug,
            categoryDescription: cat.description,
            canonicalUrl: routeUrl,
          }),
          noscriptHeading: `${cat.name} Across Pakistan`,
          noscriptSummary: cat.description,
          noscriptLinks: [
            { href: '/services', label: 'All Service Categories' },
            ...CORE_NOSCRIPT_LINKS,
          ],
        };
      }

      return null;
    }
  }
}

export function getAllStaticPrerenderPaths(): string[] {
  const eligibleLocations = getIndexEligibleLocations();
  const categoryLocationPaths = FEATURED_CATEGORY_LOCATION_COMBOS.filter((combo) =>
    Boolean(
      resolveCategoryLocationPageData(
        combo.provinceSlug,
        combo.locationSlug,
        combo.categorySlug
      )?.indexEligible
    )
  ).map((combo) => `/business-software/${combo.provinceSlug}/${combo.locationSlug}/${combo.categorySlug}`);

  return [
    '/',
    '/features',
    '/pricing',
    '/about',
    '/contact',
    '/faq',
    '/privacy-policy',
    '/terms-and-conditions',
    '/solutions',
    ...SEO_SOLUTIONS.map((s) => `/solutions/${s.slug}`),
    '/services',
    ...(FEATURE_FLAGS.REAL_ESTATE_ENABLED ? ['/properties'] : []),
    ...DEFAULT_HOME_SERVICE_CATEGORIES.map((c) => `/services/${c.slug}`),
    '/business-software',
    ...ALL_PAKISTAN_PROVINCES.map((p) => buildProvincePath(p.slug)),
    ...eligibleLocations.map((loc) => buildLocationPath(loc.provinceSlug, loc.slug)),
    ...categoryLocationPaths,
    '/guides',
    ...SEO_GUIDES.map((g) => `/guides/${g.slug}`),
    ...MULTILINGUAL_SEO_PAGES.map((m) => m.path),
  ];
}

export function applyStaticSeoHtmlMutations(
  rawHtml: string,
  reqPath: string,
  isMissing: boolean,
  liveMeta?: { platformSettings?: Partial<PlatformSettings> | null; plans?: SubscriptionPlan[] }
): string {
  let html = rawHtml;
  const normalizedPath = normalizePathname(reqPath).toLowerCase();

  // Strip any existing hreflang alternates to prevent duplicates
  html = html.replace(/<link\s+rel="alternate"\s+[^>]*hreflang="[^"]*"[^>]*\/?>\s*/gi, '');

  if (isMissing || isNoIndexPath(reqPath)) {
    html = html.replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
      '<meta name="robots" content="noindex, nofollow" />'
    );
    html = html.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, '');
    html = html.replace(/<link\s+rel="describedby"\s+href="[^"]*"\s*\/?>/i, '');
    html = html.replace(/<link\s+rel="alternate"\s+type="text\/markdown"\s+href="[^"]*"\s*\/?>/i, '');
    html = html.replace(/<script id="dynamic-seo-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/i, '');
    html = html.replace(/<script id="dynamic-seo-jsonld-graph" type="application\/ld\+json">[\s\S]*?<\/script>/i, '');

    if (isMissing) {
      html = html.replace(
        /<title>[\s\S]*?<\/title>/i,
        '<title>404 Page Not Found | SB Khush</title>'
      );
    }
    return html;
  }

  const spec = resolveStaticSeoRouteSpec(normalizedPath, liveMeta);
  if (spec) {
    const { tags } = spec;
    const htmlLang = tags.lang || 'en';
    const htmlDir = tags.dir || 'ltr';

    html = html.replace(/<html\b[^>]*>/i, `<html lang="${htmlLang}" dir="${htmlDir}">`);
    html = html.replace(
      /<title>[\s\S]*?<\/title>/i,
      `<title>${escapeHtmlText(tags.title)}</title>`
    );
    html = html.replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeHtmlAttr(tags.description)}" />`
    );
    html = html.replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeHtmlAttr(tags.canonicalUrl)}" />`
    );
    html = html.replace(
      /<meta\s+property="og:locale"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:locale" content="${escapeHtmlAttr(tags.ogLocale || 'en_PK')}" />`
    );
    html = html.replace(
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:type" content="${escapeHtmlAttr(tags.ogType)}" />`
    );
    html = html.replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapeHtmlAttr(tags.title)}" />`
    );
    html = html.replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${escapeHtmlAttr(tags.description)}" />`
    );
    html = html.replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapeHtmlAttr(tags.canonicalUrl)}" />`
    );
    html = html.replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${escapeHtmlAttr(tags.title)}" />`
    );
    html = html.replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${escapeHtmlAttr(tags.description)}" />`
    );

    if (tags.hreflangAlternates && tags.hreflangAlternates.length > 0) {
      const hreflangTags = tags.hreflangAlternates
        .map(
          (alt) =>
            `<link rel="alternate" data-seo-hreflang="true" hreflang="${escapeHtmlAttr(alt.hrefLang)}" href="${escapeHtmlAttr(alt.href)}" />`
        )
        .join('\n    ');
      html = html.replace(
        /(<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>)/i,
        `$1\n    ${hreflangTags}`
      );
    }

    if (isPublicMarkdownSupportedPath(normalizedPath)) {
      const canonicalPath = getCanonicalPublicPath(normalizedPath);
      const routeUrl = `https://sbkhush.com${canonicalPath === '/' ? '/' : canonicalPath}`;
      html = html.replace(
        /<link\s+rel="alternate"\s+type="text\/markdown"\s+href="[^"]*"\s*\/?>/i,
        `<link rel="alternate" type="text/markdown" href="${escapeHtmlAttr(routeUrl)}" />`
      );
    } else {
      html = html.replace(/<link\s+rel="describedby"\s+href="[^"]*"\s*\/?>/i, '');
      html = html.replace(/<link\s+rel="alternate"\s+type="text\/markdown"\s+href="[^"]*"\s*\/?>/i, '');
    }

    const schemaPayload = tags.extraJsonLd || tags.jsonLd;
    if (schemaPayload && Object.keys(schemaPayload).length > 0) {
      const safeJson = JSON.stringify(schemaPayload).replace(/</g, '\\u003c');
      html = html.replace(
        /(<script id="dynamic-seo-jsonld" type="application\/ld\+json">)([\s\S]*?)(<\/script>)/i,
        `$1\n      ${safeJson}\n    $3`
      );
    }

    if (spec.noscriptHeading && spec.noscriptSummary) {
      const linkItems = (spec.noscriptLinks || CORE_NOSCRIPT_LINKS)
        .slice(0, 28)
        .map((l) => `<li><a href="${escapeHtmlAttr(l.href)}">${escapeHtmlText(l.label)}</a></li>`)
        .join('');
      const noscriptReplacement = `<noscript data-seo-fallback="true">\n      <div dir="${htmlDir}" style="font-family:system-ui,sans-serif;max-width:780px;margin:32px auto;padding:24px;color:#0F172A;">\n        <h1>${escapeHtmlText(spec.noscriptHeading)}</h1>\n        <p>${escapeHtmlText(spec.noscriptSummary)}</p>\n        <ul>${linkItems}</ul>\n      </div>\n    </noscript>`;
      html = html.replace(
        /<noscript>\s*<div style="font-family:system-ui[\s\S]*?<\/noscript>/i,
        noscriptReplacement
      );
    }
  } else {
    html = html.replace(/<link\s+rel="describedby"\s+href="[^"]*"\s*\/?>/i, '');
    html = html.replace(/<link\s+rel="alternate"\s+type="text\/markdown"\s+href="[^"]*"\s*\/?>/i, '');
  }

  return html;
}
