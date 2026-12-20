import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { getShopPublicBySlug } from './platformService';
import {
  PublicRealEstateProperty,
  RealEstateCategory,
  RealEstateDeal,
  RealEstateLead,
  RealEstateLeadNote,
  RealEstateLeadStage,
  RealEstateModerationStatus,
  RealEstateProperty,
  RealEstatePropertyStatus,
  RealEstatePurpose,
  ShopPublic,
} from '../types';

export const PUBLIC_PROPERTIES_COL = 'publicProperties';
export const PUBLIC_PROPERTY_STATUSES: RealEstatePropertyStatus[] = [
  'published',
  'under_offer',
  'sold',
  'rented',
];

export function isPropertyPubliclyVisible(prop: Pick<RealEstateProperty, 'status' | 'moderationStatus'>): boolean {
  const allowedStatuses: RealEstatePropertyStatus[] = ['published', 'under_offer', 'sold', 'rented'];
  return prop.moderationStatus === 'approved' && allowedStatuses.includes(prop.status);
}

/**
 * Projects a private agency property record into a strictly public-safe listing.
 * Private owner details, commission rates, and internal agency notes are NEVER exposed.
 */
export function toPublicRealEstateProperty(
  prop: RealEstateProperty,
  agencyVerified = false
): PublicRealEstateProperty {
  const publicStatus: PublicRealEstateProperty['status'] =
    prop.status === 'under_offer' || prop.status === 'sold' || prop.status === 'rented'
      ? prop.status
      : 'published';

  return {
    id: prop.id,
    shopId: prop.shopId,
    agencySlug: prop.agencySlug,
    agencyName: prop.agencyName,
    agencyVerified,
    title: prop.title,
    description: prop.description,
    category: prop.category,
    purpose: prop.purpose,
    price: prop.price,
    currency: 'PKR',
    priceNegotiable: Boolean(prop.priceNegotiable),
    province: prop.province || undefined,
    city: prop.city,
    area: prop.area,
    society: prop.society || undefined,
    areaValue: prop.areaValue,
    areaUnit: prop.areaUnit,
    bedrooms: prop.bedrooms,
    bathrooms: prop.bathrooms,
    parkingSpaces: prop.parkingSpaces,
    images: Array.isArray(prop.images) ? prop.images.slice(0, 12) : [],
    amenities: Array.isArray(prop.amenities) ? prop.amenities.slice(0, 20) : [],
    status: publicStatus,
    isFeatured: Boolean(prop.isFeatured),
    contactPhone: prop.contactPhone || undefined,
    whatsappPhone: prop.whatsappPhone || prop.contactPhone || undefined,
    publishedAt: prop.publishedAt || prop.updatedAt,
    updatedAt: prop.updatedAt,
  };
}

export function calculateDealCommission(
  dealAmount: number,
  commissionPercent: number,
  agentSharePercent = 0
): { commissionAmount: number; agentShareAmount: number } {
  const safeAmount = Math.max(0, Number(dealAmount) || 0);
  const safeCommPct = Math.min(100, Math.max(0, Number(commissionPercent) || 0));
  const safeAgentPct = Math.min(100, Math.max(0, Number(agentSharePercent) || 0));
  const commissionAmount = Math.round((safeAmount * safeCommPct) / 100);
  const agentShareAmount = Math.round((commissionAmount * safeAgentPct) / 100);
  return { commissionAmount, agentShareAmount };
}

function stripUndefined<T extends Record<string, any>>(obj: T): T {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as T;
}

function propertiesCol(shopId: string) {
  return collection(db, 'shops', shopId, 'realEstateProperties');
}

function leadsCol(shopId: string) {
  return collection(db, 'shops', shopId, 'realEstateLeads');
}

function dealsCol(shopId: string) {
  return collection(db, 'shops', shopId, 'realEstateDeals');
}

export async function listShopProperties(shopId: string): Promise<RealEstateProperty[]> {
  const q = query(propertiesCol(shopId), orderBy('updatedAt', 'desc'), limit(200));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RealEstateProperty, 'id'>) }));
}

