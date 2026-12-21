# SB Khush — Technical SEO Audit

**Canonical Domain:** `https://sbkhush.com/` (`public/CNAME` = `sbkhush.com`)
**Audit Date:** December 21, 2026

## 1. Domain, Routing & Crawlability

| Check | Status | Details |
| --- | --- | --- |
| Canonical URL (`index.html`) | Verified | `<link rel="canonical" href="https://sbkhush.com/" />` |
| Custom Domain (`public/CNAME`) | Verified | Contains `sbkhush.com` |
| SPA Deep-Link Redirect (`public/404.html`) | Verified | Lists all known app roots including `services`, `service-provider`, `properties`, `property`, `agency`, `admin`, `super-admin`, `dashboard`, `r`, `s`, `shop`, `dairy`, `gym`, `clinic`, `carwash`, `dealer`, `barber`, `service` |
| `public/robots.txt` | Verified | Allows public marketing, directory, storefronts, solutions, locations, guides, and multilingual hubs (`en`, `ur`, `roman-urdu`); disallows `/super-admin`, `/admin`, `/dashboard`, `/salesman`, `/sales-manager`, `/referral`, `/login`, `/merchant/`, `/register`, `/services/register`, `/service-provider/*/track`, `/service-provider/*/book`, `/r/*/t/`, `/select-shop`, `/activate-shop`, `/restricted`, `/cart`, `/checkout`, `/account`, `/tracking`, `/order-success`, `/api/` |
| `public/llms.txt` | Verified | Clean discovery summary pointing to core, legal, solutions, `/services`, all 7 provincial/territorial hubs, guides, and language hubs |
| `hreflang` alternates (`index.html`) | Verified | `x-default`, `en`, `ur`, `ur-Latn` (`/roman-urdu`) |

## 2. Sitemap Inventory (151 Total URLs)

`public/sitemap.xml` references 6 specialized sitemaps:

| Sitemap File | Entries |
| --- | ---: |
| `public/sitemap-core.xml` | 11 |
| `public/sitemap-industries.xml` | 27 |
| `public/sitemap-services.xml` | 26 |
| `public/sitemap-locations.xml` | 49 |
| `public/sitemap-guides.xml` | 20 |
| `public/sitemap-multilingual.xml` | 18 |
| **Total** | **151** |

## 3. Analytics & Tag Manager Verification

- **Google Tag Manager:** `GTM-NDBR6WDF` installed once in `<head>` of `index.html` and matching `<noscript><iframe>` immediately after `<body>`.
- **Duplicate Guard:** `src/utils/analytics.ts` (`initGtm`) detects existing `googletagmanager.com/gtm.js` scripts and `gtm.start` entries in `window.dataLayer` so GTM is never loaded twice.
- **GA4 Measurement ID:** `G-GQQ2HEMF7C` configured in `src/utils/analytics.ts` with Do-Not-Track respect and zero PII sent (no names, emails, phones, addresses, or CNICs).
- **AdSense Script:** `index.html` loads `adsbygoogle.js` asynchronously (`ca-pub-6594668384590195`).

## 4. Structured Data & Content Integrity

- `index.html` defines a clean `@graph` JSON-LD block containing `Organization`, `WebSite`, and `SoftwareApplication` with `id="dynamic-seo-jsonld"`.
- Zero fabricated customer reviews, ratings, star counts, or fake addresses exist in static schema markup.
- Public Unified Business Directory (`/services` and `/services/:categorySlug`) updates metadata and `CollectionPage` / `BreadcrumbList` structured data dynamically per category without leaking pending/rejected/suspended listings.

## 5. Indexation Boundaries & Recommendations

- **Private / Auth / Transactional Routes:** Classified in `src/utils/seoRoutes.ts` (`PRIVATE_OR_AUTH_PREFIXES` and `STOREFRONT_NOINDEX_SUBPAGES`) and blocked via `robots.txt` + `noindex`.
- **Feature-Flagged Real Estate:** Excluded from `PUBLIC_PLATFORM_PATHS` and `llms.txt` while `FEATURE_FLAGS.REAL_ESTATE_ENABLED` is `false`.
- **Follow-up SEO Opportunities:**
  1. Generate dynamic sitemap entries for approved public `/services/:categorySlug` URLs (including `technology-repair`) once production categories are finalized.
  2. Add server-side or build-time prerendering for high-value public category landing pages if crawler JS rendering budgets become a concern on GitHub Pages.
  3. Verify live Search Console coverage, canonical indexing, and Core Web Vitals after deploying the updated bundle.
