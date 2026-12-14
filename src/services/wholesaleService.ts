import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import {
  ManualPaymentMethod,
  WholesaleBulkOrder,
  WholesaleOrderStatus,
  WholesalePriceList,
  WholesalePriceTier,
  WholesaleQuotation,
  WholesaleQuotationStatus,
  WholesaleSupplierCostRecord,
} from '../types';
import { logShopAudit, recordIndustryPayment } from './industryCommonService';
import { stripUndefined } from './platformService';

export function computeWholesaleUnitPrice(
  priceList: Pick<WholesalePriceList, 'moq' | 'baseWholesalePrice' | 'tiers'>,
  quantity: number
): number {
  const qty = Math.max(0, Number(quantity || 0));
  const base = Math.max(0, Number(priceList.baseWholesalePrice || 0));
  const tiers: WholesalePriceTier[] = Array.isArray(priceList.tiers) ? priceList.tiers : [];
  const matching = tiers
    .filter((t) => Number(t.minQty || 0) > 0 && qty >= Number(t.minQty || 0))
    .sort((a, b) => Number(b.minQty) - Number(a.minQty));
  if (matching.length > 0) {
    return Math.max(0, Number(matching[0].unitPrice || base));
  }
  return base;
}

export async function getWholesalePriceLists(shopId: string): Promise<WholesalePriceList[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'shops', shopId, 'wholesale_price_lists'),
        orderBy('createdAt', 'desc'),
        limit(200)
      )
    );
    return snap.docs.map((d) => ({ ...(d.data() as WholesalePriceList), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/wholesale_price_lists`);
  }
}

export async function saveWholesalePriceList(
  shopId: string,
  input: Omit<WholesalePriceList, 'id' | 'shopId' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<WholesalePriceList> {
  const id = input.id || `wpl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const cleanTiers = (input.tiers || [])
    .filter((t) => Number(t.minQty) > 0 && Number(t.unitPrice) >= 0)
    .map((t) => ({
      minQty: Math.max(1, Math.round(Number(t.minQty))),
      unitPrice: Math.max(0, Number(t.unitPrice)),
      label: t.label?.trim() || undefined,
    }))
    .sort((a, b) => a.minQty - b.minQty);

  const payload = stripUndefined<WholesalePriceList>({
    ...input,
    id,
    shopId,
    moq: Math.max(1, Math.round(Number(input.moq || 1))),
    baseWholesalePrice: Math.max(0, Number(input.baseWholesalePrice || 0)),
    tiers: cleanTiers,
    createdAt: (input as any).createdAt || now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'wholesale_price_lists', id), payload, { merge: true });
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shops/${shopId}/wholesale_price_lists/${id}`);
  }
}

export async function deleteWholesalePriceList(shopId: string, listId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'wholesale_price_lists', listId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `shops/${shopId}/wholesale_price_lists/${listId}`);
  }
}

export async function getWholesaleQuotations(shopId: string): Promise<WholesaleQuotation[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'shops', shopId, 'wholesale_quotations'),
        orderBy('createdAt', 'desc'),
        limit(200)
      )
    );
    return snap.docs.map((d) => ({ ...(d.data() as WholesaleQuotation), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/wholesale_quotations`);
  }
}

