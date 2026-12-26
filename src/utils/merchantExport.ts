import { collection, doc, getDoc, getDocs, limit, query } from 'firebase/firestore';
import { db } from '../firebase/config';
import { downloadCsvFile } from './csvUtils';

export type MerchantExportDataset =
  | 'business_info'
  | 'products'
  | 'inventory'
  | 'customers'
  | 'orders'
  | 'sales'
  | 'purchases'
  | 'khata';

export interface MerchantBackupBundle {
  schemaVersion: 1;
  exportedAt: string;
  shopId: string;
  businessInfo: Record<string, unknown> | null;
  products: Record<string, unknown>[];
  customers: Record<string, unknown>[];
  orders: Record<string, unknown>[];
  sales: Record<string, unknown>[];
  purchases: Record<string, unknown>[];
  khata: Record<string, unknown>[];
}

function assertValidShopId(shopId: string): string {
  const clean = String(shopId || '').trim();
  if (!clean || clean.includes('/')) {
    throw new Error('Invalid shop identifier for export.');
  }
  return clean;
}

/**
 * Fetches strictly tenant-scoped records belonging to `shopId`.
 * Access is additionally enforced server-side by Firestore security rules.
 */
export async function fetchMerchantBackupBundle(
  shopId: string,
  rowLimit = 500
): Promise<MerchantBackupBundle> {
  const cleanShopId = assertValidShopId(shopId);
  const safeLimit = Math.max(1, Math.min(2000, Math.round(rowLimit)));

  const [shopSnap, productsSnap, customersSnap, ordersSnap, salesSnap, purchasesSnap, khataSnap] =
    await Promise.all([
      getDoc(doc(db, 'shops', cleanShopId)).catch(() => null),
      getDocs(query(collection(db, 'shops', cleanShopId, 'products'), limit(safeLimit))).catch(() => null),
      getDocs(query(collection(db, 'shops', cleanShopId, 'customers'), limit(safeLimit))).catch(() => null),
      getDocs(query(collection(db, 'shops', cleanShopId, 'orders'), limit(safeLimit))).catch(() => null),
      getDocs(query(collection(db, 'shops', cleanShopId, 'posSales'), limit(safeLimit))).catch(() => null),
      getDocs(query(collection(db, 'shops', cleanShopId, 'purchases'), limit(safeLimit))).catch(() => null),
      getDocs(query(collection(db, 'shops', cleanShopId, 'khataTransactions'), limit(safeLimit))).catch(() => null),
    ]);

  const toRows = (snap: any): Record<string, unknown>[] =>
    snap?.docs
      ? snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }))
      : [];

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    shopId: cleanShopId,
    businessInfo: shopSnap?.exists() ? { id: shopSnap.id, ...(shopSnap.data() as Record<string, unknown>) } : null,
    products: toRows(productsSnap),
    customers: toRows(customersSnap),
    orders: toRows(ordersSnap),
    sales: toRows(salesSnap),
    purchases: toRows(purchasesSnap),
    khata: toRows(khataSnap),
  };
}

