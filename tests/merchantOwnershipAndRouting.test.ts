import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  resolveMerchantLoginRoute,
  canAccessPortalRoute,
  prioritizeShopLookupResults,
} from '../src/services/roleGuard';
import type { MerchantInvitation, Shop, ShopMemberRecord, ShopMembership } from '../src/types';

const WORKSPACE_ROOT = path.resolve(__dirname, '..');

function readWorkspaceFile(relPath: string): string {
  return fs.readFileSync(path.join(WORKSPACE_ROOT, relPath), 'utf-8');
}

function makeShop(overrides: Partial<Shop> = {}): Shop {
  return {
    id: overrides.id || 'shop-alpha',
    shopId: overrides.id || 'shop-alpha',
    slug: overrides.slug || 'shop-alpha',
    name: overrides.name || 'Alpha Store',
    ownerId: overrides.ownerId ?? 'uid_merchant_1',
    ownerUid: overrides.ownerUid ?? 'uid_merchant_1',
    merchantUid: overrides.merchantUid ?? 'uid_merchant_1',
    ownerName: 'Merchant Owner',
    ownerEmail: overrides.ownerEmail || 'merchant@example.com',
    merchantEmail: overrides.merchantEmail || 'merchant@example.com',
    ownerPhone: '03001234567',
    city: 'Lahore',
    address: 'Gulberg III',
    status: overrides.status || 'active',
    shopStatus: overrides.shopStatus || overrides.status || 'active',
    subscriptionStatus: overrides.subscriptionStatus || 'active',
    subscription: {
      planId: 'starter',
      planName: 'Starter',
      status: 'active',
      billingCycle: 'monthly',
      pricePaid: 2500,
      startDate: '2026-01-01T00:00:00.000Z',
      expiryDate: '2027-01-01T00:00:00.000Z',
      autoRenew: false,
      ...(overrides.subscription || {}),
    },
    usage: { productsCount: 0, ordersCount: 0, storageBytes: 0, staffCount: 1 },
    theme: {
      primaryColor: '#065f46',
      accentColor: '#d97706',
      heroTitle: 'Welcome',
      heroSubtitle: 'Trusted store',
      showTestimonials: true,
      showBuyingGuide: false,
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeMembership(shopId = 'shop-alpha', shopName = 'Alpha Store'): ShopMembership {
  return {
    shopId,
    shopName,
    shopSlug: shopId,
    role: 'shop_owner',
    joinedAt: '2026-01-01T00:00:00.000Z',
  };
}

function makePendingInvite(overrides: Partial<MerchantInvitation> = {}): MerchantInvitation {
  return {
    id: overrides.id || 'minv_1',
    shopId: overrides.shopId || 'shop-invited',
    shopName: overrides.shopName || 'Invited Store',
    shopSlug: overrides.shopSlug || 'shop-invited',
    businessType: 'general_store',
    merchantEmail: (overrides.merchantEmail || 'invited@example.com').toLowerCase(),
    role: 'shop_owner',
    status: 'pending',
    invitedByUid: overrides.invitedByUid || 'super-admin-uid',
    invitedByEmail: overrides.invitedByEmail || 'hasanaamir815@gmail.com',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('Merchant Login, Shop Ownership & Multi-Tenant Dashboard Routing', () => {
  it('routes unauthenticated users to /login', () => {
    const res = resolveMerchantLoginRoute({
      user: null,
      isBlocked: false,
      isSuperAdmin: false,
      salesMember: null,
      workspaceResolutionState: 'ready',
      assignedShops: [],
      shopMemberships: [],
      pendingMerchantInvites: [],
    });
    expect(res.destination).toBe('/login');
    expect(res.reason).toBe('unauthenticated');
  });

  it('routes original & newly assigned single-shop merchants directly to /dashboard by UID', () => {
    const shop = makeShop({ id: 'random-merchant-shop', ownerUid: 'uid_random_99', ownerId: 'uid_random_99' });
    const res = resolveMerchantLoginRoute({
      user: { uid: 'uid_random_99', email: 'newtester@domain.pk', emailVerified: true },
      isBlocked: false,
      isSuperAdmin: false,
      salesMember: null,
      workspaceResolutionState: 'ready',
      assignedShops: [shop],
      shopMemberships: [makeMembership('random-merchant-shop', 'Random Merchant Shop')],
      pendingMerchantInvites: [],
      activeShopId: 'random-merchant-shop',
    });

    expect(res.destination).toBe('/dashboard');
    expect(res.reason).toBe('single_shop');
    expect(res.activeShopId).toBe('random-merchant-shop');
  });

  it('routes expired-subscription merchants to /dashboard (never /register) so renewal prompt shows cleanly', () => {
    const expiredShop = makeShop({
      id: 'expired-store',
      subscriptionStatus: 'expired',
      subscription: {
        planId: 'free-trial',
        planName: 'Free Trial',
        status: 'expired',
        billingCycle: 'monthly',
        pricePaid: 0,
        startDate: '2026-01-01T00:00:00.000Z',
        expiryDate: '2026-01-15T00:00:00.000Z',
        autoRenew: false,
      },
    });
    const res = resolveMerchantLoginRoute({
      user: { uid: 'uid_merchant_1', email: 'merchant@example.com', emailVerified: true },
      isBlocked: false,
      isSuperAdmin: false,
      salesMember: null,
      workspaceResolutionState: 'ready',
      assignedShops: [expiredShop],
      shopMemberships: [makeMembership('expired-store', 'Expired Store')],
      pendingMerchantInvites: [],
    });

    expect(res.destination).toBe('/dashboard');
    expect(res.reason).toBe('single_shop');
  });

  it('routes merchants with 0 shops and pending admin-created invitations to /activate-shop', () => {
    const res = resolveMerchantLoginRoute({
      user: { uid: 'uid_invited_1', email: 'invited@example.com', emailVerified: false },
      isBlocked: false,
      isSuperAdmin: false,
      salesMember: null,
      workspaceResolutionState: 'ready',
      assignedShops: [],
      shopMemberships: [],
      pendingMerchantInvites: [makePendingInvite()],
    });

    expect(res.destination).toBe('/activate-shop');
    expect(res.reason).toBe('pending_activation');
  });

  it('routes merchants owning multiple shops to /select-shop', () => {
    const s1 = makeShop({ id: 'shop-1', name: 'Store One' });
    const s2 = makeShop({ id: 'shop-2', name: 'Store Two' });
    const res = resolveMerchantLoginRoute({
      user: { uid: 'uid_multi', email: 'multi@example.com', emailVerified: true },
      isBlocked: false,
      isSuperAdmin: false,
      salesMember: null,
      workspaceResolutionState: 'ready',
      assignedShops: [s1, s2],
      shopMemberships: [makeMembership('shop-1', 'Store One'), makeMembership('shop-2', 'Store Two')],
      pendingMerchantInvites: [],
    });

    expect(res.destination).toBe('/select-shop');
    expect(res.reason).toBe('multiple_shops');
  });

  it('routes users with zero assigned shops and zero pending invitations to /register', () => {
    const res = resolveMerchantLoginRoute({
      user: { uid: 'uid_brand_new', email: 'brandnew@example.com', emailVerified: true },
      isBlocked: false,
      isSuperAdmin: false,
      salesMember: null,
      workspaceResolutionState: 'ready',
      assignedShops: [],
      shopMemberships: [],
      pendingMerchantInvites: [],
    });

    expect(res.destination).toBe('/register');
    expect(res.reason).toBe('no_shop');
  });

  it('NEVER redirects to /register when Firestore membership lookup errors or is still loading', () => {
    const loadingRes = resolveMerchantLoginRoute({
      user: { uid: 'uid_1', email: 'u1@example.com', emailVerified: true },
      isBlocked: false,
      isSuperAdmin: false,
      salesMember: null,
      workspaceResolutionState: 'loading',
      assignedShops: [],
      shopMemberships: [],
      pendingMerchantInvites: [],
    });
    expect(loadingRes.destination).toBeNull();
    expect(loadingRes.reason).toBe('loading');

    const dbErrRes = resolveMerchantLoginRoute({
      user: { uid: 'uid_1', email: 'u1@example.com', emailVerified: true },
      isBlocked: false,
      isSuperAdmin: false,
      salesMember: null,
      workspaceResolutionState: 'error',
      workspaceError: 'Firestore connection timed out',
      assignedShops: [],
      shopMemberships: [],
      pendingMerchantInvites: [],
    });
    expect(dbErrRes.destination).toBeNull();
    expect(dbErrRes.reason).toBe('database_error');
    expect(dbErrRes.destination).not.toBe('/register');
  });

  it('routes blocked accounts and users whose assigned shops are all suspended to /restricted', () => {
    const blockedRes = resolveMerchantLoginRoute({
      user: { uid: 'uid_blocked', email: 'blocked@example.com', emailVerified: true },
      isBlocked: true,
      isSuperAdmin: false,
      salesMember: null,
      workspaceResolutionState: 'ready',
      assignedShops: [makeShop()],
      shopMemberships: [makeMembership()],
      pendingMerchantInvites: [],
    });
    expect(blockedRes.destination).toBe('/restricted');
    expect(blockedRes.reason).toBe('user_blocked');

    const allSuspendedRes = resolveMerchantLoginRoute({
      user: { uid: 'uid_susp', email: 'susp@example.com', emailVerified: true },
      isBlocked: false,
      isSuperAdmin: false,
      salesMember: null,
      workspaceResolutionState: 'ready',
      assignedShops: [makeShop({ status: 'suspended', shopStatus: 'suspended' })],
      shopMemberships: [makeMembership()],
      pendingMerchantInvites: [],
    });
    expect(allSuspendedRes.destination).toBe('/restricted');
    expect(allSuspendedRes.reason).toBe('all_shops_suspended');
  });

  it('routes Super Admin and Sales roles to their isolated portals and keeps workspace routes accessible', () => {
    const saRes = resolveMerchantLoginRoute({
      user: { uid: 'uid_sa', email: 'admin@sbkhush.com', emailVerified: true },
      isBlocked: false,
      isSuperAdmin: true,
      salesMember: null,
      workspaceResolutionState: 'ready',
      assignedShops: [makeShop()],
      shopMemberships: [makeMembership()],
      pendingMerchantInvites: [],
    });
    expect(saRes.destination).toBe('/super-admin');
    expect(saRes.reason).toBe('super_admin');
    expect(saRes.hasSuperAdminAndShop).toBe(true);

    const salesRes = resolveMerchantLoginRoute({
      user: { uid: 'uid_sm', email: 'sm@sbkhush.com', emailVerified: true },
      isBlocked: false,
      isSuperAdmin: false,
      salesMember: { role: 'sales_manager', accountStatus: 'active' },
      workspaceResolutionState: 'ready',
      assignedShops: [],
      shopMemberships: [],
      pendingMerchantInvites: [],
    });
    expect(salesRes.destination).toBe('/sales-manager');
    expect(salesRes.reason).toBe('sales_portal');

    expect(canAccessPortalRoute('customer', '/select-shop')).toBe(true);
    expect(canAccessPortalRoute('customer', '/activate-shop')).toBe(true);
    expect(canAccessPortalRoute('customer', '/restricted')).toBe(true);
  });

  it('enforces verified-email activation & UID-first ownership across rules, backend, AuthContext, and UI', () => {
    const rules = readWorkspaceFile('firestore.rules');
    const authCtx = readWorkspaceFile('src/context/AuthContext.tsx');
    const dashCtx = readWorkspaceFile('src/dashboard/DashboardContext.tsx');
    const loginSrc = readWorkspaceFile('src/platform/LoginPage.tsx');
    const layoutSrc = readWorkspaceFile('src/dashboard/ShopDashboardLayout.tsx');
    const functionsSrc = readWorkspaceFile('functions/src/index.ts');
    const serverSrc = readWorkspaceFile('server.ts');

    // Rules enforce shopMembers & verified-email merchantInvitations claiming
    expect(rules).toContain('match /shopMembers/{memberId}');
    expect(rules).toContain('match /merchantInvitations/{inviteId}');
    expect(rules).toContain('request.auth.token.email_verified == true');

    // AuthContext queries UID-first fields, isolates activeShopId per UID, and tracks DB errors
    expect(authCtx).toContain("where('ownerUid', '==', uid)");
    expect(authCtx).toContain("where('merchantUid', '==', uid)");
    expect(authCtx).toContain("where('ownerId', '==', uid)");
    expect(authCtx).toContain("collection(db, 'shopMembers')");
    expect(authCtx).toContain("collection(db, 'merchantInvitations')");
    expect(authCtx).toContain('ACTIVE_SHOP_UID_STORAGE_KEY');
    expect(authCtx).toContain('handleMerchantLogin');
    expect(authCtx).toContain("setWorkspaceResolutionState('error')");

    // DashboardContext respects ownerUid & merchantUid alongside ownerId
    expect(dashCtx).toContain('s?.ownerUid === currentUser?.uid');
    expect(dashCtx).toContain('s?.merchantUid === currentUser?.uid');

    // LoginPage & ShopDashboardLayout use handleMerchantLogin and never misroute DB errors
    expect(loginSrc).toContain('handleMerchantLogin');
    expect(loginSrc).toContain("workspaceResolutionState === 'error'");
    expect(layoutSrc).toContain('retryWorkspaceResolution');
    expect(layoutSrc).toContain('/activate-shop');
    expect(layoutSrc).toContain('/select-shop');
    expect(layoutSrc).toContain('/restricted');

    // Backend functions & Express routes normalize email, require email_verified, and handle claims
    expect(functionsSrc).toContain('createShopAndAssignMerchantAdmin');
    expect(functionsSrc).toContain('assignOrTransferShopOwnerAdmin');
    expect(functionsSrc).toContain('claimMerchantInvitation');
    expect(functionsSrc).toContain('email_verified');
    expect(serverSrc).toContain("app.post('/api/super-admin/shops/create-assigned'");
    expect(serverSrc).toContain("app.post('/api/merchant/invitations/claim'");

    // UID-first prioritization & OAuth pre-assigned fallback checks
    const platformSrc = readWorkspaceFile('src/services/platformService.ts');
    expect(platformSrc).toContain('prioritizeShopLookupResults');
    expect(authCtx).toContain('prioritizeShopLookupResults');
    expect(serverSrc).toContain("['shops_public', shopId]");
    expect(serverSrc).toContain('claimedCount: activatedShopIds.length');
    expect(functionsSrc).toContain('[ownedByOwnerUid, ownedByMerchantUid, ownedByOwnerId]');
    expect(functionsSrc).toContain("db.collection('shops').where('merchantEmail', '==', em)");
  });

  it('prioritizeShopLookupResults strictly enforces ownerUid > merchantUid > ownerId > shopMembers > shopMemberships', () => {
    const uid = 'uid_oauth_merchant_1';
    const shopPrimary = makeShop({
      id: 'shop-primary',
      name: 'Primary OwnerUid Store',
      ownerUid: uid,
      merchantUid: uid,
      ownerId: uid,
    });
    const shopMerchantUidOnly = makeShop({
      id: 'shop-merchant-uid',
      name: 'MerchantUid Store',
      ownerUid: undefined,
      merchantUid: uid,
      ownerId: '',
    });
    const shopLegacyOwnerId = makeShop({
      id: 'shop-legacy-owner',
      name: 'Legacy OwnerId Store',
      ownerUid: undefined,
      merchantUid: undefined,
      ownerId: uid,
    });

    const staleStaffMember: ShopMemberRecord = {
      id: `shop-primary_${uid}`,
      shopId: 'shop-primary',
      shopName: 'Primary OwnerUid Store',
      shopSlug: 'shop-primary',
      uid,
      email: 'merchant@example.com',
      role: 'shop_staff',
      permissions: [],
      status: 'active',
      joinedAt: '2026-01-01T00:00:00.000Z',
    };
    const pureStaffMember: ShopMemberRecord = {
      id: `shop-staff-only_${uid}`,
      shopId: 'shop-staff-only',
      shopName: 'Staff Workspace',
      shopSlug: 'shop-staff-only',
      uid,
      email: 'merchant@example.com',
      role: 'manager',
      permissions: ['orders'],
      status: 'active',
      joinedAt: '2026-01-02T00:00:00.000Z',
    };
    const fallbackMembership: ShopMembership = {
      shopId: 'shop-membership-fallback',
      shopName: 'Fallback Membership Store',
      shopSlug: 'shop-membership-fallback',
      role: 'shop_admin',
      joinedAt: '2026-01-03T00:00:00.000Z',
    };

    const result = prioritizeShopLookupResults({
      uid,
      shopsByOwnerUid: [shopPrimary],
      shopsByMerchantUid: [shopPrimary, shopMerchantUidOnly],
      shopsByOwnerId: [shopPrimary, shopLegacyOwnerId],
      shopMembers: [staleStaffMember, pureStaffMember],
      userMemberships: [
        { shopId: 'shop-primary', shopName: 'Stale Name', shopSlug: 'shop-primary', role: 'shop_staff', joinedAt: '2026-01-01T00:00:00.000Z' },
        fallbackMembership,
      ],
    });

    expect(result.matchSourceByShopId['shop-primary']).toBe('ownerUid');
    expect(result.matchSourceByShopId['shop-merchant-uid']).toBe('merchantUid');
    expect(result.matchSourceByShopId['shop-legacy-owner']).toBe('ownerId');
    expect(result.matchSourceByShopId['shop-staff-only']).toBe('shopMembers');
    expect(result.matchSourceByShopId['shop-membership-fallback']).toBe('shopMemberships');

    // Deduplicated to 3 direct-owned shops in priority order
    expect(result.shops.map((s) => s.id)).toEqual([
      'shop-primary',
      'shop-merchant-uid',
      'shop-legacy-owner',
    ]);

    // Stale staff role never downgrades a direct ownerUid/merchantUid/ownerId owner
    const primaryMem = result.memberships.find((m) => m.shopId === 'shop-primary');
    expect(primaryMem?.role).toBe('shop_owner');
    expect(primaryMem?.shopName).toBe('Primary OwnerUid Store');

    // Non-owner memberships preserve their granular role
    expect(result.memberships.find((m) => m.shopId === 'shop-staff-only')?.role).toBe('manager');
    expect(result.memberships.find((m) => m.shopId === 'shop-membership-fallback')?.role).toBe('shop_admin');
  });
});
