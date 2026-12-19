import { useEffect } from 'react';
import { BRAND } from '../config/brand';
import {
  MAIN_BUSINESS_CATEGORIES,
  searchMainBusinessCategories,
} from '../config/businessCategories';
import { ACCOUNT_TYPE_OPTIONS, isAccountType } from '../config/registration';
import { BUSINESS_TYPE_OPTIONS, DEFAULT_SUBSCRIPTION_PLANS } from '../data/seedData';
import { getCachedActiveSubscriptionPlans } from '../services/platformService';
import { SubscriptionPlan } from '../types';
import {
  formatPublicPlanPriceLabel,
  isApprovedPublicPlanPrice,
  PUBLIC_PRICING_FALLBACK_LABEL,
  sanitizePublicPlanDescription,
} from './pricingDisplay';

export interface WebMcpToolAnnotations {
  readOnlyHint?: boolean;
  consequentialHint?: boolean;
  idempotentHint?: boolean;
  destructiveHint?: boolean;
  openWorldHint?: boolean;
}

export interface WebMcpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: WebMcpToolAnnotations;
  execute: (args?: Record<string, unknown>) => Promise<unknown>;
  signal?: AbortSignal;
}

export interface WebMcpModelContext {
  registerTool: (tool: WebMcpToolDefinition) => Promise<unknown> | void;
  waitForToolsUntil?: (promise: Promise<unknown>) => Promise<unknown> | void;
}

export type WebMcpApiSurface = 'document.modelContext' | 'navigator.modelContext' | 'unsupported';

interface ResolvedModelContext {
  context: WebMcpModelContext;
  surface: Exclude<WebMcpApiSurface, 'unsupported'>;
}

/**
 * Tracks registered tool names per modelContext object instance so route changes
 * and React StrictMode remounts do not duplicate registrations, while fresh test
 * mocks receive a clean registration pass.
 */
const registeredByContext = new WeakMap<object, Set<string>>();

function getModelContext(): ResolvedModelContext | null {
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    return null;
  }

  // Primary modern surface: document.modelContext
  if (typeof document !== 'undefined') {
    const docAny = document as unknown as { modelContext?: WebMcpModelContext };
    if (docAny.modelContext && typeof docAny.modelContext.registerTool === 'function') {
      return { context: docAny.modelContext, surface: 'document.modelContext' };
    }
  }

  // Legacy compatibility fallback only: navigator.modelContext
  if (typeof navigator !== 'undefined') {
    const navAny = navigator as unknown as { modelContext?: WebMcpModelContext };
    if (navAny.modelContext && typeof navAny.modelContext.registerTool === 'function') {
      return { context: navAny.modelContext, surface: 'navigator.modelContext' };
    }
  }

  return null;
}

export function getWebMcpApiSurface(): WebMcpApiSurface {
  return getModelContext()?.surface ?? 'unsupported';
}

export function isWebMcpSupported(): boolean {
  return getModelContext() !== null;
}

export const PUBLIC_WEBMCP_TOOL_NAMES = [
  'get_sbkhush_business_info',
  'get_sbkhush_pricing',
  'search_sbkhush_business_categories',
  'get_sbkhush_public_features',
  'get_sbkhush_registration_info',
] as const;

interface PublicFeatureEntry {
  id: string;
  name: string;
  summary: string;
  capabilities: string[];
  publicUrl?: string;
}

