import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import {
  Shop,
  StoreSettings,
  SubscriptionPlan,
  StaffPermission,
  StaffRole,
  PlanFeatures,
  BusinessType,
  IndustryGroup,
  FreeTrialConfig,
} from '../types';
import {
  buildIndustryPublicPath,
  DashboardLayoutMode,
  getIndustryGroup,
  normalizeBusinessType,
} from '../config/industryConfig';
import {
  checkFeatureEntitlement,
  EntitlementResult,
  getDashboardLayoutMode,
  resolveEffectivePlanFeatures,
} from '../services/entitlementService';
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  INITIAL_SETTINGS,
  DEFAULT_SHOP_ID,
  DEFAULT_FREE_TRIAL_CONFIG,
  DEFAULT_PLATFORM_SETTINGS,
} from '../data/seedData';
import {
  getShopById,
  getSubscriptionPlans,
  getShopSubscriptionStatus,
  getPlatformSettings,
  normalizeFreeTrialConfig,
  syncShopTrialNotifications,
} from '../services/platformService';
import { getShopSettings } from '../services/tenantService';

export interface TrialContextInfo {
  isTrial: boolean;
  isTrialExpired: boolean;
  daysRemaining: number;
  reminderStage: 7 | 3 | 1 | null;
  trialStartDate?: string;
  trialEndDate?: string;
  trialDurationDays?: number;
  convertedFromTrial: boolean;
  allowImageUploads: boolean;
  allowCustomerManagement: boolean;
  allowCategoryFeatures: boolean;
  allowBasicReports: boolean;
}