export async function saveWholesaleQuotation(
  shopId: string,
  input: Omit<
    WholesaleQuotation,
    'id' | 'shopId' | 'quoteNumber' | 'subtotal' | 'total' | 'createdBy' | 'createdAt' | 'updatedAt'
  > & { id?: string; quoteNumber?: string }
): Promise<WholesaleQuotation> {
  const id = input.id || `wq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const normalizedItems = (input.items || []).map((item) => {
    const quantity = Math.max(1, Number(item.quantity || 1));
    const unitPrice = Math.max(0, Number(item.unitPrice || 0));
    return stripUndefined({
      ...item,
      quantity,
      unitPrice,
      lineTotal: quantity * unitPrice,
    });
  });
  const subtotal = normalizedItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const discount = Math.max(0, Number(input.discount || 0));
  const total = Math.max(0, subtotal - discount);

  const payload = stripUndefined<WholesaleQuotation>({
    ...input,
    id,
    shopId,
    quoteNumber: input.quoteNumber || `QT-${Date.now().toString().slice(-6)}`,
    items: normalizedItems,
    subtotal,
    discount,
    total,
    status: input.status || 'Draft',
    createdBy: auth.currentUser?.email || auth.currentUser?.uid || 'staff',
    createdAt: (input as any).createdAt || now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'wholesale_quotations', id), payload, { merge: true });
    await logShopAudit(shopId, {
      action: input.id ? 'update_quotation' : 'create_quotation',
      entityType: 'wholesale_quotation',
      entityId: id,
      details: `Quotation ${payload.quoteNumber} for ${payload.buyerName} (${total} PKR)`,
    });
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shops/${shopId}/wholesale_quotations/${id}`);
  }
}

export async function updateWholesaleQuotationStatus(
  shopId: string,
  quotationId: string,
  status: WholesaleQuotationStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'shops', shopId, 'wholesale_quotations', quotationId), {
      status,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `shops/${shopId}/wholesale_quotations/${quotationId}`);
  }
}

export async function convertQuotationToOrder(
  shopId: string,
  quotationId: string
): Promise<WholesaleBulkOrder> {
  const quoteSnap = await getDoc(doc(db, 'shops', shopId, 'wholesale_quotations', quotationId));
  if (!quoteSnap.exists()) {
    throw new Error('Quotation not found.');
  }
  const quote = quoteSnap.data() as WholesaleQuotation;
  const order = await saveWholesaleOrder(shopId, {
    quotationId,
    buyerName: quote.buyerName,
    buyerPhone: quote.buyerPhone,
    buyerBusinessName: quote.buyerBusinessName,
    city: quote.city,
    items: quote.items,
    discount: quote.discount,
    paidAmount: 0,
    paymentMethod: 'credit_terms',
    status: 'Confirmed',
    notes: quote.notes,
  });

  await updateDoc(doc(db, 'shops', shopId, 'wholesale_quotations', quotationId), {
    status: 'Converted',
    convertedOrderId: order.id,
    updatedAt: new Date().toISOString(),
  });
  return order;
}

