# SB Khush — Security Audit Report

**Audit Date:** December 21, 2026
**Scope:** Client application (`src/`), `index.html`, `firestore.rules`, `storage.rules`, `firestore.indexes.json`, Cloud Functions (`functions/src/`), and dependency advisory scan (`bun audit`).

> **Important Security Disclaimer:** No web application or cloud configuration can honestly be guaranteed "100% impossible to hack." This report documents what was audited, what concrete vulnerabilities were fixed in code/rules, and what residual risks remain for ongoing hardening.

## 1. Security Hardening Completed

| Area | Finding | Fix Applied | File(s) |
| --- | --- | --- | --- |
| Public directory tampering | Risk of merchants self-promoting `isFeatured`, `isVerified`, `directoryStatus`, `status`, or `slug` | Locked privileged directory fields from non-Super Admin writes on both `shops_public` and `serviceProviders` | `firestore.rules` |
| Unapproved directory exposure | Blocked/pending listings should not be publicly queried | Restricted `shops_public` `allow list` to exclude blocked `directoryStatus` values; enforced client filter in `isDirectoryListingPubliclyVisible()` | `firestore.rules`, `src/config/directoryCategories.ts` |
| Service listing parent spoofing | Creating/updating `serviceListings` could reference another tenant's provider | Added `validSvcParent(d)` anti-spoofing helper validating parent provider ownership on create/update | `firestore.rules` |
| Directory moderation audit trail | Missing immutable audit log & abuse report rules | Added `directoryCategories`, `directoryReports`, and immutable `directoryAuditLogs` (`allow update, delete: if false;`) | `firestore.rules` |
| Client DOM XSS sink (`src/main.tsx`) | Error fallback previously wrote via `innerHTML` | Replaced with safe `document.createElement` + `textContent` construction (`0` `innerHTML`/`dangerouslySetInnerHTML`/`eval`/`new Function` sinks remain in `src/`) | `src/main.tsx` |
| External URL hygiene | Directory links from provider/shop records could contain unsafe schemes | Sanitized external URLs in `unifiedDirectoryService.ts` before rendering | `src/services/unifiedDirectoryService.ts` |
| Payment webhook security (verified) | Confirmed `restaurantPaymentWebhook` checks authenticity & replay attacks | Uses HMAC-SHA256 + `timingSafeHexCompare`, returns `503` if secret missing, `401` on invalid signature, and Firestore transaction replay guard via `restaurantWebhookEvents` | `functions/src/restaurant.ts` |

## 2. Cloud Functions & CORS Review

- **Exported Cloud Functions (`functions/src/index.ts`, `functions/src/restaurant.ts`):**
  `initializeRestaurantTables`, `restaurantPaymentWebhook`, `syncMyCustomClaims`, `approvePlatformPayment`, `rejectPlatformPayment`, `updateShopStatusAdmin`, `assignShopSubscriptionAdmin`, `manageShopTrialAdmin`, `registerShopWithCnic`, `lookupUserByEmailAdmin`, `createShopAndAssignMerchantAdmin`, `assignOrTransferShopOwnerAdmin`, `resendMerchantInvitationAdmin`, `revokeMerchantInvitationAdmin`, `claimMerchantInvitation`, `migrateShopOwnershipSchemaAdmin`, `manageShopCnicAdmin`, `deleteShopCompleteAdmin`, `purgeAllPlatformDataAdmin`.
- **Observation (`functions/src/cors.ts`):** `CORS_ALLOW_ORIGIN` is currently set to `'*'` for callable and HTTP helpers. While callable functions rely on Firebase Auth ID tokens rather than cookies, tightening `Access-Control-Allow-Origin` to an explicit allowlist (`https://sbkhush.com`, preview domains, localhost in dev) is recommended as a defense-in-depth improvement.
- **Note on `functions/` build check:** `functions/node_modules/` is absent in this container, so `functions` TypeScript compilation was **not** re-run here.

## 3. Storage Rules Review (`storage.rules`)

Reviewed complete 240-line `storage.rules` (unchanged this turn):
- **Default Deny All:** `match /{allPaths=**} { allow read, write: if false; }`.
- **Auth & Tenant Scoping:** Uses Firebase Auth custom claims (`super_admin`, `shops[shopId]` role checks, `sales_role`) plus verified owner email (`hasanaamir815@gmail.com` with `email_verified == true`).
- **Private Financial Proofs:** Checkout proofs, restaurant manual payment receipts, service proofs, subscription proofs, and sales expense receipts are **never** publicly readable; receipts restrict MIME type (`jpeg|jpg|png|pdf`), size (`<= 5 MB`), filename regex, write-once (`allow update: if false`), and SHA-256 `trackingTokenHash` metadata.
- **Public Storefront Assets:** Strictly limited to image uploads (`<= 5 MB`, `jpeg|jpg|png|webp|gif`) and tenant-admin/member writes.

## 4. Residual Findings & Recommended Backlog

### A. Static HTML Note (`index.html`)
- `index.html` line 166 uses `root.innerHTML = '...'` strictly inside a 4-second static boot-failure fallback with hardcoded markup (no user input). Still safe, can optionally migrate to DOM APIs later.

### B. 17 `<a target="_blank">` Tags Missing `rel="noopener noreferrer"` (Low Severity)
Out of 51 `<a target="_blank">` elements across `src/`, 17 lack `noopener`:
- `src/dashboard/ShopDashboardLayout.tsx:530`
- `src/dashboard/industries/BarberAppointmentsPage.tsx:425`
- `src/dashboard/industries/BarberCustomersPage.tsx:105`
- `src/dashboard/industries/BarberOverviewPage.tsx:234`
- `src/dashboard/industries/CarWashQueuePage.tsx:563`
- `src/dashboard/industries/ClinicAppointmentsPage.tsx:406`
- `src/dashboard/industries/DealerLeadsDealsPage.tsx:351`
- `src/dashboard/industries/GymMembersPage.tsx:494`
- `src/dashboard/industries/GymOverviewPage.tsx:187`
- `src/dashboard/industries/HomeSellerPages.tsx:109`, `:281`
- `src/dashboard/industries/MilkLedgerPage.tsx:210`
- `src/dashboard/realEstate/RealEstateSettingsPage.tsx:57`
- `src/pages/IndustryPublicPage.tsx:401`
- `src/pages/MilkPublicHomePage.tsx:312`
- `src/pages/OrderTrackingPage.tsx:392`
- `src/pages/ProductDetailPage.tsx:424`

### C. Dependency Advisory Summary (`bun audit` — Read-Only)
18 transitive advisories reported (**2 critical, 12 high, 3 moderate, 1 low**) across:
- `cross-spawn` (via `vite-plugin-pwa` / `workbox-build`)
- `websocket-driver` and `@grpc/grpc-js` (via `firebase`)
- `dompurify` (via `jspdf`)
- `ws` (via `@google/genai`)
- `glob`, `minimatch`

No blind major upgrades were applied automatically to avoid breaking Vite/Firebase/PDF builds. Plan targeted minor/patch upgrades in a dedicated dependency PR with full regression testing.

### D. Not Tested Live
- Firebase Emulator security rules unit tests against live Firestore/Storage rule evaluator were **not** executed in this workspace.
- Penetration testing, CSP header validation on GitHub Pages/CDN, and live Auth token claim refresh E2E tests remain recommended prior to production rule deployment.
