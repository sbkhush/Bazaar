# SB Khush SaaS Platform — Firebase Security Rules & Backend Authorization Audit Report

**Target Platform:** SB Khush (`https://sbkhush.com/`)  
**Scope Inspected:**
- `firestore.rules` (all root collections & tenant/industry subcollections)
- `storage.rules` (all storefront, payment receipt, sales, and user asset paths)
- `functions/src/index.ts` & `functions/src/cors.ts` (Firebase Admin SDK Cloud Functions)
- `server.ts` (Express REST API proxy & server-side verification endpoints)
- `src/services/roleGuard.ts`, `src/context/AuthContext.tsx`, `src/services/tenantService.ts`, `src/services/storageService.ts`

**Production Safety Guarantee:** No production Firestore documents, Storage objects, Auth users, or live deployed rules were modified during this audit. All remediations are delivered in a separate updated copy under `security-audit-fixes/`.

---

## 1. User Roles & Access Control Matrix

| Role | Primary Claim / Identity Source | Intended Scope |
|---|---|---|
| **Customer** | Firebase Auth (`uid`) without shop/sales/admin privileges (`guest` strictly limited to public storefront checkout/contact) | Read public store data; read/cancel own `Pending` orders; upload/read own payment proof; manage own `carts`, `wishlists`, `support_tickets`, `users/{uid}` |
| **Shop Owner** (`shop_owner`) | `shops/{shopId}` `ownerUid`/`merchantUid`/`ownerId == uid` + `shops/{shopId}/staff/{uid}` + `shops[shopId]` claim | Full tenant administration, staff management (cannot assign `super_admin`), subscription payment submission, shop branding & financial records |
| **Shop Admin** (`shop_admin`) | Active `shops/{shopId}/staff/{uid}` (`role: 'shop_admin'`) + `shops[shopId]` claim | Tenant operations, staff management below `shop_admin`, products, orders, receipts, private shop settings |
| **Staff / Cashier** (`manager`, `doctor`, `trainer`, `salesperson`, `shop_staff`) | Active `shops/{shopId}/staff/{uid}` + granular `permissions[]` array | Scoped strictly by `permissions[]` (e.g., `pos`, `inventory`, `orders`, `clinic_patients`, `payments_record`); no master shop config overwrite or destructive deletes |
| **Sales Manager** (`sales_manager`) | `sales_role == 'sales_manager'` claim + `users/{uid}.role` + `salesMembers` | View/assign leads and view activities/targets/bonus recommendations strictly for reps where `assignedManagerUid == uid`; read `salesSettings`, `salesMaterials` |
| **Salesman** (`salesman`, `senior_salesman`) | `sales_role` claim + `users/{uid}.role` + `salesMembers` | Create/update own `salesLeads` & `salesActivities`; submit `pending` `salesExpenses` & own expense slips; read-only view of own `commissionLedger` & `commissionPayouts` |
| **Referral Partner** (`referral_agent`) | `sales_role == 'referral_agent'` claim + `users/{uid}.role` + `salesMembers` | Read `salesMaterials` and own `referralAttributions`/`commissionLedger`/`commissionPayouts`; denied `salesSettings`, `salesLeads`, `salesActivities`, `salesExpenses` |
| **Super Admin** (`super_admin`) | `platform_admins/{uid}`, `admins/{uid}` (`role: 'super_admin'`), verified bootstrap admin email, live `auth.getUser(uid)` check | Platform-wide management, payment approvals, shop lifecycle, CNIC registry administration, sales commission/payout/expense decisions |

---

## 2. Complete Firestore & Storage Inventory

