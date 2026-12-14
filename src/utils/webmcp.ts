import { useEffect } from 'react';
import { BRAND } from '../config/brand';
import { ALL_INDUSTRY_META } from '../config/industryConfig';
import { DEFAULT_SUBSCRIPTION_PLANS } from '../data/seedData';
import { getCachedActiveSubscriptionPlans } from '../services/platformService';
import { SubscriptionPlan } from '../types';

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

interface DocumentModelContext {
  registerTool: (tool: WebMcpToolDefinition) => Promise<unknown> | void;
}

function getDocumentModelContext(): DocumentModelContext | null {
  if (typeof document === 'undefined') return null;
  if (typeof window !== 'undefined' && window.isSecureContext === false) return null;
  const docAny = document as unknown as { modelContext?: DocumentModelContext };
  if (docAny.modelContext && typeof docAny.modelContext.registerTool === 'function') {
    return docAny.modelContext;
  }
  return null;
}

export function isWebMcpSupported(): boolean {
  return getDocumentModelContext() !== null;
}

export const PUBLIC_WEBMCP_TOOL_NAMES = [
  'sbkhush_get_platform_overview',
  'sbkhush_list_public_pages',
  'sbkhush_get_pricing_plans',
  'sbkhush_list_industry_solutions',
] as const;

export async function registerPublicWebMcpTools(options?: {
  plans?: SubscriptionPlan[];
  signal?: AbortSignal;
}): Promise<{ supported: boolean; registeredTools: string[] }> {
  const modelContext = getDocumentModelContext();
  if (!modelContext) {
    return { supported: false, registeredTools: [] };
  }

  const resolvedPlans = (): SubscriptionPlan[] => {
    if (options?.plans && options.plans.length > 0) {
      return options.plans.filter((p) => p.isActive !== false);
    }
    const cached = getCachedActiveSubscriptionPlans();
    if (cached.length > 0) return cached;
    return DEFAULT_SUBSCRIPTION_PLANS.filter((p) => p.isActive !== false);
  };

  const tools: WebMcpToolDefinition[] = [
    {
      name: 'sbkhush_get_platform_overview',
      description:
        'Returns verified public overview information for SB Khush, including core platform capabilities, supported payment/fulfillment workflows, and official support contact.',
      inputSchema: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
      annotations: {
        readOnlyHint: true,
        consequentialHint: false,
        idempotentHint: true,
      },
      signal: options?.signal,
      execute: async () => ({
        name: BRAND.name,
        domain: BRAND.domain,
        url: `${BRAND.primaryUrl}/`,
        summary:
          'SB Khush is a multi-tenant ecommerce management software and POS platform for retail stores and service businesses.',
        capabilities: [
          'Online Storefront Builder (/s/shop-slug)',
          'Counter POS Billing & Thermal Receipt Printing',
          'Multi-Unit Inventory Management (Piece, KG, Gram, Litre, Packet, Carton)',
          'Customer Khata (Udhaar) & Net Profit Reporting',
          'Cash on Delivery, EasyPaisa, JazzCash, IBFT & Timed Self-Pickup Slots',
        ],
        supportEmail: BRAND.supportEmail,
        llmsTxtUrl: `${BRAND.primaryUrl}/llms.txt`,
      }),
    },
    {
      name: 'sbkhush_list_public_pages',
      description:
        'Lists the verified public and legal URLs on sbkhush.com along with their Markdown and llms.txt discovery endpoints.',
      inputSchema: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
      annotations: {
        readOnlyHint: true,
        consequentialHint: false,
        idempotentHint: true,
      },
      signal: options?.signal,
      execute: async () => ({
        llmsTxt: 'https://sbkhush.com/llms.txt',
        mainPages: [
          { title: 'Home', url: 'https://sbkhush.com/', supportsMarkdown: true },
          { title: 'Features', url: 'https://sbkhush.com/features', supportsMarkdown: true },
          { title: 'Pricing', url: 'https://sbkhush.com/pricing', supportsMarkdown: true },
          { title: 'About', url: 'https://sbkhush.com/about', supportsMarkdown: true },
          { title: 'Contact', url: 'https://sbkhush.com/contact', supportsMarkdown: true },
          { title: 'FAQ', url: 'https://sbkhush.com/faq', supportsMarkdown: true },
        ],
        legalPages: [
          { title: 'Privacy Policy', url: 'https://sbkhush.com/privacy-policy', supportsMarkdown: true },
          {
            title: 'Terms and Conditions',
            url: 'https://sbkhush.com/terms-and-conditions',
            supportsMarkdown: true,
          },
        ],
      }),
    },
    {
      name: 'sbkhush_get_pricing_plans',
      description:
        'Returns public SB Khush PKR subscription plans, billing intervals, and catalog/storage/staff limits.',
      inputSchema: {
        type: 'object',
        properties: {
          billingCycle: {
            type: 'string',
            enum: ['monthly', 'yearly'],
            description: 'Optional billing cycle filter.',
          },
        },
        additionalProperties: false,
      },
      annotations: {
        readOnlyHint: true,
        consequentialHint: false,
        idempotentHint: true,
      },
      signal: options?.signal,
      execute: async (args) => {
        const cycle = args?.billingCycle === 'yearly' ? 'yearly' : 'monthly';
        const plans = resolvedPlans().map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          currency: 'PKR',
          selectedCycle: cycle,
          monthlyPricePkr: p.monthlyPrice,
          yearlyPricePkr: p.yearlyPrice,
          maxProducts: p.maxProducts,
          maxStorageMB: p.maxStorageMB,
          maxStaff: p.maxStaff,
          pricingUrl: 'https://sbkhush.com/pricing',
        }));
        return { currency: 'PKR', plans };
      },
    },
    {
      name: 'sbkhush_list_industry_solutions',
      description:
        'Lists the 12 public business industry blueprints supported by SB Khush (retail stores and service businesses).',
      inputSchema: {
        type: 'object',
        properties: {
          group: {
            type: 'string',
            enum: ['retail', 'service'],
            description: 'Optional filter between retail or service industries.',
          },
        },
        additionalProperties: false,
      },
      annotations: {
        readOnlyHint: true,
        consequentialHint: false,
        idempotentHint: true,
      },
      signal: options?.signal,
      execute: async (args) => {
        const groupFilter = args?.group === 'retail' || args?.group === 'service' ? args.group : null;
        const items = ALL_INDUSTRY_META.filter((m) => (groupFilter ? m.group === groupFilter : true)).map(
          (m) => ({
            id: m.id,
            label: m.label,
            group: m.group,
            publicRoutePrefix: m.publicPrefix,
            description: m.description,
          })
        );
        return { count: items.length, industries: items };
      },
    },
  ];

  const registeredTools: string[] = [];
  for (const tool of tools) {
    if (options?.signal?.aborted) break;
    try {
      await Promise.resolve(modelContext.registerTool(tool));
      registeredTools.push(tool.name);
    } catch {
      // Unsupported browser or duplicate registration; fail gracefully without breaking UI
    }
  }

  return { supported: true, registeredTools };
}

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
