/**
 * Centralized route classification for SEO indexability, HTTP X-Robots-Tag headers,
 * sitemap exclusion, and real HTTP 404 status detection across client and Express server.
 */

export const PUBLIC_PLATFORM_PATHS = new Set<string>([
  '/',
  '/features',
  '/pricing',
  '/about',
  '/contact',
  '/faq',
  '/privacy-policy',
  '/privacy',
  '/terms-and-conditions',
  '/terms',
  '/return-policy',
  '/shop',
]);

export const PRIVATE_OR_AUTH_PREFIXES = [
  '/register',
  '/merchant/register',
  '/login',
  '/merchant/login',
  '/select-shop',
  '/activate-shop',
  '/restricted',
  '/r',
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
  '/llms.txt',
  '/favicon.ico',
  '/favicon.svg',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/maskable-icon-512x512.png',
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

  return false;
}
