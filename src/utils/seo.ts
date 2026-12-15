import { PlatformSettings, Product, ShopPublic, StoreSettings, SubscriptionPlan } from '../types';
import { DEFAULT_SUBSCRIPTION_PLANS } from '../data/seedData';
import { BRAND } from '../config/brand';
import { getConfiguredSocialLinks } from './socialLinks';

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface FaqSchemaItem {
  q: string;
  a: string;
}

export interface HreflangAlternate {
  hrefLang: 'en' | 'ur' | 'ur-Latn' | 'x-default';
  href: string;
}

export interface ArticleSchemaInput {
  headline: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  section?: string;
  keywords?: string[];
  authorName?: string;
}

export interface ServiceSchemaInput {
  name: string;
  serviceType: string;
  description: string;
  areaServed?: string[];
}

export interface GeneratedSeoTags {
  title: string;
  description: string;
  canonicalUrl: string;
  siteName: string;
  ogType: 'website' | 'product' | 'article';
  ogLocale?: string;
  lang?: 'en' | 'ur' | 'ur-Latn';
  dir?: 'ltr' | 'rtl';
  hreflangAlternates?: HreflangAlternate[];
  imageUrl?: string;
  noindex?: boolean;
  priceAmount?: number;
  priceCurrency?: string;
  availability?: 'in stock' | 'out of stock';
  jsonLd: Record<string, any>;
  extraJsonLd?: Record<string, any>;
}

const DEFAULT_OG_IMAGE = 'https://sbkhush.com/pwa-512x512.png';
const PLACEHOLDER_PHONE_VALUES = new Set(['+92 300 0000000', '+923000000000', '03000000000', '0300 0000000']);

function clampText(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

function stripUndefinedDeep<T>(input: T): T {
  if (Array.isArray(input)) {
    return input
      .map((item) => stripUndefinedDeep(item))
      .filter((item) => item !== undefined) as unknown as T;
  }
  if (input !== null && typeof input === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(input as Record<string, any>)) {
      if (v !== undefined && v !== '') {
        const cleaned = stripUndefinedDeep(v);
        if (cleaned !== undefined) {
          out[k] = cleaned;
        }
      }
    }
    return out as T;
  }
  return input;
}

export function resolveCanonicalUrl(explicitPath?: string): string {
  if (typeof window === 'undefined') {
    const clean = explicitPath ? (explicitPath.startsWith('/') ? explicitPath : `/${explicitPath}`) : '/';
    const normalized = clean.length > 1 && clean.endsWith('/') ? clean.slice(0, -1) : clean;
    return `https://sbkhush.com${normalized === '/' ? '/' : normalized}`;
  }
  const hostname = window.location.hostname.toLowerCase();
  const base =
    hostname === 'sbkhush.com' || hostname === 'www.sbkhush.com'
      ? 'https://sbkhush.com'
      : window.location.origin;
  const rawPath = explicitPath || window.location.pathname || '/';
  const normalizedPath = rawPath.length > 1 && rawPath.endsWith('/') ? rawPath.slice(0, -1) : rawPath;
  return `${base}${normalizedPath}`;
}

/**
 * Generates SEO metadata, OpenGraph, Twitter tags & Schema.org JSON-LD
 * directly from Firestore shop, settings, and optional product data.
 */
