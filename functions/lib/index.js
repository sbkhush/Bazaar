"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.onContactMessageWritten = exports.purgeAllPlatformDataAdmin = exports.enforceExpiredSubscriptions = exports.incrementProductUsage = exports.deleteShopCompleteAdmin = exports.manageShopCnicAdmin = exports.migrateShopOwnershipSchemaAdmin = exports.claimMerchantInvitation = exports.revokeMerchantInvitationAdmin = exports.resendMerchantInvitationAdmin = exports.assignOrTransferShopOwnerAdmin = exports.createShopAndAssignMerchantAdmin = exports.lookupUserByEmailAdmin = exports.registerShopWithCnic = exports.manageShopTrialAdmin = exports.assignShopSubscriptionAdmin = exports.updateShopStatusAdmin = exports.rejectPlatformPayment = exports.approvePlatformPayment = exports.syncMyCustomClaims = exports.onSalesMemberWritten = exports.onShopMemberWritten = exports.onShopStaffWritten = exports.onPlatformAdminWritten = void 0;
const crypto = __importStar(require("node:crypto"));
const app_1 = require("firebase-admin/app");
const auth_1 = require("firebase-admin/auth");
const firestore_1 = require("firebase-admin/firestore");
const storage_1 = require("firebase-admin/storage");
const v2_1 = require("firebase-functions/v2");
const params_1 = require("firebase-functions/params");
const https_1 = require("firebase-functions/v2/https");
const firestore_2 = require("firebase-functions/v2/firestore");
const scheduler_1 = require("firebase-functions/v2/scheduler");
const cors_1 = require("./cors");
(0, v2_1.setGlobalOptions)({ region: 'us-central1' });
const cnicHmacSecret = (0, params_1.defineSecret)('CNIC_HMAC_SECRET');
const PROJECT_ID = process.env.GCLOUD_PROJECT ||
    process.env.GCP_PROJECT ||
    process.env.GOOGLE_CLOUD_PROJECT ||
    'primeval-objective-t8chg';
const FIRESTORE_DB_ID = process.env.FIRESTORE_DATABASE_ID ||
    'ai-studio-bazaarpkecommerc-94c8ec32-7dba-4ff3-a6e4-6aa9072c863c';
const STORAGE_BUCKET = process.env.FIREBASE_STORAGE_BUCKET ||
    `${PROJECT_ID}.firebasestorage.app`;
const app = (0, app_1.getApps)().length
    ? (0, app_1.getApp)()
    : (0, app_1.initializeApp)({
        projectId: PROJECT_ID,
        storageBucket: STORAGE_BUCKET,
    });
const db = (0, firestore_1.getFirestore)(app, FIRESTORE_DB_ID);
const auth = (0, auth_1.getAuth)(app);
const storage = (0, storage_1.getStorage)(app);
const SUPER_ADMIN_EMAIL = 'hasanaamir815@gmail.com';
const DUPLICATE_CNIC_ERROR_MESSAGE = 'This CNIC is already associated with a registered SB Khush shop. Only one shop can be registered against one CNIC. Please contact SB Khush Support if you believe this is an error.';
const CNIC_AUDIT_BLOCK_MESSAGE = 'Your existing SB Khush shop account has a pending CNIC verification audit. Please contact SB Khush Support or complete CNIC verification before registering another store.';
function normalizeCnicServer(input) {
    return String(input || '').replace(/\D/g, '').slice(0, 13);
}
function isValidCnicServer(normalized) {
    return /^\d{13}$/.test(normalized) && !/^(\d)\1{12}$/.test(normalized);
}
function maskCnicServer(normalized) {
    if (normalized.length !== 13)
        return '';
    return `XXXXX-XXXX${normalized.slice(9, 12)}-${normalized.slice(12, 13)}`;
}
function getFunctionsCnicHmacSecret() {
    const configured = String(cnicHmacSecret.value() || process.env.CNIC_HMAC_SECRET || '').trim();
    if (configured)
        return configured;
    if (process.env.FUNCTIONS_EMULATOR === 'true') {
        return 'dev-local-cnic-hmac-fallback';
    }
    throw new https_1.HttpsError('failed-precondition', 'Server CNIC verification secret (CNIC_HMAC_SECRET) is not configured.');
}
function computeCnicHmacServer(normalizedCnic) {
    const secret = getFunctionsCnicHmacSecret();
    return crypto.createHmac('sha256', secret).update(normalizedCnic).digest('hex');
}
const RESERVED_SLUGS = new Set([
    'admin', 'super-admin', 'dashboard', 'login', 'merchant', 'register', 'api',
    's', 'shop', 'gym', 'clinic', 'carwash', 'dealer', 'barber', 'dairy', 'milk', 'service',
    'cart', 'checkout', 'account', 'tracking',
    'platform', 'pricing', 'about', 'faq', 'terms', 'privacy',
    'privacy-policy', 'terms-and-conditions', 'contact',
    'salesman', 'sales-manager', 'referral', 'r',
]);
const ALLOWED_BUSINESS_TYPES = new Set([
    'general_store',
    'clothing',
    'cosmetics',
    'electronics',
    'pharmacy',
    'gym',
    'clinic',
    'carwash',
    'car_dealer',
    'barber_shop',
    'milk_shop',
    'other_retail',
    'wholesaler',
    'distributor',
    'micro_vendor',
    'home_seller',
    'service_provider',
    'repair_service',
    'mobile_repair',
]);
function getDefaultCategoriesForBusinessTypeServer(businessType) {
    switch (businessType) {
        case 'cosmetics':
            return [
                { name: 'Skincare & Serums', slug: 'skincare', description: 'Cleansers, moisturizers, serums & sunscreens', order: 1 },
                { name: 'Makeup & Lipsticks', slug: 'makeup', description: 'Foundations, lip shades, palettes & brushes', order: 2 },
                { name: 'Hair & Body Care', slug: 'hair-care', description: 'Shampoos, oils, masks & body lotions', order: 3 },
                { name: 'Fragrances & Perfumes', slug: 'fragrances', description: 'Attar, body mists & designer perfumes', order: 4 },
            ];
        case 'clothing':
            return [
                { name: 'Men & Boys Wear', slug: 'menswear', description: 'Shalwar kameez, kurtas, shirts & trousers', order: 1 },
                { name: 'Women & Lawn Suits', slug: 'womenswear', description: 'Stitched & unstitched 3-piece suites and pret', order: 2 },
                { name: 'Footwear & Chappals', slug: 'footwear', description: 'Casual shoes, sandals, Peshawari & khussa', order: 3 },
                { name: 'Accessories & Bags', slug: 'accessories', description: 'Shawls, dupattas, handbags & belts', order: 4 },
            ];
        case 'electronics':
            return [
                { name: 'Mobile Accessories', slug: 'mobile-accessories', description: 'Chargers, cables, power banks & audio', order: 1 },
                { name: 'Smartphones & Tablets', slug: 'smartphones-tablets', description: 'Phones, tablets & smart wearables', order: 2 },
                { name: 'Computers & Peripherals', slug: 'computers-peripherals', description: 'Laptops, keyboards, mice & storage', order: 3 },
                { name: 'Home Appliances', slug: 'home-appliances', description: 'Small kitchen & home electronics', order: 4 },
            ];
        case 'pharmacy':
            return [
                { name: 'OTC & Daily Relief', slug: 'otc-relief', description: 'First aid, pain relief & everyday care', order: 1 },
                { name: 'Vitamins & Supplements', slug: 'vitamins-supplements', description: 'Multivitamins, minerals & nutrition', order: 2 },
                { name: 'Mother & Baby Care', slug: 'baby-care', description: 'Infant nutrition, diapers & baby care', order: 3 },
                { name: 'Medical Devices', slug: 'medical-devices', description: 'Thermometers, BP monitors & glucometers', order: 4 },
            ];
        case 'milk_shop':
            return [
                { name: 'Fresh Milk & Cream', slug: 'fresh-milk', description: 'Pure buffalo milk, cow milk & malai cream', order: 1 },
                { name: 'Yogurt & Lassi', slug: 'yogurt-lassi', description: 'Fresh dahi, matka curd & sweet/namkeen lassi', order: 2 },
                { name: 'Butter & Desi Ghee', slug: 'butter-ghee', description: 'Homemade white makkhan & pure desi ghee', order: 3 },
                { name: 'Cheese & Dairy Essentials', slug: 'cheese-paneer', description: 'Fresh paneer, khoya, barfi & flavoured milk', order: 4 },
            ];
        case 'wholesaler':
        case 'distributor':
            return [
                { name: 'Bulk Cartons & Cases', slug: 'bulk-cartons', description: 'Master cartons and distributor wholesale lots', order: 1 },
                { name: 'Fast-Moving Staples', slug: 'fmcg-staples', description: 'High-volume retail replenishment goods', order: 2 },
                { name: 'Retailer Starter Packs', slug: 'starter-packs', description: 'Assorted dealer bundles and trade packs', order: 3 },
            ];
        case 'home_seller':
            return [
                { name: 'Featured Homemade', slug: 'featured-homemade', description: 'Signature home-crafted items and daily specials', order: 1 },
                { name: 'Best Sellers', slug: 'best-sellers', description: 'Most ordered items on WhatsApp & storefront', order: 2 },
                { name: 'Gift & Combo Boxes', slug: 'gift-combos', description: 'Curated bundles for family & events', order: 3 },
            ];
        case 'gym':
        case 'clinic':
        case 'carwash':
        case 'car_dealer':
        case 'barber_shop':
        case 'micro_vendor':
        case 'service_provider':
        case 'repair_service':
        case 'mobile_repair':
            return [];
        case 'other_retail':
            return [
                { name: 'Featured Essentials', slug: 'featured-essentials', description: 'Popular everyday store products', order: 1 },
                { name: 'New Arrivals', slug: 'new-arrivals', description: 'Latest stock added to the store', order: 2 },
                { name: 'Value Bundles', slug: 'value-bundles', description: 'Saver packs and combo deals', order: 3 },
            ];
        case 'general_store':
        default:
            return [
                { name: 'Atta, Rice & Pulses', slug: 'staples-grains', description: 'Everyday kitchen staples, flour, rice & daal', order: 1 },
                { name: 'Cooking Oil & Beverages', slug: 'oils-beverages', description: 'Cooking oils, ghee, tea, milk & cold drinks', order: 2 },
                { name: 'Personal & Home Care', slug: 'home-personal-care', description: 'Soaps, detergents, cleaners & hygiene essentials', order: 3 },
                { name: 'Snacks & Bakery', slug: 'snacks-bakery', description: 'Biscuits, spices, sauces & breakfast items', order: 4 },
            ];
    }
}
function resolveCleanSlug(shopId, candidate) {
    for (const raw of [candidate, shopId]) {
        const clean = String(raw || '')
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 50);
        if (clean.length >= 2 && clean.length <= 60 && !RESERVED_SLUGS.has(clean)) {
            return clean;
        }
    }
    return `store-${shopId.toLowerCase().replace(/[^a-z0-9-]+/g, '-')}`.slice(0, 50);
}
function stripUndefinedFields(obj) {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
        if (v !== undefined) {
            out[k] = v;
        }
    }
    return out;
}
function toCleanShopPublic(shopId, shopData, existingPublic, status, nowIso) {
    return stripUndefinedFields({
        id: shopId,
        slug: resolveCleanSlug(shopId, shopData.slug || existingPublic?.slug),
        name: String(shopData.name || existingPublic?.name || shopId).trim() || shopId,
        businessType: shopData.businessType ?? existingPublic?.businessType,
        logoUrl: shopData.logoUrl ?? existingPublic?.logoUrl ?? '',
        city: shopData.city ?? existingPublic?.city ?? '',
        publicContactPhone: shopData.publicContactPhone ?? existingPublic?.publicContactPhone,
        publicSupportEmail: shopData.publicSupportEmail ?? existingPublic?.publicSupportEmail,
        storefrontAddress: shopData.storefrontAddress ?? existingPublic?.storefrontAddress ?? shopData.address,
        businessHours: shopData.businessHours ?? existingPublic?.businessHours,
        seoTitle: shopData.seoTitle ?? existingPublic?.seoTitle,
        seoDescription: shopData.seoDescription ?? existingPublic?.seoDescription,
        ogImageUrl: shopData.ogImageUrl ?? existingPublic?.ogImageUrl,
        websiteUrl: shopData.websiteUrl ?? existingPublic?.websiteUrl,
        socialLinks: shopData.socialLinks ?? existingPublic?.socialLinks,
        theme: shopData.theme ?? existingPublic?.theme,
        status,
        createdAt: shopData.createdAt ?? existingPublic?.createdAt,
        updatedAt: nowIso,
    });
}
const ALL_OWNER_PERMISSIONS = [
    'overview', 'products', 'categories', 'orders', 'customers',
    'inventory', 'coupons', 'banners', 'marketing_qr', 'appearance', 'settings',
    'staff', 'reports', 'subscription', 'pos', 'suppliers', 'purchases', 'khata',
    'payments_record', 'gym_members', 'gym_attendance', 'gym_trainers',
    'clinic_appointments', 'clinic_patients', 'clinic_notes', 'clinic_doctors',
    'carwash_queue', 'carwash_vehicles', 'carwash_packages',
    'dealer_vehicles', 'dealer_private_pricing', 'dealer_leads', 'dealer_deals',
    'barber_services', 'barber_staff', 'barber_appointments', 'barber_customers',
    'dairy_subscriptions', 'dairy_deliveries', 'dairy_ledger',
    'wholesale_pricing', 'wholesale_quotations', 'wholesale_orders', 'wholesale_private_costs',
    'quick_sale', 'quick_udhaar', 'quick_expense',
    'service_jobs', 'service_quotations', 'service_catalog',
];
async function assertSuperAdmin(uid, email, emailVerified, tokenClaims) {
    if (!uid) {
        throw new https_1.HttpsError('unauthenticated', 'Authentication required.');
    }
    if (tokenClaims?.super_admin === true)
        return;
    if (String(email || '').trim().toLowerCase() === SUPER_ADMIN_EMAIL && emailVerified)
        return;
    const adminSnap = await db.collection('platform_admins').doc(uid).get();
    if (adminSnap.exists)
        return;
    const legacyAdminSnap = await db.collection('admins').doc(uid).get();
    if (legacyAdminSnap.exists && legacyAdminSnap.data()?.role === 'super_admin')
        return;
    throw new https_1.HttpsError('permission-denied', 'Super Admin privileges required.');
}
async function rebuildCustomClaimsForUser(uid) {
    const userRecord = await auth.getUser(uid);
    const [adminSnap, legacyAdminSnap] = await Promise.all([
        db.collection('platform_admins').doc(uid).get(),
        db.collection('admins').doc(uid).get(),
    ]);
    const isSuper = adminSnap.exists ||
        (legacyAdminSnap.exists && legacyAdminSnap.data()?.role === 'super_admin') ||
        (String(userRecord.email || '').trim().toLowerCase() === SUPER_ADMIN_EMAIL && Boolean(userRecord.emailVerified));
    const [membershipsSnap, shopMembersSnap, ownedByOwnerUid, ownedByMerchantUid, ownedByOwnerId] = await Promise.all([
        db.collection('users').doc(uid).collection('shopMemberships').get(),
        db.collection('shopMembers').where('uid', '==', uid).where('status', '==', 'active').get(),
        db.collection('shops').where('ownerUid', '==', uid).get(),
        db.collection('shops').where('merchantUid', '==', uid).get(),
        db.collection('shops').where('ownerId', '==', uid).get(),
    ]);
    const shops = {};
    membershipsSnap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data?.role &&
            ['shop_owner', 'shop_admin', 'manager', 'shop_staff', 'doctor', 'trainer', 'salesperson'].includes(data.role)) {
            shops[docSnap.id] = data.role;
        }
    });
    shopMembersSnap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data?.shopId &&
            data?.role &&
            ['shop_owner', 'shop_admin', 'manager', 'shop_staff', 'doctor', 'trainer', 'salesperson'].includes(data.role)) {
            shops[String(data.shopId)] = data.role;
        }
    });
    // Direct UID matches (ownerUid > merchantUid > ownerId) always elevate to shop_owner
    for (const snap of [ownedByOwnerUid, ownedByMerchantUid, ownedByOwnerId]) {
        snap.forEach((docSnap) => {
            shops[docSnap.id] = 'shop_owner';
        });
    }
    // Never allow super_admin role to originate from salesMembers
    let salesRole = null;
    const salesSnap = await db.collection('salesMembers').where('uid', '==', uid).limit(1).get();
    if (!salesSnap.empty) {
        const sData = salesSnap.docs[0].data();
        if (sData &&
            ['active', 'invited'].includes(sData.accountStatus) &&
            ['salesman', 'senior_salesman', 'sales_manager', 'referral_agent'].includes(sData.role)) {
            salesRole = sData.role;
        }
    }
    const existingClaims = userRecord.customClaims || {};
    const preservedClaims = {};
    for (const [k, v] of Object.entries(existingClaims)) {
        if (!['super_admin', 'shops', 'sales_role', 'shopsTruncated'].includes(k)) {
            preservedClaims[k] = v;
        }
    }
    // Enforce Firebase Auth custom claims 1000-byte ceiling safely
    const boundedShops = {};
    let shopsTruncated = false;
    for (const [sId, role] of Object.entries(shops)) {
        const candidatePayload = {
            ...preservedClaims,
            super_admin: isSuper,
            sales_role: salesRole,
            shops: { ...boundedShops, [sId]: role },
            shopsTruncated: false,
        };
        if (Buffer.byteLength(JSON.stringify(candidatePayload), 'utf8') <= 900) {
            boundedShops[sId] = role;
        }
        else {
            shopsTruncated = true;
        }
    }
    const nextClaims = {
        ...preservedClaims,
        super_admin: isSuper,
        shops: boundedShops,
        sales_role: salesRole,
        ...(shopsTruncated ? { shopsTruncated: true } : {}),
    };
    await auth.setCustomUserClaims(uid, nextClaims);
    return { super_admin: isSuper, shops: boundedShops, sales_role: salesRole };
}
/**
 * Automatically keep Firebase Auth Custom Claims (`super_admin`, `shops`, `sales_role`) synchronized
 * whenever platform_admins, shop staff, or salesMembers change so storage.rules & firestore.rules
 * verify tenant & platform authorization without stale tokens.
 */
