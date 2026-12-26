import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  setLogLevel,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

/**
 * Firestore Security Rules Emulator Suite — Business Registration & Home Services.
 *
 * Requires Java & Firebase Emulator (`firebase emulators:exec --only firestore`).
 * Covers all 10 required permission/isolation scenarios without loosening rules.
 */
const PROJECT_ID = 'primeval-objective-t8chg';
const FIRESTORE_RULES_PATH = path.resolve(__dirname, '../../firestore.rules');
const CNIC_HASH_A = '1'.repeat(64);
const CNIC_HASH_B = '2'.repeat(64);
const CNIC_HASH_C = '3'.repeat(64);
const NOW_ISO = '2026-12-26T12:00:00.000Z';

let testEnv: RulesTestEnvironment;

function ctxMerchantA() {
  return testEnv.authenticatedContext('merchant_a', {
    email: 'merchant_a@example.com',
    email_verified: true,
  });
}

function ctxMerchantB() {
  return testEnv.authenticatedContext('merchant_b', {
    email: 'merchant_b@example.com',
    email_verified: true,
  });
}

function ctxPublicCustomer() {
  return testEnv.authenticatedContext('cust_pub', {
    email: 'cust_pub@example.com',
    email_verified: true,
  });
}

function ctxSuperAdmin() {
  return testEnv.authenticatedContext('super_admin_uid', {
    email: 'hasanaamir815@gmail.com',
    email_verified: true,
    super_admin: true,
  });
}

function buildValidShopDoc(shopId: string, ownerId: string, businessType: string, cnicHash: string) {
  return {
    id: shopId,
    shopId,
    slug: shopId,
    name: `Shop ${shopId}`,
    businessType,
    ownerId,
    ownerUid: ownerId,
    merchantUid: ownerId,
    ownerName: 'Owner Name',
    ownerEmail: `${ownerId}@example.com`,
    ownerPhone: '03001234567',
    city: 'Lahore',
    province: 'Punjab',
    address: 'Main Blvd',
    cnicHash,
    cnicMasked: '35202-*******-1',
    cnicLast4: '0001',
    cnicVerified: true,
    cnicStatus: 'verified',
    status: 'active',
    subscription: {
      planId: 'free-starter',
      planName: 'Free Starter',
      status: 'active',
      billingCycle: 'monthly',
      pricePaid: 0,
      startDate: NOW_ISO,
      expiryDate: '2099-01-01T00:00:00.000Z',
      autoRenew: false,
    },
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  };
}

function buildProviderDoc(shopId: string, overrides: Record<string, unknown> = {}) {
  return {
    id: shopId,
    shopId,
    slug: shopId,
    businessName: `Service ${shopId}`,
    ownerName: 'Owner Name',
    description: 'Certified home repair and installation specialists.',
    primaryCategoryId: 'plumber',
    primaryCategoryName: 'Plumbing',
    categoryIds: ['plumber'],
    categoryNames: ['Plumbing'],
    businessEntityType: 'individual',
    province: 'Punjab',
    city: 'Lahore',
    coverageAreas: [],
    yearsExperience: 4,
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    workingHours: '09:00 AM - 08:00 PM',
    emergencyAvailable: true,
    verificationStatus: 'pending',
    isActive: true,
    isFeatured: false,
    ratingAvg: 0,
    ratingCount: 0,
    completedJobsCount: 0,
    servicesCount: 0,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    ...overrides,
  };
}

async function seedShop(shopId: string, ownerId: string, businessType: string, cnicHash: string) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'shops', shopId), buildValidShopDoc(shopId, ownerId, businessType, cnicHash));
    await setDoc(doc(db, 'shops', shopId, 'staff', ownerId), {
      uid: ownerId,
      email: `${ownerId}@example.com`,
      name: 'Owner Name',
      role: 'shop_owner',
      permissions: ['settings', 'hs_profile', 'hs_services', 'hs_settings'],
      status: 'active',
      createdAt: NOW_ISO,
    });
  });
}

beforeAll(async () => {
  setLogLevel('error');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync(FIRESTORE_RULES_PATH, 'utf8'),
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  if (testEnv) await testEnv.cleanup();
});