const PUBLIC_FEATURES: readonly PublicFeatureEntry[] = [
  {
    id: 'online_storefront',
    name: 'Online Storefront Builder',
    summary: 'Launch mobile-friendly multi-tenant online stores with structured SEO metadata.',
    capabilities: [
      'Dedicated storefront URLs (/s/your-store)',
      'Custom branding, banners, and category navigation',
      'Guest and customer-account checkout workflows',
      'Product detail pages with Schema.org metadata',
    ],
    publicUrl: 'https://sbkhush.com/features',
  },
  {
    id: 'pos_billing',
    name: 'Counter POS & Billing',
    summary: 'Walk-in counter billing synchronized with online storefront stock.',
    capabilities: [
      'Barcode and SKU product lookup',
      'Cash, wallet, and customer Khata checkout settlements',
      'Thermal receipt printing support',
      'Shared real-time inventory sync between POS and web store',
    ],
    publicUrl: 'https://sbkhush.com/features',
  },
  {
    id: 'inventory_management',
    name: 'Multi-Unit Inventory Management',
    summary: 'Track stock across retail units, supplier purchases, and low-stock thresholds.',
    capabilities: [
      'Multi-unit support (Piece, KG, Gram, Litre, Half-Litre, Packet, Carton)',
      'Supplier purchase invoices and stock adjustments',
      'Low-stock indicators and movement history',
    ],
    publicUrl: 'https://sbkhush.com/features',
  },
  {
    id: 'khata_reporting',
    name: 'Customer Khata & Business Reporting',
    summary: 'Manage credit ledgers, expenses, and PKR profit reports in one workspace.',
    capabilities: [
      'Customer Khata (Udhaar) ledger and recovery tracking',
      'Operating expense recording and COGS calculation',
      'Sales and net profit reporting in PKR',
    ],
    publicUrl: 'https://sbkhush.com/features',
  },
  {
    id: 'payments_fulfillment',
    name: 'Local Payments & Fulfillment Workflows',
    summary: 'Support Pakistan-ready checkout and manual payment verification without mandatory gateways.',
    capabilities: [
      'Cash on Delivery (COD) and Cash at Table / Counter',
      'EasyPaisa, JazzCash, and Bank Transfer / IBFT manual payment details',
      'Customer transaction ID and payment receipt upload for merchant verification',
      'Timed store self-pickup slots with verification workflows',
    ],
    publicUrl: 'https://sbkhush.com/features',
  },
  {
    id: 'restaurant_ordering',
    name: 'Restaurant Digital Ordering',
    summary: 'QR menus, dine-in table ordering, kitchen tickets, and manual payment review.',
    capabilities: [
      'Public digital menu URLs (/r/restaurant-slug/menu)',
      'Table QR ordering and live order management',
      'Kitchen display tickets and food modifier groups',
      'Merchant-configured JazzCash, Easypaisa, Bank Transfer, and Cash checkout',
    ],
    publicUrl: 'https://sbkhush.com/solutions',
  },
  {
    id: 'services_marketplace',
    name: 'Home & Professional Services Marketplace',
    summary: 'Public marketplace for booking local technicians, contractors, and professionals.',
    capabilities: [
      'Public service category directory and provider profiles',
      'Service catalog, bookings, quotations, and technician assignment',
      'Service area coverage and verified review display',
    ],
    publicUrl: 'https://sbkhush.com/services',
  },
  {
    id: 'real_estate',
    name: 'Real Estate & Property Listings',
    summary: 'Public property marketplace and agency workspace for residential and commercial listings.',
    capabilities: [
      'Public property browsing (/properties) and agency storefronts',
      'Houses, plots, flats, shops, offices, and rental listings',
      'CRM lead tracking and deal management for registered agencies',
    ],
    publicUrl: 'https://sbkhush.com/properties',
  },
  {
    id: 'tenant_security',
    name: 'Multi-Tenant Security & Staff Roles',
    summary: 'Isolated merchant workspaces with role-based permissions.',
    capabilities: [
      'Strict per-tenant data isolation using Firebase Authentication and Firestore rules',
      'Role-based access controls for owners, managers, and cashiers',
      'Private storage boundaries for uploaded payment receipts',
    ],
    publicUrl: 'https://sbkhush.com/about',
  },
  {
    id: 'multilingual',
    name: 'Multilingual Public Experience',
    summary: 'Public guides and platform information across languages used in Pakistan.',
    capabilities: ['English (/en)', 'Urdu RTL (/ur)', 'Roman Urdu (/roman-urdu)'],
    publicUrl: 'https://sbkhush.com/en',
  },
];

const READ_ONLY_ANNOTATIONS: WebMcpToolAnnotations = {
  readOnlyHint: true,
  consequentialHint: false,
  idempotentHint: true,
  destructiveHint: false,
  openWorldHint: false,
};

