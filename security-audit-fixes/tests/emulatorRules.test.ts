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
  deleteDoc,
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
import {
  deleteObject,
  getBytes,
  getMetadata,
  ref,
  uploadBytes,
} from 'firebase/storage';

const PROJECT_ID = 'primeval-objective-t8chg';
const RULES_ROOT = process.env.RULES_ROOT ? path.resolve(process.env.RULES_ROOT) : path.resolve(__dirname, '..');
const FIRESTORE_RULES_PATH = path.join(RULES_ROOT, 'firestore.rules');
const STORAGE_RULES_PATH = path.join(RULES_ROOT, 'storage.rules');

const SUPER_ADMIN_EMAIL = 'hasanaamir815@gmail.com';
const VALID_PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01]);
const VALID_TRACK_HASH = 'a'.repeat(64);
const VALID_TRACK_KEY = `trk_${'a'.repeat(32)}`;
const VALID_CNIC_HASH = 'b'.repeat(64);

let testEnv: RulesTestEnvironment;

function ctxCustomerA() {
  return testEnv.authenticatedContext('cust_a', {
    email: 'cust_a@example.com',
    email_verified: true,
  });
}

function ctxCustomerB() {
  return testEnv.authenticatedContext('cust_b', {
    email: 'cust_b@example.com',
    email_verified: true,
  });
}

function ctxOwnerA() {
  return testEnv.authenticatedContext('owner_a', {
    email: 'owner_a@example.com',
    email_verified: true,
    shops: { 'shop-a': 'shop_owner' },
  });
}

function ctxShopAdminA() {
  return testEnv.authenticatedContext('admin_a', {
    email: 'admin_a@example.com',
    email_verified: true,
    shops: { 'shop-a': 'shop_admin' },
  });
}

function ctxCashierNoOrdersA() {
  return testEnv.authenticatedContext('cashier_a', {
    email: 'cashier_a@example.com',
    email_verified: true,
    shops: { 'shop-a': 'shop_staff' },
  });
}

function ctxOrderStaffA() {
  return testEnv.authenticatedContext('order_staff_a', {
    email: 'order_staff_a@example.com',
    email_verified: true,
    shops: { 'shop-a': 'manager' },
  });
}

function ctxOwnerB() {
  return testEnv.authenticatedContext('owner_b', {
    email: 'owner_b@example.com',
    email_verified: true,
    shops: { 'shop-b': 'shop_owner' },
  });
}

function ctxSalesManager() {
  return testEnv.authenticatedContext('sales_mgr_1', {
    email: 'mgr1@example.com',
    email_verified: true,
    sales_role: 'sales_manager',
  });
}

function ctxSalesman() {
  return testEnv.authenticatedContext('salesman_1', {
    email: 'rep1@example.com',
    email_verified: true,
    sales_role: 'salesman',
  });
}

function ctxReferralPartner() {
  return testEnv.authenticatedContext('ref_partner_1', {
    email: 'ref1@example.com',
    email_verified: true,
    sales_role: 'referral_agent',
  });
}

function ctxSuperAdmin() {
  return testEnv.authenticatedContext('super_admin_1', {
    email: SUPER_ADMIN_EMAIL,
    email_verified: true,
    super_admin: true,
  });
}

