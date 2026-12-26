import { BRAND, DEFAULT_PLATFORM_PRIVACY_POLICY, DEFAULT_PLATFORM_TERMS } from '../config/brand';
import { DEFAULT_SUBSCRIPTION_PLANS } from '../data/seedData';
import { ALL_INDUSTRY_META } from '../config/industryConfig';
import { PlatformSettings, SubscriptionPlan } from '../types';
import { getConfiguredSocialLinks } from './socialLinks';
import { normalizePathname } from './seoRoutes';
import { formatPublicPlanPriceLabel, sanitizePublicPlanDescription } from './pricingDisplay';

import { getSeoSolutionBySlug, SEO_SOLUTIONS } from '../data/seoSolutionsData';
import { getSeoCityBySlug, SEO_CITIES } from '../data/seoCitiesData';
import { getSeoGuideBySlug, SEO_GUIDES } from '../data/seoGuidesData';
import { getMultilingualSeoPage, SeoLocaleSlug, SeoSubPageKey } from '../data/seoMultilingualData';
import {
  ALL_PAKISTAN_PROVINCES,
  buildLocationPath,
  buildProvincePath,
  getLocationNodeBySlugs,
  getLocationsByProvince,
  getProvinceBySlug,
} from '../data/pakistanHierarchy';
import {
  getSeoBusinessCategoryBySlug,
  resolveCategoryLocationPageData,
} from '../data/seoCategoryLocationData';

export const PUBLIC_MARKDOWN_ROUTES = new Set<string>([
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
]);

export function isPublicMarkdownSupportedPath(rawPath: string): boolean {
  const canonicalPath = getCanonicalPublicPath(rawPath);
  if (PUBLIC_MARKDOWN_ROUTES.has(canonicalPath)) return true;
  const segments = canonicalPath.split('/').filter(Boolean);
  if (segments.length === 2) {
    if (segments[0] === 'solutions') return Boolean(getSeoSolutionBySlug(segments[1]));
    if (segments[0] === 'business-software') return Boolean(getProvinceBySlug(segments[1]));
    if (segments[0] === 'cities') return Boolean(getSeoCityBySlug(segments[1]));
    if (segments[0] === 'guides') return Boolean(getSeoGuideBySlug(segments[1]));
  }
  if (segments[0] === 'business-software' && segments.length === 3) {
    return Boolean(getLocationNodeBySlugs(segments[1], segments[2]));
  }
  if (segments[0] === 'business-software' && segments.length === 4) {
    return Boolean(
      getLocationNodeBySlugs(segments[1], segments[2]) &&
        getSeoBusinessCategoryBySlug(segments[3])
    );
  }
  return false;
}

const PLACEHOLDER_PHONE_VALUES = new Set(['+92 300 0000000', '+923000000000', '03000000000', '0300 0000000']);

export function getCanonicalPublicPath(rawPath: string): string {
  const clean = normalizePathname(rawPath).toLowerCase();
  if (clean === '/privacy') return '/privacy-policy';
  if (clean === '/terms') return '/terms-and-conditions';
  return clean || '/';
}

export function buildAgentLinkHeader(rawPath: string): string {
  const canonicalPath = getCanonicalPublicPath(rawPath);
  const canonicalUrl = `https://sbkhush.com${canonicalPath === '/' ? '/' : canonicalPath}`;
  return [
    '<https://sbkhush.com/llms.txt>; rel="describedby"; type="text/plain"',
    `<${canonicalUrl}>; rel="alternate"; type="text/markdown"`,
  ].join(', ');
}

/**
 * Parses an HTTP Accept header with quality values and returns true only when
 * the caller explicitly asks for text/markdown with equal or higher priority than HTML.
 */
export function wantsMarkdownResponse(acceptHeader?: string): boolean {
  const raw = String(acceptHeader || '').trim().toLowerCase();
  if (!raw || !raw.includes('text/markdown')) return false;

  let mdWeight = -1;
  let htmlWeight = -1;

  for (const part of raw.split(',')) {
    const segments = part.trim().split(';').map((s) => s.trim());
    const media = segments[0];
    if (!media) continue;

    let q = 1;
    for (const param of segments.slice(1)) {
      if (param.startsWith('q=')) {
        const parsed = Number(param.slice(2));
        if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) {
          q = parsed;
        }
      }
    }

    if (media === 'text/markdown') {
      mdWeight = Math.max(mdWeight, q);
    } else if (media === 'text/html' || media === 'application/xhtml+xml') {
      htmlWeight = Math.max(htmlWeight, q);
    }
  }

  return mdWeight > 0 && mdWeight >= htmlWeight;
}

