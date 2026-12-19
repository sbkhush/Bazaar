# SB Khush Platform Audit & Redesign Walkthrough

## Changes Applied
- **Fixed `/services` and `/properties` visibility & deep-link routing**:
  - Added `'services'`, `'service-provider'`, `'properties'`, `'property'`, and `'agency'` to `knownAppRoots` in `public/404.html`.
  - Updated `src/platform/components/PublicNavbar.tsx` to surface **Services** and **Properties** prominently alongside **Solutions**, **Pricing**, **Contact**, and a keyboard-accessible **Resources** dropdown (`Features`, `All Pakistan Directory`, `Merchant Guides`, `About SB Khush`, `FAQ`).
  - Updated `PlatformFooter` (`src/platform/components/ShowcaseAndPricingSection.tsx`) with `/services`, `/properties`, `/register?accountType=service_provider`, and dynamic `SEO_SOLUTIONS.length`.
  - Unified `src/pages/HomeServicesMarketplacePage.tsx` with `PublicNavbar` and `PlatformFooter`.
  - Added direct marketplace spotlight cards for **Home & Professional Services** (`/services`), **Real Estate & Properties** (`/properties`), and **Restaurants & QR Ordering** (`/register?accountType=restaurant_owner`) in `src/platform/components/FeaturesAndSolutionsSection.tsx`.
- **Removed stale solution & industry counts**:
  - Replaced `All 20 Solutions`, `20 business solutions`, `Browse All 20 Solutions`, `Explore All 20 Solutions`, and `12 Industry Blueprints` across homepage, footer, About page, location pages, and multilingual copy.
- **Differentiated `/register` onboarding**:
  - Updated `src/components/onboarding/AccountTypeSelector.tsx` to ask *"How do you want to use SB Khush?"* with five visually distinct cards (**Sell Products / Run a Shop**, **Offer Services / Get Bookings**, **Real Estate / Property Business**, **Restaurant / Food Business**, and **Shop & Book as a Customer**).
  - Kept existing `ACCOUNT_TYPE_IDS`, `BusinessType` IDs, and centralized `/register` architecture unchanged.
- **Admin & Dashboard polish**:
  - Updated `SuperAdminSeoLocationsPage.tsx` to report `Configured (Admin)`, `Configured (Env)`, or `Not Configured` for Google Search Console verification.
  - Updated `SuperAdminDashboardPage.tsx` subtitle to reflect all supported verticals.
  - Replaced the thick left border highlight in `ShopKhataPage.tsx` with a subtle inset ring and emerald tint.
- **Regression tests**:
  - Added `tests/platformAuditRegression.test.ts` (6 tests) covering routing fallbacks, navigation/footer links, stale copy removal, onboarding differentiation, security rule hardening, and GSC status display.

# Security Summary
Three access-control and data-integrity gaps were identified and tightened in `firestore.rules`:
1. **Unmoderated / cross-agency writes to public property listings**: Previously, a shop admin could write directly to `/publicProperties/{propertyId}` without verifying that the matching private listing had been approved by Super Admin or that an updated listing already belonged to their shop. Rules now require both `moderationStatus == 'approved'` on the private listing and `existing().shopId == incoming().shopId` ownership on updates.
2. **Public property inquiry stage forgery**: Anonymous visitors submitting inquiries to `/shops/{shopId}/realEstateLeads/{leadId}` could previously supply arbitrary pipeline stages such as `deal_closed`. Non-staff creation is now restricted to `new` and `site_visit_scheduled` (matching `submitPublicPropertyInquiry`).
3. **Missing reserved route slugs**: `'properties'`, `'property'`, and `'agency'` were missing from both reserved slug lists in `firestore.rules` (leaving them claimable as tenant slugs). They are now reserved in both `shop_slugs` and `shops` create validation.

Note: `npm audit --omit=dev` could not run because the repository does not contain a `package-lock.json`.

## PoC Verification
- **Static rule assertions**: Verified via `tests/platformAuditRegression.test.ts` (`21/21` test files, `240/240` tests passing) that:
  - Both reserved slug lists include `'properties', 'property', 'agency'`.
  - `publicProperties` create/update rules enforce `moderationStatus == 'approved'`, `isShopAdmin(existing().shopId)`, and `incoming().shopId == existing().shopId`.
  - `realEstateLeads` anonymous create rules restrict `stage` to `['new', 'site_visit_scheduled']`.
- **Live Firebase rule deployment**: **NOT TESTED / PENDING USER DEPLOYMENT** — updated `firestore.rules` was not auto-deployed to production Firebase. Deploy manually with `firebase deploy --only firestore:rules` after reviewing.