async function seedBaselineFixtures() {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const storage = ctx.storage();

    // Super Admin doc
    await setDoc(doc(db, 'platform_admins', 'super_admin_1'), {
      uid: 'super_admin_1',
      email: SUPER_ADMIN_EMAIL,
      role: 'super_admin',
    });

    // Users
    await setDoc(doc(db, 'users', 'cust_a'), { uid: 'cust_a', email: 'cust_a@example.com', role: 'customer', isBlocked: false });
    await setDoc(doc(db, 'users', 'cust_b'), { uid: 'cust_b', email: 'cust_b@example.com', role: 'customer', isBlocked: false });
    await setDoc(doc(db, 'users', 'owner_a'), { uid: 'owner_a', email: 'owner_a@example.com', role: 'shop_owner', isBlocked: false });
    await setDoc(doc(db, 'users', 'salesman_1'), { uid: 'salesman_1', email: 'rep1@example.com', role: 'salesman', isBlocked: false });
    await setDoc(doc(db, 'users', 'sales_mgr_1'), { uid: 'sales_mgr_1', email: 'mgr1@example.com', role: 'sales_manager', isBlocked: false });
    await setDoc(doc(db, 'users', 'ref_partner_1'), { uid: 'ref_partner_1', email: 'ref1@example.com', role: 'referral_agent', isBlocked: false });

    // Shop A (active) & Shop B (active) & Shop Suspended
    await setDoc(doc(db, 'shops', 'shop-a'), {
      id: 'shop-a',
      slug: 'shop-a',
      name: 'Shop A',
      ownerId: 'owner_a',
      ownerUid: 'owner_a',
      merchantUid: 'owner_a',
      status: 'active',
      assignmentStatus: 'assigned',
    });
    await setDoc(doc(db, 'shops_public', 'shop-a'), {
      id: 'shop-a',
      slug: 'shop-a',
      name: 'Shop A',
      status: 'active',
    });
    await setDoc(doc(db, 'shops', 'shop-b'), {
      id: 'shop-b',
      slug: 'shop-b',
      name: 'Shop B',
      ownerId: 'owner_b',
      ownerUid: 'owner_b',
      merchantUid: 'owner_b',
      status: 'active',
      assignmentStatus: 'assigned',
    });
    await setDoc(doc(db, 'shops_public', 'shop-b'), {
      id: 'shop-b',
      slug: 'shop-b',
      name: 'Shop B',
      status: 'active',
    });
    await setDoc(doc(db, 'shops', 'shop-suspended'), {
      id: 'shop-suspended',
      slug: 'shop-suspended',
      name: 'Suspended Shop',
      ownerId: 'owner_b',
      status: 'suspended',
    });
    await setDoc(doc(db, 'shops_public', 'shop-suspended'), {
      id: 'shop-suspended',
      slug: 'shop-suspended',
      name: 'Suspended Shop',
      status: 'suspended',
    });

    // Pending activation shop for merchant activation tests
    await setDoc(doc(db, 'shops', 'shop-pending'), {
      id: 'shop-pending',
      slug: 'shop-pending',
      name: 'Pending Shop',
      ownerId: '',
      ownerUid: '',
      merchantUid: '',
      merchantEmail: 'cust_a@example.com',
      assignmentStatus: 'pending_merchant_activation',
      status: 'active',
    });

    // Shop A staff hierarchy
    await setDoc(doc(db, 'shops', 'shop-a', 'staff', 'owner_a'), {
      uid: 'owner_a',
      role: 'shop_owner',
      permissions: ['overview', 'products', 'orders', 'settings', 'staff', 'payments_record'],
      status: 'active',
    });
    await setDoc(doc(db, 'shops', 'shop-a', 'staff', 'admin_a'), {
      uid: 'admin_a',
      role: 'shop_admin',
      permissions: ['overview', 'products', 'orders', 'settings', 'staff', 'payments_record'],
      status: 'active',
    });
    await setDoc(doc(db, 'shops', 'shop-a', 'staff', 'cashier_a'), {
      uid: 'cashier_a',
      role: 'shop_staff',
      permissions: ['pos', 'overview'],
      status: 'active',
    });
    await setDoc(doc(db, 'shops', 'shop-a', 'staff', 'order_staff_a'), {
      uid: 'order_staff_a',
      role: 'manager',
      permissions: ['orders', 'products', 'payments_record'],
      status: 'active',
    });

    // Settings (public vs private)
    await setDoc(doc(db, 'shops', 'shop-a', 'settings', 'public'), { siteName: 'Shop A Public' });
    await setDoc(doc(db, 'shops', 'shop-a', 'settings', 'private'), { ownerPrivatePhone: '03001112222', bankAccount: 'PK00SECRET' });
    await setDoc(doc(db, 'shops', 'shop-b', 'settings', 'private'), { ownerPrivatePhone: '03009998888', bankAccount: 'PK99SECRET' });

    // Products & Coupons
    await setDoc(doc(db, 'shops', 'shop-a', 'products', 'prod_pub'), { id: 'prod_pub', title: 'Public Tea', isPublished: true, price: 500 });
    await setDoc(doc(db, 'shops', 'shop-a', 'products', 'prod_draft'), { id: 'prod_draft', title: 'Draft Secret', isPublished: false, price: 500 });
    await setDoc(doc(db, 'shops', 'shop-a', 'coupons', 'SAVE10'), { id: 'SAVE10', code: 'SAVE10', isActive: true, discount: 10 });
    await setDoc(doc(db, 'shops', 'shop-a', 'coupons', 'DRAFT99'), { id: 'DRAFT99', code: 'DRAFT99', isActive: false, discount: 99 });

    // Orders (Shop A Customer A Pending + Shipped, Shop B Customer B)
    await setDoc(doc(db, 'shops', 'shop-a', 'orders', 'ord_cust_a_pending'), {
      id: 'ord_cust_a_pending',
      orderNumber: 'PK-1001',
      userId: 'cust_a',
      customer: { name: 'Customer A', phone: '03001234567', address: 'Lahore', city: 'Lahore' },
      items: [{ productId: 'prod_pub', title: 'Tea', price: 500, quantity: 1 }],
      total: 500,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      orderStatus: 'Pending',
      trackingTokenHash: VALID_TRACK_HASH,
      createdAt: '2026-12-01T00:00:00Z',
    });
    await setDoc(doc(db, 'shops', 'shop-a', 'orders', 'ord_cust_a_shipped'), {
      id: 'ord_cust_a_shipped',
      orderNumber: 'PK-1002',
      userId: 'cust_a',
      customer: { name: 'Customer A', phone: '03001234567', address: 'Lahore', city: 'Lahore' },
      items: [{ productId: 'prod_pub', title: 'Tea', price: 500, quantity: 1 }],
      total: 500,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      orderStatus: 'Shipped',
      trackingTokenHash: 'c'.repeat(64),
      createdAt: '2026-12-01T00:00:00Z',
    });
    await setDoc(doc(db, 'shops', 'shop-b', 'orders', 'ord_shop_b_1'), {
      id: 'ord_shop_b_1',
      orderNumber: 'PK-2001',
      userId: 'cust_b',
      customer: { name: 'Customer B', phone: '03007654321', address: 'Karachi', city: 'Karachi' },
      items: [{ productId: 'prod_b', title: 'Item B', price: 900, quantity: 1 }],
      total: 900,
      paymentMethod: 'easypaisa',
      paymentStatus: 'pending',
      orderStatus: 'Pending',
      trackingTokenHash: 'd'.repeat(64),
      createdAt: '2026-12-01T00:00:00Z',
    });

    // Payment Receipts (Shop A & Platform)
    await setDoc(doc(db, 'shops', 'shop-a', 'payment_receipts', 'rcp_cust_a'), {
      id: 'rcp_cust_a',
      shopId: 'shop-a',
      orderSessionId: 'sess_1',
      uploaderUid: 'cust_a',
      contentType: 'image/png',
      base64Data: 'iVBORw0KGgo=',
      createdAt: '2026-12-01T00:00:00Z',
    });
    await setDoc(doc(db, 'shops', 'shop-b', 'payment_receipts', 'rcp_shop_b'), {
      id: 'rcp_shop_b',
      shopId: 'shop-b',
      orderSessionId: 'sess_2',
      uploaderUid: 'cust_b',
      contentType: 'image/png',
      base64Data: 'iVBORw0KGgo=',
      createdAt: '2026-12-01T00:00:00Z',
    });
    await setDoc(doc(db, 'platform_payments', 'ppay_shop_a'), {
      id: 'ppay_shop_a',
      shopId: 'shop-a',
      ownerId: 'owner_a',
      amount: 3000,
      status: 'pending',
      createdAt: '2026-12-01T00:00:00Z',
    });
    await setDoc(doc(db, 'platform_payment_receipts', 'prcp_owner_a'), {
      id: 'prcp_owner_a',
      shopId: 'shop-a',
      ownerId: 'owner_a',
      contentType: 'image/png',
      base64Data: 'iVBORw0KGgo=',
      createdAt: '2026-12-01T00:00:00Z',
    });

    // Notifications, Contact Messages, Customers, Vehicles, Clinic Patients
    await setDoc(doc(db, 'shops', 'shop-a', 'notifications', 'ntf_1'), {
      id: 'ntf_1',
      title: 'Order',
      message: 'New order',
      type: 'order',
      isRead: false,
      createdAt: '2026-12-01T00:00:00Z',
    });
    await setDoc(doc(db, 'shops', 'shop-a', 'contact_messages', 'msg_1'), {
      id: 'msg_1',
      shopId: 'shop-a',
      name: 'Ali',
      email: 'ali@example.com',
      message: 'Hello store',
      status: 'unread',
      createdAt: '2026-12-01T00:00:00Z',
    });
    await setDoc(doc(db, 'shops', 'shop-a', 'customers', 'cust_rec_1'), {
      id: 'cust_rec_1',
      name: 'Customer A',
      phone: '03001234567',
    });
    await setDoc(doc(db, 'shops', 'shop-a', 'vehicles', 'veh_secret_1'), {
      id: 'veh_secret_1',
      title: 'Civic',
      purchasePrice: 4000000,
      expectedProfit: 300000,
    });
    await setDoc(doc(db, 'shops', 'shop-a', 'clinic_patients', 'pat_1'), {
      id: 'pat_1',
      name: 'Patient 1',
      phone: '03001119999',
    });

    // Sales Portal records
    await setDoc(doc(db, 'salesSettings', 'commissionConfig'), { baseRate: 0.1 });
    await setDoc(doc(db, 'salesMembers', 'sm_rep_1'), {
      id: 'sm_rep_1',
      uid: 'salesman_1',
      email: 'rep1@example.com',
      role: 'salesman',
      assignedManagerUid: 'sales_mgr_1',
      accountStatus: 'active',
    });
    await setDoc(doc(db, 'salesMembers', 'sm_other_team'), {
      id: 'sm_other_team',
      uid: 'salesman_other',
      email: 'rep_other@example.com',
      role: 'salesman',
      assignedManagerUid: 'sales_mgr_2',
      accountStatus: 'active',
    });
    await setDoc(doc(db, 'salesLeads', 'lead_1'), {
      id: 'lead_1',
      assignedSalesmanId: 'sm_rep_1',
      assignedSalesmanUid: 'salesman_1',
      assignedManagerUid: 'sales_mgr_1',
      shopName: 'Lead Store',
    });
    await setDoc(doc(db, 'commissionLedger', 'comm_1'), {
      id: 'comm_1',
      salesmanUid: 'salesman_1',
      amount: 1500,
      status: 'pending',
    });
    await setDoc(doc(db, 'commissionPayouts', 'pay_1'), {
      id: 'pay_1',
      salesmanUid: 'salesman_1',
      amount: 1500,
      status: 'pending',
    });
    await setDoc(doc(db, 'salesExpenses', 'exp_1'), {
      id: 'exp_1',
      salesmanUid: 'salesman_1',
      amount: 500,
      status: 'pending',
    });

    // Storage fixtures
    await uploadBytes(
      ref(storage, 'shops/shop-a/payments/sess_1/receipt.png'),
      VALID_PNG_BYTES,
      { contentType: 'image/png', customMetadata: { shopId: 'shop-a', purpose: 'checkout_payment_proof', uploaderUid: 'cust_a' } }
    );
    await uploadBytes(
      ref(storage, 'shops/shop-b/payments/sess_2/receipt.png'),
      VALID_PNG_BYTES,
      { contentType: 'image/png', customMetadata: { shopId: 'shop-b', purpose: 'checkout_payment_proof', uploaderUid: 'cust_b' } }
    );
    await uploadBytes(
      ref(storage, 'platform/payments/shop-a/sub_receipt.png'),
      VALID_PNG_BYTES,
      { contentType: 'image/png', customMetadata: { shopId: 'shop-a', uploaderUid: 'owner_a' } }
    );
    await uploadBytes(
      ref(storage, 'shops/shop-a/products/item.png'),
      VALID_PNG_BYTES,
      { contentType: 'image/png' }
    );
    await uploadBytes(
      ref(storage, 'shops/shop-a/receipts/pos_1.png'),
      VALID_PNG_BYTES,
      { contentType: 'image/png' }
    );
    await uploadBytes(
      ref(storage, 'sales/materials/deck.png'),
      VALID_PNG_BYTES,
      { contentType: 'image/png' }
    );
    await uploadBytes(
      ref(storage, 'sales/expenses/salesman_1/exp_1/slip.png'),
      VALID_PNG_BYTES,
      { contentType: 'image/png', customMetadata: { uploaderUid: 'salesman_1' } }
    );
    await uploadBytes(
      ref(storage, 'users/cust_a/profile/avatar.png'),
      VALID_PNG_BYTES,
      { contentType: 'image/png' }
    );
  });
}

