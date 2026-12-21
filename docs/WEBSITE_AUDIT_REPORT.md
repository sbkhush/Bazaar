# SB Khush — Website Audit Report

**Website:** `https://sbkhush.com/`
**Audit Date:** December 21, 2026
**Scope:** Complete React/TypeScript/Vite/Firebase multi-tenant SaaS platform, public website, unified business directory (`/services`), registration/onboarding, merchant & industry dashboards, Super Admin portal, Cloud Functions, Firestore/Storage security rules, and SEO infrastructure.

## 1. Platform Metrics (Measured from Source)

| Metric | Value | Source |
| --- | ---: | --- |
| Total expanded concrete route patterns | 335 | `src/App.tsx` (see `docs/COMPLETE_ROUTE_INVENTORY.md`) |
| Public / storefront / marketing / redirect patterns | 160 | `src/App.tsx` |
| Private / dashboard / transactional patterns | 175 | `src/App.tsx` |
| Public sitemap URL entries | 151 | `public/sitemap-*.xml` (indexed by `public/sitemap.xml`) |
| Unified directory parent categories | 8 | `src/config/directoryCategories.ts` |
| Legacy-to-unified category mappings | 27 | `LEGACY_TO_UNIFIED_MAPPING` |
| Firestore composite indexes | 37 | `firestore.indexes.json` |
| `firestore.rules` length | 2,560 lines | `firestore.rules` |
| `storage.rules` length | 240 lines | `storage.rules` |
| Known transitive dependency advisories (`bun audit`) | 18 | 2 critical, 12 high, 3 moderate, 1 low |

## 2. Public Header & Footer Restructure

### Header (`src/platform/components/PublicNavbar.tsx`)
- Renamed primary discovery link from `Services` to **`Explore Businesses`** (`/services`).
- Added dynamic **`Categories`** dropdown sourced directly from `DEFAULT_DIRECTORY_CATEGORIES` (hides `Property & Real Estate` automatically when `FEATURE_FLAGS.REAL_ESTATE_ENABLED` is `false`).
- Preserved `Solutions`, `Pricing`, `Contact`, `Resources` dropdown, and primary CTA (`t('common.getStarted')` → `/register`).
- Synchronized mobile drawer links with the restructured desktop navigation.
- **Intentional regression constraint:** Existing unit tests (`tests/saasPlatform.test.ts`) explicitly enforce that `PublicNavbar.tsx` and `PlatformFooter` (`src/platform/components/ShowcaseAndPricingSection.tsx`) do **not** render `to="/login"`, `to="/dashboard"`, `/super-admin`, `pharmacy`, or `animate-pulse`. Login remains accessible via `/login` and `/merchant/login`.

### Footer (`src/platform/components/ShowcaseAndPricingSection.tsx` — `PlatformFooter`)
Restructured into four clear columns:
1. **Discover:** All Businesses, Shops & Retail, Restaurants & Food, Professional Services, Automotive, gated Property & Real Estate, Health & Beauty, Technology & Repair.
2. **For Businesses:** Register Business, Become a Service Provider (`/register?accountType=service_provider`), Features, PKR Pricing Plans, All 27 Solutions, Help & Guides.
3. **All Pakistan:** Provincial and national location directory links.
4. **Company & Legal:** About, Contact, FAQ, Privacy Policy, Terms & Conditions.

## 3. Unified Business Directory (`/services` & `/services/:categorySlug`)

- Transformed `/services` (`src/pages/UnifiedBusinessDirectoryPage.tsx`) into a unified Pakistan-wide business directory querying both `shops_public` and `serviceProviders` through `src/services/unifiedDirectoryService.ts` with pagination, URL sanitization, and `shopId` deduplication.
- Added the **`Technology & Repair`** dynamic section (`techSection` memo + `DirectorySectionBlock` linking `/services/technology-repair`), bringing the directory to 10 dynamic non-empty sections.
- Enforced strict public visibility (`isDirectoryListingPubliclyVisible`): only listings with `shopStatus === 'active'` and `directoryStatus` of `'approved'` or `'published'` appear publicly.
- Enforced time-bounded Featured evaluation (`isFeaturedListingActive`) using `featuredStartAt` / `featuredEndAt`.
- Added Super Admin management console at `/super-admin/directory` (aliased at `/admin/directory`) with 3 tabs: Listings & Featured, Categories & Subcategories, and Reports & Immutable Audit Logs.

## 4. Real Estate & Restaurant Module Status

- **Real Estate / Property:** Intentionally gated behind `FEATURE_FLAGS.REAL_ESTATE_ENABLED` (default `false` unless `VITE_ENABLE_REAL_ESTATE=true`). Public routes (`/properties`, `/property/:propertyId`, `/agency/:agencySlug`) and dashboard routes (`/dashboard/real-estate/*`) remain intact in code but render unavailable states and stay `noindex` until enabled. Existing merchant/property data is untouched.
- **Restaurant Module:** Complete POS, table management, QR codes, digital menu, kitchen display (KDS), live orders, manual payment receipt verification, and webhook handler (`functions/src/restaurant.ts`) remain intact and industry-scoped under `/dashboard/restaurant/*` and `/r/:restaurantSlug/*`.

## 5. Duplicate / Alias Routes & Known Issues

1. **Intentional dual mounts (preserved for compatibility):**
   - `/super-admin/*` and `/admin/*` mount the same `SuperAdminLayout`.
   - `/s/:shopSlug/*`, `/shop/:shopSlug/*`, and `/dairy/:shopSlug/*` share `TenantRouteWrapper`.
   - `/register` and `/merchant/register`, `/login` and `/merchant/login`, `/services/register` redirect cleanly into the unified signup/login flow.
   - Legacy `/solutions/restaurant-pos`, `/solutions/general-store`, `/solutions/real-estate`, `/solutions/home-services`, `/terms`, `/privacy` redirect via `<Navigate replace />`.
2. **Pre-existing low-severity HTML link hardening backlog:** 17 of 51 `<a target="_blank">` links across merchant/industry dashboards and public subpages omit `rel="noopener noreferrer"` (itemized in `docs/SECURITY_AUDIT.md`).
3. **Cloud Functions workspace packaging:** `functions/` contains source (`src/`), pre-built `lib/`, `package.json`, and `package-lock.json`, but no `functions/node_modules/` in this container, so Functions compilation was not re-executed here.
4. **Transitive dependency advisories:** `bun audit` reported 18 transitive advisories (itemized in `docs/SECURITY_AUDIT.md`); no destructive major version upgrades were applied automatically.
5. **Resolved CI failure (`public/assets/aistudio/`):** Removed 4 confirmed-unused pasted prompt text files under `public/assets/aistudio/`, ignored `public/assets/aistudio/` in `.gitignore`, and added `test ! -d dist/assets/aistudio` in `.github/workflows/deploy.yml`. `tests/demoSuperAdmin.test.ts` now passes without modifying the test.

## 6. Verification & Scope Boundaries

- No destructive Firestore migrations were executed.
- No existing merchants, storefronts, or backup archives (`sb-khush-pre-audit-backup.zip`) were deleted.
- No automatic GitHub Pages or Firebase deployments were performed.
