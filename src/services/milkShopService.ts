import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import {
  DairyPaymentEntry,
  ManualPaymentMethod,
  MilkCustomerSubscription,
  MilkDeliveryLog,
  MilkDeliveryStatus,
  MilkShift,
  MilkSubscriptionPlan,
  MilkSubscriptionStatus,
} from '../types';
import {
  deletePublicOffering,
  logShopAudit,
  recordIndustryPayment,
  savePublicOffering,
} from './industryCommonService';
import { stripUndefined } from './platformService';

export const DAIRY_UNITS: Array<MilkSubscriptionPlan['unit']> = [
  'Litre',
  'Half-Litre',
  'KG',
  'Gram',
  'Piece',
];

export const MILK_PRESET_PLANS: Array<{
  name: string;
  productName: string;
  frequency: MilkSubscriptionPlan['frequency'];
  unit: MilkSubscriptionPlan['unit'];
  quantityPerDelivery: number;
  pricePerDelivery: number;
  shift: MilkShift;
  description: string;
}> = [
  {
    name: 'Daily Morning Fresh Buffalo Milk (1 Litre)',
    productName: 'Pure Buffalo Milk',
    frequency: 'daily',
    unit: 'Litre',
    quantityPerDelivery: 1,
    pricePerDelivery: 240,
    shift: 'morning',
    description: 'Farm-fresh pure buffalo milk delivered daily between 6:00 AM and 8:30 AM.',
  },
  {
    name: 'Daily Family Pack (2 Litre Morning)',
    productName: 'Pure Buffalo Milk',
    frequency: 'daily',
    unit: 'Litre',
    quantityPerDelivery: 2,
    pricePerDelivery: 480,
    shift: 'morning',
    description: 'Ideal for families — 2 Litres fresh milk delivered every morning.',
  },
  {
    name: 'Morning & Evening Fresh Cow Milk (1L + 1L)',
    productName: 'Fresh Cow Milk',
    frequency: 'daily',
    unit: 'Litre',
    quantityPerDelivery: 1,
    pricePerDelivery: 210,
    shift: 'both',
    description: '1 Litre delivered morning & 1 Litre delivered evening for maximum freshness.',
  },
  {
    name: 'Weekly Desi Dahi & Butter Bundle',
    productName: 'Fresh Matka Dahi + Makkhan',
    frequency: 'weekly',
    unit: 'KG',
    quantityPerDelivery: 2,
    pricePerDelivery: 680,
    shift: 'morning',
    description: 'Weekly weekend delivery of fresh clay-pot yogurt and unsalted butter.',
  },
];

export function estimateMonthlyDairyCost(
  pricePerDelivery: number,
  frequency: MilkSubscriptionPlan['frequency'],
  shift: MilkShift
): number {
  const deliveriesPerDay = shift === 'both' ? 2 : 1;
  if (frequency === 'daily') return Math.round(pricePerDelivery * deliveriesPerDay * 30);
  if (frequency === 'weekly') return Math.round(pricePerDelivery * deliveriesPerDay * 4);
  return Math.round(pricePerDelivery);
}

export function shouldDeliverOnDate(
  sub: Pick<MilkCustomerSubscription, 'status' | 'frequency' | 'startDate'>,
  targetDateYmd: string
): boolean {
  if (sub.status !== 'Active') return false;
  if (sub.startDate && sub.startDate > targetDateYmd) return false;
  if (sub.frequency === 'daily') return true;
  const startMs = Date.parse(`${sub.startDate || targetDateYmd}T00:00:00Z`);
  const targetMs = Date.parse(`${targetDateYmd}T00:00:00Z`);
  if (!Number.isFinite(startMs) || !Number.isFinite(targetMs) || targetMs < startMs) {
    return false;
  }
  const diffDays = Math.round((targetMs - startMs) / 86400000);
  if (sub.frequency === 'weekly') return diffDays % 7 === 0;
  if (sub.frequency === 'monthly') return diffDays % 30 === 0;
  return true;
}