beforeAll(async () => {
  setLogLevel('error');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync(FIRESTORE_RULES_PATH, 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
    storage: {
      rules: readFileSync(STORAGE_RULES_PATH, 'utf8'),
      host: '127.0.0.1',
      port: 9199,
    },
  });
}, 60_000);

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.clearStorage();
  await seedBaselineFixtures();
}, 30_000);

afterAll(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
}, 30_000);

describe('1. Unauthenticated Read/Write Controls (Firestore & Storage)', () => {
  it('ALLOWED: Unauthenticated visitor can read public shop directory, published products, active coupons, and submit contact form', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(anonDb, 'shops_public', 'shop-a')));
    await assertSucceeds(getDoc(doc(anonDb, 'shops', 'shop-a', 'products', 'prod_pub')));
    await assertSucceeds(getDoc(doc(anonDb, 'shops', 'shop-a', 'coupons', 'SAVE10')));

    const batch = writeBatch(anonDb);
    batch.set(doc(anonDb, 'shops', 'shop-a', 'contact_messages', 'msg_new'), {
      id: 'msg_new',
      shopId: 'shop-a',
      name: 'Guest Buyer',
      email: 'guest@example.com',
      message: 'Please confirm stock availability.',
      status: 'unread',
      isRead: false,
      createdAt: '2026-12-01T00:00:00Z',
    });
    batch.set(doc(anonDb, 'shops', 'shop-a', 'notifications', 'ntf_msg_msg_new'), {
      id: 'ntf_msg_msg_new',
      title: 'New Customer Inquiry',
      message: 'Guest Buyer: Please confirm stock availability.',
      type: 'message',
      isRead: false,
      relatedId: 'msg_new',
      createdAt: '2026-12-01T00:00:00Z',
    });
    await assertSucceeds(batch.commit());
  });

  it('DENIED: Unauthenticated visitor cannot read private shops, orders, draft products/coupons, settings/private, users, or spam notifications/tracking', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonDb, 'shops', 'shop-a')));
    await assertFails(getDoc(doc(anonDb, 'shops', 'shop-a', 'orders', 'ord_cust_a_pending')));
    await assertFails(getDoc(doc(anonDb, 'shops', 'shop-a', 'products', 'prod_draft')));
    await assertFails(getDoc(doc(anonDb, 'shops', 'shop-a', 'coupons', 'DRAFT99')));
    await assertFails(getDoc(doc(anonDb, 'shops', 'shop-a', 'settings', 'private')));
    await assertFails(getDoc(doc(anonDb, 'users', 'cust_a')));
    await assertFails(
      setDoc(doc(anonDb, 'shops', 'shop-a', 'notifications', 'ntf_1234567890'), {
        id: 'ntf_1234567890',
        title: 'Spam Order',
        message: 'Fake order spam without order document',
        type: 'order',
        isRead: false,
        orderId: 'nonexistent_order',
        createdAt: '2026-12-01T00:00:00Z',
      })
    );
    await assertFails(
      setDoc(doc(anonDb, 'shops', 'shop-a', 'order_tracking', VALID_TRACK_KEY), {
        orderNumber: 'PK-FAKE',
        orderId: 'nonexistent_order',
        orderStatus: 'Pending',
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        customerName: 'Attacker',
        city: 'Lahore',
        items: [{ title: 'Fake', price: 1, quantity: 1 }],
        total: 1,
        trackingTokenHash: VALID_TRACK_HASH,
        createdAt: '2026-12-01T00:00:00Z',
      })
    );
  });

  it('ALLOWED/DENIED: Unauthenticated storage read allowed on public product image, denied on private receipts and all storage writes', async () => {
    const anonStorage = testEnv.unauthenticatedContext().storage();
    await assertSucceeds(getBytes(ref(anonStorage, 'shops/shop-a/products/item.png')));
    await assertFails(getBytes(ref(anonStorage, 'shops/shop-a/payments/sess_1/receipt.png')));
    await assertFails(
      uploadBytes(ref(anonStorage, 'shops/shop-a/payments/sess_anon/spam.png'), VALID_PNG_BYTES, {
        contentType: 'image/png',
        customMetadata: { shopId: 'shop-a', purpose: 'checkout_payment_proof', uploaderUid: 'guest' },
      })
    );
  });
});

