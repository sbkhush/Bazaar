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
  ServiceBooking,
  ServiceCatalogItem,
  ServiceJobCard,
  ServiceJobStatus,
  ServiceQuotation,
} from '../types';
import {
  deletePublicOffering,
  logShopAudit,
  recordIndustryPayment,
  savePublicOffering,
} from './industryCommonService';
import { stripUndefined } from './platformService';

export const SERVICE_JOB_STATUS_FLOW: ServiceJobStatus[] = [
  'Received',
  'Diagnosing',
  'Quoted',
  'In Progress',
  'Ready',
  'Delivered',
  'Cancelled',
];

export async function getServiceCatalog(shopId: string): Promise<ServiceCatalogItem[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'shops', shopId, 'service_catalog'),
        orderBy('createdAt', 'desc'),
        limit(200)
      )
    );
    return snap.docs.map((d) => ({ ...(d.data() as ServiceCatalogItem), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/service_catalog`);
  }
}

export async function saveServiceCatalogItem(
  shopId: string,
  input: Omit<ServiceCatalogItem, 'id' | 'shopId' | 'createdAt' | 'updatedAt'> & {
    id?: string;
    businessType?: any;
  }
): Promise<ServiceCatalogItem> {
  const id = input.id || `svc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const payload = stripUndefined<ServiceCatalogItem>({
    id,
    shopId,
    name: input.name.trim(),
    category: input.category.trim() || 'General Service',
    basePrice: Math.max(0, Number(input.basePrice || 0)),
    estimatedDuration: input.estimatedDuration.trim() || 'Same Day',
    warrantyDays:
      typeof input.warrantyDays === 'number' && input.warrantyDays > 0
        ? Math.round(input.warrantyDays)
        : undefined,
    description: input.description?.trim() || undefined,
    isActive: input.isActive !== false,
    createdAt: (input as any).createdAt || now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'service_catalog', id), payload, { merge: true });
    if (payload.isActive) {
      await savePublicOffering(shopId, {
        id,
        businessType: input.businessType || 'service_provider',
        category: 'service',
        title: payload.name,
        subtitle: payload.category,
        description: payload.description,
        price: payload.basePrice,
        durationLabel: payload.estimatedDuration,
        isActive: true,
      });
    } else {
      await deletePublicOffering(shopId, id);
    }
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shops/${shopId}/service_catalog/${id}`);
  }
}

export async function deleteServiceCatalogItem(shopId: string, itemId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'service_catalog', itemId));
    await deletePublicOffering(shopId, itemId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `shops/${shopId}/service_catalog/${itemId}`);
  }
}

export async function getServiceQuotations(shopId: string): Promise<ServiceQuotation[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'shops', shopId, 'service_quotations'),
        orderBy('createdAt', 'desc'),
        limit(200)
      )
    );
    return snap.docs.map((d) => ({ ...(d.data() as ServiceQuotation), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/service_quotations`);
  }
}

export async function saveServiceQuotation(
  shopId: string,
  input: Omit<
    ServiceQuotation,
    'id' | 'shopId' | 'quoteNumber' | 'totalEstimate' | 'createdBy' | 'createdAt' | 'updatedAt'
  > & { id?: string; quoteNumber?: string }
): Promise<ServiceQuotation> {
  const id = input.id || `sq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const laborEstimate = Math.max(0, Number(input.laborEstimate || 0));
  const partsEstimate = Math.max(0, Number(input.partsEstimate || 0));
  const payload = stripUndefined<ServiceQuotation>({
    ...input,
    id,
    shopId,
    quoteNumber: input.quoteNumber || `SQ-${Date.now().toString().slice(-6)}`,
    laborEstimate,
    partsEstimate,
    totalEstimate: laborEstimate + partsEstimate,
    status: input.status || 'Pending',
    createdBy: auth.currentUser?.email || auth.currentUser?.uid || 'staff',
    createdAt: (input as any).createdAt || now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'service_quotations', id), payload, { merge: true });
    await logShopAudit(shopId, {
      action: input.id ? 'update_service_quotation' : 'create_service_quotation',
      entityType: 'service_quotation',
      entityId: id,
      details: `Service Quotation ${payload.quoteNumber} (${payload.totalEstimate} PKR)`,
    });
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shops/${shopId}/service_quotations/${id}`);
  }
}

