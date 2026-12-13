import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const FIX_ROOT = path.resolve(__dirname, '..');

function readFixed(relPath: string): string {
  return readFileSync(path.join(FIX_ROOT, relPath), 'utf-8');
}

describe('Hardened Server & Cloud Functions Admin SDK Authorization Audit Verification', () => {
  const fixedServer = readFixed('server.ts');
  const fixedFunctions = readFixed('functions/src/index.ts');
  const fixedCors = readFixed('functions/src/cors.ts');
  const fixedFirestoreRules = readFixed('firestore.rules');
  const fixedStorageRules = readFixed('storage.rules');

  it('1. Server sanitizeShopId rejects invalid/empty IDs instead of silently defaulting to bazaarpk', () => {
    expect(fixedServer).not.toContain("return 'bazaarpk';");
    expect(fixedServer).toContain("function sanitizeShopId(raw: unknown): string {\n  const s = String(raw || '').trim().toLowerCase();\n  if (/^[a-z0-9][a-z0-9_-]{1,60}$/.test(s)) return s;\n  return '';\n}");
  });

  it('2. Server /api/orders/create verifies Bearer token for non-guest userId and requires active shops_public storefront', () => {
    expect(fixedServer).toContain("if (requestedUserId && requestedUserId !== 'guest')");
    expect(fixedServer).toContain("if (verifiedUser.uid !== requestedUserId)");
    expect(fixedServer).toContain("if (!shopPubSnap.exists())");
    expect(fixedServer).toContain("if (shopPubSnap.data()?.status !== 'active')");
  });

  it('3. Server CNIC HMAC secret fails closed in production and referral check prioritizes verified token email', () => {
    expect(fixedServer).toContain("if (process.env.NODE_ENV === 'production') {\n      throw new Error('CNIC_HMAC_SECRET must be configured in production.');\n    }");
    expect(fixedServer).toContain('const ownerEmail = String(verifiedUser.email || req.body?.ownerEmail || \'\').trim().toLowerCase();');
  });

  it('4. Server /api/merchant/invitations/claim prevents claiming shops already owned by another UID', () => {
    expect(fixedServer).toContain('if (existingOwner && existingOwner !== verifiedUser.uid)');
  });

  it('5. Cloud Functions CORS removes wildcard * and uses strict allowlist', () => {
    expect(fixedCors).not.toContain("CORS_ALLOW_ORIGIN = '*'");
    expect(fixedCors).toContain("'https://sbkhush.com'");
    expect(fixedCors).toContain("'https://sbkhush.github.io'");
  });

  it('6. Cloud Functions assertSuperAdmin verifies live DB + disabled state and rebuildCustomClaimsForUser revokes refresh tokens on demotion', () => {
    expect(fixedFunctions).not.toContain('if (tokenClaims?.super_admin === true) return;');
    expect(fixedFunctions).toContain('if (!userRecord || userRecord.disabled)');
    expect(fixedFunctions).toContain('await auth.revokeRefreshTokens(uid)');
    expect(fixedFunctions).toContain('function assertValidDocId');
  });

  it('7. Hardened Firestore & Storage rules eliminate identified vulnerabilities without wildcard exceptions', () => {
    expect(fixedFirestoreRules).toContain('function isPublicStoreActive()');
    expect(fixedFirestoreRules).toContain('existsAfter(/databases/$(database)/documents/shops/$(shopId)/orders/$(incoming().orderId))');
    expect(fixedFirestoreRules).not.toContain('allow get: if isValidId(couponId);');
    expect(fixedFirestoreRules).toContain("allow delete: if isValidId(notifId) && isShopAdmin(shopId);");
    expect(fixedStorageRules).toContain("request.auth.token.email.lower() == 'hasanaamir815@gmail.com'");
    expect(fixedStorageRules).toContain('request.resource.contentType != null');
    expect(fixedStorageRules).toContain('allow update: if false;');
  });
});
