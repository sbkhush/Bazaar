# SB Khush — Rollback Guide

**Backup Archive Preserved in Workspace:** `sb-khush-pre-audit-backup.zip` (keep intact until production sign-off is complete).

> **Golden Rule:** Never delete merchant collections (`shops`, `shops_public`, `serviceProviders`, `serviceListings`, `serviceBookings`, `users`, or order/payment subcollections) during a rollback.

## 1. Roll Back Frontend / Application Code

### Option A — Git Revert (Recommended if deployed from GitHub)
1. Identify the last known-good commit before the update:
   ```bash
   git log -n 10 --oneline
   ```
2. Create a safe revert commit (preserves history instead of force-pushing):
   ```bash
   git revert <commit-hash>
   git push origin main
   ```
3. GitHub Actions (`.github/workflows/deploy.yml`) will rebuild and republish the prior frontend bundle to GitHub Pages.

### Option B — Restore from Pre-Audit ZIP
1. Extract `sb-khush-pre-audit-backup.zip` into a clean temporary directory (do not overwrite `.env` or secret files blindly).
2. Compare diffs against the current working tree before committing:
   ```bash
   diff -rq ./src /tmp/pre-audit/src
   ```
3. Copy back only the files you need to revert, run `npm run build` and `npm test`, then push through the normal CI workflow.

## 2. Roll Back Firestore Rules & Indexes

1. In Firebase Console → **Firestore Database → Rules → History**, select the previous active release and click **Restore**.
2. Or restore `firestore.rules` from Git / `sb-khush-pre-audit-backup.zip` and deploy manually:
   ```bash
   firebase deploy --only firestore:rules
   ```
3. **Important:** Additive composite indexes in `firestore.indexes.json` do not break older clients. Only remove newly added indexes if explicitly required to free quota.
4. Keep `directoryAuditLogs`, `directoryReports`, and any newly created `directoryCategories` documents intact for auditability — older UI versions safely ignore unused collections.

## 3. Roll Back Optional Fields Safely

All new fields added during this upgrade (`mainCategoryId`, `subcategoryId`, `directoryStatus`, `isFeatured`, `featuredStartAt`, `featuredEndAt`, `featuredPriority`, `featuredSection`, `isVerified`, `verifiedAt`) are optional and backward-compatible. No destructive field removal is needed during rollback.

## 4. Post-Rollback Health Checklist

- [ ] Homepage `https://sbkhush.com/` loads with HTTP 200 and no console errors.
- [ ] Existing public storefronts (`/s/<slug>`, `/shop/<slug>`, `/r/<slug>/menu`) render products/menus correctly.
- [ ] Merchant login (`/login`), merchant dashboard (`/dashboard`), and Super Admin portal (`/super-admin`) work with existing accounts.
- [ ] GTM `GTM-NDBR6WDF` fires exactly once per page load.
- [ ] `robots.txt`, `sitemap.xml`, and `404.html` respond normally.
- [ ] Existing merchant records and financial proof uploads remain untouched.