describe('2. Customer Cross-Account Data Isolation', () => {
  it('ALLOWED: Customer A can read/write own user doc, own cart, own orders, and own support ticket', async () => {
    const dbA = ctxCustomerA().firestore();
    await assertSucceeds(getDoc(doc(dbA, 'users', 'cust_a')));
    await assertSucceeds(getDoc(doc(dbA, 'shops', 'shop-a', 'orders', 'ord_cust_a_pending')));
    await assertSucceeds(setDoc(doc(dbA, 'shops', 'shop-a', 'carts', 'cust_a'), { items: [{ id: 'p1', qty: 1 }] }));
    await assertSucceeds(
      setDoc(doc(dbA, 'support_tickets', 'tkt_a_1'), {
        id: 'tkt_a_1',
        userId: 'cust_a',
        status: 'open',
        subject: 'Help',
        message: 'Order inquiry',
      })
    );
  });

  it('DENIED: Customer A cannot read or modify Customer B profile, orders, carts, wishlists, or Storage avatar', async () => {
    const dbA = ctxCustomerA().firestore();
    const storageA = ctxCustomerA().storage();
    await assertFails(getDoc(doc(dbA, 'users', 'cust_b')));
    await assertFails(getDocs(collection(dbA, 'users')));
    await assertFails(getDoc(doc(dbA, 'shops', 'shop-b', 'orders', 'ord_shop_b_1')));
    await assertFails(setDoc(doc(dbA, 'shops', 'shop-a', 'carts', 'cust_b'), { items: [] }));
    await assertFails(setDoc(doc(dbA, 'shops', 'shop-a', 'wishlists', 'cust_b'), { items: [] }));
    await assertFails(getBytes(ref(storageA, 'shops/shop-b/payments/sess_2/receipt.png')));
    await assertFails(
      uploadBytes(ref(storageA, 'users/cust_b/profile/avatar.png'), VALID_PNG_BYTES, {
        contentType: 'image/png',
      })
    );
  });
});