export function extractCsvDataset(
  bundle: MerchantBackupBundle,
  dataset: MerchantExportDataset
): { headers: string[]; rows: Array<Array<string | number>> } {
  switch (dataset) {
    case 'business_info': {
      const info = bundle.businessInfo || {};
      return {
        headers: ['shopId', 'name', 'slug', 'businessType', 'ownerName', 'ownerEmail', 'ownerPhone', 'city', 'province', 'address', 'status', 'planId'],
        rows: [
          [
            bundle.shopId,
            String(info.name || ''),
            String(info.slug || ''),
            String(info.businessType || ''),
            String(info.ownerName || ''),
            String(info.ownerEmail || ''),
            String(info.ownerPhone || ''),
            String(info.city || ''),
            String(info.province || ''),
            String(info.address || ''),
            String(info.status || ''),
            String((info.subscription as any)?.planId || ''),
          ],
        ],
      };
    }
    case 'products':
      return {
        headers: ['id', 'sku', 'name', 'category', 'unit', 'price', 'costPrice', 'stock', 'isActive'],
        rows: bundle.products.map((p) => [
          String(p.id || ''),
          String(p.sku || ''),
          String(p.name || ''),
          String(p.category || p.categoryId || ''),
          String(p.unit || 'Piece'),
          Number(p.price || 0),
          Number(p.costPrice || 0),
          Number(p.stock || 0),
          p.isActive === false ? 'false' : 'true',
        ]),
      };
    case 'inventory':
      return {
        headers: ['id', 'sku', 'name', 'unit', 'stock', 'lowStockThreshold', 'costPrice', 'inventoryValuePkr'],
        rows: bundle.products.map((p) => {
          const stock = Number(p.stock || 0);
          const cost = Number(p.costPrice || 0);
          return [
            String(p.id || ''),
            String(p.sku || ''),
            String(p.name || ''),
            String(p.unit || 'Piece'),
            stock,
            Number(p.lowStockThreshold || 5),
            cost,
            Math.round(stock * cost * 100) / 100,
          ];
        }),
      };
    case 'customers':
      return {
        headers: ['id', 'name', 'phone', 'email', 'city', 'khataBalance'],
        rows: bundle.customers.map((c) => [
          String(c.id || ''),
          String(c.name || ''),
          String(c.phone || ''),
          String(c.email || ''),
          String(c.city || ''),
          Number(c.khataBalance || c.balance || 0),
        ]),
      };
    case 'orders':
      return {
        headers: ['id', 'orderNumber', 'customerName', 'customerPhone', 'paymentMethod', 'paymentStatus', 'status', 'totalAmount', 'createdAt'],
        rows: bundle.orders.map((o) => [
          String(o.id || ''),
          String(o.orderNumber || ''),
          String(o.customerName || ''),
          String(o.customerPhone || ''),
          String(o.paymentMethod || ''),
          String(o.paymentStatus || ''),
          String(o.status || ''),
          Number(o.totalAmount || o.total || 0),
          String(o.createdAt || ''),
        ]),
      };
    case 'sales':
      return {
        headers: ['id', 'invoiceNumber', 'customerName', 'paymentMethod', 'subtotal', 'discount', 'total', 'createdAt'],
        rows: bundle.sales.map((s) => [
          String(s.id || ''),
          String(s.invoiceNumber || s.billNumber || ''),
          String(s.customerName || 'Walk-in'),
          String(s.paymentMethod || ''),
          Number(s.subtotal || 0),
          Number(s.discount || 0),
          Number(s.total || s.totalAmount || 0),
          String(s.createdAt || ''),
        ]),
      };
    case 'purchases':
      return {
        headers: ['id', 'invoiceNumber', 'supplierName', 'totalAmount', 'paidAmount', 'status', 'createdAt'],
        rows: bundle.purchases.map((pu) => [
          String(pu.id || ''),
          String(pu.invoiceNumber || ''),
          String(pu.supplierName || ''),
          Number(pu.totalAmount || 0),
          Number(pu.paidAmount || 0),
          String(pu.status || ''),
          String(pu.createdAt || ''),
        ]),
      };
    case 'khata':
      return {
        headers: ['id', 'customerId', 'customerName', 'type', 'amount', 'balanceAfter', 'note', 'createdAt'],
        rows: bundle.khata.map((k) => [
          String(k.id || ''),
          String(k.customerId || ''),
          String(k.customerName || ''),
          String(k.type || ''),
          Number(k.amount || 0),
          Number(k.balanceAfter || 0),
          String(k.note || k.description || ''),
          String(k.createdAt || ''),
        ]),
      };
  }
}

export function downloadMerchantCsv(bundle: MerchantBackupBundle, dataset: MerchantExportDataset): void {
  const { headers, rows } = extractCsvDataset(bundle, dataset);
  downloadCsvFile(`sbkhush-${bundle.shopId}-${dataset}-${bundle.exportedAt.slice(0, 10)}.csv`, headers, rows);
}

export function downloadMerchantJsonBackup(bundle: MerchantBackupBundle): void {
  const json = JSON.stringify(bundle, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sbkhush-${bundle.shopId}-backup-${bundle.exportedAt.slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
