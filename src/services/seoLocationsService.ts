import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { assertFirestorePayloadValid, cleanFirestoreData } from '../utils/firestoreSanitizer';
import {
  SeoLocationDoc,
  SeoLocationPageDoc,
  SeoOffpageCampaignDoc,
} from '../types';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function fetchPublishedSeoLocations(): Promise<SeoLocationDoc[]> {
  try {
    const q = query(
      collection(db, 'seo_locations'),
      where('status', '==', 'published'),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as SeoLocationDoc), id: d.id }));
  } catch {
    return [];
  }
}

export async function fetchPublishedSeoLocationPages(): Promise<SeoLocationPageDoc[]> {
  try {
    const q = query(
      collection(db, 'seo_location_pages'),
      where('status', '==', 'published'),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as SeoLocationPageDoc), id: d.id }));
  } catch {
    return [];
  }
}

export async function fetchAllSeoLocationsAdmin(): Promise<SeoLocationDoc[]> {
  const path = 'seo_locations';
  try {
    const snap = await getDocs(query(collection(db, path), limit(500)));
    return snap.docs.map((d) => ({ ...(d.data() as SeoLocationDoc), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertSeoLocationAdmin(docData: SeoLocationDoc): Promise<void> {
  const path = `seo_locations/${docData.id}`;
  try {
    const cleanPayload = cleanFirestoreData(docData);
    assertFirestorePayloadValid(cleanPayload, path);
    await setDoc(doc(db, 'seo_locations', docData.id), cleanPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSeoLocationAdmin(locationId: string): Promise<void> {
  const path = `seo_locations/${locationId}`;
  try {
    await deleteDoc(doc(db, 'seo_locations', locationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllSeoLocationPagesAdmin(): Promise<SeoLocationPageDoc[]> {
  const path = 'seo_location_pages';
  try {
    const snap = await getDocs(query(collection(db, path), limit(500)));
    return snap.docs.map((d) => ({ ...(d.data() as SeoLocationPageDoc), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertSeoLocationPageAdmin(docData: SeoLocationPageDoc): Promise<void> {
  const path = `seo_location_pages/${docData.id}`;
  try {
    const cleanPayload = cleanFirestoreData(docData);
    assertFirestorePayloadValid(cleanPayload, path);
    await setDoc(doc(db, 'seo_location_pages', docData.id), cleanPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSeoLocationPageAdmin(pageId: string): Promise<void> {
  const path = `seo_location_pages/${pageId}`;
  try {
    await deleteDoc(doc(db, 'seo_location_pages', pageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchOffpageCampaignsAdmin(): Promise<SeoOffpageCampaignDoc[]> {
  const path = 'seo_offpage_campaigns';
  try {
    const snap = await getDocs(query(collection(db, path), limit(300)));
    return snap.docs.map((d) => ({ ...(d.data() as SeoOffpageCampaignDoc), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertOffpageCampaignAdmin(docData: SeoOffpageCampaignDoc): Promise<void> {
  const path = `seo_offpage_campaigns/${docData.id}`;
  try {
    const cleanPayload = cleanFirestoreData(docData);
    assertFirestorePayloadValid(cleanPayload, path);
    await setDoc(doc(db, 'seo_offpage_campaigns', docData.id), cleanPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteOffpageCampaignAdmin(campaignId: string): Promise<void> {
  const path = `seo_offpage_campaigns/${campaignId}`;
  try {
    await deleteDoc(doc(db, 'seo_offpage_campaigns', campaignId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
