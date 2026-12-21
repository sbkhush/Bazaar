# SB Khush — Production Deployment Guide

**Production Domain:** `https://sbkhush.com/`
**Firebase Project:** `primeval-objective-t8chg`
**Firestore Database:** `ai-studio-bazaarpkecommerc-94c8ec32-7dba-4ff3-a6e4-6aa9072c863c`
**CI/CD Workflow:** `.github/workflows/deploy.yml` (GitHub Pages)

> **Important:** Nothing in this update was auto-deployed. Execute each deployment step below manually after reviewing tests and emulator checks.

## 1. Local Setup & Verification

```bash
npm install --legacy-peer-deps --no-audit --no-fund
npm run lint
npm test
npm run build
```

Verify environment variables against `.env.example` (never commit secrets):
- Optional: `VITE_ENABLE_REAL_ESTATE=false` (keeps Property & Real Estate gated until launch)
- Optional: `VITE_GA_MEASUREMENT_ID` (defaults to `G-GQQ2HEMF7C`), `VITE_GTM_ID` (defaults to `GTM-NDBR6WDF`)
- Optional: `VITE_FIREBASE_APP_CHECK_SITE_KEY`, `VITE_API_BASE_URL`

## 2. Pre-Deployment Firebase Emulator Check (Recommended)

Before deploying security rules or indexes to production:

```bash
firebase emulators:start --only auth,firestore,storage
```

Verify:
- Anonymous/public users can read only `active` + approved/published `shops_public` entries (cannot list `pending_review`, `draft`, `rejected`, `suspended`, or `archived`).
- Non-Super Admin merchants **cannot** modify `isFeatured`, `featured*`, `isVerified`, `directoryStatus`, `status`, or `slug` on `shops_public` or `serviceProviders`.
- Creating/updating `serviceListings` rejects spoofed parent provider IDs.
- `directoryAuditLogs` rejects any update or delete attempt.
- Private payment receipts in Storage remain unreadable by non-staff users.

## 3. Manual Firebase Rules & Indexes Deployment

Deploy **only** Firestore rules and indexes first (additive and backward-compatible):

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

Wait for composite indexes (37 total in `firestore.indexes.json`) to finish building in Firebase Console before enabling heavy traffic on `/services`.

> `storage.rules` was audited and unchanged; deploy it separately only if you modify it (`firebase deploy --only storage`).

## 4. Cloud Functions Check (Optional / Only When Changed)

`functions/` was not modified in this audit pass. If deploying Functions later:

```bash
cd functions
npm install
npm run build
cd ..
firebase deploy --only functions
```

Ensure webhook secrets (`SAFEPAY_WEBHOOK_SECRET`, `JAZZCASH_INTEGRITY_SALT`, `EASYPAISA_HASH_KEY`) are configured in Secret Manager / Functions environment before accepting live gateway webhooks.

## 5. GitHub Pages Production Deployment

Push verified changes to `main` (or trigger `workflow_dispatch` in GitHub Actions). `.github/workflows/deploy.yml` runs:
1. Node.js 22 setup + `npm install --legacy-peer-deps --no-audit --no-fund`
2. `npm run lint` (TypeScript typecheck)
3. `npm test` (unit test suite)
4. `npm run build` with `VITE_BASE_PATH="/"` automatically detected from `public/CNAME` (`sbkhush.com`)
5. Creates `dist/.nojekyll`, copies `public/CNAME` → `dist/CNAME`, verifies root-relative asset paths, `dist/index.html`, `dist/404.html`, `dist/sitemap.xml`, `dist/sitemap-services.xml`
6. Publishes `./dist` to GitHub Pages.

## 6. Safe, Idempotent Directory Backfill Plan (No Destructive Migrations)

Existing active merchants remain visible in `/services` without any mandatory migration. When ready to assign explicit unified category metadata to legacy active shops:
1. Back up Firestore via Firebase Console export (scheduled/manual export to GCS).
2. Run a **dry-run script** that reads `shops_public` and computes `resolveDirectoryCategory(doc.businessType, ...)`.
3. Print any documents returning `needsAdminReview: true` — **never** bulk-reassign unknowns to `general_store`.
4. Only update documents missing `mainCategoryId` / `subcategoryId` / `directoryStatus`, keeping `businessType` untouched.
5. Spot-check counts inside `/super-admin/directory` (Listings & Featured tab).
