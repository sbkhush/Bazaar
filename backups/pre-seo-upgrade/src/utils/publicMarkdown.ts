import { BRAND, DEFAULT_PLATFORM_PRIVACY_POLICY, DEFAULT_PLATFORM_TERMS } from '../config/brand';
import { DEFAULT_SUBSCRIPTION_PLANS } from '../data/seedData';
import { ALL_INDUSTRY_META } from '../config/industryConfig';
import { PlatformSettings, SubscriptionPlan } from '../types';
import { getConfiguredSocialLinks } from './socialLinks';
import { normalizePathname } from './seoRoutes';

export const PUBLIC_MARKDOWN_ROUTES = new Set<string>([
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
]);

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
  if (!PUBLIC_MARKDOWN_ROUTES.has(canonicalPath)) {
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
        const monthly = p.monthlyPrice === 0 ? 'Rs. 0' : `Rs. ${p.monthlyPrice}/month`;
        const yearly = p.yearlyPrice === 0 ? 'Rs. 0' : `Rs. ${p.yearlyPrice}/year`;
        return [
          `### ${p.name}`,
          `- **Monthly**: ${monthly} | **Yearly**: ${yearly}`,
          `- **Capacity**: ${productCap}, ${p.maxStorageMB} MB storage, up to ${p.maxStaff} team member(s)`,
          `- **Summary**: ${p.description}`,
        ].join('\n');
      });

      return [
        `# ${brandName} Pricing – PKR Ecommerce & POS Subscription Plans`,
        '',
        'Transparent PKR subscription pricing with zero percentage commissions on merchant orders.',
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
        '- **Zero Order Commission**: Predictable PKR subscription tiers instead of per-order commission deductions.',
        '- **12 Industry Blueprints**: Retail stores, cosmetics, clothing, electronics, chemist/medical stores, dairy delivery, gyms, clinics, car washes, car showrooms, and barber salons.',
        '',
        footerMarkdown,
      ].join('\n');
    }

    case '/contact': {
      return [
        `# Contact ${brandName}`,
        '',
        'Reach our onboarding and merchant support team for store setup, catalog migration, POS billing configuration, or PKR subscription assistance.',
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
        '## What is included in the 14-day Free Trial?',
        'New merchants receive a 14-day Free Trial with PKR 0 upfront cost covering product listings, category management, counter POS billing, customer records, and a dedicated public storefront.',
        '',
        '## What happens to my store data when the trial expires?',
        'Your products, categories, customer Khata ledger, and order records remain preserved. Editing pauses until you upgrade to an active plan.',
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

    default:
      return null;
  }
}