export async function getServiceJobCards(shopId: string): Promise<ServiceJobCard[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'shops', shopId, 'service_job_cards'),
        orderBy('createdAt', 'desc'),
        limit(250)
      )
    );
    return snap.docs.map((d) => ({ ...(d.data() as ServiceJobCard), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/service_job_cards`);
  }
}

export async function saveServiceJobCard(
  shopId: string,
  input: Omit<
    ServiceJobCard,
    'id' | 'shopId' | 'jobNumber' | 'finalAmount' | 'paymentStatus' | 'createdAt' | 'updatedAt'
  > & { id?: string; jobNumber?: string }
): Promise<ServiceJobCard> {
  const id = input.id || `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const sparePartsCost = Math.max(0, Number(input.sparePartsCost || 0));
  const laborCharges = Math.max(0, Number(input.laborCharges || 0));
  const discount = Math.max(0, Number(input.discount || 0));
  const estimatedCost = Math.max(0, Number(input.estimatedCost || sparePartsCost + laborCharges));
  const computedFinal = Math.max(0, sparePartsCost + laborCharges - discount);
  const finalAmount = computedFinal > 0 ? computedFinal : estimatedCost;
  const paidAmount = Math.min(finalAmount, Math.max(0, Number(input.paidAmount || 0)));
  const paymentStatus: ServiceJobCard['paymentStatus'] =
    paidAmount >= finalAmount && finalAmount > 0
      ? 'paid'
      : paidAmount > 0
      ? 'partial'
      : 'unpaid';

  const payload = stripUndefined<ServiceJobCard>({
    ...input,
    id,
    shopId,
    jobNumber: input.jobNumber || `JOB-${Date.now().toString().slice(-6)}`,
    sparePartsCost,
    laborCharges,
    discount,
    estimatedCost,
    finalAmount,
    paidAmount,
    paymentStatus,
    status: input.status || 'Received',
    source: input.source || 'walk_in',
    createdAt: (input as any).createdAt || now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'service_job_cards', id), payload, { merge: true });
    await logShopAudit(shopId, {
      action: input.id ? 'update_service_job' : 'create_service_job',
      entityType: 'service_job',
      entityId: id,
      details: `Job Card ${payload.jobNumber} · ${payload.itemName} (${payload.status})`,
    });
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shops/${shopId}/service_job_cards/${id}`);
  }
}

export async function updateServiceJobStatus(
  shopId: string,
  jobId: string,
  status: ServiceJobStatus
): Promise<void> {
  const now = new Date().toISOString();
  try {
    await updateDoc(
      doc(db, 'shops', shopId, 'service_job_cards', jobId),
      stripUndefined({
        status,
        deliveredAt: status === 'Delivered' ? now : undefined,
        updatedAt: now,
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `shops/${shopId}/service_job_cards/${jobId}`);
  }
}

export async function recordServiceJobPayment(
  shopId: string,
  jobId: string,
  amount: number,
  method: ManualPaymentMethod = 'cash'
): Promise<void> {
  const ref = doc(db, 'shops', shopId, 'service_job_cards', jobId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Service job card not found.');
  const job = snap.data() as ServiceJobCard;

  const added = Math.max(0, Number(amount || 0));
  const nextPaid = Math.min(job.finalAmount, Number(job.paidAmount || 0) + added);
  const paymentStatus: ServiceJobCard['paymentStatus'] =
    nextPaid >= job.finalAmount && job.finalAmount > 0
      ? 'paid'
      : nextPaid > 0
      ? 'partial'
      : 'unpaid';

  await updateDoc(ref, {
    paidAmount: nextPaid,
    paymentStatus,
    paymentMethod: method,
    updatedAt: new Date().toISOString(),
  });

  if (added > 0) {
    await recordIndustryPayment(shopId, {
      module: 'service_provider',
      referenceType: 'service_job',
      referenceId: jobId,
      customerName: job.customerName,
      customerPhone: job.customerPhone,
      description: `Service Job ${job.jobNumber} — ${job.itemName}`,
      amount: added,
      paidAmount: nextPaid,
      remainingAmount: Math.max(0, job.finalAmount - nextPaid),
      method,
      status: 'paid',
    });
  }
}

export async function convertServiceQuotationToJobCard(
  shopId: string,
  quotationId: string
): Promise<ServiceJobCard> {
  const qRef = doc(db, 'shops', shopId, 'service_quotations', quotationId);
  const snap = await getDoc(qRef);
  if (!snap.exists()) throw new Error('Service quotation not found.');
  const quote = snap.data() as ServiceQuotation;

  const job = await saveServiceJobCard(shopId, {
    source: 'quotation',
    customerName: quote.customerName,
    customerPhone: quote.customerPhone,
    itemName: quote.itemOrDevice,
    faultDescription: quote.issueSummary,
    estimatedCost: quote.totalEstimate,
    sparePartsCost: quote.partsEstimate,
    laborCharges: quote.laborEstimate,
    discount: 0,
    paidAmount: 0,
    warrantyNote: quote.warrantyNote,
    status: 'Received',
  });

  await updateDoc(qRef, {
    status: 'Converted',
    jobCardId: job.id,
    updatedAt: new Date().toISOString(),
  });
  return job;
}

export async function getServiceBookings(shopId: string): Promise<ServiceBooking[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'shops', shopId, 'service_bookings'),
        orderBy('createdAt', 'desc'),
        limit(200)
      )
    );
    return snap.docs.map((d) => ({ ...(d.data() as ServiceBooking), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/service_bookings`);
  }
}