describe('3. Multi-Tenant Cross-Shop Isolation (Shop A vs Shop B)', () => {
  it('ALLOWED: Shop A owner can manage Shop A products, orders, settings/private, and customers', async () => {
    const dbOwnerA = ctxOwnerA().firestore();
    await assertSucceeds(getDoc(doc(dbOwnerA, 'shops', 'shop-a')));
    await assertSucceeds(getDoc(doc(dbOwnerA, 'shops', 'shop-a', 'settings', 'private')));
    await assertSucceeds(getDoc(doc(dbOwnerA, 'shops', 'shop-a', 'orders', 'ord_cust_a_pending')));
    await assertSucceeds(setDoc(doc(dbOwnerA, 'shops', 'shop-a', 'products', 'prod_new'), { id: 'prod_new', title: 'New', isPublished: true, price: 100 }));
  });

  it('DENIED: Shop A owner cannot read or write any Shop B private docs, orders, settings, or Storage assets', async () => {
    const dbOwnerA = ctxOwnerA().firestore();
    const storageOwnerA = ctxOwnerA().storage();
    await assertFails(getDoc(doc(dbOwnerA, 'shops', 'shop-b')));
    await assertFails(updateDoc(doc(dbOwnerA, 'shops', 'shop-b'), { name: 'Hijacked Shop B' }));
    await assertFails(getDoc(doc(dbOwnerA, 'shops', 'shop-b', 'settings', 'private')));
    await assertFails(getDoc(doc(dbOwnerA, 'shops', 'shop-b', 'orders', 'ord_shop_b_1')));
    await assertFails(setDoc(doc(dbOwnerA, 'shops', 'shop-b', 'products', 'prod_x'), { title: 'Malicious' }));
    await assertFails(
      uploadBytes(ref(storageOwnerA, 'shops/shop-b/products/hijack.png'), VALID_PNG_BYTES, {
        contentType: 'image/png',
      })
    );
    await assertFails(getBytes(ref(storageOwnerA, 'shops/shop-b/payments/sess_2/receipt.png')));
    await assertFails(getBytes(ref(storageOwnerA, 'platform/payments/shop-b/sub.png')));
  });
});

describe('4. Staff / Cashier Least-Privilege Boundaries', () => {
  it('ALLOWED: Cashier without orders permission can update operational usage counters, and Manager with orders permission can read/update orders', async () => {
    const dbCashier = ctxCashierNoOrdersA().firestore();
    const dbOrderMgr = ctxOrderStaffA().firestore();
    await assertSucceeds(updateDoc(doc(dbCashier, 'shops', 'shop-a'), { lastActivityAt: '2026-12-02T00:00:00Z' }));
    await assertSucceeds(getDoc(doc(dbOrderMgr, 'shops', 'shop-a', 'orders', 'ord_cust_a_pending')));
    await assertSucceeds(updateDoc(doc(dbOrderMgr, 'shops', 'shop-a', 'orders', 'ord_cust_a_pending'), { orderStatus: 'Processing' }));
  });

  it('DENIED: Cashier without orders/admin permissions cannot edit master shop name, read orders/settings/private/patients/vehicles, delete contact messages/notifications, or delete Storage assets', async () => {
    const dbCashier = ctxCashierNoOrdersA().firestore();
    const storageCashier = ctxCashierNoOrdersA().storage();
    await assertFails(updateDoc(doc(dbCashier, 'shops', 'shop-a'), { name: 'Renamed by Cashier' }));
    await assertFails(getDoc(doc(dbCashier, 'shops', 'shop-a', 'orders', 'ord_cust_a_pending')));
    await assertFails(getDocs(collection(dbCashier, 'shops', 'shop-a', 'orders')));
    await assertFails(getDoc(doc(dbCashier, 'shops', 'shop-a', 'settings', 'private')));
    await assertFails(getDoc(doc(dbCashier, 'shops', 'shop-a', 'vehicles', 'veh_secret_1')));
    await assertFails(getDoc(doc(dbCashier, 'shops', 'shop-a', 'clinic_patients', 'pat_1')));
    await assertFails(deleteDoc(doc(dbCashier, 'shops', 'shop-a', 'contact_messages', 'msg_1')));
    await assertFails(deleteDoc(doc(dbCashier, 'shops', 'shop-a', 'notifications', 'ntf_1')));
    await assertFails(deleteObject(ref(storageCashier, 'shops/shop-a/products/item.png')));
    await assertFails(
      uploadBytes(ref(storageCashier, 'shops/shop-a/banners/hero.png'), VALID_PNG_BYTES, {
        contentType: 'image/png',
      })
    );
    await assertFails(
      uploadBytes(ref(storageCashier, 'shops/shop-a/receipts/pos_1.png'), VALID_PNG_BYTES, {
        contentType: 'image/png',
      })
    );
  });
});

