import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_INDUSTRY_META, getIndustryPublicPrefix } from '../src/config/industryConfig';
import { BUSINESS_TYPE_OPTIONS, DEFAULT_SUBSCRIPTION_PLANS, getDefaultCategoriesForBusinessType } from '../src/data/seedData';
import { checkFeatureEntitlement } from '../src/services/entitlementService';
import { buildApiUrl, parseValidApiBaseUrl } from '../src/utils/apiClient';
import {
  RESTAURANT_THEMES,
  RESTAURANT_THEME_ORDER,
  pickReadableTextColor,
  resolveRestaurantTheme,
} from '../src/config/restaurantThemes';
import {
  ALL_RESTAURANT_PERMISSIONS,
  DEFAULT_INITIAL_TABLE_COUNT,
  DEFAULT_RESTAURANT_MAX_TABLES,
  buildDefaultRestaurantSettings,
  buildInitialRestaurantTables,
  buildRestaurantMenuUrl,
  buildRestaurantTableQrUrl,
  buildWhatsAppClickToChatUrl,
  calculateAuthoritativeRestaurantOrder,
  calculateRestaurantCartPreview,
  canSafelyDeleteRestaurantCategory,
  canSafelyDeleteRestaurantTable,
  canTransitionRestaurantOrderStatus,
  computeRestaurantReportMetrics,
  computeRestaurantSummaryTotals,
  detectReceiptMimeFromBytes,
  formatManualAccountCopyText,
  formatRestaurantOrderWhatsAppMessage,
  formatRestaurantTokenDocId,
  formatRestaurantTrackingDocId,
  getActiveManualPaymentAccounts,
  getEffectiveRestaurantAdminConfig,
  isConfiguredManualPaymentAccount,
  normalizePakistanWhatsAppPhone,
  validateManualReceiptFileMeta,
  validateManualTransactionId,
} from '../src/utils/restaurantDomain';
import {
  computeEasypaisaSignature,
  computeJazzCashSecureHash,
  computeSafepaySignature,
  getPaymentGatewayStatuses,
  verifyEasypaisaWebhookSignature,
  verifyJazzCashWebhookSignature,
  verifySafepayWebhookSignature,
} from '../src/utils/restaurantPayments';
import { getWhatsAppCloudApiStatus } from '../src/utils/restaurantWhatsapp';
import type {
  RestaurantMenuItem,
  RestaurantModifierGroup,
  RestaurantOrder,
  RestaurantPayment,
  RestaurantSettings,
} from '../src/types/restaurant';

const WORKSPACE_ROOT = process.cwd();
const sha256 = (s: string) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');