export function buildShopSeoTags(params: {
  shop?: ShopPublic | null;
  settings?: Partial<StoreSettings> | null;
  product?: Product | null;
  pageTitle?: string;
  pageDescription?: string;
  categoryName?: string;
  searchQuery?: string;
  canonicalUrl?: string;
  noindex?: boolean;
}): GeneratedSeoTags {
  const {
    shop,
    settings,
    product,
    pageTitle,
    pageDescription,
    categoryName,
    searchQuery,
    canonicalUrl = resolveCanonicalUrl(),
    noindex = false,
  } = params;

  const storeName = (shop?.name || settings?.siteName || 'SB Khush Store').trim();
  const city = (shop?.city || settings?.city || 'Pakistan').trim();
  const storeLogo = shop?.logoUrl || settings?.logoUrl || '';
  const storeOgImage = settings?.ogImageUrl || shop?.ogImageUrl || storeLogo || DEFAULT_OG_IMAGE;
  const currency = settings?.currency || 'PKR';

  // 1. Product Detail SEO (Schema.org Product + Offer)
  if (product) {
    const activePrice = product.salePrice ?? product.regularPrice ?? 0;
    const productImage = product.images?.[0] || storeOgImage || undefined;
    const rawTitle = `${product.title} – Rs. ${Math.round(activePrice).toLocaleString('en-PK')} | ${storeName}`;
    const rawDesc =
      product.description?.trim() ||
      `Buy ${product.title} from ${storeName} (${city}) at Rs. ${Math.round(activePrice).toLocaleString('en-PK')}. Fast Cash on Delivery & Self-Pickup across Pakistan.`;

    return {
      title: clampText(rawTitle, 68),
      description: clampText(rawDesc, 160),
      canonicalUrl,
      siteName: storeName,
      ogType: 'product',
      ogLocale: 'en_PK',
      imageUrl: productImage,
      noindex,
      priceAmount: activePrice,
      priceCurrency: currency,
      availability: product.stock > 0 ? 'in stock' : 'out of stock',
      jsonLd: noindex
        ? {}
        : stripUndefinedDeep({
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.title,
            description: clampText(rawDesc, 200),
            sku: product.sku,
            image: productImage ? [productImage] : undefined,
            brand: {
              '@type': 'Brand',
              name: product.brand || storeName,
            },
            offers: {
              '@type': 'Offer',
              url: canonicalUrl,
              priceCurrency: currency,
              price: String(activePrice),
              availability:
                product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
              seller: {
                '@type': 'Store',
                name: storeName,
              },
            },
          }),
    };
  }

  // 2. Storefront / Industry Portal / Category / Search / Policy SEO
  const isServiceProvider = shop?.businessType === 'service_provider' || shop?.businessType === 'repair_service' || shop?.businessType === 'mobile_repair';
  const isServiceSchema =
    isServiceProvider ||
    ['clinic', 'gym', 'carwash', 'barber', 'barber_shop'].includes(String(shop?.businessType || ''));

  let rawTitle =
    pageTitle ||
    shop?.seoTitle ||
    settings?.seoTitle ||
    (isServiceProvider
      ? `${storeName} – Repair & Service Booking in ${city}`
      : `${storeName} – Online Store in ${city}`);

  if (categoryName) {
    rawTitle = `${categoryName} | ${storeName} (${city})`;
  } else if (searchQuery) {
    rawTitle = `"${searchQuery}" Search Results | ${storeName}`;
  }

  const rawDesc =
    pageDescription ||
    shop?.seoDescription ||
    settings?.seoDescription ||
    shop?.theme?.heroSubtitle ||
    settings?.aboutUs ||
    (isServiceProvider
      ? `Book verified repair, maintenance, and home/workshop services with ${storeName} in ${city}. Request quotations and track job progress online.`
      : `Shop authentic products online from ${storeName} in ${city}. Nationwide Cash on Delivery, EasyPaisa, JazzCash & convenient store pickup across Pakistan.`);

  const publicPhone = shop?.publicContactPhone || settings?.contactPhone;
  const safePhone =
    publicPhone && !PLACEHOLDER_PHONE_VALUES.has(publicPhone.trim()) ? publicPhone.trim() : undefined;

  return {
    title: clampText(rawTitle, 68),
    description: clampText(rawDesc, 160),
    canonicalUrl,
    siteName: storeName,
    ogType: 'website',
    ogLocale: 'en_PK',
    imageUrl: storeOgImage || undefined,
    noindex,
    jsonLd: noindex
      ? {}
      : stripUndefinedDeep({
          '@context': 'https://schema.org',
          '@type': isServiceSchema ? 'LocalBusiness' : 'Store',
          name: storeName,
          url: canonicalUrl,
          image: storeOgImage || undefined,
          description: clampText(rawDesc, 200),
          telephone: safePhone,
          email: shop?.publicSupportEmail || settings?.contactEmail || undefined,
          address: {
            '@type': 'PostalAddress',
            streetAddress: shop?.storefrontAddress || settings?.address || undefined,
            addressLocality: city,
            addressCountry: 'PK',
          },
        }),
  };
}