export function computeDairyDashboardMetrics(
  subscriptions: MilkCustomerSubscription[],
  deliveries: MilkDeliveryLog[],
  payments: DairyPaymentEntry[],
  todayIso: string = new Date().toISOString().slice(0, 10)
) {
  const activeSubscriptions = subscriptions.filter((s) => s.status === 'Active');
  const pendingSignups = subscriptions.filter((s) => s.status === 'Pending').length;
  const todayDeliveries = deliveries.filter((d) => d.date === todayIso);
  const deliveredToday = todayDeliveries.filter((d) => d.status === 'Delivered');
  const pendingDeliveriesToday = todayDeliveries.filter((d) => d.status === 'Pending').length;
  const litresDeliveredToday = deliveredToday.reduce((sum, d) => {
    const qty = Number(d.deliveredQuantity || 0);
    if (d.unit === 'Half-Litre') return sum + qty * 0.5;
    if (d.unit === 'Litre') return sum + qty;
    return sum;
  }, 0);
  const totalOutstandingReceivable = subscriptions.reduce(
    (sum, s) => sum + Math.max(0, Number(s.outstandingBalance || 0)),
    0
  );
  const monthPrefix = todayIso.slice(0, 7);
  const monthlyPaymentsCollected = payments
    .filter((p) => String(p.createdAt || '').startsWith(monthPrefix))
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const todayPaymentsCollected = payments
    .filter((p) => String(p.createdAt || '').startsWith(todayIso))
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return {
    activeSubscribers: activeSubscriptions.length,
    pendingSignups,
    todayDeliveriesTotal: todayDeliveries.length,
    deliveredTodayCount: deliveredToday.length,
    pendingDeliveriesToday,
    litresDeliveredToday: Math.round(litresDeliveredToday * 10) / 10,
    totalOutstandingReceivable,
    monthlyPaymentsCollected,
    todayPaymentsCollected,
  };
}