function makeMenuItem(overrides: Partial<RestaurantMenuItem> = {}): RestaurantMenuItem {
  const now = '2026-06-01T10:00:00.000Z';
  return {
    id: 'item_biryani',
    shopId: 'shop_1',
    categoryId: 'cat_rice',
    name: 'Chicken Biryani',
    slug: 'chicken-biryani',
    price: 650,
    isAvailable: true,
    isActive: true,
    modifierGroupIds: [],
    sortOrder: 1,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function makeModifierGroup(overrides: Partial<RestaurantModifierGroup> = {}): RestaurantModifierGroup {
  const now = '2026-06-01T10:00:00.000Z';
  return {
    id: 'mod_size',
    shopId: 'shop_1',
    name: 'Portion Size',
    type: 'variant',
    required: true,
    minSelect: 1,
    maxSelect: 1,
    options: [
      { id: 'opt_reg', name: 'Regular', priceDelta: 0, isAvailable: true },
      { id: 'opt_lg', name: 'Large', priceDelta: 250, isAvailable: true },
    ],
    isActive: true,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function makeOrder(overrides: Partial<RestaurantOrder> = {}): RestaurantOrder {
  const now = '2026-06-01T12:00:00.000Z';
  return {
    id: 'ord_1',
    shopId: 'shop_1',
    shopSlug: 'lahore-grill',
    orderNumber: 'ORD-260601-1001',
    trackingId: formatRestaurantTrackingDocId(sha256('trk-1')),
    trackingTokenHash: sha256('trk-1'),
    tableId: 'tbl_table-01',
    tableName: 'Table 01',
    tableSlug: 'table-01',
    customerName: 'Ali Khan',
    items: [
      {
        menuItemId: 'item_biryani',
        categoryId: 'cat_rice',
        name: 'Chicken Biryani',
        basePrice: 650,
        unitPrice: 650,
        quantity: 2,
        modifiersTotalPerUnit: 0,
        lineTotal: 1300,
        selectedModifiers: [],
      },
    ],
    subtotal: 1300,
    discountType: 'none',
    discountValue: 0,
    discountAmount: 0,
    taxRatePercent: 0,
    taxAmount: 0,
    serviceChargePercent: 0,
    serviceChargeAmount: 0,
    total: 1300,
    currency: 'PKR',
    status: 'new',
    paymentMethod: 'cash',
    paymentProvider: 'cash',
    paymentStatus: 'unpaid',
    statusHistory: [{ status: 'new', at: now }],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('SB Khush — Restaurant Digital Ordering Module', () => {
  // 1. Industry registration & no static demo menu seeding
  it('registers restaurant industry, public /r prefix, plan feature, and empty default categories', () => {
    expect(ALL_INDUSTRY_META.some((m) => m.id === 'restaurant')).toBe(true);
    expect(BUSINESS_TYPE_OPTIONS.some((o) => o.value === 'restaurant')).toBe(true);
    expect(getIndustryPublicPrefix('restaurant')).toBe('/r');
    expect(getDefaultCategoriesForBusinessType('restaurant')).toEqual([]);
    expect(ALL_RESTAURANT_PERMISSIONS).toHaveLength(9);
    for (const plan of DEFAULT_SUBSCRIPTION_PLANS) {
      expect(plan.features.restaurantModule).toBe(true);
    }
  });

  // 2. Default settings initialization
  it('builds safe PKR default restaurant settings without secrets or enabled online providers', () => {
    const s = buildDefaultRestaurantSettings({
      shopId: 'shop_1',
      name: 'Lahore Grill',
      contactPhone: '03001234567',
      city: 'Lahore',
    });
    expect(s.id).toBe('general');
    expect(s.currency).toBe('PKR');
    expect(s.currencySymbol).toBe('Rs.');
    expect(s.cashEnabled).toBe(true);
    expect(s.enabledOnlineProviders).toEqual([]);
    expect(s.isAcceptingOrders).toBe(true);
    expect(s.taxRatePercent).toBe(0);
    expect(s.discountType).toBe('none');
  });

  // 3. Auto-initialize 10 tables idempotently with unique tokens
  it('initializes Table 01–Table 10 idempotently with unique tokens and respects existing slugs', () => {
    const first = buildInitialRestaurantTables({
      shopId: 'shop_1',
      generateToken: (i) => `tok_unique_secret_${String(i).padStart(2, '0')}_abcdef`,
      hashToken: sha256,
    });
    expect(first).toHaveLength(10);
    expect(first[0].name).toBe('Table 01');
    expect(first[0].slug).toBe('table-01');
    expect(first[9].name).toBe('Table 10');
    expect(first[9].slug).toBe('table-10');
    expect(new Set(first.map((t) => t.qrToken)).size).toBe(10);
    expect(new Set(first.map((t) => t.qrTokenHash)).size).toBe(10);

    const existingSlugs = new Set(first.map((t) => t.slug));
    const second = buildInitialRestaurantTables({
      shopId: 'shop_1',
      existingSlugs,
      generateToken: (i) => `tok_retry_${i}`,
      hashToken: sha256,
    });
    expect(second).toHaveLength(0);
  });

  // 4. QR URL & Menu URL builder
  it('builds canonical QR ordering and browse-only menu URLs with optional base path', () => {
    const url = buildRestaurantTableQrUrl({
      origin: 'https://sbkhush.com/',
      basePath: '/',
      shopSlug: 'Lahore Grill',
      tableSlug: 'Table 04',
      qrToken: 'abc123tokenxyz',
    });
    expect(url).toBe('https://sbkhush.com/r/lahore-grill/t/table-04?token=abc123tokenxyz');

    const subPathMenu = buildRestaurantMenuUrl({
      origin: 'https://user.github.io',
      basePath: '/sb-khush/',
      shopSlug: 'karachi-chai',
    });
    expect(subPathMenu).toBe('https://user.github.io/sb-khush/r/karachi-chai/menu');
  });

  // 5. Hashed token & tracking document ID formats
  it('formats rtk_ and rtr_ hashed document IDs matching Firestore security rules', () => {
    const hash = sha256('sample-token-value');
    const tokenDocId = formatRestaurantTokenDocId(hash);
    const trackingDocId = formatRestaurantTrackingDocId(hash);
    expect(tokenDocId).toMatch(/^rtk_[a-f0-9]{64}$/);
    expect(trackingDocId).toMatch(/^rtr_[a-f0-9]{64}$/);
    expect(formatRestaurantTokenDocId(tokenDocId)).toBe(tokenDocId);
    expect(formatRestaurantTrackingDocId(trackingDocId)).toBe(trackingDocId);
  });

  // 6. Safe delete checks for tables & categories
  it('blocks deleting tables with active orders and categories containing items', () => {
    const activeOrder = makeOrder({ tableId: 'tbl_1', status: 'preparing' });
    const servedOrder = makeOrder({ tableId: 'tbl_2', status: 'served' });
    const cancelledOrder = makeOrder({ tableId: 'tbl_2', status: 'cancelled' });

    expect(canSafelyDeleteRestaurantTable('tbl_1', [activeOrder]).allowed).toBe(false);
    expect(canSafelyDeleteRestaurantTable('tbl_2', [servedOrder, cancelledOrder]).allowed).toBe(true);

    const dish = makeMenuItem({ categoryId: 'cat_1' });
    expect(canSafelyDeleteRestaurantCategory('cat_1', [dish]).allowed).toBe(false);
    expect(canSafelyDeleteRestaurantCategory('cat_empty', [dish]).allowed).toBe(true);
  });

  // 7. Availability & visibility enforcement
  it('rejects unavailable, inactive, or nonexistent menu items during authoritative checkout', () => {
    const outOfStock = makeMenuItem({ id: 'i_oos', isAvailable: false });
    const hidden = makeMenuItem({ id: 'i_hid', isActive: false });
    const menuMap = new Map<string, RestaurantMenuItem>([
      [outOfStock.id, outOfStock],
      [hidden.id, hidden],
    ]);
    const settings: Pick<
      RestaurantSettings,
      'taxRatePercent' | 'serviceChargePercent' | 'discountType' | 'discountValue' | 'discountLabel'
    > = { taxRatePercent: 0, serviceChargePercent: 0, discountType: 'none', discountValue: 0 };

    expect(() =>
      calculateAuthoritativeRestaurantOrder({
        requestedLines: [{ menuItemId: 'i_oos', quantity: 1 }],
        menuItemsById: menuMap,
        modifierGroupsById: new Map(),
        settings,
      })
    ).toThrow(/out of stock/i);

    expect(() =>
      calculateAuthoritativeRestaurantOrder({
        requestedLines: [{ menuItemId: 'i_hid', quantity: 1 }],
        menuItemsById: menuMap,
        modifierGroupsById: new Map(),
        settings,
      })
    ).toThrow(/no longer available/i);

    expect(() =>
      calculateAuthoritativeRestaurantOrder({
        requestedLines: [{ menuItemId: 'i_missing', quantity: 1 }],
        menuItemsById: menuMap,
        modifierGroupsById: new Map(),
        settings,
      })
    ).toThrow(/no longer available/i);
  });

  // 8. Required & maxSelect modifier validation
  it('enforces required variants and maximum selections on add-on groups', () => {
    const sizeGroup = makeModifierGroup({ id: 'g_size', required: true, minSelect: 1, maxSelect: 1 });
    const addonGroup = makeModifierGroup({
      id: 'g_addons',
      name: 'Extras',
      type: 'addon',
      required: false,
      minSelect: 0,
      maxSelect: 1,
      options: [
        { id: 'a1', name: 'Raita', priceDelta: 80, isAvailable: true },
        { id: 'a2', name: 'Salad', priceDelta: 100, isAvailable: true },
      ],
    });
    const item = makeMenuItem({ id: 'i_1', modifierGroupIds: ['g_size', 'g_addons'] });
    const menuMap = new Map([[item.id, item]]);
    const modMap = new Map([
      [sizeGroup.id, sizeGroup],
      [addonGroup.id, addonGroup],
    ]);
    const settings = { taxRatePercent: 0, serviceChargePercent: 0, discountType: 'none' as const, discountValue: 0 };

    // Missing required variant
    expect(() =>
      calculateAuthoritativeRestaurantOrder({
        requestedLines: [{ menuItemId: 'i_1', quantity: 1 }],
        menuItemsById: menuMap,
        modifierGroupsById: modMap,
        settings,
      })
    ).toThrow(/Portion Size/);

    // Exceeds maxSelect on addons
    expect(() =>
      calculateAuthoritativeRestaurantOrder({
        requestedLines: [
          {
            menuItemId: 'i_1',
            quantity: 1,
            selectedModifiers: [
              { groupId: 'g_size', optionId: 'opt_lg' },
              { groupId: 'g_addons', optionId: 'a1' },
              { groupId: 'g_addons', optionId: 'a2' },
            ],
          },
        ],
        menuItemsById: menuMap,
        modifierGroupsById: modMap,
        settings,
      })
    ).toThrow(/at most 1/i);
  });

  // 9. Cart preview calculation
  it('computes cart preview with modifiers, discount, tax, and service charge', () => {
    const preview = calculateRestaurantCartPreview(
      [
        {
          lineKey: 'k1',
          menuItemId: 'i1',
          name: 'Pizza',
          basePrice: 1000,
          quantity: 2,
          selectedModifiers: [
            {
              groupId: 'g1',
              groupName: 'Crust',
              optionId: 'o1',
              optionName: 'Cheese Burst',
              priceDelta: 200,
              type: 'addon',
            },
          ],
        },
      ],
      {
        discountType: 'percentage',
        discountValue: 10,
        taxRatePercent: 16,
        serviceChargePercent: 5,
      }
    );
    // Subtotal = (1000 + 200) * 2 = 2400; discount 10% = 240; taxable = 2160
    // Tax 16% = 345.6; service 5% = 108; total = 2613.6
    expect(preview.itemCount).toBe(2);
    expect(preview.subtotal).toBe(2400);
    expect(preview.discountAmount).toBe(240);
    expect(preview.taxAmount).toBe(345.6);
    expect(preview.serviceChargeAmount).toBe(108);
    expect(preview.total).toBe(2613.6);
  });

  // 10. Fixed discount capped at subtotal (no negative totals)
  it('caps fixed and percentage discounts at subtotal and never yields negative totals', () => {
    const fixed = computeRestaurantSummaryTotals({
      items: [],
      subtotal: 500,
      discountType: 'fixed',
      discountValue: 2000,
      taxRatePercent: 16,
    });
    expect(fixed.discountAmount).toBe(500);
    expect(fixed.taxAmount).toBe(0);
    expect(fixed.total).toBe(0);

    const pct = computeRestaurantSummaryTotals({
      items: [],
      subtotal: 500,
      discountType: 'percentage',
      discountValue: 250,
    });
    expect(pct.discountValue).toBe(100);
    expect(pct.discountAmount).toBe(500);
    expect(pct.total).toBe(0);
  });

  // 11. Invalid checkout payloads rejected
  it('rejects empty cart and invalid quantities', () => {
    const item = makeMenuItem();
    const menuMap = new Map([[item.id, item]]);
    const settings = { taxRatePercent: 0, serviceChargePercent: 0, discountType: 'none' as const, discountValue: 0 };

    expect(() =>
      calculateAuthoritativeRestaurantOrder({
        requestedLines: [],
        menuItemsById: menuMap,
        modifierGroupsById: new Map(),
        settings,
      })
    ).toThrow(/at least one/i);

    expect(() =>
      calculateAuthoritativeRestaurantOrder({
        requestedLines: [{ menuItemId: item.id, quantity: 0 }],
        menuItemsById: menuMap,
        modifierGroupsById: new Map(),
        settings,
      })
    ).toThrow(/valid quantity/i);

    expect(() =>
      calculateAuthoritativeRestaurantOrder({
        requestedLines: [{ menuItemId: item.id, quantity: 100 }],
        menuItemsById: menuMap,
        modifierGroupsById: new Map(),
        settings,
      })
    ).toThrow(/valid quantity/i);
  });

  // 12. Tampered client prices ignored
  it('ignores tampered client-supplied prices and recomputes strictly from catalog records', () => {
    const sizeGroup = makeModifierGroup();
    const item = makeMenuItem({ price: 800, modifierGroupIds: [sizeGroup.id] });
    const tamperedLine: any = {
      menuItemId: item.id,
      quantity: 2,
      price: 1,
      unitPrice: 1,
      lineTotal: 2,
      selectedModifiers: [{ groupId: sizeGroup.id, optionId: 'opt_lg', priceDelta: 0 }],
    };
    const res = calculateAuthoritativeRestaurantOrder({
      requestedLines: [tamperedLine],
      menuItemsById: new Map([[item.id, item]]),
      modifierGroupsById: new Map([[sizeGroup.id, sizeGroup]]),
      settings: { taxRatePercent: 0, serviceChargePercent: 0, discountType: 'none', discountValue: 0 },
    });
    expect(res.items[0].basePrice).toBe(800);
    expect(res.items[0].modifiersTotalPerUnit).toBe(250);
    expect(res.items[0].unitPrice).toBe(1050);
    expect(res.total).toBe(2100);
  });

  // 13. Immutable order item snapshot
  it('produces order item snapshots unaffected by later menu price mutations', () => {
    const item = makeMenuItem({ price: 500, name: 'Karahi' });
    const res = calculateAuthoritativeRestaurantOrder({
      requestedLines: [{ menuItemId: item.id, quantity: 1 }],
      menuItemsById: new Map([[item.id, item]]),
      modifierGroupsById: new Map(),
      settings: { taxRatePercent: 0, serviceChargePercent: 0, discountType: 'none', discountValue: 0 },
    });
    item.price = 1999;
    item.name = 'Renamed Karahi';
    expect(res.items[0].name).toBe('Karahi');
    expect(res.items[0].unitPrice).toBe(500);
    expect(res.items[0].lineTotal).toBe(500);
  });

  // 14. Strict order status transitions
  it('enforces valid order lifecycle transitions and blocks transitions out of terminal states', () => {
    expect(canTransitionRestaurantOrderStatus('new', 'accepted')).toBe(true);
    expect(canTransitionRestaurantOrderStatus('new', 'rejected')).toBe(true);
    expect(canTransitionRestaurantOrderStatus('new', 'served')).toBe(false);
    expect(canTransitionRestaurantOrderStatus('accepted', 'preparing')).toBe(true);
    expect(canTransitionRestaurantOrderStatus('preparing', 'ready')).toBe(true);
    expect(canTransitionRestaurantOrderStatus('ready', 'served')).toBe(true);
    expect(canTransitionRestaurantOrderStatus('served', 'cancelled')).toBe(false);
    expect(canTransitionRestaurantOrderStatus('cancelled', 'accepted')).toBe(false);
    expect(canTransitionRestaurantOrderStatus('rejected', 'preparing')).toBe(false);
    expect(canTransitionRestaurantOrderStatus('new', 'new')).toBe(false);
  });

  // 15. Paid-only revenue analytics
  it('counts strictly paymentStatus === paid in collected revenue and excludes unpaid/pending/refunded/cancelled', () => {
    const now = new Date('2026-06-01T14:00:00.000Z');
    const orders: RestaurantOrder[] = [
      makeOrder({ id: 'o1', total: 1000, paymentMethod: 'cash', paymentStatus: 'paid', status: 'served' }),
      makeOrder({ id: 'o2', total: 1500, paymentMethod: 'online', paymentStatus: 'paid', status: 'served' }),
      makeOrder({ id: 'o3', total: 900, paymentMethod: 'cash', paymentStatus: 'unpaid', status: 'preparing' }),
      makeOrder({ id: 'o4', total: 700, paymentMethod: 'online', paymentStatus: 'pending', status: 'new' }),
      makeOrder({ id: 'o5', total: 600, paymentMethod: 'cash', paymentStatus: 'unpaid', status: 'cancelled' }),
      makeOrder({ id: 'o6', total: 400, paymentMethod: 'cash', paymentStatus: 'refunded', status: 'cancelled' }),
    ];
    const payments: RestaurantPayment[] = [
      {
        id: 'p_ref',
        shopId: 'shop_1',
        orderId: 'o6',
        orderNumber: 'ORD-6',
        method: 'cash',
        provider: 'cash',
        amount: 400,
        refundedAmount: 400,
        currency: 'PKR',
        status: 'refunded',
        transactionRef: 'REF-6',
        createdAt: '2026-06-01T12:00:00.000Z',
        updatedAt: '2026-06-01T12:00:00.000Z',
      },
    ];
    const metrics = computeRestaurantReportMetrics({ orders, payments, now });
    expect(metrics.collectedRevenue).toBe(2500);
    expect(metrics.cashPaidRevenue).toBe(1000);
    expect(metrics.onlinePaidRevenue).toBe(1500);
    expect(metrics.paidOrdersCount).toBe(2);
    expect(metrics.averageOrderValue).toBe(1250);
    expect(metrics.pendingPaymentAmount).toBe(1600);
    expect(metrics.refundedAmount).toBe(400);
    expect(metrics.cancelledOrdersCount).toBe(2);
  });

  // 16. Safepay, JazzCash & Easypaisa HMAC-SHA256 verification
  it('verifies valid Safepay, JazzCash, and Easypaisa HMAC-SHA256 webhook signatures and rejects tampered payloads', () => {
    const rawBody = JSON.stringify({ event: 'payment.succeeded', data: { tracker: 'trk_123' } });
    const spSecret = 'whsec_test_safepay_123';
    const spSig = computeSafepaySignature(rawBody, spSecret);
    expect(verifySafepayWebhookSignature({ rawBody, signatureHeader: spSig, webhookSecret: spSecret })).toBe(true);
    expect(verifySafepayWebhookSignature({ rawBody: `${rawBody} `, signatureHeader: spSig, webhookSecret: spSecret })).toBe(false);
    expect(verifySafepayWebhookSignature({ rawBody, signatureHeader: 'bad', webhookSecret: spSecret })).toBe(false);

    const jcSalt = 'jc_salt_987';
    const jcFields: Record<string, string> = {
      pp_Amount: '150000',
      pp_ResponseCode: '000',
      pp_TxnRefNo: 'T20260601001',
    };
    jcFields.pp_SecureHash = computeJazzCashSecureHash(jcFields, jcSalt);
    expect(verifyJazzCashWebhookSignature({ fields: jcFields, integritySalt: jcSalt })).toBe(true);
    expect(
      verifyJazzCashWebhookSignature({
        fields: { ...jcFields, pp_Amount: '100' },
        integritySalt: jcSalt,
      })
    ).toBe(false);

    const epKey = 'ep_hash_key_555';
    const epFields: Record<string, string> = {
      orderRefNum: 'ORD-55',
      transactionAmount: '1200.00',
      transactionStatus: 'PAID',
    };
    const epSig = computeEasypaisaSignature(epFields, epKey);
    expect(verifyEasypaisaWebhookSignature({ fields: epFields, signatureHeader: epSig, hashKey: epKey })).toBe(true);
    expect(
      verifyEasypaisaWebhookSignature({
        fields: { ...epFields, transactionAmount: '1.00' },
        signatureHeader: epSig,
        hashKey: epKey,
      })
    ).toBe(false);
  });

  // 17. Webhook replay event ID determinism & WhatsApp status when unset
  it('derives deterministic idempotency/replay hashes and reports WhatsApp Cloud API unconfigured when env is missing', () => {
    const keyA = `idem_${sha256('checkout-attempt-uuid-1')}`;
    const keyB = `idem_${sha256('checkout-attempt-uuid-1')}`;
    const keyC = `idem_${sha256('checkout-attempt-uuid-2')}`;
    expect(keyA).toBe(keyB);
    expect(keyA).not.toBe(keyC);
    expect(keyA).toMatch(/^idem_[a-f0-9]{64}$/);

    const waStatus = getWhatsAppCloudApiStatus();
    expect(waStatus.requiresBlazeOrNodeServer).toBe(true);
    if (!process.env.WHATSAPP_CLOUD_API_TOKEN) {
      expect(waStatus.configured).toBe(false);
      expect(waStatus.missingEnvVars).toContain('WHATSAPP_CLOUD_API_TOKEN');
    }
  });

  // 18. WhatsApp phone normalization & message formatting
  it('normalizes Pakistani WhatsApp numbers and formats click-to-chat order summaries', () => {
    expect(normalizePakistanWhatsAppPhone('0300-1234567')).toBe('923001234567');
    expect(normalizePakistanWhatsAppPhone('+92 321 9876543')).toBe('923219876543');
    expect(normalizePakistanWhatsAppPhone('3001234567')).toBe('923001234567');

    const msg = formatRestaurantOrderWhatsAppMessage(makeOrder(), 'Lahore Grill', 'new');
    expect(msg).toContain('Lahore Grill');
    expect(msg).toContain('ORD-260601-1001');
    expect(msg).toContain('Table 01');
    expect(msg).toContain('2x Chicken Biryani');
    expect(msg).toContain('UNPAID');

    const url = buildWhatsAppClickToChatUrl('03001234567', msg);
    expect(url.startsWith('https://wa.me/923001234567?text=')).toBe(true);
  });

  // 19. Super Admin config & entitlement checks (no hardcoded 10-table permanent lock)
  it('defaults maxTables to 500 dynamically while honoring explicit Super Admin limits and enabled toggle', () => {
    expect(DEFAULT_INITIAL_TABLE_COUNT).toBe(10);
    expect(DEFAULT_RESTAURANT_MAX_TABLES).toBe(500);
    expect(getEffectiveRestaurantAdminConfig(null)).toMatchObject({
      enabled: true,
      maxTables: 500,
      onlinePaymentsEnabled: false,
      whatsappEnabled: true,
    });
    expect(getEffectiveRestaurantAdminConfig({ maxTables: 9999 }).maxTables).toBe(500);
    expect(getEffectiveRestaurantAdminConfig({ maxTables: 0 }).maxTables).toBe(500);
    expect(getEffectiveRestaurantAdminConfig({ maxTables: 25, onlinePaymentsEnabled: true })).toMatchObject({
      maxTables: 25,
      onlinePaymentsEnabled: true,
    });

    const plan = DEFAULT_SUBSCRIPTION_PLANS[0];
    const allowed = checkFeatureEntitlement(
      { plan, shop: { id: 's1', restaurantConfig: { enabled: true, maxTables: 10, onlinePaymentsEnabled: false, whatsappEnabled: true } } as any },
      'restaurantModule'
    );
    expect(allowed.allowed).toBe(true);

    const blocked = checkFeatureEntitlement(
      { plan, shop: { id: 's1', restaurantConfig: { enabled: false, maxTables: 10, onlinePaymentsEnabled: false, whatsappEnabled: true } } as any },
      'restaurantModule'
    );
    expect(blocked.allowed).toBe(false);
    expect(blocked.reason).toBe('plan_locked');
  });

  // 20. Firestore security rules & blueprint hardening checks
  it('enforces tenant isolation, restaurantConfig lock, hashed tokens, and no-secret rules in firestore.rules', () => {
    const rules = fs.readFileSync(path.join(WORKSPACE_ROOT, 'firestore.rules'), 'utf-8');
    expect(rules).toContain("!('restaurantConfig' in incoming())");
    expect(rules).toContain("'restaurantConfig'");
    expect(rules).toContain('function hasNoSecretFields(data)');
    expect(rules).toContain('match /restaurantTableTokens/{tokenDocId}');
    expect(rules).toContain("tokenDocId.matches('^rtk_[a-f0-9]{64}$')");
    expect(rules).toContain('match /restaurantOrders/{orderId}');
    expect(rules).toContain('allow get: if isValidId(orderId) && isShopMember(shopId);');
    expect(rules).toContain("incoming().status == 'new'");
    expect(rules).toContain("incoming().paymentStatus in ['unpaid', 'pending', 'pending_verification']");
    expect(rules).toContain("hasShopPermission(shopId, 'restaurant_payments')");
    expect(rules).toContain('match /restaurantOrderTracking/{trackingId}');
    expect(rules).toContain("trackingId.matches('^rtr_[a-f0-9]{64}$')");
    expect(rules).toContain('match /restaurantOrderIdempotency/{idemKey}');
    expect(rules).toContain('match /restaurantPayments/{paymentId}');
    expect(rules).toContain('match /restaurantPaymentProofs/{proofId}');
    expect(rules).toContain('match /restaurantWebhookEvents/{eventId}');
    expect(rules).toContain('allow read, write: if isValidId(eventId) && isSuperAdmin();');
  });

  // 21. Optional integration env vars excluded from .env.example
  it('excludes unavailable optional payment, WhatsApp, and service account env vars from .env.example', () => {
    const envExample = fs.readFileSync(path.join(WORKSPACE_ROOT, '.env.example'), 'utf-8');
    const forbiddenKeys = [
      'JAZZCASH_ENV',
      'JAZZCASH_MERCHANT_ID',
      'JAZZCASH_PASSWORD',
      'JAZZCASH_INTEGRITY_SALT',
      'EASYPAISA_ENV',
      'EASYPAISA_STORE_ID',
      'EASYPAISA_HASH_KEY',
      'SAFEPAY_API_KEY',
      'SAFEPAY_SECRET_KEY',
      'SAFEPAY_WEBHOOK_SECRET',
      'WHATSAPP_API_VERSION',
      'WHATSAPP_CLOUD_API_TOKEN',
      'WHATSAPP_PHONE_NUMBER_ID',
      'FIREBASE_SERVICE_ACCOUNT',
      'FIREBASE_SERVICE_ACCOUNT_JSON',
    ];
    for (const key of forbiddenKeys) {
      expect(envExample).not.toMatch(new RegExp(`^\\s*${key}\\s*=`, 'm'));
    }

    const paymentsPage = fs.readFileSync(
      path.join(WORKSPACE_ROOT, 'src/dashboard/restaurant/RestaurantPaymentsPage.tsx'),
      'utf-8'
    );
    expect(paymentsPage).toContain('Not Configured');
    expect(paymentsPage).not.toContain('FIREBASE_SERVICE_ACCOUNT_JSON');

    const whatsappPage = fs.readFileSync(
      path.join(WORKSPACE_ROOT, 'src/dashboard/restaurant/RestaurantWhatsappPage.tsx'),
      'utf-8'
    );
    expect(whatsappPage).toContain('Not Connected');
  });

  // 22. Cash works while unconfigured online gateways stay disabled
  it('keeps cash settings enabled and reports unconfigured online gateways safely without env vars', () => {
    const defaults = buildDefaultRestaurantSettings({
      shopId: 'rest_env_test',
      name: 'Karachi Spice',
    });
    expect(defaults.cashEnabled).toBe(true);
    expect(defaults.enabledOnlineProviders).toEqual([]);
    const statuses = getPaymentGatewayStatuses();
    expect(statuses.length).toBe(3);
    for (const st of statuses) {
      expect(['safepay', 'jazzcash', 'easypaisa']).toContain(st.provider);
      expect(st.configured).toBe(false);
    }
  });

  // 23. Restaurant menu fallback & typed error states
  it('uses Promise.allSettled fallback, typed error codes, and Retry UI for public restaurant menus', () => {
    const svc = fs.readFileSync(
      path.join(WORKSPACE_ROOT, 'src/services/restaurantService.ts'),
      'utf-8'
    );
    expect(svc).toContain('class RestaurantMenuError');
    expect(svc).toContain('resolvePublicRestaurantFromFirestore');
    expect(svc).toContain('Promise.allSettled');
    expect(svc).toContain("'RESTAURANT_NOT_FOUND'");
    expect(svc).toContain("'INVALID_QR_TOKEN'");
    expect(svc).toContain("'TABLE_INACTIVE'");

    const page = fs.readFileSync(
      path.join(WORKSPACE_ROOT, 'src/pages/RestaurantPublicStorefrontPage.tsx'),
      'utf-8'
    );
    expect(page).toContain('Restaurant Not Found');
    expect(page).toContain('Invalid Table QR Code');
    expect(page).toContain('Menu items have not been added yet.');
    expect(page).toContain('Retry');
  });

  // 24. New store registration race-condition & stale-closure guards
  it('guards AuthContext, RegisterShopPage, and DashboardContext against signup blank-dashboard races', () => {
    const authCtx = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/context/AuthContext.tsx'), 'utf-8');
    expect(authCtx).toContain('membershipLoadSeqRef');
    expect(authCtx).toContain('expectedShopId');
    expect(authCtx).toContain('uidOverride');
    expect(authCtx).toContain('backoffMs');

    const regPage = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/platform/RegisterShopPage.tsx'), 'utf-8');
    expect(regPage).toContain('pendingSyncShop');
    expect(regPage).toContain('Retry Opening Dashboard');
    expect(regPage).toContain('handleRetryDashboardSync');

    const dashCtx = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/dashboard/DashboardContext.tsx'), 'utf-8');
    expect(dashCtx).toContain('settledShopId');
    expect(dashCtx).toContain('workspaceLoadSeqRef');
    expect(dashCtx).toContain('isTransitioningShop');
  });

  // 25. API base URL validation rejects CLI commands and malformed strings
  it('rejects CLI commands and malformed VITE_API_BASE_URL values so relative routes are never broken', () => {
    const cli = parseValidApiBaseUrl('firebase functions:secrets:set CNIC_HMAC_SECRET --project primeval-objective-t8chg');
    expect(cli.url).toBe('');
    expect(cli.warning).toBeTruthy();

    expect(parseValidApiBaseUrl('').url).toBe('');
    expect(parseValidApiBaseUrl('api.sbkhush.com').url).toBe('');
    expect(parseValidApiBaseUrl('/relative/api').url).toBe('');
    expect(parseValidApiBaseUrl('javascript:alert(1)').url).toBe('');
    expect(parseValidApiBaseUrl('https://api.sbkhush.com/').url).toBe('https://api.sbkhush.com');
    expect(parseValidApiBaseUrl('http://localhost:3000').url).toBe('http://localhost:3000');

    expect(
      buildApiUrl('/api/restaurant/orders', 'firebase functions:secrets:set CNIC_HMAC_SECRET --project primeval-objective-t8chg')
    ).toBe('/api/restaurant/orders');
    expect(buildApiUrl('/api/restaurant/orders', 'https://api.sbkhush.com/')).toBe(
      'https://api.sbkhush.com/api/restaurant/orders'
    );
  });

  // 26. Dynamic table scaling beyond 10 (10 -> 11 -> 12 -> 20)
  it('supports creating 11th, 12th, and 20th+ tables with unique IDs, slugs, and QR tokens', () => {
    const initial10 = buildInitialRestaurantTables({
      shopId: 'rest_scale',
      count: 10,
      generateToken: (i) => `tok_${i}_${'a'.repeat(24)}`,
      hashToken: (tok) => sha256(tok),
    });
    expect(initial10.length).toBe(10);

    const existingSlugs = new Set(initial10.map((t) => t.slug));
    const expanded20 = buildInitialRestaurantTables({
      shopId: 'rest_scale',
      count: 20,
      existingSlugs,
      generateToken: (i) => `tok_${i}_${'b'.repeat(24)}`,
      hashToken: (tok) => sha256(tok),
    });
    expect(expanded20.length).toBe(10);
    expect(expanded20[0].name).toBe('Table 11');
    expect(expanded20[1].name).toBe('Table 12');
    expect(expanded20[9].name).toBe('Table 20');

    const combined = [...initial10, ...expanded20];
    expect(new Set(combined.map((t) => t.id)).size).toBe(20);
    expect(new Set(combined.map((t) => t.slug)).size).toBe(20);
    expect(new Set(combined.map((t) => t.qrToken)).size).toBe(20);
    expect(new Set(combined.map((t) => t.qrTokenHash)).size).toBe(20);

    const tablesPage = fs.readFileSync(
      path.join(WORKSPACE_ROOT, 'src/dashboard/restaurant/RestaurantTablesAndQrPages.tsx'),
      'utf-8'
    );
    expect(tablesPage).toContain('handleRefresh');
    expect(tablesPage).toContain('setQrPreviewTarget');
    expect(tablesPage).toContain('setHistoryTarget');
    expect(tablesPage).toContain('statusFilter');
    expect(tablesPage).toContain('searchTerm');
  });

  // 27. All 8 restaurant storefront themes resolve independently with accessible contrast
  it('resolves all 8 restaurant public themes independently with readable contrast and custom overrides', () => {
    expect(RESTAURANT_THEME_ORDER).toEqual([
      'pakistani',
      'fast_food',
      'bbq',
      'chinese',
      'cafe',
      'fine_dining',
      'bakery_desserts',
      'custom',
    ]);

    for (const id of RESTAURANT_THEME_ORDER) {
      const resolved = resolveRestaurantTheme({ themeId: id });
      expect(resolved.id).toBe(id);
      expect(resolved.name.length).toBeGreaterThan(2);
      expect(resolved.primaryColor).toMatch(/^#[0-9A-F]{6}$/);
      expect(RESTAURANT_THEMES[id].displayFont.length).toBeGreaterThan(2);
    }

    const bbq = resolveRestaurantTheme({ themeId: 'bbq' });
    expect(bbq.isDark).toBe(true);
    expect(bbq.textPrimary.toUpperCase()).not.toBe(bbq.pageBg.toUpperCase());

    const custom = resolveRestaurantTheme({
      themeId: 'custom',
      primaryColor: '#ffdd00',
      themeAccentColor: '#1e3a8a',
      themeLayout: 'compact',
      themeTagline: 'Hand-spun desserts nightly',
    });
    expect(custom.primaryColor).toBe('#FFDD00');
    expect(custom.primaryTextColor).toBe('#0F172A');
    expect(pickReadableTextColor('#065F46')).toBe('#FFFFFF');
    expect(custom.layout).toBe('compact');
    expect(custom.tagline).toBe('Hand-spun desserts nightly');

    // Unknown themeId falls back safely to pakistani
    expect(resolveRestaurantTheme({ themeId: 'nonexistent' as any }).id).toBe('pakistani');

    const settingsPage = fs.readFileSync(
      path.join(WORKSPACE_ROOT, 'src/dashboard/restaurant/RestaurantSettingsPage.tsx'),
      'utf-8'
    );
    expect(settingsPage).toContain('Public Storefront Theme');
    expect(settingsPage).toContain('Live Preview (before saving)');
  });

  // 28. Order submission fallback, table-slug match & retry error UI
  it('enforces resilient Firestore order fallback, tableSlug matching, and inline checkout error retry UI', () => {
    const svc = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/services/restaurantService.ts'), 'utf-8');
    expect(svc).toContain('This QR code does not match the selected table.');
    expect(svc).toContain('[RestaurantOrder] Falling back to authorized Firestore order placement:');
    expect(svc).toContain('err instanceof TypeError');

    const page = fs.readFileSync(
      path.join(WORKSPACE_ROOT, 'src/pages/RestaurantPublicStorefrontPage.tsx'),
      'utf-8'
    );
    expect(page).toContain('orderSubmitError');
    expect(page).toContain('Retry Placing Order');
    expect(page).toContain('resolveRestaurantTheme');
  });

  // 29. App Check optional key guard & invitation reachability fallback
  it('guards optional App Check initialization and preserves invitation CORS fallthrough', () => {
    const fbCfg = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/firebase/config.ts'), 'utf-8');
    expect(fbCfg).toContain('isValidRecaptchaSiteKey');
    expect(fbCfg).toContain('Firebase App Check is optional and was skipped');

    const platSvc = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/services/platformService.ts'), 'utf-8');
    expect(platSvc).toContain('isCloudFunctionReachabilityError');
    expect(platSvc).toContain('/fetch|cors|network|failed to fetch/i');
  });

  // 30. Manual payment account configuration & active filtering
  it('validates JazzCash, Easypaisa, and Bank Transfer manual accounts and hides unconfigured or inactive methods', () => {
    expect(
      isConfiguredManualPaymentAccount({
        id: 'jazzcash_manual',
        provider: 'jazzcash_manual',
        label: 'JazzCash Manual Transfer',
        enabled: false,
        accountTitle: 'Ali Khan',
        accountNumber: '03001234567',
      })
    ).toBe(false);

    expect(
      isConfiguredManualPaymentAccount({
        id: 'bank_transfer',
        provider: 'bank_transfer',
        label: 'Bank Transfer',
        enabled: true,
        accountTitle: 'Spice Kitchen',
        accountNumber: '1234567890',
        bankName: '',
      })
    ).toBe(false);

    const active = getActiveManualPaymentAccounts({
      manualPaymentAccounts: {
        jazzcash_manual: {
          id: 'jazzcash_manual',
          provider: 'jazzcash_manual',
          label: 'JazzCash Manual Transfer',
          enabled: true,
          accountTitle: 'Spice Kitchen',
          accountNumber: '03001234567',
          walletProvider: 'JazzCash',
        },
        easypaisa_manual: {
          id: 'easypaisa_manual',
          provider: 'easypaisa_manual',
          label: 'Easypaisa Manual Transfer',
          enabled: true,
          accountTitle: '',
          accountNumber: '03451234567',
        },
        bank_transfer: {
          id: 'bank_transfer',
          provider: 'bank_transfer',
          label: 'Bank Transfer',
          enabled: true,
          accountTitle: 'Spice Kitchen Pvt Ltd',
          accountNumber: '0101010101',
          iban: 'PK00MEZN0000000101010101',
          bankName: 'Meezan Bank',
        },
      },
    });

    expect(active.map((a) => a.provider)).toEqual(['jazzcash_manual', 'bank_transfer']);

    const copyText = formatManualAccountCopyText(active[1], 2450, 'ORD-1002');
    expect(copyText).toContain('Bank: Meezan Bank');
    expect(copyText).toContain('Account Title: Spice Kitchen Pvt Ltd');
    expect(copyText).toContain('IBAN: PK00MEZN0000000101010101');
    expect(copyText).toContain('Rs. 2,450');
    expect(copyText).toContain('ORD-1002');
  });

  // 31. Receipt file metadata & magic-byte validation
  it('allows valid JPG/JPEG/PNG/PDF receipts and blocks executables, double extensions, oversized files, and spoofed bytes', () => {
    expect(
      validateManualReceiptFileMeta({ name: 'receipt.jpg', type: 'image/jpeg', size: 120_000 }).ok
    ).toBe(true);
    expect(
      validateManualReceiptFileMeta({ name: 'receipt.jpeg', type: 'image/jpg', size: 220_000 }).ok
    ).toBe(true);
    expect(
      validateManualReceiptFileMeta({ name: 'slip.png', type: 'image/png', size: 500_000 }).ok
    ).toBe(true);
    expect(
      validateManualReceiptFileMeta({ name: 'bank-receipt.pdf', type: 'application/pdf', size: 900_000 }).ok
    ).toBe(true);

    // Blocked executables / double extensions / oversize / MIME mismatch / missing file
    expect(
      validateManualReceiptFileMeta({ name: 'malware.exe', type: 'application/octet-stream', size: 5000 }).ok
    ).toBe(false);
    expect(
      validateManualReceiptFileMeta({ name: 'receipt.php.jpg', type: 'image/jpeg', size: 5000 }).ok
    ).toBe(false);
    expect(
      validateManualReceiptFileMeta({ name: 'receipt.html', type: 'text/html', size: 5000 }).ok
    ).toBe(false);
    expect(
      validateManualReceiptFileMeta({ name: 'huge.png', type: 'image/png', size: 6 * 1024 * 1024 }).ok
    ).toBe(false);
    expect(
      validateManualReceiptFileMeta({ name: 'fake.jpg', type: 'application/pdf', size: 5000 }).ok
    ).toBe(false);
    expect(
      validateManualReceiptFileMeta({ name: 'empty.jpg', type: 'image/jpeg', size: 0 }).ok
    ).toBe(false);

    // Magic byte detection
    expect(detectReceiptMimeFromBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]))).toBe('image/jpeg');
    expect(detectReceiptMimeFromBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png');
    expect(detectReceiptMimeFromBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e]))).toBe('application/pdf');
    expect(detectReceiptMimeFromBytes(new TextEncoder().encode('<?php system($_GET["c"]); ?>'))).toBeNull();
    expect(detectReceiptMimeFromBytes(new TextEncoder().encode('<script>alert(1)</script>'))).toBeNull();
  });

  // 32. Transaction ID validation
  it('validates manual payment transaction references strictly', () => {
    expect(validateManualTransactionId('TID-987654321').ok).toBe(true);
    expect(validateManualTransactionId('  ab  ').ok).toBe(false);
    expect(validateManualTransactionId('').ok).toBe(false);
    expect(validateManualTransactionId('TXN<script>123').ok).toBe(false);
    expect(validateManualTransactionId('A'.repeat(81)).ok).toBe(false);
  });

  // 33. Manual payment reporting strictly counts only verified paid orders as collected revenue
  it('breaks down Cash, JazzCash Manual, Easypaisa Manual, and Bank Transfer while excluding unverified/rejected/refunded orders from revenue', () => {
    const sampleOrders: RestaurantOrder[] = [
      makeOrder({ id: 'o1', shopId: 'shop_rep', orderNumber: 'ORD-1', paymentMethod: 'cash', paymentProvider: 'cash', paymentStatus: 'paid', total: 1000 }),
      makeOrder({ id: 'o2', shopId: 'shop_rep', orderNumber: 'ORD-2', paymentMethod: 'manual', paymentProvider: 'jazzcash_manual', paymentStatus: 'paid', total: 1500 }),
      makeOrder({ id: 'o3', shopId: 'shop_rep', orderNumber: 'ORD-3', paymentMethod: 'manual', paymentProvider: 'easypaisa_manual', paymentStatus: 'paid', total: 2000 }),
      makeOrder({ id: 'o4', shopId: 'shop_rep', orderNumber: 'ORD-4', paymentMethod: 'manual', paymentProvider: 'bank_transfer', paymentStatus: 'paid', total: 2500 }),
      makeOrder({ id: 'o5', shopId: 'shop_rep', orderNumber: 'ORD-5', paymentMethod: 'manual', paymentProvider: 'jazzcash_manual', paymentStatus: 'pending_verification', total: 3000 }),
      makeOrder({ id: 'o6', shopId: 'shop_rep', orderNumber: 'ORD-6', paymentMethod: 'manual', paymentProvider: 'bank_transfer', paymentStatus: 'rejected', total: 4000 }),
      makeOrder({ id: 'o7', shopId: 'shop_rep', orderNumber: 'ORD-7', paymentMethod: 'manual', paymentProvider: 'easypaisa_manual', paymentStatus: 'refund_pending', total: 500 }),
    ];

    const samplePayments: RestaurantPayment[] = [
      {
        id: 'p_ref',
        shopId: 'shop_rep',
        orderId: 'o8',
        orderNumber: 'ORD-8',
        method: 'manual',
        provider: 'bank_transfer',
        status: 'refunded',
        amount: 700,
        refundedAmount: 700,
        currency: 'PKR',
        transactionRef: 'REF-1',
        createdAt: '2026-06-15T12:00:00.000Z',
        updatedAt: '2026-06-15T12:10:00.000Z',
      },
    ];

    const rep = computeRestaurantReportMetrics({ orders: sampleOrders, payments: samplePayments });
    expect(rep.collectedRevenue).toBe(7000);
    expect(rep.cashPaidRevenue).toBe(1000);
    expect(rep.jazzcashManualCollected).toBe(1500);
    expect(rep.easypaisaManualCollected).toBe(2000);
    expect(rep.bankTransferCollected).toBe(2500);
    expect(rep.manualTotalCollected).toBe(6000);
    expect(rep.pendingVerificationAmount).toBe(3000);
    expect(rep.pendingVerificationCount).toBe(1);
    expect(rep.rejectedPaymentAmount).toBe(4000);
    expect(rep.rejectedPaymentCount).toBe(1);
    expect(rep.refundPendingAmount).toBe(500);
    expect(rep.refundPendingCount).toBe(1);
    expect(rep.refundedAmount).toBe(700);
  });

  // 34. WhatsApp summary formats manual transfer status clearly
  it('formats manual payment method and pending verification status cleanly in WhatsApp order messages', () => {
    const order = makeOrder({
      id: 'ord_man',
      orderNumber: 'ORD-2026-77',
      tableName: 'Table 4',
      tableSlug: 'table-4',
      customerName: 'Usman',
      total: 1200,
      paymentMethod: 'manual',
      paymentProvider: 'jazzcash_manual',
      paymentStatus: 'pending_verification',
      paymentReference: 'TID-554433',
    });
    const msg = formatRestaurantOrderWhatsAppMessage(order, 'Karachi Grill');
    expect(msg).toContain('Pending Verification');
  });

  // 35. Private storage rules, zero public URLs, and resubmission guard checks
  it('enforces private receipt rules in storage.rules & firestore.rules and avoids getDownloadURL in manual payment code', () => {
    const storageRules = fs.readFileSync(path.join(WORKSPACE_ROOT, 'storage.rules'), 'utf-8');
    expect(storageRules).toContain('function isValidRestaurantReceiptUpload(fileName)');
    expect(storageRules).toContain('match /shops/{shopId}/restaurant_payments/{orderId}/{fileName}');
    expect(storageRules).toContain('allow read: if isShopMember(shopId);');
    expect(storageRules).toContain("request.resource.contentType.matches('image/(jpeg|jpg|png)|application/pdf')");
    expect(storageRules).toContain('allow update: if false;');
    expect(storageRules).toContain('allow delete: if isSuperAdmin();');

    const fsRules = fs.readFileSync(path.join(WORKSPACE_ROOT, 'firestore.rules'), 'utf-8');
    expect(fsRules).toContain("'proofStoragePath', 'proofUrl', 'proofDownloadUrl', 'base64Data'");
    expect(fsRules).toContain("existing().paymentStatus == 'rejected'");
    expect(fsRules).toContain("incoming().paymentStatus == 'pending_verification'");
    expect(fsRules).toContain('get(/databases/$(database)/documents/shops/$(shopId)/restaurantOrders/$(incoming().orderId)).data.trackingTokenHash == incoming().trackingTokenHash');

    const paymentsPage = fs.readFileSync(
      path.join(WORKSPACE_ROOT, 'src/dashboard/restaurant/RestaurantPaymentsPage.tsx'),
      'utf-8'
    );
    expect(paymentsPage).toContain('loadPrivateRestaurantReceiptBlob');
    expect(paymentsPage).toContain('URL.revokeObjectURL');
    expect(paymentsPage).toContain('Manual Payment Verification Queue');
    expect(paymentsPage).toContain('Manual Transfer Accounts');
    expect(paymentsPage).toContain('Request Replacement Receipt');
    expect(paymentsPage).not.toContain('getDownloadURL');

    const storageSvc = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/services/storageService.ts'), 'utf-8');
    const receiptSection = storageSvc.slice(storageSvc.indexOf('export async function uploadRestaurantPaymentReceipt'));
    expect(receiptSection).not.toContain('getDownloadURL');
    expect(receiptSection).toContain('getBlob');

    const storefrontPage = fs.readFileSync(
      path.join(WORKSPACE_ROOT, 'src/pages/RestaurantPublicStorefrontPage.tsx'),
      'utf-8'
    );
    expect(storefrontPage).toContain('submitManualRestaurantOrder');
    expect(storefrontPage).toContain('resubmitManualPaymentProof');
    expect(storefrontPage).toContain('Copy Account Details');
  });
});


