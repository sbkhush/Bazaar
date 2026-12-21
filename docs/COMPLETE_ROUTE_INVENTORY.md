# SB Khush — Complete Route Inventory

**Audit Source:** `src/App.tsx` (generated directly by AST/line parser — zero estimated entries)
**Live Domain:** `https://sbkhush.com/`
**JSX `path=` declarations in `src/App.tsx`:** 231
**Total Expanded Concrete Route Patterns:** 335
**Public / Marketing / Directory / Storefront / Redirect Patterns:** 160
**Private / Auth-Gated / Dashboard / Transactional Patterns:** 175

## Summary by Category

| Category | Expanded Route Count |
| --- | ---: |
| A. Public Marketing & SEO Pages | 31 |
| B. Unified Business Directory | 2 |
| C. Public Profiles & Storefronts | 98 |
| D. Property & Real Estate (Flagged) | 3 |
| E. Authentication & Onboarding | 12 |
| F. Legal & Info Pages | 5 |
| G. Merchant / Industry Dashboard | 78 |
| H. Super Admin Dashboard | 60 |
| I. Salesman Portal | 11 |
| J. Sales Manager Portal | 7 |
| K. Referral Partner Portal | 4 |
| L. Redirects / Legacy Aliases | 24 |

> Note: `/super-admin/*` and `/admin/*` intentionally share the same `SuperAdminLayout` mount (`2x` expansion), and public storefronts share `/s/:shopSlug`, `/shop/:shopSlug`, and `/dairy/:shopSlug` (`3x` expansion) plus 6 vertical prefixes (`/gym`, `/clinic`, `/carwash`, `/dealer`, `/barber`, `/service`). Real Estate routes remain feature-flagged behind `FEATURE_FLAGS.REAL_ESTATE_ENABLED` (default `false`).

## A. Public Marketing & SEO Pages

| Route Path | Component / Handler | Access | Role | Navigation Location | Firebase Dependencies | SEO Index | Status / Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | `PlatformLandingPage` | Public | All visitors | Header / Footer | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/features` | `PlatformFeaturesPage` | Public | All visitors | Header / Footer | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/pricing` | `PlatformPricingPage` | Public | All visitors | Header / Footer | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/solutions` | `SeoSolutionsHubPage` | Public | All visitors | Header / Footer | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/solutions/:slug` | `SeoSolutionDetailPage` | Public | All visitors | Resources / Footer / Sitemap | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/cities` | `SeoCitiesHubPage` | Public | All visitors | Resources / Footer / Sitemap | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/cities/:citySlug` | `SeoCityDetailPage` | Public | All visitors | Resources / Footer / Sitemap | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/business-software` | `BusinessSoftwareHubPage` | Public | All visitors | Resources / Footer / Sitemap | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/business-software/:provinceSlug` | `BusinessSoftwareProvincePage` | Public | All visitors | Resources / Footer / Sitemap | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/business-software/:provinceSlug/:locationSlug` | `BusinessSoftwareLocationPage` | Public | All visitors | Resources / Footer / Sitemap | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/business-software/:provinceSlug/:locationSlug/:categorySlug` | `BusinessSoftwareCategoryLocationPage` | Public | All visitors | Resources / Footer / Sitemap | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/guides` | `SeoGuidesHubPage` | Public | All visitors | Resources / Footer / Sitemap | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/guides/:slug` | `SeoGuideDetailPage` | Public | All visitors | Resources / Footer / Sitemap | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/en` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/en/features` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/en/pricing` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/en/about` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/en/contact` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/en/faq` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/ur` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/ur/features` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/ur/pricing` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/ur/about` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/ur/contact` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/ur/faq` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/roman-urdu` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/roman-urdu/features` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/roman-urdu/pricing` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/roman-urdu/about` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/roman-urdu/contact` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |
| `/roman-urdu/faq` | `MultilingualSeoPage` | Public | All visitors | Language switcher / sitemap | Static / SEO data modules (GTM/GA4) | Yes (hreflang) | Active |

## B. Unified Business Directory

| Route Path | Component / Handler | Access | Role | Navigation Location | Firebase Dependencies | SEO Index | Status / Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/services` | `UnifiedBusinessDirectoryPage` | Public | All visitors | Header: Explore Businesses / Categories | Firestore (`shops_public`, `serviceProviders`, `directoryCategories`, `directoryReports`) | Yes (index, follow) | Active (Upgraded) |
| `/services/:categorySlug` | `UnifiedBusinessDirectoryPage` | Public | All visitors | Header: Explore Businesses / Categories | Firestore (`shops_public`, `serviceProviders`, `directoryCategories`, `directoryReports`) | Yes (index, follow) | Active (Upgraded) |

