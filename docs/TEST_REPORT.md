# SB Khush — Honest Verification & Test Report

**Date:** December 21, 2026
**Environment:** Linux container (Node.js / Vitest v5.1.1 / TypeScript / Vite)

## 1. Passed Checks

| Check | Command / Tool | Result | Notes |
| --- | --- | --- | --- |
| Production build | `compile_applet` (`vite build`) | **PASSED** | Clean production build succeeded |
| TypeScript typecheck | `lint_applet` (`tsc --noEmit`) | **PASSED** | Zero TypeScript errors |
| Unit & regression suite | `npm test -- --reporter=dot` | **PASSED (266 / 267 tests; 23 / 24 files)** | Includes `tests/unifiedDirectoryAndSecurity.test.ts` (9 tests), `tests/platformAuditRegression.test.ts`, `tests/saasPlatform.test.ts`, `tests/homeServicesMarketplace.test.ts`, SEO/analytics/RTL suites |
| Dangerous DOM sink scan | Python static scan over `src/` | **PASSED** | `0` occurrences of `dangerouslySetInnerHTML`, `.innerHTML =`, `eval(`, or `new Function` in `src/` |
| Route inventory parse | Python parser over `src/App.tsx` | **PASSED** | Generated `docs/COMPLETE_ROUTE_INVENTORY.md` with 335 expanded concrete route patterns (160 public / 175 private) |
| Release ZIP integrity | Python `zipfile.testzip()` | **Verified after packaging** | Excludes `node_modules`, `functions/lib`, `.git`, `dist`, `.vitest`, `*.zip`, `.env` secrets (keeps `.env.example`), and `public/assets/aistudio/` |

## 2. Failed Checks

| Check | File & Line | Failure Reason | Impact |
| --- | --- | --- | --- |
| Clean production assets check | `tests/demoSuperAdmin.test.ts:32` | `Expected public/assets to be deleted` | **Container-only false positive.** `public/assets/aistudio/` stores uploaded user prompt attachments inside the AI Studio workspace. It is preserved locally and excluded from `sb-khush-platform-updated.zip` so clean GitHub checkouts pass. |

## 3. Not Run (Explicitly Out of Scope for This Container)

The following checks were **not** executed here and must be run before/after production rollout as described in `docs/DEPLOYMENT_GUIDE.md`:

- **Cloud Functions TypeScript rebuild (`functions/`):** `functions/node_modules/` is not installed in this container (pre-built `functions/lib/` exists). Run `cd functions && npm install && npm run build` locally/CI before deploying Functions.
- **Firebase Emulator Security Rules tests:** `firestore.rules` and `storage.rules` were reviewed statically and checked by regex unit tests, but **not** evaluated against the live Firebase Emulator Suite.
- **End-to-End Browser & Real Auth Tests:** Sign-up, Google Auth, CNIC verification, checkout, payment proof upload, restaurant QR ordering, and Super Admin directory moderation flows were not executed against live Firebase services.
- **Real-Device Mobile, Accessibility & Lighthouse Audits:** Not run in this headless container.
- **Production Dependency Remediation:** `bun audit` ran read-only (reported 18 transitive advisories: 2 critical, 12 high, 3 moderate, 1 low). No major upgrades were applied automatically.
- **Live Hosting / Firebase Deployment:** Intentionally not performed automatically.