interface DashboardContextType {
  shopId: string;
  shop: Shop | null;
  businessType: BusinessType;
  rawBusinessType: string | null;
  businessTypeInvalid: boolean;
  industryGroup: IndustryGroup;
  dashboardLayout: DashboardLayoutMode;
  publicStorePath: string;
  settings: StoreSettings;
  plan: SubscriptionPlan;
  freeTrialConfig: FreeTrialConfig;
  trialInfo: TrialContextInfo;
  platformWhatsapp: string;
  loading: boolean;
  loadError: string | null;
  isReadOnly: boolean;
  userRole: StaffRole;
  isSuspended: boolean;
  isExpired: boolean;
  hasPermission: (perm: StaffPermission) => boolean;
  canUseFeature: (feat: keyof PlanFeatures) => boolean;
  checkEntitlement: (feat: keyof PlanFeatures) => EntitlementResult;
  refreshDashboard: () => Promise<void>;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export const DashboardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    currentUser,
    loading: authLoading,
    isSuperAdmin,
    shopMemberships,
    assignedShops,
    workspaceResolutionState,
    activeShopId,
  } = useAuth();
  const [searchParams] = useSearchParams();
  const inspectShopId = searchParams.get('inspectShopId');

  const isInspecting = Boolean(inspectShopId && isSuperAdmin);
  const validatedActiveShopId =
    activeShopId &&
    (isSuperAdmin ||
      shopMemberships.some((m) => m.shopId === activeShopId) ||
      assignedShops.some((s) => s.id === activeShopId))
      ? activeShopId
      : null;
  const resolvedShopId = isInspecting
    ? inspectShopId!
    : validatedActiveShopId ||
      shopMemberships[0]?.shopId ||
      assignedShops[0]?.id ||
      (isSuperAdmin ? DEFAULT_SHOP_ID : '');

  const [shop, setShop] = useState<Shop | null>(null);
  const [settings, setSettings] = useState<StoreSettings>(INITIAL_SETTINGS);
  const [plan, setPlan] = useState<SubscriptionPlan>(DEFAULT_SUBSCRIPTION_PLANS[0]);
  const [freeTrialConfig, setFreeTrialConfig] = useState<FreeTrialConfig>(DEFAULT_FREE_TRIAL_CONFIG);
  const [platformWhatsapp, setPlatformWhatsapp] = useState<string>(DEFAULT_PLATFORM_SETTINGS.whatsappNumber);
  const [gracePeriodDays, setGracePeriodDays] = useState<number>(5);
  const [userRole, setUserRole] = useState<StaffRole>('shop_owner');
  const [permissions, setPermissions] = useState<StaffPermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [settledShopId, setSettledShopId] = useState<string>('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const syncedTrialShopRef = useRef<string | null>(null);
  const workspaceLoadSeqRef = useRef(0);

  const loadWorkspace = useCallback(async () => {
    if (authLoading || (Boolean(currentUser) && workspaceResolutionState === 'loading')) return;
    const seq = ++workspaceLoadSeqRef.current;

    if (!resolvedShopId || !currentUser) {
      setShop(null);
      setSettledShopId('');
      setLoadError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const s = await getShopById(resolvedShopId);
      if (seq !== workspaceLoadSeqRef.current) return;
      if (!s) {
        setShop(null);
        setLoading(false);
        return;
      }

      const isUidOwner =
        s?.ownerUid === currentUser?.uid ||
        s?.merchantUid === currentUser?.uid ||
        s?.ownerId === currentUser?.uid;
      let staffData: { role?: StaffRole; permissions?: StaffPermission[]; status?: string } | null = null;
      if (!isInspecting && !isSuperAdmin && !isUidOwner) {
        const staffSnap = await getDoc(doc(db, 'shops', resolvedShopId, 'staff', currentUser.uid)).catch(() => null);
        if (seq !== workspaceLoadSeqRef.current) return;
        if (staffSnap && staffSnap.exists()) {
          staffData = staffSnap.data() as { role?: StaffRole; permissions?: StaffPermission[]; status?: string };
        }
        const hasActiveMembership = shopMemberships.some(
          (m) => m.shopId === resolvedShopId
        );
        if ((!staffData || staffData.status !== 'active') && !hasActiveMembership) {
          setShop(null);
          setLoadError('You do not have active access to this store workspace.');
          setLoading(false);
          return;
        }
      }

      const [stg, plans, platformCfg] = await Promise.all([
        getShopSettings(resolvedShopId),
        getSubscriptionPlans(),
        getPlatformSettings().catch(() => null),
      ]);
      if (seq !== workspaceLoadSeqRef.current) return;

      setShop(s);
      setSettings(stg);
      if (platformCfg?.gracePeriodDays !== undefined) {
        setGracePeriodDays(platformCfg.gracePeriodDays);
      }
      if (platformCfg?.whatsappNumber) {
        setPlatformWhatsapp(platformCfg.whatsappNumber);
      }
      const normalizedTrial = normalizeFreeTrialConfig(platformCfg?.freeTrialConfig);
      setFreeTrialConfig(normalizedTrial);

      const matchedPlan =
        plans.find((p) => p.id === s?.subscription?.planId) ||
        DEFAULT_SUBSCRIPTION_PLANS.find((p) => p.id === s?.subscription?.planId) ||
        DEFAULT_SUBSCRIPTION_PLANS[0];

      const isOnTrial =
        s?.subscription?.planId === 'free-trial' ||
        s?.subscription?.status === 'trial' ||
        Boolean(s?.subscription?.isTrial);

      if (isOnTrial) {
        setPlan({
          ...matchedPlan,
          name: normalizedTrial.planName || matchedPlan.name,
          durationDays: normalizedTrial.durationDays,
          maxProducts: normalizedTrial.maxProducts,
          maxRecords: normalizedTrial.maxRecords,
          maxStorageMB: normalizedTrial.maxStorageMB,
          maxStaff: normalizedTrial.maxStaff,
          features: resolveEffectivePlanFeatures(matchedPlan, normalizedTrial, true),
        });
      } else {
        setPlan({
          ...matchedPlan,
          features: resolveEffectivePlanFeatures(matchedPlan, normalizedTrial, false),
        });
      }

      if (!isInspecting && syncedTrialShopRef.current !== s.id) {
        syncedTrialShopRef.current = s.id;
        syncShopTrialNotifications(s).catch(() => {});
      }

      if (isInspecting || isSuperAdmin || isUidOwner) {
        setUserRole('shop_owner');
        setPermissions([]);
      } else if (staffData) {
        setUserRole((staffData.role as StaffRole) || 'shop_staff');
        setPermissions((staffData.permissions as StaffPermission[]) || ['overview']);
      }
    } catch (err: any) {
      if (seq !== workspaceLoadSeqRef.current) return;
      console.warn('Dashboard workspace load note:', err);
      setLoadError(err?.message || 'Unable to load store workspace from database.');
      setShop(null);
    } finally {
      if (seq === workspaceLoadSeqRef.current) {
        setSettledShopId(resolvedShopId);
        setLoading(false);
      }
    }
  }, [authLoading, workspaceResolutionState, resolvedShopId, isInspecting, isSuperAdmin, currentUser, shopMemberships]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const subStatus = getShopSubscriptionStatus(shop, gracePeriodDays);
  const { isSuspended, isExpired } = subStatus;

  const trialInfo: TrialContextInfo = {
    isTrial: subStatus.isTrial,
    isTrialExpired: subStatus.isTrialExpired,
    daysRemaining: subStatus.daysRemaining,
    reminderStage: subStatus.reminderStage,
    trialStartDate: shop?.subscription?.trialStartDate || shop?.subscription?.startDate,
    trialEndDate: shop?.subscription?.trialEndDate || shop?.subscription?.expiryDate,
    trialDurationDays: shop?.subscription?.trialDurationDays || freeTrialConfig.durationDays,
    convertedFromTrial: Boolean(shop?.subscription?.convertedFromTrial),
    allowImageUploads: subStatus.isTrial ? freeTrialConfig.allowImageUploads : true,
    allowCustomerManagement: subStatus.isTrial ? freeTrialConfig.allowCustomerManagement : true,
    allowCategoryFeatures: subStatus.isTrial ? freeTrialConfig.allowCategoryFeatures : true,
    allowBasicReports: subStatus.isTrial ? freeTrialConfig.allowBasicReports : true,
  };

  const hasPermission = (perm: StaffPermission): boolean => {
    if (isInspecting || isSuperAdmin || userRole === 'shop_owner' || userRole === 'shop_admin') {
      return true;
    }
    return permissions.includes(perm);
  };

  const checkEntitlement = (feat: keyof PlanFeatures): EntitlementResult =>
    checkFeatureEntitlement({ shop, plan, isSuspended, isExpired }, feat);

  const canUseFeature = (feat: keyof PlanFeatures): boolean => {
    return checkEntitlement(feat).allowed;
  };

  const rawBusinessType =
    shop?.businessType !== undefined && shop?.businessType !== null
      ? String(shop.businessType).trim()
      : null;
  const normalizedBusinessType = normalizeBusinessType(rawBusinessType);
  const businessTypeInvalid = Boolean(shop && rawBusinessType && !normalizedBusinessType);
  const businessType: BusinessType = normalizedBusinessType || 'general_store';
  const industryGroup: IndustryGroup = getIndustryGroup(businessType);
  const dashboardLayout: DashboardLayoutMode = getDashboardLayoutMode(businessType);
  const publicStorePath = buildIndustryPublicPath(shop?.slug || resolvedShopId || 'store', businessType);

  const isTransitioningShop =
    Boolean(currentUser) &&
    Boolean(resolvedShopId) &&
    settledShopId !== resolvedShopId &&
    !loadError;
  const effectiveLoading = loading || isTransitioningShop;

  return (
    <DashboardContext.Provider
      value={{
        shopId: resolvedShopId,
        shop,
        businessType,
        rawBusinessType,
        businessTypeInvalid,
        industryGroup,
        dashboardLayout,
        publicStorePath,
        settings,
        plan,
        freeTrialConfig,
        trialInfo,
        platformWhatsapp,
        loading: effectiveLoading,
        loadError,
        isReadOnly: isInspecting,
        userRole,
        isSuspended,
        isExpired,
        hasPermission,
        canUseFeature,
        checkEntitlement,
        refreshDashboard: loadWorkspace,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
};

export const useDashboard = () => {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used within DashboardProvider');
  return ctx;
};