export async function getMilkSubscriptionPlans(shopId: string): Promise<MilkSubscriptionPlan[]> {
  try {
    const snap = await getDocs(collection(db, 'shops', shopId, 'milk_subscription_plans'));
    return snap.docs
      .map((d) => ({ ...(d.data() as MilkSubscriptionPlan), id: d.id }))
      .sort((a, b) => Number(a.pricePerDelivery || 0) - Number(b.pricePerDelivery || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/milk_subscription_plans`);
  }
}

export async function saveMilkSubscriptionPlan(
  shopId: string,
  input: Partial<MilkSubscriptionPlan> & { name: string; productName: string; pricePerDelivery: number }
): Promise<MilkSubscriptionPlan> {
  const id = input.id || `mplan_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const now = new Date().toISOString();
  const frequency = input.frequency || 'daily';
  const shift = input.shift || 'morning';
  const pricePerDelivery = Math.max(0, Number(input.pricePerDelivery || 0));
  const payload = stripUndefined<MilkSubscriptionPlan>({
    id,
    shopId,
    name: input.name.trim(),
    productName: input.productName.trim(),
    frequency,
    unit: input.unit || 'Litre',
    quantityPerDelivery: Math.max(0.5, Number(input.quantityPerDelivery || 1)),
    pricePerDelivery,
    monthlyEstimate: input.monthlyEstimate ?? estimateMonthlyDairyCost(pricePerDelivery, frequency, shift),
    shift,
    deliveryArea: input.deliveryArea?.trim(),
    description: input.description?.trim() || '',
    isActive: input.isActive !== false,
    createdAt: input.createdAt || now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'milk_subscription_plans', id), payload, { merge: true });
    if (payload.isActive) {
      await savePublicOffering(shopId, {
        id,
        businessType: 'milk_shop',
        category: 'milk_plan',
        title: payload.name,
        subtitle: `${payload.quantityPerDelivery} ${payload.unit} · ${payload.frequency.toUpperCase()} (${payload.shift})`,
        description: payload.description,
        price: payload.pricePerDelivery,
        durationLabel: payload.frequency,
        scheduleLabel: payload.shift === 'both' ? 'Morning & Evening' : `${payload.shift} shift`,
        isActive: true,
      });
    } else {
      await deletePublicOffering(shopId, id);
    }
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shops/${shopId}/milk_subscription_plans/${id}`);
  }
}

export async function deleteMilkSubscriptionPlan(shopId: string, planId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'milk_subscription_plans', planId));
    await deletePublicOffering(shopId, planId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `shops/${shopId}/milk_subscription_plans/${planId}`);
  }
}

export async function getMilkSubscriptions(shopId: string): Promise<MilkCustomerSubscription[]> {
  try {
    const q = query(
      collection(db, 'shops', shopId, 'milk_subscriptions'),
      orderBy('createdAt', 'desc'),
      limit(400)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as MilkCustomerSubscription), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/milk_subscriptions`);
  }
}

export async function saveMilkCustomerSubscription(
  shopId: string,
  input: Partial<MilkCustomerSubscription> & {
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    productName: string;
    unitPrice: number;
  }
): Promise<MilkCustomerSubscription> {
  const id = input.id || `msub_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const now = new Date().toISOString();
  const payload = stripUndefined<MilkCustomerSubscription>({
    id,
    shopId,
    subscriptionCode: input.subscriptionCode || `MLK-${Date.now().toString().slice(-5)}`,
    planId: input.planId,
    planName: input.planName?.trim() || `${input.productName} Subscription`,
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    deliveryAddress: input.deliveryAddress.trim(),
    deliveryArea: input.deliveryArea?.trim(),
    productName: input.productName.trim(),
    unit: input.unit || 'Litre',
    quantityPerDelivery: Math.max(0.5, Number(input.quantityPerDelivery || 1)),
    unitPrice: Math.max(0, Number(input.unitPrice || 0)),
    frequency: input.frequency || 'daily',
    shift: input.shift || 'morning',
    startDate: input.startDate || now.slice(0, 10),
    status: input.status || 'Active',
    outstandingBalance: Math.max(0, Number(input.outstandingBalance || 0)),
    totalDeliveredQty: Number(input.totalDeliveredQty || 0),
    totalBilledAmount: Number(input.totalBilledAmount || 0),
    totalPaidAmount: Number(input.totalPaidAmount || 0),
    notes: input.notes?.trim(),
    source: input.source || 'dashboard',
    createdAt: input.createdAt || now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'milk_subscriptions', id), payload, { merge: true });
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shops/${shopId}/milk_subscriptions/${id}`);
  }
}

export async function updateMilkSubscriptionStatus(
  shopId: string,
  subscriptionId: string,
  status: MilkSubscriptionStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'shops', shopId, 'milk_subscriptions', subscriptionId), {
      status,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `shops/${shopId}/milk_subscriptions/${subscriptionId}`);
  }
}

export async function submitPublicMilkSubscription(
  shopId: string,
  input: {
    planId?: string;
    planName: string;
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    deliveryArea?: string;
    productName: string;
    unit: MilkCustomerSubscription['unit'];
    quantityPerDelivery: number;
    unitPrice: number;
    frequency: MilkCustomerSubscription['frequency'];
    shift: MilkShift;
    startDate?: string;
    notes?: string;
  }
): Promise<string> {
  const id = `msub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const payload = stripUndefined<MilkCustomerSubscription>({
    id,
    shopId,
    subscriptionCode: `MLK-${Date.now().toString().slice(-5)}`,
    planId: input.planId,
    planName: input.planName.trim(),
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    deliveryAddress: input.deliveryAddress.trim(),
    deliveryArea: input.deliveryArea?.trim(),
    productName: input.productName.trim(),
    unit: input.unit || 'Litre',
    quantityPerDelivery: Math.max(0.5, Number(input.quantityPerDelivery || 1)),
    unitPrice: Math.max(0, Number(input.unitPrice || 0)),
    frequency: input.frequency || 'daily',
    shift: input.shift || 'morning',
    startDate: input.startDate || now.slice(0, 10),
    status: 'Pending',
    outstandingBalance: 0,
    totalDeliveredQty: 0,
    totalBilledAmount: 0,
    totalPaidAmount: 0,
    notes: input.notes?.trim(),
    source: 'public_subscription',
    createdAt: now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'milk_subscriptions', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `shops/${shopId}/milk_subscriptions/${id}`);
  }
}

export async function getMilkDeliveries(shopId: string): Promise<MilkDeliveryLog[]> {
  try {
    const q = query(
      collection(db, 'shops', shopId, 'milk_deliveries'),
      orderBy('createdAt', 'desc'),
      limit(500)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as MilkDeliveryLog), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/milk_deliveries`);
  }
}