function sanitizeStringArg(value: unknown, maxLen = 120): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function buildPublicWebMcpTools(options?: {
  plans?: SubscriptionPlan[];
  signal?: AbortSignal;
}): WebMcpToolDefinition[] {
  const resolvePlans = (): SubscriptionPlan[] => {
    if (options?.plans && options.plans.length > 0) {
      return options.plans.filter((p) => p.isActive !== false);
    }
    const cached = getCachedActiveSubscriptionPlans();
    if (cached.length > 0) return cached.filter((p) => p.isActive !== false);
    return DEFAULT_SUBSCRIPTION_PLANS.filter((p) => p.isActive !== false);
  };

  return [
    {
      name: 'get_sbkhush_business_info',
      description:
        'Returns verified public business and brand information for SB Khush, including official domain, legal name, support email, supported region, languages, and public discovery links. Read-only.',
      inputSchema: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
      annotations: READ_ONLY_ANNOTATIONS,
      signal: options?.signal,
      execute: async () => {
        try {
          return {
            name: BRAND.name,
            legalName: BRAND.legalName,
            tagline: BRAND.tagline,
            domain: BRAND.domain,
            url: `${BRAND.primaryUrl}/`,
            description:
              'SB Khush is a multi-tenant business management, online storefront, POS billing, inventory, Khata, restaurant ordering, real estate, and services marketplace platform for businesses in Pakistan.',
            serviceRegion: 'Pakistan',
            languages: ['English', 'Urdu', 'Roman Urdu'],
            supportEmail: BRAND.supportEmail,
            llmsTxtUrl: `${BRAND.primaryUrl}/llms.txt`,
            sitemapUrl: `${BRAND.primaryUrl}/sitemap.xml`,
            mainPages: [
              { title: 'Home', url: `${BRAND.primaryUrl}/` },
              { title: 'Features', url: `${BRAND.primaryUrl}/features` },
              { title: 'Pricing', url: `${BRAND.primaryUrl}/pricing` },
              { title: 'About', url: `${BRAND.primaryUrl}/about` },
              { title: 'Contact', url: `${BRAND.primaryUrl}/contact` },
              { title: 'FAQ', url: `${BRAND.primaryUrl}/faq` },
              { title: 'Solutions', url: `${BRAND.primaryUrl}/solutions` },
              { title: 'Services Marketplace', url: `${BRAND.primaryUrl}/services` },
              { title: 'Real Estate & Properties', url: `${BRAND.primaryUrl}/properties` },
              { title: 'Merchant Guides', url: `${BRAND.primaryUrl}/guides` },
            ],
            legalPages: [
              { title: 'Privacy Policy', url: `${BRAND.primaryUrl}/privacy-policy` },
              { title: 'Terms and Conditions', url: `${BRAND.primaryUrl}/terms-and-conditions` },
            ],
          };
        } catch {
          return { error: 'Unable to retrieve SB Khush business information.' };
        }
      },
    },
    {
      name: 'get_sbkhush_pricing',
      description:
        'Returns public SB Khush subscription plan tiers, capacities, and approved PKR pricing status. Unapproved or unfinalized plan prices are withheld and marked as Contact Us for Pricing. Read-only.',
      inputSchema: {
        type: 'object',
        properties: {
          billingCycle: {
            type: 'string',
            enum: ['monthly', 'yearly'],
            description: 'Optional billing interval to summarize (monthly or yearly).',
          },
        },
        additionalProperties: false,
      },
      annotations: READ_ONLY_ANNOTATIONS,
      signal: options?.signal,
      execute: async (args) => {
        try {
          const billingCycle = args?.billingCycle === 'yearly' ? 'yearly' : 'monthly';
          const plans = resolvePlans().map((plan) => {
            const labelInfo = formatPublicPlanPriceLabel(plan, billingCycle);
            const isTrial = plan.id === 'free-trial' || plan.slug === 'free-trial';
            const monthlyApproved = !isTrial && isApprovedPublicPlanPrice(plan.monthlyPrice);
            const yearlyApproved = !isTrial && isApprovedPublicPlanPrice(plan.yearlyPrice);

            const priceStatus = isTrial
              ? 'trial_contact_for_terms'
              : labelInfo.isApproved
                ? 'confirmed'
                : 'contact_for_pricing';

            return {
              id: plan.slug || plan.id,
              name: plan.name,
              description: sanitizePublicPlanDescription(plan.description),
              currency: 'PKR',
              selectedCycle: billingCycle,
              displayPrice: labelInfo.main,
              displayInterval: labelInfo.sub,
              priceStatus,
              monthlyPricePkr: monthlyApproved ? plan.monthlyPrice : null,
              yearlyPricePkr: yearlyApproved ? plan.yearlyPrice : null,
              maxProducts: plan.maxProducts,
              maxStorageMB: plan.maxStorageMB,
              maxStaff: plan.maxStaff,
              pricingUrl: `${BRAND.primaryUrl}/pricing`,
            };
          });

          return {
            currency: 'PKR',
            billingCycle,
            pricingUrl: `${BRAND.primaryUrl}/pricing`,
            pricingNote: `Finalized commercial pricing is confirmed via ${BRAND.primaryUrl}/pricing or ${BRAND.supportEmail}. Plans without published final pricing are labeled "${PUBLIC_PRICING_FALLBACK_LABEL}".`,
            plans,
          };
        } catch {
          return { error: 'Unable to retrieve SB Khush pricing information.' };
        }
      },
    },
    {
      name: 'search_sbkhush_business_categories',
      description:
        'Searches the 6 main SB Khush business categories and 22 supported business types (e.g. restaurant, pharmacy, real estate, clothing, clinic, home services). Omit query to list all categories. Read-only.',
      inputSchema: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Optional search keyword such as restaurant, grocery, clinic, salon, or real estate.',
          },
          categoryId: {
            type: 'string',
            enum: MAIN_BUSINESS_CATEGORIES.map((c) => c.id),
            description: 'Optional main category identifier filter.',
          },
        },
        additionalProperties: false,
      },
      annotations: READ_ONLY_ANNOTATIONS,
      signal: options?.signal,
      execute: async (args) => {
        try {
          const query = sanitizeStringArg(args?.query, 80);
          const categoryId = sanitizeStringArg(args?.categoryId, 60);

          const rawMatches = searchMainBusinessCategories(query, BUSINESS_TYPE_OPTIONS);
          const filteredMatches = categoryId
            ? rawMatches.filter((entry) => entry.category.id === categoryId)
            : rawMatches;

          const categories = filteredMatches.map((entry) => ({
            id: entry.category.id,
            name: entry.category.name,
            shortDescription: entry.category.shortDescription,
            businessTypes: entry.matchingOptions.map((opt) => ({
              id: opt.value,
              label: opt.label,
              description: opt.description,
            })),
          }));

          const totalMatchingBusinessTypes = categories.reduce(
            (sum, cat) => sum + cat.businessTypes.length,
            0
          );

          return {
            query,
            categoryId: categoryId || null,
            totalCategories: categories.length,
            totalMatchingBusinessTypes,
            categories,
          };
        } catch {
          return { error: 'Unable to search SB Khush business categories.' };
        }
      },
    },
    {
      name: 'get_sbkhush_public_features',
      description:
        'Returns verified public platform modules and capabilities available in SB Khush, including online storefronts, POS billing, inventory, Khata, restaurant ordering, services marketplace, real estate, and security. Read-only.',
      inputSchema: {
        type: 'object',
        properties: {
          module: {
            type: 'string',
            description:
              'Optional keyword or module id filter (e.g. pos, restaurant, inventory, services, real_estate, payments).',
          },
        },
        additionalProperties: false,
      },
      annotations: READ_ONLY_ANNOTATIONS,
      signal: options?.signal,
      execute: async (args) => {
        try {
          const moduleFilter = sanitizeStringArg(args?.module, 60).toLowerCase();
          const features = moduleFilter
            ? PUBLIC_FEATURES.filter(
                (f) =>
                  f.id.toLowerCase().includes(moduleFilter) ||
                  f.name.toLowerCase().includes(moduleFilter) ||
                  f.summary.toLowerCase().includes(moduleFilter) ||
                  f.capabilities.some((c) => c.toLowerCase().includes(moduleFilter))
              )
            : PUBLIC_FEATURES;

          return {
            filter: moduleFilter || null,
            count: features.length,
            features: features.map((f) => ({
              id: f.id,
              name: f.name,
              summary: f.summary,
              capabilities: [...f.capabilities],
              publicUrl: f.publicUrl,
            })),
          };
        } catch {
          return { error: 'Unable to retrieve SB Khush public features.' };
        }
      },
    },
    {
      name: 'get_sbkhush_registration_info',
      description:
        'Returns public instructions for the centralized SB Khush signup flow at /register, listing the 4 supported account types, authentication options, and destination dashboards. Read-only.',
      inputSchema: {
        type: 'object',
        properties: {
          accountType: {
            type: 'string',
            enum: ['merchant', 'restaurant_owner', 'service_provider', 'customer'],
            description: 'Optional account type filter to inspect onboarding details.',
          },
        },
        additionalProperties: false,
      },
      annotations: READ_ONLY_ANNOTATIONS,
      signal: options?.signal,
      execute: async (args) => {
        try {
          const rawAccountType = sanitizeStringArg(args?.accountType, 40).toLowerCase();
          const filteredOptions = isAccountType(rawAccountType)
            ? ACCOUNT_TYPE_OPTIONS.filter((o) => o.id === rawAccountType)
            : ACCOUNT_TYPE_OPTIONS;

          return {
            centralizedSignup: true,
            registrationUrl: `${BRAND.primaryUrl}/register`,
            authMethods: ['email_password', 'google'],
            accountTypes: filteredOptions.map((opt) => ({
              id: opt.id,
              label: opt.label,
              description: opt.description,
              destinationLabel: opt.destinationLabel,
              recommendedUrl: `${BRAND.primaryUrl}/register?accountType=${encodeURIComponent(opt.id)}`,
            })),
            notes: [
              'All public signups use the single centralized /register page.',
              'Users choose their account type, authenticate once via email/password or Google, and complete the matching onboarding flow.',
              'Legacy /services/register redirects to /register?accountType=service_provider.',
            ],
          };
        } catch {
          return { error: 'Unable to retrieve SB Khush registration information.' };
        }
      },
    },
  ];
}

