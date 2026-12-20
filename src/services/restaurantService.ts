import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { OperationType, handleFirestoreError } from '../firebase/errorHandler';
import { ApiClientError, apiFetch } from '../utils/apiClient';
import { getAllShopsAdmin } from './platformService';
import { uploadRestaurantPaymentReceipt } from './storageService';
import {
  DEFAULT_INITIAL_TABLE_COUNT,
  RESTAURANT_PROVIDER_LABELS,
  buildDefaultRestaurantSettings,
  buildWhatsAppClickToChatUrl,
  calculateAuthoritativeRestaurantOrder,
  canSafelyDeleteRestaurantCategory,
  canSafelyDeleteRestaurantTable,
  canTransitionRestaurantOrderStatus,
  formatRestaurantOrderWhatsAppMessage,
  formatRestaurantTokenDocId,
  formatRestaurantTrackingDocId,
  formatTableNumberName,
  formatTableSlug,
  generateOrderNumber,
  getActiveManualPaymentAccounts,
  getEffectiveRestaurantAdminConfig,
  isManualPaymentProvider,
  roundPkr,
  sanitizeRestaurantSlug,
  sanitizeRestaurantText,
  validateManualTransactionId,
  type RequestedOrderLineInput,
} from '../utils/restaurantDomain';
import type { Shop } from '../types';
import type {
  RestaurantAdminConfig,
  RestaurantCategory,
  RestaurantDiscountType,
  RestaurantGatewayStatus,
  RestaurantManualPaymentProvider,
  RestaurantMenuItem,
  RestaurantModifierGroup,
  RestaurantNotificationLog,
  RestaurantOrder,
  RestaurantOrderStatus,
  RestaurantOrderTrackingPublic,
  RestaurantPayment,
  RestaurantPaymentAuditEntry,
  RestaurantPaymentMethod,
  RestaurantPaymentProvider,
  RestaurantPrivateIntegrations,
  RestaurantPublicResolvePayload,
  RestaurantSettings,
  RestaurantTable,
  RestaurantTablePublicToken,
} from '../types/restaurant';

export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((v) => stripUndefinedDeep(v)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) out[k] = stripUndefinedDeep(v);
    }
    return out as T;
  }
  return value;
}

export function generateSecureQrToken(byteLength = 24): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256HexBrowser(input: string): Promise<string> {
  const data = new TextEncoder().encode(String(input));
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getRestaurantAppOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://sbkhush.com';
}

export function getRestaurantAppBasePath(): string {
  if (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) {
    return String(import.meta.env.BASE_URL);
  }
  return '/';
}

async function getBearerHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (user) {
    const token = await user.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function firstNameOf(fullName: string): string {
  return sanitizeRestaurantText(fullName, 120).split(' ').filter(Boolean)[0] || 'Guest';
}

function buildTrackingDoc(
  order: RestaurantOrder,
  estimatedPrepMinutes?: number
): RestaurantOrderTrackingPublic {
  return stripUndefinedDeep({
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
    ...(order.paymentReference ? { paymentReference: order.paymentReference } : {}),
    ...(order.paymentRejectionReason ? { paymentRejectionReason: order.paymentRejectionReason } : {}),
    ...(order.screenshotRequested !== undefined ? { screenshotRequested: order.screenshotRequested } : {}),
    ...(order.manualProofSubmittedAt ? { manualProofSubmittedAt: order.manualProofSubmittedAt } : {}),
    ...(order.paymentVerifiedAt ? { paymentVerifiedAt: order.paymentVerifiedAt } : {}),
    ...(order.manualPaymentAttemptCount ? { manualPaymentAttemptCount: order.manualPaymentAttemptCount } : {}),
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
    currency: 'PKR' as const,
    ...(estimatedPrepMinutes ? { estimatedPrepMinutes } : {}),
    ...(order.cancellationReason ? { cancellationReason: order.cancellationReason } : {}),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  });
}

// ============================================================================
// REAL-TIME SUBSCRIPTIONS
// ============================================================================

export function subscribeRestaurantTables(
  shopId: string,
  onData: (tables: RestaurantTable[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `shops/${shopId}/restaurantTables`;
  const q = query(collection(db, path), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as RestaurantTable), id: d.id }))
        .sort((a, b) => Number(a.sortOrder ?? 999) - Number(b.sortOrder ?? 999) || a.name.localeCompare(b.name));
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function getRestaurantTables(shopId: string): Promise<RestaurantTable[]> {
  const path = `shops/${shopId}/restaurantTables`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(500)));
    return snap.docs
      .map((d) => ({ ...(d.data() as RestaurantTable), id: d.id }))
      .sort((a, b) => Number(a.sortOrder ?? 999) - Number(b.sortOrder ?? 999) || a.name.localeCompare(b.name));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export function subscribeRestaurantCategories(
  shopId: string,
  onData: (categories: RestaurantCategory[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `shops/${shopId}/restaurantCategories`;
  const q = query(collection(db, path), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as RestaurantCategory), id: d.id }))
        .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0) || a.name.localeCompare(b.name));
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeRestaurantMenu(
  shopId: string,
  onData: (items: RestaurantMenuItem[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `shops/${shopId}/restaurantMenu`;
  const q = query(collection(db, path), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as RestaurantMenuItem), id: d.id }))
        .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0) || a.name.localeCompare(b.name));
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeRestaurantModifierGroups(
  shopId: string,
  onData: (groups: RestaurantModifierGroup[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `shops/${shopId}/restaurantModifierGroups`;
  const q = query(collection(db, path), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as RestaurantModifierGroup), id: d.id }))
        .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0) || a.name.localeCompare(b.name));
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeRestaurantOrders(
  shopId: string,
  onData: (orders: RestaurantOrder[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `shops/${shopId}/restaurantOrders`;
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ ...(d.data() as RestaurantOrder), id: d.id }));
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeRestaurantPayments(
  shopId: string,
  onData: (payments: RestaurantPayment[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `shops/${shopId}/restaurantPayments`;
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(300));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ ...(d.data() as RestaurantPayment), id: d.id }));
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeRestaurantNotifications(
  shopId: string,
  onData: (logs: RestaurantNotificationLog[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `shops/${shopId}/restaurantNotifications`;
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ ...(d.data() as RestaurantNotificationLog), id: d.id }));
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ============================================================================
// SETTINGS & INTEGRATIONS (NO SECRETS STORED)
// ============================================================================

