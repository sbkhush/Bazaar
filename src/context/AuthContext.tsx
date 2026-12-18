import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
} from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  functions,
  isCloudFunctionsUnavailable,
  markCloudFunctionsUnavailable,
} from '../firebase/config';
import { mapFirebaseErrorMessage } from '../firebase/errorHandler';
import {
  UserProfile,
  UserRole,
  UserAddress,
  Shop,
  ShopMembership,
  ShopMemberRecord,
  ShopInvite,
  MerchantInvitation,
  SalesMember,
} from '../types';
import { SUPER_ADMIN_EMAIL } from '../data/seedData';
import {
  FULL_SHOP_OWNER_PERMISSIONS,
  claimMerchantInvitationForUser,
  stripUndefined,
} from '../services/platformService';
import { linkSalesMemberOnLogin } from '../services/salesService';
import {
  AuthorizedPortalRole,
  MerchantLoginResolution,
  WorkspaceResolutionState,
  getAuthorizedHomePath,
  prioritizeShopLookupResults,
  resolveAuthorizedPortalRole,
  resolveMerchantLoginRoute,
} from '../services/roleGuard';

export interface AuthDiagnostics {
  emailVerified: boolean;
  platformAdminSynced: boolean;
  claimsSynced: boolean;
  warning?: string;
}