export async function saveShopProperty(
  shopId: string,
  input: Omit<RealEstateProperty, 'id' | 'shopId' | 'createdAt' | 'updatedAt' | 'moderationStatus'> & {
    id?: string;
    moderationStatus?: RealEstateModerationStatus;
  },
  options?: { agencyVerified?: boolean }
): Promise<RealEstateProperty> {
  const now = new Date().toISOString();
  const id = input.id || doc(propertiesCol(shopId)).id;
  const ref = doc(propertiesCol(shopId), id);
  const existingSnap = input.id ? await getDoc(ref) : null;
  const existing = existingSnap?.exists() ? (existingSnap.data() as RealEstateProperty) : null;

  const moderationStatus: RealEstateModerationStatus =
    input.moderationStatus || existing?.moderationStatus || 'pending';

  const status: RealEstatePropertyStatus = input.status || 'pending_approval';
  const record: RealEstateProperty = stripUndefined({
    ...existing,
    ...input,
    id,
    shopId,
    currency: 'PKR',
    moderationStatus,
    status,
    price: Math.max(0, Number(input.price) || 0),
    areaValue: Math.max(0, Number(input.areaValue) || 0),
    images: Array.isArray(input.images) ? input.images.slice(0, 12) : [],
    amenities: Array.isArray(input.amenities) ? input.amenities.slice(0, 20) : [],
    inquiryCount: existing?.inquiryCount ?? 0,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    publishedAt:
      moderationStatus === 'approved' && status === 'published'
        ? existing?.publishedAt || now
        : existing?.publishedAt,
  });

  await setDoc(ref, record);

  const pubRef = doc(db, PUBLIC_PROPERTIES_COL, id);
  if (isPropertyPubliclyVisible(record)) {
    await setDoc(pubRef, stripUndefined(toPublicRealEstateProperty(record, Boolean(options?.agencyVerified))));
  } else {
    try {
      await deleteDoc(pubRef);
    } catch {
      // Ignore if public projection didn't exist yet
    }
  }

  return record;
}

export async function deleteShopProperty(shopId: string, propertyId: string): Promise<void> {
  await deleteDoc(doc(propertiesCol(shopId), propertyId));
  try {
    await deleteDoc(doc(db, PUBLIC_PROPERTIES_COL, propertyId));
  } catch {
    // Ignore if not published
  }
}

export async function listPublicProperties(filters?: {
  city?: string;
  purpose?: RealEstatePurpose | '';
  category?: RealEstateCategory | '';
  minPrice?: number;
  maxPrice?: number;
  agencySlug?: string;
  featuredOnly?: boolean;
}): Promise<PublicRealEstateProperty[]> {
  const constraints: any[] = [where('status', 'in', PUBLIC_PROPERTY_STATUSES)];
  if (filters?.agencySlug) {
    constraints.push(where('agencySlug', '==', filters.agencySlug));
  }
  if (filters?.purpose) {
    constraints.push(where('purpose', '==', filters.purpose));
  }
  if (filters?.category) {
    constraints.push(where('category', '==', filters.category));
  }
  if (filters?.featuredOnly) {
    constraints.push(where('isFeatured', '==', true));
  }
  constraints.push(limit(120));

  const q = query(collection(db, PUBLIC_PROPERTIES_COL), ...constraints);
  const snap = await getDocs(q);
  let items = snap.docs.map(
    (d) => ({ id: d.id, ...(d.data() as Omit<PublicRealEstateProperty, 'id'>) })
  );

  if (filters?.city && filters.city.trim()) {
    const cityQ = filters.city.trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.city.toLowerCase().includes(cityQ) ||
        p.area.toLowerCase().includes(cityQ) ||
        (p.society || '').toLowerCase().includes(cityQ)
    );
  }
  if (typeof filters?.minPrice === 'number' && filters.minPrice > 0) {
    items = items.filter((p) => p.price >= filters.minPrice!);
  }
  if (typeof filters?.maxPrice === 'number' && filters.maxPrice > 0) {
    items = items.filter((p) => p.price <= filters.maxPrice!);
  }

  return items.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export async function getPublicPropertyById(
  propertyId: string
): Promise<PublicRealEstateProperty | null> {
  const snap = await getDoc(doc(db, PUBLIC_PROPERTIES_COL, propertyId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<PublicRealEstateProperty, 'id'>) };
}

