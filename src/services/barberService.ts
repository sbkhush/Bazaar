import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import {
  BarberAppointment,
  BarberAppointmentStatus,
  BarberCustomerSummary,
  BarberService,
  BarberStaffProfile,
  IndustryPaymentRecord,
} from '../types';
import { deletePublicOffering, logShopAudit, savePublicOffering } from './industryCommonService';
import { stripUndefined } from './platformService';

export const BARBER_APPOINTMENT_STATUSES: BarberAppointmentStatus[] = [
  'Pending',
  'Confirmed',
  'In Chair',
  'Completed',
  'Cancelled',
  'No Show',
];

export const BARBER_PRESET_SERVICES: Array<{
  name: string;
  category: BarberService['category'];
  price: number;
  durationMinutes: number;
  description: string;
}> = [
  {
    name: 'Classic Haircut & Styling',
    category: 'Haircut',
    price: 700,
    durationMinutes: 30,
    description: 'Precision scissor & clipper cut, neck shave and blow-dry styling.',
  },
  {
    name: 'Executive Fade & Beard Trim',
    category: 'Grooming Package',
    price: 1200,
    durationMinutes: 45,
    description: 'Skin or taper fade paired with razor-lined beard sculpt and balm.',
  },
  {
    name: 'Royal Hot Towel Shave',
    category: 'Beard & Shave',
    price: 600,
    durationMinutes: 25,
    description: 'Warm eucalyptus towel compress, rich lather, straight-razor finish & aftershave.',
  },
  {
    name: 'Detox Charcoal Facial',
    category: 'Facial & Skincare',
    price: 1800,
    durationMinutes: 40,
    description: 'Deep pore cleansing, steam exfoliation, blackhead care & soothing mask.',
  },
  {
    name: 'Hair Color / Beard Dye',
    category: 'Hair Color & Styling',
    price: 1500,
    durationMinutes: 45,
    description: 'Ammonia-free natural black or brown tone with conditioning rinse.',
  },
  {
    name: 'Groom Special Makeover',
    category: 'Grooming Package',
    price: 5500,
    durationMinutes: 120,
    description: 'Complete haircut, beard styling, brightening facial, massage & hair setting.',
  },
];

export function computeBarberDashboardMetrics(
  appointments: BarberAppointment[],
  payments: IndustryPaymentRecord[],
  todayIso: string = new Date().toISOString().slice(0, 10)
) {
  const todayAppointments = appointments.filter((a) => a.appointmentDate === todayIso);
  const pendingCount = appointments.filter(
    (a) => a.status === 'Pending' || a.status === 'Confirmed'
  ).length;
  const inChairCount = appointments.filter((a) => a.status === 'In Chair').length;
  const completedToday = todayAppointments.filter((a) => a.status === 'Completed').length;

  const todayPaidFromAppts = todayAppointments
    .filter((a) => a.status !== 'Cancelled')
    .reduce((sum, a) => sum + Number(a.paidAmount || 0), 0);

  const todayPaidFromLedger = payments
    .filter(
      (p) =>
        (p.status === 'paid' || p.status === 'verified') &&
        String(p.createdAt || '').startsWith(todayIso)
    )
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const unpaidBalance = appointments
    .filter((a) => a.status !== 'Cancelled' && a.status !== 'No Show' && a.feeStatus !== 'paid')
    .reduce(
      (sum, a) => sum + Math.max(0, Number(a.serviceFee || 0) - Number(a.paidAmount || 0)),
      0
    );

  return {
    todayAppointments: todayAppointments.length,
    pendingQueue: pendingCount,
    inChairCount,
    completedToday,
    todayRevenue: Math.max(todayPaidFromAppts, todayPaidFromLedger),
    unpaidBalance,
  };
}

