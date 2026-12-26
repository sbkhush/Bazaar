import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  getWebMcpApiSurface,
  isWebMcpSupported,
  PUBLIC_WEBMCP_TOOL_NAMES,
  registerPublicWebMcpTools,
} from '../src/utils/webmcp';
import { buildPlatformSeoTags } from '../src/utils/seo';
import { renderPublicPageMarkdown } from '../src/utils/publicMarkdown';
import { SEO_SOLUTIONS } from '../src/data/seoSolutionsData';
import { DEFAULT_SUBSCRIPTION_PLANS } from '../src/data/seedData';

const ROOT = process.cwd();

function restoreGlobals(prev: { doc: unknown; win: unknown; navDescriptor?: PropertyDescriptor }) {
  if (prev.doc === undefined) delete (globalThis as any).document;
  else (globalThis as any).document = prev.doc;

  if (prev.navDescriptor) {
    Object.defineProperty(globalThis, 'navigator', prev.navDescriptor);
  }

  if (prev.win === undefined) delete (globalThis as any).window;
  else (globalThis as any).window = prev.win;
}

describe('SB Khush AI Agent Readiness (WebMCP, Organization Schema & Pricing Consistency)', () => {
  it('registers all 5 required read-only tools idempotently on document.modelContext and supports waitForToolsUntil', async () => {
    const prev = {
      doc: (globalThis as any).document,
      win: (globalThis as any).window,
    };
    const registered: any[] = [];
    let waitCalled = false;

    (globalThis as any).document = {
      modelContext: {
        registerTool: async (tool: any) => {
          registered.push(tool);
        },
        waitForToolsUntil: async (promise: Promise<unknown>) => {
          waitCalled = true;
          await promise;
        },
      },
    };
    (globalThis as any).window = { isSecureContext: true };

    try {
      expect(getWebMcpApiSurface()).toBe('document.modelContext');
      expect(isWebMcpSupported()).toBe(true);

      const first = await registerPublicWebMcpTools();
      const second = await registerPublicWebMcpTools();

      expect(first.supported).toBe(true);
      expect(first.surface).toBe('document.modelContext');
      expect(waitCalled).toBe(true);
      expect(first.registeredTools).toEqual([
        'get_sbkhush_business_info',
        'get_sbkhush_pricing',
        'search_sbkhush_business_categories',
        'get_sbkhush_public_features',
        'get_sbkhush_registration_info',
      ]);
      expect(second.registeredTools).toEqual(first.registeredTools);
      // Idempotent: second registration against same context does not duplicate registerTool calls
      expect(registered).toHaveLength(5);

      for (const tool of registered) {
        expect(tool.description.length).toBeGreaterThan(40);
        expect(tool.inputSchema?.type).toBe('object');
        expect(tool.annotations?.readOnlyHint).toBe(true);
        expect(tool.annotations?.consequentialHint).toBe(false);
        expect(tool.annotations?.destructiveHint).toBe(false);
        expect(tool.annotations?.openWorldHint).toBe(false);
      }

      // 1. Business info
      const bizTool = registered.find((t) => t.name === 'get_sbkhush_business_info');
      const biz = await bizTool.execute();
      expect(biz.name).toBe('SB Khush');
      expect(biz.legalName).toBe('SB Khush Commerce Technologies');
      expect(biz.url).toBe('https://sbkhush.com/');
      expect(biz.supportEmail).toBe('support@sbkhush.com');
      expect(biz.telephone).toBeUndefined();
      expect(biz.address).toBeUndefined();

      // 2. Pricing — must expose approved PKR pricing and NEVER leak unapproved legacy prices
      const pricingTool = registered.find((t) => t.name === 'get_sbkhush_pricing');
      const pricing = await pricingTool.execute({ billingCycle: 'monthly' });
      const pricingJson = JSON.stringify(pricing);
      expect(pricingJson).not.toMatch(/\b799\b|1,?499|2,?499|7,?990|14,?990|24,?990/);
      expect(pricingJson).not.toMatch(/14[-\s]?day|per verified CNIC/i);
      const growth = pricing.plans.find((p: any) => p.id === 'growth-business');
      expect(growth?.monthlyPricePkr).toBe(1000);
      expect(growth?.displayPrice).toBe('Rs. 1,000');

      // 3. Business categories search
      const catTool = registered.find((t) => t.name === 'search_sbkhush_business_categories');
      const allCats = await catTool.execute({});
      expect(allCats.totalCategories).toBe(6);
      expect(allCats.totalMatchingBusinessTypes).toBe(22);
      const restCats = await catTool.execute({ query: 'restaurant' });
      expect(restCats.totalMatchingBusinessTypes).toBeGreaterThanOrEqual(1);
      expect(restCats.categories[0].id).toBe('food_hospitality');
      const emptyCats = await catTool.execute({ query: 'zzznonexistentcategory' });
      expect(emptyCats.totalCategories).toBe(0);
      expect(emptyCats.totalMatchingBusinessTypes).toBe(0);

      // 4. Public features
      const featTool = registered.find((t) => t.name === 'get_sbkhush_public_features');
      const allFeatures = await featTool.execute({});
      expect(allFeatures.count).toBeGreaterThanOrEqual(8);
      const reFeatures = await featTool.execute({ module: 'real_estate' });
      expect(reFeatures.count).toBe(1);
      expect(reFeatures.features[0].id).toBe('real_estate');

      // 5. Registration info
      const regTool = registered.find((t) => t.name === 'get_sbkhush_registration_info');
      const regInfo = await regTool.execute({});
      expect(regInfo.centralizedSignup).toBe(true);
      expect(regInfo.registrationUrl).toBe('https://sbkhush.com/register');
      expect(regInfo.authMethods).toEqual(['email_password', 'google']);
      expect(regInfo.accountTypes).toHaveLength(4);
      const filteredReg = await regTool.execute({ accountType: 'restaurant_owner' });
      expect(filteredReg.accountTypes).toHaveLength(1);
      expect(filteredReg.accountTypes[0].id).toBe('restaurant_owner');
    } finally {
      restoreGlobals(prev);
    }
  });

  it('falls back to legacy navigator.modelContext when document.modelContext is absent, and rejects insecure contexts', async () => {
    const prev = {
      doc: (globalThis as any).document,
      win: (globalThis as any).window,
      navDescriptor: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    };
    const navRegistered: string[] = [];

    delete (globalThis as any).document;
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        modelContext: {
          registerTool: async (tool: any) => {
            navRegistered.push(tool.name);
          },
        },
      },
    });
    (globalThis as any).window = { isSecureContext: true };

    try {
      expect(getWebMcpApiSurface()).toBe('navigator.modelContext');
      const res = await registerPublicWebMcpTools();
      expect(res.supported).toBe(true);
      expect(res.surface).toBe('navigator.modelContext');
      expect(navRegistered).toEqual([...PUBLIC_WEBMCP_TOOL_NAMES]);

      // Insecure HTTP context must return unsupported cleanly
      (globalThis as any).window = { isSecureContext: false };
      expect(isWebMcpSupported()).toBe(false);
      const insecureRes = await registerPublicWebMcpTools();
      expect(insecureRes).toEqual({
        supported: false,
        surface: 'unsupported',
        registeredTools: [],
      });
    } finally {
      restoreGlobals(prev);
    }
  });

  it('exposes approved live pricing in get_sbkhush_pricing without blocking legitimate custom prices', async () => {
    const prev = {
      doc: (globalThis as any).document,
      win: (globalThis as any).window,
    };
    const registered: any[] = [];
    (globalThis as any).document = {
      modelContext: {
        registerTool: async (tool: any) => {
          registered.push(tool);
        },
      },
    };
    (globalThis as any).window = { isSecureContext: true };

    try {
      const approvedPlan = {
        ...DEFAULT_SUBSCRIPTION_PLANS[1],
        id: 'approved-custom',
        slug: 'approved-custom',
        monthlyPrice: 3500,
        yearlyPrice: 35000,
      };
      await registerPublicWebMcpTools({ plans: [approvedPlan] });
      const pricingTool = registered.find((t) => t.name === 'get_sbkhush_pricing');
      const payload = await pricingTool.execute({ billingCycle: 'monthly' });
      expect(payload.plans[0].monthlyPricePkr).toBe(3500);
      expect(payload.plans[0].priceStatus).toBe('confirmed');
      expect(payload.plans[0].displayPrice).toBe('Rs. 3,500');
    } finally {
      restoreGlobals(prev);
    }
  });

  it('maintains one complete canonical Organization JSON-LD node across index.html and runtime SEO tags', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');
    const jsonLdMatch = html.match(
      /<script id="dynamic-seo-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/
    );
    expect(jsonLdMatch).toBeTruthy();
    const parsed = JSON.parse(jsonLdMatch![1]);
    const htmlOrgs = parsed['@graph'].filter((n: any) => n['@type'] === 'Organization');
    expect(htmlOrgs).toHaveLength(1);
    const htmlOrg = htmlOrgs[0];
    expect(htmlOrg['@id']).toBe('https://sbkhush.com/#organization');
    expect(htmlOrg.name).toBe('SB Khush');
    expect(htmlOrg.alternateName).toBe('SB Khush Commerce Technologies');
    expect(htmlOrg.description).toBeTruthy();
    expect(htmlOrg.url).toBe('https://sbkhush.com/');
    expect(htmlOrg.logo?.url).toBe('https://sbkhush.com/pwa-512x512.png');
    expect(htmlOrg.email).toBe('support@sbkhush.com');
    expect(htmlOrg.contactPoint?.areaServed).toBe('PK');
    expect(htmlOrg.telephone).toBeUndefined();
    expect(htmlOrg.address).toBeUndefined();

    const tags = buildPlatformSeoTags({ canonicalUrl: 'https://sbkhush.com/' });
    expect(tags.jsonLd.publisher).toEqual({ '@id': 'https://sbkhush.com/#organization' });
    const runtimeOrgs = tags.extraJsonLd!['@graph'].filter((n: any) => n['@type'] === 'Organization');
    expect(runtimeOrgs).toHaveLength(1);
    expect(runtimeOrgs[0].alternateName).toBe('SB Khush Commerce Technologies');
    expect(runtimeOrgs[0].description).toBeTruthy();
    expect(runtimeOrgs[0].contactPoint?.areaServed).toBe('PK');
    expect(runtimeOrgs[0].telephone).toBeUndefined();
    expect(runtimeOrgs[0].address).toBeUndefined();
  });

  it('keeps publicMarkdown pricing and solutions counts consistent and never publishes a fake MCP server card', () => {
    const pricingMd = renderPublicPageMarkdown('/pricing') || '';
    expect(pricingMd).not.toMatch(/\b799\b|1,?499|2,?499|14[-\s]?day|per verified CNIC/i);
    expect(pricingMd).toContain('90-day Free Trial');
    expect(pricingMd).toContain('Rs. 1,000');
    expect(pricingMd).toContain('Rs. 2,500');

    const solutionsMd = renderPublicPageMarkdown('/solutions') || '';
    expect(solutionsMd).toContain(`All ${SEO_SOLUTIONS.length} Solution Pages`);

    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');
    expect(appSrc).toContain('<WebMcpRegistrar />');

    expect(fs.existsSync(path.join(ROOT, 'public/.well-known/mcp/server-card.json'))).toBe(false);
    const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf-8');
    expect(serverSrc).toContain("req.path.startsWith('/.well-known/')");
  });
});