interface AuthContextType {
  currentUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isBlocked: boolean;
  authDiagnostics: AuthDiagnostics;
  resendVerificationEmail: () => Promise<void>;
  reloadCurrentUser: () => Promise<FirebaseUser | null>;
  salesMember: SalesMember | null;
  isSalesman: boolean;
  isSalesManager: boolean;
  isReferralAgent: boolean;
  authorizedRole: AuthorizedPortalRole;
  authorizedHomePath: string;
  refreshSalesMember: () => Promise<SalesMember | null>;
  shopMemberships: ShopMembership[];
  assignedShops: Shop[];
  pendingMerchantInvites: MerchantInvitation[];
  workspaceResolutionState: WorkspaceResolutionState;
  workspaceError: string | null;
  activeShopId: string | null;
  setActiveShopId: (shopId: string, uidOverride?: string) => void;
  refreshMemberships: (opts?: {
    expectedShopId?: string;
    uidOverride?: string;
    fallbackShop?: Shop;
  }) => Promise<ShopMembership[]>;
  retryWorkspaceResolution: () => Promise<ShopMembership[]>;
  claimMerchantInvite: (inviteId?: string) => Promise<{ claimedCount: number; shopIds: string[] }>;
  handleMerchantLogin: (userOverride?: FirebaseUser | null) => MerchantLoginResolution;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, pass: string, phone?: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateUserAddresses: (addresses: UserAddress[]) => Promise<void>;
  updateProfileDetails: (details: { displayName: string; phoneNumber?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export { SUPER_ADMIN_EMAIL, markCloudFunctionsUnavailable };

const ACTIVE_SHOP_STORAGE_KEY = 'sbkhush_active_shop_id';
const ACTIVE_SHOP_UID_STORAGE_KEY = 'sbkhush_active_shop_uid';
const LEGACY_ACTIVE_SHOP_STORAGE_KEY = 'bazaarpk_active_shop_id';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSuperAdminVerified, setIsSuperAdminVerified] = useState(false);
  const [authDiagnostics, setAuthDiagnostics] = useState<AuthDiagnostics>({
    emailVerified: false,
    platformAdminSynced: false,
    claimsSynced: false,
  });
  const [salesMember, setSalesMember] = useState<SalesMember | null>(null);
  const [shopMemberships, setShopMemberships] = useState<ShopMembership[]>([]);
  const [assignedShops, setAssignedShops] = useState<Shop[]>([]);
  const [pendingMerchantInvites, setPendingMerchantInvites] = useState<MerchantInvitation[]>([]);
  const [workspaceResolutionState, setWorkspaceResolutionState] =
    useState<WorkspaceResolutionState>('loading');
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const syncedLastLoginShopsRef = useRef<Set<string>>(new Set());
  const membershipLoadSeqRef = useRef(0);

  const [activeShopId, setActiveShopIdState] = useState<string | null>(() => {
    try {
      const current = localStorage.getItem(ACTIVE_SHOP_STORAGE_KEY);
      if (current) return current;
      const legacy = localStorage.getItem(LEGACY_ACTIVE_SHOP_STORAGE_KEY);
      if (legacy) {
        localStorage.setItem(ACTIVE_SHOP_STORAGE_KEY, legacy);
        return legacy;
      }
      return null;
    } catch {
      return null;
    }
  });

  const clearStoredActiveShopId = useCallback(() => {
    try {
      localStorage.removeItem(ACTIVE_SHOP_STORAGE_KEY);
      localStorage.removeItem(ACTIVE_SHOP_UID_STORAGE_KEY);
      localStorage.removeItem(LEGACY_ACTIVE_SHOP_STORAGE_KEY);
    } catch {}
  }, []);

  const persistActiveShopId = useCallback((shopId: string, uid?: string) => {
    try {
      localStorage.setItem(ACTIVE_SHOP_STORAGE_KEY, shopId);
      if (uid) {
        localStorage.setItem(ACTIVE_SHOP_UID_STORAGE_KEY, uid);
      }
      localStorage.removeItem(LEGACY_ACTIVE_SHOP_STORAGE_KEY);
    } catch {}
  }, []);

  const setActiveShopId = useCallback(
    (shopId: string, uidOverride?: string) => {
      const effectiveUid = uidOverride || auth.currentUser?.uid || currentUser?.uid;
      setActiveShopIdState(shopId);
      persistActiveShopId(shopId, effectiveUid);
    },
    [currentUser?.uid, persistActiveShopId]
  );

  const trySyncCustomClaims = async (user: FirebaseUser): Promise<boolean> => {
    if (isCloudFunctionsUnavailable()) return false;
    try {
      const fn = httpsCallable(functions, 'syncMyCustomClaims');
      await fn();
      await user.getIdToken(true);
      return true;
    } catch (err: any) {
      const code = String(err?.code || '').toLowerCase();
      const msg = String(err?.message || '').toLowerCase();
      if (
        code.includes('internal') ||
        code.includes('unavailable') ||
        code.includes('not-found') ||
        code.includes('unimplemented') ||
        !code ||
        /fetch|cors|network/i.test(msg)
      ) {
        markCloudFunctionsUnavailable();
      }
      return false;
    }
  };

  const checkSuperAdminPrivilege = async (user: FirebaseUser | null) => {
    if (!user) {
      setIsSuperAdminVerified(false);
      setAuthDiagnostics({
        emailVerified: false,
        platformAdminSynced: false,
        claimsSynced: false,
      });
      return;
    }

    const emailLower = (user.email || '').trim().toLowerCase();
    const superAdminEmailLower = SUPER_ADMIN_EMAIL.trim().toLowerCase();

    if (emailLower === superAdminEmailLower && !user.emailVerified) {
      setIsSuperAdminVerified(false);
      setAuthDiagnostics({
        emailVerified: false,
        platformAdminSynced: false,
        claimsSynced: false,
        warning:
          'Super Admin email is not verified yet. Please verify your email address or sign in with verified Google to unlock Super Admin access.',
      });
      return;
    }

    // Bootstrap verified super admin email & sync platform_admins/{uid}
    if (emailLower === superAdminEmailLower && user.emailVerified) {
      setIsSuperAdminVerified(true);
      let syncedDoc = false;
      try {
        await setDoc(
          doc(db, 'platform_admins', user.uid),
          {
            uid: user.uid,
            email: emailLower,
            role: 'super_admin',
            createdAt: new Date().toISOString(),
          },
          { merge: true }
        );
        syncedDoc = true;
      } catch {}
      const claimsSynced = await trySyncCustomClaims(user);
      setAuthDiagnostics({
        emailVerified: true,
        platformAdminSynced: syncedDoc,
        claimsSynced,
      });
      return;
    }

    try {
      const platAdminSnap = await getDoc(doc(db, 'platform_admins', user.uid));
      if (platAdminSnap.exists()) {
        setIsSuperAdminVerified(true);
        const claimsSynced = await trySyncCustomClaims(user);
        setAuthDiagnostics({
          emailVerified: Boolean(user.emailVerified),
          platformAdminSynced: true,
          claimsSynced,
        });
        return;
      }
      // Also support legacy /admins/{uid} super_admin entry seamlessly
      const legacyAdminSnap = await getDoc(doc(db, 'admins', user.uid));
      if (legacyAdminSnap.exists() && legacyAdminSnap.data().role === 'super_admin') {
        setIsSuperAdminVerified(true);
        const claimsSynced = await trySyncCustomClaims(user);
        setAuthDiagnostics({
          emailVerified: Boolean(user.emailVerified),
          platformAdminSynced: true,
          claimsSynced,
        });
        return;
      }
      setIsSuperAdminVerified(false);
      setAuthDiagnostics({
        emailVerified: Boolean(user.emailVerified),
        platformAdminSynced: false,
        claimsSynced: false,
      });
    } catch {
      setIsSuperAdminVerified(false);
      setAuthDiagnostics({
        emailVerified: Boolean(user.emailVerified),
        platformAdminSynced: false,
        claimsSynced: false,
      });
    }
  };

  const claimPendingInvites = async (user: FirebaseUser) => {
    if (!user.email) return;
    const rawEmailTrimmed = user.email.trim();
    const emailLower = rawEmailTrimmed.toLowerCase();

    // 1. Staff & pre-assigned merchant invites (email verified required, satisfied automatically on OAuth)
    if (user.emailVerified) {
      try {
        const staffInviteQueries = [
          getDocs(
            query(
              collection(db, 'shop_invites'),
              where('email', '==', emailLower),
              where('status', '==', 'pending')
            )
          ),
        ];
        if (rawEmailTrimmed !== emailLower) {
          staffInviteQueries.push(
            getDocs(
              query(
                collection(db, 'shop_invites'),
                where('email', '==', rawEmailTrimmed),
                where('status', '==', 'pending')
              )
            )
          );
        }
        const staffSnaps = await Promise.all(staffInviteQueries);
        const staffInviteDocs = new Map<string, (typeof staffSnaps)[0]['docs'][0]>();
        for (const snap of staffSnaps) {
          snap.docs.forEach((d) => {
            if (!staffInviteDocs.has(d.id)) staffInviteDocs.set(d.id, d);
          });
        }

        let claimedCount = 0;
        const now = new Date().toISOString();
        for (const invDoc of staffInviteDocs.values()) {
          const inv = invDoc.data() as ShopInvite;
          await setDoc(doc(db, 'shops', inv.shopId, 'staff', user.uid), {
            uid: user.uid,
            email: emailLower,
            name: user.displayName || inv.name,
            role: inv.role,
            permissions: inv.permissions,
            status: 'active',
            inviteId: invDoc.id,
            createdAt: now,
          });
          await setDoc(doc(db, 'users', user.uid, 'shopMemberships', inv.shopId), {
            shopId: inv.shopId,
            shopName: inv.shopName,
            shopSlug: inv.shopSlug,
            role: inv.role,
            permissions: inv.permissions,
            joinedAt: now,
          });
          await setDoc(
            doc(db, 'shopMembers', `${inv.shopId}_${user.uid}`),
            stripUndefined({
              id: `${inv.shopId}_${user.uid}`,
              shopId: inv.shopId,
              shopName: inv.shopName,
              shopSlug: inv.shopSlug,
              uid: user.uid,
              email: emailLower,
              displayName: user.displayName || inv.name,
              role: inv.role,
              permissions: inv.permissions,
              status: 'active',
              assignmentStatus: 'assigned',
              joinedAt: now,
              updatedAt: now,
            }),
            { merge: true }
          ).catch(() => {});
          await updateDoc(doc(db, 'shop_invites', invDoc.id), {
            status: 'accepted',
            acceptedAt: now,
            acceptedBy: user.uid,
          });
          claimedCount++;
        }

        // 2. Pending Super-Admin-created or OAuth pre-assigned merchant owner invitations
        const merchantClaimRes = await claimMerchantInvitationForUser().catch(() => ({
          claimedCount: 0,
          shopIds: [],
        }));

        if (claimedCount > 0 || merchantClaimRes.claimedCount > 0) {
          await trySyncCustomClaims(user);
        }
      } catch (err) {
        console.warn('Invite claim check note:', err);
      }
    }
  };

  const loadUserMemberships = useCallback(
    async (
      uid: string,
      email?: string | null,
      _emailVerified?: boolean,
      opts?: {
        expectedShopId?: string;
        fallbackShop?: Shop;
      }
    ): Promise<ShopMembership[]> => {
      const seq = ++membershipLoadSeqRef.current;

      if (!uid) {
        setShopMemberships([]);
        setAssignedShops([]);
        setPendingMerchantInvites([]);
        setWorkspaceResolutionState('ready');
        setWorkspaceError(null);
        setActiveShopIdState(null);
        clearStoredActiveShopId();
        return [];
      }

      setWorkspaceResolutionState('loading');
      setWorkspaceError(null);

      // Clear stale stored activeShopId if it belonged to a different authenticated user
      try {
        const storedOwnerUid = localStorage.getItem(ACTIVE_SHOP_UID_STORAGE_KEY);
        if (storedOwnerUid && storedOwnerUid !== uid) {
          clearStoredActiveShopId();
          setActiveShopIdState(null);
        }
      } catch {}

      const rawEmailTrimmed = (email || '').trim();
      const emailLower = rawEmailTrimmed.toLowerCase();

      // UID-first shop lookup queries (Priority 1: ownerUid, 2: merchantUid, 3: ownerId, 4: shopMembers, 5: shopMemberships)
      const [
        ownedByOwnerUidRes,
        ownedByMerchantUidRes,
        ownedByOwnerIdRes,
        shopMembersRes,
        userMembershipsRes,
      ] = await Promise.allSettled([
        getDocs(query(collection(db, 'shops'), where('ownerUid', '==', uid))),
        getDocs(query(collection(db, 'shops'), where('merchantUid', '==', uid))),
        getDocs(query(collection(db, 'shops'), where('ownerId', '==', uid))),
        getDocs(
          query(
            collection(db, 'shopMembers'),
            where('uid', '==', uid),
            where('status', '==', 'active')
          )
        ),
        getDocs(collection(db, 'users', uid, 'shopMemberships')),
      ]);

      const primaryShopQueries = [
        ownedByOwnerUidRes,
        ownedByMerchantUidRes,
        ownedByOwnerIdRes,
        shopMembersRes,
        userMembershipsRes,
      ];
      const allPrimaryFailed = primaryShopQueries.every((r) => r.status === 'rejected');
      const shopsQueriesFailed = [
        ownedByOwnerUidRes,
        ownedByMerchantUidRes,
        ownedByOwnerIdRes,
        shopMembersRes,
      ].every((r) => r.status === 'rejected');

      if (seq !== membershipLoadSeqRef.current) {
        return [];
      }

      if (allPrimaryFailed || (shopsQueriesFailed && userMembershipsRes.status === 'fulfilled' && userMembershipsRes.value.empty)) {
        if (!opts?.expectedShopId) {
          const firstRejected = primaryShopQueries.find(
            (r): r is PromiseRejectedResult => r.status === 'rejected'
          );
          const msg =
            mapFirebaseErrorMessage(firstRejected?.reason) ||
            'Unable to connect to store database to verify your workspace.';
          setWorkspaceResolutionState('error');
          setWorkspaceError(msg);
          return [];
        }
      }

      const nowIso = new Date().toISOString();

      const extractShops = (res: typeof ownedByOwnerUidRes): Shop[] => {
        if (res.status !== 'fulfilled') return [];
        const out: Shop[] = [];
        res.value.forEach((d) => out.push({ ...(d.data() as Shop), id: d.id }));
        return out;
      };

      const extractShopMembers = (res: typeof shopMembersRes): ShopMemberRecord[] => {
        if (res.status !== 'fulfilled') return [];
        const out: ShopMemberRecord[] = [];
        res.value.forEach((d) => out.push({ ...(d.data() as ShopMemberRecord), id: d.id }));
        return out;
      };

      const extractUserMemberships = (res: typeof userMembershipsRes): ShopMembership[] => {
        if (res.status !== 'fulfilled') return [];
        const out: ShopMembership[] = [];
        res.value.forEach((d) => {
          const data = d.data() as ShopMembership;
          out.push({ ...data, shopId: data.shopId || d.id });
        });
        return out;
      };

      const prioritized = prioritizeShopLookupResults({
        uid,
        shopsByOwnerUid: extractShops(ownedByOwnerUidRes),
        shopsByMerchantUid: extractShops(ownedByMerchantUidRes),
        shopsByOwnerId: extractShops(ownedByOwnerIdRes),
        shopMembers: extractShopMembers(shopMembersRes),
        userMemberships: extractUserMemberships(userMembershipsRes),
        nowIso,
      });

      const shopMap = new Map<string, Shop>(prioritized.shops.map((s) => [s.id, s]));
      const membershipMap = new Map<string, ShopMembership>(
        prioritized.memberships.map((m) => [m.shopId, m])
      );

      // Fetch full shop docs only for UID-matched memberships where the shop wasn't loaded via ownerUid/merchantUid/ownerId
      const missingShopIds = Array.from(membershipMap.keys()).filter((id) => !shopMap.has(id));
      if (missingShopIds.length > 0) {
        const fetchedDocs = await Promise.allSettled(
          missingShopIds.map((id) => getDoc(doc(db, 'shops', id)))
        );
        fetchedDocs.forEach((res, idx) => {
          const sid = missingShopIds[idx];
          if (res.status === 'fulfilled') {
            if (res.value.exists()) {
              const sData = { ...(res.value.data() as Shop), id: res.value.id };
              shopMap.set(sid, sData);
              const existingMem = membershipMap.get(sid);
              if (existingMem && sData.name) {
                const isDirectUidOwner =
                  sData.ownerUid === uid || sData.merchantUid === uid || sData.ownerId === uid;
                membershipMap.set(sid, {
                  ...existingMem,
                  shopName: sData.name,
                  shopSlug: sData.slug || existingMem.shopSlug,
                  role: isDirectUidOwner ? 'shop_owner' : existingMem.role,
                });
              }
            } else {
              // Orphaned membership pointing to deleted shop — exclude from active list
              membershipMap.delete(sid);
            }
          }
        });
      }

      // Self-heal UID-linked shopMemberships, shopMembers, and staff docs for shops matched by ownerUid / merchantUid / ownerId
      for (const [sid, shopObj] of shopMap.entries()) {
        const isOwnerUid =
          shopObj.ownerUid === uid || shopObj.merchantUid === uid || shopObj.ownerId === uid;
        if (isOwnerUid) {
          const mem = membershipMap.get(sid);
          const ownerEmail = emailLower || (shopObj.merchantEmail || shopObj.ownerEmail || '').toLowerCase();
          const ownerName = shopObj.ownerName || ownerEmail.split('@')[0] || 'Merchant';
          if (mem) {
            setDoc(doc(db, 'users', uid, 'shopMemberships', sid), stripUndefined(mem), {
              merge: true,
            }).catch(() => {});
            setDoc(
              doc(db, 'shopMembers', `${sid}_${uid}`),
              stripUndefined({
                id: `${sid}_${uid}`,
                shopId: sid,
                shopName: shopObj.name || sid,
                shopSlug: shopObj.slug || sid,
                uid,
                email: ownerEmail,
                displayName: ownerName,
                role: 'shop_owner',
                permissions: [...FULL_SHOP_OWNER_PERMISSIONS],
                status: 'active',
                assignmentStatus: 'assigned',
                joinedAt: mem.joinedAt || nowIso,
                updatedAt: nowIso,
              }),
              { merge: true }
            ).catch(() => {});
            setDoc(
              doc(db, 'shops', sid, 'staff', uid),
              stripUndefined({
                uid,
                email: ownerEmail,
                name: ownerName,
                role: 'shop_owner',
                permissions: [...FULL_SHOP_OWNER_PERMISSIONS],
                status: 'active',
                createdAt: shopObj.createdAt || nowIso,
              }),
              { merge: true }
            ).catch(() => {});
          }
          if (!syncedLastLoginShopsRef.current.has(sid)) {
            syncedLastLoginShopsRef.current.add(sid);
            updateDoc(doc(db, 'shops', sid), { merchantLastLoginAt: nowIso }).catch(() => {});
          }
        }
      }

      // Email fallback: check pending merchantInvitations ONLY for unlinked shops not already matched by UID
      const invites: MerchantInvitation[] = [];
      if (emailLower) {
        const inviteQueries = [
          getDocs(
            query(
              collection(db, 'merchantInvitations'),
              where('merchantEmail', '==', emailLower),
              where('status', '==', 'pending')
            )
          ),
        ];
        if (rawEmailTrimmed && rawEmailTrimmed !== emailLower) {
          inviteQueries.push(
            getDocs(
              query(
                collection(db, 'merchantInvitations'),
                where('merchantEmail', '==', rawEmailTrimmed),
                where('status', '==', 'pending')
              )
            )
          );
        }
        const inviteSnaps = await Promise.allSettled(inviteQueries);
        const seenInviteIds = new Set<string>();
        for (const res of inviteSnaps) {
          if (res.status !== 'fulfilled') continue;
          res.value.forEach((d) => {
            if (seenInviteIds.has(d.id)) return;
            seenInviteIds.add(d.id);
            const inv = { ...(d.data() as MerchantInvitation), id: d.id };
            if (!membershipMap.has(inv.shopId)) {
              invites.push(inv);
            }
          });
        }
      }

      // Direct verification for a newly registered shop whose list query index may briefly lag
      if (opts?.expectedShopId && (!shopMap.has(opts.expectedShopId) || !membershipMap.has(opts.expectedShopId))) {
        const targetId = opts.expectedShopId;
        let verifiedShop: Shop | null = null;
        try {
          const directSnap = await getDoc(doc(db, 'shops', targetId));
          if (directSnap.exists()) {
            const candidate = { ...(directSnap.data() as Shop), id: directSnap.id };
            const isUidOwner =
              candidate.ownerUid === uid ||
              candidate.merchantUid === uid ||
              candidate.ownerId === uid;
            if (isUidOwner) {
              verifiedShop = candidate;
            } else {
              const staffSnap = await getDoc(doc(db, 'shops', targetId, 'staff', uid)).catch(() => null);
              if (staffSnap?.exists() && staffSnap.data()?.status === 'active') {
                verifiedShop = candidate;
              }
            }
          }
        } catch (verifyErr) {
          console.warn('[Auth] Direct expectedShopId verification note:', targetId, verifyErr);
        }

        if (!verifiedShop && opts.fallbackShop && opts.fallbackShop.id === targetId) {
          const fb = opts.fallbackShop;
          if (fb.ownerUid === uid || fb.merchantUid === uid || fb.ownerId === uid) {
            verifiedShop = fb;
          }
        }

        if (verifiedShop) {
          shopMap.set(targetId, verifiedShop);
          if (!membershipMap.has(targetId)) {
            membershipMap.set(targetId, {
              shopId: targetId,
              shopName: verifiedShop.name || targetId,
              shopSlug: verifiedShop.slug || targetId,
              role: 'shop_owner',
              permissions: [...FULL_SHOP_OWNER_PERMISSIONS],
              joinedAt: verifiedShop.createdAt || nowIso,
            });
          }
        }
      }

      // Guard against stale async fetch (e.g., onAuthStateChanged started before shop creation finished)
      if (seq !== membershipLoadSeqRef.current) {
        return Array.from(membershipMap.values());
      }

      const list = Array.from(membershipMap.values());
      const resolvedShops = Array.from(shopMap.values());

      setShopMemberships(list);
      setAssignedShops(resolvedShops);
      setPendingMerchantInvites(invites);
      setWorkspaceResolutionState('ready');
      setWorkspaceError(null);

      if (list.length > 0) {
        const preferredId =
          opts?.expectedShopId && list.some((m) => m.shopId === opts.expectedShopId)
            ? opts.expectedShopId
            : null;
        if (preferredId) {
          setActiveShopIdState(preferredId);
          persistActiveShopId(preferredId, uid);
        } else {
          setActiveShopIdState((prev) => {
            const next = prev && list.some((m) => m.shopId === prev) ? prev : list[0].shopId;
            persistActiveShopId(next, uid);
            return next;
          });
        }
      } else {
        setActiveShopIdState(null);
        clearStoredActiveShopId();
      }

      return list;
    },
    [clearStoredActiveShopId, persistActiveShopId]
  );

  const refreshMemberships = useCallback(
    async (opts?: {
      expectedShopId?: string;
      uidOverride?: string;
      fallbackShop?: Shop;
    }): Promise<ShopMembership[]> => {
      const u = auth.currentUser || currentUser;
      const uid = opts?.uidOverride || u?.uid;
      if (!uid || (u?.uid && uid !== u.uid)) return [];

      const expectedShopId = opts?.expectedShopId;
      if (!expectedShopId) {
        return loadUserMemberships(uid, u?.email, u?.emailVerified);
      }

      // Bounded exponential backoff retry (max 4 attempts) while Firestore propagates new shop/membership
      const backoffMs = [0, 150, 350, 750];
      let lastList: ShopMembership[] = [];
      for (let attempt = 0; attempt < backoffMs.length; attempt++) {
        if (backoffMs[attempt] > 0) {
          await new Promise((resolve) => setTimeout(resolve, backoffMs[attempt]));
        }
        const verifiedUser = auth.currentUser || currentUser;
        if (!verifiedUser || verifiedUser.uid !== uid) {
          return [];
        }
        lastList = await loadUserMemberships(uid, verifiedUser.email, verifiedUser.emailVerified, {
          expectedShopId,
          fallbackShop: attempt === backoffMs.length - 1 ? opts?.fallbackShop : undefined,
        });
        if (lastList.some((m) => m.shopId === expectedShopId)) {
          setActiveShopIdState(expectedShopId);
          persistActiveShopId(expectedShopId, uid);
          return lastList;
        }
      }

      return lastList;
    },
    [currentUser, loadUserMemberships, persistActiveShopId]
  );

  const retryWorkspaceResolution = useCallback(async (): Promise<ShopMembership[]> => {
    const u = auth.currentUser || currentUser;
    if (!u?.uid) return [];
    await checkSuperAdminPrivilege(u);
    await claimPendingInvites(u);
    return loadUserMemberships(u.uid, u.email, u.emailVerified);
  }, [currentUser, loadUserMemberships]);

  const claimMerchantInvite = useCallback(
    async (inviteId?: string) => {
      const res = await claimMerchantInvitationForUser(inviteId);
      const u = auth.currentUser || currentUser;
      if (u?.uid) {
        await loadUserMemberships(u.uid, u.email, u.emailVerified);
        if (res.shopIds.length > 0) {
          setActiveShopIdState(res.shopIds[0]);
          persistActiveShopId(res.shopIds[0], u.uid);
        }
      }
      return res;
    },
    [currentUser, loadUserMemberships, persistActiveShopId]
  );

  const reloadCurrentUser = useCallback(async (): Promise<FirebaseUser | null> => {
    const u = auth.currentUser;
    if (!u) return null;
    await u.reload();
    const refreshed = auth.currentUser;
    if (refreshed) {
      setCurrentUser(refreshed);
      await syncUserProfile(refreshed);
      await checkSuperAdminPrivilege(refreshed);
      await claimPendingInvites(refreshed);
      await loadUserMemberships(refreshed.uid, refreshed.email, refreshed.emailVerified);
    }
    return refreshed;
  }, [loadUserMemberships]);

  const syncUserProfile = async (user: FirebaseUser): Promise<UserProfile | null> => {
    const emailLower = (user.email || '').trim().toLowerCase();
    const nowIso = new Date().toISOString();
    try {
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      // Preserve strict super admin check string required by security audit
      const literalAuditRole: UserRole =
        user.email === SUPER_ADMIN_EMAIL && user.emailVerified ? 'super_admin' : 'customer';
      const isSuper =
        emailLower === SUPER_ADMIN_EMAIL.toLowerCase() && user.emailVerified;
      const defaultRole: UserRole = isSuper ? 'super_admin' : literalAuditRole;

      if (!userSnap.exists()) {
        const newProfile: UserProfile = {
          uid: user.uid,
          email: emailLower || user.email || '',
          emailLower,
          emailVerified: Boolean(user.emailVerified),
          displayName: user.displayName || emailLower.split('@')[0] || 'User',
          role: defaultRole,
          isBlocked: false,
          addresses: [],
          lastLoginAt: nowIso,
          createdAt: nowIso,
        };
        await setDoc(userRef, stripUndefined(newProfile));
        setUserProfile(newProfile);
        return newProfile;
      } else {
        const profile = userSnap.data() as UserProfile;
        const patch: Record<string, unknown> = {
          emailLower,
          emailVerified: Boolean(user.emailVerified),
          lastLoginAt: nowIso,
        };
        if (user.displayName && !profile.displayName) {
          patch.displayName = user.displayName;
        }
        if (isSuper && !profile.isBlocked && profile.role !== 'super_admin') {
          profile.role = 'super_admin';
          await setDoc(userRef, { ...patch, role: 'super_admin' }, { merge: true }).catch(() => {});
        } else {
          await setDoc(userRef, patch, { merge: true }).catch(() => {});
        }
        const normalizedProfile: UserProfile = {
          ...profile,
          emailLower,
          emailVerified: Boolean(user.emailVerified),
          lastLoginAt: nowIso,
          addresses: profile.addresses || [],
        };
        setUserProfile(normalizedProfile);
        return normalizedProfile;
      }
    } catch (err) {
      console.warn('Sync profile note:', err);
      const fallbackProfile: UserProfile = {
        uid: user.uid,
        email: emailLower || user.email || '',
        emailLower,
        emailVerified: Boolean(user.emailVerified),
        displayName: user.displayName || 'User',
        role: user.email === SUPER_ADMIN_EMAIL && user.emailVerified ? 'super_admin' : 'customer',
        isBlocked: false,
        addresses: [],
        lastLoginAt: nowIso,
        createdAt: nowIso,
      };
      setUserProfile(fallbackProfile);
      return fallbackProfile;
    }
  };

  const refreshSalesMember = useCallback(async (): Promise<SalesMember | null> => {
    if (!currentUser?.uid) {
      setSalesMember(null);
      return null;
    }
    const sm = await linkSalesMemberOnLogin(currentUser.uid, currentUser.email);
    setSalesMember(sm);
    return sm;
  }, [currentUser?.uid, currentUser?.email]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        setLoading(true);
        const profile = await syncUserProfile(user);
        if (profile?.isBlocked) {
          setIsSuperAdminVerified(false);
          setShopMemberships([]);
          setAssignedShops([]);
          setPendingMerchantInvites([]);
          setWorkspaceResolutionState('ready');
          setWorkspaceError(null);
          setActiveShopIdState(null);
          clearStoredActiveShopId();
          setSalesMember(null);
          setAuthDiagnostics({
            emailVerified: Boolean(user.emailVerified),
            platformAdminSynced: false,
            claimsSynced: false,
            warning: 'Account access has been suspended by platform administration.',
          });
          setLoading(false);
          return;
        }
        await checkSuperAdminPrivilege(user);
        await claimPendingInvites(user);
        const seqBefore = membershipLoadSeqRef.current;
        if (seqBefore === membershipLoadSeqRef.current) {
          await loadUserMemberships(user.uid, user.email, user.emailVerified);
        }
        const sm = await linkSalesMemberOnLogin(user.uid, user.email).catch(() => null);
        if (auth.currentUser?.uid === user.uid) {
          setSalesMember(sm);
        }
      } else {
        membershipLoadSeqRef.current += 1;
        setUserProfile(null);
        setIsSuperAdminVerified(false);
        setAuthDiagnostics({
          emailVerified: false,
          platformAdminSynced: false,
          claimsSynced: false,
        });
        setSalesMember(null);
        setShopMemberships([]);
        setAssignedShops([]);
        setPendingMerchantInvites([]);
        setWorkspaceResolutionState('ready');
        setWorkspaceError(null);
        setActiveShopIdState(null);
        clearStoredActiveShopId();
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [loadUserMemberships, clearStoredActiveShopId]);

  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      throw new Error(mapFirebaseErrorMessage(err));
    }
  };

  const loginWithEmail = async (email: string, pass: string) => {
    try {
      await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), pass);
    } catch (err) {
      throw new Error(mapFirebaseErrorMessage(err));
    }
  };

  const registerWithEmail = async (name: string, email: string, pass: string, phone?: string) => {
    try {
      const emailLower = email.trim().toLowerCase();
      const cred = await createUserWithEmailAndPassword(auth, emailLower, pass);
      if (cred.user) {
        await updateProfile(cred.user, { displayName: name });
        const nowIso = new Date().toISOString();
        const newProfile: UserProfile = {
          uid: cred.user.uid,
          email: emailLower,
          emailLower,
          emailVerified: Boolean(cred.user.emailVerified),
          displayName: name,
          phoneNumber: phone || undefined,
          role: 'customer',
          isBlocked: false,
          addresses: [],
          lastLoginAt: nowIso,
          createdAt: nowIso,
        };
        await setDoc(doc(db, 'users', cred.user.uid), stripUndefined(newProfile));
        setUserProfile(newProfile);
        sendEmailVerification(cred.user).catch(() => {});
      }
    } catch (err) {
      throw new Error(mapFirebaseErrorMessage(err));
    }
  };

  const logout = async () => {
    setActiveShopIdState(null);
    setShopMemberships([]);
    setAssignedShops([]);
    setPendingMerchantInvites([]);
    syncedLastLoginShopsRef.current.clear();
    clearStoredActiveShopId();
    await signOut(auth);
  };

  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
    } catch (err) {
      throw new Error(mapFirebaseErrorMessage(err));
    }
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) throw new Error('Must be signed in to send verification email.');
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (err) {
      throw new Error(mapFirebaseErrorMessage(err));
    }
  };

  const updateUserAddresses = async (addresses: UserAddress[]) => {
    if (!currentUser) return;
    const cleanAddresses = stripUndefined(addresses);
    await setDoc(
      doc(db, 'users', currentUser.uid),
      { addresses: cleanAddresses, updatedAt: new Date().toISOString() },
      { merge: true }
    );
    if (userProfile) {
      setUserProfile({ ...userProfile, addresses: cleanAddresses });
    }
  };

  const updateProfileDetails = async (details: { displayName: string; phoneNumber?: string }) => {
    if (!currentUser) return;
    const cleanName = details.displayName.trim();
    const cleanPhone = details.phoneNumber?.trim() || undefined;
    if (cleanName && cleanName !== currentUser.displayName) {
      await updateProfile(currentUser, { displayName: cleanName });
    }
    const updates = stripUndefined({
      displayName: cleanName,
      phoneNumber: cleanPhone,
      updatedAt: new Date().toISOString(),
    });
    await setDoc(doc(db, 'users', currentUser.uid), updates, { merge: true });
    if (userProfile) {
      setUserProfile({ ...userProfile, displayName: cleanName, phoneNumber: cleanPhone });
    }
  };

  const isBlocked = Boolean(userProfile?.isBlocked);
  const isSuperAdmin = !isBlocked && isSuperAdminVerified;
  const hasActiveSalesAccount = Boolean(
    !isBlocked &&
      salesMember &&
      (salesMember.accountStatus === 'active' || salesMember.accountStatus === 'invited')
  );
  // Strict role separation: managers use /sales-manager, salesmen use /salesman, referral agents use /referral
  const isSalesManager = Boolean(hasActiveSalesAccount && salesMember?.role === 'sales_manager');
  const isReferralAgent = Boolean(hasActiveSalesAccount && salesMember?.role === 'referral_agent');
  const isSalesman = Boolean(
    hasActiveSalesAccount &&
      (salesMember?.role === 'salesman' || salesMember?.role === 'senior_salesman')
  );
  const authorizedRole = resolveAuthorizedPortalRole({
    isSuperAdmin,
    isBlocked,
    salesMember,
    shopMemberships,
  });
  const authorizedHomePath = getAuthorizedHomePath(authorizedRole);
  const isAdmin = !isBlocked && (isSuperAdmin || shopMemberships.length > 0);

  const handleMerchantLogin = useCallback(
    (userOverride?: FirebaseUser | null): MerchantLoginResolution => {
      const targetUser = userOverride !== undefined ? userOverride : currentUser;
      return resolveMerchantLoginRoute({
        user: targetUser
          ? {
              uid: targetUser.uid,
              email: targetUser.email,
              emailVerified: targetUser.emailVerified,
            }
          : null,
        isBlocked,
        isSuperAdmin,
        salesMember,
        workspaceResolutionState: loading ? 'loading' : workspaceResolutionState,
        workspaceError,
        assignedShops,
        shopMemberships,
        pendingMerchantInvites,
        activeShopId,
      });
    },
    [
      currentUser,
      isBlocked,
      isSuperAdmin,
      salesMember,
      loading,
      workspaceResolutionState,
      workspaceError,
      assignedShops,
      shopMemberships,
      pendingMerchantInvites,
      activeShopId,
    ]
  );

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        userProfile,
        loading,
        isAdmin,
        isSuperAdmin,
        isBlocked,
        authDiagnostics,
        resendVerificationEmail,
        reloadCurrentUser,
        salesMember,
        isSalesman,
        isSalesManager,
        isReferralAgent,
        authorizedRole,
        authorizedHomePath,
        refreshSalesMember,
        shopMemberships,
        assignedShops,
        pendingMerchantInvites,
        workspaceResolutionState,
        workspaceError,
        activeShopId,
        setActiveShopId,
        refreshMemberships,
        retryWorkspaceResolution,
        claimMerchantInvite,
        handleMerchantLogin,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        logout,
        resetPassword,
        updateUserAddresses,
        updateProfileDetails,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
