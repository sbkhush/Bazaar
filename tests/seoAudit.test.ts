import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildPlatformSeoTags, buildShopSeoTags } from '../src/utils/seo';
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
  getMeasurementId,
  initAnalytics,
  trackBeginCheckout,
  trackContactSubmission,
  trackLogin,
  trackPurchase,
  trackSignUp,
  trackSubscriptionSelection,
} from '../src/utils/analytics';

const ROOT = process.cwd();

describe('SB Khush Technical & On-Page SEO Audit', () => {
  it('configures index.html with canonical, meta tags, non-blocking fonts, and valid JSON-LD @graph', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');

    expect(html).toContain('SB Khush – Ecommerce Management Software &amp; POS Platform');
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
    expect(robots).toContain('Disallow: /super-admin');
    expect(robots).toContain('Disallow: /dashboard');
    expect(robots).toContain('Disallow: /login');
    expect(robots).toContain('Disallow: /register');
    expect(robots).toContain('Disallow: /checkout');
    expect(robots).toContain('Disallow: /api/');
    expect(robots).toContain('Sitemap: https://sbkhush.com/sitemap.xml');
  });

  it('configures sitemap.xml with lastmod dates and excludes noindex routes', () => {
    const sitemap = fs.readFileSync(path.join(ROOT, 'public/sitemap.xml'), 'utf-8');
    const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);

    expect(urls).toEqual([
      'https://sbkhush.com/',
      'https://sbkhush.com/features',
      'https://sbkhush.com/pricing',
      'https://sbkhush.com/about',
      'https://sbkhush.com/contact',
      'https://sbkhush.com/faq',
      'https://sbkhush.com/privacy-policy',
      'https://sbkhush.com/terms-and-conditions',
    ]);

    const lastmods = [...sitemap.matchAll(/<lastmod>(.*?)<\/lastmod>/g)].map((m) => m[1]);
    expect(lastmods.length).toBe(urls.length);
    expect(sitemap).not.toContain('/register');
    expect(sitemap).not.toContain('/login');
    expect(sitemap).not.toContain('/dashboard');
  });

  it('classifies known routes vs real 404 paths accurately', () => {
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

    expect(tags.title).toBe('SB Khush – Ecommerce Management Software & POS Platform');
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
    expect(software.offers?.length).toBeGreaterThanOrEqual(4);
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

  it('registers read-only WebMCP tools via document.modelContext and falls back cleanly on unsupported browsers', async () => {
    const webmcpSrc = fs.readFileSync(path.join(ROOT, 'src/utils/webmcp.ts'), 'utf-8');
    expect(webmcpSrc).toContain('document');
    expect(webmcpSrc).not.toContain('navigator.modelContext');

    // Unsupported environment (Node / non-WebMCP browser)
    expect(isWebMcpSupported()).toBe(false);
    const fallbackResult = await registerPublicWebMcpTools();
    expect(fallbackResult).toEqual({ supported: false, registeredTools: [] });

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
      expect(res.registeredTools).toEqual([...PUBLIC_WEBMCP_TOOL_NAMES]);
      expect(registered.every((t) => t.annotations?.readOnlyHint === true)).toBe(true);
      expect(registered.every((t) => t.annotations?.consequentialHint === false)).toBe(true);

      const pricingTool = registered.find((t) => t.name === 'sbkhush_get_pricing_plans');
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
});