export function renderPublicPageMarkdown(
  rawPath: string,
  options?: {
    platformSettings?: Partial<PlatformSettings> | null;
    plans?: SubscriptionPlan[];
  }
): string | null {
  const canonicalPath = getCanonicalPublicPath(rawPath);
  if (!isPublicMarkdownSupportedPath(canonicalPath)) {
    return null;
  }

  const stg = options?.platformSettings;
  const brandName = (stg?.platformName || BRAND.name).trim();
  const supportEmail = (stg?.supportEmail || BRAND.supportEmail).trim();
  const rawPhone = (stg?.supportPhone || '').trim();
  const safePhone = rawPhone && !PLACEHOLDER_PHONE_VALUES.has(rawPhone) ? rawPhone : '';
  const activePlans = (
    options?.plans && options.plans.length > 0 ? options.plans : DEFAULT_SUBSCRIPTION_PLANS
  ).filter((p) => p.isActive !== false);
  const socialEntries = getConfiguredSocialLinks(stg?.socialLinks).filter(
    (entry) => entry.platform !== 'whatsapp'
  );

  const footerMarkdown = [
    '## Navigation & Legal Links',
    '- [Homepage](https://sbkhush.com/)',
    '- [Features](https://sbkhush.com/features)',
    '- [Pricing](https://sbkhush.com/pricing)',
    '- [About](https://sbkhush.com/about)',
    '- [Contact](https://sbkhush.com/contact)',
    '- [FAQ](https://sbkhush.com/faq)',
    '- [Privacy Policy](https://sbkhush.com/privacy-policy)',
    '- [Terms and Conditions](https://sbkhush.com/terms-and-conditions)',
    '- [Agent Index (llms.txt)](https://sbkhush.com/llms.txt)',
  ].join('\n');

  switch (canonicalPath) {
    case '/': {
      return [
        `# ${brandName} – Smart Business & Shop Management Platform`,
        '',
        '> SB Khush is a smart business and shop management platform that helps businesses manage their operations digitally.',
        '',
        '## Core Capabilities',
        '- **Online Store Management Software**: Dedicated storefront URLs (`/s/your-store`), structured Schema.org metadata, category navigation, and mobile checkout.',
        '- **POS Software Pakistan**: Walk-in counter billing with barcode/SKU search, cash or mobile wallet settlements, and thermal invoice printing.',
        '- **Inventory Management Software**: Multi-unit tracking (Piece, KG, Gram, Litre, Half-Litre, Packet, Carton), supplier purchases, and real-time POS + web stock sync.',
        '- **Khata & Ecommerce Admin Dashboard**: Customer Udhaar ledgers, expenses, COGS, staff permissions, and PKR net profit reports.',
        '',
        '## Supported Industries',
        ...ALL_INDUSTRY_META.map((item) => `- **${item.label}**: ${item.description}`),
        '',
        '## Supported Checkout & Fulfillment Methods',
        '- Cash on Delivery (COD)',
        '- EasyPaisa Mobile Wallet',
        '- JazzCash Mobile Wallet',
        '- Bank Transfer / IBFT (with private receipt verification)',
        '- Timed Store Self-Pickup (with capacity slots & 6-digit OTP verification)',
        '',
        '## Contact',
        `- Support Email: ${supportEmail}`,
        ...(safePhone ? [`- Phone: ${safePhone}`] : []),
        ...(socialEntries.length > 0
          ? socialEntries.map((s) => `- ${s.label}: ${s.url}`)
          : []),
        '',
        footerMarkdown,
      ].join('\n');
    }

    case '/features': {
      return [
        `# ${brandName} Features – Ecommerce Admin Dashboard, POS & Inventory Software`,
        '',
        'Explore the core business management software modules included in SB Khush:',
        '',
        '## 1. Online Store Management Software',
        '- Dedicated storefront URLs (`/s/your-store`) with customizable branding and banners.',
        '- Structured `Store` and `Product` JSON-LD metadata.',
        '- Guest and customer-account checkout flows.',
        '',
        '## 2. POS Software Pakistan & Counter Billing',
        '- Fast walk-in billing with barcode/SKU lookup.',
        '- Cash, EasyPaisa, JazzCash, and Khata settlements.',
        '- Shared stock synchronization between counter POS and online store.',
        '',
        '## 3. Inventory Management Software',
        '- Multi-unit tracking across Piece, KG, Gram, Litre, Half-Litre, Packet, and Carton.',
        '- Supplier purchase invoices and low-stock indicators.',
        '',
        '## 4. Ecommerce Admin Dashboard & Khata Ledger',
        '- Customer Udhaar / credit ledger and recovery tracking.',
        '- COGS, operating expenses, and net profit reporting in PKR.',
        '',
        '## 5. Multi-Tenant Isolation & Staff Roles',
        '- Role-based cashier and manager permissions with strict Firebase tenant isolation.',
        '',
        footerMarkdown,
      ].join('\n');
    }

    case '/pricing': {
      const planLines = activePlans.map((p) => {
        const productCap = p.maxProducts === -1 ? 'Unlimited active products' : `Up to ${p.maxProducts} active products`;
        const priceInfo = formatPublicPlanPriceLabel(p, 'monthly');
        const pricingLine = priceInfo.isApproved
          ? `${priceInfo.main}${priceInfo.sub ? ` (${priceInfo.sub})` : ''}`
          : `${priceInfo.main} — ${priceInfo.sub}`;
        return [
          `### ${p.name}`,
          `- **Pricing**: ${pricingLine}`,
          `- **Capacity**: ${productCap}, ${p.maxStorageMB} MB storage, up to ${p.maxStaff} team member(s)`,
          `- **Summary**: ${sanitizePublicPlanDescription(p.description)}`,
        ].join('\n');
      });

      return [
        `# ${brandName} Pricing – Business Management Plans`,
        '',
        'Start with a 90-day Free Trial (100 products, 1 team member, 1000 MB storage). Upgrade monthly in PKR to Growth Business (Rs. 1,000/month) or Enterprise Pro (Rs. 2,500/month).',
        '',
        '## Active Subscription Plans',
        ...planLines,
        '',
        footerMarkdown,
      ].join('\n');
    }

    case '/about': {
      return [
        `# About ${brandName}`,
        '',
        'SB Khush is a multi-tenant ecommerce management software and POS platform built so independent retail and service businesses can run their online storefront, physical counter billing, inventory ledger, and customer Khata from one workspace.',
        '',
        '## Architecture Principles',
        '- **Strict Tenant Security**: Isolated tenant collections, role-based staff permissions, and private payment proof storage.',
        '- **Industry Blueprints**: Retail stores, cosmetics, clothing, electronics, chemist/medical stores, dairy delivery, gyms, clinics, car washes, car showrooms, barber salons, restaurants, home services, and real estate agencies.',
        '',
        footerMarkdown,
      ].join('\n');
    }

    case '/contact': {
      return [
        `# Contact ${brandName}`,
        '',
        'Reach our onboarding and merchant support team for store setup, catalog migration, POS billing configuration, or pricing inquiries.',
        '',
        '## Verified Contact Channels',
        `- **Support Email**: ${supportEmail}`,
        ...(safePhone ? [`- **Phone**: ${safePhone}`] : []),
        `- **Website**: https://sbkhush.com/`,
        ...(socialEntries.length > 0
          ? socialEntries.map((s) => `- **${s.label}**: ${s.url}`)
          : []),
        '',
        footerMarkdown,
      ].join('\n');
    }

    case '/faq': {
      return [
        `# ${brandName} Frequently Asked Questions`,
        '',
        '## How do I get started with SB Khush?',
        'Register your business, choose your industry category, and set up your storefront, catalog, POS billing, or service listings. Contact us for current onboarding and pricing details.',
        '',
        '## What happens to my store data if my plan changes?',
        'Your products, categories, customer Khata ledger, and order records remain preserved inside your workspace.',
        '',
        '## How do Pakistani customers pay on my online storefront?',
        'Shoppers can select Cash on Delivery, Store Self-Pickup with timed slots, or upload payment confirmation screenshots for EasyPaisa, JazzCash, and IBFT bank transfers.',
        '',
        '## Does POS billing automatically deduct from online store inventory?',
        'Yes. Counter POS sales and online storefront orders share one real-time inventory ledger.',
        '',
        '## Is every business workspace isolated from other stores?',
        'Yes. Each tenant operates inside strict Firebase Authentication and Firestore isolation boundaries.',
        '',
        footerMarkdown,
      ].join('\n');
    }

    case '/privacy-policy': {
      const policyText =
        stg?.privacyPolicyContent && stg.privacyPolicyContent.trim()
          ? stg.privacyPolicyContent.trim()
          : DEFAULT_PLATFORM_PRIVACY_POLICY;
      return [
        `# ${brandName} Privacy Policy`,
        '',
        policyText,
        '',
        footerMarkdown,
      ].join('\n');
    }

    case '/terms-and-conditions': {
      const termsText =
        stg?.termsContent && stg.termsContent.trim()
          ? stg.termsContent.trim()
          : DEFAULT_PLATFORM_TERMS;
      return [
        `# ${brandName} Terms & Conditions`,
        '',
        termsText,
        '',
        footerMarkdown,
      ].join('\n');
    }

    case '/solutions': {
      return [
        `# ${brandName} Solutions – ${SEO_SOLUTIONS.length} Industry & Commerce Workflows Across Pakistan`,
        '',
        'Choose your retail or service business category for tailored storefront, POS, Khata, and inventory workflows.',
        '',
        `## All ${SEO_SOLUTIONS.length} Solution Pages`,
        ...SEO_SOLUTIONS.map((s) => `- [${s.h1}](https://sbkhush.com/solutions/${s.slug}) — ${s.heroSummary}`),
        '',
        footerMarkdown,
      ].join('\n');
    }

    case '/business-software': {
      return [
        `# ${brandName} Across All Pakistan – Provinces, Divisions, Districts & Tehsils`,
        '',
        'Cloud ecommerce storefronts, POS counters, Khata ledgers, and multi-industry workflows covering every province, division, district, tehsil, and town in Pakistan.',
        '',
        '## All 7 Administrative Regions',
        ...ALL_PAKISTAN_PROVINCES.map(
          (p) =>
            `- [${p.nameEn} (${p.nameUr})](https://sbkhush.com${buildProvincePath(p.slug)}) — ${p.heroSummary}`
        ),
        '',
        footerMarkdown,
      ].join('\n');
    }

    case '/cities': {
      return [
        `# ${brandName} Across All Pakistan – Commercial Directory`,
        '',
        'Explore SB Khush business software across all provinces, divisions, districts, tehsils, and cities of Pakistan at https://sbkhush.com/business-software.',
        '',
        '## Featured Commercial Hubs',
        ...SEO_CITIES.map((c) => `- [${c.cityName} (${c.province})](https://sbkhush.com/cities/${c.slug}) — ${c.heroSummary}`),
        '',
        footerMarkdown,
      ].join('\n');
    }

    case '/guides': {
      return [
        `# ${brandName} Merchant Guides & Digital Playbooks`,
        '',
        'Practical guides on launching online stores in Pakistan, digital Khata, POS + web stock sync, and local wallet setup.',
        '',
        '## Published Playbooks',
        ...SEO_GUIDES.map((g) => `- [${g.h1}](https://sbkhush.com/guides/${g.slug}) — ${g.summary}`),
        '',
        footerMarkdown,
      ].join('\n');
    }

    default: {
      const segments = canonicalPath.split('/').filter(Boolean);
      if (segments.length === 2 && segments[0] === 'solutions') {
        const sol = getSeoSolutionBySlug(segments[1]);
        if (!sol) return null;
        return [
          `# ${sol.h1}`,
          '',
          sol.heroSummary,
          '',
          '## Who Uses This Solution',
          ...sol.idealFor.map((w) => `- ${w}`),
          '',
          '## Key Challenges Solved',
          ...sol.painPoints.map((p) => `- **${p.problem}**: ${p.resolution}`),
          '',
          '## Operational Workflow',
          ...sol.workflowSteps.map((s) => `- **${s.title}**: ${s.detail}`),
          '',
          '## Included Capabilities',
          ...sol.includedCapabilities.map((cap) => `- ${cap}`),
          '',
          '## Frequently Asked Questions',
          ...sol.faqs.map((f) => `- **${f.q}** ${f.a}`),
          '',
          footerMarkdown,
        ].join('\n');
      }

      if (segments[0] === 'business-software') {
        if (segments.length === 2) {
          const prov = getProvinceBySlug(segments[1]);
          if (!prov) return null;
          const locs = getLocationsByProvince(prov.slug);
          return [
            `# ${prov.h1}`,
            '',
            prov.heroSummary,
            '',
            '## Commercial Profile',
            prov.commercialProfile,
            '',
            `## Divisions Covered (${prov.divisions.join(', ')})`,
            ...locs.slice(0, 25).map(
              (l) => `- [${l.nameEn} (${l.districtName})](https://sbkhush.com${buildLocationPath(prov.slug, l.slug)})`
            ),
            '',
            footerMarkdown,
          ].join('\n');
        }
        if (segments.length === 3) {
          const node = getLocationNodeBySlugs(segments[1], segments[2]);
          if (!node) return null;
          return [
            `# Ecommerce, POS & Business Management Software in ${node.nameEn}, ${node.provinceName}`,
            '',
            node.heroSummary,
            ...(node.commercialProfile ? ['', '## Commercial Context', node.commercialProfile] : []),
            ...(node.localWorkflows && node.localWorkflows.length > 0
              ? ['', '## Recommended Workflows', ...node.localWorkflows.map((w) => `- ${w}`)]
              : []),
            '',
            footerMarkdown,
          ].join('\n');
        }
        if (segments.length === 4) {
          const catLoc = resolveCategoryLocationPageData(segments[1], segments[2], segments[3]);
          if (!catLoc) return null;
          return [
            `# ${catLoc.h1}`,
            '',
            catLoc.heroSummary,
            '',
            '## Regional Operations Context',
            catLoc.regionalContext,
            '',
            '## Included Workflows',
            ...catLoc.workflows.map((w) => `- ${w}`),
            '',
            footerMarkdown,
          ].join('\n');
        }
      }

      if (segments.length === 2 && segments[0] === 'cities') {
        const city = getSeoCityBySlug(segments[1]);
        if (!city) return null;
        return [
          `# ${city.h1}`,
          '',
          city.heroSummary,
          '',
          '## Commercial Context',
          city.commercialProfile,
          '',
          `## Key Trade Hubs in ${city.cityName}`,
          ...city.tradeHubs.map((hub) => `- ${hub}`),
          '',
          '## Top Business Categories Supported',
          ...city.topIndustries.map((ind) => `- **${ind.label}**: ${ind.useCase}`),
          '',
          '## Local Operational Workflows',
          ...city.localWorkflows.map((w) => `- ${w}`),
          '',
          '## Frequently Asked Questions',
          ...city.faqs.map((f) => `- **${f.q}** ${f.a}`),
          '',
          footerMarkdown,
        ].join('\n');
      }

      if (segments.length === 2 && segments[0] === 'guides') {
        const guide = getSeoGuideBySlug(segments[1]);
        if (!guide) return null;
        return [
          `# ${guide.h1}`,
          '',
          `_${guide.category} · ${guide.readTimeMinutes} min read · Updated ${guide.dateModified}_`,
          '',
          guide.summary,
          '',
          ...guide.sections.flatMap((sec) => [
            `## ${sec.heading}`,
            ...sec.paragraphs,
            ...(sec.checklist ? ['', ...sec.checklist.map((item) => `- ${item}`)] : []),
            '',
          ]),
          '## Frequently Asked Questions',
          ...guide.faqs.map((f) => `- **${f.q}** ${f.a}`),
          '',
          footerMarkdown,
        ].join('\n');
      }

      if (['en', 'ur', 'roman-urdu'].includes(segments[0])) {
        const locale = segments[0] as SeoLocaleSlug;
        const subKey = (segments[1] || 'home') as SeoSubPageKey;
        const page = getMultilingualSeoPage(locale, subKey);
        if (!page) return null;
        return [
          `# ${page.h1}`,
          '',
          page.heroSummary,
          '',
          `## ${page.highlightsTitle}`,
          ...page.highlights.map((h) => `- **${h.title}**: ${h.desc}`),
          '',
          ...page.faqs.map((f) => `- **${f.q}** ${f.a}`),
          '',
          footerMarkdown,
        ].join('\n');
      }

      return null;
    }
  }
}