## C. Public Profiles & Storefronts

| Route Path | Component / Handler | Access | Role | Navigation Location | Firebase Dependencies | SEO Index | Status / Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/r/:refCode` | `ReferralRedirectPage` | Public | All visitors / Diners | QR codes & direct link | Firestore public projections + Storage public assets | Yes (menu) | Active |
| `/r/:restaurantSlug/menu` | `RestaurantPublicStorefrontPage` | Public | All visitors / Diners | QR codes & direct link | Firestore public projections + Storage public assets | Yes (menu) | Active |
| `/r/:restaurantSlug/t/:tableSlug` | `RestaurantPublicStorefrontPage` | Public (QR table) | All visitors / Diners | QR codes & direct link | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/r/:restaurantSlug/t/:tableSlug/order/:orderId` | `RestaurantPublicStorefrontPage` | Public (QR table) | All visitors / Diners | QR codes & direct link | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/service-provider/:providerSlug` | `ServiceProviderStorefrontPage` | Public | All visitors | Directory cards & direct URL | Firestore public projections + Storage public assets | Yes | Active |
| `/service-provider/:providerSlug/book` | `ServiceProviderStorefrontPage` | Public (noindex) | All visitors | Directory cards & direct URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/service-provider/:providerSlug/service/:serviceId` | `ServiceProviderStorefrontPage` | Public | All visitors | Directory cards & direct URL | Firestore public projections + Storage public assets | Yes | Active |
| `/service-provider/:providerSlug/track` | `ServiceProviderStorefrontPage` | Public (noindex) | All visitors | Directory cards & direct URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/s/:shopSlug` | `StorefrontIndexPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/shop/:shopSlug` | `StorefrontIndexPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dairy/:shopSlug` | `StorefrontIndexPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/s/:shopSlug/shop` | `ShopPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/shop/:shopSlug/shop` | `ShopPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dairy/:shopSlug/shop` | `ShopPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/s/:shopSlug/product/:id` | `ProductDetailPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/shop/:shopSlug/product/:id` | `ProductDetailPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dairy/:shopSlug/product/:id` | `ProductDetailPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/s/:shopSlug/cart` | `CartPage` | Customer / Guest | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/shop/:shopSlug/cart` | `CartPage` | Customer / Guest | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/dairy/:shopSlug/cart` | `CartPage` | Customer / Guest | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/s/:shopSlug/checkout` | `CheckoutPage` | Customer / Guest | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/shop/:shopSlug/checkout` | `CheckoutPage` | Customer / Guest | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/dairy/:shopSlug/checkout` | `CheckoutPage` | Customer / Guest | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/s/:shopSlug/order-success/:id` | `OrderSuccessPage` | Customer / Guest | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/shop/:shopSlug/order-success/:id` | `OrderSuccessPage` | Customer / Guest | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/dairy/:shopSlug/order-success/:id` | `OrderSuccessPage` | Customer / Guest | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/s/:shopSlug/account` | `AccountPage` | Customer / Guest | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/shop/:shopSlug/account` | `AccountPage` | Customer / Guest | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/dairy/:shopSlug/account` | `AccountPage` | Customer / Guest | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/s/:shopSlug/tracking` | `OrderTrackingPage` | Customer / Guest | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/shop/:shopSlug/tracking` | `OrderTrackingPage` | Customer / Guest | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/dairy/:shopSlug/tracking` | `OrderTrackingPage` | Customer / Guest | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | No (noindex) | Active |
| `/s/:shopSlug/contact` | `ContactPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/shop/:shopSlug/contact` | `ContactPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dairy/:shopSlug/contact` | `ContactPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/s/:shopSlug/about` | `AboutPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/shop/:shopSlug/about` | `AboutPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dairy/:shopSlug/about` | `AboutPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/s/:shopSlug/faq` | `FAQPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/shop/:shopSlug/faq` | `FAQPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dairy/:shopSlug/faq` | `FAQPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/s/:shopSlug/return-policy` | `ReturnPolicyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/shop/:shopSlug/return-policy` | `ReturnPolicyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dairy/:shopSlug/return-policy` | `ReturnPolicyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/s/:shopSlug/terms` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/shop/:shopSlug/terms` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dairy/:shopSlug/terms` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/s/:shopSlug/terms-and-conditions` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/shop/:shopSlug/terms-and-conditions` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dairy/:shopSlug/terms-and-conditions` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/s/:shopSlug/privacy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/shop/:shopSlug/privacy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dairy/:shopSlug/privacy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/s/:shopSlug/privacy-policy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/shop/:shopSlug/privacy-policy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dairy/:shopSlug/privacy-policy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/gym/:shopSlug` | `IndustryPublicPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/clinic/:shopSlug` | `IndustryPublicPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/carwash/:shopSlug` | `IndustryPublicPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dealer/:shopSlug` | `IndustryPublicPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/barber/:shopSlug` | `IndustryPublicPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/service/:shopSlug` | `IndustryPublicPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/gym/:shopSlug/contact` | `ContactPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/clinic/:shopSlug/contact` | `ContactPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/carwash/:shopSlug/contact` | `ContactPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dealer/:shopSlug/contact` | `ContactPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/barber/:shopSlug/contact` | `ContactPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/service/:shopSlug/contact` | `ContactPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/gym/:shopSlug/about` | `AboutPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/clinic/:shopSlug/about` | `AboutPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/carwash/:shopSlug/about` | `AboutPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dealer/:shopSlug/about` | `AboutPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/barber/:shopSlug/about` | `AboutPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/service/:shopSlug/about` | `AboutPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/gym/:shopSlug/terms` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/clinic/:shopSlug/terms` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/carwash/:shopSlug/terms` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dealer/:shopSlug/terms` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/barber/:shopSlug/terms` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/service/:shopSlug/terms` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/gym/:shopSlug/terms-and-conditions` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/clinic/:shopSlug/terms-and-conditions` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/carwash/:shopSlug/terms-and-conditions` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dealer/:shopSlug/terms-and-conditions` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/barber/:shopSlug/terms-and-conditions` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/service/:shopSlug/terms-and-conditions` | `TermsPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/gym/:shopSlug/privacy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/clinic/:shopSlug/privacy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/carwash/:shopSlug/privacy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dealer/:shopSlug/privacy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/barber/:shopSlug/privacy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/service/:shopSlug/privacy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/gym/:shopSlug/privacy-policy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/clinic/:shopSlug/privacy-policy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/carwash/:shopSlug/privacy-policy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/dealer/:shopSlug/privacy-policy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/barber/:shopSlug/privacy-policy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |
| `/service/:shopSlug/privacy-policy` | `PrivacyPage` | Public | All visitors | Directory cards & merchant URL | Firestore public projections + Storage public assets | Yes (dynamic) | Active |

## D. Property & Real Estate (Flagged)

| Route Path | Component / Handler | Access | Role | Navigation Location | Firebase Dependencies | SEO Index | Status / Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/properties` | `RealEstateMarketplacePage (Feature-Flagged)` | Public (when enabled) | All visitors | Hidden unless flag true | Static / SEO data modules (GTM/GA4) | No (gated by REAL_ESTATE_ENABLED) | Feature-flagged |
| `/property/:propertyId` | `RealEstateDetailPage (Feature-Flagged)` | Public (when enabled) | All visitors | Hidden unless flag true | Static / SEO data modules (GTM/GA4) | No (gated by REAL_ESTATE_ENABLED) | Feature-flagged |
| `/agency/:agencySlug` | `RealEstateAgencyStorefrontPage (Feature-Flagged)` | Public (when enabled) | All visitors | Hidden unless flag true | Static / SEO data modules (GTM/GA4) | No (gated by REAL_ESTATE_ENABLED) | Feature-flagged |