export async function getPublicAgencyProfile(agencySlug: string): Promise<ShopPublic | null> {
  const clean = agencySlug.trim().toLowerCase();
  if (!clean) return null;
  return getShopPublicBySlug(clean);
}

export async function listShopLeads(shopId: string): Promise<RealEstateLead[]> {
  const q = query(leadsCol(shopId), orderBy('updatedAt', 'desc'), limit(250));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RealEstateLead, 'id'>) }));
}

export async function createShopLead(
  shopId: string,
  input: Omit<RealEstateLead, 'id' | 'shopId' | 'notes' | 'createdAt' | 'updatedAt'> & {
    initialNote?: string;
    authorId?: string;
    authorName?: string;
  }
): Promise<RealEstateLead> {
  const now = new Date().toISOString();
  const ref = doc(leadsCol(shopId));
  const notes: RealEstateLeadNote[] = input.initialNote?.trim()
    ? [
        {
          id: `note_${Date.now()}`,
          text: input.initialNote.trim(),
          authorId: input.authorId || 'system',
          authorName: input.authorName || 'Agent',
          createdAt: now,
        },
      ]
    : [];

  const lead: RealEstateLead = stripUndefined({
    id: ref.id,
    shopId,
    propertyId: input.propertyId,
    propertyTitle: input.propertyTitle,
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    customerEmail: input.customerEmail?.trim(),
    source: input.source,
    stage: input.stage || 'new',
    budgetPkr: input.budgetPkr,
    preferredCity: input.preferredCity,
    message: input.message?.trim(),
    siteVisitDate: input.siteVisitDate,
    siteVisitTime: input.siteVisitTime,
    followUpDate: input.followUpDate,
    assignedAgentId: input.assignedAgentId,
    assignedAgentName: input.assignedAgentName,
    notes,
    createdAt: now,
    updatedAt: now,
  });

  await setDoc(ref, lead);
  return lead;
}

export async function updateLeadStage(
  shopId: string,
  leadId: string,
  stage: RealEstateLeadStage,
  extra?: Partial<Pick<RealEstateLead, 'followUpDate' | 'siteVisitDate' | 'siteVisitTime' | 'assignedAgentId' | 'assignedAgentName'>>
): Promise<void> {
  await updateDoc(
    doc(leadsCol(shopId), leadId),
    stripUndefined({
      ...extra,
      stage,
      updatedAt: new Date().toISOString(),
    })
  );
}

export async function addLeadNote(
  shopId: string,
  lead: RealEstateLead,
  text: string,
  authorId: string,
  authorName: string
): Promise<RealEstateLeadNote[]> {
  const nextNotes: RealEstateLeadNote[] = [
    ...(lead.notes || []),
    {
      id: `note_${Date.now()}`,
      text: text.trim(),
      authorId,
      authorName,
      createdAt: new Date().toISOString(),
    },
  ];
  await updateDoc(doc(leadsCol(shopId), lead.id), {
    notes: nextNotes,
    updatedAt: new Date().toISOString(),
  });
  return nextNotes;
}

export async function submitPublicPropertyInquiry(params: {
  shopId: string;
  propertyId?: string;
  propertyTitle?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  message?: string;
  requestSiteVisit?: boolean;
  siteVisitDate?: string;
  siteVisitTime?: string;
}): Promise<void> {
  const now = new Date().toISOString();
  const ref = doc(collection(db, 'shops', params.shopId, 'realEstateLeads'));
  await setDoc(
    ref,
    stripUndefined({
      id: ref.id,
      shopId: params.shopId,
      propertyId: params.propertyId,
      propertyTitle: params.propertyTitle,
      customerName: params.customerName.trim().slice(0, 120),
      customerPhone: params.customerPhone.trim().slice(0, 30),
      customerEmail: params.customerEmail?.trim().slice(0, 160),
      source: params.requestSiteVisit ? 'site_visit_request' : 'public_inquiry',
      stage: params.requestSiteVisit ? 'site_visit_scheduled' : 'new',
      message: params.message?.trim().slice(0, 1200),
      siteVisitDate: params.siteVisitDate || undefined,
      siteVisitTime: params.siteVisitTime || undefined,
      notes: [],
      createdAt: now,
      updatedAt: now,
    })
  );
}