export async function generateDailyMilkDeliverySheet(
  shopId: string,
  dateYmd: string,
  shift: 'morning' | 'evening',
  subscriptions?: MilkCustomerSubscription[]
): Promise<{ createdCount: number; deliveries: MilkDeliveryLog[] }> {
  const subs = subscriptions || (await getMilkSubscriptions(shopId));
  const eligible = subs.filter(
    (s) => (s.shift === shift || s.shift === 'both') && shouldDeliverOnDate(s, dateYmd)
  );
  const now = new Date().toISOString();
  let createdCount = 0;

  for (const sub of eligible) {
    const deliveryId = `mdel_${dateYmd.replace(/-/g, '')}_${shift}_${sub.id}`;
    const ref = doc(db, 'shops', shopId, 'milk_deliveries', deliveryId);
    const snap = await getDoc(ref);
    if (snap.exists()) continue;

    const qty = Math.max(0.5, Number(sub.quantityPerDelivery || 1));
    const unitPrice = Math.max(0, Number(sub.unitPrice || 0));
    const entry = stripUndefined<MilkDeliveryLog>({
      id: deliveryId,
      shopId,
      subscriptionId: sub.id,
      customerName: sub.customerName,
      customerPhone: sub.customerPhone,
      deliveryAddress: sub.deliveryAddress,
      deliveryArea: sub.deliveryArea,
      date: dateYmd,
      shift,
      productName: sub.productName,
      unit: sub.unit,
      plannedQuantity: qty,
      deliveredQuantity: qty,
      unitPrice,
      totalAmount: Math.round(qty * unitPrice),
      status: 'Pending',
      paymentStatus: 'unpaid',
      createdAt: now,
      updatedAt: now,
    });
    await setDoc(ref, entry);
    createdCount += 1;
  }

  const deliveries = await getMilkDeliveries(shopId);
  return { createdCount, deliveries };
}

/**
 * Atomically transitions delivery status and adjusts customer's outstanding ledger balance
 * so toggling Delivered <-> Skipped/Missed never double-charges or orphans balances.
 */
