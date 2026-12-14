import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import { MicroVendorEntry, MicroVendorEntryType } from '../types';
import { stripUndefined } from './platformService';

export interface MicroVendorDailySummary {
  date: string;
  totalSales: number;
  cashReceived: number;
  udhaarGiven: number;
  udhaarRecovered: number;
  totalExpenses: number;
  netCashBalance: number;
  /** Strictly null unless explicit costAmount values are entered on quick_sale entries. */
  netProfit: number | null;
  hasExplicitCostData: boolean;
  entryCount: number;
}

export function computeMicroVendorDailySummary(
  entries: MicroVendorEntry[],
  dateKey?: string
): MicroVendorDailySummary {
  const targetDate = dateKey || new Date().toISOString().slice(0, 10);
  const dayEntries = entries.filter((e) => (e.date || e.createdAt.slice(0, 10)) === targetDate);

  let totalSales = 0;
  let cashReceived = 0;
  let udhaarGiven = 0;
  let udhaarRecovered = 0;
  let totalExpenses = 0;
  let explicitCostSum = 0;
  let hasExplicitCostData = false;

  for (const entry of dayEntries) {
    const amount = Math.max(0, Number(entry.amount || 0));
    switch (entry.type) {
      case 'quick_sale':
        totalSales += amount;
        if (entry.paymentMode !== 'udhaar') {
          cashReceived += amount;
        }
        if (typeof entry.costAmount === 'number' && !Number.isNaN(entry.costAmount) && entry.costAmount >= 0) {
          hasExplicitCostData = true;
          explicitCostSum += entry.costAmount;
        }
        break;
      case 'cash_received':
        cashReceived += amount;
        break;
      case 'udhaar_given':
        udhaarGiven += amount;
        break;
      case 'udhaar_recovered':
        udhaarRecovered += amount;
        cashReceived += amount;
        break;
      case 'expense':
        totalExpenses += amount;
        break;
    }
  }

  const netCashBalance = cashReceived - totalExpenses;
  const netProfit = hasExplicitCostData
    ? totalSales - explicitCostSum - totalExpenses
    : null;

  return {
    date: targetDate,
    totalSales,
    cashReceived,
    udhaarGiven,
    udhaarRecovered,
    totalExpenses,
    netCashBalance,
    netProfit,
    hasExplicitCostData,
    entryCount: dayEntries.length,
  };
}

export async function getMicroVendorEntries(shopId: string): Promise<MicroVendorEntry[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'shops', shopId, 'vendor_quick_entries'),
        orderBy('createdAt', 'desc'),
        limit(300)
      )
    );
    return snap.docs.map((d) => ({ ...(d.data() as MicroVendorEntry), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/vendor_quick_entries`);
  }
}

export async function addMicroVendorEntry(
  shopId: string,
  input: {
    type: MicroVendorEntryType;
    title: string;
    amount: number;
    costAmount?: number;
    customerName?: string;
    customerPhone?: string;
    paymentMode?: MicroVendorEntry['paymentMode'];
    date?: string;
    notes?: string;
  }
): Promise<MicroVendorEntry> {
  const id = `mve_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const payload = stripUndefined<MicroVendorEntry>({
    id,
    shopId,
    type: input.type,
    title: input.title.trim() || input.type,
    amount: Math.max(0, Number(input.amount || 0)),
    costAmount:
      typeof input.costAmount === 'number' && !Number.isNaN(input.costAmount) && input.costAmount >= 0
        ? input.costAmount
        : undefined,
    customerName: input.customerName?.trim() || undefined,
    customerPhone: input.customerPhone?.trim() || undefined,
    paymentMode: input.paymentMode || (input.type === 'udhaar_given' ? 'udhaar' : 'cash'),
    date: input.date || now.slice(0, 10),
    notes: input.notes?.trim() || undefined,
    createdBy: auth.currentUser?.email || auth.currentUser?.uid || 'vendor',
    createdAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'vendor_quick_entries', id), payload);
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `shops/${shopId}/vendor_quick_entries/${id}`);
  }
}

export async function deleteMicroVendorEntry(shopId: string, entryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'vendor_quick_entries', entryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `shops/${shopId}/vendor_quick_entries/${entryId}`);
  }
}