### A. Firestore Root Collections
- `platform_admins/{adminId}`
- `platform_settings/{docId}`
- `platform_plans/{planId}`
- `platform_payments/{paymentId}`
- `platform_payment_receipts/{receiptId}`
- `platform_activity_logs/{logId}`
- `support_tickets/{ticketId}`
- `shop_slugs/{slug}`
- `shop_invites/{inviteId}`
- `shops_public/{shopId}`
- `cnic_registry/{hmacKey}`
- `archived_shops/{shopId}` + `/orders/{orderId}`
- `users/{userId}` + `/shopMemberships/{shopId}`
- `shopMembers/{memberId}`
- `merchantInvitations/{inviteId}`
- `shops/{shopId}` (and all subcollections below)
- Sales portal: `salesSettings/{docId}`, `salesReferralIndex/{code}`, `salesMembers/{memberId}`, `salesTeams/{teamId}`, `salesLeads/{leadId}`, `salesActivities/{activityId}`, `salesTargets/{targetId}`, `referralAttributions/{shopId}`, `commissionLedger/{commissionId}`, `commissionPayouts/{payoutId}`, `salesExpenses/{expenseId}`, `salesBonusRecommendations/{recId}`, `salesMaterials/{materialId}`, `salesNotifications/{notifId}`, `salesQrEvents/{eventId}`, `salesAuditLogs/{logId}`
- Legacy collections: `admins/{adminId}`, `products`, `categories`, `banners`, `settings`, `coupons`, `orders`, `order_tracking`, `reviews`, `inventory_logs`, `contact_messages`

### B. Tenant Subcollections (`shops/{shopId}/...`)
- Core retail: `staff`, `products`, `categories`, `banners`, `settings` (`public` / `private`), `pages`, `coupons`, `carts`, `wishlists`, `reviews`, `orders`, `order_tracking`, `pickup_slots`, `inventory_logs`, `contact_messages`, `newsletter_subscribers`, `payment_receipts`, `customers`, `suppliers`, `purchases`, `pos_sales`, `stock_movements`, `khata_ledger`, `expenses`, `notifications`, `activity_logs`, `auditLogs`, `public_offerings`
- Multi-industry verticals:
  - Gym: `gym_plans`, `gym_workout_plans`, `gym_members`, `gym_attendance`
  - Clinic: `clinic_doctors`, `clinic_patients`, `clinic_medical_notes`, `clinic_appointments`
  - Car Wash: `carwash_packages`, `carwash_customers`, `carwash_vehicles`, `carwash_jobs`
  - Car Dealer: `vehicles` (private cost/profit), `publicVehicles`, `dealer_inquiries`, `dealer_leads`, `dealer_deals`
  - Barber: `barber_services`, `barber_staff`, `barber_appointments`
  - Dairy / Milk: `milk_subscription_plans`, `milk_subscriptions`, `milk_deliveries`, `dairy_payments`
  - Shared vertical: `industry_payments`

### C. Firebase Storage Paths
- Public storefront assets: `shops/{shopId}/logo/**`, `products/**`, `banners/**`, `categories/**`, `pages/**`, `vehicles/**`, `platform/brand/**`
- Internal operational receipts: `shops/{shopId}/receipts/**`
- Private financial & payment proofs: `shops/{shopId}/payments/{orderSessionId}/{fileName}`, `shops/{shopId}/subscription/**`, `platform/payments/{shopId}/{fileName}`
- Sales & user assets: `sales/materials/**`, `sales/expenses/{userId}/{expenseId}/{fileName}`, `users/{userId}/profile/{fileName}`

---

## 3. Identified Vulnerabilities & Remediations