exports.onPlatformAdminWritten = (0, firestore_2.onDocumentWritten)({
    document: 'platform_admins/{adminId}',
    database: FIRESTORE_DB_ID,
}, async (event) => {
    const adminId = event.params.adminId;
    try {
        await rebuildCustomClaimsForUser(adminId);
    }
    catch (err) {
        console.error('Failed syncing super_admin claim:', adminId, err);
    }
});
exports.onShopStaffWritten = (0, firestore_2.onDocumentWritten)({
    document: 'shops/{shopId}/staff/{staffUid}',
    database: FIRESTORE_DB_ID,
}, async (event) => {
    const staffUid = event.params.staffUid;
    try {
        await rebuildCustomClaimsForUser(staffUid);
    }
    catch (err) {
        console.error('Failed syncing custom claims for staff:', staffUid, err);
    }
});
exports.onShopMemberWritten = (0, firestore_2.onDocumentWritten)({
    document: 'shopMembers/{memberId}',
    database: FIRESTORE_DB_ID,
}, async (event) => {
    const afterUid = event.data?.after.data()?.uid;
    const beforeUid = event.data?.before.data()?.uid;
    const targetUid = afterUid || beforeUid;
    if (!targetUid)
        return;
    try {
        await rebuildCustomClaimsForUser(targetUid);
    }
    catch (err) {
        console.error('Failed syncing custom claims for shopMember:', targetUid, err);
    }
});
exports.onSalesMemberWritten = (0, firestore_2.onDocumentWritten)({
    document: 'salesMembers/{memberId}',
    database: FIRESTORE_DB_ID,
}, async (event) => {
    const afterUid = event.data?.after.data()?.uid;
    const beforeUid = event.data?.before.data()?.uid;
    const targetUid = afterUid || beforeUid;
    if (!targetUid)
        return;
    try {
        await rebuildCustomClaimsForUser(targetUid);
    }
    catch (err) {
        console.error('Failed syncing sales_role custom claims for member:', targetUid, err);
    }
});
exports.syncMyCustomClaims = (0, https_1.onCall)(cors_1.CALLABLE_CORS_OPTIONS, async (request) => {
    if (!request.auth?.uid) {
        throw new https_1.HttpsError('unauthenticated', 'Must be signed in.');
    }
    return rebuildCustomClaimsForUser(request.auth.uid);
});
/**
 * Idempotent Transactional Payment Approval:
 * Prevents duplicate concurrent approvals from double-extending expiry dates.
 */