export async function getBarberServices(shopId: string): Promise<BarberService[]> {
  try {
    const snap = await getDocs(collection(db, 'shops', shopId, 'barber_services'));
    return snap.docs
      .map((d) => ({ ...(d.data() as BarberService), id: d.id }))
      .sort((a, b) => Number(a.order ?? 99) - Number(b.order ?? 99) || Number(a.price || 0) - Number(b.price || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/barber_services`);
  }
}

export async function saveBarberService(
  shopId: string,
  input: Partial<BarberService> & { name: string; price: number }
): Promise<BarberService> {
  const id = input.id || `bsvc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const now = new Date().toISOString();
  const payload = stripUndefined<BarberService>({
    id,
    shopId,
    name: input.name.trim(),
    category: input.category || 'Haircut',
    price: Math.max(0, Number(input.price || 0)),
    durationMinutes: Math.max(5, Number(input.durationMinutes || 30)),
    description: input.description?.trim() || '',
    isActive: input.isActive !== false,
    order: input.order,
    createdAt: input.createdAt || now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'barber_services', id), payload, { merge: true });
    if (payload.isActive) {
      await savePublicOffering(shopId, {
        id,
        businessType: 'barber_shop',
        category: 'barber_service',
        title: payload.name,
        subtitle: payload.category,
        description: payload.description,
        price: payload.price,
        durationLabel: `${payload.durationMinutes} mins`,
        isActive: true,
        order: payload.order,
      });
    } else {
      await deletePublicOffering(shopId, id);
    }
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shops/${shopId}/barber_services/${id}`);
  }
}

export async function deleteBarberService(shopId: string, serviceId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'barber_services', serviceId));
    await deletePublicOffering(shopId, serviceId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `shops/${shopId}/barber_services/${serviceId}`);
  }
}

export async function getBarberStaff(shopId: string): Promise<BarberStaffProfile[]> {
  try {
    const snap = await getDocs(collection(db, 'shops', shopId, 'barber_staff'));
    return snap.docs
      .map((d) => ({ ...(d.data() as BarberStaffProfile), id: d.id }))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/barber_staff`);
  }
}

export async function saveBarberStaffProfile(
  shopId: string,
  input: Partial<BarberStaffProfile> & { name: string; specialty: string }
): Promise<BarberStaffProfile> {
  const id = input.id || `bstf_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const now = new Date().toISOString();
  const payload = stripUndefined<BarberStaffProfile>({
    id,
    shopId,
    name: input.name.trim(),
    specialty: input.specialty.trim(),
    experienceYears: input.experienceYears !== undefined ? Math.max(0, Number(input.experienceYears)) : undefined,
    phone: input.phone?.trim(),
    shiftTimings: input.shiftTimings?.trim() || '10:00 AM – 10:00 PM',
    availableDays: input.availableDays && input.availableDays.length > 0 ? input.availableDays : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    bio: input.bio?.trim(),
    isActive: input.isActive !== false,
    createdAt: input.createdAt || now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'barber_staff', id), payload, { merge: true });
    if (payload.isActive) {
      await savePublicOffering(shopId, {
        id,
        businessType: 'barber_shop',
        category: 'barber_staff',
        title: payload.name,
        subtitle: payload.specialty,
        description: payload.bio || (payload.experienceYears ? `${payload.experienceYears}+ yrs experience` : undefined),
        price: 0,
        scheduleLabel: payload.shiftTimings,
        isActive: true,
      });
    } else {
      await deletePublicOffering(shopId, id);
    }
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shops/${shopId}/barber_staff/${id}`);
  }
}

export async function deleteBarberStaffProfile(shopId: string, staffId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'barber_staff', staffId));
    await deletePublicOffering(shopId, staffId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `shops/${shopId}/barber_staff/${staffId}`);
  }
}

