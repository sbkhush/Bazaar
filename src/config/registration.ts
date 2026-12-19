import { isKnownBusinessType } from './industryConfig';

export type AccountType = 'merchant' | 'service_provider' | 'customer' | 'restaurant_owner';

export interface AccountTypeOption {
  id: AccountType;
  label: string;
  shortLabel: string;
  description: string;
  destinationLabel: string;
  badge?: string;
}

export const ACCOUNT_TYPE_OPTIONS: AccountTypeOption[] = [
  {
    id: 'merchant',
    label: 'Shop Owner / Merchant',
    shortLabel: 'Merchant',
    description: 'Launch an online store, POS, inventory, khata ledger, real estate agency, or clinic.',
    destinationLabel: 'Merchant Dashboard',
  },
  {
    id: 'restaurant_owner',
    label: 'Restaurant Owner',
    shortLabel: 'Restaurant',
    description: 'QR digital menus, table ordering, kitchen tickets, dining & manual payment checkout.',
    destinationLabel: 'Restaurant Dashboard',
    badge: 'QR Menu & Tables',
  },
  {
    id: 'service_provider',
    label: 'Service Provider',
    shortLabel: 'Services',
    description: 'Plumbers, electricians, AC technicians, salons & home service professionals.',
    destinationLabel: 'Service Dashboard',
    badge: 'Marketplace',
  },
  {
    id: 'customer',
    label: 'Customer',
    shortLabel: 'Customer',
    description: 'Shop across SB Khush stores, track orders, book services & save delivery addresses.',
    destinationLabel: 'Customer Account',
  },
];

export const ACCOUNT_TYPE_IDS: readonly AccountType[] = [
  'merchant',
  'restaurant_owner',
  'service_provider',
  'customer',
] as const;

export function isAccountType(value: string | null | undefined): value is AccountType {
  if (!value) return false;
  return (ACCOUNT_TYPE_IDS as readonly string[]).includes(value.trim().toLowerCase());
}

/**
 * Resolves the initial account type from URL query parameters while preserving
 * legacy deep links (?type=restaurant, ?type=home_services, ?type=real_estate, etc.).
 */
export function resolveInitialAccountType(searchParams: URLSearchParams): AccountType {
  const explicit =
    searchParams.get('accountType') ||
    searchParams.get('account') ||
    searchParams.get('role');
  if (explicit) {
    const normalized = explicit.trim().toLowerCase();
    if (isAccountType(normalized)) return normalized;
    if (normalized === 'restaurant' || normalized === 'food') return 'restaurant_owner';
    if (normalized === 'service' || normalized === 'services' || normalized === 'provider') {
      return 'service_provider';
    }
    if (normalized === 'shop' || normalized === 'store' || normalized === 'seller') {
      return 'merchant';
    }
    if (normalized === 'buyer' || normalized === 'shopper' || normalized === 'user') {
      return 'customer';
    }
  }

  const businessTypeParam = searchParams.get('type')?.trim().toLowerCase();
  if (businessTypeParam === 'restaurant') return 'restaurant_owner';
  if (businessTypeParam === 'home_services') return 'service_provider';
  if (businessTypeParam && isKnownBusinessType(businessTypeParam)) return 'merchant';

  return 'merchant';
}

/**
 * Strictly validates an internal relative redirect path to prevent open redirects
 * and redirect loops back to /register or /login.
 */
export function sanitizeInternalRedirect(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/')) return null;
  if (trimmed.startsWith('//') || trimmed.includes('\\')) return null;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return null;
  const pathOnly = trimmed.split('?')[0].split('#')[0].toLowerCase();
  if (
    pathOnly === '/register' ||
    pathOnly === '/merchant/register' ||
    pathOnly === '/services/register' ||
    pathOnly === '/login' ||
    pathOnly === '/merchant/login'
  ) {
    return null;
  }
  return trimmed;
}

export interface CampaignParams {
  ref?: string;
  leadId?: string;
  src?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
}

const CAMPAIGN_KEYS: Array<keyof CampaignParams> = [
  'ref',
  'leadId',
  'src',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
];

export function extractCampaignParams(searchParams: URLSearchParams): CampaignParams {
  const out: CampaignParams = {};
  for (const key of CAMPAIGN_KEYS) {
    const val = searchParams.get(key);
    if (val && val.trim()) {
      out[key] = val.trim();
    }
  }
  return out;
}

export function buildRegisterUrl(opts: {
  accountType?: AccountType;
  type?: string;
  plan?: string;
  cycle?: 'monthly' | 'yearly';
  ref?: string;
  leadId?: string;
  src?: string;
  redirect?: string;
  extraParams?: URLSearchParams;
}): string {
  const params = new URLSearchParams();
  if (opts.extraParams) {
    opts.extraParams.forEach((value, key) => {
      params.set(key, value);
    });
  }
  if (opts.accountType) params.set('accountType', opts.accountType);
  if (opts.type) params.set('type', opts.type);
  if (opts.plan) params.set('plan', opts.plan);
  if (opts.cycle) params.set('cycle', opts.cycle);
  if (opts.ref) params.set('ref', opts.ref);
  if (opts.leadId) params.set('leadId', opts.leadId);
  if (opts.src) params.set('src', opts.src);
  const safeRedirect = sanitizeInternalRedirect(opts.redirect);
  if (safeRedirect) params.set('redirect', safeRedirect);

  const qs = params.toString();
  return qs ? `/register?${qs}` : '/register';
}
