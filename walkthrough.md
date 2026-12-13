# Security Summary

A full security review of SB Khush's Firebase Firestore rules, Cloud Storage rules, Cloud Functions, and Express backend endpoints was completed without touching production data or deploying any live changes. All patched files, automated tests, and the full audit report are saved in the separate `security-audit-fixes/` directory.

The audit uncovered seven concrete security gaps across rules and backend routes:
- Low-privilege store staff (`isShopMember`) could update master store settings (`shops/{shopId}`), read private checkout receipts, read private store settings, read orders/patients/private vehicle pricing without matching permissions, and delete customer inquiries or notifications.
- Existing Firebase Storage rules allowed overwriting uploaded payment receipts and expense slips via `uploadBytes` (because Storage treats uploads to existing paths as `create` unless `resource == null` is enforced), and permitted unauthenticated guest uploads directly to Storage.
- Inactive/draft coupons were readable by direct document ID lookup (`allow get: if isValidId(couponId)`), and unauthenticated visitors could create fake order notifications, unlinked tracking records, or orders on suspended stores.
- Any signed-in customer could write fabricated entries into `platform_activity_logs` and `salesAuditLogs` / `salesNotifications`.
- Cloud Functions trusted potentially stale `super_admin` token claims without checking live disabled/admin status, omitted refresh token revocation when privileges were revoked, accepted unvalidated document IDs, and used wildcard `'*'` CORS headers.
- Express backend routes silently fell back to `'bazaarpk'` when given invalid `shopId` inputs, trusted unverified `userId` in `/api/orders/create` without checking the Bearer token, used a predictable fallback CNIC HMAC secret in production, and prioritized client-supplied `ownerEmail` over verified token email in referral recording.

## PoC Verification

Every security rule scenario was tested against live local Firebase Auth, Firestore, and Storage emulators using `@firebase/rules-unit-testing`:

- **Baseline (original rules):** `14 PASSED, 7 FAILED` out of 21 tests — empirically reproducing draft coupon leaks, unauthenticated Storage uploads, cashier overwrite of shop master name, customer log spoofing, suspended-shop order creation, and unauthorized cashier access to private payment receipts.
- **Hardened rules (`security-audit-fixes/`):** `21 PASSED, 0 FAILED` out of 21 tests (with allowed and denied operations verified separately across unauthenticated users, Customer A/B, Shop A/B, Cashier vs. Order Manager vs. Shop Admin vs. Shop Owner, Sales Manager, Salesman, Referral Partner, and Super Admin).
- **Server & Cloud Functions verification:** `7 PASSED, 0 FAILED` out of 7 tests confirming strict `shopId` rejection, Bearer token checks on customer orders, fail-closed production HMAC configuration, live admin checks, token revocation on demotion, and CORS allowlist enforcement.