describe('5. Role Escalation & Audit-Log Spoofing Prevention', () => {
  it('ALLOWED: Authenticated user can create own customer profile and verified matching merchant can claim empty pending shop', async () => {
    const dbNew = testEnv.authenticatedContext('new_user_1', {
      email: 'new_user_1@example.com',
      email_verified: true,
    }).firestore();
    await assertSucceeds(
      setDoc(doc(dbNew, 'users', 'new_user_1'), {
        uid: 'new_user_1',
        email: 'new_user_1@example.com',
        role: 'customer',
        isBlocked: false,
      })
    );

    const dbCustA = ctxCustomerA().firestore();
    await assertSucceeds(
      updateDoc(doc(dbCustA, 'shops', 'shop-pending'), {
        ownerId: 'cust_a',
        ownerUid: 'cust_a',
        merchantUid: 'cust_a',
        assignmentStatus: 'assigned',
        activatedAt: '2026-12-02T00:00:00Z',
        updatedAt: '2026-12-02T00:00:00Z',
      })
    );
  });

  it('DENIED: Customer/Staff/Admin/Salesman cannot escalate roles, forge platform_admins, overwrite users.role, promote to shop_admin/shop_owner, or spoof audit logs', async () => {
    const dbCustA = ctxCustomerA().firestore();
    const dbAdminA = ctxShopAdminA().firestore();
    const dbCashier = ctxCashierNoOrdersA().firestore();
    const dbSalesman = ctxSalesman().firestore();
    const dbRef = ctxReferralPartner().firestore();

    // Customer role escalation in users / platform_admins / admins / salesAuditLogs / platform_activity_logs
    await assertFails(updateDoc(doc(dbCustA, 'users', 'cust_a'), { role: 'super_admin' }));
    await assertFails(updateDoc(doc(dbCustA, 'users', 'cust_a'), { isBlocked: true }));
    await assertFails(
      setDoc(doc(dbCustA, 'users', 'cust_escalate'), {
        uid: 'cust_escalate',
        role: 'super_admin',
      })
    );
    await assertFails(setDoc(doc(dbCustA, 'platform_admins', 'cust_a'), { uid: 'cust_a', role: 'super_admin' }));
    await assertFails(setDoc(doc(dbCustA, 'admins', 'cust_a'), { uid: 'cust_a', role: 'super_admin' }));
    await assertFails(
      setDoc(doc(dbCustA, 'platform_activity_logs', 'plog_spoof'), {
        id: 'plog_spoof',
        actorId: 'cust_a',
        actorEmail: 'cust_a@example.com',
        action: 'Fake System Action',
        targetType: 'payment',
        targetId: 'ppay_shop_a',
        details: 'Spoofed entry',
        createdAt: '2026-12-01T00:00:00Z',
      })
    );
    await assertFails(
      setDoc(doc(dbCustA, 'salesAuditLogs', 'slog_spoof'), {
        id: 'slog_spoof',
        actorUid: 'cust_a',
        actorRole: 'super_admin',
        action: 'Fake',
      })
    );

    // Staff self-promotion & Shop Admin creating shop_admin or shop_owner
    await assertFails(
      updateDoc(doc(dbCashier, 'shops', 'shop-a', 'staff', 'cashier_a'), {
        role: 'shop_owner',
      })
    );
    await assertFails(
      setDoc(doc(dbAdminA, 'shops', 'shop-a', 'staff', 'cust_b'), {
        uid: 'cust_b',
        role: 'shop_admin',
        status: 'active',
        permissions: ['overview'],
      })
    );

    // Salesman role escalation & referral partner reading internal salesSettings
    await assertFails(updateDoc(doc(dbSalesman, 'salesMembers', 'sm_rep_1'), { role: 'super_admin' }));
    await assertFails(
      setDoc(doc(dbSalesman, 'salesAuditLogs', 'slog_fake_role'), {
        id: 'slog_fake_role',
        actorUid: 'salesman_1',
        actorRole: 'super_admin',
        action: 'Escalation',
      })
    );
    await assertFails(getDoc(doc(dbRef, 'salesSettings', 'commissionConfig')));
  });
});

describe('6. Order Modification & Creation Integrity', () => {
  it('ALLOWED: Customer A can create atomic order + tracking + notification on active store and cancel own Pending order', async () => {
    const dbA = ctxCustomerA().firestore();
    const batch = writeBatch(dbA);
    batch.set(doc(dbA, 'shops', 'shop-a', 'orders', 'ord_new_a'), {
      id: 'ord_new_a',
      orderNumber: 'PK-7777',
      userId: 'cust_a',
      customer: { name: 'Customer A', phone: '03001234567', address: 'Lahore', city: 'Lahore' },
      items: [{ productId: 'prod_pub', title: 'Tea', price: 500, quantity: 1 }],
      total: 500,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      orderStatus: 'Pending',
      trackingTokenHash: VALID_TRACK_HASH,
      createdAt: '2026-12-02T00:00:00Z',
    });
    batch.set(doc(dbA, 'shops', 'shop-a', 'order_tracking', VALID_TRACK_KEY), {
      orderNumber: 'PK-7777',
      orderId: 'ord_new_a',
      shopId: 'shop-a',
      orderStatus: 'Pending',
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      customerName: 'Customer',
      city: 'Lahore',
      items: [{ productId: 'prod_pub', title: 'Tea', price: 500, quantity: 1 }],
      total: 500,
      trackingTokenHash: VALID_TRACK_HASH,
      createdAt: '2026-12-02T00:00:00Z',
    });
    batch.set(doc(dbA, 'shops', 'shop-a', 'notifications', 'ntf_1700000001'), {
      id: 'ntf_1700000001',
      title: 'New Order PK-7777',
      message: 'Customer A placed an order',
      type: 'order',
      isRead: false,
      link: '/dashboard/orders',
      orderId: 'ord_new_a',
      createdAt: '2026-12-02T00:00:00Z',
    });
    await assertSucceeds(batch.commit());

    await assertSucceeds(
      updateDoc(doc(dbA, 'shops', 'shop-a', 'orders', 'ord_cust_a_pending'), {
        orderStatus: 'Cancelled',
        updatedAt: '2026-12-02T01:00:00Z',
      })
    );
  });

  it('DENIED: Customer cannot tamper with total/paymentStatus, cancel Shipped order, cancel Customer B order, or create order on suspended shop', async () => {
    const dbA = ctxCustomerA().firestore();
    await assertFails(
      updateDoc(doc(dbA, 'shops', 'shop-a', 'orders', 'ord_cust_a_pending'), {
        total: 1,
        paymentStatus: 'paid',
      })
    );
    await assertFails(
      updateDoc(doc(dbA, 'shops', 'shop-a', 'orders', 'ord_cust_a_shipped'), {
        orderStatus: 'Cancelled',
      })
    );
    await assertFails(
      updateDoc(doc(dbA, 'shops', 'shop-b', 'orders', 'ord_shop_b_1'), {
        orderStatus: 'Cancelled',
      })
    );
    await assertFails(
      setDoc(doc(dbA, 'shops', 'shop-suspended', 'orders', 'ord_susp_1'), {
        id: 'ord_susp_1',
        orderNumber: 'PK-9999',
        userId: 'cust_a',
        customer: { name: 'Customer A', phone: '03001234567', address: 'Lahore', city: 'Lahore' },
        items: [{ productId: 'p1', title: 'X', price: 100, quantity: 1 }],
        total: 100,
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        orderStatus: 'Pending',
        trackingTokenHash: VALID_TRACK_HASH,
        createdAt: '2026-12-02T00:00:00Z',
      })
    );
  });
});

