/**
 * Centralized route classification for SEO indexability, HTTP X-Robots-Tag headers,
 * sitemap exclusion, and real HTTP 404 status detection across client and Express server.
 */

import { getSeoSolutionBySlug } from '../data/seoSolutionsData';
import { getSeoCityBySlug } from '../data/seoCitiesData';
import { getSeoGuideBySlug } from '../data/seoGuidesData';
import {
  getLocationNodeBySlugs,
  getProvinceBySlug,
} from '../data/pakistanHierarchy';
import {
  getSeoBusinessCategoryBySlug,
  resolveCategoryLocationPageData,
} from '../data/seoCategoryLocationData';
import { FEATURE_FLAGS } from '../config/featureFlags';

export const PUBLIC_PLATFORM_PATHS = new Set<string>([
  '/',
  '/features',
  '/pricing',
  '/about',
  '/contact',
  '/faq',
  '/solutions',
  '/business-software',
  '/cities',
  '/guides',
  '/en',
  '/en/features',
  '/en/pricing',
  '/en/about',
  '/en/contact',
  '/en/faq',
  '/ur',
  '/ur/features',
  '/ur/pricing',
  '/ur/about',
  '/ur/contact',
  '/ur/faq',
  '/roman-urdu',
  '/roman-urdu/features',
  '/roman-urdu/pricing',
  '/roman-urdu/about',
  '/roman-urdu/contact',
  '/roman-urdu/faq',
  '/privacy-policy',
  '/privacy',
  '/terms-and-conditions',
  '/terms',
  '/return-policy',
  '/shop',
  '/services',
  ...(FEATURE_FLAGS.REAL_ESTATE_ENABLED ? ['/properties'] : []),
]);

export const PRIVATE_OR_AUTH_PREFIXES = [
  '/register',
  '/merchant/register',
  '/login',
  '/merchant/login',
  '/select-shop',
  '/activate-shop',
  '/restricted',
  '/super-admin',
  '/admin',
  '/dashboard',
  '/salesman',
  '/sales-manager',
  '/referral',
  '/cart',
  '/checkout',
  '/account',
  '/tracking',
  '/order-success',
];

const STOREFRONT_PUBLIC_SUBPAGES = new Set([
  '',
  'shop',
  'contact',
  'about',
  'faq',
  'return-policy',
  'terms',
  'terms-and-conditions',
  'privacy',
  'privacy-policy',
]);

const STOREFRONT_NOINDEX_SUBPAGES = new Set([
  'cart',
  'checkout',
  'account',
  'tracking',
]);

const SERVICE_PUBLIC_SUBPAGES = new Set([
  '',
  'contact',
  'about',
  'terms',
  'terms-and-conditions',
  'privacy',
  'privacy-policy',
]);

const KNOWN_ROOT_STATIC_PATHS = new Set<string>([
  '/robots.txt',
  '/sitemap.xml',
  '/sitemap-core.xml',
  '/sitemap-industries.xml',
  '/sitemap-services.xml',
  '/sitemap-locations.xml',
  '/sitemap-guides.xml',
  '/sitemap-multilingual.xml',
  '/llms.txt',
  '/favicon.ico',
  '/favicon.svg',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/maskable-icon-512x512.png',
  '/og-image.png',
  '/cname',
  '/manifest.webmanifest',
  '/sw.js',
  '/registerSW.js',
  '/registersw.js',
]);

const STATIC_BUNDLE_EXTENSIONS =
  /\.(?:js|mjs|css|map|png|jpg|jpeg|webp|gif|svg|ico|woff|woff2|ttf|webmanifest)$/i;

export function normalizePathname(rawPath: string): string {
  const pathOnly = String(rawPath || '/').split('?')[0].split('#')[0] || '/';
  if (pathOnly.length > 1 && pathOnly.endsWith('/')) {
    return pathOnly.slice(0, -1);
  }
  return pathOnly;
}

export function isNoIndexPath(rawPath: string): boolean {
  const p = normalizePathname(rawPath).toLowerCase();

  for (const prefix of PRIVATE_OR_AUTH_PREFIXES) {
    if (p === prefix || p.startsWith(`${prefix}/`)) {
      return true;
    }
  }

  const segments = p.split('/').filter(Boolean);
  if (
    segments.length >= 3 &&
    ['s', 'shop', 'dairy'].includes(segments[0])
  ) {
    const sub = segments[2];
    if (STOREFRONT_NOINDEX_SUBPAGES.has(sub) || sub === 'order-success') {
      return true;
    }
  }

  // Quality-gate check for nationwide locations: low-quality/thin nodes stay browseable with noindex, follow
  if (segments[0] === 'business-software') {
    if (segments.length === 3) {
      const node = getLocationNodeBySlugs(segments[1], segments[2]);
      if (node && !node.indexEligible) return true;
    }
    if (segments.length === 4) {
      const catLoc = resolveCategoryLocationPageData(segments[1], segments[2], segments[3]);
      if (catLoc && !catLoc.indexEligible) return true;
    }
  }

  // Allow public restaurant menus (/r/:slug/menu) while keeping referral redirects (/r/:code)
  // and table ordering / order tracking (/r/:slug/t/*) strictly noindex.
  if (segments[0] === 'r') {
    const isPublicMenu = segments.length === 3 && segments[2] === 'menu';
    if (!isPublicMenu) return true;
  }

  if (
    p === '/services/register' ||
    (segments[0] === 'service-provider' && (segments[2] === 'track' || segments[2] === 'book'))
  ) {
    return true;
  }

  if (
    !FEATURE_FLAGS.REAL_ESTATE_ENABLED &&
    (segments[0] === 'properties' || segments[0] === 'property' || segments[0] === 'agency')
  ) {
    return true;
  }

  return false;
}

