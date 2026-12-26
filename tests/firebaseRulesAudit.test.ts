import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  logFirebasePermissionDiagnostic,
  OperationType,
  sanitizeSensitiveErrorText,
} from '../src/firebase/errorHandler';

const ROOT = path.resolve(__dirname, '..');
const readText = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

describe('Firebase Security Rules & Permission Fix Audit', () => {
  it('matches projectId and named databaseId across .firebaserc, firebase.json, and firebase-applet-config.json', () => {
    const firebaserc = JSON.parse(readText('.firebaserc'));
    const firebaseJson = JSON.parse(readText('firebase.json'));
    const appletConfig = JSON.parse(readText('firebase-applet-config.json'));

    expect(firebaserc.projects?.default).toBe('primeval-objective-t8chg');
    expect(appletConfig.projectId).toBe('primeval-objective-t8chg');
    expect(firebaseJson.firestore?.database).toBe(appletConfig.firestoreDatabaseId);
    expect(firebaseJson.firestore?.rules).toBe('firestore.rules');
    expect(firebaseJson.firestore?.indexes).toBe('firestore.indexes.json');
    expect(firebaseJson.storage?.rules).toBe('storage.rules');
  });

  it('keeps strict default-deny and contains zero wildcard allow read, write: if true', () => {
    const rules = readText('firestore.rules');
    expect(rules).toMatch(/match\s+\/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
    expect(rules).not.toMatch(/allow\s+read,\s*write:\s*if\s+true\s*;/);
  });

  it('defines unified isShopOwnerDoc helper and enforces CNIC/slug/existsAfter locks on shops create', () => {
    const rules = readText('firestore.rules');
    expect(rules).toContain('function isShopOwnerDoc(shopId)');
    expect(rules).toContain("data.get('ownerId', '') == request.auth.uid");
    expect(rules).toContain("data.get('ownerUid', '') == request.auth.uid");
    expect(rules).toContain("data.get('merchantUid', '') == request.auth.uid");
    expect(rules).toContain('existsAfter(/databases/$(database)/documents/cnic_registry/$(incoming().cnicHash))');
    expect(rules).toContain('existsAfter(/databases/$(database)/documents/shop_slugs/$(shopId))');
  });

  it('protects serviceProviders and serviceListings without blocking owner checks or unapproved owner lists', () => {
    const rules = readText('firestore.rules');
    // Null-safe allow get with owner checked before resource.data
    expect(rules).toMatch(/match \/serviceProviders\/\{shopId\}[\s\S]*?isShopOwnerDoc\(shopId\)[\s\S]*?resource != null &&/);
    // Pending & unfeatured locks on create
    expect(rules).toContain("incoming().verificationStatus == 'pending'");
    expect(rules).toContain('incoming().isFeatured == false');
    // Owner cannot self-promote featured or verification fields
    expect(rules).toContain("'verificationStatus', 'verificationNote', 'isFeatured', 'customLimits'");
    // serviceListings lets owners read/list their own shop listings before approval
    expect(rules).toMatch(/match \/serviceListings\/\{listingId\}[\s\S]*?isShopAdmin\(resource\.data\.shopId\)/);
  });

  it('filters directoryCategories by isActive == true for public callers and prevents retry overwrite on serviceProviders', () => {
    const directorySvc = readText('src/services/unifiedDirectoryService.ts');
    expect(directorySvc).toMatch(/collection\(db,\s*'directoryCategories'\),\s*where\('isActive',\s*'==',\s*true\)/);

    const homeSvc = readText('src/services/homeServicesService.ts');
    expect(homeSvc).toContain('if (!existingSnap.exists())');
    expect(homeSvc).not.toContain('if (!existingSnap || !existingSnap.exists() || isInitialCreate)');
  });

  it('wires structured PII-free permission diagnostics across registration and home services', () => {
    const platformSvc = readText('src/services/platformService.ts');
    const homeSvc = readText('src/services/homeServicesService.ts');
    const regPage = readText('src/pages/ServiceProviderRegisterPage.tsx');

    expect(platformSvc).toContain('tier3_batch1_cnic_slug_shop');
    expect(platformSvc).toContain('tier3_batch2_projection_rbac_settings');
    expect(homeSvc).toContain('create_service_provider');
    expect(homeSvc).toContain('save_service_settings');
    expect(regPage).toContain('logFirebasePermissionDiagnostic');
    expect(regPage).toContain("step = 'create_service_provider'");
  });

  it('strips CNICs, 13-digit numbers, and Bearer JWTs in logFirebasePermissionDiagnostic', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const diag = logFirebasePermissionDiagnostic({
        error: {
          code: 'permission-denied',
          message:
            'Denied for CNIC 35202-1234567-1 alt 3520212345671 Bearer eyJhbGciOi.eyJzdWIiOi.SflKxw',
        },
        collectionPath: 'serviceProviders/lahore-plumber',
        operationType: OperationType.CREATE,
        step: 'create_service_provider',
        uid: 'uid_test_1',
        businessId: 'lahore-plumber',
        businessType: 'home_services',
      });

      expect(diag.collectionPath).toBe('serviceProviders/lahore-plumber');
      expect(diag.operationType).toBe('create');
      expect(diag.uid).toBe('uid_test_1');
      expect(diag.businessId).toBe('lahore-plumber');
      expect(diag.businessType).toBe('home_services');
      expect(diag.errorCode).toBe('permission-denied');
      expect(diag.step).toBe('create_service_provider');
      expect(diag.message).not.toContain('35202-1234567-1');
      expect(diag.message).not.toContain('3520212345671');
      expect(diag.message).not.toContain('eyJhbGciOi');
      expect(sanitizeSensitiveErrorText(diag.message)).toContain('[REDACTED]');
      expect(spy).toHaveBeenCalledOnce();
    } finally {
      spy.mockRestore();
    }
  });
});