export async function markMilkDeliveryStatus(
  shopId: string,
  deliveryId: string,
  nextStatus: MilkDeliveryStatus,
  deliveredQuantityOverride?: number,
  notes?: string
): Promise<void> {
  const deliveryRef = doc(db, 'shops', shopId, 'milk_deliveries', deliveryId);
  const now = new Date().toISOString();

  await runTransaction(db, async (tx) => {
    const delSnap = await tx.get(deliveryRef);
    if (!delSnap.exists()) {
      throw new Error('Delivery record not found.');
    }
    const delData = delSnap.data() as MilkDeliveryLog;
    const prevWasDelivered = delData.status === 'Delivered';
    const prevChargedAmount = prevWasDelivered ? Number(delData.totalAmount || 0) : 0;
    const prevDeliveredQty = prevWasDelivered ? Number(delData.deliveredQuantity || 0) : 0;

    const nextQty =
      nextStatus === 'Delivered'
        ? Math.max(0.25, Number(deliveredQuantityOverride ?? delData.plannedQuantity ?? 1))
        : 0;
    const nextAmount =
      nextStatus === 'Delivered' ? Math.round(nextQty * Number(delData.unitPrice || 0)) : 0;

    const deltaAmount = nextAmount - prevChargedAmount;
    const deltaQty = nextQty - prevDeliveredQty;

    const subRef = doc(db, 'shops', shopId, 'milk_subscriptions', delData.subscriptionId);
    const subSnap = await tx.get(subRef);

    if (subSnap.exists() && (deltaAmount !== 0 || deltaQty !== 0)) {
      const subData = subSnap.data() as MilkCustomerSubscription;
      tx.update(subRef, {
        outstandingBalance: Math.max(0, Number(subData.outstandingBalance || 0) + deltaAmount),
        totalBilledAmount: Math.max(0, Number(subData.totalBilledAmount || 0) + deltaAmount),
        totalDeliveredQty: Math.max(0, Number(subData.totalDeliveredQty || 0) + deltaQty),
        updatedAt: now,
      });
    }

    tx.update(
      deliveryRef,
      stripUndefined({
        status: nextStatus,
        deliveredQuantity: nextStatus === 'Delivered' ? nextQty : delData.deliveredQuantity,
        totalAmount: nextStatus === 'Delivered' ? nextAmount : Math.round(Number(delData.plannedQuantity || 1) * Number(delData.unitPrice || 0)),
        paymentStatus: nextStatus === 'Delivered' ? 'billed_to_ledger' : 'unpaid',
        deliveredBy: nextStatus === 'Delivered' ? auth.currentUser?.email || 'staff' : undefined,
        notes: notes !== undefined ? notes : delData.notes,
        updatedAt: now,
      })
    );
  });
}

export async function getDairyPayments(shopId: string): Promise<DairyPaymentEntry[]> {
  try {
    const q = query(
      collection(db, 'shops', shopId, 'dairy_payments'),
      orderBy('createdAt', 'desc'),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as DairyPaymentEntry), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/dairy_payments`);
  }
}

export async function recordDairyPayment(
  shopId: string,
  input: {
    subscriptionId: string;
    customerName: string;
    customerPhone: string;
    amount: number;
    method: ManualPaymentMethod;
    reference?: string;
    notes?: string;
  }
): Promise<DairyPaymentEntry> {
  const cleanAmount = Math.max(1, Math.round(Number(input.amount || 0)));
  const id = `dpay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const entry = stripUndefined<DairyPaymentEntry>({
    id,
    shopId,
    subscriptionId: input.subscriptionId,
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    amount: cleanAmount,
    method: input.method,
    reference: input.reference?.trim(),
    notes: input.notes?.trim(),
    recordedBy: auth.currentUser?.email || auth.currentUser?.uid || 'staff',
    createdAt: now,
  });

  const subRef = doc(db, 'shops', shopId, 'milk_subscriptions', input.subscriptionId);
  const payRef = doc(db, 'shops', shopId, 'dairy_payments', id);

  await runTransaction(db, async (tx) => {
    const subSnap = await tx.get(subRef);
    if (subSnap.exists()) {
      const subData = subSnap.data() as MilkCustomerSubscription;
      tx.update(subRef, {
        outstandingBalance: Math.max(0, Number(subData.outstandingBalance || 0) - cleanAmount),
        totalPaidAmount: Number(subData.totalPaidAmount || 0) + cleanAmount,
        updatedAt: now,
      });
    }
    tx.set(payRef, entry);
  });

  await recordIndustryPayment(shopId, {
    module: 'milk_shop',
    businessType: 'milk_shop',
    industry: 'milk_shop',
    referenceType: 'dairy_balance',
    referenceId: input.subscriptionId,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    description: `Dairy bill settlement${input.notes ? ` · ${input.notes}` : ''}`,
    amount: cleanAmount,
    method: input.method,
    status: 'paid',
    transactionReference: input.reference,
  }).catch(() => {});

  await logShopAudit(shopId, {
    action: 'Recorded Dairy Payment',
    entityType: 'payment',
    entityId: id,
    details: `Collected Rs. ${cleanAmount} from ${input.customerName} (${input.method})`,
  });

  return entry;
}