describe('7. Payment Verification & Financial Approval Controls', () => {
  it('ALLOWED: Shop Owner can submit pending platform_payments and Super Admin can approve payment', async () => {
    const dbOwnerA = ctxOwnerA().firestore();
    const dbSuper = ctxSuperAdmin().firestore();
    await assertSucceeds(
      setDoc(doc(dbOwnerA, 'platform_payments', 'ppay_new_1'), {
        id: 'ppay_new_1',
        shopId: 'shop-a',
        ownerId: 'owner_a',
        amount: 4500,
        status: 'pending',
        createdAt: '2026-12-02T00:00:00Z',
      })
    );
    await assertSucceeds(updateDoc(doc(dbSuper, 'platform_payments', 'ppay_shop_a'), { status: 'approved' }));
  });

  it('DENIED: Merchant cannot self-approve platform_payments; Customer cannot mark order paid; Salesman cannot edit commissions/payouts/self-approve expenses', async () => {
    const dbOwnerA = ctxOwnerA().firestore();
    const dbCustA = ctxCustomerA().firestore();
    const dbSalesman = ctxSalesman().firestore();
    const dbSalesMgr = ctxSalesManager().firestore();

    await assertFails(updateDoc(doc(dbOwnerA, 'platform_payments', 'ppay_shop_a'), { status: 'approved' }));
    await assertFails(
      setDoc(doc(dbOwnerA, 'platform_payments', 'ppay_preapproved'), {
        id: 'ppay_preapproved',
        shopId: 'shop-a',
        ownerId: 'owner_a',
        amount: 4500,
        status: 'approved',
        createdAt: '2026-12-02T00:00:00Z',
      })
    );
    await assertFails(updateDoc(doc(dbCustA, 'shops', 'shop-a', 'orders', 'ord_cust_a_pending'), { paymentStatus: 'paid' }));
    await assertFails(updateDoc(doc(dbSalesman, 'commissionLedger', 'comm_1'), { amount: 999999, status: 'approved' }));
    await assertFails(updateDoc(doc(dbSalesman, 'commissionPayouts', 'pay_1'), { status: 'paid' }));
    await assertFails(updateDoc(doc(dbSalesman, 'salesExpenses', 'exp_1'), { status: 'approved' }));
    await assertFails(
      setDoc(doc(dbSalesMgr, 'salesBonusRecommendations', 'bonus_cross'), {
        id: 'bonus_cross',
        managerUid: 'sales_mgr_1',
        salesmanId: 'sm_other_team',
        recommendedAmount: 5000,
        status: 'pending',
      })
    );
  });
});

describe('8. Storage Upload Validation & Private Path Enforcement', () => {
  it('ALLOWED: Authenticated customer can upload valid PNG payment proof and Salesman can upload own expense receipt', async () => {
    const storageA = ctxCustomerA().storage();
    const storageSalesman = ctxSalesman().storage();
    await assertSucceeds(
      uploadBytes(ref(storageA, 'shops/shop-a/payments/sess_new/proof.png'), VALID_PNG_BYTES, {
        contentType: 'image/png',
        customMetadata: { shopId: 'shop-a', purpose: 'checkout_payment_proof', uploaderUid: 'cust_a' },
      })
    );
    await assertSucceeds(
      uploadBytes(ref(storageSalesman, 'sales/expenses/salesman_1/exp_2/receipt.png'), VALID_PNG_BYTES, {
        contentType: 'image/png',
        customMetadata: { uploaderUid: 'salesman_1' },
      })
    );
    await assertSucceeds(getBytes(ref(storageSalesman, 'sales/materials/deck.png')));
  });

  it('DENIED: Rejects non-image MIME (text/html, image/svg+xml), >5MB files, cross-user sales expenses, and customer reading sales/materials', async () => {
    const storageA = ctxCustomerA().storage();
    const storageSalesMgr = ctxSalesManager().storage();
    await assertFails(
      uploadBytes(
        ref(storageA, 'shops/shop-a/payments/sess_xss/payload.html'),
        new Uint8Array(Buffer.from('<script>alert(1)</script>')),
        {
          contentType: 'text/html',
          customMetadata: { shopId: 'shop-a', purpose: 'checkout_payment_proof', uploaderUid: 'cust_a' },
        }
      )
    );
    await assertFails(
      uploadBytes(
        ref(storageA, 'shops/shop-a/payments/sess_svg/payload.svg'),
        new Uint8Array(Buffer.from('<svg onload=alert(1)></svg>')),
        {
          contentType: 'image/svg+xml',
          customMetadata: { shopId: 'shop-a', purpose: 'checkout_payment_proof', uploaderUid: 'cust_a' },
        }
      )
    );
    await assertFails(
      uploadBytes(ref(storageA, 'shops/shop-a/payments/sess_big/big.png'), new Uint8Array(5 * 1024 * 1024 + 100), {
        contentType: 'image/png',
        customMetadata: { shopId: 'shop-a', purpose: 'checkout_payment_proof', uploaderUid: 'cust_a' },
      })
    );
    await assertFails(getBytes(ref(storageA, 'sales/materials/deck.png')));
    await assertFails(getBytes(ref(storageSalesMgr, 'sales/expenses/salesman_1/exp_1/slip.png')));
  });
});