## E. Authentication & Onboarding

| Route Path | Component / Handler | Access | Role | Navigation Location | Firebase Dependencies | SEO Index | Status / Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/register` | `RegisterShopPage` | Public (auth) | Customer / Merchant / Staff | Header CTA (Get Started) | Firebase Auth + Firestore (`users`, `shops`, `shops_public`) | No (noindex) | Active |
| `/merchant/register` | `RegisterShopPage` | Public (auth) | Customer / Merchant / Staff | Direct link / auth flow | Firebase Auth + Firestore (`users`, `shops`, `shops_public`) | No (noindex) | Alias/legacy entry |
| `/login` | `LoginPage` | Public (auth) | Customer / Merchant / Staff | Direct link / auth flow | Firebase Auth + Firestore (`users`, `shops`, `shops_public`) | No (noindex) | Active |
| `/merchant/login` | `LoginPage` | Public (auth) | Customer / Merchant / Staff | Direct link / auth flow | Firebase Auth + Firestore (`users`, `shops`, `shops_public`) | No (noindex) | Alias/legacy entry |
| `/select-shop` | `SelectShopPage` | Public (auth) | Customer / Merchant / Staff | Direct link / auth flow | Firebase Auth + Firestore (`users`, `shops`, `shops_public`) | No (noindex) | Active |
| `/activate-shop` | `ActivateShopPage` | Public (auth) | Customer / Merchant / Staff | Direct link / auth flow | Firebase Auth + Firestore (`users`, `shops`, `shops_public`) | No (noindex) | Active |
| `/restricted` | `RestrictedAccessPage` | Public (auth) | Customer / Merchant / Staff | Direct link / auth flow | Static / SEO data modules (GTM/GA4) | No (noindex) | Active |
| `/services/register` | `ServiceRegisterRedirect` | Public (auth) | Customer / Merchant / Staff | Direct link / auth flow | Firestore (`shops_public`, `serviceProviders`, `directoryCategories`, `directoryReports`) | No (noindex) | Alias/legacy entry |
| `/salesman/login` | `SalesmanLoginPage` | Public (auth) | Unauthenticated / Portal Staff | Direct link | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/sales-manager/login` | `SalesManagerLoginPage` | Public (auth) | Unauthenticated / Portal Staff | Direct link | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/referral/login` | `ReferralLoginPage` | Public (auth) | Unauthenticated / Portal Staff | Direct link | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/referral/register` | `ReferralRegisterPage` | Public (auth) | Unauthenticated / Portal Staff | Direct link | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |

