# SB Khush — Firebase Rules & Indexes Changes

**Files Updated:**
- `firestore.rules` (2,560 lines total)
- `firestore.indexes.json` (37 composite indexes total)

**Unchanged:**
- `storage.rules` (240 lines — audited, already enforces default-deny, custom-claim RBAC, private financial proofs, MIME/size checks, and write-once receipt uploads).

> **Deployment Note:** Rules and indexes have **NOT** been auto-deployed. Review and test against the Firebase Emulator first, then deploy manually via `firebase deploy --only firestore:rules,firestore:indexes` (see `docs/DEPLOYMENT_GUIDE.md`).

## 1. Firestore Rules Changes (`firestore.rules`)

### A. `shops_public`
- Extended the field `hasOnly(...)` whitelist to permit optional unified directory metadata (`mainCategoryId`, `subcategoryId`, `directoryStatus`, `isFeatured`, `featuredStartAt`, `featuredEndAt`, `featuredPriority`, `featuredSection`, `isVerified`, `verifiedAt`).
- Restricted `allow list` to exclude blocked `directoryStatus` values (`draft`, `submitted`, `pending_review`, `rejected`, `suspended`, `archived`) so unapproved listings cannot be enumerated publicly.
- Locked `isFeatured`, `featuredStartAt`, `featuredEndAt`, `featuredPriority`, `featuredSection`, `isVerified`, `verifiedAt`, `directoryStatus`, `status`, and `slug` from non-Super Admin create/update writes.

### B. `serviceProviders`
- Locked `isFeatured`, `featured*`, `isVerified`, `directoryStatus`, `status`, and `slug` from non-Super Admin writes so providers cannot self-promote or bypass moderation.

### C. `serviceListings`
- Added helper `validSvcParent(d)` directly above `match /serviceListings/{listingId}` to verify parent provider ownership on create and update, preventing cross-tenant listing spoofing while keeping the match block compact.

### D. New Unified Directory Collections
- **`directoryCategories`:** Public read for active taxonomy; create/update/delete restricted strictly to Super Admins.
- **`directoryReports`:** Validated abuse/inaccuracy report creation; read/update/resolve/delete restricted strictly to Super Admins.
- **`directoryAuditLogs`:** Read restricted to Super Admins; create by Super Admins (immutable fields); **`allow update, delete: if false;`** to preserve tamper-evident moderation history.

## 2. Firestore Composite Indexes Added (`firestore.indexes.json`)

Added 9 composite indexes (bringing total to **37**) supporting paginated directory queries, category/city filtering, featured ordering, moderation queues, abuse reports, and immutable audit logs across:
- `shops_public`
- `serviceProviders`
- `directoryCategories`
- `directoryReports`
- `directoryAuditLogs`

## 3. Backward Compatibility Guarantee

- Legacy active `shops_public` documents lacking the new optional fields remain readable and are preserved untouched.
- Existing `buildValidShopPublicProjection()` 19-key write contract stays valid.
- Existing Auth custom claims (`super_admin`, `shops[shopId]`, `sales_role`) and verified owner email (`hasanaamir815@gmail.com`) rules were not loosened.