export async function submitPublicServiceBooking(
  shopId: string,
  input: {
    customerName: string;
    customerPhone: string;
    serviceId?: string;
    serviceName: string;
    itemOrDevice?: string;
    preferredDate: string;
    preferredTime?: string;
    address?: string;
    notes?: string;
  }
): Promise<string> {
  const id = `sbk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const payload = stripUndefined<ServiceBooking>({
    id,
    shopId,
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    serviceId: input.serviceId,
    serviceName: input.serviceName.trim() || 'Service / Repair Request',
    itemOrDevice: input.itemOrDevice?.trim() || undefined,
    preferredDate: input.preferredDate || now.slice(0, 10),
    preferredTime: input.preferredTime?.trim() || undefined,
    address: input.address?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    status: 'Pending',
    source: 'public_storefront',
    createdAt: now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'service_bookings', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `shops/${shopId}/service_bookings/${id}`);
  }
}

export async function convertServiceBookingToJobCard(
  shopId: string,
  bookingId: string
): Promise<ServiceJobCard> {
  const bRef = doc(db, 'shops', shopId, 'service_bookings', bookingId);
  const snap = await getDoc(bRef);
  if (!snap.exists()) throw new Error('Service booking not found.');
  const booking = snap.data() as ServiceBooking;

  const job = await saveServiceJobCard(shopId, {
    source: 'public_booking',
    customerName: booking.customerName,
    customerPhone: booking.customerPhone,
    itemName: booking.itemOrDevice || booking.serviceName,
    faultDescription: booking.notes || booking.serviceName,
    estimatedCost: 0,
    sparePartsCost: 0,
    laborCharges: 0,
    discount: 0,
    paidAmount: 0,
    dueDate: booking.preferredDate,
    status: 'Received',
  });

  await updateDoc(bRef, {
    status: 'Converted',
    jobCardId: job.id,
    updatedAt: new Date().toISOString(),
  });
  return job;
}
