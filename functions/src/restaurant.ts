import * as crypto from 'node:crypto';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { withCallableCors } from './cors';

const PROJECT_ID =
  process.env.GCLOUD_PROJECT ||
  process.env.GCP_PROJECT ||
  process.env.GOOGLE_CLOUD_PROJECT ||
  'primeval-objective-t8chg';
const FIRESTORE_DB_ID =
  process.env.FIRESTORE_DATABASE_ID ||
  'ai-studio-bazaarpkecommerc-94c8ec32-7dba-4ff3-a6e4-6aa9072c863c';

const app = getApps().length ? getApp() : initializeApp({ projectId: PROJECT_ID });
const db = getFirestore(app, FIRESTORE_DB_ID);

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(String(input), 'utf8').digest('hex');
}

function timingSafeHexCompare(expectedHex: string, providedHex: string): boolean {
  const a = String(expectedHex || '').trim().toLowerCase();
  const b = String(providedHex || '').trim().toLowerCase();
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
  } catch {
    return false;
  }
}

export function buildInitialRestaurantDocsAdmin(params: {
  shopId: string;
  name: string;
  contactPhone?: string;
  contactEmail?: string;
  address?: string;
  city?: string;
  count?: number;
  nowIso?: string;
}) {
  const nowIso = params.nowIso || new Date().toISOString();
  const count = Math.max(1, Math.min(500, Math.floor(params.count ?? 10)));
  const settings = {
    id: 'general',
    shopId: params.shopId,
    name: String(params.name || 'Restaurant').slice(0, 120),
    description: '',
    logoUrl: '',
    bannerUrl: '',
    openingHours: 'Mon – Sun: 12:00 PM – 12:00 AM',
    contactPhone: String(params.contactPhone || '').slice(0, 30),
    contactEmail: String(params.contactEmail || '').slice(0, 120),
    address: String(params.address || '').slice(0, 240),
    city: String(params.city || '').slice(0, 80),
    currency: 'PKR',
    currencySymbol: 'Rs.',
    taxRatePercent: 0,
    serviceChargePercent: 0,
    discountType: 'none',
    discountValue: 0,
    discountLabel: '',
    isAcceptingOrders: true,
    cashEnabled: true,
    enabledOnlineProviders: [] as string[],
    whatsappOrderNumber: String(params.contactPhone || '').slice(0, 30),
    whatsappFallbackEnabled: true,
    requireCustomerPhone: false,
    estimatedPrepMinutes: 20,
    receiptFooterNote: 'Thank you for dining with us!',
    primaryColor: '#065F46',
    updatedAt: nowIso,
  };

  const tables: Array<Record<string, any>> = [];
  const tokenDocs: Array<Record<string, any>> = [];
  for (let i = 1; i <= count; i++) {
    const padded = String(i).padStart(2, '0');
    const slug = `table-${padded}`;
    const qrToken = crypto.randomBytes(24).toString('hex');
    const qrTokenHash = sha256Hex(qrToken);
    tables.push({
      id: `tbl_${slug}`,
      shopId: params.shopId,
      name: `Table ${padded}`,
      slug,
      qrToken,
      qrTokenHash,
      isActive: true,
      capacity: 4,
      sortOrder: i,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    tokenDocs.push({
      id: `rtk_${qrTokenHash}`,
      shopId: params.shopId,
      tableId: `tbl_${slug}`,
      tableName: `Table ${padded}`,
      tableSlug: slug,
      isActive: true,
      capacity: 4,
      updatedAt: nowIso,
    });
  }
  return { settings, tables, tokenDocs };
}

/**
 * Idempotently initializes Table 01..Table 10 (respecting Super Admin maxTables) for a restaurant shop.
 */
export const initializeRestaurantTables = onCall(withCallableCors(), async (request) => {
  const uid = request.auth?.uid;
  if (!uid) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  const shopId = String(request.data?.shopId || '').trim();
  if (!/^[a-zA-Z0-9_-]{2,80}$/.test(shopId)) {
    throw new HttpsError('invalid-argument', 'Valid shopId is required.');
  }

  const shopRef = db.collection('shops').doc(shopId);
  const [shopSnap, staffSnap, adminSnap] = await Promise.all([
    shopRef.get(),
    shopRef.collection('staff').doc(uid).get(),
    db.collection('platform_admins').doc(uid).get(),
  ]);
  if (!shopSnap.exists) {
    throw new HttpsError('not-found', 'Shop not found.');
  }
  const shop = shopSnap.data() || {};
  const isSuper = Boolean(adminSnap.exists || request.auth?.token?.super_admin === true);
  const isOwner = shop.ownerId === uid || shop.ownerUid === uid || shop.merchantUid === uid;
  const staff = staffSnap.exists ? staffSnap.data() || {} : null;
  const hasPerm =
    isSuper ||
    isOwner ||
    (staff?.status === 'active' &&
      (['shop_owner', 'shop_admin'].includes(staff.role) ||
        (Array.isArray(staff.permissions) &&
          (staff.permissions.includes('restaurant_tables') || staff.permissions.includes('settings')))));
  if (!hasPerm) {
    throw new HttpsError('permission-denied', 'Missing permission to initialize restaurant tables.');
  }

  const cfg = shop.restaurantConfig || {};
  if (cfg.enabled === false) {
    throw new HttpsError('failed-precondition', 'Restaurant module is disabled for this shop.');
  }
  const maxTables = Math.max(1, Math.min(500, Number(cfg.maxTables || 10)));
  const targetCount = Math.min(10, maxTables);

  const [existingTablesSnap, existingSettingsSnap] = await Promise.all([
    shopRef.collection('restaurantTables').get(),
    shopRef.collection('restaurantSettings').doc('general').get(),
  ]);
  const existingSlugs = new Set(existingTablesSnap.docs.map((d) => String(d.data()?.slug || '')));

  const nowIso = new Date().toISOString();
  const { settings, tables, tokenDocs } = buildInitialRestaurantDocsAdmin({
    shopId,
    name: String(shop.name || 'Restaurant'),
    contactPhone: String(shop.ownerPhone || ''),
    contactEmail: String(shop.ownerEmail || ''),
    address: String(shop.address || ''),
    city: String(shop.city || ''),
    count: targetCount,
    nowIso,
  });

  const batch = db.batch();
  let createdCount = 0;
  if (!existingSettingsSnap.exists) {
    batch.set(shopRef.collection('restaurantSettings').doc('general'), settings);
  }
  tables.forEach((tbl, idx) => {
    if (existingSlugs.has(tbl.slug)) return;
    batch.set(shopRef.collection('restaurantTables').doc(tbl.id), tbl);
    const tok = tokenDocs[idx];
    batch.set(shopRef.collection('restaurantTableTokens').doc(tok.id), tok);
    createdCount += 1;
  });
  await batch.commit();

  return { ok: true, createdCount, totalTables: existingTablesSnap.size + createdCount, maxTables };
});

/**
 * Ensures merchant dashboard notification exists for every new restaurant order.
 */
export const onRestaurantOrderCreated = onDocumentCreated(
  {
    document: 'shops/{shopId}/restaurantOrders/{orderId}',
    database: FIRESTORE_DB_ID,
    region: 'us-central1',
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const order = snap.data() || {};
    const { shopId, orderId } = event.params;
    const shopRef = db.collection('shops').doc(shopId);
    const notifRef = shopRef.collection('notifications').doc(`ntf_rord_${orderId}`);
    const existing = await notifRef.get();
    if (!existing.exists) {
      const itemCount = Array.isArray(order.items)
        ? order.items.reduce((s: number, it: any) => s + Number(it?.quantity || 0), 0)
        : 0;
      await notifRef.set({
        id: `ntf_rord_${orderId}`,
        title: `New Table Order ${String(order.orderNumber || orderId)}`,
        message: `${String(order.tableName || 'Table')} · ${String(order.customerName || 'Guest')} · ${itemCount} item(s) · Rs. ${Math.round(
          Number(order.total || 0)
        ).toLocaleString('en-PK')}`.slice(0, 240),
        type: 'order',
        isRead: false,
        link: '/dashboard/restaurant/orders',
        createdAt: String(order.createdAt || new Date().toISOString()),
      });
    }
  }
);

/**
 * Blaze-ready HTTPS payment gateway webhook endpoint (Safepay, JazzCash, Easypaisa)
 * with HMAC-SHA256 verification, timingSafeEqual, and Firestore transaction replay guard.
 */
export const restaurantPaymentWebhook = onRequest({ region: 'us-central1' }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }
  try {
    const provider = String(req.query.provider || '').trim().toLowerCase();
    const shopId = String(req.query.shopId || '').trim();
    if (!['safepay', 'jazzcash', 'easypaisa'].includes(provider) || !/^[a-zA-Z0-9_-]{2,80}$/.test(shopId)) {
      res.status(400).json({ error: 'Valid provider and shopId query parameters are required.' });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, any>;
    let verified = false;
    let eventKey = '';
    let transactionRef = '';
    let gatewayTxnId = '';
    let rawStatus = '';
    let isPaid = false;

    if (provider === 'safepay') {
      const secret = String(process.env.SAFEPAY_WEBHOOK_SECRET || '').trim();
      if (!secret) {
        res.status(503).json({ error: 'SAFEPAY_WEBHOOK_SECRET is not configured.' });
        return;
      }
      const sig = String(req.headers['x-sfpy-signature'] || req.headers['x-safepay-signature'] || '');
      const rawBody = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(body);
      const expected = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
      verified = timingSafeHexCompare(expected, sig);
      const data = body.data || body;
      rawStatus = String(body.type || data.state || '').toLowerCase();
      eventKey = String(body.id || data.tracker || data.token || '');
      transactionRef = String(data.order_id || data.metadata?.order_id || data.reference || '');
      gatewayTxnId = String(data.reference || data.tracker || '');
      isPaid = rawStatus.includes('succeeded') || rawStatus === 'paid';
    } else if (provider === 'jazzcash') {
      const salt = String(process.env.JAZZCASH_INTEGRITY_SALT || '').trim();
      if (!salt) {
        res.status(503).json({ error: 'JAZZCASH_INTEGRITY_SALT is not configured.' });
        return;
      }
      const provided = String(body.pp_SecureHash || '').trim();
      const sorted = Object.keys(body)
        .filter((k) => k.startsWith('pp_') && k !== 'pp_SecureHash')
        .sort();
      const vals = sorted.map((k) => String(body[k] ?? '').trim()).filter(Boolean);
      const expected = crypto.createHmac('sha256', salt).update(`${salt}&${vals.join('&')}`, 'utf8').digest('hex');
      verified = timingSafeHexCompare(expected, provided);
      rawStatus = String(body.pp_ResponseCode || '');
      transactionRef = String(body.pp_TxnRefNo || '');
      eventKey = `${transactionRef}:${rawStatus}`;
      gatewayTxnId = String(body.pp_RetreivalReferenceNo || transactionRef);
      isPaid = rawStatus === '000';
    } else {
      const hashKey = String(process.env.EASYPAISA_HASH_KEY || '').trim();
      if (!hashKey) {
        res.status(503).json({ error: 'EASYPAISA_HASH_KEY is not configured.' });
        return;
      }
      const provided = String(req.headers['x-signature'] || body.signature || body.merchantHashedReq || '').trim();
      const canonical = Object.keys(body)
        .filter((k) => k !== 'merchantHashedReq' && k !== 'signature')
        .sort()
        .map((k) => `${k}=${String(body[k] ?? '').trim()}`)
        .filter((pair) => !pair.endsWith('='))
        .join('&');
      const expected = crypto.createHmac('sha256', hashKey).update(canonical, 'utf8').digest('hex');
      verified = timingSafeHexCompare(expected, provided);
      rawStatus = String(body.transactionStatus || body.responseCode || '');
      transactionRef = String(body.orderRefNumber || body.orderRefNum || '');
      eventKey = `${transactionRef}:${rawStatus}`;
      gatewayTxnId = String(body.transactionId || transactionRef);
      isPaid = rawStatus === 'PAID' || rawStatus === '0000' || rawStatus === 'SUCCESS';
    }

    if (!verified) {
      res.status(401).json({ error: 'Invalid webhook signature.' });
      return;
    }
    if (!transactionRef || !eventKey) {
      res.status(400).json({ error: 'Missing transaction reference.' });
      return;
    }

    const shopRef = db.collection('shops').doc(shopId);
    const eventDocId = `wh_${provider}_${sha256Hex(eventKey)}`;
    const result = await db.runTransaction(async (tx) => {
      const eventRef = shopRef.collection('restaurantWebhookEvents').doc(eventDocId);
      const eventSnap = await tx.get(eventRef);
      if (eventSnap.exists) return { duplicate: true };

      const paySnap = await tx.get(
        shopRef.collection('restaurantPayments').where('transactionRef', '==', transactionRef).limit(1)
      );
      if (paySnap.empty) return { notFound: true };

      const payDoc = paySnap.docs[0];
      const payment = payDoc.data() || {};
      const orderRef = shopRef.collection('restaurantOrders').doc(String(payment.orderId || ''));
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists) return { notFound: true };
      const order = orderSnap.data() || {};

      const nowIso = new Date().toISOString();
      const nextStatus = isPaid ? 'paid' : 'failed';

      tx.create(eventRef, {
        id: eventDocId,
        shopId,
        provider,
        transactionRef,
        gatewayTransactionId: gatewayTxnId,
        rawStatus,
        processedAt: nowIso,
      });
      tx.update(payDoc.ref, {
        status: nextStatus,
        gatewayTransactionId: gatewayTxnId,
        gatewayRawStatus: rawStatus,
        ...(isPaid ? { paidAt: nowIso } : {}),
        updatedAt: nowIso,
      });
      const finalOrderPayStatus = order.paymentStatus === 'paid' ? 'paid' : nextStatus;
      tx.update(orderRef, {
        paymentStatus: finalOrderPayStatus,
        paymentReference: gatewayTxnId || transactionRef,
        ...(isPaid && !order.paidAt ? { paidAt: nowIso } : {}),
        updatedAt: nowIso,
      });
      if (order.trackingId) {
        tx.update(shopRef.collection('restaurantOrderTracking').doc(String(order.trackingId)), {
          paymentStatus: finalOrderPayStatus,
          updatedAt: nowIso,
        });
      }
      return { duplicate: false, status: finalOrderPayStatus, orderId: orderRef.id };
    });

    if ((result as any).notFound) {
      res.status(404).json({ error: 'Matching payment or order not found.' });
      return;
    }
    res.json({ ok: true, ...result });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Webhook processing error.' });
  }
});