export async function listShopDeals(shopId: string): Promise<RealEstateDeal[]> {
  const q = query(dealsCol(shopId), orderBy('closedAt', 'desc'), limit(200));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RealEstateDeal, 'id'>) }));
}

export async function createShopDeal(
  shopId: string,
  input: Omit<RealEstateDeal, 'id' | 'shopId' | 'commissionAmount' | 'createdAt'> & {
    agentSharePercent?: number;
  }
): Promise<RealEstateDeal> {
  const ref = doc(dealsCol(shopId));
  const now = new Date().toISOString();
  const { commissionAmount, agentShareAmount } = calculateDealCommission(
    input.dealAmount,
    input.commissionPercent,
    input.agentSharePercent || 0
  );
  const deal: RealEstateDeal = stripUndefined({
    id: ref.id,
    shopId,
    propertyId: input.propertyId,
    propertyTitle: input.propertyTitle.trim(),
    leadId: input.leadId,
    clientName: input.clientName.trim(),
    clientPhone: input.clientPhone?.trim(),
    dealType: input.dealType,
    dealAmount: Math.max(0, Number(input.dealAmount) || 0),
    commissionPercent: Math.max(0, Number(input.commissionPercent) || 0),
    commissionAmount,
    agentId: input.agentId,
    agentName: input.agentName,
    agentShareAmount,
    closedAt: input.closedAt || now,
    notes: input.notes?.trim(),
    createdAt: now,
  });
  await setDoc(ref, deal);
  return deal;
}

/* Super Admin Moderation Helpers */
export async function listAllRealEstatePropertiesForAdmin(): Promise<RealEstateProperty[]> {
  const q = query(collectionGroup(db, 'realEstateProperties'), limit(300));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<RealEstateProperty, 'id'>) }))
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export async function moderateRealEstateProperty(
  prop: RealEstateProperty,
  decision: 'approved' | 'rejected' | 'suspended',
  options?: { rejectionReason?: string; isFeatured?: boolean; agencyVerified?: boolean }
): Promise<void> {
  const now = new Date().toISOString();
  const nextStatus: RealEstatePropertyStatus =
    decision === 'approved' ? 'published' : decision === 'rejected' ? 'rejected' : 'archived';

  const propRef = doc(propertiesCol(prop.shopId), prop.id);
  await updateDoc(
    propRef,
    stripUndefined({
      moderationStatus: decision,
      status: nextStatus,
      rejectionReason: decision === 'approved' ? '' : options?.rejectionReason || '',
      isFeatured: typeof options?.isFeatured === 'boolean' ? options.isFeatured : prop.isFeatured,
      publishedAt: decision === 'approved' ? prop.publishedAt || now : prop.publishedAt,
      updatedAt: now,
    })
  );

  const pubRef = doc(db, PUBLIC_PROPERTIES_COL, prop.id);
  if (decision === 'approved') {
    const updated: RealEstateProperty = {
      ...prop,
      moderationStatus: 'approved',
      status: 'published',
      isFeatured: typeof options?.isFeatured === 'boolean' ? options.isFeatured : prop.isFeatured,
      publishedAt: prop.publishedAt || now,
      updatedAt: now,
    };
    await setDoc(pubRef, stripUndefined(toPublicRealEstateProperty(updated, Boolean(options?.agencyVerified))));
  } else {
    try {
      await deleteDoc(pubRef);
    } catch {
      // Ignore if absent
    }
  }
}

export async function toggleFeaturedPublicProperty(
  prop: RealEstateProperty,
  isFeatured: boolean
): Promise<void> {
  const now = new Date().toISOString();
  await updateDoc(doc(propertiesCol(prop.shopId), prop.id), { isFeatured, updatedAt: now });
  if (isPropertyPubliclyVisible(prop)) {
    await updateDoc(doc(db, PUBLIC_PROPERTIES_COL, prop.id), { isFeatured, updatedAt: now });
  }
}
