import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  PlatformSettings,
  Product,
  ShopPublic,
  StoreSettings,
  SubscriptionPlan,
} from '../../types';
import {
  ArticleSchemaInput,
  BreadcrumbItem,
  buildPlatformSeoTags,
  buildShopSeoTags,
  FaqSchemaItem,
  GeneratedSeoTags,
  HreflangAlternate,
  resolveCanonicalUrl,
  ServiceSchemaInput,
} from '../../utils/seo';
import { isNoIndexPath } from '../../utils/seoRoutes';

interface DynamicSeoHeadProps {
  shop?: ShopPublic | null;
  settings?: Partial<StoreSettings> | null;
  platformSettings?: Partial<PlatformSettings> | null;
  product?: Product | null;
  pageTitle?: string;
  pageDescription?: string;
  categoryName?: string;
  searchQuery?: string;
  mode?: 'shop' | 'platform';
  noindex?: boolean;
  locale?: 'en' | 'ur' | 'ur-Latn';
  hreflangAlternates?: HreflangAlternate[];
  plans?: SubscriptionPlan[];
  faqs?: FaqSchemaItem[];
  breadcrumbs?: BreadcrumbItem[];
  article?: ArticleSchemaInput;
  service?: ServiceSchemaInput;
}

function upsertMeta(selectorAttr: 'name' | 'property', key: string, content?: string) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${selectorAttr}="${key}"]`) as HTMLMetaElement | null;
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(selectorAttr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href?: string) {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!href) {
    if (link) link.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertAgentLink(rel: string, href?: string, type?: string) {
  if (typeof document === 'undefined') return;
  const selector = type
    ? `link[rel="${rel}"][type="${type}"]`
    : `link[rel="${rel}"]`;
  let link = document.head.querySelector(selector) as HTMLLinkElement | null;
  if (!href) {
    if (link) link.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    if (type) link.setAttribute('type', type);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertHreflangLinks(alternates?: HreflangAlternate[]) {
  if (typeof document === 'undefined') return;
  document.head.querySelectorAll('link[data-seo-hreflang="true"]').forEach((el) => el.remove());
  if (!alternates || alternates.length === 0) return;

  for (const item of alternates) {
    const link = document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', item.hrefLang);
    link.setAttribute('href', item.href);
    link.setAttribute('data-seo-hreflang', 'true');
    document.head.appendChild(link);
  }
}

function upsertJsonLd(data?: Record<string, any>, scriptId = 'dynamic-seo-jsonld') {
  if (typeof document === 'undefined') return;
  let script = document.head.querySelector(`script#${scriptId}`) as HTMLScriptElement | null;
  if (!data || Object.keys(data).length === 0) {
    if (script) script.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function applySeoTagsToDocument(tags: GeneratedSeoTags, isPlatformPublic = false): void {
  if (typeof document === 'undefined') return;
  document.title = tags.title;

  if (tags.lang) {
    document.documentElement.lang = tags.lang;
  }
  if (tags.dir) {
    document.documentElement.dir = tags.dir;
  }

  upsertMeta('name', 'description', tags.description);
  if (tags.googleSiteVerification) {
    upsertMeta('name', 'google-site-verification', tags.googleSiteVerification);
  }
  upsertMeta(
    'name',
    'robots',
    tags.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'
  );
  upsertCanonical(tags.noindex ? undefined : tags.canonicalUrl);
  upsertHreflangLinks(tags.noindex ? undefined : tags.hreflangAlternates);
  upsertAgentLink(
    'describedby',
    isPlatformPublic && !tags.noindex ? 'https://sbkhush.com/llms.txt' : undefined
  );
  upsertAgentLink(
    'alternate',
    isPlatformPublic && !tags.noindex ? tags.canonicalUrl : undefined,
    'text/markdown'
  );

  // OpenGraph Tags
  upsertMeta('property', 'og:locale', tags.ogLocale || 'en_PK');
  upsertMeta('property', 'og:type', tags.ogType);
  upsertMeta('property', 'og:title', tags.title);
  upsertMeta('property', 'og:description', tags.description);
  upsertMeta('property', 'og:site_name', tags.siteName);
  upsertMeta('property', 'og:url', tags.canonicalUrl);
  upsertMeta('property', 'og:image', tags.imageUrl);

  // Product OpenGraph Meta
  if (tags.ogType === 'product' && tags.priceAmount !== undefined) {
    upsertMeta('property', 'product:price:amount', String(tags.priceAmount));
    upsertMeta('property', 'product:price:currency', tags.priceCurrency || 'PKR');
    upsertMeta('property', 'product:availability', tags.availability);
  } else {
    upsertMeta('property', 'product:price:amount', undefined);
    upsertMeta('property', 'product:price:currency', undefined);
    upsertMeta('property', 'product:availability', undefined);
  }

  // Twitter / X Cards
  upsertMeta('name', 'twitter:card', tags.imageUrl ? 'summary_large_image' : 'summary');
  upsertMeta('name', 'twitter:title', tags.title);
  upsertMeta('name', 'twitter:description', tags.description);
  upsertMeta('name', 'twitter:image', tags.imageUrl);

  // Schema.org Structured Data
  upsertJsonLd(tags.noindex ? undefined : tags.jsonLd, 'dynamic-seo-jsonld');
  upsertJsonLd(tags.noindex ? undefined : tags.extraJsonLd, 'dynamic-seo-jsonld-graph');
}

export const DynamicSeoHead: React.FC<DynamicSeoHeadProps> = ({
  shop,
  settings,
  platformSettings,
  product,
  pageTitle,
  pageDescription,
  categoryName,
  searchQuery,
  mode = 'shop',
  noindex,
  locale,
  hreflangAlternates,
  plans,
  faqs,
  breadcrumbs,
  article,
  service,
}) => {
  const location = useLocation();
  const effectiveNoindex = noindex !== undefined ? noindex : isNoIndexPath(location.pathname);

  useEffect(() => {
    const canonicalUrl = resolveCanonicalUrl(location.pathname);

    const tags =
      mode === 'platform'
        ? buildPlatformSeoTags({
            canonicalUrl,
            platformSettings,
            pageTitle,
            pageDescription,
            noindex: effectiveNoindex,
            locale,
            hreflangAlternates,
            plans,
            faqs,
            breadcrumbs,
            article,
            service,
          })
        : buildShopSeoTags({
            shop,
            settings,
            product,
            pageTitle,
            pageDescription,
            categoryName,
            searchQuery,
            canonicalUrl,
            noindex: effectiveNoindex,
          });

    applySeoTagsToDocument(tags, mode === 'platform');
  }, [
    mode,
    effectiveNoindex,
    locale,
    hreflangAlternates,
    shop?.id,
    shop?.name,
    shop?.city,
    shop?.logoUrl,
    shop?.ogImageUrl,
    shop?.seoTitle,
    shop?.seoDescription,
    shop?.theme?.heroSubtitle,
    settings?.siteName,
    settings?.seoTitle,
    settings?.seoDescription,
    settings?.logoUrl,
    settings?.ogImageUrl,
    settings?.aboutUs,
    platformSettings?.platformName,
    platformSettings?.seoTitle,
    platformSettings?.seoDescription,
    platformSettings?.ogImageUrl,
    platformSettings?.logoUrl,
    platformSettings?.canonicalDomain,
    platformSettings?.supportEmail,
    platformSettings?.supportPhone,
    platformSettings?.socialLinks,
    platformSettings?.gscVerificationToken,
    platformSettings?.robotsIndexEnabled,
    product?.id,
    product?.title,
    product?.regularPrice,
    product?.salePrice,
    product?.stock,
    pageTitle,
    pageDescription,
    categoryName,
    searchQuery,
    plans,
    faqs,
    breadcrumbs,
    article,
    service,
    location.pathname,
  ]);

  return null;
};