| # | Severity | Layer / Location | Vulnerability Identified | Fix Applied in `security-audit-fixes/` |
|---|---|---|---|---|
| 1 | **Critical** | `firestore.rules` (`shops/{shopId}`) | Any active staff member (`isShopMember`) could modify master shop fields (`name`, `ownerName`, `ownerPhone`, `address`, `theme`). Pending activation checked only empty `ownerId` without checking `ownerUid` and `merchantUid`. | Restricted master `shops/{shopId}` updates to `isShopAdmin(shopId)` or `hasAnyShopPerm(['settings', 'appearance'])`; limited general `isShopMember` updates solely to `usage`, `lastActivityAt`, `onboardingChecklist`, `updatedAt`. Enforced empty `ownerId`, `ownerUid`, and `merchantUid` on pending activation. |
| 2 | **Critical** | `storage.rules` (`payments`, `subscription`, `platform/payments`, `sales/expenses`, `receipts`) | Cloud Storage treats object uploads (`uploadBytes`) to existing paths as `create`, while `allow update` applies only to metadata updates. Without `resource == null`, any authorized uploader or staff member could overwrite submitted payment receipts in place. Unauthenticated callers could also upload `guest` blobs directly to Storage. | Added `resource == null` on all write-once `create` rules (`payments`, `subscription`, `platform/payments`, `sales/expenses`) and on non-admin `receipts` creates; required `isSignedIn()` + `uploaderUid == request.auth.uid` on `shops/{shopId}/payments/...`; restricted payment receipt reads to `isShopAdmin(shopId)` or matching `uploaderUid`. |
| 3 | **High** | `firestore.rules` (`orders`, `payment_receipts`, `settings`, `vehicles`, `customers`, subcollections) | `orders` `allow get`/`list`, `payment_receipts` `allow get`/`list`, `settings/private`, `vehicles` (private profit), and operational ledgers allowed read access via broad `isShopMember(shopId)` — exposing PII and private purchase pricing to cashiers/trainers without matching permissions. | Removed `isShopMember` bypass from `orders`, `payment_receipts`, `settings`, `vehicles`, `customers`, `suppliers`, `purchases`, `pos_sales`, `stock_movements`, `khata_ledger`, `expenses`, `activity_logs`, `auditLogs`, and industry subcollections; enforced domain `hasShopPermission` / `hasAnyShopPerm`. Restricted `contact_messages` and `notifications` `delete` to `isShopAdmin(shopId)`. |
| 4 | **High** | `firestore.rules` (`notifications`, `order_tracking`, `orders`, `pickup_slots`, `reviews`, `newsletter_subscribers`, bookings) | Unauthenticated callers could flood `notifications` (`type == 'order'`) without an order, create arbitrary `order_tracking` docs without an order, read inactive/draft `coupons/{id}`, and submit orders/bookings on `suspended` or nonexistent shops. | Added `isPublicStoreActive()` (`shops_public/{shopId}.status == 'active'`) across public creates; linked `notifications` (`type == 'order'`) and `order_tracking` atomically to `existsAfter(.../orders/$(orderId))`; restricted `coupons` `allow get` to `isShopMember(shopId) \|\| isActive == true`. |
| 5 | **High** | `firestore.rules` (`platform_activity_logs`, `salesAuditLogs`, `salesNotifications`, `admins`) | Any signed-in customer could inject fabricated entries into `platform_activity_logs`, `salesAuditLogs` (even `actorRole: 'super_admin'`), and `salesNotifications`. | Restricted `platform_activity_logs` creates to verified `ticket`/`shop` actions by their actual owners; restricted `salesAuditLogs` and `salesNotifications` creates to verified `salesMembers` (`hasSalesClaimRole`) and forbade non-Super-Admin `actorRole: 'super_admin'`; locked `admins/{adminId}` bootstrap writes to `adminId == request.auth.uid`. |
| 6 | **High** | `functions/src/index.ts` & `functions/src/cors.ts` | `assertSuperAdmin` trusted stale `tokenClaims.super_admin === true` without verifying live DB/disabled state; `rebuildCustomClaimsForUser` did not revoke refresh tokens when privileges were removed; Admin SDK doc IDs lacked path-traversal checks; `CORS_ALLOW_ORIGIN` used `'*'`. | `assertSuperAdmin` now always validates live `auth.getUser(uid)` (`!disabled`) and live Firestore admin records; `rebuildCustomClaimsForUser` calls `auth.revokeRefreshTokens(uid)` on demotion; added `assertValidDocId`; added blocked-account & email checks on shop registration/claim; replaced wildcard CORS with strict origin allowlist. |
| 7 | **High** | `server.ts` (Express Proxy & APIs) | `sanitizeShopId` silently defaulted invalid/empty `shopId` to `'bazaarpk'`; `/api/orders/create` trusted client `userId` without Bearer token verification (risking UID spoofing and OTP/trackingToken leak) and allowed orders if `shops_public` did not exist; production `CNIC_HMAC_SECRET` fell back to a predictable hardcoded constant; `/api/sales/referrals/record` trusted `req.body.ownerEmail` before `verifiedUser.email`. | Changed `sanitizeShopId` to return `''` and enforce `400`; required Bearer verification when `userId !== 'guest'` and active `shops_public` existence in order/upload/newsletter/slot routes; made `CNIC_HMAC_SECRET` fail-closed in `production`; prioritized `verifiedUser.email` on referral recording; verified shop non-ownership before invitation claims. |