export async function getRestaurantSettings(shopId: string): Promise<RestaurantSettings | null> {
  const path = `shops/${shopId}/restaurantSettings/general`;
  try {
    const snap = await getDoc(doc(db, 'shops', shopId, 'restaurantSettings', 'general'));
    return snap.exists() ? (snap.data() as RestaurantSettings) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveRestaurantSettings(
  shopId: string,
  settings: RestaurantSettings
): Promise<RestaurantSettings> {
  const path = `shops/${shopId}/restaurantSettings/general`;
  const payload: RestaurantSettings = stripUndefinedDeep({
    ...settings,
    id: 'general',
    shopId,
    currency: 'PKR',
    currencySymbol: 'Rs.',
    taxRatePercent: Math.min(50, Math.max(0, roundPkr(Number(settings.taxRatePercent || 0)))),
    serviceChargePercent: Math.min(30, Math.max(0, roundPkr(Number(settings.serviceChargePercent || 0)))),
    discountValue: Math.max(0, roundPkr(Number(settings.discountValue || 0))),
    updatedAt: new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'shops', shopId, 'restaurantSettings', 'general'), payload);
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function buildDefaultIntegrations(shopId: string): RestaurantPrivateIntegrations {
  return {
    id: 'integrations',
    shopId,
    whatsappBusinessPhone: '',
    whatsappPhoneNumberId: '',
    notifyOnNew: true,
    notifyOnAccepted: false,
    notifyOnReady: true,
    notifyOnCancelled: false,
    soundAlertsEnabled: true,
    autoPrintKot: false,
    safepayEnabled: false,
    jazzcashEnabled: false,
    easypaisaEnabled: false,
    updatedAt: new Date().toISOString(),
  };
}

export async function getRestaurantIntegrations(
  shopId: string
): Promise<RestaurantPrivateIntegrations> {
  const path = `shops/${shopId}/restaurantSettings/integrations`;
  try {
    const snap = await getDoc(doc(db, 'shops', shopId, 'restaurantSettings', 'integrations'));
    return snap.exists()
      ? { ...buildDefaultIntegrations(shopId), ...(snap.data() as RestaurantPrivateIntegrations) }
      : buildDefaultIntegrations(shopId);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveRestaurantIntegrations(
  shopId: string,
  integrations: RestaurantPrivateIntegrations
): Promise<RestaurantPrivateIntegrations> {
  const path = `shops/${shopId}/restaurantSettings/integrations`;
  const payload: RestaurantPrivateIntegrations = stripUndefinedDeep({
    ...integrations,
    id: 'integrations',
    shopId,
    updatedAt: new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'shops', shopId, 'restaurantSettings', 'integrations'), payload);
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ============================================================================
// TABLES & QR TOKENS
// ============================================================================

export async function initializeRestaurantTablesClient(
  shopId: string,
  shop?: Shop | null
): Promise<{ createdCount: number; totalTables: number; maxTables: number }> {
  const cfg = getEffectiveRestaurantAdminConfig(shop?.restaurantConfig);
  if (!cfg.enabled) {
    throw new Error('Restaurant module is currently disabled for this shop by Super Admin.');
  }
  const targetCount = Math.min(DEFAULT_INITIAL_TABLE_COUNT, cfg.maxTables);
  const path = `shops/${shopId}/restaurantTables`;
  try {
    const [existingSnap, settingsSnap] = await Promise.all([
      getDocs(query(collection(db, path), limit(500))),
      getDoc(doc(db, 'shops', shopId, 'restaurantSettings', 'general')),
    ]);
    const existingSlugs = new Set(
      existingSnap.docs.map((d) => String((d.data() as RestaurantTable).slug || ''))
    );
    const nowIso = new Date().toISOString();
    const batch = writeBatch(db);
    let createdCount = 0;

    if (!settingsSnap.exists()) {
      batch.set(
        doc(db, 'shops', shopId, 'restaurantSettings', 'general'),
        buildDefaultRestaurantSettings({
          shopId,
          name: shop?.name || 'Restaurant',
          contactPhone: shop?.ownerPhone || '',
          contactEmail: shop?.ownerEmail || '',
          address: shop?.address || '',
          city: shop?.city || '',
          logoUrl: shop?.logoUrl || '',
          nowIso,
        })
      );
    }

    for (let i = 1; i <= targetCount; i++) {
      const slug = formatTableSlug(i);
      if (existingSlugs.has(slug)) continue;
      if (existingSnap.size + createdCount >= cfg.maxTables) break;
      const qrToken = generateSecureQrToken(24);
      const qrTokenHash = await sha256HexBrowser(qrToken);
      const name = formatTableNumberName(i);
      const tableId = `tbl_${slug}`;
      const tableDoc: RestaurantTable = {
        id: tableId,
        shopId,
        name,
        slug,
        qrToken,
        qrTokenHash,
        isActive: true,
        capacity: 4,
        sortOrder: i,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const tokenDocId = formatRestaurantTokenDocId(qrTokenHash);
      const tokenDoc: RestaurantTablePublicToken = {
        id: tokenDocId,
        shopId,
        tableId,
        tableName: name,
        tableSlug: slug,
        isActive: true,
        capacity: 4,
        updatedAt: nowIso,
      };
      batch.set(doc(db, 'shops', shopId, 'restaurantTables', tableId), tableDoc);
      batch.set(doc(db, 'shops', shopId, 'restaurantTableTokens', tokenDocId), tokenDoc);
      createdCount += 1;
    }

    if (createdCount > 0 || !settingsSnap.exists()) {
      await batch.commit();
    }
    return { createdCount, totalTables: existingSnap.size + createdCount, maxTables: cfg.maxTables };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function createRestaurantTable(
  shopId: string,
  input: { name: string; capacity?: number; zone?: string; notes?: string; isActive?: boolean },
  existingTables: RestaurantTable[],
  maxTables: number
): Promise<RestaurantTable> {
  if (existingTables.length >= maxTables) {
    throw new Error(`Table limit reached (${maxTables}). Ask Super Admin to increase your max table allowance.`);
  }
  const cleanName = sanitizeRestaurantText(input.name, 80);
  if (!cleanName) throw new Error('Table name is required.');
  const baseSlug = sanitizeRestaurantSlug(cleanName, `table-${existingTables.length + 1}`);
  const slugSet = new Set(existingTables.map((t) => t.slug));
  let slug = baseSlug;
  let suffix = 2;
  while (slugSet.has(slug)) {
    slug = `${baseSlug}-${suffix++}`;
  }
  const nowIso = new Date().toISOString();
  const qrToken = generateSecureQrToken(24);
  const qrTokenHash = await sha256HexBrowser(qrToken);
  const tableId = `tbl_${slug}_${Date.now().toString(36).slice(-4)}`;
  const nextSort =
    existingTables.reduce((max, t) => Math.max(max, Number(t.sortOrder || 0)), 0) + 1;

  const tableDoc: RestaurantTable = stripUndefinedDeep({
    id: tableId,
    shopId,
    name: cleanName,
    slug,
    qrToken,
    qrTokenHash,
    isActive: input.isActive !== false,
    capacity: Math.max(1, Math.min(100, Math.floor(Number(input.capacity || 4)))),
    zone: sanitizeRestaurantText(input.zone || '', 60) || undefined,
    notes: sanitizeRestaurantText(input.notes || '', 240) || undefined,
    sortOrder: nextSort,
    createdAt: nowIso,
    updatedAt: nowIso,
  });
  const tokenDocId = formatRestaurantTokenDocId(qrTokenHash);
  const tokenDoc: RestaurantTablePublicToken = stripUndefinedDeep({
    id: tokenDocId,
    shopId,
    tableId,
    tableName: tableDoc.name,
    tableSlug: tableDoc.slug,
    isActive: tableDoc.isActive,
    capacity: tableDoc.capacity,
    zone: tableDoc.zone,
    updatedAt: nowIso,
  });

  const path = `shops/${shopId}/restaurantTables/${tableId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'shops', shopId, 'restaurantTables', tableId), tableDoc);
    batch.set(doc(db, 'shops', shopId, 'restaurantTableTokens', tokenDocId), tokenDoc);
    await batch.commit();
    return tableDoc;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateRestaurantTable(
  shopId: string,
  table: RestaurantTable,
  patch: Partial<Pick<RestaurantTable, 'name' | 'capacity' | 'zone' | 'notes' | 'isActive'>>
): Promise<RestaurantTable> {
  const nowIso = new Date().toISOString();
  const updated: RestaurantTable = stripUndefinedDeep({
    ...table,
    name: patch.name !== undefined ? sanitizeRestaurantText(patch.name, 80) || table.name : table.name,
    capacity:
      patch.capacity !== undefined
        ? Math.max(1, Math.min(100, Math.floor(Number(patch.capacity || 4))))
        : table.capacity,
    zone: patch.zone !== undefined ? sanitizeRestaurantText(patch.zone, 60) || undefined : table.zone,
    notes: patch.notes !== undefined ? sanitizeRestaurantText(patch.notes, 240) || undefined : table.notes,
    isActive: patch.isActive !== undefined ? Boolean(patch.isActive) : table.isActive,
    updatedAt: nowIso,
  });
  const tokenDocId = formatRestaurantTokenDocId(table.qrTokenHash);
  const tokenDoc: RestaurantTablePublicToken = stripUndefinedDeep({
    id: tokenDocId,
    shopId,
    tableId: table.id,
    tableName: updated.name,
    tableSlug: updated.slug,
    isActive: updated.isActive,
    capacity: updated.capacity,
    zone: updated.zone,
    updatedAt: nowIso,
  });
  const path = `shops/${shopId}/restaurantTables/${table.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'shops', shopId, 'restaurantTables', table.id), updated);
    batch.set(doc(db, 'shops', shopId, 'restaurantTableTokens', tokenDocId), tokenDoc);
    await batch.commit();
    return updated;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function regenerateTableQrToken(
  shopId: string,
  table: RestaurantTable
): Promise<RestaurantTable> {
  const nowIso = new Date().toISOString();
  const newToken = generateSecureQrToken(24);
  const newHash = await sha256HexBrowser(newToken);
  const oldTokenDocId = formatRestaurantTokenDocId(table.qrTokenHash);
  const newTokenDocId = formatRestaurantTokenDocId(newHash);

  const updated: RestaurantTable = stripUndefinedDeep({
    ...table,
    qrToken: newToken,
    qrTokenHash: newHash,
    updatedAt: nowIso,
  });
  const newTokenDoc: RestaurantTablePublicToken = stripUndefinedDeep({
    id: newTokenDocId,
    shopId,
    tableId: table.id,
    tableName: table.name,
    tableSlug: table.slug,
    isActive: table.isActive,
    capacity: table.capacity,
    zone: table.zone,
    updatedAt: nowIso,
  });
  const path = `shops/${shopId}/restaurantTables/${table.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'shops', shopId, 'restaurantTableTokens', oldTokenDocId));
    batch.set(doc(db, 'shops', shopId, 'restaurantTableTokens', newTokenDocId), newTokenDoc);
    batch.set(doc(db, 'shops', shopId, 'restaurantTables', table.id), updated);
    await batch.commit();
    return updated;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteRestaurantTable(
  shopId: string,
  table: RestaurantTable,
  orders: RestaurantOrder[]
): Promise<void> {
  const check = canSafelyDeleteRestaurantTable(table.id, orders);
  if (!check.allowed) {
    throw new Error(check.reason || 'Table has active orders and cannot be deleted.');
  }
  const path = `shops/${shopId}/restaurantTables/${table.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'shops', shopId, 'restaurantTables', table.id));
    if (table.qrTokenHash) {
      batch.delete(doc(db, 'shops', shopId, 'restaurantTableTokens', formatRestaurantTokenDocId(table.qrTokenHash)));
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// MENU CATEGORIES, ITEMS & MODIFIERS
// ============================================================================

export async function saveRestaurantCategory(
  shopId: string,
  input: Partial<RestaurantCategory> & { name: string },
  existingCount: number
): Promise<RestaurantCategory> {
  const nowIso = new Date().toISOString();
  const cleanName = sanitizeRestaurantText(input.name, 80);
  if (!cleanName) throw new Error('Category name is required.');
  const slug = sanitizeRestaurantSlug(input.slug || cleanName, `category-${Date.now()}`);
  const id = input.id || `rcat_${Date.now().toString(36)}_${generateSecureQrToken(3)}`;
  const record: RestaurantCategory = stripUndefinedDeep({
    id,
    shopId,
    name: cleanName,
    slug,
    description: sanitizeRestaurantText(input.description || '', 240) || undefined,
    imageUrl: input.imageUrl?.trim() || undefined,
    sortOrder: input.sortOrder !== undefined ? Number(input.sortOrder) : existingCount + 1,
    isActive: input.isActive !== false,
    createdAt: input.createdAt || nowIso,
    updatedAt: nowIso,
  });
  const path = `shops/${shopId}/restaurantCategories/${id}`;
  try {
    await setDoc(doc(db, 'shops', shopId, 'restaurantCategories', id), record);
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteRestaurantCategory(
  shopId: string,
  categoryId: string,
  menuItems: RestaurantMenuItem[]
): Promise<void> {
  const check = canSafelyDeleteRestaurantCategory(categoryId, menuItems);
  if (!check.allowed) {
    throw new Error(check.reason || 'Remove items from this category first.');
  }
  const path = `shops/${shopId}/restaurantCategories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'restaurantCategories', categoryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function reorderRestaurantCategories(
  shopId: string,
  ordered: RestaurantCategory[]
): Promise<void> {
  const nowIso = new Date().toISOString();
  const batch = writeBatch(db);
  ordered.forEach((cat, idx) => {
    batch.update(doc(db, 'shops', shopId, 'restaurantCategories', cat.id), {
      sortOrder: idx + 1,
      updatedAt: nowIso,
    });
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `shops/${shopId}/restaurantCategories`);
  }
}

export async function saveRestaurantMenuItem(
  shopId: string,
  input: Partial<RestaurantMenuItem> & { name: string; categoryId: string; price: number },
  existingCount: number
): Promise<RestaurantMenuItem> {
  const nowIso = new Date().toISOString();
  const cleanName = sanitizeRestaurantText(input.name, 120);
  if (!cleanName) throw new Error('Dish name is required.');
  if (!input.categoryId) throw new Error('Please choose a category.');
  const price = Math.max(0, roundPkr(Number(input.price)));
  const id = input.id || `rmenu_${Date.now().toString(36)}_${generateSecureQrToken(3)}`;
  const record: RestaurantMenuItem = stripUndefinedDeep({
    id,
    shopId,
    categoryId: input.categoryId,
    name: cleanName,
    slug: sanitizeRestaurantSlug(input.slug || cleanName, id),
    description: sanitizeRestaurantText(input.description || '', 500) || undefined,
    price,
    imageUrl: input.imageUrl?.trim() || undefined,
    isAvailable: input.isAvailable !== false,
    isActive: input.isActive !== false,
    isFeatured: Boolean(input.isFeatured),
    prepTimeMinutes:
      input.prepTimeMinutes !== undefined && Number(input.prepTimeMinutes) > 0
        ? Math.min(240, Math.floor(Number(input.prepTimeMinutes)))
        : undefined,
    spiceLevel: input.spiceLevel || 'none',
    dietaryTags: Array.isArray(input.dietaryTags) ? input.dietaryTags.filter(Boolean) : [],
    modifierGroupIds: Array.isArray(input.modifierGroupIds) ? input.modifierGroupIds.filter(Boolean) : [],
    inlineVariants:
      Array.isArray(input.inlineVariants) && input.inlineVariants.length > 0 ? input.inlineVariants : [],
    inlineAddons:
      Array.isArray(input.inlineAddons) && input.inlineAddons.length > 0 ? input.inlineAddons : [],
    sortOrder: input.sortOrder !== undefined ? Number(input.sortOrder) : existingCount + 1,
    createdAt: input.createdAt || nowIso,
    updatedAt: nowIso,
  });
  const path = `shops/${shopId}/restaurantMenu/${id}`;
  try {
    await setDoc(doc(db, 'shops', shopId, 'restaurantMenu', id), record);
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function toggleMenuItemAvailability(
  shopId: string,
  itemId: string,
  patch: Partial<Pick<RestaurantMenuItem, 'isAvailable' | 'isActive'>>
): Promise<void> {
  const path = `shops/${shopId}/restaurantMenu/${itemId}`;
  try {
    await updateDoc(doc(db, 'shops', shopId, 'restaurantMenu', itemId), {
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteRestaurantMenuItem(shopId: string, itemId: string): Promise<void> {
  const path = `shops/${shopId}/restaurantMenu/${itemId}`;
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'restaurantMenu', itemId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveRestaurantModifierGroup(
  shopId: string,
  input: Partial<RestaurantModifierGroup> & { name: string },
  existingCount: number
): Promise<RestaurantModifierGroup> {
  const nowIso = new Date().toISOString();
  const cleanName = sanitizeRestaurantText(input.name, 80);
  if (!cleanName) throw new Error('Modifier group name is required.');
  const options = (input.options || [])
    .filter((o) => sanitizeRestaurantText(o.name, 80).length > 0)
    .map((o, idx) => ({
      id: o.id || `opt_${Date.now().toString(36)}_${idx}_${generateSecureQrToken(2)}`,
      name: sanitizeRestaurantText(o.name, 80),
      priceDelta: Math.max(0, roundPkr(Number(o.priceDelta || 0))),
      isAvailable: o.isAvailable !== false,
      sortOrder: idx + 1,
    }));
  if (options.length === 0) {
    throw new Error('Add at least one option to this modifier group.');
  }
  const type = input.type === 'variant' ? 'variant' : 'addon';
  const required = Boolean(input.required);
  const minSelect = required ? Math.max(1, Number(input.minSelect || 1)) : Math.max(0, Number(input.minSelect || 0));
  const maxSelect =
    type === 'variant'
      ? Math.max(1, Number(input.maxSelect || 1))
      : Math.max(minSelect || 1, Number(input.maxSelect || options.length));

  const id = input.id || `rmod_${Date.now().toString(36)}_${generateSecureQrToken(3)}`;
  const record: RestaurantModifierGroup = stripUndefinedDeep({
    id,
    shopId,
    name: cleanName,
    type,
    required,
    minSelect,
    maxSelect,
    options,
    sortOrder: input.sortOrder !== undefined ? Number(input.sortOrder) : existingCount + 1,
    isActive: input.isActive !== false,
    createdAt: input.createdAt || nowIso,
    updatedAt: nowIso,
  });
  const path = `shops/${shopId}/restaurantModifierGroups/${id}`;
  try {
    await setDoc(doc(db, 'shops', shopId, 'restaurantModifierGroups', id), record);
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteRestaurantModifierGroup(shopId: string, groupId: string): Promise<void> {
  const path = `shops/${shopId}/restaurantModifierGroups/${groupId}`;
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'restaurantModifierGroups', groupId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// ORDERS, PAYMENTS & WHATSAPP (MERCHANT)
// ============================================================================

export async function updateRestaurantOrderStatus(
  shopId: string,
  order: RestaurantOrder,
  nextStatus: RestaurantOrderStatus,
  actorLabel: string,
  reason?: string
): Promise<RestaurantOrder> {
  if (!canTransitionRestaurantOrderStatus(order.status, nextStatus)) {
    throw new Error(`Cannot change order from "${order.status}" to "${nextStatus}".`);
  }
  try {
    const res = await apiFetch(`/api/restaurant/orders/${encodeURIComponent(order.id)}/status`, {
      method: 'POST',
      headers: await getBearerHeaders(),
      body: JSON.stringify({ shopId, status: nextStatus, reason }),
    });
    const contentType = String(res.headers.get('content-type') || '').toLowerCase();
    const isJson = contentType.includes('application/json');
    if (res.ok && isJson) {
      const json = await res.json();
      return json.order as RestaurantOrder;
    }
    if (!isJson && (res.status === 404 || res.status === 405 || res.status >= 500)) {
      throw new ApiClientError(`Non-JSON status ${res.status}`, res.status, true);
    }
    const json = isJson ? await res.json().catch(() => ({})) : {};
    if (!res.ok) throw new Error((json as any)?.error || 'Failed to update order status.');
    return (json as any).order as RestaurantOrder;
  } catch (err) {
    if (!((err instanceof ApiClientError && err.isUnconfiguredBackend) || err instanceof TypeError)) {
      throw err;
    }
    const nowIso = new Date().toISOString();
    const updated: RestaurantOrder = stripUndefinedDeep({
      ...order,
      status: nextStatus,
      cancellationReason:
        nextStatus === 'cancelled' || nextStatus === 'rejected'
          ? sanitizeRestaurantText(reason || '', 300) || order.cancellationReason
          : order.cancellationReason,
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
          actor: actorLabel,
          ...(reason ? { note: sanitizeRestaurantText(reason, 300) } : {}),
        },
      ],
      updatedAt: nowIso,
    });
    const batch = writeBatch(db);
    batch.set(doc(db, 'shops', shopId, 'restaurantOrders', order.id), updated);
    batch.set(doc(db, 'shops', shopId, 'restaurantOrderTracking', order.trackingId), buildTrackingDoc(updated));
    await batch.commit();
    return updated;
  }
}

export async function confirmCashPayment(
  shopId: string,
  order: RestaurantOrder,
  actorUid: string,
  actorEmail: string,
  notes?: string
): Promise<{ payment: RestaurantPayment; order: RestaurantOrder }> {
  try {
    const res = await apiFetch(`/api/restaurant/orders/${encodeURIComponent(order.id)}/payments/cash`, {
      method: 'POST',
      headers: await getBearerHeaders(),
      body: JSON.stringify({ shopId, notes }),
    });
    const contentType = String(res.headers.get('content-type') || '').toLowerCase();
    const isJson = contentType.includes('application/json');
    if (res.ok && isJson) {
      const json = await res.json();
      return { payment: json.payment as RestaurantPayment, order: json.order as RestaurantOrder };
    }
    if (!isJson && (res.status === 404 || res.status === 405 || res.status >= 500)) {
      throw new ApiClientError(`Non-JSON status ${res.status}`, res.status, true);
    }
    const json = isJson ? await res.json().catch(() => ({})) : {};
    if (!res.ok) throw new Error((json as any)?.error || 'Failed to confirm cash payment.');
    return { payment: (json as any).payment as RestaurantPayment, order: (json as any).order as RestaurantOrder };
  } catch (err) {
    if (!((err instanceof ApiClientError && err.isUnconfiguredBackend) || err instanceof TypeError)) {
      throw err;
    }
    if (order.paymentStatus === 'paid') throw new Error('Order is already paid.');
    const nowIso = new Date().toISOString();
    const paymentId = `rpay_${Date.now()}_${generateSecureQrToken(3)}`;
    const transactionRef = `CASH-${order.orderNumber}-${generateSecureQrToken(2).toUpperCase()}`;
    const payment: RestaurantPayment = stripUndefinedDeep({
      id: paymentId,
      shopId,
      orderId: order.id,
      orderNumber: order.orderNumber,
      tableName: order.tableName,
      customerName: order.customerName,
      method: 'cash',
      provider: 'cash',
      amount: roundPkr(order.total),
      orderExpectedAmount: roundPkr(order.total),
      currency: 'PKR',
      status: 'paid',
      transactionRef,
      recordedByUid: actorUid,
      recordedByEmail: actorEmail,
      verifiedByUid: actorUid,
      verifiedByEmail: actorEmail,
      verifiedAt: nowIso,
      notes: sanitizeRestaurantText(notes || '', 240) || undefined,
      auditHistory: [
        {
          id: `aud_${Date.now()}_cash`,
          action: 'cash_confirmed',
          previousStatus: order.paymentStatus,
          nextStatus: 'paid',
          actorUid,
          actorEmail,
          actorRole: 'staff',
          note: sanitizeRestaurantText(notes || 'Cash received at table/counter', 240),
          at: nowIso,
        },
      ],
      paidAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    const updatedOrder: RestaurantOrder = stripUndefinedDeep({
      ...order,
      paymentMethod: 'cash',
      paymentProvider: 'cash',
      paymentStatus: 'paid',
      paymentReference: transactionRef,
      paymentVerifiedByUid: actorUid,
      paymentVerifiedByEmail: actorEmail,
      paymentVerifiedAt: nowIso,
      paymentRejectionReason: undefined,
      screenshotRequested: false,
      paidAt: nowIso,
      updatedAt: nowIso,
    });
    const batch = writeBatch(db);
    batch.set(doc(db, 'shops', shopId, 'restaurantPayments', paymentId), payment);
    batch.set(doc(db, 'shops', shopId, 'restaurantOrders', order.id), updatedOrder);
    batch.set(
      doc(db, 'shops', shopId, 'restaurantOrderTracking', order.trackingId),
      buildTrackingDoc(updatedOrder)
    );
    await batch.commit();
    return { payment, order: updatedOrder };
  }
}

export type PosOrderType = 'dine_in' | 'takeaway' | 'pickup';

export async function createPosRestaurantOrder(params: {
  shopId: string;
  shopSlug: string;
  orderType: PosOrderType;
  table?: Pick<RestaurantTable, 'id' | 'name' | 'slug'> | null;
  customerName: string;
  customerPhone?: string;
  notes?: string;
  requestedLines: RequestedOrderLineInput[];
  menuItems: RestaurantMenuItem[];
  modifierGroups: RestaurantModifierGroup[];
  settings: Pick<
    RestaurantSettings,
    'taxRatePercent' | 'serviceChargePercent' | 'discountType' | 'discountValue' | 'discountLabel' | 'estimatedPrepMinutes'
  >;
  discountOverride?: {
    type: RestaurantDiscountType;
    value: number;
    label?: string;
  };
  paymentMethod: 'cash' | 'manual';
  manualProvider?: RestaurantManualPaymentProvider;
  paymentReference?: string;
  collectCashNow?: boolean;
  canConfirmCash?: boolean;
  actorUid: string;
  actorEmail: string;
  idempotencyKey?: string;
}): Promise<{ order: RestaurantOrder; payment?: RestaurantPayment }> {
  const menuItemsById = new Map<string, RestaurantMenuItem>();
  for (const item of params.menuItems) menuItemsById.set(item.id, item);

  const modifierGroupsById = new Map<string, RestaurantModifierGroup>();
  for (const grp of params.modifierGroups) modifierGroupsById.set(grp.id, grp);

  const effectiveSettings = params.discountOverride
    ? {
        ...params.settings,
        discountType: params.discountOverride.type,
        discountValue: params.discountOverride.value,
        discountLabel: params.discountOverride.label ?? params.settings.discountLabel,
      }
    : params.settings;

  const totals = calculateAuthoritativeRestaurantOrder({
    requestedLines: params.requestedLines,
    menuItemsById,
    modifierGroupsById,
    settings: effectiveSettings,
  });

  if (params.orderType === 'dine_in' && !params.table) {
    throw new Error('Please select a dining table for Dine-In orders.');
  }

  let cleanManualRef = '';
  if (params.paymentMethod === 'manual') {
    if (!params.manualProvider || !isManualPaymentProvider(params.manualProvider)) {
      throw new Error('Please select a valid manual transfer method.');
    }
    const check = validateManualTransactionId(params.paymentReference || '');
    if (check.ok === false) {
      throw new Error(check.error);
    }
    cleanManualRef = check.value;
  }

  const nowIso = new Date().toISOString();
  const orderId = `rord_pos_${Date.now()}_${generateSecureQrToken(4)}`;
  const orderNumber = generateOrderNumber(
    params.orderType === 'dine_in' ? 'POS' : params.orderType === 'takeaway' ? 'TWY' : 'PKP'
  );
  const trackingToken = generateSecureQrToken(24);
  const trackingTokenHash = await sha256HexBrowser(trackingToken);
  const trackingId = formatRestaurantTrackingDocId(trackingTokenHash);

  const tableId =
    params.orderType === 'dine_in' && params.table
      ? params.table.id
      : params.orderType === 'takeaway'
      ? 'pos_takeaway'
      : 'pos_pickup';
  const tableName =
    params.orderType === 'dine_in' && params.table
      ? params.table.name
      : params.orderType === 'takeaway'
      ? 'Takeaway'
      : 'Pickup';
  const tableSlug =
    params.orderType === 'dine_in' && params.table
      ? params.table.slug
      : params.orderType === 'takeaway'
      ? 'takeaway'
      : 'pickup';

  const safeCustomerName = sanitizeRestaurantText(
    params.customerName || (params.orderType === 'dine_in' ? 'Walk-in Guest' : `${tableName} Guest`),
    120
  );
  const safePhone = sanitizeRestaurantText(params.customerPhone || '', 30);
  const safeNotes = sanitizeRestaurantText(params.notes || '', 500);

  const paymentProvider: RestaurantPaymentProvider =
    params.paymentMethod === 'manual' && params.manualProvider
      ? params.manualProvider
      : 'cash';

  // Firestore rules strictly enforce that manual transfers start as pending_verification
  // and cash orders start as unpaid (never forged directly as paid on create).
  const initialPaymentStatus =
    params.paymentMethod === 'manual' ? 'pending_verification' : 'unpaid';

  let paymentId: string | undefined;
  let manualPaymentRecord: RestaurantPayment | undefined;
  if (params.paymentMethod === 'manual' && params.manualProvider) {
    paymentId = `rpay_${Date.now()}_${generateSecureQrToken(3)}`;
    manualPaymentRecord = stripUndefinedDeep({
      id: paymentId,
      shopId: params.shopId,
      orderId,
      orderNumber,
      tableName,
      customerName: safeCustomerName,
      method: 'manual',
      provider: params.manualProvider,
      amount: roundPkr(totals.total),
      orderExpectedAmount: roundPkr(totals.total),
      currency: 'PKR',
      status: 'pending_verification',
      transactionRef: cleanManualRef,
      trackingTokenHash,
      attemptNumber: 1,
      auditHistory: [
        {
          id: `aud_${Date.now()}_pos_manual`,
          action: 'proof_submitted',
          previousStatus: 'unpaid',
          nextStatus: 'pending_verification',
          actorUid: params.actorUid,
          actorEmail: params.actorEmail,
          actorRole: 'staff',
          note: 'Recorded at POS counter — awaiting verification',
          at: nowIso,
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  const order: RestaurantOrder = stripUndefinedDeep({
    id: orderId,
    shopId: params.shopId,
    shopSlug: params.shopSlug,
    orderNumber,
    idempotencyKey: params.idempotencyKey,
    trackingId,
    trackingTokenHash,
    tableId,
    tableName,
    tableSlug,
    customerName: safeCustomerName,
    ...(safePhone ? { customerPhone: safePhone } : {}),
    ...(safeNotes ? { notes: safeNotes } : {}),
    items: totals.items,
    subtotal: totals.subtotal,
    discountType: totals.discountType,
    discountValue: totals.discountValue,
    discountAmount: totals.discountAmount,
    ...(totals.discountLabel ? { discountLabel: totals.discountLabel } : {}),
    taxRatePercent: totals.taxRatePercent,
    taxAmount: totals.taxAmount,
    serviceChargePercent: totals.serviceChargePercent,
    serviceChargeAmount: totals.serviceChargeAmount,
    total: totals.total,
    currency: 'PKR',
    status: 'new',
    paymentMethod: params.paymentMethod,
    paymentProvider,
    paymentStatus: initialPaymentStatus,
    ...(cleanManualRef ? { paymentReference: cleanManualRef } : {}),
    ...(paymentId ? { latestPaymentId: paymentId, manualProofSubmittedAt: nowIso, manualPaymentAttemptCount: 1 } : {}),
    statusHistory: [
      {
        status: 'new',
        at: nowIso,
        actor: params.actorEmail || 'POS Counter',
        note: `${tableName} ticket created at POS`,
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  const batch = writeBatch(db);
  batch.set(doc(db, 'shops', params.shopId, 'restaurantOrders', orderId), order);
  batch.set(
    doc(db, 'shops', params.shopId, 'restaurantOrderTracking', trackingId),
    buildTrackingDoc(order, params.settings.estimatedPrepMinutes)
  );
  if (manualPaymentRecord && paymentId) {
    batch.set(doc(db, 'shops', params.shopId, 'restaurantPayments', paymentId), manualPaymentRecord);
  }
  await batch.commit();

  if (params.paymentMethod === 'cash' && params.collectCashNow && params.canConfirmCash) {
    const confirmed = await confirmCashPayment(
      params.shopId,
      order,
      params.actorUid,
      params.actorEmail,
      'Cash collected at POS counter'
    );
    return { order: confirmed.order, payment: confirmed.payment };
  }

  return { order, payment: manualPaymentRecord };
}

export async function transferRestaurantOrderTable(params: {
  shopId: string;
  order: RestaurantOrder;
  targetTable: Pick<RestaurantTable, 'id' | 'name' | 'slug'>;
  actorLabel: string;
}): Promise<RestaurantOrder> {
  if (params.order.tableId === params.targetTable.id) {
    return params.order;
  }
  const nowIso = new Date().toISOString();
  const updated: RestaurantOrder = stripUndefinedDeep({
    ...params.order,
    tableId: params.targetTable.id,
    tableName: params.targetTable.name,
    tableSlug: params.targetTable.slug,
    statusHistory: [
      ...(params.order.statusHistory || []),
      {
        status: params.order.status,
        at: nowIso,
        actor: params.actorLabel,
        note: `Transferred from ${params.order.tableName} to ${params.targetTable.name}`,
      },
    ],
    updatedAt: nowIso,
  });

  const batch = writeBatch(db);
  batch.set(doc(db, 'shops', params.shopId, 'restaurantOrders', params.order.id), updated);
  batch.set(
    doc(db, 'shops', params.shopId, 'restaurantOrderTracking', params.order.trackingId),
    buildTrackingDoc(updated)
  );
  await batch.commit();
  return updated;
}

export async function approveManualPayment(params: {
  shopId: string;
  payment: RestaurantPayment;
  order: RestaurantOrder;
  actorUid: string;
  actorEmail: string;
  note?: string;
}): Promise<{ payment: RestaurantPayment; order: RestaurantOrder }> {
  const { shopId, payment, order, actorUid, actorEmail, note } = params;
  if (!auth.currentUser) throw new Error('You must be signed in as authorized staff to approve payments.');
  if (payment.status === 'paid') throw new Error('This payment has already been approved.');
  if (payment.shopId !== shopId || order.shopId !== shopId || payment.orderId !== order.id) {
    throw new Error('Order and payment tenant mismatch.');
  }

  const nowIso = new Date().toISOString();
  const cleanNote = sanitizeRestaurantText(note || '', 240);
  const previousStatus = payment.status;
  const auditEntry: RestaurantPaymentAuditEntry = stripUndefinedDeep({
    id: `aud_${Date.now()}_${generateSecureQrToken(2)}`,
    action: 'approved',
    previousStatus,
    nextStatus: 'paid',
    actorUid,
    actorEmail: actorEmail || undefined,
    actorRole: 'staff',
    note: cleanNote || 'Manual transfer receipt verified and approved.',
    at: nowIso,
  });

  const updatedPayment: RestaurantPayment = stripUndefinedDeep({
    ...payment,
    status: 'paid',
    verifiedByUid: actorUid,
    verifiedByEmail: actorEmail || undefined,
    verifiedAt: nowIso,
    rejectionReason: undefined,
    screenshotRequested: false,
    notes: cleanNote || payment.notes,
    paidAt: nowIso,
    auditHistory: [...(payment.auditHistory || []), auditEntry],
    updatedAt: nowIso,
  });

  const updatedOrder: RestaurantOrder = stripUndefinedDeep({
    ...order,
    paymentMethod: 'manual',
    paymentProvider: payment.provider,
    paymentStatus: 'paid',
    paymentReference: payment.transactionRef,
    latestPaymentId: payment.id,
    paymentVerifiedByUid: actorUid,
    paymentVerifiedByEmail: actorEmail || undefined,
    paymentVerifiedAt: nowIso,
    paymentRejectionReason: undefined,
    screenshotRequested: false,
    paidAt: nowIso,
    updatedAt: nowIso,
  });

  const batch = writeBatch(db);
  batch.set(doc(db, 'shops', shopId, 'restaurantPayments', payment.id), updatedPayment);
  batch.set(doc(db, 'shops', shopId, 'restaurantOrders', order.id), updatedOrder);
  batch.set(
    doc(db, 'shops', shopId, 'restaurantOrderTracking', order.trackingId),
    buildTrackingDoc(updatedOrder)
  );
  await batch.commit();
  return { payment: updatedPayment, order: updatedOrder };
}

export async function rejectManualPayment(params: {
  shopId: string;
  payment: RestaurantPayment;
  order: RestaurantOrder;
  actorUid: string;
  actorEmail: string;
  reason: string;
  requestNewScreenshot?: boolean;
}): Promise<{ payment: RestaurantPayment; order: RestaurantOrder }> {
  const { shopId, payment, order, actorUid, actorEmail, reason, requestNewScreenshot = false } = params;
  if (!auth.currentUser) throw new Error('You must be signed in as authorized staff to reject payments.');
  const cleanReason = sanitizeRestaurantText(reason, 300);
  if (!cleanReason) {
    throw new Error(
      requestNewScreenshot
        ? 'Please tell the customer why a new screenshot is needed.'
        : 'Please provide a rejection reason.'
    );
  }
  if (payment.status === 'paid') {
    throw new Error('Approved payments cannot be rejected. Record a refund instead.');
  }
  if (payment.shopId !== shopId || order.shopId !== shopId || payment.orderId !== order.id) {
    throw new Error('Order and payment tenant mismatch.');
  }

  const nowIso = new Date().toISOString();
  const previousStatus = payment.status;
  const auditEntry: RestaurantPaymentAuditEntry = stripUndefinedDeep({
    id: `aud_${Date.now()}_${generateSecureQrToken(2)}`,
    action: requestNewScreenshot ? 'new_screenshot_requested' : 'rejected',
    previousStatus,
    nextStatus: 'rejected',
    actorUid,
    actorEmail: actorEmail || undefined,
    actorRole: 'staff',
    rejectionReason: cleanReason,
    note: requestNewScreenshot ? 'Requested replacement payment screenshot.' : 'Payment proof rejected.',
    at: nowIso,
  });

  const updatedPayment: RestaurantPayment = stripUndefinedDeep({
    ...payment,
    status: 'rejected',
    verifiedByUid: actorUid,
    verifiedByEmail: actorEmail || undefined,
    verifiedAt: nowIso,
    rejectionReason: cleanReason,
    screenshotRequested: requestNewScreenshot,
    auditHistory: [...(payment.auditHistory || []), auditEntry],
    updatedAt: nowIso,
  });

  const updatedOrder: RestaurantOrder = stripUndefinedDeep({
    ...order,
    paymentStatus: 'rejected',
    paymentRejectionReason: cleanReason,
    screenshotRequested: requestNewScreenshot,
    paymentVerifiedByUid: actorUid,
    paymentVerifiedByEmail: actorEmail || undefined,
    paymentVerifiedAt: nowIso,
    updatedAt: nowIso,
  });

  const batch = writeBatch(db);
  batch.set(doc(db, 'shops', shopId, 'restaurantPayments', payment.id), updatedPayment);
  batch.set(doc(db, 'shops', shopId, 'restaurantOrders', order.id), updatedOrder);
  batch.set(
    doc(db, 'shops', shopId, 'restaurantOrderTracking', order.trackingId),
    buildTrackingDoc(updatedOrder)
  );
  await batch.commit();
  return { payment: updatedPayment, order: updatedOrder };
}

export async function markPaymentRefundPending(params: {
  shopId: string;
  payment: RestaurantPayment;
  order?: RestaurantOrder;
  actorUid: string;
  actorEmail: string;
  reason: string;
}): Promise<RestaurantPayment> {
  const { shopId, payment, order, actorUid, actorEmail, reason } = params;
  const cleanReason = sanitizeRestaurantText(reason, 300);
  if (!cleanReason) throw new Error('Please provide a refund reason.');
  if (payment.status !== 'paid') throw new Error('Only paid transactions can be marked Refund Pending.');
  const nowIso = new Date().toISOString();
  const auditEntry: RestaurantPaymentAuditEntry = stripUndefinedDeep({
    id: `aud_${Date.now()}_${generateSecureQrToken(2)}`,
    action: 'refund_requested',
    previousStatus: payment.status,
    nextStatus: 'refund_pending',
    actorUid,
    actorEmail: actorEmail || undefined,
    actorRole: 'staff',
    note: cleanReason,
    at: nowIso,
  });
  const updatedPayment: RestaurantPayment = stripUndefinedDeep({
    ...payment,
    status: 'refund_pending',
    refundReason: cleanReason,
    auditHistory: [...(payment.auditHistory || []), auditEntry],
    updatedAt: nowIso,
  });
  const batch = writeBatch(db);
  batch.set(doc(db, 'shops', shopId, 'restaurantPayments', payment.id), updatedPayment);
  if (order) {
    const updatedOrder: RestaurantOrder = stripUndefinedDeep({
      ...order,
      paymentStatus: 'refund_pending',
      updatedAt: nowIso,
    });
    batch.set(doc(db, 'shops', shopId, 'restaurantOrders', order.id), updatedOrder);
    batch.set(
      doc(db, 'shops', shopId, 'restaurantOrderTracking', order.trackingId),
      buildTrackingDoc(updatedOrder)
    );
  }
  await batch.commit();
  return updatedPayment;
}

export async function recordPaymentRefund(
  shopId: string,
  payment: RestaurantPayment,
  order: RestaurantOrder | undefined,
  reason: string
): Promise<RestaurantPayment> {
  const cleanReason = sanitizeRestaurantText(reason, 300);
  if (!cleanReason) throw new Error('Please provide a refund reason.');
  try {
    const res = await apiFetch(`/api/restaurant/payments/${encodeURIComponent(payment.id)}/refund`, {
      method: 'POST',
      headers: await getBearerHeaders(),
      body: JSON.stringify({ shopId, reason: cleanReason }),
    });
    const contentType = String(res.headers.get('content-type') || '').toLowerCase();
    const isJson = contentType.includes('application/json');
    if (res.ok && isJson) {
      const json = await res.json();
      return json.payment as RestaurantPayment;
    }
    if (!isJson && (res.status === 404 || res.status === 405 || res.status >= 500)) {
      throw new ApiClientError(`Non-JSON status ${res.status}`, res.status, true);
    }
    const json = isJson ? await res.json().catch(() => ({})) : {};
    if (!res.ok) throw new Error((json as any)?.error || 'Failed to record refund.');
    return (json as any).payment as RestaurantPayment;
  } catch (err) {
    if (!((err instanceof ApiClientError && err.isUnconfiguredBackend) || err instanceof TypeError)) {
      throw err;
    }
    const nowIso = new Date().toISOString();
    const auditEntry: RestaurantPaymentAuditEntry = stripUndefinedDeep({
      id: `aud_${Date.now()}_${generateSecureQrToken(2)}`,
      action: 'refunded',
      previousStatus: payment.status,
      nextStatus: 'refunded',
      actorUid: auth.currentUser?.uid || 'merchant',
      actorEmail: auth.currentUser?.email || undefined,
      actorRole: 'staff',
      note: cleanReason,
      at: nowIso,
    });
    const updatedPayment: RestaurantPayment = stripUndefinedDeep({
      ...payment,
      status: 'refunded',
      refundedAmount: payment.amount,
      refundReason: cleanReason,
      refundedAt: nowIso,
      auditHistory: [...(payment.auditHistory || []), auditEntry],
      updatedAt: nowIso,
    });
    const batch = writeBatch(db);
    batch.set(doc(db, 'shops', shopId, 'restaurantPayments', payment.id), updatedPayment);
    if (order) {
      const updatedOrder: RestaurantOrder = stripUndefinedDeep({
        ...order,
        paymentStatus: 'refunded',
        updatedAt: nowIso,
      });
      batch.set(doc(db, 'shops', shopId, 'restaurantOrders', order.id), updatedOrder);
      batch.set(
        doc(db, 'shops', shopId, 'restaurantOrderTracking', order.trackingId),
        buildTrackingDoc(updatedOrder)
      );
    }
    await batch.commit();
    return updatedPayment;
  }
}

const DEFAULT_UNCONFIGURED_GATEWAYS: RestaurantGatewayStatus[] = [
  {
    provider: 'safepay',
    label: 'Safepay (Cards & Wallets)',
    configured: false,
    environment: 'unconfigured',
    missingEnvVars: [],
    webhookPath: '/api/restaurant/payments/webhook/safepay',
    requiresBlazeOrNodeServer: true,
  },
  {
    provider: 'jazzcash',
    label: 'JazzCash Merchant Gateway',
    configured: false,
    environment: 'unconfigured',
    missingEnvVars: [],
    webhookPath: '/api/restaurant/payments/webhook/jazzcash',
    requiresBlazeOrNodeServer: true,
  },
  {
    provider: 'easypaisa',
    label: 'Easypaisa Online Checkout',
    configured: false,
    environment: 'unconfigured',
    missingEnvVars: [],
    webhookPath: '/api/restaurant/payments/webhook/easypaisa',
    requiresBlazeOrNodeServer: true,
  },
];

export async function getGatewayStatuses(): Promise<{
  gateways: RestaurantGatewayStatus[];
  webhookSettlementReady: boolean;
  backendUnavailable: boolean;
}> {
  try {
    const res = await apiFetch('/api/restaurant/payments/gateways', {
      headers: await getBearerHeaders(),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.error || 'Failed to check gateways.');
    return {
      gateways: Array.isArray(json.gateways) ? json.gateways : DEFAULT_UNCONFIGURED_GATEWAYS,
      webhookSettlementReady: Boolean(json.webhookSettlementReady),
      backendUnavailable: false,
    };
  } catch (err) {
    if (err instanceof ApiClientError && err.isUnconfiguredBackend) {
      return {
        gateways: DEFAULT_UNCONFIGURED_GATEWAYS,
        webhookSettlementReady: false,
        backendUnavailable: true,
      };
    }
    throw err;
  }
}

export async function getWhatsAppStatus(phoneNumberId?: string): Promise<{
  configured: boolean;
  apiVersion: string;
  missingEnvVars: string[];
  backendUnavailable: boolean;
}> {
  try {
    const qs = phoneNumberId ? `?phoneNumberId=${encodeURIComponent(phoneNumberId)}` : '';
    const res = await apiFetch(`/api/restaurant/whatsapp/status${qs}`, {
      headers: await getBearerHeaders(),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.error || 'Failed to check WhatsApp status.');
    return {
      configured: Boolean(json.status?.configured),
      apiVersion: String(json.status?.apiVersion || 'v21.0'),
      missingEnvVars: Array.isArray(json.status?.missingEnvVars) ? json.status.missingEnvVars : [],
      backendUnavailable: false,
    };
  } catch (err) {
    if (err instanceof ApiClientError && err.isUnconfiguredBackend) {
      return {
        configured: false,
        apiVersion: 'v21.0',
        missingEnvVars: [],
        backendUnavailable: true,
      };
    }
    throw err;
  }
}

export async function sendWhatsAppOrderUpdate(params: {
  shopId: string;
  order: RestaurantOrder;
  restaurantName: string;
  event: RestaurantNotificationLog['event'];
  recipientPhone: string;
}): Promise<{
  ok: boolean;
  status: RestaurantNotificationLog['status'];
  error?: string;
  clickToChatUrl: string;
}> {
  const msg = formatRestaurantOrderWhatsAppMessage(params.order, params.restaurantName, params.event);
  const clickToChatUrl = buildWhatsAppClickToChatUrl(params.recipientPhone, msg);
  try {
    const res = await apiFetch('/api/restaurant/whatsapp/send', {
      method: 'POST',
      headers: await getBearerHeaders(),
      body: JSON.stringify({
        shopId: params.shopId,
        orderId: params.order.id,
        event: params.event,
        recipientPhone: params.recipientPhone,
      }),
    });
    const json = await res.json().catch(() => ({}));
    return {
      ok: Boolean(json.ok),
      status: (json.status || 'failed') as RestaurantNotificationLog['status'],
      error: json.error,
      clickToChatUrl: json.clickToChatUrl || clickToChatUrl,
    };
  } catch (err) {
    if (err instanceof ApiClientError && err.isUnconfiguredBackend) {
      return {
        ok: false,
        status: 'not_configured',
        error: 'Automated WhatsApp Cloud API requires a Node.js server or Firebase Blaze Cloud Functions. Use the click-to-chat button instead.',
        clickToChatUrl,
      };
    }
    throw err;
  }
}

export async function logWhatsAppFallbackOpened(
  shopId: string,
  order: RestaurantOrder,
  event: RestaurantNotificationLog['event'],
  recipientPhone: string,
  messagePreview: string
): Promise<void> {
  const id = `rwa_${Date.now()}_${generateSecureQrToken(3)}`;
  const logDoc: RestaurantNotificationLog = {
    id,
    shopId,
    orderId: order.id,
    orderNumber: order.orderNumber,
    channel: 'whatsapp_click_to_chat',
    event,
    recipientPhone: recipientPhone || 'manual',
    messagePreview: messagePreview.slice(0, 300),
    status: 'fallback_opened',
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(db, 'shops', shopId, 'restaurantNotifications', id), logDoc).catch(() => {});
}

// ============================================================================
// PUBLIC CUSTOMER STOREFRONT & TRACKING
// ============================================================================

export type RestaurantMenuErrorCode =
  | 'RESTAURANT_NOT_FOUND'
  | 'RESTAURANT_UNAVAILABLE'
  | 'INVALID_QR_TOKEN'
  | 'TABLE_INACTIVE'
  | 'TEMP_UNAVAILABLE';

export class RestaurantMenuError extends Error {
  code: RestaurantMenuErrorCode;
  causeError?: unknown;

  constructor(code: RestaurantMenuErrorCode, message: string, causeError?: unknown) {
    super(message);
    this.name = 'RestaurantMenuError';
    this.code = code;
    this.causeError = causeError;
  }
}

async function resolveShopIdPublicFirestore(rawSlug: string): Promise<{
  shopId: string;
  shopPublic: Record<string, any>;
}> {
  const slug = sanitizeRestaurantSlug(rawSlug, '');
  if (!slug || slug.length < 2) {
    throw new RestaurantMenuError('RESTAURANT_NOT_FOUND', 'This restaurant link is invalid.');
  }

  let shopId = slug;
  try {
    const slugSnap = await getDoc(doc(db, 'shop_slugs', slug));
    if (slugSnap.exists()) {
      shopId = String(slugSnap.data()?.shopId || slug);
    }
  } catch (err) {
    console.warn('[RestaurantMenu] shop_slugs read warning:', slug, err);
  }

  let pubSnap;
  try {
    pubSnap = await getDoc(doc(db, 'shops_public', shopId));
  } catch (err) {
    console.error('[RestaurantMenu] shops_public read failed:', shopId, err);
    throw new RestaurantMenuError(
      'TEMP_UNAVAILABLE',
      'Unable to reach the restaurant menu right now. Please check your connection and retry.',
      err
    );
  }

  if (!pubSnap.exists()) {
    throw new RestaurantMenuError(
      'RESTAURANT_NOT_FOUND',
      'We could not find a restaurant matching this link. Please check the URL or scan the table QR code again.'
    );
  }

  const shopPublic = pubSnap.data() || {};
  if (shopPublic.status === 'suspended' || shopPublic.status === 'inactive') {
    throw new RestaurantMenuError(
      'RESTAURANT_UNAVAILABLE',
      'This restaurant is currently unavailable.'
    );
  }
  return { shopId, shopPublic };
}

async function resolvePublicRestaurantFromFirestore(
  shopSlug: string,
  tableSlug?: string,
  token?: string
): Promise<RestaurantPublicResolvePayload & { staticSparkMode: boolean }> {
  const { shopId, shopPublic } = await resolveShopIdPublicFirestore(shopSlug);
  let table: RestaurantPublicResolvePayload['table'] = null;

  if (tableSlug || token) {
    if (!token || token.length < 16) {
      throw new RestaurantMenuError(
        'INVALID_QR_TOKEN',
        'Invalid or missing table QR token. Please scan the QR code printed on your table.'
      );
    }
    const tokenHash = await sha256HexBrowser(token);
    let tokenDocSnap;
    try {
      tokenDocSnap = await getDoc(
        doc(db, 'shops', shopId, 'restaurantTableTokens', formatRestaurantTokenDocId(tokenHash))
      );
    } catch (err) {
      console.error('[RestaurantMenu] table token read failed:', shopId, err);
      throw new RestaurantMenuError(
        'TEMP_UNAVAILABLE',
        'Unable to verify this table QR code right now. Please retry.',
        err
      );
    }
    if (!tokenDocSnap.exists()) {
      throw new RestaurantMenuError(
        'INVALID_QR_TOKEN',
        'This table QR code is invalid or has been regenerated. Please scan the latest QR code on your table.'
      );
    }
    const td = tokenDocSnap.data() as RestaurantTablePublicToken;
    const cleanTableSlug = sanitizeRestaurantSlug(tableSlug || '', '');
    if (cleanTableSlug && td.tableSlug !== cleanTableSlug) {
      throw new RestaurantMenuError(
        'INVALID_QR_TOKEN',
        'This QR code does not match the selected table.'
      );
    }
    if (td.isActive === false) {
      throw new RestaurantMenuError(
        'TABLE_INACTIVE',
        `${td.tableName} is currently inactive. Please contact restaurant staff.`
      );
    }
    table = {
      id: td.tableId,
      name: td.tableName,
      slug: td.tableSlug,
      capacity: td.capacity,
      zone: td.zone,
    };
  }

  const [settingsRes, catsRes, menuRes, modsRes] = await Promise.allSettled([
    getDoc(doc(db, 'shops', shopId, 'restaurantSettings', 'general')),
    getDocs(
      query(collection(db, 'shops', shopId, 'restaurantCategories'), where('isActive', '==', true), limit(200))
    ),
    getDocs(
      query(collection(db, 'shops', shopId, 'restaurantMenu'), where('isActive', '==', true), limit(500))
    ),
    getDocs(
      query(
        collection(db, 'shops', shopId, 'restaurantModifierGroups'),
        where('isActive', '==', true),
        limit(200)
      )
    ),
  ]);

  if (settingsRes.status === 'rejected') {
    console.warn('[RestaurantMenu] optional restaurantSettings read skipped:', shopId, settingsRes.reason);
  }
  if (catsRes.status === 'rejected') {
    console.warn('[RestaurantMenu] restaurantCategories read warning:', shopId, catsRes.reason);
  }
  if (modsRes.status === 'rejected') {
    console.warn('[RestaurantMenu] restaurantModifierGroups read warning:', shopId, modsRes.reason);
  }
  if (menuRes.status === 'rejected') {
    console.error('[RestaurantMenu] restaurantMenu read failed:', shopId, menuRes.reason);
  }

  const settingsSnap = settingsRes.status === 'fulfilled' ? settingsRes.value : null;
  const settings: RestaurantSettings =
    settingsSnap && settingsSnap.exists()
      ? {
          ...buildDefaultRestaurantSettings({
            shopId,
            name: String(shopPublic.name || 'Restaurant'),
            contactPhone: String(shopPublic.publicContactPhone || ''),
            contactEmail: String(shopPublic.publicSupportEmail || ''),
            address: String(shopPublic.storefrontAddress || ''),
            city: String(shopPublic.city || ''),
            logoUrl: String(shopPublic.logoUrl || ''),
          }),
          ...(settingsSnap.data() as RestaurantSettings),
        }
      : buildDefaultRestaurantSettings({
          shopId,
          name: String(shopPublic.name || 'Restaurant'),
          contactPhone: String(shopPublic.publicContactPhone || ''),
          contactEmail: String(shopPublic.publicSupportEmail || ''),
          address: String(shopPublic.storefrontAddress || ''),
          city: String(shopPublic.city || ''),
          logoUrl: String(shopPublic.logoUrl || ''),
        });

  const categories =
    catsRes.status === 'fulfilled'
      ? catsRes.value.docs
          .map((d) => ({ ...(d.data() as RestaurantCategory), id: d.id }))
          .filter((c) => c.isActive !== false)
          .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0))
      : [];

  const menuItems =
    menuRes.status === 'fulfilled'
      ? menuRes.value.docs
          .map((d) => ({ ...(d.data() as RestaurantMenuItem), id: d.id }))
          .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0))
      : [];

  const modifierGroups =
    modsRes.status === 'fulfilled'
      ? modsRes.value.docs
          .map((d) => ({ ...(d.data() as RestaurantModifierGroup), id: d.id }))
          .filter((g) => g.isActive !== false)
      : [];

  return {
    shop: {
      id: shopId,
      slug: String(shopPublic.slug || shopSlug),
      name: String(shopPublic.name || settings.name),
      logoUrl: String(shopPublic.logoUrl || settings.logoUrl || ''),
      city: String(shopPublic.city || settings.city || ''),
      status: String(shopPublic.status || 'active'),
    },
    settings,
    table,
    categories,
    menuItems,
    modifierGroups,
    paymentOptions: {
      cash: settings.cashEnabled !== false,
      manualMethods: getActiveManualPaymentAccounts(settings),
      onlineProviders: [], // Online gateways strictly require server-side credentials & webhooks
    },
    staticSparkMode: true,
  };
}

export async function resolvePublicRestaurant(
  shopSlug: string,
  tableSlug?: string,
  token?: string
): Promise<RestaurantPublicResolvePayload & { staticSparkMode?: boolean }> {
  const qs = new URLSearchParams({ shopSlug });
  if (tableSlug) qs.set('tableSlug', tableSlug);
  if (token) qs.set('token', token);

  let shouldFallbackToFirestore = false;
  let apiErrorDetail: unknown = null;

  try {
    const res = await apiFetch(`/api/restaurant/public/resolve?${qs.toString()}`);
    const contentType = String(res.headers.get('content-type') || '').toLowerCase();
    const isJson = contentType.includes('application/json');

    if (res.ok && isJson) {
      const json = (await res.json()) as RestaurantPublicResolvePayload;
      return {
        ...json,
        paymentOptions: {
          ...json.paymentOptions,
          manualMethods: getActiveManualPaymentAccounts(json.settings),
        },
        staticSparkMode: false,
      };
    }

    if (!isJson && (res.status === 404 || res.status === 405 || res.status >= 500)) {
      shouldFallbackToFirestore = true;
      apiErrorDetail = new Error(`Non-JSON response (${res.status}) from menu API`);
    } else {
      const json = isJson ? await res.json().catch(() => ({})) : {};
      const code = String((json as any)?.code || '');
      const message = String((json as any)?.error || '');

      if (code === 'INVALID_QR_TOKEN') {
        throw new RestaurantMenuError(
          'INVALID_QR_TOKEN',
          message || 'This table QR code is invalid or has been regenerated. Please scan the latest QR code on your table.'
        );
      }
      if (code === 'TABLE_INACTIVE') {
        throw new RestaurantMenuError(
          'TABLE_INACTIVE',
          message || 'This table is currently inactive. Please contact restaurant staff.'
        );
      }
      if (code === 'RESTAURANT_UNAVAILABLE' || res.status === 403) {
        throw new RestaurantMenuError(
          'RESTAURANT_UNAVAILABLE',
          message || 'This restaurant is currently unavailable.'
        );
      }

      if (res.status === 404 && (code === 'RESTAURANT_NOT_FOUND' || !tableSlug)) {
        // Double-check directly against public Firestore before returning Not Found
        shouldFallbackToFirestore = true;
        apiErrorDetail = new Error(message || 'Restaurant not found via API');
      } else if (res.status >= 500 || res.status === 405 || res.status === 429) {
        shouldFallbackToFirestore = true;
        apiErrorDetail = new Error(message || `Menu API status ${res.status}`);
      } else {
        throw new RestaurantMenuError(
          'TEMP_UNAVAILABLE',
          message || 'Unable to load restaurant menu. Please try again.'
        );
      }
    }
  } catch (err) {
    if (err instanceof RestaurantMenuError) {
      throw err;
    }
    if (
      (err instanceof ApiClientError && err.isUnconfiguredBackend) ||
      err instanceof TypeError
    ) {
      shouldFallbackToFirestore = true;
      apiErrorDetail = err;
    } else {
      console.warn('[RestaurantMenu] Unexpected API error, trying public Firestore fallback:', err);
      shouldFallbackToFirestore = true;
      apiErrorDetail = err;
    }
  }

  if (shouldFallbackToFirestore) {
    console.warn('[RestaurantMenu] Falling back to public Firestore menu read:', apiErrorDetail);
    return resolvePublicRestaurantFromFirestore(shopSlug, tableSlug, token);
  }

  throw new RestaurantMenuError('TEMP_UNAVAILABLE', 'Unable to load restaurant menu. Please try again.');
}

export async function submitPublicRestaurantOrder(params: {
  shopSlug: string;
  tableSlug: string;
  tableToken: string;
  customerName: string;
  customerPhone?: string;
  notes?: string;
  paymentMethod: RestaurantPaymentMethod;
  paymentProvider?: RestaurantPaymentProvider;
  items: RequestedOrderLineInput[];
  idempotencyKey: string;
}): Promise<{
  orderId: string;
  orderNumber: string;
  trackingId: string;
  trackingToken?: string;
  tracking: RestaurantOrderTrackingPublic;
  whatsappClickToChatUrl?: string;
  duplicate?: boolean;
}> {
  let shouldFallbackToFirestore = false;
  let apiErrorDetail: unknown = null;

  try {
    const res = await apiFetch('/api/restaurant/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const contentType = String(res.headers.get('content-type') || '').toLowerCase();
    const isJson = contentType.includes('application/json');

    if (res.ok && isJson) {
      return await res.json();
    }

    if (!isJson && (res.status === 404 || res.status === 405 || res.status >= 500)) {
      shouldFallbackToFirestore = true;
      apiErrorDetail = new Error(`Non-JSON response (${res.status}) from restaurant orders API`);
    } else if (isJson) {
      const json = await res.json().catch(() => ({}));
      const msg = String((json as any)?.error || 'Could not place order.');
      // Do NOT mask genuine validation/conflict/auth/rate-limit JSON errors from a live backend
      if (res.status >= 500 && !msg) {
        shouldFallbackToFirestore = true;
        apiErrorDetail = new Error(`Orders API server error (${res.status})`);
      } else {
        throw new Error(msg);
      }
    } else {
      shouldFallbackToFirestore = true;
      apiErrorDetail = new Error(`Unexpected orders API response (${res.status})`);
    }
  } catch (err) {
    if (
      (err instanceof ApiClientError && err.isUnconfiguredBackend) ||
      err instanceof TypeError
    ) {
      shouldFallbackToFirestore = true;
      apiErrorDetail = err;
    } else {
      throw err;
    }
  }

  if (!shouldFallbackToFirestore) {
    throw new Error('Could not place order. Please try again.');
  }

  console.warn('[RestaurantOrder] Falling back to authorized Firestore order placement:', apiErrorDetail);

  if (params.paymentMethod === 'online') {
    throw new Error('Online payments require a connected server backend. Please pay by Cash.');
  }

  const { shopId, shopPublic } = await resolveShopIdPublicFirestore(params.shopSlug);
  const idemHash = await sha256HexBrowser(params.idempotencyKey);
  const idemDocId = `idem_${idemHash}`;
  const existingIdem = await getDoc(doc(db, 'shops', shopId, 'restaurantOrderIdempotency', idemDocId));
  if (existingIdem.exists()) {
    const idata = existingIdem.data() || {};
    const trkSnap = await getDoc(
      doc(db, 'shops', shopId, 'restaurantOrderTracking', String(idata.trackingId))
    );
    return {
      orderId: String(idata.orderId),
      orderNumber: String(idata.orderNumber),
      trackingId: String(idata.trackingId),
      tracking: trkSnap.data() as RestaurantOrderTrackingPublic,
      duplicate: true,
    };
  }

  const tokenHash = await sha256HexBrowser(params.tableToken);
  const tokenSnap = await getDoc(
    doc(db, 'shops', shopId, 'restaurantTableTokens', formatRestaurantTokenDocId(tokenHash))
  );
  if (!tokenSnap.exists()) throw new Error('Invalid or expired table QR code.');
  const tokenDoc = tokenSnap.data() as RestaurantTablePublicToken;
  if (params.tableSlug && tokenDoc.tableSlug !== sanitizeRestaurantSlug(params.tableSlug, tokenDoc.tableSlug)) {
    throw new Error('This QR code does not match the selected table.');
  }
  if (tokenDoc.isActive === false) throw new Error(`${tokenDoc.tableName} is currently inactive.`);

  const [settingsSnap, menuSnap, modsSnap] = await Promise.all([
    getDoc(doc(db, 'shops', shopId, 'restaurantSettings', 'general')),
    getDocs(
      query(collection(db, 'shops', shopId, 'restaurantMenu'), where('isActive', '==', true), limit(500))
    ),
    getDocs(
      query(
        collection(db, 'shops', shopId, 'restaurantModifierGroups'),
        where('isActive', '==', true),
        limit(200)
      )
    ),
  ]);
  const settings: RestaurantSettings = settingsSnap.exists()
    ? (settingsSnap.data() as RestaurantSettings)
    : buildDefaultRestaurantSettings({ shopId, name: String(shopPublic.name || 'Restaurant') });
  if (settings.isAcceptingOrders === false) {
    throw new Error('This restaurant is not accepting orders right now.');
  }

  const menuItemsById = new Map<string, RestaurantMenuItem>();
  menuSnap.docs.forEach((d) => menuItemsById.set(d.id, { ...(d.data() as RestaurantMenuItem), id: d.id }));
  const modifierGroupsById = new Map<string, RestaurantModifierGroup>();
  modsSnap.docs.forEach((d) =>
    modifierGroupsById.set(d.id, { ...(d.data() as RestaurantModifierGroup), id: d.id })
  );

  const calculated = calculateAuthoritativeRestaurantOrder({
    requestedLines: params.items,
    menuItemsById,
    modifierGroupsById,
    settings,
  });

  const nowIso = new Date().toISOString();
  const orderId = `ord_${Date.now()}_${generateSecureQrToken(4)}`;
  const orderNumber = generateOrderNumber('ORD');
  const trackingToken = generateSecureQrToken(24);
  const trackingTokenHash = await sha256HexBrowser(trackingToken);
  const trackingId = formatRestaurantTrackingDocId(trackingTokenHash);
  const cleanName = sanitizeRestaurantText(params.customerName, 120);
  const cleanPhone = sanitizeRestaurantText(params.customerPhone || '', 30);
  const cleanNotes = sanitizeRestaurantText(params.notes || '', 500);

  const orderDoc: RestaurantOrder = stripUndefinedDeep({
    id: orderId,
    shopId,
    shopSlug: String(shopPublic.slug || params.shopSlug),
    orderNumber,
    idempotencyKey: params.idempotencyKey,
    trackingId,
    trackingTokenHash,
    tableId: tokenDoc.tableId,
    tableName: tokenDoc.tableName,
    tableSlug: tokenDoc.tableSlug,
    customerName: cleanName,
    customerPhone: cleanPhone || undefined,
    notes: cleanNotes || undefined,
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
    paymentMethod: 'cash',
    paymentProvider: 'cash',
    paymentStatus: 'unpaid',
    statusHistory: [{ status: 'new', at: nowIso, actor: 'customer', note: `Placed from ${tokenDoc.tableName}` }],
    createdAt: nowIso,
    updatedAt: nowIso,
  });
  const trackingDoc = buildTrackingDoc(orderDoc, settings.estimatedPrepMinutes);
  const notifId = `ntf_rord_${orderId}`;
  const batch = writeBatch(db);
  batch.set(doc(db, 'shops', shopId, 'restaurantOrders', orderId), orderDoc);
  batch.set(doc(db, 'shops', shopId, 'restaurantOrderTracking', trackingId), trackingDoc);
  batch.set(doc(db, 'shops', shopId, 'notifications', notifId), {
    id: notifId,
    title: `New Table Order ${orderNumber}`,
    message: `${tokenDoc.tableName} · ${cleanName} · Rs. ${Math.round(calculated.total).toLocaleString('en-PK')}`.slice(
      0,
      240
    ),
    type: 'order',
    isRead: false,
    link: '/dashboard/restaurant/orders',
    createdAt: nowIso,
  });
  batch.set(doc(db, 'shops', shopId, 'restaurantOrderIdempotency', idemDocId), {
    id: idemDocId,
    shopId,
    orderId,
    orderNumber,
    trackingId,
    createdAt: nowIso,
  });
  await batch.commit();

  const whatsappClickToChatUrl =
    settings.whatsappFallbackEnabled && settings.whatsappOrderNumber
      ? buildWhatsAppClickToChatUrl(
          settings.whatsappOrderNumber,
          formatRestaurantOrderWhatsAppMessage(orderDoc, settings.name, 'new')
        )
      : undefined;

  return { orderId, orderNumber, trackingId, trackingToken, tracking: trackingDoc, whatsappClickToChatUrl };
}

export async function submitManualRestaurantOrder(params: {
  shopSlug: string;
  tableSlug: string;
  tableToken: string;
  customerName: string;
  customerPhone?: string;
  notes?: string;
  paymentProvider: RestaurantManualPaymentProvider;
  transactionId: string;
  receiptFile: File;
  items: RequestedOrderLineInput[];
  idempotencyKey: string;
  onUploadProgress?: (percent: number) => void;
}): Promise<{
  orderId: string;
  orderNumber: string;
  trackingId: string;
  trackingToken: string;
  tracking: RestaurantOrderTrackingPublic;
  whatsappClickToChatUrl?: string;
  duplicate?: boolean;
}> {
  if (!isManualPaymentProvider(params.paymentProvider)) {
    throw new Error('Please select a valid manual payment transfer method.');
  }
  const txCheck = validateManualTransactionId(params.transactionId);
  if (!txCheck.ok) throw new Error(txCheck.error);
  if (!params.receiptFile) {
    throw new Error('Please upload your payment receipt screenshot or PDF.');
  }

  const { shopId, shopPublic } = await resolveShopIdPublicFirestore(params.shopSlug);

  // Idempotency guard: prevent duplicate orders on double-submit or retry
  const idemHash = await sha256HexBrowser(params.idempotencyKey);
  const idemDocId = `idem_${idemHash}`;
  const existingIdem = await getDoc(doc(db, 'shops', shopId, 'restaurantOrderIdempotency', idemDocId));
  if (existingIdem.exists()) {
    const idata = existingIdem.data() || {};
    const trkSnap = await getDoc(
      doc(db, 'shops', shopId, 'restaurantOrderTracking', String(idata.trackingId))
    );
    return {
      orderId: String(idata.orderId),
      orderNumber: String(idata.orderNumber),
      trackingId: String(idata.trackingId),
      trackingToken: '',
      tracking: trkSnap.data() as RestaurantOrderTrackingPublic,
      duplicate: true,
    };
  }

  // Verify table QR token hash & status
  const tokenHash = await sha256HexBrowser(params.tableToken);
  const tokenSnap = await getDoc(
    doc(db, 'shops', shopId, 'restaurantTableTokens', formatRestaurantTokenDocId(tokenHash))
  );
  if (!tokenSnap.exists()) throw new Error('Invalid or expired table QR code.');
  const tokenDoc = tokenSnap.data() as RestaurantTablePublicToken;
  if (params.tableSlug && tokenDoc.tableSlug !== sanitizeRestaurantSlug(params.tableSlug, tokenDoc.tableSlug)) {
    throw new Error('This QR code does not match the selected table.');
  }
  if (tokenDoc.isActive === false) throw new Error(`${tokenDoc.tableName} is currently inactive.`);

  // Load settings & live menu prices authoritatively from Firestore (never trust frontend amounts)
  const [settingsSnap, menuSnap, modsSnap] = await Promise.all([
    getDoc(doc(db, 'shops', shopId, 'restaurantSettings', 'general')),
    getDocs(
      query(collection(db, 'shops', shopId, 'restaurantMenu'), where('isActive', '==', true), limit(500))
    ),
    getDocs(
      query(
        collection(db, 'shops', shopId, 'restaurantModifierGroups'),
        where('isActive', '==', true),
        limit(200)
      )
    ),
  ]);
  const settings: RestaurantSettings = settingsSnap.exists()
    ? (settingsSnap.data() as RestaurantSettings)
    : buildDefaultRestaurantSettings({ shopId, name: String(shopPublic.name || 'Restaurant') });

  if (settings.isAcceptingOrders === false) {
    throw new Error('This restaurant is not accepting orders right now.');
  }
  const activeAccounts = getActiveManualPaymentAccounts(settings);
  const chosenAccount = activeAccounts.find((a) => a.provider === params.paymentProvider);
  if (!chosenAccount) {
    throw new Error('The selected manual payment method is not currently configured or active.');
  }

  const menuItemsById = new Map<string, RestaurantMenuItem>();
  menuSnap.docs.forEach((d) => menuItemsById.set(d.id, { ...(d.data() as RestaurantMenuItem), id: d.id }));
  const modifierGroupsById = new Map<string, RestaurantModifierGroup>();
  modsSnap.docs.forEach((d) =>
    modifierGroupsById.set(d.id, { ...(d.data() as RestaurantModifierGroup), id: d.id })
  );

  const calculated = calculateAuthoritativeRestaurantOrder({
    requestedLines: params.items,
    menuItemsById,
    modifierGroupsById,
    settings,
  });

  const nowIso = new Date().toISOString();
  const orderId = `ord_${Date.now()}_${generateSecureQrToken(4)}`;
  const orderNumber = generateOrderNumber('ORD');
  const trackingToken = generateSecureQrToken(24);
  const trackingTokenHash = await sha256HexBrowser(trackingToken);
  const trackingId = formatRestaurantTrackingDocId(trackingTokenHash);
  const paymentId = `rmpay_${Date.now()}_${generateSecureQrToken(3)}`;
  const cleanName = sanitizeRestaurantText(params.customerName, 120);
  const cleanPhone = sanitizeRestaurantText(params.customerPhone || '', 30);
  const cleanNotes = sanitizeRestaurantText(params.notes || '', 500);

  // Upload receipt privately to Firebase Storage (NO public download URL)
  const uploadedReceipt = await uploadRestaurantPaymentReceipt({
    shopId,
    orderId,
    trackingTokenHash,
    file: params.receiptFile,
    onProgress: params.onUploadProgress,
  });

  const orderDoc: RestaurantOrder = stripUndefinedDeep({
    id: orderId,
    shopId,
    shopSlug: String(shopPublic.slug || params.shopSlug),
    orderNumber,
    idempotencyKey: params.idempotencyKey,
    trackingId,
    trackingTokenHash,
    tableId: tokenDoc.tableId,
    tableName: tokenDoc.tableName,
    tableSlug: tokenDoc.tableSlug,
    customerName: cleanName,
    customerPhone: cleanPhone || undefined,
    notes: cleanNotes || undefined,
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
    paymentMethod: 'manual',
    paymentProvider: params.paymentProvider,
    paymentStatus: 'pending_verification',
    paymentReference: txCheck.value,
    latestPaymentId: paymentId,
    manualProofSubmittedAt: nowIso,
    manualPaymentAttemptCount: 1,
    screenshotRequested: false,
    statusHistory: [
      {
        status: 'new',
        at: nowIso,
        actor: 'customer',
        note: `Placed from ${tokenDoc.tableName} (${RESTAURANT_PROVIDER_LABELS[params.paymentProvider]} — Pending Verification)`,
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  const paymentDoc: RestaurantPayment = stripUndefinedDeep({
    id: paymentId,
    shopId,
    orderId,
    orderNumber,
    tableName: tokenDoc.tableName,
    customerName: cleanName,
    method: 'manual',
    provider: params.paymentProvider,
    amount: calculated.total,
    orderExpectedAmount: calculated.total,
    currency: 'PKR',
    status: 'pending_verification',
    transactionRef: txCheck.value,
    proofStoragePath: uploadedReceipt.storagePath,
    proofStorageBackend: uploadedReceipt.storageBackend,
    proofDocId: uploadedReceipt.proofDocId,
    proofFileName: uploadedReceipt.fileName,
    proofMimeType: uploadedReceipt.mimeType,
    proofSizeBytes: uploadedReceipt.bytes,
    proofUploadedAt: nowIso,
    attemptNumber: 1,
    trackingTokenHash,
    isPrivateReceipt: true,
    auditHistory: [
      {
        id: `aud_${Date.now()}_sub1`,
        action: 'proof_submitted',
        previousStatus: 'unpaid',
        nextStatus: 'pending_verification',
        actorUid: auth.currentUser?.uid || 'guest',
        actorRole: 'customer',
        note: `Receipt uploaded for ${RESTAURANT_PROVIDER_LABELS[params.paymentProvider]} (TID: ${txCheck.value})`,
        at: nowIso,
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  const trackingDoc = buildTrackingDoc(orderDoc, settings.estimatedPrepMinutes);
  const notifId = `ntf_rord_${orderId}`;
  const batch = writeBatch(db);
  batch.set(doc(db, 'shops', shopId, 'restaurantOrders', orderId), orderDoc);
  batch.set(doc(db, 'shops', shopId, 'restaurantPayments', paymentId), paymentDoc);
  batch.set(doc(db, 'shops', shopId, 'restaurantOrderTracking', trackingId), trackingDoc);
  batch.set(doc(db, 'shops', shopId, 'notifications', notifId), {
    id: notifId,
    title: `Manual Payment Proof — ${orderNumber}`,
    message: `${tokenDoc.tableName} · ${cleanName} · Rs. ${Math.round(calculated.total).toLocaleString('en-PK')} (${RESTAURANT_PROVIDER_LABELS[params.paymentProvider]})`.slice(
      0,
      240
    ),
    type: 'order',
    isRead: false,
    link: '/dashboard/restaurant/payments',
    createdAt: nowIso,
  });
  batch.set(doc(db, 'shops', shopId, 'restaurantOrderIdempotency', idemDocId), {
    id: idemDocId,
    shopId,
    orderId,
    orderNumber,
    trackingId,
    createdAt: nowIso,
  });
  await batch.commit();

  const whatsappClickToChatUrl =
    settings.whatsappFallbackEnabled && settings.whatsappOrderNumber
      ? buildWhatsAppClickToChatUrl(
          settings.whatsappOrderNumber,
          formatRestaurantOrderWhatsAppMessage(orderDoc, settings.name, 'new')
        )
      : undefined;

  return { orderId, orderNumber, trackingId, trackingToken, tracking: trackingDoc, whatsappClickToChatUrl };
}

/**
 * Replacement receipt upload for a REJECTED manual payment order.
 * - Verifies ownership using the customer's secret trackingToken (SHA-256 hash matches trackingId).
 * - Never creates a duplicate order; attaches a new pending_verification proof to the existing order.
 * - Never marks payment as Paid.
 */
export async function resubmitManualPaymentProof(params: {
  shopSlug: string;
  orderId: string;
  trackingToken: string;
  transactionId: string;
  receiptFile: File;
  onUploadProgress?: (percent: number) => void;
}): Promise<{ tracking: RestaurantOrderTrackingPublic; paymentId: string }> {
  const { shopSlug, orderId, trackingToken, transactionId, receiptFile, onUploadProgress } = params;
  if (!trackingToken || trackingToken.length < 16 || /^rtr_/.test(trackingToken)) {
    throw new Error('A valid secret order tracking link is required to upload a replacement receipt.');
  }
  const txCheck = validateManualTransactionId(transactionId);
  if (!txCheck.ok) throw new Error(txCheck.error);
  if (!receiptFile) throw new Error('Please choose a replacement receipt screenshot or PDF.');

  const { shopId } = await resolveShopIdPublicFirestore(shopSlug);
  const trackingTokenHash = await sha256HexBrowser(trackingToken);
  const trackingId = formatRestaurantTrackingDocId(trackingTokenHash);
  const trackingRef = doc(db, 'shops', shopId, 'restaurantOrderTracking', trackingId);
  const trkSnap = await getDoc(trackingRef);
  if (!trkSnap.exists()) {
    throw new Error('Order tracking verification failed. Open the original order link and try again.');
  }
  const currentTracking = trkSnap.data() as RestaurantOrderTrackingPublic;
  if (currentTracking.orderId !== orderId) {
    throw new Error('This tracking token does not belong to the requested order.');
  }
  if (currentTracking.paymentMethod !== 'manual') {
    throw new Error('Receipt resubmission is only available for manual transfer orders.');
  }
  if (currentTracking.paymentStatus !== 'rejected') {
    throw new Error('A replacement receipt can only be uploaded after a payment proof is rejected.');
  }

  const uploadedReceipt = await uploadRestaurantPaymentReceipt({
    shopId,
    orderId,
    trackingTokenHash,
    file: receiptFile,
    onProgress: onUploadProgress,
  });

  const nowIso = new Date().toISOString();
  const nextAttempt = Number(currentTracking.manualPaymentAttemptCount || 1) + 1;
  const paymentId = `rmpay_${Date.now()}_${generateSecureQrToken(3)}`;

  const paymentDoc: RestaurantPayment = stripUndefinedDeep({
    id: paymentId,
    shopId,
    orderId,
    orderNumber: currentTracking.orderNumber,
    tableName: currentTracking.tableName,
    customerName: currentTracking.customerFirstName,
    method: 'manual',
    provider: currentTracking.paymentProvider,
    amount: roundPkr(currentTracking.total),
    orderExpectedAmount: roundPkr(currentTracking.total),
    currency: 'PKR',
    status: 'pending_verification',
    transactionRef: txCheck.value,
    proofStoragePath: uploadedReceipt.storagePath,
    proofStorageBackend: uploadedReceipt.storageBackend,
    proofDocId: uploadedReceipt.proofDocId,
    proofFileName: uploadedReceipt.fileName,
    proofMimeType: uploadedReceipt.mimeType,
    proofSizeBytes: uploadedReceipt.bytes,
    proofUploadedAt: nowIso,
    attemptNumber: nextAttempt,
    trackingTokenHash,
    isPrivateReceipt: true,
    auditHistory: [
      {
        id: `aud_${Date.now()}_resub`,
        action: 'proof_resubmitted',
        previousStatus: 'rejected',
        nextStatus: 'pending_verification',
        actorUid: auth.currentUser?.uid || 'guest',
        actorRole: 'customer',
        note: `Replacement receipt #${nextAttempt} uploaded (TID: ${txCheck.value})`,
        at: nowIso,
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  const notifId = `ntf_rresub_${orderId}_${nextAttempt}`;
  const batch = writeBatch(db);
  batch.set(doc(db, 'shops', shopId, 'restaurantPayments', paymentId), paymentDoc);
  batch.update(doc(db, 'shops', shopId, 'restaurantOrders', orderId), {
    paymentStatus: 'pending_verification',
    paymentReference: txCheck.value,
    latestPaymentId: paymentId,
    manualProofSubmittedAt: nowIso,
    manualPaymentAttemptCount: nextAttempt,
    screenshotRequested: false,
    updatedAt: nowIso,
  });
  batch.update(trackingRef, {
    paymentStatus: 'pending_verification',
    paymentReference: txCheck.value,
    manualProofSubmittedAt: nowIso,
    manualPaymentAttemptCount: nextAttempt,
    screenshotRequested: false,
    updatedAt: nowIso,
  });
  batch.set(doc(db, 'shops', shopId, 'notifications', notifId), {
    id: notifId,
    title: `Updated Receipt — ${currentTracking.orderNumber}`,
    message: `${currentTracking.tableName} uploaded replacement receipt #${nextAttempt} (TID: ${txCheck.value})`.slice(0, 240),
    type: 'order',
    isRead: false,
    link: '/dashboard/restaurant/payments',
    createdAt: nowIso,
  });
  await batch.commit();

  const updatedTracking: RestaurantOrderTrackingPublic = {
    ...currentTracking,
    paymentStatus: 'pending_verification',
    paymentReference: txCheck.value,
    manualProofSubmittedAt: nowIso,
    manualPaymentAttemptCount: nextAttempt,
    screenshotRequested: false,
    updatedAt: nowIso,
  };
  return { tracking: updatedTracking, paymentId };
}

export async function createOnlineSession(params: {
  shopSlug: string;
  trackingToken: string;
  provider: Exclude<RestaurantPaymentProvider, 'cash' | RestaurantManualPaymentProvider>;
  returnUrl: string;
  cancelUrl: string;
}): Promise<{
  paymentId: string;
  transactionRef: string;
  mode: 'redirect' | 'form_post';
  checkoutUrl: string;
  formFields?: Record<string, string>;
}> {
  const res = await apiFetch('/api/restaurant/payments/online/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || 'Online payment initialization failed.');
  return json;
}

export async function trackPublicRestaurantOrder(
  shopSlug: string,
  orderId: string,
  tokenOrTrackingId: string
): Promise<RestaurantOrderTrackingPublic> {
  const isTrackingId = /^rtr_[a-f0-9]{64}$/.test(tokenOrTrackingId);
  const qs = new URLSearchParams({ shopSlug, orderId });
  if (isTrackingId) qs.set('trackingId', tokenOrTrackingId);
  else qs.set('token', tokenOrTrackingId);

  let shouldFallbackToFirestore = false;
  try {
    const res = await apiFetch(`/api/restaurant/orders/track?${qs.toString()}`);
    const contentType = String(res.headers.get('content-type') || '').toLowerCase();
    const isJson = contentType.includes('application/json');
    if (res.ok && isJson) {
      const json = await res.json();
      return json.tracking as RestaurantOrderTrackingPublic;
    }
    if (!isJson && (res.status === 404 || res.status === 405 || res.status >= 500)) {
      shouldFallbackToFirestore = true;
    } else if (isJson) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json?.error || 'Order not found.');
    } else {
      shouldFallbackToFirestore = true;
    }
  } catch (err) {
    if (
      (err instanceof ApiClientError && err.isUnconfiguredBackend) ||
      err instanceof TypeError
    ) {
      shouldFallbackToFirestore = true;
    } else {
      throw err;
    }
  }

  if (!shouldFallbackToFirestore) {
    throw new Error('Order tracking record not found.');
  }

  const { shopId } = await resolveShopIdPublicFirestore(shopSlug);
  const trackingId = isTrackingId
    ? tokenOrTrackingId
    : formatRestaurantTrackingDocId(await sha256HexBrowser(tokenOrTrackingId));
  const snap = await getDoc(doc(db, 'shops', shopId, 'restaurantOrderTracking', trackingId));
  if (!snap.exists()) throw new Error('Order tracking record not found.');
  const data = snap.data() as RestaurantOrderTrackingPublic;
  if (orderId && data.orderId !== orderId) throw new Error('Order tracking token does not match this order.');
  return data;
}

// ============================================================================
// SUPER ADMIN CONTROLS
// ============================================================================

export interface SuperAdminRestaurantSummary {
  shop: Shop;
  config: RestaurantAdminConfig;
  tableCount: number;
  menuItemCount: number;
  orderCount: number;
  paidRevenue: number;
}

export async function getSuperAdminRestaurantOverview(): Promise<SuperAdminRestaurantSummary[]> {
  const allShops = await getAllShopsAdmin();
  const restaurants = allShops.filter((s) => s.businessType === 'restaurant' || Boolean(s.restaurantConfig));
  const summaries = await Promise.all(
    restaurants.map(async (shop) => {
      try {
        const [tablesSnap, menuSnap, ordersSnap] = await Promise.all([
          getDocs(query(collection(db, 'shops', shop.id, 'restaurantTables'), limit(500))),
          getDocs(query(collection(db, 'shops', shop.id, 'restaurantMenu'), limit(500))),
          getDocs(query(collection(db, 'shops', shop.id, 'restaurantOrders'), limit(500))),
        ]);
        let paidRevenue = 0;
        ordersSnap.docs.forEach((d) => {
          const o = d.data() as RestaurantOrder;
          if (o.paymentStatus === 'paid') paidRevenue = roundPkr(paidRevenue + Number(o.total || 0));
        });
        return {
          shop,
          config: getEffectiveRestaurantAdminConfig(shop.restaurantConfig),
          tableCount: tablesSnap.size,
          menuItemCount: menuSnap.size,
          orderCount: ordersSnap.size,
          paidRevenue,
        };
      } catch {
        return {
          shop,
          config: getEffectiveRestaurantAdminConfig(shop.restaurantConfig),
          tableCount: 0,
          menuItemCount: 0,
          orderCount: 0,
          paidRevenue: 0,
        };
      }
    })
  );
  return summaries.sort((a, b) => b.paidRevenue - a.paidRevenue || b.orderCount - a.orderCount);
}

export async function updateShopRestaurantConfig(
  shopId: string,
  config: Omit<RestaurantAdminConfig, 'updatedAt' | 'updatedBy'>,
  updatedBy: string
): Promise<RestaurantAdminConfig> {
  const clean: RestaurantAdminConfig = {
    enabled: Boolean(config.enabled),
    maxTables: Math.max(1, Math.min(500, Math.floor(Number(config.maxTables || 10)))),
    onlinePaymentsEnabled: Boolean(config.onlinePaymentsEnabled),
    whatsappEnabled: Boolean(config.whatsappEnabled),
    updatedAt: new Date().toISOString(),
    updatedBy,
  };
  const path = `shops/${shopId}`;
  try {
    await updateDoc(doc(db, 'shops', shopId), {
      restaurantConfig: clean,
      updatedAt: clean.updatedAt,
    });
    return clean;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