export async function getWholesaleOrders(shopId: string): Promise<WholesaleBulkOrder[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'shops', shopId, 'wholesale_orders'),
        orderBy('createdAt', 'desc'),
        limit(200)
      )
    );
    return snap.docs.map((d) => ({ ...(d.data() as WholesaleBulkOrder), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/wholesale_orders`);
  }
}

export async function saveWholesaleOrder(
  shopId: string,
  input: Omit<
    WholesaleBulkOrder,
    'id' | 'shopId' | 'orderNumber' | 'subtotal' | 'totalAmount' | 'creditBalance' | 'paymentStatus' | 'createdBy' | 'createdAt' | 'updatedAt'
  > & { id?: string; orderNumber?: string }
): Promise<WholesaleBulkOrder> {
  const id = input.id || `wo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const normalizedItems = (input.items || []).map((item) => {
    const quantity = Math.max(1, Number(item.quantity || 1));
    const unitPrice = Math.max(0, Number(item.unitPrice || 0));
    return stripUndefined({
      ...item,
      quantity,
      unitPrice,
      lineTotal: quantity * unitPrice,
    });
  });

  const subtotal = normalizedItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const discount = Math.max(0, Number(input.discount || 0));
  const totalAmount = Math.max(0, subtotal - discount);
  const paidAmount = Math.min(totalAmount, Math.max(0, Number(input.paidAmount || 0)));
  const creditBalance = Math.max(0, totalAmount - paidAmount);
  const paymentStatus: WholesaleBulkOrder['paymentStatus'] =
    creditBalance <= 0 && totalAmount > 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'credit_due';

  const payload = stripUndefined<WholesaleBulkOrder>({
    ...input,
    id,
    shopId,
    orderNumber: input.orderNumber || `WO-${Date.now().toString().slice(-6)}`,
    items: normalizedItems,
    subtotal,
    discount,
    totalAmount,
    paidAmount,
    creditBalance,
    paymentStatus,
    status: input.status || 'Confirmed',
    createdBy: auth.currentUser?.email || auth.currentUser?.uid || 'staff',
    createdAt: (input as any).createdAt || now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'wholesale_orders', id), payload, { merge: true });
    await logShopAudit(shopId, {
      action: input.id ? 'update_wholesale_order' : 'create_wholesale_order',
      entityType: 'wholesale_order',
      entityId: id,
      details: `Bulk Order ${payload.orderNumber} for ${payload.buyerName} (${totalAmount} PKR)`,
    });
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shops/${shopId}/wholesale_orders/${id}`);
  }
}

export async function updateWholesaleOrderStatus(
  shopId: string,
  orderId: string,
  status: WholesaleOrderStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'shops', shopId, 'wholesale_orders', orderId), {
      status,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `shops/${shopId}/wholesale_orders/${orderId}`);
  }
}

export async function recordWholesaleOrderPayment(
  shopId: string,
  orderId: string,
  amount: number,
  method: ManualPaymentMethod = 'cash'
): Promise<void> {
  const orderRef = doc(db, 'shops', shopId, 'wholesale_orders', orderId);
  const snap = await getDoc(orderRef);
  if (!snap.exists()) throw new Error('Wholesale order not found.');
  const order = snap.data() as WholesaleBulkOrder;

  const added = Math.max(0, Number(amount || 0));
  const nextPaid = Math.min(order.totalAmount, Number(order.paidAmount || 0) + added);
  const nextCredit = Math.max(0, order.totalAmount - nextPaid);
  const paymentStatus: WholesaleBulkOrder['paymentStatus'] =
    nextCredit <= 0 ? 'paid' : nextPaid > 0 ? 'partial' : 'credit_due';

  await updateDoc(orderRef, {
    paidAmount: nextPaid,
    creditBalance: nextCredit,
    paymentStatus,
    updatedAt: new Date().toISOString(),
  });

  if (added > 0) {
    await recordIndustryPayment(shopId, {
      module: 'wholesale',
      referenceType: 'wholesale_order',
      referenceId: orderId,
      customerName: order.buyerName,
      customerPhone: order.buyerPhone,
      description: `Wholesale Order ${order.orderNumber} Payment`,
      amount: added,
      paidAmount: nextPaid,
      remainingAmount: nextCredit,
      method,
      status: 'paid',
    });
  }
}

export async function getWholesaleSupplierCosts(
  shopId: string
): Promise<Record<string, WholesaleSupplierCostRecord>> {
  try {
    const snap = await getDocs(collection(db, 'shops', shopId, 'wholesale_supplier_costs'));
    const map: Record<string, WholesaleSupplierCostRecord> = {};
    snap.docs.forEach((d) => {
      map[d.id] = { ...(d.data() as WholesaleSupplierCostRecord), id: d.id };
    });
    return map;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/wholesale_supplier_costs`);
  }
}

export async function saveWholesaleSupplierCost(
  shopId: string,
  input: Omit<WholesaleSupplierCostRecord, 'id' | 'shopId' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<WholesaleSupplierCostRecord> {
  const id = input.id || input.productId;
  const now = new Date().toISOString();
  const payload = stripUndefined<WholesaleSupplierCostRecord>({
    ...input,
    id,
    shopId,
    landedCostPerUnit: Math.max(0, Number(input.landedCostPerUnit || 0)),
    updatedBy: auth.currentUser?.email || auth.currentUser?.uid || undefined,
    createdAt: now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'wholesale_supplier_costs', id), payload, { merge: true });
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shops/${shopId}/wholesale_supplier_costs/${id}`);
  }
}

export async function deleteWholesaleSupplierCost(shopId: string, costId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'wholesale_supplier_costs', costId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `shops/${shopId}/wholesale_supplier_costs/${costId}`);
  }
}