export function isKnownAppRoute(rawPath: string): boolean {
  const p = normalizePathname(rawPath);
  const lower = p.toLowerCase();

  // Static files, Vite dev endpoints & API routes
  if (
    lower.startsWith('/api/') ||
    lower === '/api' ||
    lower.startsWith('/assets/') ||
    lower.startsWith('/@') ||
    lower.startsWith('/src/') ||
    lower.startsWith('/node_modules/') ||
    KNOWN_ROOT_STATIC_PATHS.has(lower) ||
    STATIC_BUNDLE_EXTENSIONS.test(lower)
  ) {
    return true;
  }

  if (PUBLIC_PLATFORM_PATHS.has(lower)) {
    return true;
  }

  const segments = p.split('/').filter(Boolean);
  const first = (segments[0] || '').toLowerCase();

  // Programmatic SEO Solution, Nationwide Location, Legacy City & Guide Routes (strict slug checks prevent soft 404s)
  if (first === 'solutions' && segments.length === 2) {
    return Boolean(getSeoSolutionBySlug(segments[1]));
  }
  if (first === 'business-software') {
    if (segments.length === 2) {
      return Boolean(getProvinceBySlug(segments[1]));
    }
    if (segments.length === 3) {
      return Boolean(getLocationNodeBySlugs(segments[1], segments[2]));
    }
    if (segments.length === 4) {
      return Boolean(
        getLocationNodeBySlugs(segments[1], segments[2]) &&
          getSeoBusinessCategoryBySlug(segments[3])
      );
    }
    return false;
  }
  if (first === 'cities' && segments.length === 2) {
    return Boolean(getSeoCityBySlug(segments[1]));
  }
  if (first === 'guides' && segments.length === 2) {
    return Boolean(getSeoGuideBySlug(segments[1]));
  }

  // Auth, portal & legacy utility routes
  if (
    ['register', 'login', 'select-shop', 'activate-shop', 'restricted', 'cart', 'checkout', 'account', 'tracking'].includes(
      first
    ) &&
    segments.length === 1
  ) {
    return true;
  }
  if (first === 'merchant' && segments.length === 2 && ['login', 'register'].includes(segments[1].toLowerCase())) {
    return true;
  }
  if (['product', 'order-success', 'r'].includes(first) && segments.length === 2 && Boolean(segments[1])) {
    return true;
  }
  if (first === 'r' && Boolean(segments[1])) {
    if (segments.length === 3 && segments[2].toLowerCase() === 'menu') {
      return true;
    }
    if (segments.length === 4 && segments[2].toLowerCase() === 't' && Boolean(segments[3])) {
      return true;
    }
    if (
      segments.length === 6 &&
      segments[2].toLowerCase() === 't' &&
      Boolean(segments[3]) &&
      segments[4].toLowerCase() === 'order' &&
      Boolean(segments[5])
    ) {
      return true;
    }
  }

  // Super Admin, Dashboard, Sales & Referral portals
  if (['super-admin', 'admin', 'dashboard', 'salesman', 'sales-manager', 'referral'].includes(first)) {
    return true;
  }

  // Multi-tenant retail / dairy storefronts
  if (['s', 'shop', 'dairy'].includes(first) && segments.length >= 2) {
    if (segments.length === 2) return true;
    const sub = segments[2].toLowerCase();
    if (segments.length === 3 && (STOREFRONT_PUBLIC_SUBPAGES.has(sub) || STOREFRONT_NOINDEX_SUBPAGES.has(sub))) {
      return true;
    }
    if (segments.length === 4 && (sub === 'product' || sub === 'order-success')) {
      return true;
    }
    return false;
  }

  // Multi-tenant service portals (/gym, /clinic, /carwash, /dealer, /barber, /service)
  if (['gym', 'clinic', 'carwash', 'dealer', 'barber', 'service'].includes(first) && segments.length >= 2) {
    if (segments.length === 2) return true;
    const sub = segments[2].toLowerCase();
    return segments.length === 3 && SERVICE_PUBLIC_SUBPAGES.has(sub);
  }

  // Home & Professional Services Marketplace (/services, /services/register, /services/:categorySlug, /service-provider/:slug/*)
  if (first === 'services') {
    return segments.length <= 2;
  }
  if (first === 'service-provider' && segments.length >= 2) {
    if (segments.length === 2) return true;
    const sub = (segments[2] || '').toLowerCase();
    if (segments.length === 3 && ['book', 'track'].includes(sub)) return true;
    if (segments.length === 4 && sub === 'service' && Boolean(segments[3])) return true;
    return false;
  }

  // Real Estate & Property Marketplace (/properties, /property/:propertyId, /agency/:agencySlug)
  if (first === 'properties') {
    return segments.length === 1;
  }
  if (first === 'property' && segments.length === 2 && Boolean(segments[1])) {
    return true;
  }
  if (first === 'agency' && segments.length === 2 && Boolean(segments[1])) {
    return true;
  }

  return false;
}