export async function registerPublicWebMcpTools(options?: {
  plans?: SubscriptionPlan[];
  signal?: AbortSignal;
}): Promise<{
  supported: boolean;
  surface: WebMcpApiSurface;
  registeredTools: string[];
}> {
  const resolved = getModelContext();
  if (!resolved) {
    return { supported: false, surface: 'unsupported', registeredTools: [] };
  }

  const { context: modelContext, surface } = resolved;
  const ctxKey = modelContext as unknown as object;
  let alreadyRegistered = registeredByContext.get(ctxKey);
  if (!alreadyRegistered) {
    alreadyRegistered = new Set<string>();
    registeredByContext.set(ctxKey, alreadyRegistered);
  }

  const tools = buildPublicWebMcpTools(options);
  const registeredTools: string[] = [];

  const registerTask = (async () => {
    for (const tool of tools) {
      if (options?.signal?.aborted) break;
      if (alreadyRegistered!.has(tool.name)) {
        registeredTools.push(tool.name);
        continue;
      }
      try {
        await Promise.resolve(modelContext.registerTool(tool));
        alreadyRegistered!.add(tool.name);
        registeredTools.push(tool.name);
      } catch {
        // Unsupported option or duplicate registration; fail gracefully without breaking UI
      }
    }
  })();

  if (typeof modelContext.waitForToolsUntil === 'function') {
    try {
      await Promise.resolve(modelContext.waitForToolsUntil(registerTask));
    } catch {
      await registerTask;
    }
  } else {
    await registerTask;
  }

  return { supported: true, surface, registeredTools };
}

/**
 * Stable app-level React hook (safe to invoke once at App root or idempotently elsewhere).
 * Repeated mounts against the same modelContext instance will not duplicate registrations.
 */
export function usePublicWebMcpTools(options?: {
  plans?: SubscriptionPlan[];
  enabled?: boolean;
}): void {
  const enabled = options?.enabled !== false;
  const plans = options?.plans;

  useEffect(() => {
    if (!enabled || !isWebMcpSupported()) return;
    const controller = new AbortController();
    void registerPublicWebMcpTools({ plans, signal: controller.signal });
    return () => {
      controller.abort();
    };
  }, [enabled, plans]);
}