---

## 4. Admin SDK & Server Authorization Verification

- **Cloud Functions (`functions/src/index.ts`)**: All Admin SDK callables bypass Firestore/Storage Security Rules by design. Hardened `assertSuperAdmin` verifies live Auth user status (`!disabled`) plus live `platform_admins/{uid}` / `admins/{uid}` / verified bootstrap email on every privileged call (`approvePlatformPayment`, `rejectPlatformPayment`, `updateShopStatusAdmin`, `assignShopSubscriptionAdmin`, `manageShopTrialAdmin`, `lookupUserByEmailAdmin`, `createShopAndAssignMerchantAdmin`, `assignOrTransferShopOwnerAdmin`, `resendMerchantInvitationAdmin`, `revokeMerchantInvitationAdmin`, `manageShopCnicAdmin`, `deleteShopCompleteAdmin`, `purgeAllPlatformDataAdmin`). All doc IDs are validated via `assertValidDocId`, and privilege removals revoke refresh tokens.
- **Express Backend (`server.ts`)**: Admin/staff/super-admin routes pass the caller's Firebase ID token (`restGetDoc(..., verifiedUser.idToken)` / `restCommitWrites`) and call `isAuthorizedSuperAdmin` / `isAuthorizedShopMember` / `resolveTrustedServerRole`. Public routes (`/api/orders/create`, `/api/uploads/payment-proof`, `/api/newsletter/subscribe`, `/api/storefront/contact`, `/api/orders/pickup-slots`, `/api/orders/track`) now enforce strict `sanitizeShopId` rejection (`400`), active storefront verification, and Bearer ownership verification for authenticated orders.

---

## 5. Actual Test Execution Results (PASS / FAIL)

### A. Firebase Emulator Suite — Baseline Original Rules (`RULES_ROOT=.`)
Command:
```bash
RULES_ROOT=. NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost firebase emulators:exec --project primeval-objective-t8chg --config security-audit-fixes/firebase.json --only auth,firestore,storage "npx vitest run security-audit-fixes/tests/emulatorRules.test.ts"
```
**Observed Result:** **14 PASSED, 7 FAILED** (21 total tests, duration `20.91s`).  
Baseline failures directly confirmed:
1. Unauthenticated read of inactive coupon `DRAFT99` succeeded.
2. Unauthenticated Storage upload (`sess_anon/spam.png`) succeeded.
3. Cashier (`shop_staff`) overwrote master `shops/shop-a.name`.
4. Customer forged `platform_activity_logs` entry.
5. Client order creation with `orderId` inside `notifications` failed strict keys check on unpatched rule.
6. Customer created order against `shop-suspended`.
7. Cashier without `orders`/`payments_record` permission read private `payment_receipts`.