## F. Legal & Info Pages

| Route Path | Component / Handler | Access | Role | Navigation Location | Firebase Dependencies | SEO Index | Status / Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/about` | `PlatformAboutPage` | Public | All visitors | Header / Footer | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/contact` | `PlatformContactPage` | Public | All visitors | Header / Footer | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/faq` | `PlatformFaqPage` | Public | All visitors | Header / Footer | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/privacy-policy` | `PlatformLegalPage` | Public | All visitors | Footer: Company & Legal | Static / SEO data modules (GTM/GA4) | Yes | Active |
| `/terms-and-conditions` | `PlatformLegalPage` | Public | All visitors | Footer: Company & Legal | Static / SEO data modules (GTM/GA4) | Yes | Active |

## G. Merchant / Industry Dashboard

| Route Path | Component / Handler | Access | Role | Navigation Location | Firebase Dependencies | SEO Index | Status / Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/dashboard` | `ShopOverviewPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/pos` | `ShopPosPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/products` | `ShopProductsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/categories` | `ShopCategoriesPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/orders` | `ShopOrdersPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/customers` | `ShopCustomersPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/khata` | `ShopKhataPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/inventory` | `ShopInventoryPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/purchases` | `ShopPurchasesPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/suppliers` | `ShopSuppliersPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/coupons` | `ShopCouponsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/banners` | `ShopBannersPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/appearance` | `ShopAppearancePage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/settings` | `ShopSettingsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/staff` | `ShopStaffPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/reports` | `ShopReportsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/subscription` | `ShopSubscriptionPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/profile` | `ShopProfilePage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/marketing` | `ShopMarketingPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/gym/members` | `GymMembersPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/gym/attendance` | `GymAttendancePage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/gym/trainers` | `GymTrainersPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/clinic/appointments` | `ClinicAppointmentsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/clinic/patients` | `ClinicPatientsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/clinic/doctors` | `ClinicDoctorsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/carwash/queue` | `CarWashQueuePage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/carwash/vehicles` | `CarWashVehiclesPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/carwash/packages` | `CarWashPackagesPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/dealer/inventory` | `DealerInventoryPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/dealer/leads-deals` | `DealerLeadsDealsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/barber/appointments` | `BarberAppointmentsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/barber/services` | `BarberServicesPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/barber/staff` | `BarberStaffPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/barber/customers` | `BarberCustomersPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/dairy/deliveries` | `MilkDeliveriesPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/dairy/subscriptions` | `MilkSubscriptionsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/dairy/ledger` | `MilkLedgerPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/wholesale/pricing` | `WholesalePricingPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/wholesale/quotations` | `WholesaleQuotationsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/wholesale/orders` | `WholesaleOrdersPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/quick-vendor` | `MicroVendorQuickPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/home-seller/catalog` | `HomeSellerCatalogPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/service/jobs` | `ServiceJobsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/service/quotations` | `ServiceQuotationsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/service/catalog` | `ServiceCatalogPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/payments` | `IndustryPaymentsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/industry-reports` | `IndustryReportsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/*`) + Storage | No (noindex) | Active |
| `/dashboard/restaurant` | `RestaurantOverviewPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/restaurant*`) | No (noindex) | Active |
| `/dashboard/restaurant/overview` | `RestaurantOverviewPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/restaurant*`) | No (noindex) | Active |
| `/dashboard/restaurant/pos` | `RestaurantPosPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/restaurant*`) | No (noindex) | Active |
| `/dashboard/restaurant/tables` | `RestaurantTablesPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/restaurant*`) | No (noindex) | Active |
| `/dashboard/restaurant/qr-codes` | `RestaurantQrCodesPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/restaurant*`) | No (noindex) | Active |
| `/dashboard/restaurant/menu` | `RestaurantDigitalMenuPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/restaurant*`) | No (noindex) | Active |
| `/dashboard/restaurant/categories` | `RestaurantCategoriesPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/restaurant*`) | No (noindex) | Active |
| `/dashboard/restaurant/products` | `RestaurantFoodProductsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/restaurant*`) | No (noindex) | Active |
| `/dashboard/restaurant/modifiers` | `RestaurantModifiersPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/restaurant*`) | No (noindex) | Active |
| `/dashboard/restaurant/orders` | `RestaurantLiveOrdersPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/restaurant*`) | No (noindex) | Active |
| `/dashboard/restaurant/kitchen` | `RestaurantKitchenDisplayPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/restaurant*`) | No (noindex) | Active |
| `/dashboard/restaurant/payments` | `RestaurantPaymentsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/restaurant*`) | No (noindex) | Active |
| `/dashboard/restaurant/whatsapp` | `RestaurantWhatsappPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/restaurant*`) | No (noindex) | Active |
| `/dashboard/restaurant/reports` | `RestaurantReportsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/restaurant*`) | No (noindex) | Active |
| `/dashboard/restaurant/settings` | `RestaurantSettingsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`shops/{id}/restaurant*`) | No (noindex) | Active |
| `/dashboard/home-services/services` | `HomeServicesCatalogPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`serviceProviders`, `serviceListings`, `serviceBookings`) | No (noindex) | Active |
| `/dashboard/home-services/bookings` | `HomeServicesBookingsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`serviceProviders`, `serviceListings`, `serviceBookings`) | No (noindex) | Active |
| `/dashboard/home-services/calendar` | `HomeServicesCalendarPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`serviceProviders`, `serviceListings`, `serviceBookings`) | No (noindex) | Active |
| `/dashboard/home-services/customers` | `HomeServicesCustomersPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`serviceProviders`, `serviceListings`, `serviceBookings`) | No (noindex) | Active |
| `/dashboard/home-services/quotations` | `HomeServicesQuotationsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`serviceProviders`, `serviceListings`, `serviceBookings`) | No (noindex) | Active |
| `/dashboard/home-services/technicians` | `HomeServicesTechniciansPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`serviceProviders`, `serviceListings`, `serviceBookings`) | No (noindex) | Active |
| `/dashboard/home-services/areas` | `HomeServicesAreasPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`serviceProviders`, `serviceListings`, `serviceBookings`) | No (noindex) | Active |
| `/dashboard/home-services/reviews` | `HomeServicesReviewsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`serviceProviders`, `serviceListings`, `serviceBookings`) | No (noindex) | Active |
| `/dashboard/home-services/payments` | `HomeServicesPaymentsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`serviceProviders`, `serviceListings`, `serviceBookings`) | No (noindex) | Active |
| `/dashboard/home-services/reports` | `HomeServicesReportsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`serviceProviders`, `serviceListings`, `serviceBookings`) | No (noindex) | Active |
| `/dashboard/home-services/profile` | `HomeServicesProfilePage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`serviceProviders`, `serviceListings`, `serviceBookings`) | No (noindex) | Active |
| `/dashboard/home-services/settings` | `HomeServicesSettingsPage` | Private | Shop Member / Owner (industry-scoped) | Merchant Sidebar (industry-scoped) | Auth + Firestore (`serviceProviders`, `serviceListings`, `serviceBookings`) | No (noindex) | Active |
| `/dashboard/real-estate/properties` | `RealEstatePropertiesPage (Feature-Flagged)` | Private | Shop Member / Owner (feature-flagged) | Hidden unless REAL_ESTATE_ENABLED | Auth + Firestore (`properties`, `agencies`, `realEstate*` — gated) | No (noindex) | Feature-flagged |
| `/dashboard/real-estate/leads` | `RealEstateLeadsPage (Feature-Flagged)` | Private | Shop Member / Owner (feature-flagged) | Hidden unless REAL_ESTATE_ENABLED | Auth + Firestore (`properties`, `agencies`, `realEstate*` — gated) | No (noindex) | Feature-flagged |
| `/dashboard/real-estate/deals` | `RealEstateDealsPage (Feature-Flagged)` | Private | Shop Member / Owner (feature-flagged) | Hidden unless REAL_ESTATE_ENABLED | Auth + Firestore (`properties`, `agencies`, `realEstate*` — gated) | No (noindex) | Feature-flagged |
| `/dashboard/real-estate/settings` | `RealEstateSettingsPage (Feature-Flagged)` | Private | Shop Member / Owner (feature-flagged) | Hidden unless REAL_ESTATE_ENABLED | Auth + Firestore (`properties`, `agencies`, `realEstate*` — gated) | No (noindex) | Feature-flagged |

## H. Super Admin Dashboard

| Route Path | Component / Handler | Access | Role | Navigation Location | Firebase Dependencies | SEO Index | Status / Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/super-admin` | `SuperAdminDashboardPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin` | `SuperAdminDashboardPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/shops` | `SuperAdminShopsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/shops` | `SuperAdminShopsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/shops/:shopId` | `SuperAdminShopDetailPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/shops/:shopId` | `SuperAdminShopDetailPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/plans` | `SuperAdminPlansPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/plans` | `SuperAdminPlansPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/payments` | `SuperAdminPaymentsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/payments` | `SuperAdminPaymentsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/analytics` | `SuperAdminAnalyticsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/analytics` | `SuperAdminAnalyticsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/support` | `SuperAdminSupportPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/support` | `SuperAdminSupportPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/audit-logs` | `SuperAdminAuditLogsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/audit-logs` | `SuperAdminAuditLogsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/seo-locations` | `SuperAdminSeoLocationsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/seo-locations` | `SuperAdminSeoLocationsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/directory` | `SuperAdminDirectoryPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/directory` | `SuperAdminDirectoryPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/restaurants` | `SuperAdminRestaurantsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/restaurants` | `SuperAdminRestaurantsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/home-services` | `SuperAdminHomeServicesPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/home-services` | `SuperAdminHomeServicesPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/real-estate` | `SuperAdminRealEstatePage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/real-estate` | `SuperAdminRealEstatePage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/settings` | `SuperAdminSettingsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/settings` | `SuperAdminSettingsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales` | `SalesOverviewPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales` | `SalesOverviewPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales/portal` | `SalesPortalAccessPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales/portal` | `SalesPortalAccessPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales/members` | `SalesMembersPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales/members` | `SalesMembersPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales/members/new` | `SalesMembersPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales/members/new` | `SalesMembersPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales/members/:memberId` | `SalesMemberDetailPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales/members/:memberId` | `SalesMemberDetailPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales/teams` | `SalesTeamsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales/teams` | `SalesTeamsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales/leads` | `SalesLeadsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales/leads` | `SalesLeadsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales/registrations` | `SalesRegistrationsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales/registrations` | `SalesRegistrationsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales/referrals` | `SalesReferralsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales/referrals` | `SalesReferralsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales/targets` | `SalesTargetsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales/targets` | `SalesTargetsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales/commissions` | `SalesCommissionsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales/commissions` | `SalesCommissionsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales/payouts` | `SalesPayoutsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales/payouts` | `SalesPayoutsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales/qr-codes` | `SalesQrCodesPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales/qr-codes` | `SalesQrCodesPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales/reports` | `SalesReportsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales/reports` | `SalesReportsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales/activity-logs` | `SalesActivityLogsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales/activity-logs` | `SalesActivityLogsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |
| `/super-admin/sales/settings` | `SalesSettingsPage` | Private | Super Admin (verified claim/owner email) | Super Admin Sidebar | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Active |
| `/admin/sales/settings` | `SalesSettingsPage` | Private | Super Admin (verified claim/owner email) | Alias of /super-admin | Auth + Custom Claims + Firestore (`shops`, `shops_public`, `directory*`, `sales*`, `payments`, `auditLogs`) | No (noindex) | Alias (duplicate mount) |

## I. Salesman Portal

| Route Path | Component / Handler | Access | Role | Navigation Location | Firebase Dependencies | SEO Index | Status / Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/salesman` | `SalesmanDashboardPage` | Private | Salesman / Sales Claim | Salesman Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/salesman/leads` | `SalesmanDashboardPage` | Private | Salesman / Sales Claim | Salesman Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/salesman/referrals` | `SalesmanDashboardPage` | Private | Salesman / Sales Claim | Salesman Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/salesman/targets` | `SalesmanDashboardPage` | Private | Salesman / Sales Claim | Salesman Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/salesman/commissions` | `SalesmanDashboardPage` | Private | Salesman / Sales Claim | Salesman Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/salesman/payouts` | `SalesmanDashboardPage` | Private | Salesman / Sales Claim | Salesman Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/salesman/expenses` | `SalesmanDashboardPage` | Private | Salesman / Sales Claim | Salesman Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/salesman/materials` | `SalesmanDashboardPage` | Private | Salesman / Sales Claim | Salesman Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/salesman/activities` | `SalesmanDashboardPage` | Private | Salesman / Sales Claim | Salesman Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/salesman/qr` | `SalesmanDashboardPage` | Private | Salesman / Sales Claim | Salesman Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/salesman/notifications` | `SalesmanDashboardPage` | Private | Salesman / Sales Claim | Salesman Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |

## J. Sales Manager Portal

| Route Path | Component / Handler | Access | Role | Navigation Location | Firebase Dependencies | SEO Index | Status / Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/sales-manager` | `SalesManagerDashboardPage` | Private | Sales Manager Claim | Sales Manager Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/sales-manager/team` | `SalesManagerDashboardPage` | Private | Sales Manager Claim | Sales Manager Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/sales-manager/leads` | `SalesManagerDashboardPage` | Private | Sales Manager Claim | Sales Manager Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/sales-manager/activities` | `SalesManagerDashboardPage` | Private | Sales Manager Claim | Sales Manager Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/sales-manager/targets` | `SalesManagerDashboardPage` | Private | Sales Manager Claim | Sales Manager Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/sales-manager/reports` | `SalesManagerDashboardPage` | Private | Sales Manager Claim | Sales Manager Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/sales-manager/bonuses` | `SalesManagerDashboardPage` | Private | Sales Manager Claim | Sales Manager Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |

## K. Referral Partner Portal

| Route Path | Component / Handler | Access | Role | Navigation Location | Firebase Dependencies | SEO Index | Status / Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/referral` | `ReferralDashboardPage` | Private | Referral Agent Claim | Referral Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/referral/qr` | `ReferralDashboardPage` | Private | Referral Agent Claim | Referral Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/referral/referrals` | `ReferralDashboardPage` | Private | Referral Agent Claim | Referral Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |
| `/referral/rewards` | `ReferralDashboardPage` | Private | Referral Agent Claim | Referral Sidebar | Auth + Sales Claims + Firestore (`sales*`, `referrals`) | No (noindex) | Active |

## L. Redirects / Legacy Aliases

| Route Path | Component / Handler | Access | Role | Navigation Location | Firebase Dependencies | SEO Index | Status / Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/solutions/restaurant-pos` | `Navigate -> /solutions/restaurant-pos-qr-ordering` | Public | None | Legacy/alias redirect | Static / SEO data modules (GTM/GA4) | No (redirect) | Keep |
| `/solutions/general-store` | `Navigate -> /solutions/retail-shop-management-software` | Public | None | Legacy/alias redirect | Static / SEO data modules (GTM/GA4) | No (redirect) | Keep |
| `/solutions/real-estate` | `Navigate -> /solutions/real-estate-management-software` | Public | None | Legacy/alias redirect | Static / SEO data modules (GTM/GA4) | No (redirect) | Keep |
| `/solutions/home-services` | `Navigate -> /solutions/services-marketplace-pakistan` | Public | None | Legacy/alias redirect | Static / SEO data modules (GTM/GA4) | No (redirect) | Keep |
| `/s/:shopSlug/*` | `StoreNotFoundPage` | Public | None | Scoped 404 page | Firestore public projections + Storage public assets | No (404) | Keep |
| `/shop/:shopSlug/*` | `StoreNotFoundPage` | Public | None | Scoped 404 page | Firestore public projections + Storage public assets | No (404) | Keep |
| `/dairy/:shopSlug/*` | `StoreNotFoundPage` | Public | None | Scoped 404 page | Firestore public projections + Storage public assets | No (404) | Keep |
| `/gym/:shopSlug/*` | `StoreNotFoundPage` | Public | None | Scoped 404 page | Firestore public projections + Storage public assets | No (404) | Keep |
| `/clinic/:shopSlug/*` | `StoreNotFoundPage` | Public | None | Scoped 404 page | Firestore public projections + Storage public assets | No (404) | Keep |
| `/carwash/:shopSlug/*` | `StoreNotFoundPage` | Public | None | Scoped 404 page | Firestore public projections + Storage public assets | No (404) | Keep |
| `/dealer/:shopSlug/*` | `StoreNotFoundPage` | Public | None | Scoped 404 page | Firestore public projections + Storage public assets | No (404) | Keep |
| `/barber/:shopSlug/*` | `StoreNotFoundPage` | Public | None | Scoped 404 page | Firestore public projections + Storage public assets | No (404) | Keep |
| `/service/:shopSlug/*` | `StoreNotFoundPage` | Public | None | Scoped 404 page | Firestore public projections + Storage public assets | No (404) | Keep |
| `/shop` | `Navigate -> /s/${DEFAULT_SHOP_ID}/shop` | Public | None | Legacy/alias redirect | Static / SEO data modules (GTM/GA4) | No (redirect) | Keep |
| `/product/:id` | `LegacyProductRedirect` | Public | All visitors | Check manually | Static / SEO data modules (GTM/GA4) | No | Review |
| `/cart` | `Navigate -> /s/${DEFAULT_SHOP_ID}/cart` | Public | None | Legacy/alias redirect | Static / SEO data modules (GTM/GA4) | No (redirect) | Keep |
| `/checkout` | `Navigate -> /s/${DEFAULT_SHOP_ID}/checkout` | Public | None | Legacy/alias redirect | Static / SEO data modules (GTM/GA4) | No (redirect) | Keep |
| `/order-success/:id` | `LegacyOrderSuccessRedirect` | Public | All visitors | Check manually | Static / SEO data modules (GTM/GA4) | No | Review |
| `/account` | `Navigate -> /s/${DEFAULT_SHOP_ID}/account` | Public | None | Legacy/alias redirect | Static / SEO data modules (GTM/GA4) | No (redirect) | Keep |
| `/tracking` | `Navigate -> /s/${DEFAULT_SHOP_ID}/tracking` | Public | None | Legacy/alias redirect | Static / SEO data modules (GTM/GA4) | No (redirect) | Keep |
| `/return-policy` | `Navigate -> /s/${DEFAULT_SHOP_ID}/return-policy` | Public | None | Legacy/alias redirect | Static / SEO data modules (GTM/GA4) | No (redirect) | Keep |
| `/terms` | `Navigate -> /terms-and-conditions` | Public | None | Legacy/alias redirect | Static / SEO data modules (GTM/GA4) | No (redirect) | Keep |
| `/privacy` | `Navigate -> /privacy-policy` | Public | None | Legacy/alias redirect | Static / SEO data modules (GTM/GA4) | No (redirect) | Keep |
| `*` | `PlatformNotFoundPage` | Public | None | Fallback 404 page | Static / SEO data modules (GTM/GA4) | No (404) | Keep |