export async function getBarberAppointments(shopId: string): Promise<BarberAppointment[]> {
  try {
    const q = query(
      collection(db, 'shops', shopId, 'barber_appointments'),
      orderBy('createdAt', 'desc'),
      limit(400)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as BarberAppointment), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/barber_appointments`);
  }
}

export async function saveBarberAppointment(
  shopId: string,
  input: Partial<BarberAppointment> & {
    customerName: string;
    customerPhone: string;
    serviceName: string;
    appointmentDate: string;
    timeSlot: string;
    serviceFee: number;
  }
): Promise<BarberAppointment> {
  const id = input.id || `bappt_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const now = new Date().toISOString();
  const serviceFee = Math.max(0, Number(input.serviceFee || 0));
  const paidAmount = Math.max(0, Number(input.paidAmount || 0));
  const feeStatus: BarberAppointment['feeStatus'] =
    paidAmount >= serviceFee && serviceFee > 0
      ? 'paid'
      : paidAmount > 0
      ? 'partial'
      : 'unpaid';

  const payload = stripUndefined<BarberAppointment>({
    id,
    shopId,
    appointmentNumber: input.appointmentNumber || `BRB-${Date.now().toString().slice(-5)}`,
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    serviceId: input.serviceId,
    serviceName: input.serviceName.trim(),
    barberId: input.barberId,
    barberName: input.barberName,
    appointmentDate: input.appointmentDate,
    timeSlot: input.timeSlot,
    durationMinutes: input.durationMinutes,
    status: input.status || (input.source === 'walk_in' ? 'Confirmed' : 'Pending'),
    serviceFee,
    paidAmount,
    feeStatus,
    paymentMethod: input.paymentMethod,
    notes: input.notes?.trim(),
    source: input.source || 'dashboard',
    createdAt: input.createdAt || now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'barber_appointments', id), payload, { merge: true });
    await logShopAudit(shopId, {
      action: input.id ? 'Updated Barber Appointment' : 'Created Barber Appointment',
      entityType: 'barber_appointment',
      entityId: id,
      details: `${payload.customerName} · ${payload.serviceName} (${payload.appointmentDate} ${payload.timeSlot})`,
    });
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shops/${shopId}/barber_appointments/${id}`);
  }
}

export async function updateBarberAppointmentStatus(
  shopId: string,
  appointmentId: string,
  status: BarberAppointmentStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'shops', shopId, 'barber_appointments', appointmentId), {
      status,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `shops/${shopId}/barber_appointments/${appointmentId}`);
  }
}

export async function submitPublicBarberAppointment(
  shopId: string,
  input: {
    customerName: string;
    customerPhone: string;
    serviceId?: string;
    serviceName: string;
    serviceFee: number;
    durationMinutes?: number;
    barberId?: string;
    barberName?: string;
    appointmentDate: string;
    timeSlot: string;
    notes?: string;
  }
): Promise<string> {
  const id = `bappt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const payload = stripUndefined<BarberAppointment>({
    id,
    shopId,
    appointmentNumber: `BRB-${Date.now().toString().slice(-5)}`,
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    serviceId: input.serviceId,
    serviceName: input.serviceName.trim(),
    barberId: input.barberId,
    barberName: input.barberName,
    appointmentDate: input.appointmentDate,
    timeSlot: input.timeSlot,
    durationMinutes: input.durationMinutes,
    status: 'Pending',
    serviceFee: Math.max(0, Number(input.serviceFee || 0)),
    paidAmount: 0,
    feeStatus: 'unpaid',
    notes: input.notes?.trim(),
    source: 'public_booking',
    createdAt: now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'shops', shopId, 'barber_appointments', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `shops/${shopId}/barber_appointments/${id}`);
  }
}

export function buildBarberCustomerSummaries(
  shopId: string,
  appointments: BarberAppointment[]
): BarberCustomerSummary[] {
  const map = new Map<string, {
    name: string;
    phone: string;
    totalVisits: number;
    totalSpent: number;
    lastVisitAt: string;
    barbers: Record<string, number>;
    services: Record<string, number>;
  }>();

  for (const appt of appointments) {
    if (appt.status === 'Cancelled' || appt.status === 'No Show') continue;
    const phoneKey = String(appt.customerPhone || '').replace(/\D/g, '') || appt.customerName.toLowerCase();
    const existing = map.get(phoneKey) || {
      name: appt.customerName,
      phone: appt.customerPhone,
      totalVisits: 0,
      totalSpent: 0,
      lastVisitAt: appt.appointmentDate || appt.createdAt,
      barbers: {},
      services: {},
    };
    existing.totalVisits += 1;
    existing.totalSpent += Number(appt.paidAmount || 0);
    const visitDate = appt.appointmentDate || appt.createdAt;
    if (visitDate > existing.lastVisitAt) {
      existing.lastVisitAt = visitDate;
      existing.name = appt.customerName;
    }
    if (appt.barberName) {
      existing.barbers[appt.barberName] = (existing.barbers[appt.barberName] || 0) + 1;
    }
    if (appt.serviceName) {
      existing.services[appt.serviceName] = (existing.services[appt.serviceName] || 0) + 1;
    }
    map.set(phoneKey, existing);
  }

  return Array.from(map.entries())
    .map(([key, item]) => {
      const topBarber = Object.entries(item.barbers).sort((a, b) => b[1] - a[1])[0]?.[0];
      const topService = Object.entries(item.services).sort((a, b) => b[1] - a[1])[0]?.[0];
      return {
        id: key,
        shopId,
        name: item.name,
        phone: item.phone,
        totalVisits: item.totalVisits,
        totalSpent: item.totalSpent,
        lastVisitAt: item.lastVisitAt,
        favoriteBarber: topBarber,
        favoriteService: topService,
      };
    })
    .sort((a, b) => b.totalVisits - a.totalVisits || b.totalSpent - a.totalSpent);
}