### B. Firebase Emulator Suite — Hardened Rules (`security-audit-fixes/`)
Command:
```bash
NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost firebase emulators:exec --project primeval-objective-t8chg --config security-audit-fixes/firebase.json --only auth,firestore,storage "npx vitest run security-audit-fixes/tests/emulatorRules.test.ts"
```
**Observed Result:** **21 PASSED, 0 FAILED** (21 total tests across 10 security suites, duration `25.12s`):
- Suite 1: Unauthenticated Read/Write Controls (Firestore & Storage) — **3/3 PASS** (Allowed & Denied tested separately)
- Suite 2: Customer Cross-Account Data Isolation — **2/2 PASS**
- Suite 3: Multi-Tenant Cross-Shop Isolation (Shop A vs Shop B) — **2/2 PASS**
- Suite 4: Staff / Cashier Least-Privilege Boundaries — **2/2 PASS**
- Suite 5: Role Escalation & Audit-Log Spoofing Prevention — **2/2 PASS**
- Suite 6: Order Modification & Creation Integrity — **2/2 PASS**
- Suite 7: Payment Verification & Financial Approval Controls — **2/2 PASS**
- Suite 8: Storage Upload Validation & Private Path Enforcement — **2/2 PASS**
- Suite 9: Private Payment Receipt Access Matrix (Firestore & Storage) — **2/2 PASS**
- Suite 10: Sales Portal 4-Role Isolation — **2/2 PASS**

### C. Server & Cloud Functions Authorization Verification Suite
Command:
```bash
npx vitest run security-audit-fixes/tests/serverAuth.test.ts
```
**Observed Result:** **7 PASSED, 0 FAILED** (7 total tests, duration `598ms`).

---

## 6. Exact Commands to Re-Run Security Tests

1. **Run Firebase Emulator Firestore + Storage Security Suite (Hardened Rules):**
   ```bash
   NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost \
     firebase emulators:exec --project primeval-objective-t8chg \
     --config security-audit-fixes/firebase.json \
     --only auth,firestore,storage \
     "npx vitest run security-audit-fixes/tests/emulatorRules.test.ts"
   ```
2. **Run Server & Cloud Functions Authorization Checks:**
   ```bash
   npx vitest run security-audit-fixes/tests/serverAuth.test.ts
   ```
3. **Run Baseline Comparison Against Original Unpatched Rules:**
   ```bash
   RULES_ROOT=. NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost \
     firebase emulators:exec --project primeval-objective-t8chg \
     --config security-audit-fixes/firebase.json \
     --only auth,firestore,storage \
     "npx vitest run security-audit-fixes/tests/emulatorRules.test.ts"
   ```

---

## 7. Safe Manual Deployment Instructions (Requires Explicit Approval)

Nothing has been deployed to `primeval-objective-t8chg`. When you are ready to promote these fixes to production:

1. **Copy hardened files from `security-audit-fixes/` into the project root** (after reviewing diffs):
   - `security-audit-fixes/firestore.rules` -> `firestore.rules`
   - `security-audit-fixes/storage.rules` -> `storage.rules`
   - `security-audit-fixes/functions/src/cors.ts` -> `functions/src/cors.ts`
   - `security-audit-fixes/functions/src/index.ts` -> `functions/src/index.ts`
   - `security-audit-fixes/server.ts` -> `server.ts`
   - `security-audit-fixes/src/services/tenantService.ts` -> `src/services/tenantService.ts`
2. **Ensure production environment secrets are configured:**
   - Verify `CNIC_HMAC_SECRET` is set in both Cloud Functions Secrets (`firebase functions:secrets:set CNIC_HMAC_SECRET`) and your Express server environment before starting `server.ts` in `NODE_ENV=production`.
   - Note on guest checkout payment proof uploads: hardened `storage.rules` requires signed-in upload (`request.auth != null`) for direct Storage SDK uploads; verify guest checkout routes payment slips via `/api/uploads/payment-proof` or Firebase Anonymous Auth if enabled.
3. **Build and deploy selectively after final review:**
   ```bash
   npm run build
   cd functions && npm install && npm run build && cd ..
   firebase deploy --only firestore:rules,storage,functions
   ```
