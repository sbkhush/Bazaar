import crypto from 'node:crypto';
import type { Express, Request, Response } from 'express';
import {
  restCommitWrites,
  restGetDoc,
  restListCollection,
  restQueryWhereEqual,
  restSetDoc,
  type RestWriteOp,
} from '../utils/firestoreRestServer';
import {
  DEFAULT_INITIAL_TABLE_COUNT,
  buildDefaultRestaurantSettings,
  buildInitialRestaurantTables,
  buildWhatsAppClickToChatUrl,
  calculateAuthoritativeRestaurantOrder,
  canTransitionRestaurantOrderStatus,
  formatRestaurantOrderWhatsAppMessage,
  formatRestaurantTokenDocId,
  formatRestaurantTrackingDocId,
  generateOrderNumber,
  getEffectiveRestaurantAdminConfig,
  roundPkr,
  sanitizeRestaurantSlug,
  sanitizeRestaurantText,
} from '../utils/restaurantDomain';
import {
  createOnlinePaymentSession,
  getGatewayStatus,
  getPaymentGatewayStatuses,
  isSupportedOnlineProvider,
  verifyEasypaisaWebhookSignature,
  verifyJazzCashWebhookSignature,
  verifySafepayWebhookSignature,
} from '../utils/restaurantPayments';
import {
  getWhatsAppCloudApiStatus,
  sendWhatsAppCloudTextMessage,
} from '../utils/restaurantWhatsapp';
import type {
  RestaurantCategory,
  RestaurantMenuItem,
  RestaurantModifierGroup,
  RestaurantNotificationLog,
  RestaurantOrder,
  RestaurantOrderStatus,
  RestaurantOrderTrackingPublic,
  RestaurantPayment,
  RestaurantPrivateIntegrations,
  RestaurantSettings,
  RestaurantTable,
  RestaurantTablePublicToken,
} from '../types/restaurant';

export interface RestaurantRouteVerifiedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  idToken: string;
  claims: Record<string, any>;
}

export interface RestaurantRoutesDeps {
  verifyFirebaseIdToken: (bearerHeader?: string) => Promise<RestaurantRouteVerifiedUser | null>;
  isAuthorizedSuperAdmin: (user: RestaurantRouteVerifiedUser) => Promise<boolean>;
  checkRateLimit: (ip: string, bucket: string, maxRequests: number, windowMs: number) => boolean;
  stripUndefined: <T>(obj: T) => T;
}

type RawBodyRequest = Request & { rawBody?: string };

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(String(input), 'utf8').digest('hex');
}

function randomHex(bytes = 24): string {
  return crypto.randomBytes(bytes).toString('hex');
}

function isSafeRedirectUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return true;
    if (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function sanitizeId(raw: unknown, maxLen = 120): string {
  const s = String(raw || '').trim();
  if (!s || s.length > maxLen) return '';
  return /^[a-zA-Z0-9_\-.]+$/.test(s) ? s : '';
}

function firstNameOf(fullName: string): string {
  const parts = sanitizeRestaurantText(fullName, 120).split(' ').filter(Boolean);
  return parts[0] || 'Guest';
}

function toTrackingPublic(
  order: RestaurantOrder,
  estimatedPrepMinutes?: number
): RestaurantOrderTrackingPublic {
  return {
    id: order.trackingId,
    shopId: order.shopId,
    orderId: order.id,
    orderNumber: order.orderNumber,
    tableName: order.tableName,
    tableSlug: order.tableSlug,
    customerFirstName: firstNameOf(order.customerName),
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentProvider: order.paymentProvider,
    paymentStatus: order.paymentStatus,
    items: order.items.map((it) => ({
      name: it.name,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      lineTotal: it.lineTotal,
      selectedModifiers: it.selectedModifiers,
      ...(it.specialInstructions ? { specialInstructions: it.specialInstructions } : {}),
    })),
    subtotal: order.subtotal,
    discountAmount: order.discountAmount,
    taxAmount: order.taxAmount,
    ...(order.serviceChargeAmount ? { serviceChargeAmount: order.serviceChargeAmount } : {}),
    total: order.total,
    currency: 'PKR',
    ...(estimatedPrepMinutes ? { estimatedPrepMinutes } : {}),
    ...(order.cancellationReason ? { cancellationReason: order.cancellationReason } : {}),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

let cachedServiceToken: { token: string; expiresAtMs: number } | null = null;

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

/**
 * Optional Google Cloud service account OAuth2 token exchange for server-to-server webhook
 * finalization. Returns null cleanly when FIREBASE_SERVICE_ACCOUNT_JSON is not configured.
 */
async function getServiceAccountAccessToken(): Promise<string | null> {
  const raw = String(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (!raw) return null;
  if (cachedServiceToken && cachedServiceToken.expiresAtMs > Date.now() + 60_000) {
    return cachedServiceToken.token;
  }
  try {
    const parsed = JSON.parse(raw) as { client_email?: string; private_key?: string };
    const clientEmail = String(parsed.client_email || '').trim();
    const privateKey = String(parsed.private_key || '').replace(/\\n/g, '\n');
    if (!clientEmail || !privateKey) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const payload = base64UrlEncode(
      JSON.stringify({
        iss: clientEmail,
        scope: 'https://www.googleapis.com/auth/datastore',
        aud: 'https://oauth2.googleapis.com/token',
        iat: nowSec,
        exp: nowSec + 3600,
      })
    );
    const unsigned = `${header}.${payload}`;
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(unsigned);
    signer.end();
    const signature = base64UrlEncode(signer.sign(privateKey));
    const assertion = `${unsigned}.${signature}`;

    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!json.access_token) return null;
    cachedServiceToken = {
      token: json.access_token,
      expiresAtMs: Date.now() + Math.min(3300, Number(json.expires_in || 3000)) * 1000,
    };
    return cachedServiceToken.token;
  } catch {
    return null;
  }
}

async function resolvePublicShopBySlug(rawSlug: string): Promise<{
  shopId: string;
  shopPublic: Record<string, any>;
} | null> {
  const slug = sanitizeRestaurantSlug(rawSlug, '');
  if (!slug || slug.length < 2) return null;
  const slugDoc = await restGetDoc<Record<string, any>>(['shop_slugs', slug]).catch((err) => {
    console.warn('[restaurant/resolve] shop_slugs lookup failed:', slug, err?.message || err);
    return null;
  });
  const candidateId = sanitizeId(slugDoc?.shopId || slug, 80);
  if (!candidateId) return null;
  const shopPublic = await restGetDoc<Record<string, any>>(['shops_public', candidateId]).catch((err) => {
    console.error('[restaurant/resolve] shops_public lookup failed:', candidateId, err?.message || err);
    return null;
  });
  if (!shopPublic) return null;
  return { shopId: candidateId, shopPublic };
}

export function buildRestaurantBootstrapOps(params: {
  shopId: string;
  name: string;
  contactPhone?: string;
  contactEmail?: string;
  address?: string;
  city?: string;
  nowIso?: string;
  count?: number;
}): RestWriteOp[] {
  const nowIso = params.nowIso || new Date().toISOString();
  const settings = buildDefaultRestaurantSettings({
    shopId: params.shopId,
    name: params.name,
    contactPhone: params.contactPhone,
    contactEmail: params.contactEmail,
    address: params.address,
    city: params.city,
    nowIso,
  });
  const tables = buildInitialRestaurantTables({
    shopId: params.shopId,
    count: params.count ?? DEFAULT_INITIAL_TABLE_COUNT,
    generateToken: () => randomHex(24),
    hashToken: (token) => sha256Hex(token),
    nowIso,
  });

  const ops: RestWriteOp[] = [
    {
      type: 'set',
      pathSegments: ['shops', params.shopId, 'restaurantSettings', 'general'],
      data: settings as unknown as Record<string, unknown>,
    },
  ];

  for (const t of tables) {
    ops.push({
      type: 'set',
      pathSegments: ['shops', params.shopId, 'restaurantTables', t.id],
      data: t as unknown as Record<string, unknown>,
    });
    const tokenDoc: RestaurantTablePublicToken = {
      id: formatRestaurantTokenDocId(t.qrTokenHash),
      shopId: params.shopId,
      tableId: t.id,
      tableName: t.name,
      tableSlug: t.slug,
      isActive: t.isActive,
      capacity: t.capacity,
      updatedAt: nowIso,
    };
    ops.push({
      type: 'set',
      pathSegments: ['shops', params.shopId, 'restaurantTableTokens', tokenDoc.id],
      data: tokenDoc as unknown as Record<string, unknown>,
    });
  }
  return ops;
}

export function registerRestaurantRoutes(app: Express, deps: RestaurantRoutesDeps): void {
  const { verifyFirebaseIdToken, isAuthorizedSuperAdmin, checkRateLimit, stripUndefined } = deps;

  async function requireShopAccess(
    req: Request,
    res: Response,
    shopId: string,
    requiredPerms: string[]
  ): Promise<{
    user: RestaurantRouteVerifiedUser;
    isSuperAdmin: boolean;
    role: string;
    shop: Record<string, any>;
  } | null> {
    const cleanShopId = sanitizeId(shopId, 80);
    if (!cleanShopId) {
      res.status(400).json({ error: 'Valid shopId is required.' });
      return null;
    }
    const user = await verifyFirebaseIdToken(req.headers.authorization);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return null;
    }
    const isSuper = await isAuthorizedSuperAdmin(user);
    const shop = await restGetDoc<Record<string, any>>(['shops', cleanShopId], user.idToken).catch(() => null);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found.' });
      return null;
    }
    if (isSuper) {
      return { user, isSuperAdmin: true, role: 'super_admin', shop };
    }
    if (shop.ownerId === user.uid || shop.ownerUid === user.uid || shop.merchantUid === user.uid) {
      return { user, isSuperAdmin: false, role: 'shop_owner', shop };
    }
    const staff = await restGetDoc<Record<string, any>>(
      ['shops', cleanShopId, 'staff', user.uid],
      user.idToken
    ).catch(() => null);
    if (!staff || staff.status !== 'active') {
      res.status(403).json({ error: 'Forbidden: You are not an active member of this shop.' });
      return null;
    }
    if (staff.role === 'shop_owner' || staff.role === 'shop_admin') {
      return { user, isSuperAdmin: false, role: String(staff.role), shop };
    }
    const perms = Array.isArray(staff.permissions) ? (staff.permissions as string[]) : [];
    const allowed = requiredPerms.length === 0 || requiredPerms.some((p) => perms.includes(p));
    if (!allowed) {
      res.status(403).json({ error: 'Forbidden: Missing required restaurant permission.' });
      return null;
    }
    return { user, isSuperAdmin: false, role: String(staff.role || 'shop_staff'), shop };
  }

  // ------------------------------------------------------------------
  // 1. PUBLIC RESOLVE: Menu & optional table QR token validation
  // ------------------------------------------------------------------
  app.get('/api/restaurant/public/resolve', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip, 'restaurant-resolve', 90, 60_000)) {
      return res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
    }
    try {
      const shopSlug = String(req.query.shopSlug || '').trim();
      const tableSlug = String(req.query.tableSlug || '').trim();
      const token = String(req.query.token || '').trim();

      const resolved = await resolvePublicShopBySlug(shopSlug);
      if (!resolved) {
        return res.status(404).json({ error: 'Restaurant not found.', code: 'RESTAURANT_NOT_FOUND' });
      }
      const { shopId, shopPublic } = resolved;
      if (shopPublic.status === 'suspended' || shopPublic.status === 'inactive') {
        return res.status(403).json({
          error: 'This restaurant storefront is currently unavailable.',
          code: 'RESTAURANT_UNAVAILABLE',
        });
      }

      const [settingsDoc, categories, menuItems, modifierGroups] = await Promise.all([
        restGetDoc<RestaurantSettings>(['shops', shopId, 'restaurantSettings', 'general']).catch((err) => {
          console.warn('[restaurant/resolve] settings missing/unreadable:', shopId, err?.message || err);
          return null;
        }),
        restQueryWhereEqual<RestaurantCategory>('restaurantCategories', 'isActive', true, undefined, {
          parentSegments: ['shops', shopId],
          limitCount: 200,
        }).catch((err) => {
          console.warn('[restaurant/resolve] categories read failed:', shopId, err?.message || err);
          return [];
        }),
        restQueryWhereEqual<RestaurantMenuItem>('restaurantMenu', 'isActive', true, undefined, {
          parentSegments: ['shops', shopId],
          limitCount: 500,
        }).catch((err) => {
          console.warn('[restaurant/resolve] menu read failed:', shopId, err?.message || err);
          return [];
        }),
        restQueryWhereEqual<RestaurantModifierGroup>('restaurantModifierGroups', 'isActive', true, undefined, {
          parentSegments: ['shops', shopId],
          limitCount: 200,
        }).catch((err) => {
          console.warn('[restaurant/resolve] modifierGroups read failed:', shopId, err?.message || err);
          return [];
        }),
      ]);

      const settings: RestaurantSettings =
        settingsDoc ||
        buildDefaultRestaurantSettings({
          shopId,
          name: String(shopPublic.name || 'Restaurant'),
          contactPhone: String(shopPublic.publicContactPhone || ''),
          contactEmail: String(shopPublic.publicSupportEmail || ''),
          address: String(shopPublic.storefrontAddress || ''),
          city: String(shopPublic.city || ''),
          logoUrl: String(shopPublic.logoUrl || ''),
        });

      let tablePayload: {
        id: string;
        name: string;
        slug: string;
        capacity?: number;
        zone?: string;
      } | null = null;

      if (tableSlug || token) {
        if (!token || token.length < 16) {
          return res.status(400).json({ error: 'Invalid or missing table QR token.', code: 'INVALID_QR_TOKEN' });
        }
        const tokenDocId = formatRestaurantTokenDocId(sha256Hex(token));
        const tokenDoc = await restGetDoc<RestaurantTablePublicToken>([
          'shops',
          shopId,
          'restaurantTableTokens',
          tokenDocId,
        ]).catch(() => null);
        const cleanTableSlug = sanitizeRestaurantSlug(tableSlug, '');
        if (!tokenDoc || (cleanTableSlug && tokenDoc.tableSlug !== cleanTableSlug)) {
          return res.status(404).json({
            error: 'This table QR code is invalid or has been regenerated. Please scan the latest QR code on your table.',
            code: 'INVALID_QR_TOKEN',
          });
        }
        if (tokenDoc.isActive === false) {
          return res.status(403).json({
            error: `${tokenDoc.tableName} is currently inactive. Please contact restaurant staff.`,
            code: 'TABLE_INACTIVE',
          });
        }
        tablePayload = {
          id: tokenDoc.tableId,
          name: tokenDoc.tableName,
          slug: tokenDoc.tableSlug,
          ...(tokenDoc.capacity ? { capacity: tokenDoc.capacity } : {}),
          ...(tokenDoc.zone ? { zone: tokenDoc.zone } : {}),
        };
      }

      const gatewayStatuses = getPaymentGatewayStatuses();
      const onlineProviders = (settings.enabledOnlineProviders || [])
        .filter((p) => isSupportedOnlineProvider(p))
        .map((p) => {
          const st = gatewayStatuses.find((g) => g.provider === p);
          return {
            provider: p,
            label: st?.label || p,
            enabled: Boolean(st?.configured),
          };
        })
        .filter((p) => p.enabled);

      return res.json({
        shop: {
          id: shopId,
          slug: String(shopPublic.slug || shopSlug),
          name: String(shopPublic.name || settings.name),
          logoUrl: String(shopPublic.logoUrl || settings.logoUrl || ''),
          city: String(shopPublic.city || settings.city || ''),
          status: String(shopPublic.status || 'active'),
        },
        settings,
        table: tablePayload,
        categories: categories
          .filter((c) => c.isActive !== false)
          .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)),
        menuItems: menuItems.sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)),
        modifierGroups: modifierGroups.filter((g) => g.isActive !== false),
        paymentOptions: {
          cash: settings.cashEnabled !== false,
          onlineProviders,
        },
      });
    } catch (err: any) {
      return res.status(err?.status || 500).json({ error: err?.message || 'Failed to load restaurant menu.' });
    }
  });

  // ------------------------------------------------------------------
  // 2. PUBLIC ORDER SUBMISSION (Authoritative server-side pricing)
  // ------------------------------------------------------------------
  app.post('/api/restaurant/orders', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip, 'restaurant-order-create', 25, 60_000)) {
      return res.status(429).json({ error: 'Too many order submissions. Please wait a moment.' });
    }
    try {
      const body = req.body || {};
      const shopSlug = String(body.shopSlug || '').trim();
      const tableSlug = String(body.tableSlug || '').trim();
      const tableToken = String(body.tableToken || '').trim();
      const customerName = sanitizeRestaurantText(body.customerName, 120);
      const customerPhone = sanitizeRestaurantText(body.customerPhone || '', 30);
      const notes = sanitizeRestaurantText(body.notes || '', 500);
      const paymentMethod = body.paymentMethod === 'online' ? 'online' : 'cash';
      const requestedProvider = String(body.paymentProvider || '').trim().toLowerCase();
      const idempotencyKey = sanitizeRestaurantText(body.idempotencyKey || '', 128);
      const requestedLines = Array.isArray(body.items) ? body.items : [];

      if (!customerName || customerName.length < 1) {
        return res.status(400).json({ error: 'Please enter your name to place an order.' });
      }
      if (!tableToken || tableToken.length < 16) {
        return res.status(400).json({ error: 'Please scan a valid table QR code before ordering.' });
      }

      const resolved = await resolvePublicShopBySlug(shopSlug);
      if (!resolved) {
        return res.status(404).json({ error: 'Restaurant not found.' });
      }
      const { shopId, shopPublic } = resolved;
      if (shopPublic.status === 'suspended' || shopPublic.status === 'inactive') {
        return res.status(403).json({ error: 'This restaurant is currently unavailable.' });
      }

      // Duplicate submission prevention via hashed idempotency key
      const idemDocId = idempotencyKey.length >= 8 ? `idem_${sha256Hex(idempotencyKey)}` : '';
      if (idemDocId) {
        const existingIdem = await restGetDoc<Record<string, any>>([
          'shops',
          shopId,
          'restaurantOrderIdempotency',
          idemDocId,
        ]).catch(() => null);
        if (existingIdem?.orderId && existingIdem?.trackingId) {
          const existingTracking = await restGetDoc<RestaurantOrderTrackingPublic>([
            'shops',
            shopId,
            'restaurantOrderTracking',
            String(existingIdem.trackingId),
          ]).catch(() => null);
          return res.status(200).json({
            ok: true,
            duplicate: true,
            orderId: existingIdem.orderId,
            orderNumber: existingIdem.orderNumber,
            trackingId: existingIdem.trackingId,
            tracking: existingTracking,
          });
        }
      }

      const tokenDocId = formatRestaurantTokenDocId(sha256Hex(tableToken));
      const tokenDoc = await restGetDoc<RestaurantTablePublicToken>([
        'shops',
        shopId,
        'restaurantTableTokens',
        tokenDocId,
      ]).catch(() => null);
      const cleanTableSlug = sanitizeRestaurantSlug(tableSlug, '');
      if (!tokenDoc || (cleanTableSlug && tokenDoc.tableSlug !== cleanTableSlug)) {
        return res.status(403).json({ error: 'Invalid or expired table QR code. Please rescan your table QR.' });
      }
      if (tokenDoc.isActive === false) {
        return res.status(403).json({ error: `${tokenDoc.tableName} is currently inactive.` });
      }

      const [settingsDoc, menuItems, modifierGroups] = await Promise.all([
        restGetDoc<RestaurantSettings>(['shops', shopId, 'restaurantSettings', 'general']).catch(() => null),
        restQueryWhereEqual<RestaurantMenuItem>('restaurantMenu', 'isActive', true, undefined, {
          parentSegments: ['shops', shopId],
          limitCount: 500,
        }),
        restQueryWhereEqual<RestaurantModifierGroup>('restaurantModifierGroups', 'isActive', true, undefined, {
          parentSegments: ['shops', shopId],
          limitCount: 200,
        }).catch(() => []),
      ]);

      const settings: RestaurantSettings =
        settingsDoc ||
        buildDefaultRestaurantSettings({
          shopId,
          name: String(shopPublic.name || 'Restaurant'),
        });

      if (settings.isAcceptingOrders === false) {
        return res.status(403).json({ error: 'This restaurant is not accepting online orders right now.' });
      }
      if (settings.requireCustomerPhone && !customerPhone) {
        return res.status(400).json({ error: 'Phone number is required by this restaurant.' });
      }

      let paymentProvider: RestaurantOrder['paymentProvider'] = 'cash';
      if (paymentMethod === 'cash') {
        if (settings.cashEnabled === false) {
          return res.status(400).json({ error: 'Cash payment is disabled for this restaurant.' });
        }
      } else {
        if (!isSupportedOnlineProvider(requestedProvider)) {
          return res.status(400).json({ error: 'Please choose a supported online payment gateway.' });
        }
        if (!(settings.enabledOnlineProviders || []).includes(requestedProvider)) {
          return res.status(400).json({ error: 'The selected online payment gateway is not enabled.' });
        }
        const gw = getGatewayStatus(requestedProvider);
        if (!gw.configured) {
          return res.status(503).json({
            error: `${gw.label} is not yet activated. Please choose Cash or try again later.`,
          });
        }
        paymentProvider = requestedProvider;
      }

      const menuItemsById = new Map<string, RestaurantMenuItem>();
      for (const m of menuItems) menuItemsById.set(m.id, m);
      const modifierGroupsById = new Map<string, RestaurantModifierGroup>();
      for (const g of modifierGroups) modifierGroupsById.set(g.id, g);

      let calculated;
      try {
        calculated = calculateAuthoritativeRestaurantOrder({
          requestedLines,
          menuItemsById,
          modifierGroupsById,
          settings,
        });
      } catch (calcErr: any) {
        return res.status(400).json({ error: calcErr?.message || 'Invalid order items.' });
      }

      const nowIso = new Date().toISOString();
      const orderId = `ord_${Date.now()}_${randomHex(4)}`;
      const orderNumber = generateOrderNumber('ORD');
      const trackingToken = randomHex(24);
      const trackingTokenHash = sha256Hex(trackingToken);
      const trackingId = formatRestaurantTrackingDocId(trackingTokenHash);

      const orderDoc: RestaurantOrder = stripUndefined({
        id: orderId,
        shopId,
        shopSlug: String(shopPublic.slug || shopSlug),
        orderNumber,
        idempotencyKey: idempotencyKey || undefined,
        trackingId,
        trackingTokenHash,
        tableId: tokenDoc.tableId,
        tableName: tokenDoc.tableName,
        tableSlug: tokenDoc.tableSlug,
        customerName,
        customerPhone: customerPhone || undefined,
        notes: notes || undefined,
        items: calculated.items,
        subtotal: calculated.subtotal,
        discountType: calculated.discountType,
        discountValue: calculated.discountValue,
        discountAmount: calculated.discountAmount,
        discountLabel: calculated.discountLabel,
        taxRatePercent: calculated.taxRatePercent,
        taxAmount: calculated.taxAmount,
        serviceChargePercent: calculated.serviceChargePercent,
        serviceChargeAmount: calculated.serviceChargeAmount,
        total: calculated.total,
        currency: 'PKR',
        status: 'new',
        paymentMethod,
        paymentProvider,
        paymentStatus: paymentMethod === 'cash' ? 'unpaid' : 'pending',
        statusHistory: [
          {
            status: 'new',
            at: nowIso,
            actor: 'customer',
            note: `Placed from ${tokenDoc.tableName}`,
          },
        ],
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      const trackingDoc = stripUndefined(toTrackingPublic(orderDoc, settings.estimatedPrepMinutes));
      const notifId = `ntf_rord_${orderId}`;
      const notifMessage = `${tokenDoc.tableName} · ${customerName} · ${calculated.items.reduce(
        (s, i) => s + i.quantity,
        0
      )} item(s) · Rs. ${Math.round(calculated.total).toLocaleString('en-PK')}`.slice(0, 240);

      const writes: RestWriteOp[] = [
        {
          type: 'create',
          pathSegments: ['shops', shopId, 'restaurantOrders', orderId],
          data: orderDoc as unknown as Record<string, unknown>,
        },
        {
          type: 'create',
          pathSegments: ['shops', shopId, 'restaurantOrderTracking', trackingId],
          data: trackingDoc as unknown as Record<string, unknown>,
        },
        {
          type: 'create',
          pathSegments: ['shops', shopId, 'notifications', notifId],
          data: {
            id: notifId,
            title: `New Table Order ${orderNumber}`,
            message: notifMessage,
            type: 'order',
            isRead: false,
            link: '/dashboard/restaurant/orders',
            createdAt: nowIso,
          },
        },
      ];

      if (idemDocId) {
        writes.push({
          type: 'create',
          pathSegments: ['shops', shopId, 'restaurantOrderIdempotency', idemDocId],
          data: {
            id: idemDocId,
            shopId,
            orderId,
            orderNumber,
            trackingId,
            createdAt: nowIso,
          },
        });
      }

      await restCommitWrites(writes);

      const formattedMsg = formatRestaurantOrderWhatsAppMessage(orderDoc, settings.name, 'new');
      const whatsappClickToChatUrl =
        settings.whatsappFallbackEnabled && settings.whatsappOrderNumber
          ? buildWhatsAppClickToChatUrl(settings.whatsappOrderNumber, formattedMsg)
          : undefined;

      // Best-effort automated WhatsApp Cloud API notification (requires service account + Meta credentials)
      const serviceToken = await getServiceAccountAccessToken();
      if (serviceToken) {
        try {
          const [shopDoc, integrations] = await Promise.all([
            restGetDoc<Record<string, any>>(['shops', shopId], serviceToken).catch(() => null),
            restGetDoc<RestaurantPrivateIntegrations>(
              ['shops', shopId, 'restaurantSettings', 'integrations'],
              serviceToken
            ).catch(() => null),
          ]);
          const adminCfg = getEffectiveRestaurantAdminConfig(shopDoc?.restaurantConfig);
          const targetPhone = integrations?.whatsappBusinessPhone || settings.whatsappOrderNumber || '';
          if (adminCfg.whatsappEnabled && integrations?.notifyOnNew && targetPhone) {
            const sendRes = await sendWhatsAppCloudTextMessage({
              toPhone: targetPhone,
              body: formattedMsg,
              overridePhoneNumberId: integrations.whatsappPhoneNumberId,
            });
            const logDoc: RestaurantNotificationLog = stripUndefined({
              id: `rwa_${Date.now()}_${randomHex(3)}`,
              shopId,
              orderId,
              orderNumber,
              channel: 'whatsapp_cloud_api',
              event: 'new',
              recipientPhone: targetPhone,
              messagePreview: formattedMsg.slice(0, 300),
              status: sendRes.ok ? 'sent' : sendRes.status,
              providerMessageId: sendRes.ok ? sendRes.providerMessageId : undefined,
              errorMessage: sendRes.ok ? undefined : sendRes.error,
              createdAt: new Date().toISOString(),
            });
            await restSetDoc(
              ['shops', shopId, 'restaurantNotifications', logDoc.id],
              logDoc as unknown as Record<string, unknown>,
              serviceToken
            ).catch(() => {});
          }
        } catch {
          // Non-blocking notification attempt
        }
      }

      return res.status(201).json({
        ok: true,
        orderId,
        orderNumber,
        trackingId,
        trackingToken,
        tracking: trackingDoc,
        totals: {
          subtotal: calculated.subtotal,
          discountAmount: calculated.discountAmount,
          taxAmount: calculated.taxAmount,
          serviceChargeAmount: calculated.serviceChargeAmount,
          total: calculated.total,
        },
        ...(whatsappClickToChatUrl ? { whatsappClickToChatUrl } : {}),
      });
    } catch (err: any) {
      return res.status(err?.status || 500).json({ error: err?.message || 'Failed to place order.' });
    }
  });

  // ------------------------------------------------------------------
  // 3. PUBLIC ORDER TRACKING (Token-scoped, zero PII)
  // ------------------------------------------------------------------
  app.get('/api/restaurant/orders/track', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip, 'restaurant-track', 90, 60_000)) {
      return res.status(429).json({ error: 'Too many requests.' });
    }
    try {
      const shopSlug = String(req.query.shopSlug || '').trim();
      const orderId = sanitizeId(req.query.orderId || '', 120);
      const token = String(req.query.token || '').trim();
      const rawTrackingId = String(req.query.trackingId || '').trim();

      const resolved = await resolvePublicShopBySlug(shopSlug);
      if (!resolved) {
        return res.status(404).json({ error: 'Restaurant not found.' });
      }
      const trackingId = /^rtr_[a-f0-9]{64}$/.test(rawTrackingId)
        ? rawTrackingId
        : token.length >= 16
        ? formatRestaurantTrackingDocId(sha256Hex(token))
        : '';
      if (!trackingId) {
        return res.status(400).json({ error: 'Valid tracking token is required.' });
      }

      const trackingDoc = await restGetDoc<RestaurantOrderTrackingPublic>([
        'shops',
        resolved.shopId,
        'restaurantOrderTracking',
        trackingId,
      ]).catch(() => null);
      if (!trackingDoc || (orderId && trackingDoc.orderId !== orderId)) {
        return res.status(404).json({ error: 'Order tracking record not found.' });
      }
      return res.json({ ok: true, tracking: trackingDoc });
    } catch (err: any) {
      return res.status(err?.status || 500).json({ error: err?.message || 'Failed to track order.' });
    }
  });

  // ------------------------------------------------------------------
  // 4. MERCHANT: ORDER STATUS TRANSITION
  // ------------------------------------------------------------------
  app.post('/api/restaurant/orders/:orderId/status', async (req: Request, res: Response) => {
    try {
      const orderId = sanitizeId(req.params.orderId, 120);
      const shopId = sanitizeId(req.body?.shopId, 80);
      const nextStatus = String(req.body?.status || '').trim() as RestaurantOrderStatus;
      const reason = sanitizeRestaurantText(req.body?.reason || '', 300);
      if (!orderId || !shopId) {
        return res.status(400).json({ error: 'shopId and orderId are required.' });
      }
      const access = await requireShopAccess(req, res, shopId, ['restaurant_orders', 'restaurant_kitchen']);
      if (!access) return;

      const order = await restGetDoc<RestaurantOrder>(
        ['shops', shopId, 'restaurantOrders', orderId],
        access.user.idToken
      );
      if (!order) {
        return res.status(404).json({ error: 'Order not found.' });
      }
      if (!canTransitionRestaurantOrderStatus(order.status, nextStatus)) {
        return res.status(400).json({
          error: `Cannot transition order from "${order.status}" to "${nextStatus}".`,
        });
      }

      const nowIso = new Date().toISOString();
      const updatedOrder: RestaurantOrder = stripUndefined({
        ...order,
        status: nextStatus,
        cancellationReason: nextStatus === 'cancelled' || nextStatus === 'rejected' ? reason || order.cancellationReason : order.cancellationReason,
        acceptedAt: nextStatus === 'accepted' ? nowIso : order.acceptedAt,
        preparingAt: nextStatus === 'preparing' ? nowIso : order.preparingAt,
        readyAt: nextStatus === 'ready' ? nowIso : order.readyAt,
        servedAt: nextStatus === 'served' ? nowIso : order.servedAt,
        cancelledAt: nextStatus === 'cancelled' || nextStatus === 'rejected' ? nowIso : order.cancelledAt,
        statusHistory: [
          ...(order.statusHistory || []),
          {
            status: nextStatus,
            at: nowIso,
            actor: access.user.email || access.user.uid,
            ...(reason ? { note: reason } : {}),
          },
        ],
        updatedAt: nowIso,
      });

      const ops: RestWriteOp[] = [
        {
          type: 'set',
          pathSegments: ['shops', shopId, 'restaurantOrders', orderId],
          data: updatedOrder as unknown as Record<string, unknown>,
        },
        {
          type: 'set',
          pathSegments: ['shops', shopId, 'restaurantOrderTracking', order.trackingId],
          data: stripUndefined(toTrackingPublic(updatedOrder)) as unknown as Record<string, unknown>,
        },
      ];
      await restCommitWrites(ops, access.user.idToken);

      return res.json({ ok: true, order: updatedOrder });
    } catch (err: any) {
      return res.status(err?.status || 500).json({ error: err?.message || 'Failed to update order status.' });
    }
  });

  // ------------------------------------------------------------------
  // 5. MERCHANT: CONFIRM CASH PAYMENT
  // ------------------------------------------------------------------
  app.post('/api/restaurant/orders/:orderId/payments/cash', async (req: Request, res: Response) => {
    try {
      const orderId = sanitizeId(req.params.orderId, 120);
      const shopId = sanitizeId(req.body?.shopId, 80);
      const notes = sanitizeRestaurantText(req.body?.notes || '', 240);
      if (!orderId || !shopId) {
        return res.status(400).json({ error: 'shopId and orderId are required.' });
      }
      const access = await requireShopAccess(req, res, shopId, ['restaurant_payments']);
      if (!access) return;

      const order = await restGetDoc<RestaurantOrder>(
        ['shops', shopId, 'restaurantOrders', orderId],
        access.user.idToken
      );
      if (!order) return res.status(404).json({ error: 'Order not found.' });
      if (order.paymentStatus === 'paid') {
        return res.status(400).json({ error: 'Order is already marked as paid.' });
      }
      if (order.status === 'cancelled' || order.status === 'rejected') {
        return res.status(400).json({ error: 'Cannot record payment for a cancelled or rejected order.' });
      }

      const nowIso = new Date().toISOString();
      const paymentId = `rpay_${Date.now()}_${randomHex(4)}`;
      const transactionRef = `CASH-${order.orderNumber}-${randomHex(2).toUpperCase()}`;

      const paymentDoc: RestaurantPayment = stripUndefined({
        id: paymentId,
        shopId,
        orderId,
        orderNumber: order.orderNumber,
        tableName: order.tableName,
        method: 'cash',
        provider: 'cash',
        amount: roundPkr(order.total),
        currency: 'PKR',
        status: 'paid',
        transactionRef,
        recordedByUid: access.user.uid,
        recordedByEmail: access.user.email,
        notes: notes || undefined,
        paidAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      const updatedOrder: RestaurantOrder = stripUndefined({
        ...order,
        paymentMethod: 'cash',
        paymentProvider: 'cash',
        paymentStatus: 'paid',
        paymentReference: transactionRef,
        paidAt: nowIso,
        updatedAt: nowIso,
      });

      await restCommitWrites(
        [
          {
            type: 'create',
            pathSegments: ['shops', shopId, 'restaurantPayments', paymentId],
            data: paymentDoc as unknown as Record<string, unknown>,
          },
          {
            type: 'set',
            pathSegments: ['shops', shopId, 'restaurantOrders', orderId],
            data: updatedOrder as unknown as Record<string, unknown>,
          },
          {
            type: 'set',
            pathSegments: ['shops', shopId, 'restaurantOrderTracking', order.trackingId],
            data: stripUndefined(toTrackingPublic(updatedOrder)) as unknown as Record<string, unknown>,
          },
        ],
        access.user.idToken
      );

      return res.json({ ok: true, payment: paymentDoc, order: updatedOrder });
    } catch (err: any) {
      return res.status(err?.status || 500).json({ error: err?.message || 'Failed to confirm cash payment.' });
    }
  });

  // ------------------------------------------------------------------
  // 6. MERCHANT: PAYMENT GATEWAY STATUS
  // ------------------------------------------------------------------
  app.get('/api/restaurant/payments/gateways', async (req: Request, res: Response) => {
    const user = await verifyFirebaseIdToken(req.headers.authorization);
    if (!user) return res.status(401).json({ error: 'Authentication required.' });
    return res.json({
      ok: true,
      gateways: getPaymentGatewayStatuses(),
      webhookSettlementReady: Boolean(String(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim()),
    });
  });

  // ------------------------------------------------------------------
  // 7. PUBLIC: CREATE ONLINE PAYMENT SESSION (never marks paid)
  // ------------------------------------------------------------------
  app.post('/api/restaurant/payments/online/session', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip, 'restaurant-pay-session', 20, 60_000)) {
      return res.status(429).json({ error: 'Too many payment requests. Please wait a moment.' });
    }
    try {
      const body = req.body || {};
      const shopSlug = String(body.shopSlug || '').trim();
      const trackingToken = String(body.trackingToken || '').trim();
      const providerRaw = String(body.provider || '').trim().toLowerCase();
      const returnUrl = body.returnUrl;
      const cancelUrl = body.cancelUrl || returnUrl;

      if (!isSupportedOnlineProvider(providerRaw)) {
        return res.status(400).json({ error: 'Unsupported payment provider.' });
      }
      if (!isSafeRedirectUrl(returnUrl) || !isSafeRedirectUrl(cancelUrl)) {
        return res.status(400).json({ error: 'Valid HTTPS returnUrl is required.' });
      }
      if (trackingToken.length < 16) {
        return res.status(400).json({ error: 'Valid order tracking token is required.' });
      }

      const resolved = await resolvePublicShopBySlug(shopSlug);
      if (!resolved) return res.status(404).json({ error: 'Restaurant not found.' });
      const { shopId } = resolved;

      const trackingId = formatRestaurantTrackingDocId(sha256Hex(trackingToken));
      const [trackingDoc, settingsDoc] = await Promise.all([
        restGetDoc<RestaurantOrderTrackingPublic>(['shops', shopId, 'restaurantOrderTracking', trackingId]).catch(
          () => null
        ),
        restGetDoc<RestaurantSettings>(['shops', shopId, 'restaurantSettings', 'general']).catch(() => null),
      ]);
      if (!trackingDoc) return res.status(404).json({ error: 'Order not found.' });
      if (trackingDoc.paymentStatus === 'paid') {
        return res.status(400).json({ error: 'This order is already paid.' });
      }
      if (!(settingsDoc?.enabledOnlineProviders || []).includes(providerRaw)) {
        return res.status(403).json({ error: 'This online payment gateway is not enabled by the restaurant.' });
      }

      const serviceToken = await getServiceAccountAccessToken();
      if (serviceToken) {
        const shopDoc = await restGetDoc<Record<string, any>>(['shops', shopId], serviceToken).catch(() => null);
        const cfg = getEffectiveRestaurantAdminConfig(shopDoc?.restaurantConfig);
        if (!cfg.onlinePaymentsEnabled) {
          return res.status(403).json({ error: 'Online payments are not enabled for this restaurant account.' });
        }
      }

      const transactionRef = `RPK${Date.now()}${randomHex(2).toUpperCase()}`;
      const session = await createOnlinePaymentSession({
        provider: providerRaw,
        amountPkr: trackingDoc.total,
        orderNumber: trackingDoc.orderNumber,
        transactionRef,
        description: `${settingsDoc?.name || 'Restaurant'} Order ${trackingDoc.orderNumber}`,
        returnUrl,
        cancelUrl,
      });

      if (session.ok === false) {
        return res.status(session.code === 'gateway_not_configured' ? 503 : 502).json({
          error: session.message,
          code: session.code,
          missingEnvVars: session.missingEnvVars,
        });
      }

      const nowIso = new Date().toISOString();
      const paymentId = `rpay_${Date.now()}_${randomHex(4)}`;
      const paymentDoc: RestaurantPayment = stripUndefined({
        id: paymentId,
        shopId,
        orderId: trackingDoc.orderId,
        orderNumber: trackingDoc.orderNumber,
        tableName: trackingDoc.tableName,
        method: 'online',
        provider: providerRaw,
        amount: roundPkr(trackingDoc.total),
        currency: 'PKR',
        status: 'pending',
        transactionRef,
        gatewaySessionId: session.gatewaySessionId,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      await restSetDoc(
        ['shops', shopId, 'restaurantPayments', paymentId],
        paymentDoc as unknown as Record<string, unknown>
      );

      return res.json({
        ok: true,
        paymentId,
        transactionRef,
        provider: providerRaw,
        mode: session.mode,
        checkoutUrl: session.checkoutUrl,
        formFields: session.formFields,
      });
    } catch (err: any) {
      return res.status(err?.status || 500).json({ error: err?.message || 'Failed to initialize online payment.' });
    }
  });

  // ------------------------------------------------------------------
  // 8. PAYMENT GATEWAY WEBHOOKS (HMAC + timingSafeEqual + replay guard)
  // ------------------------------------------------------------------
  app.post('/api/restaurant/payments/webhook/:provider', async (req: RawBodyRequest, res: Response) => {
    try {
      const providerRaw = String(req.params.provider || '').trim().toLowerCase();
      if (!isSupportedOnlineProvider(providerRaw)) {
        return res.status(400).json({ error: 'Unsupported payment provider.' });
      }
      const gw = getGatewayStatus(providerRaw);
      if (!gw.configured) {
        return res.status(503).json({ error: `${gw.label} webhook credentials are not configured.` });
      }

      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, any>;
      let verified = false;
      let providerEventId = '';
      let transactionRef = '';
      let gatewayTransactionId = '';
      let isPaid = false;
      let rawStatus = '';

      if (providerRaw === 'safepay') {
        const sig = String(req.headers['x-sfpy-signature'] || req.headers['x-safepay-signature'] || '');
        const rawBody = req.rawBody || JSON.stringify(body);
        verified = verifySafepayWebhookSignature({ rawBody, signatureHeader: sig });
        const data = body.data || body;
        const eventType = String(body.type || data.state || '').toLowerCase();
        providerEventId = String(body.id || data.tracker || data.token || '');
        transactionRef = String(data.order_id || data.metadata?.order_id || data.reference || '');
        gatewayTransactionId = String(data.reference || data.tracker || data.token || '');
        rawStatus = eventType;
        isPaid = eventType.includes('succeeded') || eventType === 'paid' || eventType === 'payment.succeeded';
      } else if (providerRaw === 'jazzcash') {
        verified = verifyJazzCashWebhookSignature({ fields: body });
        providerEventId = String(body.pp_TxnRefNo || '') + ':' + String(body.pp_ResponseCode || '');
        transactionRef = String(body.pp_TxnRefNo || '');
        gatewayTransactionId = String(body.pp_RetreivalReferenceNo || body.pp_TxnRefNo || '');
        rawStatus = String(body.pp_ResponseCode || '');
        isPaid = rawStatus === '000';
      } else {
        const sig = String(req.headers['x-signature'] || body.signature || body.merchantHashedReq || '');
        verified = verifyEasypaisaWebhookSignature({ fields: body, signatureHeader: sig });
        providerEventId = String(body.orderRefNumber || body.orderRefNum || '') + ':' + String(body.transactionStatus || body.responseCode || '');
        transactionRef = String(body.orderRefNumber || body.orderRefNum || '');
        gatewayTransactionId = String(body.transactionId || body.batchNumber || transactionRef);
        rawStatus = String(body.transactionStatus || body.responseCode || '');
        isPaid = rawStatus === 'PAID' || rawStatus === '0000' || rawStatus === 'SUCCESS';
      }

      if (!verified) {
        return res.status(401).json({ error: 'Invalid webhook signature.' });
      }
      if (!transactionRef || !providerEventId) {
        return res.status(400).json({ error: 'Missing transaction reference or event identifier.' });
      }

      const shopId = sanitizeId(req.query.shopId || body.shopId || '', 80);
      if (!shopId) {
        return res.status(400).json({ error: 'shopId query parameter is required on webhook URL.' });
      }

      const serviceToken = await getServiceAccountAccessToken();
      if (!serviceToken) {
        return res.status(503).json({
          error:
            'Webhook signature verified, but automated server-side payment settlement is not configured on this server. Configure server credentials or deploy Cloud Functions to finalize verified online payments.',
          code: 'WEBHOOK_SETTLEMENT_UNCONFIGURED',
        });
      }

      const eventDocId = `wh_${providerRaw}_${sha256Hex(providerEventId)}`;
      const existingEvent = await restGetDoc<Record<string, any>>(
        ['shops', shopId, 'restaurantWebhookEvents', eventDocId],
        serviceToken
      ).catch(() => null);
      if (existingEvent) {
        return res.json({ ok: true, duplicate: true });
      }

      const matches = await restQueryWhereEqual<RestaurantPayment>(
        'restaurantPayments',
        'transactionRef',
        transactionRef,
        serviceToken,
        { parentSegments: ['shops', shopId], limitCount: 1 }
      );
      const payment = matches[0];
      if (!payment) {
        return res.status(404).json({ error: 'Matching pending payment record not found.' });
      }

      const order = await restGetDoc<RestaurantOrder>(
        ['shops', shopId, 'restaurantOrders', payment.orderId],
        serviceToken
      );
      if (!order) {
        return res.status(404).json({ error: 'Matching order not found.' });
      }

      const nowIso = new Date().toISOString();
      const nextPayStatus: RestaurantPayment['status'] = isPaid ? 'paid' : 'failed';

      const updatedPayment: RestaurantPayment = stripUndefined({
        ...payment,
        status: nextPayStatus,
        gatewayTransactionId,
        gatewayRawStatus: rawStatus,
        paidAt: isPaid ? nowIso : payment.paidAt,
        updatedAt: nowIso,
      });

      const updatedOrder: RestaurantOrder = stripUndefined({
        ...order,
        paymentStatus: order.paymentStatus === 'paid' ? 'paid' : nextPayStatus,
        paymentReference: gatewayTransactionId || transactionRef,
        paidAt: isPaid && !order.paidAt ? nowIso : order.paidAt,
        updatedAt: nowIso,
      });

      await restCommitWrites(
        [
          {
            type: 'create',
            pathSegments: ['shops', shopId, 'restaurantWebhookEvents', eventDocId],
            data: {
              id: eventDocId,
              shopId,
              provider: providerRaw,
              transactionRef,
              gatewayTransactionId,
              rawStatus,
              processedAt: nowIso,
            },
          },
          {
            type: 'set',
            pathSegments: ['shops', shopId, 'restaurantPayments', payment.id],
            data: updatedPayment as unknown as Record<string, unknown>,
          },
          {
            type: 'set',
            pathSegments: ['shops', shopId, 'restaurantOrders', order.id],
            data: updatedOrder as unknown as Record<string, unknown>,
          },
          {
            type: 'set',
            pathSegments: ['shops', shopId, 'restaurantOrderTracking', order.trackingId],
            data: stripUndefined(toTrackingPublic(updatedOrder)) as unknown as Record<string, unknown>,
          },
        ],
        serviceToken
      );

      return res.json({ ok: true, status: nextPayStatus, orderId: order.id });
    } catch (err: any) {
      return res.status(err?.status || 500).json({ error: err?.message || 'Webhook processing failed.' });
    }
  });

  // ------------------------------------------------------------------
  // 9. MERCHANT: RECORD REFUND
  // ------------------------------------------------------------------
  app.post('/api/restaurant/payments/:paymentId/refund', async (req: Request, res: Response) => {
    try {
      const paymentId = sanitizeId(req.params.paymentId, 120);
      const shopId = sanitizeId(req.body?.shopId, 80);
      const reason = sanitizeRestaurantText(req.body?.reason || '', 300);
      if (!paymentId || !shopId || !reason) {
        return res.status(400).json({ error: 'shopId, paymentId, and refund reason are required.' });
      }
      const access = await requireShopAccess(req, res, shopId, ['restaurant_payments']);
      if (!access) return;

      const payment = await restGetDoc<RestaurantPayment>(
        ['shops', shopId, 'restaurantPayments', paymentId],
        access.user.idToken
      );
      if (!payment) return res.status(404).json({ error: 'Payment not found.' });
      if (payment.status !== 'paid') {
        return res.status(400).json({ error: 'Only paid payments can be refunded.' });
      }

      const order = await restGetDoc<RestaurantOrder>(
        ['shops', shopId, 'restaurantOrders', payment.orderId],
        access.user.idToken
      );

      const nowIso = new Date().toISOString();
      const updatedPayment: RestaurantPayment = stripUndefined({
        ...payment,
        status: 'refunded',
        refundedAmount: payment.amount,
        refundReason: reason,
        refundedAt: nowIso,
        updatedAt: nowIso,
      });

      const ops: RestWriteOp[] = [
        {
          type: 'set',
          pathSegments: ['shops', shopId, 'restaurantPayments', payment.id],
          data: updatedPayment as unknown as Record<string, unknown>,
        },
      ];
      if (order) {
        const updatedOrder: RestaurantOrder = stripUndefined({
          ...order,
          paymentStatus: 'refunded',
          updatedAt: nowIso,
        });
        ops.push({
          type: 'set',
          pathSegments: ['shops', shopId, 'restaurantOrders', order.id],
          data: updatedOrder as unknown as Record<string, unknown>,
        });
        ops.push({
          type: 'set',
          pathSegments: ['shops', shopId, 'restaurantOrderTracking', order.trackingId],
          data: stripUndefined(toTrackingPublic(updatedOrder)) as unknown as Record<string, unknown>,
        });
      }
      await restCommitWrites(ops, access.user.idToken);
      return res.json({ ok: true, payment: updatedPayment });
    } catch (err: any) {
      return res.status(err?.status || 500).json({ error: err?.message || 'Failed to record refund.' });
    }
  });

  // ------------------------------------------------------------------
  // 10. MERCHANT: WHATSAPP STATUS & SEND
  // ------------------------------------------------------------------
  app.get('/api/restaurant/whatsapp/status', async (req: Request, res: Response) => {
    const user = await verifyFirebaseIdToken(req.headers.authorization);
    if (!user) return res.status(401).json({ error: 'Authentication required.' });
    const phoneNumberId = String(req.query.phoneNumberId || '').trim() || undefined;
    return res.json({ ok: true, status: getWhatsAppCloudApiStatus(phoneNumberId) });
  });

  app.post('/api/restaurant/whatsapp/send', async (req: Request, res: Response) => {
    try {
      const shopId = sanitizeId(req.body?.shopId, 80);
      const orderId = sanitizeId(req.body?.orderId, 120);
      const event = (['new', 'accepted', 'ready', 'cancelled', 'manual'].includes(req.body?.event)
        ? req.body.event
        : 'manual') as RestaurantNotificationLog['event'];
      const recipientPhone = sanitizeRestaurantText(req.body?.recipientPhone || '', 30);
      if (!shopId || !orderId) {
        return res.status(400).json({ error: 'shopId and orderId are required.' });
      }
      const access = await requireShopAccess(req, res, shopId, ['restaurant_whatsapp', 'restaurant_orders']);
      if (!access) return;

      const adminCfg = getEffectiveRestaurantAdminConfig(access.shop.restaurantConfig);
      if (!adminCfg.whatsappEnabled) {
        return res.status(403).json({ error: 'WhatsApp notifications are disabled by Super Admin for this restaurant.' });
      }

      const [order, settingsDoc, integrations] = await Promise.all([
        restGetDoc<RestaurantOrder>(['shops', shopId, 'restaurantOrders', orderId], access.user.idToken),
        restGetDoc<RestaurantSettings>(
          ['shops', shopId, 'restaurantSettings', 'general'],
          access.user.idToken
        ).catch(() => null),
        restGetDoc<RestaurantPrivateIntegrations>(
          ['shops', shopId, 'restaurantSettings', 'integrations'],
          access.user.idToken
        ).catch(() => null),
      ]);
      if (!order) return res.status(404).json({ error: 'Order not found.' });

      const targetPhone =
        recipientPhone || integrations?.whatsappBusinessPhone || settingsDoc?.whatsappOrderNumber || order.customerPhone || '';
      const message = formatRestaurantOrderWhatsAppMessage(
        order,
        settingsDoc?.name || String(access.shop.name || 'Restaurant'),
        event
      );
      const clickToChatUrl = buildWhatsAppClickToChatUrl(targetPhone, message);

      const sendRes = targetPhone
        ? await sendWhatsAppCloudTextMessage({
            toPhone: targetPhone,
            body: message,
            overridePhoneNumberId: integrations?.whatsappPhoneNumberId,
          })
        : ({ ok: false, status: 'failed', error: 'No recipient WhatsApp number configured.' } as const);

      const logDoc: RestaurantNotificationLog = stripUndefined({
        id: `rwa_${Date.now()}_${randomHex(3)}`,
        shopId,
        orderId,
        orderNumber: order.orderNumber,
        channel: 'whatsapp_cloud_api',
        event,
        recipientPhone: targetPhone || 'missing',
        messagePreview: message.slice(0, 300),
        status: sendRes.ok ? 'sent' : sendRes.status,
        providerMessageId: sendRes.ok ? sendRes.providerMessageId : undefined,
        errorMessage: sendRes.ok ? undefined : sendRes.error,
        createdAt: new Date().toISOString(),
      });
      await restSetDoc(
        ['shops', shopId, 'restaurantNotifications', logDoc.id],
        logDoc as unknown as Record<string, unknown>,
        access.user.idToken
      ).catch(() => {});

      return res.json({
        ok: sendRes.ok,
        status: logDoc.status,
        providerMessageId: logDoc.providerMessageId,
        error: logDoc.errorMessage,
        clickToChatUrl,
        log: logDoc,
      });
    } catch (err: any) {
      return res.status(err?.status || 500).json({ error: err?.message || 'Failed to send WhatsApp notification.' });
    }
  });

  // ------------------------------------------------------------------
  // 11. MERCHANT: IDEMPOTENT 10-TABLE INITIALIZATION
  // ------------------------------------------------------------------
  app.post('/api/restaurant/tables/initialize', async (req: Request, res: Response) => {
    try {
      const shopId = sanitizeId(req.body?.shopId, 80);
      if (!shopId) return res.status(400).json({ error: 'shopId is required.' });
      const access = await requireShopAccess(req, res, shopId, ['restaurant_tables', 'settings']);
      if (!access) return;

      const cfg = getEffectiveRestaurantAdminConfig(access.shop.restaurantConfig);
      if (!cfg.enabled) {
        return res.status(403).json({ error: 'Restaurant module is disabled for this shop.' });
      }

      const [existingTables, existingSettings] = await Promise.all([
        restListCollection<RestaurantTable>(['shops', shopId, 'restaurantTables'], access.user.idToken).catch(() => []),
        restGetDoc<RestaurantSettings>(
          ['shops', shopId, 'restaurantSettings', 'general'],
          access.user.idToken
        ).catch(() => null),
      ]);

      const nowIso = new Date().toISOString();
      const targetCount = Math.min(DEFAULT_INITIAL_TABLE_COUNT, cfg.maxTables);
      const existingSlugs = new Set(existingTables.map((t) => t.slug));
      const drafts = buildInitialRestaurantTables({
        shopId,
        count: targetCount,
        generateToken: () => randomHex(24),
        hashToken: (t) => sha256Hex(t),
        nowIso,
        existingSlugs,
      });

      const ops: RestWriteOp[] = [];
      if (!existingSettings) {
        ops.push({
          type: 'set',
          pathSegments: ['shops', shopId, 'restaurantSettings', 'general'],
          data: buildDefaultRestaurantSettings({
            shopId,
            name: String(access.shop.name || 'Restaurant'),
            contactPhone: String(access.shop.ownerPhone || ''),
            contactEmail: String(access.shop.ownerEmail || ''),
            address: String(access.shop.address || ''),
            city: String(access.shop.city || ''),
            logoUrl: String(access.shop.logoUrl || ''),
            nowIso,
          }) as unknown as Record<string, unknown>,
        });
      }
      for (const d of drafts) {
        ops.push({
          type: 'set',
          pathSegments: ['shops', shopId, 'restaurantTables', d.id],
          data: d as unknown as Record<string, unknown>,
        });
        const tok: RestaurantTablePublicToken = {
          id: formatRestaurantTokenDocId(d.qrTokenHash),
          shopId,
          tableId: d.id,
          tableName: d.name,
          tableSlug: d.slug,
          isActive: d.isActive,
          capacity: d.capacity,
          updatedAt: nowIso,
        };
        ops.push({
          type: 'set',
          pathSegments: ['shops', shopId, 'restaurantTableTokens', tok.id],
          data: tok as unknown as Record<string, unknown>,
        });
      }
      if (ops.length > 0) {
        await restCommitWrites(ops, access.user.idToken);
      }

      return res.json({
        ok: true,
        createdCount: drafts.length,
        totalTables: existingTables.length + drafts.length,
        maxTables: cfg.maxTables,
      });
    } catch (err: any) {
      return res.status(err?.status || 500).json({ error: err?.message || 'Failed to initialize tables.' });
    }
  });
}