exports.approvePlatformPayment = (0, https_1.onCall)(cors_1.CALLABLE_CORS_OPTIONS, async (request) => {
    await assertSuperAdmin(request.auth?.uid, request.auth?.token?.email, request.auth?.token?.email_verified, request.auth?.token);
    const paymentId = String(request.data?.paymentId || '').trim();
    if (!paymentId)
        throw new https_1.HttpsError('invalid-argument', 'paymentId is required.');
    const paymentRef = db.collection('platform_payments').doc(paymentId);
    const now = new Date();
    const nowIso = now.toISOString();
    const result = await db.runTransaction(async (tx) => {
        const paySnap = await tx.get(paymentRef);
        if (!paySnap.exists) {
            throw new https_1.HttpsError('not-found', 'Payment record not found.');
        }
        const payment = paySnap.data();
        if (payment.status !== 'pending') {
            throw new https_1.HttpsError('failed-precondition', `Payment ${paymentId} has already been processed (${payment.status}).`);
        }
        const shopRef = db.collection('shops').doc(payment.shopId);
        const shopPublicRef = db.collection('shops_public').doc(payment.shopId);
        const [shopSnap, shopPublicSnap, planSnap] = await Promise.all([
            tx.get(shopRef),
            tx.get(shopPublicRef),
            tx.get(db.collection('platform_plans').doc(payment.planId)),
        ]);
        if (!shopSnap.exists) {
            throw new https_1.HttpsError('not-found', `Shop ${payment.shopId} not found.`);
        }
        const planData = planSnap.exists ? planSnap.data() : null;
        const cycleDays = payment.billingCycle === 'yearly' ? 365 : Number(planData?.durationDays || 30);
        const shopData = shopSnap.data();
        const existingPublic = shopPublicSnap.exists ? shopPublicSnap.data() : undefined;
        const currentSub = shopData.subscription || {};
        const currentExpiry = currentSub.expiryDate ? new Date(currentSub.expiryDate) : now;
        // Renewal on same plan extends from existing unexpired date; upgrade starts fresh or extends cleanly
        const isSamePlanActive = currentSub.planId === payment.planId &&
            currentSub.status === 'active' &&
            currentExpiry > now;
        const baseTime = isSamePlanActive ? currentExpiry.getTime() : now.getTime();
        const nextExpiryIso = new Date(baseTime + cycleDays * 86400000).toISOString();
        tx.update(paymentRef, {
            status: 'approved',
            reviewedBy: request.auth?.token?.email || 'Super Admin',
            reviewedAt: nowIso,
        });
        const wasTrial = Boolean(currentSub.isTrial || currentSub.status === 'trial' || currentSub.planId === 'free-trial');
        tx.update(shopRef, {
            status: 'active',
            shopStatus: 'active',
            subscriptionStatus: 'active',
            subscription: stripUndefinedFields({
                planId: payment.planId,
                planName: payment.planName,
                status: 'active',
                billingCycle: payment.billingCycle,
                pricePaid: Number(payment.amount || 0),
                startDate: isSamePlanActive && currentSub.startDate ? currentSub.startDate : nowIso,
                expiryDate: nextExpiryIso,
                isFreeOverride: false,
                isTrial: false,
                isTrialUsed: Boolean(wasTrial || currentSub.isTrialUsed),
                trialStartDate: currentSub.trialStartDate,
                trialEndDate: currentSub.trialEndDate,
                trialDurationDays: currentSub.trialDurationDays,
                convertedFromTrial: Boolean(wasTrial || currentSub.convertedFromTrial),
                convertedAt: wasTrial ? nowIso : currentSub.convertedAt,
                trialEndedReason: wasTrial ? 'converted' : currentSub.trialEndedReason,
            }),
            updatedAt: nowIso,
        });
        tx.set(shopPublicRef, toCleanShopPublic(payment.shopId, shopData, existingPublic, 'active', nowIso));
        const logId = `plog_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
        tx.set(db.collection('platform_activity_logs').doc(logId), {
            id: logId,
            actorId: request.auth?.uid,
            actorEmail: request.auth?.token?.email || 'Super Admin',
            action: 'Approved Payment',
            targetType: 'payment',
            targetId: paymentId,
            details: `Atomically approved Rs. ${payment.amount} for ${payment.shopName} (${payment.planName})`,
            createdAt: nowIso,
        });
        return { ok: true, shopId: payment.shopId, expiryDate: nextExpiryIso };
    });
    return result;
});
exports.rejectPlatformPayment = (0, https_1.onCall)(cors_1.CALLABLE_CORS_OPTIONS, async (request) => {
    await assertSuperAdmin(request.auth?.uid, request.auth?.token?.email, request.auth?.token?.email_verified, request.auth?.token);
    const paymentId = String(request.data?.paymentId || '').trim();
    const reason = String(request.data?.reason || 'Payment verification failed or TID invalid.').trim();
    if (!paymentId)
        throw new https_1.HttpsError('invalid-argument', 'paymentId is required.');
    const paymentRef = db.collection('platform_payments').doc(paymentId);
    const nowIso = new Date().toISOString();
    await db.runTransaction(async (tx) => {
        const snap = await tx.get(paymentRef);
        if (!snap.exists)
            throw new https_1.HttpsError('not-found', 'Payment not found.');
        const paymentData = snap.data();
        if (paymentData.status !== 'pending') {
            throw new https_1.HttpsError('failed-precondition', 'Payment was already processed.');
        }
        tx.update(paymentRef, {
            status: 'rejected',
            rejectionReason: reason,
            reviewedBy: request.auth?.token?.email || 'Super Admin',
            reviewedAt: nowIso,
        });
        const logId = `plog_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
        tx.set(db.collection('platform_activity_logs').doc(logId), {
            id: logId,
            actorId: request.auth?.uid || 'super_admin',
            actorEmail: request.auth?.token?.email || 'Super Admin',
            action: 'Rejected Payment',
            targetType: 'payment',
            targetId: paymentId,
            details: `Rejected Rs. ${paymentData.amount || 0} for ${paymentData.shopName || paymentData.shopId}: ${reason}`,
            createdAt: nowIso,
        });
    });
    return { ok: true };
});
exports.updateShopStatusAdmin = (0, https_1.onCall)(cors_1.CALLABLE_CORS_OPTIONS, async (request) => {
    await assertSuperAdmin(request.auth?.uid, request.auth?.token?.email, request.auth?.token?.email_verified, request.auth?.token);
    const shopId = String(request.data?.shopId || '').trim();
    const status = String(request.data?.status || '').trim();
    if (!shopId || !['active', 'inactive', 'suspended'].includes(status)) {
        throw new https_1.HttpsError('invalid-argument', 'Valid shopId and status required.');
    }
    const [shopSnap, pubSnap] = await Promise.all([
        db.collection('shops').doc(shopId).get(),
        db.collection('shops_public').doc(shopId).get(),
    ]);
    if (!shopSnap.exists) {
        throw new https_1.HttpsError('not-found', `Shop ${shopId} not found.`);
    }
    const nowIso = new Date().toISOString();
    const batch = db.batch();
    batch.update(db.collection('shops').doc(shopId), { status, shopStatus: status, updatedAt: nowIso });
    batch.set(db.collection('shops_public').doc(shopId), toCleanShopPublic(shopId, shopSnap.data(), pubSnap.exists ? pubSnap.data() : undefined, status, nowIso));
    await batch.commit();
    return { ok: true, status };
});
exports.assignShopSubscriptionAdmin = (0, https_1.onCall)(cors_1.CALLABLE_CORS_OPTIONS, async (request) => {
    await assertSuperAdmin(request.auth?.uid, request.auth?.token?.email, request.auth?.token?.email_verified, request.auth?.token);
    const { shopId, planId, billingCycle, durationDays, isFreeOverride, status, pricePaid } = request.data || {};
    if (!shopId || !planId) {
        throw new https_1.HttpsError('invalid-argument', 'shopId and planId are required.');
    }
    const cleanShopId = String(shopId).trim();
    const [planSnap, shopSnap, pubSnap] = await Promise.all([
        db.collection('platform_plans').doc(String(planId)).get(),
        db.collection('shops').doc(cleanShopId).get(),
        db.collection('shops_public').doc(cleanShopId).get(),
    ]);
    if (!planSnap.exists)
        throw new https_1.HttpsError('not-found', 'Plan not found.');
    if (!shopSnap.exists)
        throw new https_1.HttpsError('not-found', `Shop ${cleanShopId} not found.`);
    const plan = planSnap.data();
    const days = Number(durationDays) || (billingCycle === 'yearly' ? 365 : Number(plan.durationDays || 30));
    const now = new Date();
    const nowIso = now.toISOString();
    const expiryIso = new Date(now.getTime() + days * 86400000).toISOString();
    const isTrialAssign = status === 'trial' || plan.id === 'free-trial';
    const resolvedSubStatus = status || (plan.id === 'free-starter' ? 'free' : 'active');
    const batch = db.batch();
    batch.update(db.collection('shops').doc(cleanShopId), {
        status: 'active',
        shopStatus: 'active',
        subscriptionStatus: resolvedSubStatus,
        subscription: stripUndefinedFields({
            planId: plan.id,
            planName: plan.name,
            status: resolvedSubStatus,
            billingCycle: billingCycle || 'monthly',
            pricePaid: isFreeOverride || isTrialAssign ? 0 : Number(pricePaid ?? (billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice)),
            startDate: nowIso,
            expiryDate: expiryIso,
            isFreeOverride: Boolean(isFreeOverride),
            isTrial: isTrialAssign,
            trialStartDate: isTrialAssign ? nowIso : undefined,
            trialEndDate: isTrialAssign ? expiryIso : undefined,
            trialDurationDays: isTrialAssign ? days : undefined,
            isTrialUsed: isTrialAssign ? true : shopSnap.data()?.subscription?.isTrialUsed,
        }),
        updatedAt: nowIso,
    });
    batch.set(db.collection('shops_public').doc(cleanShopId), toCleanShopPublic(cleanShopId, shopSnap.data(), pubSnap.exists ? pubSnap.data() : undefined, 'active', nowIso));
    await batch.commit();
    return { ok: true, expiryDate: expiryIso };
});
exports.manageShopTrialAdmin = (0, https_1.onCall)(cors_1.CALLABLE_CORS_OPTIONS, async (request) => {
    await assertSuperAdmin(request.auth?.uid, request.auth?.token?.email, request.auth?.token?.email_verified, request.auth?.token);
    const shopId = String(request.data?.shopId || '').trim();
    const action = String(request.data?.action || '').trim();
    const days = Math.max(1, Math.min(90, Number(request.data?.days || 14)));
    const allowOverrideDuplicateCnic = Boolean(request.data?.allowOverrideDuplicateCnic);
    if (!shopId || !['extend', 'activate', 'terminate'].includes(action)) {
        throw new https_1.HttpsError('invalid-argument', 'Valid shopId and action (extend | activate | terminate) are required.');
    }
    const now = new Date();
    const nowIso = now.toISOString();
    const shopRef = db.collection('shops').doc(shopId);
    return db.runTransaction(async (tx) => {
        const [shopSnap, pubSnap, settingsSnap, trialPlanSnap] = await Promise.all([
            tx.get(shopRef),
            tx.get(db.collection('shops_public').doc(shopId)),
            tx.get(db.collection('platform_settings').doc('general')),
            tx.get(db.collection('platform_plans').doc('free-trial')),
        ]);
        if (!shopSnap.exists) {
            throw new https_1.HttpsError('not-found', `Shop ${shopId} not found.`);
        }
        const shopData = shopSnap.data();
        const currentSub = shopData.subscription || {};
        const cnicHash = String(shopData.cnicHash || '').trim();
        const cnicRef = cnicHash ? db.collection('cnic_registry').doc(cnicHash) : null;
        const cnicSnap = cnicRef ? await tx.get(cnicRef) : null;
        let nextSubscription = { ...currentSub };
        let logAction = '';
        let logDetails = '';
        if (action === 'activate') {
            if (cnicSnap?.exists && cnicSnap.data()?.freeTrialUsed === true && !allowOverrideDuplicateCnic) {
                throw new https_1.HttpsError('failed-precondition', 'This CNIC has already claimed its one-time Free Trial. Enable admin override if you intentionally want to grant another trial.');
            }
            const trialCfg = settingsSnap.exists ? settingsSnap.data()?.freeTrialConfig || {} : {};
            const trialDays = Math.max(1, Math.min(90, Number(request.data?.days || trialCfg.durationDays || 14)));
            const trialEndIso = new Date(now.getTime() + trialDays * 86400000).toISOString();
            const trialPlanName = trialPlanSnap.exists ? String(trialPlanSnap.data()?.name || `${trialDays}-Day Free Trial`) : `${trialDays}-Day Free Trial`;
            nextSubscription = stripUndefinedFields({
                planId: 'free-trial',
                planName: trialPlanName,
                status: 'trial',
                billingCycle: 'monthly',
                pricePaid: 0,
                startDate: nowIso,
                expiryDate: trialEndIso,
                autoRenew: false,
                isTrial: true,
                trialStartDate: nowIso,
                trialEndDate: trialEndIso,
                trialDurationDays: trialDays,
                isTrialUsed: true,
                convertedFromTrial: false,
                trialRemindersSent: {},
            });
            if (cnicRef && cnicSnap?.exists) {
                tx.set(cnicRef, {
                    freeTrialUsed: true,
                    freeTrialUsedAt: cnicSnap.data()?.freeTrialUsedAt || nowIso,
                    freeTrialShopId: cnicSnap.data()?.freeTrialShopId || shopId,
                    updatedAt: nowIso,
                }, { merge: true });
            }
            logAction = 'Activated Shop Free Trial';
            logDetails = `Activated ${trialDays}-day Free Trial for ${shopData.name || shopId} until ${trialEndIso}`;
        }
        else if (action === 'extend') {
            const currentExpiryMs = Date.parse(String(currentSub.trialEndDate || currentSub.expiryDate || ''));
            const baseMs = Number.isFinite(currentExpiryMs) && currentExpiryMs > now.getTime() ? currentExpiryMs : now.getTime();
            const nextExpiryIso = new Date(baseMs + days * 86400000).toISOString();
            const nextDuration = Math.max(days, Math.ceil((new Date(nextExpiryIso).getTime() - (Date.parse(String(currentSub.trialStartDate || currentSub.startDate || nowIso)) || now.getTime())) / 86400000));
            nextSubscription = stripUndefinedFields({
                ...currentSub,
                planId: 'free-trial',
                planName: currentSub.planName || 'Free Trial',
                status: 'trial',
                isTrial: true,
                isTrialUsed: true,
                trialStartDate: currentSub.trialStartDate || currentSub.startDate || nowIso,
                trialEndDate: nextExpiryIso,
                expiryDate: nextExpiryIso,
                trialDurationDays: nextDuration,
            });
            logAction = 'Extended Shop Free Trial';
            logDetails = `Extended Free Trial for ${shopData.name || shopId} by +${days} day(s) until ${nextExpiryIso}`;
        }
        else {
            nextSubscription = stripUndefinedFields({
                ...currentSub,
                status: 'expired',
                expiryDate: nowIso,
                trialEndDate: nowIso,
                trialEndedReason: 'admin_terminated',
                isTrial: Boolean(currentSub.isTrial || currentSub.planId === 'free-trial'),
                isTrialUsed: true,
            });
            logAction = 'Terminated Shop Free Trial';
            logDetails = `Terminated Free Trial early for ${shopData.name || shopId}`;
        }
        tx.update(shopRef, {
            status: 'active',
            shopStatus: 'active',
            subscriptionStatus: nextSubscription.status,
            subscription: nextSubscription,
            updatedAt: nowIso,
        });
        if (pubSnap.exists) {
            tx.set(db.collection('shops_public').doc(shopId), toCleanShopPublic(shopId, shopData, pubSnap.data(), 'active', nowIso));
        }
        const logId = `plog_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
        tx.set(db.collection('platform_activity_logs').doc(logId), {
            id: logId,
            actorId: request.auth?.uid || 'super_admin',
            actorEmail: request.auth?.token?.email || 'Super Admin',
            action: logAction,
            targetType: 'shop',
            targetId: shopId,
            details: logDetails,
            createdAt: nowIso,
        });
        return { ok: true, subscription: nextSubscription };
    });
});
exports.registerShopWithCnic = (0, https_1.onCall)((0, cors_1.withCallableCors)({ secrets: [cnicHmacSecret] }), async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
        throw new https_1.HttpsError('unauthenticated', 'Please sign in before registering a shop.');
    }
    const data = (request.data || {});
    const shopName = String(data.shopName || '').trim();
    const rawSlug = String(data.shopSlug || '').trim();
    const ownerName = String(data.ownerName || '').trim();
    const ownerEmail = String(data.ownerEmail || request.auth?.token?.email || '').trim().toLowerCase();
    const ownerPhone = String(data.ownerPhone || '').trim();
    const city = String(data.city || '').trim();
    const address = String(data.address || '').trim();
    const businessType = ALLOWED_BUSINESS_TYPES.has(String(data.businessType || ''))
        ? String(data.businessType)
        : 'general_store';
    const isServiceIndustry = [
        'gym',
        'clinic',
        'carwash',
        'car_dealer',
        'barber_shop',
        'service_provider',
        'repair_service',
        'mobile_repair',
    ].includes(businessType);
    const normalizedCnic = normalizeCnicServer(data.cnic);
    if (!isValidCnicServer(normalizedCnic)) {
        throw new https_1.HttpsError('invalid-argument', 'Please enter a valid 13-digit Pakistani CNIC (XXXXX-XXXXXXX-X).');
    }
    if (!shopName || !ownerName || !ownerEmail || !ownerPhone || !city || !address) {
        throw new https_1.HttpsError('invalid-argument', 'Shop name, owner details, city, address, and CNIC are all required.');
    }
    const cleanSlug = rawSlug
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 50);
    if (cleanSlug.length < 3 || !/^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/.test(cleanSlug) || RESERVED_SLUGS.has(cleanSlug)) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid or reserved shop URL slug.');
    }
    const hmacKey = computeCnicHmacServer(normalizedCnic);
    const cnicMasked = maskCnicServer(normalizedCnic);
    const cnicLast4 = normalizedCnic.slice(-4);
    const shopId = cleanSlug;
    // Enforce CNIC audit rule on legacy owners who have an existing shop missing CNIC
    const ownedSnap = await db.collection('shops').where('ownerId', '==', uid).get();
    const hasPendingAuditShop = ownedSnap.docs.some((docSnap) => {
        const s = docSnap.data() || {};
        return !s.cnicHash && s.cnicStatus !== 'released';
    });
    if (hasPendingAuditShop) {
        throw new https_1.HttpsError('failed-precondition', CNIC_AUDIT_BLOCK_MESSAGE);
    }
    const ownerAlreadyUsedTrial = ownedSnap.docs.some((docSnap) => {
        const sub = docSnap.data()?.subscription || {};
        return Boolean(sub.isTrialUsed || sub.isTrial || sub.planId === 'free-trial');
    });
    const now = new Date();
    const nowIso = now.toISOString();
    const cnicRef = db.collection('cnic_registry').doc(hmacKey);
    const slugRef = db.collection('shop_slugs').doc(cleanSlug);
    const shopRef = db.collection('shops').doc(shopId);
    const shopPubRef = db.collection('shops_public').doc(shopId);
    const planRef = db.collection('platform_plans').doc('free-starter');
    const trialPlanRef = db.collection('platform_plans').doc('free-trial');
    const settingsRef = db.collection('platform_settings').doc('general');
    const newShop = await db.runTransaction(async (tx) => {
        const [cnicSnap, slugSnap, existingShopSnap, planSnap, trialPlanSnap, settingsSnap] = await Promise.all([
            tx.get(cnicRef),
            tx.get(slugRef),
            tx.get(shopRef),
            tx.get(planRef),
            tx.get(trialPlanRef),
            tx.get(settingsRef),
        ]);
        if (cnicSnap.exists && cnicSnap.data()?.status !== 'released') {
            throw new https_1.HttpsError('already-exists', DUPLICATE_CNIC_ERROR_MESSAGE);
        }
        if (slugSnap.exists || existingShopSnap.exists) {
            throw new https_1.HttpsError('already-exists', 'This shop URL slug is already taken.');
        }
        const planData = planSnap.exists ? planSnap.data() : null;
        const trialPlanData = trialPlanSnap.exists ? trialPlanSnap.data() : null;
        const freeTrialCfg = settingsSnap.exists ? settingsSnap.data()?.freeTrialConfig || {} : {};
        const cnicTrialUsed = Boolean(cnicSnap.exists && cnicSnap.data()?.freeTrialUsed === true);
        const trialEnabled = freeTrialCfg.enabled !== false;
        const trialAutoActivate = freeTrialCfg.autoActivateOnSignup !== false;
        const eligibleForFreeTrial = trialEnabled && trialAutoActivate && !cnicTrialUsed && !ownerAlreadyUsedTrial;
        const trialDurationDays = Math.max(1, Math.min(90, Number(freeTrialCfg.durationDays) || Number(trialPlanData?.durationDays) || 14));
        const trialExpiryIso = new Date(now.getTime() + trialDurationDays * 86400000).toISOString();
        const freeExpiryIso = new Date(now.getTime() + (Number(planData?.durationDays) || 36500) * 86400000).toISOString();
        const subscriptionPayload = eligibleForFreeTrial
            ? {
                planId: 'free-trial',
                planName: trialPlanData?.name || `${trialDurationDays}-Day Free Trial`,
                status: 'trial',
                billingCycle: 'monthly',
                pricePaid: 0,
                startDate: nowIso,
                expiryDate: trialExpiryIso,
                autoRenew: false,
                isTrial: true,
                trialStartDate: nowIso,
                trialEndDate: trialExpiryIso,
                trialDurationDays,
                isTrialUsed: true,
                convertedFromTrial: false,
                trialRemindersSent: {},
            }
            : {
                planId: planData?.id || 'free-starter',
                planName: planData?.name || 'Free Plan',
                status: 'free',
                billingCycle: 'monthly',
                pricePaid: 0,
                startDate: nowIso,
                expiryDate: freeExpiryIso,
                autoRenew: false,
                isTrial: false,
                isTrialUsed: cnicTrialUsed || ownerAlreadyUsedTrial,
            };
        const shopDoc = {
            id: shopId,
            shopId,
            slug: cleanSlug,
            name: shopName,
            businessType,
            ownerId: uid,
            ownerUid: uid,
            merchantUid: uid,
            ownerName,
            ownerEmail,
            merchantEmail: ownerEmail,
            ownerPhone,
            city,
            address,
            logoUrl: '',
            status: 'active',
            shopStatus: 'active',
            subscriptionStatus: subscriptionPayload.status,
            assignmentStatus: 'assigned',
            cnicMasked,
            cnicLast4,
            cnicHash: hmacKey,
            cnicVerified: true,
            cnicStatus: 'verified',
            cnicUpdatedAt: nowIso,
            subscription: subscriptionPayload,
            usage: {
                productsCount: 0,
                ordersCount: 0,
                storageBytes: 0,
                staffCount: 1,
            },
            theme: {
                primaryColor: '#065f46',
                accentColor: '#d97706',
                heroTitle: `Welcome to ${shopName}`,
                heroSubtitle: 'Authentic curated essentials delivered across Pakistan with Cash on Delivery & Self-Pickup.',
                showTestimonials: true,
                showBuyingGuide: Boolean(eligibleForFreeTrial
                    ? trialPlanData?.features?.buyingGuide
                    : planData?.features?.buyingGuide),
            },
            onboardingChecklist: {
                accountCreated: true,
                logoUploaded: false,
                paymentConfigured: false,
                firstProductAdded: false,
            },
            lastActivityAt: nowIso,
            merchantLastLoginAt: nowIso,
            activatedAt: nowIso,
            createdAt: nowIso,
            updatedAt: nowIso,
        };
        tx.set(cnicRef, stripUndefinedFields({
            hmacKey,
            ownerId: uid,
            shopId,
            shopName,
            cnicMasked,
            cnicLast4,
            status: 'active',
            freeTrialUsed: eligibleForFreeTrial || cnicTrialUsed,
            freeTrialUsedAt: eligibleForFreeTrial ? nowIso : cnicSnap.data()?.freeTrialUsedAt,
            freeTrialShopId: eligibleForFreeTrial ? shopId : cnicSnap.data()?.freeTrialShopId,
            createdAt: cnicSnap.exists ? cnicSnap.data()?.createdAt || nowIso : nowIso,
            updatedAt: nowIso,
        }));
        tx.set(slugRef, {
            slug: cleanSlug,
            shopId,
            ownerId: uid,
            name: shopName,
            createdAt: nowIso,
        });
        tx.set(shopRef, shopDoc);
        tx.set(shopPubRef, toCleanShopPublic(shopId, shopDoc, undefined, 'active', nowIso));
        tx.set(shopRef.collection('staff').doc(uid), {
            uid,
            email: ownerEmail,
            name: ownerName,
            role: 'shop_owner',
            permissions: ALL_OWNER_PERMISSIONS,
            status: 'active',
            createdAt: nowIso,
        });
        tx.set(db.collection('shopMembers').doc(`${shopId}_${uid}`), {
            id: `${shopId}_${uid}`,
            shopId,
            shopName,
            shopSlug: cleanSlug,
            uid,
            email: ownerEmail,
            name: ownerName,
            role: 'shop_owner',
            permissions: ALL_OWNER_PERMISSIONS,
            status: 'active',
            joinedAt: nowIso,
            updatedAt: nowIso,
        });
        if (eligibleForFreeTrial) {
            const trialNotifId = `trial_welcome_${shopId}`;
            tx.set(shopRef.collection('notifications').doc(trialNotifId), {
                id: trialNotifId,
                title: `${trialDurationDays}-Day Free Trial Activated`,
                message: `Welcome to SB Khush! Your ${trialDurationDays}-day Free Trial (PKR 0) is active until ${trialExpiryIso.slice(0, 10)}.`,
                type: 'system',
                isRead: false,
                link: '/dashboard/subscription',
                createdAt: nowIso,
            });
        }
        tx.set(db.collection('users').doc(uid).collection('shopMemberships').doc(shopId), {
            shopId,
            shopName,
            shopSlug: cleanSlug,
            role: 'shop_owner',
            joinedAt: nowIso,
        });
        tx.set(shopRef.collection('settings').doc('public'), {
            siteName: shopName,
            logoUrl: '',
            primaryColor: '#065f46',
            accentColor: '#d97706',
            announcement: isServiceIndustry
                ? `Welcome to ${shopName} — Book online or reach us on WhatsApp.`
                : 'Welcome to our online store — Cash on Delivery, EasyPaisa, JazzCash & Store Pickup available.',
            contactPhone: ownerPhone,
            whatsappNumber: ownerPhone,
            contactEmail: ownerEmail,
            address: `${address}, ${city}`,
            city,
            shippingFee: 200,
            freeShippingThreshold: 3500,
            currency: 'PKR',
            currencySymbol: 'Rs.',
            codEnabled: true,
            easypaisaDetails: { enabled: false, accountTitle: '', accountNumber: '' },
            jazzcashDetails: { enabled: false, accountTitle: '', accountNumber: '' },
            bankDetails: { enabled: false, bankName: '', accountTitle: shopName, accountNumber: '', iban: '' },
            selfPickupDetails: {
                enabled: false,
                title: `${shopName} Outlet (${city})`,
                address,
                city,
                timings: 'Mon – Sat: 11:00 AM – 9:00 PM',
                contactPhone: ownerPhone,
                preparationTime: '30–45 mins',
                requireAdvancePayment: false,
                cashOnPickupEnabled: true,
                advanceDays: 5,
            },
            aboutUs: `${shopName} delivers curated everyday essentials in ${city} and across Pakistan with Cash on Delivery, digital wallets, and store pickup.`,
            socialLinks: {},
            updatedAt: nowIso,
        });
        tx.set(shopRef.collection('settings').doc('private'), {
            bankDetails: { enabled: false, bankName: '', accountTitle: shopName, accountNumber: '', iban: '' },
            easypaisaDetails: { enabled: false, accountTitle: shopName, accountNumber: ownerPhone },
            jazzcashDetails: { enabled: false, accountTitle: shopName, accountNumber: ownerPhone },
            ownerBillingEmail: ownerEmail,
            ownerPrivatePhone: ownerPhone,
            updatedAt: nowIso,
        });
        for (const cat of getDefaultCategoriesForBusinessTypeServer(businessType)) {
            const catId = `cat_${cat.slug}`;
            tx.set(shopRef.collection('categories').doc(catId), {
                ...cat,
                id: catId,
                shopId,
            });
        }
        const logId = `plog_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
        tx.set(db.collection('platform_activity_logs').doc(logId), {
            id: logId,
            actorId: uid,
            actorEmail: ownerEmail,
            action: 'Registered Shop (CNIC Verified)',
            targetType: 'shop',
            targetId: shopId,
            details: `Registered ${shopName} in ${city} with CNIC ${cnicMasked}`,
            createdAt: nowIso,
        });
        return shopDoc;
    });
    await rebuildCustomClaimsForUser(uid).catch((e) => console.warn('Claim rebuild after register note:', e));
    return { shop: newShop };
});
// ====================================================
// SUPER ADMIN USER LOOKUP, ASSIGNED SHOP CREATION, TRANSFER & INVITATIONS
// ====================================================
exports.lookupUserByEmailAdmin = (0, https_1.onCall)(cors_1.CALLABLE_CORS_OPTIONS, async (request) => {
    await assertSuperAdmin(request.auth?.uid, request.auth?.token?.email, request.auth?.token?.email_verified, request.auth?.token);
    const emailLower = String(request.data?.email || '').trim().toLowerCase();
    if (!emailLower || !emailLower.includes('@')) {
        throw new https_1.HttpsError('invalid-argument', 'Valid email address is required.');
    }
    try {
        const userRecord = await auth.getUserByEmail(emailLower);
        const userSnap = await db.collection('users').doc(userRecord.uid).get();
        const userData = userSnap.exists ? userSnap.data() : undefined;
        return {
            exists: true,
            uid: userRecord.uid,
            email: String(userRecord.email || emailLower).trim().toLowerCase(),
            displayName: userRecord.displayName || userData?.displayName || '',
            emailVerified: Boolean(userRecord.emailVerified),
            disabled: Boolean(userRecord.disabled),
            role: userData?.role || 'customer',
        };
    }
    catch (err) {
        if (err?.code === 'auth/user-not-found') {
            const usersSnap = await db.collection('users').where('emailLower', '==', emailLower).limit(1).get();
            if (!usersSnap.empty) {
                const uData = usersSnap.docs[0].data();
                return {
                    exists: true,
                    uid: usersSnap.docs[0].id,
                    email: emailLower,
                    displayName: uData?.displayName || '',
                    emailVerified: Boolean(uData?.emailVerified),
                    disabled: Boolean(uData?.isBlocked),
                    role: uData?.role || 'customer',
                };
            }
            return {
                exists: false,
                uid: null,
                email: emailLower,
                displayName: '',
                emailVerified: false,
                disabled: false,
            };
        }
        throw err;
    }
});
exports.createShopAndAssignMerchantAdmin = (0, https_1.onCall)((0, cors_1.withCallableCors)({ secrets: [cnicHmacSecret] }), async (request) => {
    await assertSuperAdmin(request.auth?.uid, request.auth?.token?.email, request.auth?.token?.email_verified, request.auth?.token);
    const data = (request.data || {});
    const shopName = String(data.shopName || '').trim();
    const rawSlug = String(data.shopSlug || shopName).trim();
    const ownerName = String(data.ownerName || data.merchantName || '').trim();
    const merchantEmail = String(data.merchantEmail || data.ownerEmail || '').trim().toLowerCase();
    const ownerPhone = String(data.ownerPhone || '').trim();
    const city = String(data.city || 'Lahore').trim();
    const address = String(data.address || '').trim();
    const businessType = ALLOWED_BUSINESS_TYPES.has(String(data.businessType || ''))
        ? String(data.businessType)
        : 'general_store';
    const isServiceIndustry = ['gym', 'clinic', 'carwash', 'car_dealer', 'barber_shop'].includes(businessType);
    const requestedPlanId = String(data.planId || 'free-trial').trim();
    const trialDaysOverride = Number(data.trialDays || 14);
    const explicitTargetUid = String(data.targetUid || '').trim();
    if (!shopName || !merchantEmail || !merchantEmail.includes('@')) {
        throw new https_1.HttpsError('invalid-argument', 'Shop name and valid merchant login email are required.');
    }
    const cleanSlug = resolveCleanSlug(rawSlug, rawSlug);
    const shopId = cleanSlug;
    const now = new Date();
    const nowIso = now.toISOString();
    // Resolve Auth UID by email (or explicit UID)
    let resolvedUid = explicitTargetUid;
    let resolvedDisplayName = ownerName;
    if (!resolvedUid) {
        try {
            const authUser = await auth.getUserByEmail(merchantEmail);
            resolvedUid = authUser.uid;
            if (!resolvedDisplayName)
                resolvedDisplayName = authUser.displayName || '';
        }
        catch (err) {
            if (err?.code !== 'auth/user-not-found')
                throw err;
            const usersSnap = await db.collection('users').where('emailLower', '==', merchantEmail).limit(1).get();
            if (!usersSnap.empty) {
                resolvedUid = usersSnap.docs[0].id;
                if (!resolvedDisplayName)
                    resolvedDisplayName = usersSnap.docs[0].data()?.displayName || '';
            }
        }
    }
    if (!resolvedDisplayName) {
        resolvedDisplayName = merchantEmail.split('@')[0];
    }
    const normalizedCnic = data.cnic ? normalizeCnicServer(data.cnic) : '';
    let hmacKey = '';
    let cnicMasked = '';
    let cnicLast4 = '';
    if (normalizedCnic) {
        if (!isValidCnicServer(normalizedCnic)) {
            throw new https_1.HttpsError('invalid-argument', 'Please enter a valid 13-digit Pakistani CNIC.');
        }
        hmacKey = computeCnicHmacServer(normalizedCnic);
        cnicMasked = maskCnicServer(normalizedCnic);
        cnicLast4 = normalizedCnic.slice(-4);
    }
    const slugRef = db.collection('shop_slugs').doc(cleanSlug);
    const shopRef = db.collection('shops').doc(shopId);
    const shopPubRef = db.collection('shops_public').doc(shopId);
    const planRef = db.collection('platform_plans').doc(requestedPlanId);
    const settingsRef = db.collection('platform_settings').doc('general');
    const cnicRef = hmacKey ? db.collection('cnic_registry').doc(hmacKey) : null;
    const assignmentStatus = resolvedUid
        ? 'assigned'
        : 'pending_merchant_activation';
    const inviteId = `minv_${shopId}_${crypto.randomBytes(4).toString('hex')}`;
    const result = await db.runTransaction(async (tx) => {
        const [slugSnap, shopSnap, planSnap, settingsSnap, cnicSnap] = await Promise.all([
            tx.get(slugRef),
            tx.get(shopRef),
            tx.get(planRef),
            tx.get(settingsRef),
            cnicRef ? tx.get(cnicRef) : Promise.resolve(null),
        ]);
        if (slugSnap.exists || shopSnap.exists) {
            throw new https_1.HttpsError('already-exists', `Shop URL slug "${cleanSlug}" is already taken.`);
        }
        if (cnicSnap && cnicSnap.exists && cnicSnap.data()?.status !== 'released') {
            throw new https_1.HttpsError('already-exists', DUPLICATE_CNIC_ERROR_MESSAGE);
        }
        const planData = planSnap.exists ? planSnap.data() : null;
        const freeTrialCfg = settingsSnap.exists ? settingsSnap.data()?.freeTrialConfig || {} : {};
        const isTrial = requestedPlanId === 'free-trial';
        const durationDays = isTrial
            ? Math.max(1, Math.min(90, trialDaysOverride || Number(freeTrialCfg.durationDays) || 14))
            : Number(planData?.durationDays || (requestedPlanId === 'free-starter' ? 36500 : 30));
        const expiryIso = new Date(now.getTime() + durationDays * 86400000).toISOString();
        const subStatus = isTrial ? 'trial' : requestedPlanId === 'free-starter' ? 'free' : 'active';
        const subscriptionPayload = stripUndefinedFields({
            planId: planData?.id || requestedPlanId,
            planName: planData?.name || (isTrial ? `${durationDays}-Day Free Trial` : 'Starter Plan'),
            status: subStatus,
            billingCycle: 'monthly',
            pricePaid: 0,
            startDate: nowIso,
            expiryDate: expiryIso,
            autoRenew: false,
            isFreeOverride: !isTrial && requestedPlanId !== 'free-starter',
            isTrial,
            trialStartDate: isTrial ? nowIso : undefined,
            trialEndDate: isTrial ? expiryIso : undefined,
            trialDurationDays: isTrial ? durationDays : undefined,
            isTrialUsed: isTrial,
        });
        const shopDoc = stripUndefinedFields({
            id: shopId,
            shopId,
            slug: cleanSlug,
            name: shopName,
            businessType,
            ownerId: resolvedUid || '',
            ownerUid: resolvedUid || '',
            merchantUid: resolvedUid || '',
            ownerName: resolvedDisplayName,
            ownerEmail: merchantEmail,
            merchantEmail,
            ownerPhone: ownerPhone || '',
            city,
            address: address || city,
            logoUrl: '',
            status: 'active',
            shopStatus: 'active',
            subscriptionStatus: subStatus,
            assignmentStatus,
            cnicMasked: cnicMasked || undefined,
            cnicLast4: cnicLast4 || undefined,
            cnicHash: hmacKey || undefined,
            cnicVerified: Boolean(hmacKey),
            cnicStatus: hmacKey ? 'verified' : 'pending_audit',
            cnicUpdatedAt: hmacKey ? nowIso : undefined,
            subscription: subscriptionPayload,
            usage: {
                productsCount: 0,
                ordersCount: 0,
                storageBytes: 0,
                staffCount: resolvedUid ? 1 : 0,
            },
            theme: {
                primaryColor: '#065f46',
                accentColor: '#d97706',
                heroTitle: `Welcome to ${shopName}`,
                heroSubtitle: 'Authentic curated essentials delivered across Pakistan with Cash on Delivery & Self-Pickup.',
                showTestimonials: true,
                showBuyingGuide: Boolean(planData?.features?.buyingGuide),
            },
            onboardingChecklist: {
                accountCreated: true,
                logoUploaded: false,
                paymentConfigured: false,
                firstProductAdded: false,
            },
            invitedAt: resolvedUid ? undefined : nowIso,
            activatedAt: resolvedUid ? nowIso : undefined,
            lastActivityAt: nowIso,
            createdAt: nowIso,
            updatedAt: nowIso,
        });
        if (cnicRef && hmacKey) {
            tx.set(cnicRef, {
                hmacKey,
                ownerId: resolvedUid || '',
                shopId,
                shopName,
                cnicMasked,
                cnicLast4,
                status: 'active',
                freeTrialUsed: isTrial,
                freeTrialUsedAt: isTrial ? nowIso : undefined,
                freeTrialShopId: isTrial ? shopId : undefined,
                createdAt: nowIso,
                updatedAt: nowIso,
            });
        }
        tx.set(slugRef, {
            slug: cleanSlug,
            shopId,
            ownerId: resolvedUid || '',
            name: shopName,
            createdAt: nowIso,
        });
        tx.set(shopRef, shopDoc);
        tx.set(shopPubRef, toCleanShopPublic(shopId, shopDoc, undefined, 'active', nowIso));
        if (resolvedUid) {
            tx.set(shopRef.collection('staff').doc(resolvedUid), {
                uid: resolvedUid,
                email: merchantEmail,
                name: resolvedDisplayName,
                role: 'shop_owner',
                permissions: ALL_OWNER_PERMISSIONS,
                status: 'active',
                createdAt: nowIso,
                updatedAt: nowIso,
            });
            tx.set(db.collection('shopMembers').doc(`${shopId}_${resolvedUid}`), {
                id: `${shopId}_${resolvedUid}`,
                shopId,
                shopName,
                shopSlug: cleanSlug,
                uid: resolvedUid,
                email: merchantEmail,
                name: resolvedDisplayName,
                role: 'shop_owner',
                permissions: ALL_OWNER_PERMISSIONS,
                status: 'active',
                joinedAt: nowIso,
                updatedAt: nowIso,
            });
            tx.set(db.collection('users').doc(resolvedUid).collection('shopMemberships').doc(shopId), {
                shopId,
                shopName,
                shopSlug: cleanSlug,
                role: 'shop_owner',
                joinedAt: nowIso,
            });
            tx.set(db.collection('users').doc(resolvedUid), {
                uid: resolvedUid,
                email: merchantEmail,
                emailLower: merchantEmail,
                displayName: resolvedDisplayName,
                role: 'shop_owner',
                updatedAt: nowIso,
            }, { merge: true });
        }
        else {
            tx.set(db.collection('merchantInvitations').doc(inviteId), {
                id: inviteId,
                shopId,
                shopName,
                shopSlug: cleanSlug,
                merchantEmail,
                merchantName: resolvedDisplayName,
                merchantPhone: ownerPhone || '',
                role: 'shop_owner',
                status: 'pending',
                invitedByUid: request.auth.uid,
                invitedByEmail: request.auth?.token?.email || SUPER_ADMIN_EMAIL,
                createdAt: nowIso,
                updatedAt: nowIso,
            });
        }
        tx.set(shopRef.collection('settings').doc('public'), {
            siteName: shopName,
            logoUrl: '',
            primaryColor: '#065f46',
            accentColor: '#d97706',
            announcement: isServiceIndustry
                ? `Welcome to ${shopName} — Book online or reach us on WhatsApp.`
                : 'Welcome to our online store — Cash on Delivery, EasyPaisa, JazzCash & Store Pickup available.',
            contactPhone: ownerPhone,
            whatsappNumber: ownerPhone,
            contactEmail: merchantEmail,
            address: `${address || city}, ${city}`,
            city,
            shippingFee: 200,
            freeShippingThreshold: 3500,
            currency: 'PKR',
            currencySymbol: 'Rs.',
            codEnabled: true,
            easypaisaDetails: { enabled: false, accountTitle: '', accountNumber: '' },
            jazzcashDetails: { enabled: false, accountTitle: '', accountNumber: '' },
            bankDetails: { enabled: false, bankName: '', accountTitle: shopName, accountNumber: '', iban: '' },
            selfPickupDetails: {
                enabled: false,
                title: `${shopName} Outlet (${city})`,
                address: address || city,
                city,
                timings: 'Mon – Sat: 11:00 AM – 9:00 PM',
                contactPhone: ownerPhone,
                preparationTime: '30–45 mins',
                requireAdvancePayment: false,
                cashOnPickupEnabled: true,
                advanceDays: 5,
            },
            aboutUs: `${shopName} serves customers in ${city} and across Pakistan.`,
            socialLinks: {},
            updatedAt: nowIso,
        });
        tx.set(shopRef.collection('settings').doc('private'), {
            bankDetails: { enabled: false, bankName: '', accountTitle: shopName, accountNumber: '', iban: '' },
            easypaisaDetails: { enabled: false, accountTitle: shopName, accountNumber: ownerPhone },
            jazzcashDetails: { enabled: false, accountTitle: shopName, accountNumber: ownerPhone },
            ownerBillingEmail: merchantEmail,
            ownerPrivatePhone: ownerPhone,
            updatedAt: nowIso,
        });
        for (const cat of getDefaultCategoriesForBusinessTypeServer(businessType)) {
            const catId = `cat_${cat.slug}`;
            tx.set(shopRef.collection('categories').doc(catId), {
                ...cat,
                id: catId,
                shopId,
            });
        }
        const logId = `plog_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
        tx.set(db.collection('platform_activity_logs').doc(logId), {
            id: logId,
            actorId: request.auth.uid,
            actorEmail: request.auth?.token?.email || SUPER_ADMIN_EMAIL,
            action: resolvedUid ? 'Created & Assigned Shop to Merchant' : 'Created Shop with Pending Merchant Invitation',
            targetType: 'shop',
            targetId: shopId,
            details: `Created "${shopName}" for ${merchantEmail} (${resolvedUid ? `UID ${resolvedUid}` : 'Pending Activation'})`,
            createdAt: nowIso,
        });
        return {
            shop: shopDoc,
            assignmentStatus,
            resolvedUid: resolvedUid || null,
            inviteId: resolvedUid ? null : inviteId,
        };
    });
    if (result.resolvedUid) {
        await rebuildCustomClaimsForUser(result.resolvedUid).catch((e) => console.warn('Claim rebuild after admin shop assign note:', e));
    }
    return result;
});
exports.assignOrTransferShopOwnerAdmin = (0, https_1.onCall)(cors_1.CALLABLE_CORS_OPTIONS, async (request) => {
    await assertSuperAdmin(request.auth?.uid, request.auth?.token?.email, request.auth?.token?.email_verified, request.auth?.token);
    const shopId = String(request.data?.shopId || '').trim();
    const targetEmail = String(request.data?.targetEmail || '').trim().toLowerCase();
    const explicitUid = String(request.data?.targetUid || '').trim();
    const ownerName = String(request.data?.ownerName || '').trim();
    const ownerPhone = String(request.data?.ownerPhone || '').trim();
    const removePreviousOwner = request.data?.removePreviousOwner !== false;
    if (!shopId || !targetEmail || !targetEmail.includes('@')) {
        throw new https_1.HttpsError('invalid-argument', 'shopId and valid targetEmail are required.');
    }
    let resolvedUid = explicitUid;
    let resolvedName = ownerName;
    if (!resolvedUid) {
        try {
            const authUser = await auth.getUserByEmail(targetEmail);
            resolvedUid = authUser.uid;
            if (!resolvedName)
                resolvedName = authUser.displayName || '';
        }
        catch (err) {
            if (err?.code !== 'auth/user-not-found')
                throw err;
            const usersSnap = await db.collection('users').where('emailLower', '==', targetEmail).limit(1).get();
            if (!usersSnap.empty) {
                resolvedUid = usersSnap.docs[0].id;
                if (!resolvedName)
                    resolvedName = usersSnap.docs[0].data()?.displayName || '';
            }
        }
    }
    if (!resolvedName)
        resolvedName = targetEmail.split('@')[0];
    const nowIso = new Date().toISOString();
    const shopRef = db.collection('shops').doc(shopId);
    const existingInvitesSnap = await db
        .collection('merchantInvitations')
        .where('shopId', '==', shopId)
        .where('status', '==', 'pending')
        .get();
    const existingOwnerMembersSnap = await db
        .collection('shopMembers')
        .where('shopId', '==', shopId)
        .where('role', '==', 'shop_owner')
        .get();
    const previousOwnerUids = new Set();
    const inviteId = `minv_${shopId}_${crypto.randomBytes(4).toString('hex')}`;
    await db.runTransaction(async (tx) => {
        const shopSnap = await tx.get(shopRef);
        if (!shopSnap.exists) {
            throw new https_1.HttpsError('not-found', `Shop ${shopId} not found.`);
        }
        const shopData = shopSnap.data();
        const prevUid = String(shopData.ownerUid || shopData.merchantUid || shopData.ownerId || '').trim();
        if (prevUid && prevUid !== resolvedUid) {
            previousOwnerUids.add(prevUid);
        }
        existingOwnerMembersSnap.forEach((docSnap) => {
            const u = String(docSnap.data()?.uid || '').trim();
            if (u && u !== resolvedUid)
                previousOwnerUids.add(u);
        });
        // Revoke stale pending invitations for this shop
        existingInvitesSnap.forEach((invDoc) => {
            tx.update(invDoc.ref, {
                status: 'revoked',
                revokedAt: nowIso,
                updatedAt: nowIso,
            });
        });
        if (removePreviousOwner) {
            for (const oldUid of previousOwnerUids) {
                tx.delete(shopRef.collection('staff').doc(oldUid));
                tx.delete(db.collection('shopMembers').doc(`${shopId}_${oldUid}`));
                tx.delete(db.collection('users').doc(oldUid).collection('shopMemberships').doc(shopId));
            }
        }
        if (resolvedUid) {
            tx.update(shopRef, stripUndefinedFields({
                ownerId: resolvedUid,
                ownerUid: resolvedUid,
                merchantUid: resolvedUid,
                ownerEmail: targetEmail,
                merchantEmail: targetEmail,
                ownerName: resolvedName,
                ownerPhone: ownerPhone || shopData.ownerPhone || '',
                assignmentStatus: 'assigned',
                activatedAt: nowIso,
                updatedAt: nowIso,
            }));
            if (shopData.slug) {
                tx.set(db.collection('shop_slugs').doc(shopData.slug), { ownerId: resolvedUid }, { merge: true });
            }
            tx.set(shopRef.collection('staff').doc(resolvedUid), {
                uid: resolvedUid,
                email: targetEmail,
                name: resolvedName,
                role: 'shop_owner',
                permissions: ALL_OWNER_PERMISSIONS,
                status: 'active',
                createdAt: nowIso,
                updatedAt: nowIso,
            });
            tx.set(db.collection('shopMembers').doc(`${shopId}_${resolvedUid}`), {
                id: `${shopId}_${resolvedUid}`,
                shopId,
                shopName: shopData.name || shopId,
                shopSlug: shopData.slug || shopId,
                uid: resolvedUid,
                email: targetEmail,
                name: resolvedName,
                role: 'shop_owner',
                permissions: ALL_OWNER_PERMISSIONS,
                status: 'active',
                joinedAt: nowIso,
                updatedAt: nowIso,
            });
            tx.set(db.collection('users').doc(resolvedUid).collection('shopMemberships').doc(shopId), {
                shopId,
                shopName: shopData.name || shopId,
                shopSlug: shopData.slug || shopId,
                role: 'shop_owner',
                joinedAt: nowIso,
            });
            tx.set(db.collection('users').doc(resolvedUid), {
                uid: resolvedUid,
                email: targetEmail,
                emailLower: targetEmail,
                displayName: resolvedName,
                role: 'shop_owner',
                updatedAt: nowIso,
            }, { merge: true });
        }
        else {
            tx.update(shopRef, stripUndefinedFields({
                ownerId: '',
                ownerUid: '',
                merchantUid: '',
                ownerEmail: targetEmail,
                merchantEmail: targetEmail,
                ownerName: resolvedName,
                ownerPhone: ownerPhone || shopData.ownerPhone || '',
                assignmentStatus: 'pending_merchant_activation',
                invitedAt: nowIso,
                updatedAt: nowIso,
            }));
            tx.set(db.collection('merchantInvitations').doc(inviteId), {
                id: inviteId,
                shopId,
                shopName: shopData.name || shopId,
                shopSlug: shopData.slug || shopId,
                merchantEmail: targetEmail,
                merchantName: resolvedName,
                merchantPhone: ownerPhone || shopData.ownerPhone || '',
                role: 'shop_owner',
                status: 'pending',
                invitedByUid: request.auth.uid,
                invitedByEmail: request.auth?.token?.email || SUPER_ADMIN_EMAIL,
                createdAt: nowIso,
                updatedAt: nowIso,
            });
        }
        const logId = `plog_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
        tx.set(db.collection('platform_activity_logs').doc(logId), {
            id: logId,
            actorId: request.auth.uid,
            actorEmail: request.auth?.token?.email || SUPER_ADMIN_EMAIL,
            action: resolvedUid ? 'Transferred Shop Ownership' : 'Assigned Shop to Pending Email',
            targetType: 'shop',
            targetId: shopId,
            details: `Assigned shop ${shopId} to ${targetEmail} (${resolvedUid ? `UID ${resolvedUid}` : 'Pending Activation'})`,
            createdAt: nowIso,
        });
    });
    const uidsToRebuild = new Set(previousOwnerUids);
    if (resolvedUid)
        uidsToRebuild.add(resolvedUid);
    await Promise.all(Array.from(uidsToRebuild).map((u) => rebuildCustomClaimsForUser(u).catch((err) => console.warn(`Claim rebuild (${u}):`, err))));
    return {
        ok: true,
        shopId,
        assignmentStatus: resolvedUid ? 'assigned' : 'pending_merchant_activation',
        ownerUid: resolvedUid || null,
        merchantEmail: targetEmail,
        inviteId: resolvedUid ? null : inviteId,
    };
});
exports.resendMerchantInvitationAdmin = (0, https_1.onCall)(cors_1.CALLABLE_CORS_OPTIONS, async (request) => {
    await assertSuperAdmin(request.auth?.uid, request.auth?.token?.email, request.auth?.token?.email_verified, request.auth?.token);
    const shopId = String(request.data?.shopId || '').trim();
    if (!shopId)
        throw new https_1.HttpsError('invalid-argument', 'shopId is required.');
    const nowIso = new Date().toISOString();
    const shopSnap = await db.collection('shops').doc(shopId).get();
    if (!shopSnap.exists)
        throw new https_1.HttpsError('not-found', `Shop ${shopId} not found.`);
    const shopData = shopSnap.data();
    const merchantEmail = String(shopData.merchantEmail || shopData.ownerEmail || '').trim().toLowerCase();
    if (!merchantEmail)
        throw new https_1.HttpsError('failed-precondition', 'Shop has no merchant email to invite.');
    const pendingSnap = await db
        .collection('merchantInvitations')
        .where('shopId', '==', shopId)
        .where('status', '==', 'pending')
        .get();
    if (!pendingSnap.empty) {
        const batch = db.batch();
        pendingSnap.docs.forEach((d) => batch.update(d.ref, { merchantEmail, updatedAt: nowIso }));
        await batch.commit();
        return { ok: true, inviteId: pendingSnap.docs[0].id, merchantEmail };
    }
    const inviteId = `minv_${shopId}_${crypto.randomBytes(4).toString('hex')}`;
    await db.collection('merchantInvitations').doc(inviteId).set({
        id: inviteId,
        shopId,
        shopName: shopData.name || shopId,
        shopSlug: shopData.slug || shopId,
        merchantEmail,
        merchantName: shopData.ownerName || merchantEmail.split('@')[0],
        merchantPhone: shopData.ownerPhone || '',
        role: 'shop_owner',
        status: 'pending',
        invitedByUid: request.auth.uid,
        invitedByEmail: request.auth?.token?.email || SUPER_ADMIN_EMAIL,
        createdAt: nowIso,
        updatedAt: nowIso,
    });
    await db.collection('shops').doc(shopId).update({
        assignmentStatus: 'pending_merchant_activation',
        invitedAt: nowIso,
        updatedAt: nowIso,
    });
    return { ok: true, inviteId, merchantEmail };
});
exports.revokeMerchantInvitationAdmin = (0, https_1.onCall)(cors_1.CALLABLE_CORS_OPTIONS, async (request) => {
    await assertSuperAdmin(request.auth?.uid, request.auth?.token?.email, request.auth?.token?.email_verified, request.auth?.token);
    const inviteId = String(request.data?.inviteId || '').trim();
    if (!inviteId)
        throw new https_1.HttpsError('invalid-argument', 'inviteId is required.');
    const nowIso = new Date().toISOString();
    const invRef = db.collection('merchantInvitations').doc(inviteId);
    const invSnap = await invRef.get();
    if (!invSnap.exists)
        throw new https_1.HttpsError('not-found', 'Invitation not found.');
    const invData = invSnap.data();
    const batch = db.batch();
    batch.update(invRef, {
        status: 'revoked',
        revokedAt: nowIso,
        updatedAt: nowIso,
    });
    if (invData.shopId) {
        const shopSnap = await db.collection('shops').doc(String(invData.shopId)).get();
        if (shopSnap.exists && shopSnap.data()?.assignmentStatus === 'pending_merchant_activation') {
            batch.update(shopSnap.ref, {
                assignmentStatus: 'unassigned',
                updatedAt: nowIso,
            });
        }
    }
    await batch.commit();
    return { ok: true };
});
exports.claimMerchantInvitation = (0, https_1.onCall)(cors_1.CALLABLE_CORS_OPTIONS, async (request) => {
    const uid = request.auth?.uid;
    const rawEmail = String(request.auth?.token?.email || '').trim();
    const email = rawEmail.toLowerCase();
    const emailVerified = Boolean(request.auth?.token?.email_verified);
    if (!uid || !email) {
        throw new https_1.HttpsError('unauthenticated', 'Please sign in first.');
    }
    if (!emailVerified) {
        throw new https_1.HttpsError('failed-precondition', 'Please verify your email address before activating shop ownership.');
    }
    const inviteId = String(request.data?.inviteId || '').trim();
    const pendingSnap = inviteId
        ? await db.collection('merchantInvitations').doc(inviteId).get()
        : null;
    const targetInvites = [];
    const seenInviteIds = new Set();
    if (pendingSnap) {
        if (!pendingSnap.exists)
            throw new https_1.HttpsError('not-found', 'Merchant invitation not found.');
        targetInvites.push(pendingSnap);
        seenInviteIds.add(pendingSnap.id);
    }
    else {
        const inviteQueries = [
            db.collection('merchantInvitations').where('merchantEmail', '==', email).where('status', '==', 'pending').get(),
        ];
        if (rawEmail && rawEmail !== email) {
            inviteQueries.push(db.collection('merchantInvitations').where('merchantEmail', '==', rawEmail).where('status', '==', 'pending').get());
        }
        const inviteSnaps = await Promise.all(inviteQueries);
        for (const qSnap of inviteSnaps) {
            qSnap.docs.forEach((d) => {
                if (!seenInviteIds.has(d.id)) {
                    seenInviteIds.add(d.id);
                    targetInvites.push(d);
                }
            });
        }
    }
    const nowIso = new Date().toISOString();
    const activatedShopIds = [];
    for (const invDoc of targetInvites) {
        const inv = invDoc.data();
        if (!inv || inv.status !== 'pending')
            continue;
        if (String(inv.merchantEmail || '').trim().toLowerCase() !== email) {
            throw new https_1.HttpsError('permission-denied', 'This invitation belongs to a different email address.');
        }
        const shopId = String(inv.shopId || '').trim();
        if (!shopId)
            continue;
        await db.runTransaction(async (tx) => {
            const shopRef = db.collection('shops').doc(shopId);
            const [freshInvSnap, shopSnap] = await Promise.all([tx.get(invDoc.ref), tx.get(shopRef)]);
            if (!freshInvSnap.exists || freshInvSnap.data()?.status !== 'pending')
                return;
            if (!shopSnap.exists)
                return;
            const shopData = shopSnap.data();
            const existingOwner = String(shopData.ownerUid || shopData.merchantUid || shopData.ownerId || '').trim();
            if (existingOwner && existingOwner !== uid) {
                throw new https_1.HttpsError('failed-precondition', 'This shop has already been assigned to another account.');
            }
            const displayName = String(request.auth?.token?.name || inv.merchantName || shopData.ownerName || email.split('@')[0]);
            tx.update(shopRef, {
                ownerId: uid,
                ownerUid: uid,
                merchantUid: uid,
                ownerName: displayName,
                ownerEmail: email,
                merchantEmail: email,
                assignmentStatus: 'assigned',
                activatedAt: nowIso,
                merchantLastLoginAt: nowIso,
                updatedAt: nowIso,
            });
            if (shopData.slug) {
                tx.set(db.collection('shop_slugs').doc(shopData.slug), { ownerId: uid }, { merge: true });
            }
            tx.set(shopRef.collection('staff').doc(uid), {
                uid,
                email,
                name: displayName,
                role: 'shop_owner',
                permissions: ALL_OWNER_PERMISSIONS,
                status: 'active',
                createdAt: nowIso,
                updatedAt: nowIso,
            });
            tx.set(db.collection('shopMembers').doc(`${shopId}_${uid}`), {
                id: `${shopId}_${uid}`,
                shopId,
                shopName: shopData.name || inv.shopName || shopId,
                shopSlug: shopData.slug || inv.shopSlug || shopId,
                uid,
                email,
                name: displayName,
                role: 'shop_owner',
                permissions: ALL_OWNER_PERMISSIONS,
                status: 'active',
                joinedAt: nowIso,
                updatedAt: nowIso,
            });
            tx.set(db.collection('users').doc(uid).collection('shopMemberships').doc(shopId), {
                shopId,
                shopName: shopData.name || inv.shopName || shopId,
                shopSlug: shopData.slug || inv.shopSlug || shopId,
                role: 'shop_owner',
                joinedAt: nowIso,
            });
            tx.set(db.collection('users').doc(uid), {
                uid,
                email,
                emailLower: email,
                emailVerified: true,
                role: 'shop_owner',
                lastLoginAt: nowIso,
                updatedAt: nowIso,
            }, { merge: true });
            tx.update(invDoc.ref, {
                status: 'accepted',
                acceptedByUid: uid,
                acceptedAt: nowIso,
                updatedAt: nowIso,
            });
        });
        if (!activatedShopIds.includes(shopId)) {
            activatedShopIds.push(shopId);
        }
    }
    // Fallback for pre-assigned shops without an active invitation doc (e.g., OAuth signup after admin assignment)
    if (!inviteId) {
        const emailCandidates = rawEmail && rawEmail !== email ? [email, rawEmail] : [email];
        const shopEmailSnaps = await Promise.all([
            ...emailCandidates.map((em) => db.collection('shops').where('merchantEmail', '==', em).get()),
            ...emailCandidates.map((em) => db.collection('shops').where('ownerEmail', '==', em).get()),
        ]);
        const candidateShops = new Map();
        for (const snap of shopEmailSnaps) {
            snap.docs.forEach((docSnap) => {
                if (!activatedShopIds.includes(docSnap.id) && !candidateShops.has(docSnap.id)) {
                    candidateShops.set(docSnap.id, docSnap);
                }
            });
        }
        for (const [shopId, candidateDoc] of candidateShops.entries()) {
            const candidateData = candidateDoc.data();
            if (!candidateData || candidateData.assignmentStatus === 'unassigned')
                continue;
            const candidateEmailMatch = String(candidateData.merchantEmail || '').trim().toLowerCase() === email ||
                String(candidateData.ownerEmail || '').trim().toLowerCase() === email;
            if (!candidateEmailMatch)
                continue;
            const candidateExistingOwner = String(candidateData.ownerUid || candidateData.merchantUid || candidateData.ownerId || '').trim();
            if (candidateExistingOwner && candidateExistingOwner !== uid)
                continue;
            let linked = false;
            await db.runTransaction(async (tx) => {
                const shopRef = db.collection('shops').doc(shopId);
                const freshShopSnap = await tx.get(shopRef);
                if (!freshShopSnap.exists)
                    return;
                const freshData = freshShopSnap.data();
                if (freshData.assignmentStatus === 'unassigned')
                    return;
                const freshExistingOwner = String(freshData.ownerUid || freshData.merchantUid || freshData.ownerId || '').trim();
                if (freshExistingOwner && freshExistingOwner !== uid)
                    return;
                const freshEmailMatch = String(freshData.merchantEmail || '').trim().toLowerCase() === email ||
                    String(freshData.ownerEmail || '').trim().toLowerCase() === email;
                if (!freshEmailMatch)
                    return;
                const displayName = String(request.auth?.token?.name || freshData.ownerName || email.split('@')[0]);
                tx.update(shopRef, {
                    ownerId: uid,
                    ownerUid: uid,
                    merchantUid: uid,
                    ownerName: displayName,
                    ownerEmail: email,
                    merchantEmail: email,
                    assignmentStatus: 'assigned',
                    activatedAt: freshData.activatedAt || nowIso,
                    merchantLastLoginAt: nowIso,
                    updatedAt: nowIso,
                });
                if (freshData.slug) {
                    tx.set(db.collection('shop_slugs').doc(freshData.slug), { ownerId: uid }, { merge: true });
                }
                tx.set(shopRef.collection('staff').doc(uid), {
                    uid,
                    email,
                    name: displayName,
                    role: 'shop_owner',
                    permissions: ALL_OWNER_PERMISSIONS,
                    status: 'active',
                    createdAt: freshData.createdAt || nowIso,
                    updatedAt: nowIso,
                }, { merge: true });
                tx.set(db.collection('shopMembers').doc(`${shopId}_${uid}`), {
                    id: `${shopId}_${uid}`,
                    shopId,
                    shopName: freshData.name || shopId,
                    shopSlug: freshData.slug || shopId,
                    uid,
                    email,
                    name: displayName,
                    role: 'shop_owner',
                    permissions: ALL_OWNER_PERMISSIONS,
                    status: 'active',
                    joinedAt: freshData.createdAt || nowIso,
                    updatedAt: nowIso,
                }, { merge: true });
                tx.set(db.collection('users').doc(uid).collection('shopMemberships').doc(shopId), {
                    shopId,
                    shopName: freshData.name || shopId,
                    shopSlug: freshData.slug || shopId,
                    role: 'shop_owner',
                    joinedAt: freshData.createdAt || nowIso,
                }, { merge: true });
                tx.set(db.collection('users').doc(uid), {
                    uid,
                    email,
                    emailLower: email,
                    emailVerified: true,
                    role: 'shop_owner',
                    lastLoginAt: nowIso,
                    updatedAt: nowIso,
                }, { merge: true });
                linked = true;
            });
            if (linked) {
                activatedShopIds.push(shopId);
            }
        }
    }
    if (activatedShopIds.length > 0) {
        await rebuildCustomClaimsForUser(uid).catch((e) => console.warn('Claim rebuild after invite claim:', e));
    }
    return {
        ok: true,
        claimedCount: activatedShopIds.length,
        shopIds: activatedShopIds,
        activatedShopIds,
    };
});
exports.migrateShopOwnershipSchemaAdmin = (0, https_1.onCall)(cors_1.CALLABLE_CORS_OPTIONS, async (request) => {
    await assertSuperAdmin(request.auth?.uid, request.auth?.token?.email, request.auth?.token?.email_verified, request.auth?.token);
    const nowIso = new Date().toISOString();
    const shopsSnap = await db.collection('shops').get();
    let updatedShops = 0;
    let syncedMembers = 0;
    let createdInvites = 0;
    const uidsToRebuild = new Set();
    for (const shopDoc of shopsSnap.docs) {
        const shopId = shopDoc.id;
        const s = shopDoc.data() || {};
        const emailLower = String(s.merchantEmail || s.ownerEmail || '').trim().toLowerCase();
        let ownerUid = String(s.ownerUid || s.merchantUid || s.ownerId || '').trim();
        if (!ownerUid && emailLower) {
            try {
                const authUser = await auth.getUserByEmail(emailLower);
                ownerUid = authUser.uid;
            }
            catch {
                const usersSnap = await db.collection('users').where('emailLower', '==', emailLower).limit(1).get();
                if (!usersSnap.empty) {
                    ownerUid = usersSnap.docs[0].id;
                }
            }
        }
        const assignmentStatus = ownerUid
            ? 'assigned'
            : emailLower
                ? 'pending_merchant_activation'
                : 'unassigned';
        const patch = stripUndefinedFields({
            shopId,
            ownerId: ownerUid,
            ownerUid,
            merchantUid: ownerUid,
            ownerEmail: emailLower || s.ownerEmail || '',
            merchantEmail: emailLower || s.merchantEmail || '',
            shopStatus: s.shopStatus || s.status || 'active',
            subscriptionStatus: s.subscriptionStatus || s.subscription?.status || 'free',
            assignmentStatus,
            updatedAt: nowIso,
        });
        const batch = db.batch();
        batch.set(shopDoc.ref, patch, { merge: true });
        updatedShops += 1;
        if (ownerUid) {
            uidsToRebuild.add(ownerUid);
            const ownerName = String(s.ownerName || emailLower.split('@')[0] || 'Merchant');
            batch.set(shopDoc.ref.collection('staff').doc(ownerUid), {
                uid: ownerUid,
                email: emailLower || s.ownerEmail || '',
                name: ownerName,
                role: 'shop_owner',
                permissions: ALL_OWNER_PERMISSIONS,
                status: 'active',
                createdAt: s.createdAt || nowIso,
                updatedAt: nowIso,
            }, { merge: true });
            batch.set(db.collection('shopMembers').doc(`${shopId}_${ownerUid}`), {
                id: `${shopId}_${ownerUid}`,
                shopId,
                shopName: s.name || shopId,
                shopSlug: s.slug || shopId,
                uid: ownerUid,
                email: emailLower || s.ownerEmail || '',
                name: ownerName,
                role: 'shop_owner',
                permissions: ALL_OWNER_PERMISSIONS,
                status: 'active',
                joinedAt: s.createdAt || nowIso,
                updatedAt: nowIso,
            }, { merge: true });
            batch.set(db.collection('users').doc(ownerUid).collection('shopMemberships').doc(shopId), {
                shopId,
                shopName: s.name || shopId,
                shopSlug: s.slug || shopId,
                role: 'shop_owner',
                joinedAt: s.createdAt || nowIso,
            }, { merge: true });
            syncedMembers += 1;
        }
        else if (emailLower) {
            const existingInv = await db
                .collection('merchantInvitations')
                .where('shopId', '==', shopId)
                .where('status', '==', 'pending')
                .limit(1)
                .get();
            if (existingInv.empty) {
                const inviteId = `minv_${shopId}_${crypto.randomBytes(4).toString('hex')}`;
                batch.set(db.collection('merchantInvitations').doc(inviteId), {
                    id: inviteId,
                    shopId,
                    shopName: s.name || shopId,
                    shopSlug: s.slug || shopId,
                    merchantEmail: emailLower,
                    merchantName: s.ownerName || emailLower.split('@')[0],
                    merchantPhone: s.ownerPhone || '',
                    role: 'shop_owner',
                    status: 'pending',
                    invitedByUid: request.auth.uid,
                    invitedByEmail: request.auth?.token?.email || SUPER_ADMIN_EMAIL,
                    createdAt: nowIso,
                    updatedAt: nowIso,
                });
                createdInvites += 1;
            }
        }
        // Backfill all active staff into top-level shopMembers and user shopMemberships
        const staffSnap = await shopDoc.ref.collection('staff').get();
        staffSnap.forEach((stDoc) => {
            const st = stDoc.data() || {};
            const stUid = String(st.uid || stDoc.id || '').trim();
            if (!stUid || st.status === 'inactive')
                return;
            uidsToRebuild.add(stUid);
            batch.set(db.collection('shopMembers').doc(`${shopId}_${stUid}`), {
                id: `${shopId}_${stUid}`,
                shopId,
                shopName: s.name || shopId,
                shopSlug: s.slug || shopId,
                uid: stUid,
                email: String(st.email || '').trim().toLowerCase(),
                name: st.name || '',
                role: st.role || 'shop_staff',
                permissions: Array.isArray(st.permissions) ? st.permissions : [],
                status: st.status || 'active',
                joinedAt: st.createdAt || nowIso,
                updatedAt: nowIso,
            }, { merge: true });
            batch.set(db.collection('users').doc(stUid).collection('shopMemberships').doc(shopId), {
                shopId,
                shopName: s.name || shopId,
                shopSlug: s.slug || shopId,
                role: st.role || 'shop_staff',
                permissions: Array.isArray(st.permissions) ? st.permissions : [],
                joinedAt: st.createdAt || nowIso,
            }, { merge: true });
            syncedMembers += 1;
        });
        await batch.commit();
    }
    for (const u of uidsToRebuild) {
        await rebuildCustomClaimsForUser(u).catch(() => { });
    }
    return { ok: true, updatedShops, syncedMembers, createdInvites };
});
exports.manageShopCnicAdmin = (0, https_1.onCall)((0, cors_1.withCallableCors)({ secrets: [cnicHmacSecret] }), async (request) => {
    await assertSuperAdmin(request.auth?.uid, request.auth?.token?.email, request.auth?.token?.email_verified, request.auth?.token);
    const shopId = String(request.data?.shopId || '').trim();
    const action = String(request.data?.action || 'assign').trim();
    const reason = String(request.data?.reason || '').trim();
    if (!shopId || !['assign', 'release'].includes(action)) {
        throw new https_1.HttpsError('invalid-argument', 'Valid shopId and action (assign | release) are required.');
    }
    const nowIso = new Date().toISOString();
    const shopRef = db.collection('shops').doc(shopId);
    if (action === 'release') {
        await db.runTransaction(async (tx) => {
            const shopSnap = await tx.get(shopRef);
            if (!shopSnap.exists)
                throw new https_1.HttpsError('not-found', `Shop ${shopId} not found.`);
            const existingHash = String(shopSnap.data()?.cnicHash || '').trim();
            if (existingHash) {
                tx.set(db.collection('cnic_registry').doc(existingHash), {
                    status: 'released',
                    releasedAt: nowIso,
                    releasedBy: request.auth?.token?.email || 'Super Admin',
                    releaseReason: reason || 'Audited CNIC release by Super Admin',
                    updatedAt: nowIso,
                }, { merge: true });
            }
            tx.update(shopRef, {
                cnicMasked: firestore_1.FieldValue.delete(),
                cnicLast4: firestore_1.FieldValue.delete(),
                cnicHash: firestore_1.FieldValue.delete(),
                cnicVerified: false,
                cnicStatus: 'released',
                cnicUpdatedAt: nowIso,
                updatedAt: nowIso,
            });
            const logId = `plog_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
            tx.set(db.collection('platform_activity_logs').doc(logId), {
                id: logId,
                actorId: request.auth?.uid || 'super_admin',
                actorEmail: request.auth?.token?.email || 'Super Admin',
                action: 'Released Shop CNIC',
                targetType: 'shop',
                targetId: shopId,
                details: reason || `Super Admin released CNIC binding on shop ${shopId}`,
                createdAt: nowIso,
            });
        });
        return { ok: true, cnicStatus: 'released' };
    }
    const normalizedCnic = normalizeCnicServer(request.data?.cnic);
    if (!isValidCnicServer(normalizedCnic)) {
        throw new https_1.HttpsError('invalid-argument', 'Valid 13-digit Pakistani CNIC is required.');
    }
    const nextHmacKey = computeCnicHmacServer(normalizedCnic);
    const cnicMasked = maskCnicServer(normalizedCnic);
    const cnicLast4 = normalizedCnic.slice(-4);
    await db.runTransaction(async (tx) => {
        const [shopSnap, nextCnicSnap] = await Promise.all([
            tx.get(shopRef),
            tx.get(db.collection('cnic_registry').doc(nextHmacKey)),
        ]);
        if (!shopSnap.exists)
            throw new https_1.HttpsError('not-found', `Shop ${shopId} not found.`);
        const shopData = shopSnap.data();
        const existingHash = String(shopData.cnicHash || '').trim();
        if (nextCnicSnap.exists &&
            nextCnicSnap.data()?.status !== 'released' &&
            nextCnicSnap.data()?.shopId !== shopId) {
            throw new https_1.HttpsError('already-exists', DUPLICATE_CNIC_ERROR_MESSAGE);
        }
        if (existingHash && existingHash !== nextHmacKey) {
            tx.set(db.collection('cnic_registry').doc(existingHash), {
                status: 'released',
                releasedAt: nowIso,
                releasedBy: request.auth?.token?.email || 'Super Admin',
                releaseReason: reason || `Reassigned CNIC on shop ${shopId}`,
                updatedAt: nowIso,
            }, { merge: true });
        }
        tx.set(db.collection('cnic_registry').doc(nextHmacKey), {
            hmacKey: nextHmacKey,
            ownerId: shopData.ownerId || '',
            shopId,
            shopName: shopData.name || shopId,
            cnicMasked,
            cnicLast4,
            status: 'active',
            updatedBy: request.auth?.token?.email || 'Super Admin',
            createdAt: nextCnicSnap.exists ? nextCnicSnap.data()?.createdAt || nowIso : nowIso,
            updatedAt: nowIso,
        });
        tx.update(shopRef, {
            cnicMasked,
            cnicLast4,
            cnicHash: nextHmacKey,
            cnicVerified: true,
            cnicStatus: 'verified',
            cnicUpdatedAt: nowIso,
            updatedAt: nowIso,
        });
        const logId = `plog_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
        tx.set(db.collection('platform_activity_logs').doc(logId), {
            id: logId,
            actorId: request.auth?.uid || 'super_admin',
            actorEmail: request.auth?.token?.email || 'Super Admin',
            action: 'Updated Shop CNIC Verification',
            targetType: 'shop',
            targetId: shopId,
            details: `${reason || 'Super Admin verified/corrected CNIC'} -> ${cnicMasked}`,
            createdAt: nowIso,
        });
    });
    return { ok: true, cnicMasked, cnicStatus: 'verified' };
});
exports.deleteShopCompleteAdmin = (0, https_1.onCall)(cors_1.CALLABLE_CORS_OPTIONS, async (request) => {
    await assertSuperAdmin(request.auth?.uid, request.auth?.token?.email, request.auth?.token?.email_verified, request.auth?.token);
    const shopId = String(request.data?.shopId || '').trim();
    if (!shopId)
        throw new https_1.HttpsError('invalid-argument', 'shopId is required.');
    const nowIso = new Date().toISOString();
    const actorEmail = request.auth?.token?.email || 'Super Admin';
    const shopRef = db.collection('shops').doc(shopId);
    const [shopSnap, staffSnap, ordersSnap] = await Promise.all([
        shopRef.get(),
        shopRef.collection('staff').get(),
        shopRef.collection('orders').get(),
    ]);
    if (!shopSnap.exists) {
        throw new https_1.HttpsError('not-found', `Shop ${shopId} not found.`);
    }
    const shopData = shopSnap.data();
    const warnings = [];
    const affectedUids = new Set();
    if (shopData.ownerId)
        affectedUids.add(String(shopData.ownerId));
    if (shopData.ownerUid)
        affectedUids.add(String(shopData.ownerUid));
    if (shopData.merchantUid)
        affectedUids.add(String(shopData.merchantUid));
    staffSnap.forEach((docSnap) => {
        if (docSnap.id)
            affectedUids.add(docSnap.id);
        const staffUid = docSnap.data()?.uid;
        if (staffUid)
            affectedUids.add(String(staffUid));
    });
    // Preserve legally/operationally important order ledger records before deleting tenant collections
    const preservableOrders = ordersSnap.docs.filter((o) => {
        const st = String(o.data()?.orderStatus || '');
        return st !== 'Cancelled';
    });
    const archivedShopRef = db.collection('archived_shops').doc(shopId);
    await archivedShopRef.set({
        shopId,
        slug: shopData.slug || shopId,
        name: shopData.name || shopId,
        businessType: shopData.businessType || 'general_store',
        city: shopData.city || '',
        cnicHash: shopData.cnicHash || null,
        cnicMasked: shopData.cnicMasked || null,
        preservedOrdersCount: preservableOrders.length,
        deletedBy: actorEmail,
        deletedAt: nowIso,
    });
    for (let i = 0; i < preservableOrders.length; i += 400) {
        const batch = db.batch();
        preservableOrders.slice(i, i + 400).forEach((oSnap) => {
            const oData = oSnap.data() || {};
            batch.set(archivedShopRef.collection('orders').doc(oSnap.id), {
                id: oSnap.id,
                shopId,
                orderNumber: oData.orderNumber || oSnap.id,
                orderStatus: oData.orderStatus || 'Completed',
                paymentMethod: oData.paymentMethod || 'cod',
                paymentStatus: oData.paymentStatus || 'pending',
                fulfillmentMethod: oData.fulfillmentMethod || 'delivery',
                subtotal: Number(oData.subtotal || 0),
                shippingFee: Number(oData.shippingFee || 0),
                discount: Number(oData.discount || 0),
                total: Number(oData.total || 0),
                customerName: oData.customer?.name || '',
                customerCity: oData.customer?.city || '',
                createdAt: oData.createdAt || nowIso,
                archivedAt: nowIso,
            });
        });
        await batch.commit();
    }
    if (shopData.cnicHash) {
        await db
            .collection('cnic_registry')
            .doc(String(shopData.cnicHash))
            .set({
            status: 'retained_after_shop_delete',
            shopDeletedAt: nowIso,
            updatedAt: nowIso,
        }, { merge: true });
    }
    // Delete shop doc + all nested subcollections (products, categories, settings, banners, orders, staff, etc.)
    await db.recursiveDelete(shopRef);
    await db.collection('shops_public').doc(shopId).delete().catch((err) => {
        if (err?.code !== 5)
            warnings.push(`shops_public delete: ${err?.message || err}`);
    });
    if (shopData.slug) {
        await db.collection('shop_slugs').doc(shopData.slug).delete().catch((err) => {
            if (err?.code !== 5)
                warnings.push(`shop_slugs delete: ${err?.message || err}`);
        });
    }
    // Clean up pending/accepted staff invites, merchant invitations, and shopMembers tied to this shop
    try {
        const [invitesSnap, merchantInvitesSnap, shopMembersSnap] = await Promise.all([
            db.collection('shop_invites').where('shopId', '==', shopId).get(),
            db.collection('merchantInvitations').where('shopId', '==', shopId).get(),
            db.collection('shopMembers').where('shopId', '==', shopId).get(),
        ]);
        const extraDocs = [
            ...invitesSnap.docs,
            ...merchantInvitesSnap.docs,
            ...shopMembersSnap.docs,
        ];
        shopMembersSnap.docs.forEach((d) => {
            const mUid = d.data()?.uid;
            if (mUid)
                affectedUids.add(String(mUid));
        });
        for (let i = 0; i < extraDocs.length; i += 400) {
            const batch = db.batch();
            extraDocs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
            await batch.commit();
        }
    }
    catch (err) {
        warnings.push(`shop_invites/members cleanup: ${err?.message || err}`);
    }
    // Clean up / unlink sales team & referral associations cleanly while retaining commission ledger integrity
    try {
        const [leadsSnap, attrSnap] = await Promise.all([
            db.collection('salesLeads').where('convertedShopId', '==', shopId).get(),
            db.collection('referralAttributions').doc(shopId).get(),
        ]);
        const refBatch = db.batch();
        let refWrites = 0;
        leadsSnap.forEach((leadDoc) => {
            refBatch.update(leadDoc.ref, {
                convertedShopId: firestore_1.FieldValue.delete(),
                convertedShopName: firestore_1.FieldValue.delete(),
                leadStatus: 'shop_deleted',
                updatedAt: nowIso,
            });
            refWrites += 1;
        });
        if (attrSnap.exists) {
            refBatch.set(attrSnap.ref, {
                attributionStatus: 'shop_deleted',
                shopDeletedAt: nowIso,
                updatedAt: nowIso,
            }, { merge: true });
            refWrites += 1;
        }
        if (refWrites > 0) {
            await refBatch.commit();
        }
    }
    catch (err) {
        warnings.push(`sales referral cleanup: ${err?.message || err}`);
    }
    // Delete shop memberships & rebuild custom claims for owner + all staff
    await Promise.all(Array.from(affectedUids).map(async (uid) => {
        await db
            .collection('users')
            .doc(uid)
            .collection('shopMemberships')
            .doc(shopId)
            .delete()
            .catch((err) => warnings.push(`membership delete (${uid}): ${err?.message || err}`));
        await rebuildCustomClaimsForUser(uid).catch((err) => warnings.push(`claim rebuild (${uid}): ${err?.message || err}`));
    }));
    // Delete tenant & platform payment storage folder assets cleanly
    for (const prefix of [`shops/${shopId}/`, `platform/payments/${shopId}/`]) {
        try {
            await storage.bucket(STORAGE_BUCKET).deleteFiles({ prefix });
        }
        catch (err) {
            if (err?.code !== 404) {
                console.warn(`Storage cleanup warning (${prefix}):`, err);
                warnings.push(`storage cleanup (${prefix}): ${err?.message || err}`);
            }
        }
    }
    const logId = `plog_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
    await db.collection('platform_activity_logs').doc(logId).set({
        id: logId,
        actorId: request.auth?.uid || 'super_admin',
        actorEmail,
        action: 'Deleted Shop Permanently',
        targetType: 'shop',
        targetId: shopId,
        details: `Deleted shop "${shopData.name || shopId}", preserved ${preservableOrders.length} order ledger record(s), cleared ${affectedUids.size} staff membership(s), cleaned invites & sales associations`,
        createdAt: nowIso,
    });
    return {
        ok: true,
        clearedStaffCount: affectedUids.size,
        preservedOrdersCount: preservableOrders.length,
        warnings,
    };
});
exports.incrementProductUsage = (0, firestore_2.onDocumentWritten)({
    document: 'shops/{shopId}/products/{productId}',
    database: FIRESTORE_DB_ID,
}, async (event) => {
    const shopId = event.params.shopId;
    const before = event.data?.before.exists;
    const after = event.data?.after.exists;
    if (!before && after) {
        await db.collection('shops').doc(shopId).update({ 'usage.productsCount': firestore_1.FieldValue.increment(1) }).catch(() => { });
    }
    else if (before && !after) {
        await db.collection('shops').doc(shopId).update({ 'usage.productsCount': firestore_1.FieldValue.increment(-1) }).catch(() => { });
    }
});
/**
 * Daily scheduled expiry & Free Trial reminder checker:
 * - Marks past-due active/trial subscriptions as 'expired' without deleting any merchant data
 * - Writes deduplicated 7-day, 3-day, 1-day, and expiry notifications into shops/{shopId}/notifications
 */
exports.enforceExpiredSubscriptions = (0, scheduler_1.onSchedule)('every 24 hours', async () => {
    const now = new Date();
    const nowMs = now.getTime();
    const nowIso = now.toISOString();
    const activeSnap = await db
        .collection('shops')
        .where('subscription.status', 'in', ['active', 'trial'])
        .get();
    const writes = [];
    for (const docSnap of activeSnap.docs) {
        const data = docSnap.data();
        const sub = data.subscription || {};
        if (sub.planId === 'free-starter' || sub.status === 'free')
            continue;
        const expiry = String(sub.trialEndDate || sub.expiryDate || '');
        const expiryMs = Date.parse(expiry);
        if (!Number.isFinite(expiryMs))
            continue;
        const isTrial = Boolean(sub.isTrial || sub.status === 'trial' || sub.planId === 'free-trial');
        const remindersSent = { ...(sub.trialRemindersSent || {}) };
        if (expiryMs <= nowMs) {
            const updatePatch = {
                'subscription.status': 'expired',
                subscriptionStatus: 'expired',
                updatedAt: nowIso,
            };
            if (isTrial && !sub.trialEndedReason) {
                updatePatch['subscription.trialEndedReason'] = 'expired';
            }
            if (isTrial && !remindersSent.expired) {
                updatePatch['subscription.trialRemindersSent.expired'] = nowIso;
                const notifId = `trial_expired_${expiry.slice(0, 10)}`;
                writes.push({
                    ref: docSnap.ref.collection('notifications').doc(notifId),
                    isSet: true,
                    data: {
                        id: notifId,
                        title: 'Free Trial Expired — Upgrade to Continue Editing',
                        message: 'Your SB Khush Free Trial has ended. All products, orders, and customer records remain safely preserved. Choose a paid plan to restore full access.',
                        type: 'system',
                        isRead: false,
                        link: '/dashboard/subscription',
                        createdAt: nowIso,
                    },
                });
            }
            writes.push({ ref: docSnap.ref, data: updatePatch });
            continue;
        }
        if (isTrial) {
            const daysLeft = Math.ceil((expiryMs - nowMs) / 86400000);
            const stage = daysLeft <= 1 ? 'd1' : daysLeft <= 3 ? 'd3' : daysLeft <= 7 ? 'd7' : null;
            if (stage && !remindersSent[stage]) {
                const dayLabel = daysLeft <= 1 ? '1 day' : `${daysLeft} days`;
                const notifId = `trial_rem_${stage}_${expiry.slice(0, 10)}`;
                writes.push({
                    ref: docSnap.ref.collection('notifications').doc(notifId),
                    isSet: true,
                    data: {
                        id: notifId,
                        title: `Free Trial Reminder: ${dayLabel} remaining`,
                        message: `Your SB Khush Free Trial expires in ${dayLabel}. Upgrade anytime in Subscription & Plans to keep managing your shop uninterrupted.`,
                        type: 'system',
                        isRead: false,
                        link: '/dashboard/subscription',
                        createdAt: nowIso,
                    },
                });
                writes.push({
                    ref: docSnap.ref,
                    data: {
                        [`subscription.trialRemindersSent.${stage}`]: nowIso,
                        updatedAt: nowIso,
                    },
                });
            }
        }
    }
    const CHUNK_SIZE = 400;
    for (let i = 0; i < writes.length; i += CHUNK_SIZE) {
        const chunk = writes.slice(i, i + CHUNK_SIZE);
        const batch = db.batch();
        chunk.forEach((op) => {
            if (op.isSet) {
                batch.set(op.ref, op.data, { merge: true });
            }
            else {
                batch.update(op.ref, op.data);
            }
        });
        await batch.commit();
    }
});
// ====================================================
// SUPER ADMIN FULL PLATFORM DATA PURGE
// ====================================================
async function deleteCollectionDocsChunked(collectionName) {
    const snap = await db.collection(collectionName).get();
    if (snap.empty)
        return 0;
    const CHUNK_SIZE = 400;
    const refs = snap.docs.map((d) => d.ref);
    for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
        const batch = db.batch();
        refs.slice(i, i + CHUNK_SIZE).forEach((ref) => batch.delete(ref));
        await batch.commit();
    }
    return refs.length;
}
exports.purgeAllPlatformDataAdmin = (0, https_1.onCall)(cors_1.CALLABLE_CORS_OPTIONS, async (request) => {
    await assertSuperAdmin(request.auth?.uid, request.auth?.token?.email, request.auth?.token?.email_verified, request.auth?.token);
    if (request.data?.confirm !== 'PURGE ALL DATA') {
        throw new https_1.HttpsError('invalid-argument', 'Confirmation phrase "PURGE ALL DATA" is required.');
    }
    const callerUid = request.auth.uid;
    const deletedCounts = {};
    // 1. Delete legacy demo-admin Auth account if present
    try {
        const demoUser = await auth.getUserByEmail('demo-admin@sbkhush.com');
        await auth.deleteUser(demoUser.uid);
        deletedCounts.demoAuthUsers = 1;
    }
    catch (err) {
        if (err?.code !== 'auth/user-not-found') {
            console.warn('Demo auth deletion note:', err?.message || err);
        }
    }
    // 2. Recursively delete any demo_env documents & demo_admins
    const demoEnvSnap = await db.collection('demo_env').get();
    let demoEnvCount = 0;
    for (const docSnap of demoEnvSnap.docs) {
        await db.recursiveDelete(docSnap.ref);
        demoEnvCount += 1;
    }
    deletedCounts.demo_env = demoEnvCount;
    deletedCounts.demo_admins = await deleteCollectionDocsChunked('demo_admins');
    // 3. Recursively delete all shops and archived_shops (including subcollections)
    const [shopsSnap, archivedSnap] = await Promise.all([
        db.collection('shops').get(),
        db.collection('archived_shops').get(),
    ]);
    let shopsDeleted = 0;
    for (const shopDoc of shopsSnap.docs) {
        await db.recursiveDelete(shopDoc.ref);
        shopsDeleted += 1;
    }
    deletedCounts.shops = shopsDeleted;
    let archivedDeleted = 0;
    for (const archDoc of archivedSnap.docs) {
        await db.recursiveDelete(archDoc.ref);
        archivedDeleted += 1;
    }
    deletedCounts.archived_shops = archivedDeleted;
    // 4. Delete all operational, sales, referral, payment, log, support, and legacy collections
    const flatCollections = [
        'shops_public',
        'shop_slugs',
        'shop_invites',
        'shopMembers',
        'merchantInvitations',
        'cnic_registry',
        'platform_payments',
        'platform_payment_receipts',
        'platform_activity_logs',
        'support_tickets',
        'salesMembers',
        'salesTeams',
        'salesLeads',
        'salesTargets',
        'salesActivities',
        'salesReferralIndex',
        'referralAttributions',
        'commissionLedger',
        'commissionPayouts',
        'salesExpenses',
        'salesBonusRecommendations',
        'salesMaterials',
        'salesNotifications',
        'salesQrEvents',
        'salesAuditLogs',
        'salesSettings',
        'products',
        'categories',
        'banners',
        'settings',
        'coupons',
        'orders',
        'order_tracking',
        'reviews',
        'inventory_logs',
        'contact_messages',
    ];
    for (const colName of flatCollections) {
        const count = await deleteCollectionDocsChunked(colName);
        if (count > 0) {
            deletedCounts[colName] = count;
        }
    }
    // 5. Delete non-admin users recursively (preserving Super Admin & platform_admins)
    const [usersSnap, adminsSnap] = await Promise.all([
        db.collection('users').get(),
        db.collection('platform_admins').get(),
    ]);
    const adminUids = new Set(adminsSnap.docs.map((d) => d.id));
    adminUids.add(callerUid);
    let nonAdminUsersDeleted = 0;
    for (const userDoc of usersSnap.docs) {
        const email = String(userDoc.data()?.email || '').trim().toLowerCase();
        if (adminUids.has(userDoc.id) || email === SUPER_ADMIN_EMAIL) {
            continue;
        }
        await db.recursiveDelete(userDoc.ref);
        nonAdminUsersDeleted += 1;
    }
    deletedCounts.users = nonAdminUsersDeleted;
    // 6. Delete Storage media under operational and demo prefixes
    for (const prefix of ['demo_env/', 'shops/', 'platform/payments/', 'sales/']) {
        try {
            await storage.bucket(STORAGE_BUCKET).deleteFiles({ prefix });
        }
        catch (err) {
            if (err?.code !== 404) {
                console.warn(`Storage purge note for ${prefix}:`, err?.message || err);
            }
        }
    }
    const purgedAt = new Date().toISOString();
    const logId = `plog_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
    await db.collection('platform_activity_logs').doc(logId).set({
        id: logId,
        actorId: callerUid,
        actorEmail: request.auth?.token?.email || SUPER_ADMIN_EMAIL,
        action: 'Purged All Platform Data',
        targetType: 'settings',
        targetId: 'platform',
        details: 'Purged all shops, sales, entries, demo artifacts, and non-admin user profiles via Super Admin action.',
        createdAt: purgedAt,
    });
    return {
        ok: true,
        deletedCounts,
        purgedAt,
    };
});
/**
 * Guarantee merchant notification creation and authoritative merchantUid binding
 * whenever a customer submits a contact inquiry to a shop storefront.
 */
exports.onContactMessageWritten = (0, firestore_2.onDocumentWritten)({
    document: 'shops/{shopId}/contact_messages/{messageId}',
    database: FIRESTORE_DB_ID,
}, async (event) => {
    if (event.data?.before?.exists || !event.data?.after?.exists) {
        return;
    }
    const shopId = String(event.params.shopId || '').trim();
    const messageId = String(event.params.messageId || '').trim();
    const msgData = event.data.after.data();
    if (!shopId || !messageId || !msgData)
        return;
    try {
        const notifRef = db.collection('shops').doc(shopId).collection('notifications').doc(`ntf_msg_${messageId}`);
        const [shopSnap, notifSnap] = await Promise.all([
            db.collection('shops').doc(shopId).get(),
            notifRef.get(),
        ]);
        const shopData = shopSnap.exists ? shopSnap.data() : undefined;
        const authoritativeMerchantUid = String(shopData?.ownerUid || shopData?.merchantUid || shopData?.ownerId || '').trim();
        if (authoritativeMerchantUid && msgData.merchantUid !== authoritativeMerchantUid) {
            await event.data.after.ref.update({ merchantUid: authoritativeMerchantUid }).catch(() => { });
        }
        if (!notifSnap.exists) {
            const sender = String(msgData.name || 'Customer').trim();
            const subject = String(msgData.subject || '').trim();
            const body = String(msgData.message || '').trim();
            const preview = `${sender}${subject ? ` · ${subject}` : ''}: ${body}`.slice(0, 220);
            await notifRef.set({
                id: `ntf_msg_${messageId}`,
                title: 'New Customer Inquiry',
                message: preview,
                type: 'message',
                isRead: false,
                link: '/dashboard/profile#inquiries',
                relatedId: messageId,
                createdAt: String(msgData.createdAt || new Date().toISOString()),
            });
        }
    }
    catch (err) {
        console.error('Failed processing contact_message trigger:', shopId, messageId, err);
    }
});
//# sourceMappingURL=index.js.map