export interface PlatformSeoOptions {
  canonicalUrl?: string;
  platformSettings?: Partial<PlatformSettings> | null;
  pageTitle?: string;
  pageDescription?: string;
  noindex?: boolean;
  locale?: 'en' | 'ur' | 'ur-Latn';
  hreflangAlternates?: HreflangAlternate[];
  plans?: SubscriptionPlan[];
  faqs?: FaqSchemaItem[];
  breadcrumbs?: BreadcrumbItem[];
  article?: ArticleSchemaInput;
  service?: ServiceSchemaInput;
}

export function buildPlatformSeoTags(
  canonicalUrlOrOptions: string | PlatformSeoOptions = resolveCanonicalUrl('/'),
  legacyPlatformSettings?: Partial<PlatformSettings> | null
): GeneratedSeoTags {
  const options: PlatformSeoOptions =
    typeof canonicalUrlOrOptions === 'string'
      ? {
          canonicalUrl: canonicalUrlOrOptions,
          platformSettings: legacyPlatformSettings,
        }
      : canonicalUrlOrOptions;

  const platformSettings = options.platformSettings;
  const siteName = (platformSettings?.platformName || BRAND.name).trim();
  const baseUrl = 'https://sbkhush.com';
  const rawCanonical = options.canonicalUrl || resolveCanonicalUrl('/');
  const resolvedCanonical =
    platformSettings?.canonicalDomain && rawCanonical === `${baseUrl}/`
      ? platformSettings.canonicalDomain
      : rawCanonical;

  const locale = options.locale || 'en';
  const dir: 'ltr' | 'rtl' = locale === 'ur' ? 'rtl' : 'ltr';
  const ogLocale = locale === 'ur' ? 'ur_PK' : 'en_PK';
  const inLanguage = locale === 'ur' ? 'ur' : locale === 'ur-Latn' ? 'ur-Latn' : 'en';

  const isLegacyDefaultTitle =
    (platformSettings?.seoTitle || '').trim() === 'SB Khush — Smart Business & Online Store SaaS';
  const defaultTitle = 'SB Khush – Ecommerce Management Software & POS Platform';
  const title =
    (options.pageTitle || '').trim() ||
    (!isLegacyDefaultTitle ? (platformSettings?.seoTitle || '').trim() : '') ||
    defaultTitle;

  const defaultDesc =
    'All-in-one ecommerce management software, POS software Pakistan, inventory tracking, customer Khata ledger & multi-vendor online store platform with EasyPaisa, JazzCash & COD.';
  const description =
    (options.pageDescription || '').trim() ||
    (platformSettings?.seoDescription || '').trim() ||
    defaultDesc;

  const imageUrl =
    platformSettings?.ogImageUrl || platformSettings?.logoUrl || DEFAULT_OG_IMAGE;

  const supportEmail = (platformSettings?.supportEmail || BRAND.supportEmail).trim();
  const rawPhone = (platformSettings?.supportPhone || '').trim();
  const safePhone = rawPhone && !PLACEHOLDER_PHONE_VALUES.has(rawPhone) ? rawPhone : undefined;

  const sameAs = getConfiguredSocialLinks(platformSettings?.socialLinks)
    .filter((entry) => entry.platform !== 'whatsapp')
    .map((entry) => entry.url);

  const activePlans = (options.plans && options.plans.length > 0 ? options.plans : DEFAULT_SUBSCRIPTION_PLANS)
    .filter((p) => p.isActive !== false);

  const softwareOffers = activePlans.map((p) => ({
    '@type': 'Offer',
    name: p.name,
    price: String(p.monthlyPrice ?? 0),
    priceCurrency: platformSettings?.currency || 'PKR',
    description: p.description,
    url: `${baseUrl}/pricing`,
  }));

  const graphNodes: Record<string, any>[] = [
    {
      '@type': 'Organization',
      '@id': `${baseUrl}/#organization`,
      name: siteName,
      url: `${baseUrl}/`,
      logo: {
        '@type': 'ImageObject',
        url: DEFAULT_OG_IMAGE,
      },
      email: supportEmail,
      telephone: safePhone,
      sameAs: sameAs.length > 0 ? sameAs : undefined,
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: supportEmail,
        telephone: safePhone,
        availableLanguage: ['English', 'Urdu'],
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${baseUrl}/#website`,
      name: siteName,
      url: `${baseUrl}/`,
      publisher: { '@id': `${baseUrl}/#organization` },
      inLanguage,
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${baseUrl}/#software`,
      name: siteName,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web, Android, iOS',
      url: `${baseUrl}/`,
      image: imageUrl,
      description: clampText(description, 220),
      publisher: { '@id': `${baseUrl}/#organization` },
      featureList: [
        'Online Storefront Builder',
        'Inventory Management Software',
        'Counter POS & Barcode Billing',
        'Customer Khata Credit Ledger',
        'EasyPaisa, JazzCash, Bank Transfer & COD Checkout',
        'Timed Self-Pickup Slots & OTP Verification',
        '19+ Industry Blueprints Across Pakistan',
      ],
      offers: softwareOffers.length > 0 ? softwareOffers : undefined,
    },
    {
      '@type': 'WebPage',
      '@id': `${resolvedCanonical}#webpage`,
      url: resolvedCanonical,
      name: clampText(title, 70),
      description: clampText(description, 165),
      isPartOf: { '@id': `${baseUrl}/#website` },
      about: { '@id': `${baseUrl}/#software` },
      inLanguage,
    },
  ];

  if (options.service) {
    graphNodes.push({
      '@type': 'Service',
      '@id': `${resolvedCanonical}#service`,
      name: options.service.name,
      serviceType: options.service.serviceType,
      description: clampText(options.service.description, 220),
      provider: { '@id': `${baseUrl}/#organization` },
      areaServed: (options.service.areaServed || ['Pakistan']).map((place) =>
        place === 'Pakistan'
          ? { '@type': 'Country', name: 'Pakistan' }
          : { '@type': 'City', name: place }
      ),
    });
  }

  if (options.article) {
    graphNodes.push({
      '@type': 'Article',
      '@id': `${resolvedCanonical}#article`,
      headline: clampText(options.article.headline, 110),
      description: clampText(options.article.description, 200),
      datePublished: options.article.datePublished,
      dateModified: options.article.dateModified || options.article.datePublished,
      articleSection: options.article.section || 'Business Operations Guide',
      keywords: options.article.keywords?.join(', '),
      inLanguage,
      mainEntityOfPage: { '@id': `${resolvedCanonical}#webpage` },
      author: {
        '@type': 'Organization',
        name: options.article.authorName || `${siteName} Editorial Team`,
        url: `${baseUrl}/`,
      },
      publisher: { '@id': `${baseUrl}/#organization` },
      image: imageUrl,
    });
  }

  if (options.faqs && options.faqs.length > 0) {
    graphNodes.push({
      '@type': 'FAQPage',
      '@id': `${resolvedCanonical}#faq`,
      mainEntity: options.faqs.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    });
  }

  if (options.breadcrumbs && options.breadcrumbs.length > 0) {
    graphNodes.push({
      '@type': 'BreadcrumbList',
      '@id': `${resolvedCanonical}#breadcrumbs`,
      itemListElement: options.breadcrumbs.map((crumb, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: crumb.name,
        item: crumb.url,
      })),
    });
  }

  return {
    title: clampText(title, 70),
    description: clampText(description, 165),
    canonicalUrl: resolvedCanonical,
    siteName,
    ogType: options.article ? 'article' : 'website',
    ogLocale,
    lang: locale,
    dir,
    hreflangAlternates: options.hreflangAlternates,
    imageUrl,
    noindex: Boolean(options.noindex),
    jsonLd: options.noindex
      ? {}
      : stripUndefinedDeep({
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: siteName,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web, Android, iOS',
          url: resolvedCanonical,
          image: imageUrl,
          description: clampText(description, 220),
          inLanguage,
          publisher: {
            '@type': 'Organization',
            name: siteName,
            url: `${baseUrl}/`,
            email: supportEmail,
            telephone: safePhone,
            sameAs: sameAs.length > 0 ? sameAs : undefined,
          },
          offers: softwareOffers.length > 0 ? softwareOffers : undefined,
        }),
    extraJsonLd: options.noindex
      ? undefined
      : stripUndefinedDeep({
          '@context': 'https://schema.org',
          '@graph': graphNodes,
        }),
  };
}