describe('SB Khush Firestore Rules — Registration & Home Services', () => {
  it('1. Allows authenticated merchant to create a General Store via atomic CNIC+slug+shop batch', async () => {
    const db = ctxMerchantA().firestore();
    const shopId = 'kiryana-mart-a';
    const batch = writeBatch(db);
    batch.set(doc(db, 'cnic_registry', CNIC_HASH_A), {
      hmacKey: CNIC_HASH_A,
      ownerId: 'merchant_a',
      shopId,
      cnicMasked: '35202-*******-1',
      status: 'active',
      createdAt: NOW_ISO,
    });
    batch.set(doc(db, 'shop_slugs', shopId), {
      slug: shopId,
      shopId,
      ownerId: 'merchant_a',
      name: 'Kiryana Mart A',
      createdAt: NOW_ISO,
    });
    batch.set(doc(db, 'shops', shopId), buildValidShopDoc(shopId, 'merchant_a', 'general_store', CNIC_HASH_A));
    await assertSucceeds(batch.commit());
  });

  it('2. Allows shop owner to check missing profile (get) and create pending Service Provider profile', async () => {
    const shopId = 'lahore-plumbing-a';
    await seedShop(shopId, 'merchant_a', 'home_services', CNIC_HASH_A);
    const db = ctxMerchantA().firestore();

    // Missing profile get must not fail with null-resource permission-denied
    await assertSucceeds(getDoc(doc(db, 'serviceProviders', shopId)));

    await assertSucceeds(
      setDoc(doc(db, 'serviceProviders', shopId), buildProviderDoc(shopId))
    );
    await assertSucceeds(
      setDoc(doc(db, 'shops', shopId, 'serviceSettings', 'general'), {
        id: 'general',
        shopId,
        workingDays: ['Mon', 'Tue'],
        workingHours: '09:00 AM - 06:00 PM',
        emergencyAvailable: false,
        updatedAt: NOW_ISO,
      })
    );
  });

  it('3. Allows owner to create a service and its pending serviceListing projection', async () => {
    const shopId = 'ac-care-a';
    await seedShop(shopId, 'merchant_a', 'home_services', CNIC_HASH_A);
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'serviceProviders', shopId), buildProviderDoc(shopId));
    });
    const db = ctxMerchantA().firestore();
    await assertSucceeds(
      setDoc(doc(db, 'shops', shopId, 'services', 'svc_1'), {
        id: 'svc_1',
        shopId,
        providerSlug: shopId,
        title: 'AC Gas Refill',
        categoryId: 'ac_hvac',
        categoryName: 'AC & HVAC',
        pricingType: 'fixed',
        price: 3500,
        isActive: true,
        createdAt: NOW_ISO,
        updatedAt: NOW_ISO,
      })
    );
    await assertSucceeds(
      setDoc(doc(db, 'serviceListings', `${shopId}_svc_1`), {
        id: `${shopId}_svc_1`,
        serviceId: 'svc_1',
        shopId,
        providerSlug: shopId,
        providerName: `Service ${shopId}`,
        providerIsActive: true,
        providerVerified: false,
        title: 'AC Gas Refill',
        isActive: true,
        updatedAt: NOW_ISO,
      })
    );
  });

  it('4. Allows owner to read own dashboard docs including unapproved serviceListings', async () => {
    const shopId = 'solar-tech-a';
    await seedShop(shopId, 'merchant_a', 'home_services', CNIC_HASH_A);
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'serviceProviders', shopId), buildProviderDoc(shopId));
      await setDoc(doc(db, 'serviceListings', `${shopId}_svc_1`), {
        id: `${shopId}_svc_1`,
        serviceId: 'svc_1',
        shopId,
        providerIsActive: true,
        providerVerified: false,
        title: 'Solar Panel Inspection',
        isActive: true,
      });
    });
    const db = ctxMerchantA().firestore();
    await assertSucceeds(getDoc(doc(db, 'shops', shopId)));
    await assertSucceeds(getDoc(doc(db, 'serviceProviders', shopId)));
    await assertSucceeds(
      getDocs(query(collection(db, 'serviceListings'), where('shopId', '==', shopId)))
    );
  });

  it('5. Allows owner to update non-privileged fields on own Service Provider profile', async () => {
    const shopId = 'electrician-a';
    await seedShop(shopId, 'merchant_a', 'home_services', CNIC_HASH_A);
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(
        doc(ctx.firestore(), 'serviceProviders', shopId),
        buildProviderDoc(shopId, { verificationStatus: 'approved' })
      );
    });
    const db = ctxMerchantA().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'serviceProviders', shopId), {
        description: 'Updated certified electrical wiring service description.',
        workingHours: '08:00 AM - 09:00 PM',
        updatedAt: NOW_ISO,
      })
    );
  });

  it('6. Allows public read of approved & active Service Provider profile and active directoryCategories', async () => {
    const shopId = 'cleaning-pro-a';
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(
        doc(db, 'serviceProviders', shopId),
        buildProviderDoc(shopId, { verificationStatus: 'approved', isActive: true })
      );
      await setDoc(doc(db, 'directoryCategories', 'home_professional_services'), {
        id: 'home_professional_services',
        name: 'Home & Professional Services',
        isActive: true,
        order: 1,
      });
    });
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(anonDb, 'serviceProviders', shopId)));
    await assertSucceeds(
      getDocs(query(collection(anonDb, 'directoryCategories'), where('isActive', '==', true)))
    );
    // Unfiltered list on directoryCategories must remain denied
    await assertFails(getDocs(collection(anonDb, 'directoryCategories')));
  });

  it('7. Denies public read of private shops document and unapproved serviceProviders', async () => {
    const shopId = 'private-shop-a';
    await seedShop(shopId, 'merchant_a', 'home_services', CNIC_HASH_A);
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(
        doc(ctx.firestore(), 'serviceProviders', shopId),
        buildProviderDoc(shopId, { verificationStatus: 'pending', isActive: true })
      );
    });
    const pubDb = ctxPublicCustomer().firestore();
    await assertFails(getDoc(doc(pubDb, 'shops', shopId)));
    await assertFails(getDoc(doc(pubDb, 'serviceProviders', shopId)));
  });

  it('8. Denies Merchant A from reading or updating Merchant B resources', async () => {
    const shopB = 'pest-control-b';
    await seedShop(shopB, 'merchant_b', 'home_services', CNIC_HASH_B);
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(
        doc(ctx.firestore(), 'serviceProviders', shopB),
        buildProviderDoc(shopB, { verificationStatus: 'pending' })
      );
    });
    const dbA = ctxMerchantA().firestore();
    await assertFails(getDoc(doc(dbA, 'shops', shopB)));
    await assertFails(getDoc(doc(dbA, 'serviceProviders', shopB)));
    await assertFails(
      updateDoc(doc(dbA, 'serviceProviders', shopB), { description: 'Unauthorized edit' })
    );
    await assertFails(
      setDoc(doc(dbA, 'shops', shopB, 'services', 'injected'), {
        id: 'injected',
        shopId: shopB,
        title: 'Injected',
        isActive: true,
      })
    );
  });

  it('9. Denies merchant from setting or escalating featured/verification status on profile', async () => {
    const shopId = 'carpentry-a';
    await seedShop(shopId, 'merchant_a', 'home_services', CNIC_HASH_A);
    const dbA = ctxMerchantA().firestore();

    // Cannot create with verificationStatus=approved or isFeatured=true
    await assertFails(
      setDoc(
        doc(dbA, 'serviceProviders', shopId),
        buildProviderDoc(shopId, { verificationStatus: 'approved' })
      )
    );
    await assertFails(
      setDoc(
        doc(dbA, 'serviceProviders', shopId),
        buildProviderDoc(shopId, { isFeatured: true })
      )
    );

    // Seed valid pending doc, then verify merchant cannot promote self
    await assertSucceeds(
      setDoc(doc(dbA, 'serviceProviders', shopId), buildProviderDoc(shopId))
    );
    await assertFails(
      updateDoc(doc(dbA, 'serviceProviders', shopId), { isFeatured: true })
    );
    await assertFails(
      updateDoc(doc(dbA, 'serviceProviders', shopId), { verificationStatus: 'approved' })
    );

    // Super Admin CAN approve and feature
    await assertSucceeds(
      updateDoc(doc(ctxSuperAdmin().firestore(), 'serviceProviders', shopId), {
        verificationStatus: 'approved',
        isFeatured: true,
      })
    );
  });

  it('10. Denies unauthenticated user from creating private shops, providers, or listings', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    const shopId = 'unauth-shop-c';
    await assertFails(
      setDoc(doc(anonDb, 'shops', shopId), buildValidShopDoc(shopId, 'anon', 'home_services', CNIC_HASH_C))
    );
    await assertFails(
      setDoc(doc(anonDb, 'serviceProviders', shopId), buildProviderDoc(shopId))
    );
    await assertFails(
      setDoc(doc(anonDb, 'serviceListings', `${shopId}_svc_1`), {
        id: `${shopId}_svc_1`,
        shopId,
        providerIsActive: true,
        providerVerified: false,
        title: 'Unauthorized Listing',
        isActive: true,
      })
    );
  });
});