describe('9. Private Payment Receipt Access Matrix (Firestore & Storage)', () => {
  it('ALLOWED: Uploader Customer A, Authorized Shop A Admin/Order Staff, and Super Admin can read Customer A payment receipt', async () => {
    const dbCustA = ctxCustomerA().firestore();
    const dbOrderStaffA = ctxOrderStaffA().firestore();
    const dbOwnerA = ctxOwnerA().firestore();
    const dbSuper = ctxSuperAdmin().firestore();

    await assertSucceeds(getDoc(doc(dbCustA, 'shops', 'shop-a', 'payment_receipts', 'rcp_cust_a')));
    await assertSucceeds(getDoc(doc(dbOrderStaffA, 'shops', 'shop-a', 'payment_receipts', 'rcp_cust_a')));
    await assertSucceeds(getDoc(doc(dbOwnerA, 'shops', 'shop-a', 'payment_receipts', 'rcp_cust_a')));
    await assertSucceeds(getDoc(doc(dbSuper, 'shops', 'shop-a', 'payment_receipts', 'rcp_cust_a')));
    await assertSucceeds(getDoc(doc(dbOwnerA, 'platform_payment_receipts', 'prcp_owner_a')));

    const storageCustA = ctxCustomerA().storage();
    const storageOwnerA = ctxOwnerA().storage();
    const storageSuper = ctxSuperAdmin().storage();
    await assertSucceeds(getBytes(ref(storageCustA, 'shops/shop-a/payments/sess_1/receipt.png')));
    await assertSucceeds(getMetadata(ref(storageOwnerA, 'shops/shop-a/payments/sess_1/receipt.png')));
    await assertSucceeds(getBytes(ref(storageSuper, 'shops/shop-a/payments/sess_1/receipt.png')));
    await assertSucceeds(getBytes(ref(storageOwnerA, 'platform/payments/shop-a/sub_receipt.png')));
  });

  it('DENIED: Unauthenticated, Customer B, Shop B Owner, and Cashier without orders permission cannot access Shop A private receipts; receipts are write-once', async () => {
    const dbAnon = testEnv.unauthenticatedContext().firestore();
    const dbCustB = ctxCustomerB().firestore();
    const dbOwnerB = ctxOwnerB().firestore();
    const dbCashier = ctxCashierNoOrdersA().firestore();

    await assertFails(getDoc(doc(dbAnon, 'shops', 'shop-a', 'payment_receipts', 'rcp_cust_a')));
    await assertFails(getDoc(doc(dbCustB, 'shops', 'shop-a', 'payment_receipts', 'rcp_cust_a')));
    await assertFails(getDoc(doc(dbOwnerB, 'shops', 'shop-a', 'payment_receipts', 'rcp_cust_a')));
    await assertFails(getDoc(doc(dbCashier, 'shops', 'shop-a', 'payment_receipts', 'rcp_cust_a')));
    await assertFails(getDoc(doc(dbCustB, 'platform_payment_receipts', 'prcp_owner_a')));
    await assertFails(getDoc(doc(dbOwnerB, 'platform_payment_receipts', 'prcp_owner_a')));

    const storageAnon = testEnv.unauthenticatedContext().storage();
    const storageCustB = ctxCustomerB().storage();
    const storageOwnerB = ctxOwnerB().storage();
    const storageCashier = ctxCashierNoOrdersA().storage();
    const storageOwnerA = ctxOwnerA().storage();

    await assertFails(getBytes(ref(storageAnon, 'shops/shop-a/payments/sess_1/receipt.png')));
    await assertFails(getBytes(ref(storageCustB, 'shops/shop-a/payments/sess_1/receipt.png')));
    await assertFails(getBytes(ref(storageOwnerB, 'shops/shop-a/payments/sess_1/receipt.png')));
    await assertFails(getBytes(ref(storageCashier, 'shops/shop-a/payments/sess_1/receipt.png')));
    await assertFails(getBytes(ref(storageOwnerB, 'platform/payments/shop-a/sub_receipt.png')));

    // Write-once verification: even Shop Owner cannot overwrite an uploaded customer receipt or platform subscription receipt in Storage
    await assertFails(
      uploadBytes(ref(storageOwnerA, 'shops/shop-a/payments/sess_1/receipt.png'), VALID_PNG_BYTES, {
        contentType: 'image/png',
        customMetadata: { shopId: 'shop-a', purpose: 'checkout_payment_proof', uploaderUid: 'owner_a' },
      })
    );
    await assertFails(
      uploadBytes(ref(storageOwnerA, 'platform/payments/shop-a/sub_receipt.png'), VALID_PNG_BYTES, {
        contentType: 'image/png',
        customMetadata: { shopId: 'shop-a', uploaderUid: 'owner_a' },
      })
    );
  });
});

describe('10. Sales Portal 4-Role Isolation (Sales Manager, Salesman, Referral Partner, Super Admin)', () => {
  it('ALLOWED: Salesman reads own lead/commission; Sales Manager reads own team lead/member; Super Admin creates sales target', async () => {
    const dbSalesman = ctxSalesman().firestore();
    const dbMgr = ctxSalesManager().firestore();
    const dbSuper = ctxSuperAdmin().firestore();

    await assertSucceeds(getDoc(doc(dbSalesman, 'salesLeads', 'lead_1')));
    await assertSucceeds(getDocs(query(collection(dbSalesman, 'commissionLedger'), where('salesmanUid', '==', 'salesman_1'))));
    await assertSucceeds(getDoc(doc(dbMgr, 'salesMembers', 'sm_rep_1')));
    await assertSucceeds(getDoc(doc(dbMgr, 'salesLeads', 'lead_1')));
    await assertSucceeds(setDoc(doc(dbSuper, 'salesTargets', 'tgt_1'), { id: 'tgt_1', salesmanUid: 'salesman_1', targetRevenue: 50000 }));
  });

  it('DENIED: Sales Manager cannot read other manager team member; Referral Partner cannot create salesLeads; Salesman cannot read another salesman commission', async () => {
    const dbMgr = ctxSalesManager().firestore();
    const dbRef = ctxReferralPartner().firestore();
    const dbOtherSalesman = testEnv.authenticatedContext('salesman_other', {
      email: 'rep_other@example.com',
      email_verified: true,
      sales_role: 'salesman',
    }).firestore();

    await assertFails(getDoc(doc(dbMgr, 'salesMembers', 'sm_other_team')));
    await assertFails(
      setDoc(doc(dbRef, 'salesLeads', 'lead_ref_1'), {
        id: 'lead_ref_1',
        assignedSalesmanUid: 'ref_partner_1',
        shopName: 'Unauthorized Lead',
      })
    );
    await assertFails(getDoc(doc(dbOtherSalesman, 'commissionLedger', 'comm_1')));
  });
});
