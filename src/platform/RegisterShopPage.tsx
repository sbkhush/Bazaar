import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Store,
  ArrowRight,
  ArrowLeft,
  Lock,
  Search,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { auth } from '../firebase/config';
import {
  BUSINESS_TYPE_OPTIONS,
  formatPKR,
  isValidPakistaniPhone,
  isValidShopSlug,
  sanitizeShopSlug,
} from '../data/seedData';
import { getPakistanLocation } from '../data/locations';
import {
  buildIndustryPublicPath,
  getIndustryMeta,
  getIndustryPublicPrefix,
  isKnownBusinessType,
} from '../config/industryConfig';
import { FEATURE_FLAGS } from '../config/featureFlags';
import { BillingCycle, BusinessType, PlatformSettings, Shop, SubscriptionPlan } from '../types';
import {
  checkSlugAvailability,
  getPlatformSettings,
  getSubscriptionPlans,
  ownerHasPendingCnicAudit,
  registerNewShop,
} from '../services/platformService';
import {
  clearStoredReferralContext,
  getReferralCodeOwner,
  getStoredReferralContext,
} from '../services/salesService';
import { CitySelect } from '../components/common/CitySelect';
import { CNIC_AUDIT_BLOCK_MESSAGE, formatCnicInput, isValidCnic } from '../utils/cnic';
import { ImageUploader } from '../components/common/ImageUploader';
import { BrandLogo } from '../components/common/BrandLogo';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { useLanguage } from '../i18n';
import { BRAND } from '../config/brand';
import { trackSignUp, trackSubscriptionSelection } from '../utils/analytics';
import { BusinessTypeSelector } from '../components/onboarding/BusinessTypeSelector';
import { AccountTypeSelector } from '../components/onboarding/AccountTypeSelector';
import { SharedAuthStep } from '../components/onboarding/SharedAuthStep';
import { CustomerOnboardingForm } from '../components/onboarding/CustomerOnboardingForm';
import { ServiceProviderRegisterPage } from '../pages/ServiceProviderRegisterPage';
import {
  ACCOUNT_TYPE_OPTIONS,
  AccountType,
  extractCampaignParams,
  resolveInitialAccountType,
  sanitizeInternalRedirect,
} from '../config/registration';
import { formatPublicPlanPriceLabel, sanitizePublicPlanDescription } from '../utils/pricingDisplay';

const DRAFT_STORAGE_KEY = 'sbkhush_register_draft_v1';

const STEP_LABELS = [
  'Business Type',
  'Business Info',
  'Location',
  'Contact & Auth',
  'Smart Setup',
  'Public Link',
  'Plan & Launch',
] as const;

export const RegisterShopPage: React.FC = () => {
  const {
    currentUser,
    isSuperAdmin,
    isSalesman,
    isSalesManager,
    isReferralAgent,
    shopMemberships,
    assignedShops,
    pendingMerchantInvites,
    workspaceResolutionState,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    refreshMemberships,
    setActiveShopId,
  } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const campaignParams = useMemo(() => extractCampaignParams(searchParams), [searchParams]);
  const redirectTarget = useMemo(
    () => sanitizeInternalRedirect(searchParams.get('redirect')),
    [searchParams]
  );

  const [accountType, setAccountType] = useState<AccountType>(() =>
    resolveInitialAccountType(searchParams)
  );
  const [step, setStep] = useState<number>(() => {
    const initAcct = resolveInitialAccountType(searchParams);
    const typeParam = searchParams.get('type');
    if (initAcct === 'restaurant_owner') return 2;
    if (typeParam === 'real_estate' && FEATURE_FLAGS.REAL_ESTATE_ENABLED) return 2;
    return 1;
  });

  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings | null>(null);

  // Step 1 & 2: Business Identity
  const [businessType, setBusinessType] = useState<BusinessType>(() => {
    const initAcct = resolveInitialAccountType(searchParams);
    if (initAcct === 'restaurant_owner') return 'restaurant';
    const typeParam = searchParams.get('type');
    if (typeParam === 'real_estate' && !FEATURE_FLAGS.REAL_ESTATE_ENABLED) return 'general_store';
    return isKnownBusinessType(typeParam) ? typeParam : 'general_store';
  });
  const [shopName, setShopName] = useState('');
  const [configurableBusinessLabel, setConfigurableBusinessLabel] = useState('');
  const [selectedMainCategoryId, setSelectedMainCategoryId] = useState<string>('');
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<string>('');

  const handleSelectBusinessSubcategory = (payload: {
    mainCategoryId: string;
    subcategoryId: string;
    businessType: BusinessType;
    accountType: AccountType;
  }) => {
    setSelectedMainCategoryId(payload.mainCategoryId);
    setSelectedSubcategoryId(payload.subcategoryId);
    setAccountType(payload.accountType);
    setBusinessType(payload.businessType);
    setError(null);
    if (payload.accountType === 'merchant' || payload.accountType === 'restaurant_owner') {
      setStep(2);
    }
  };

  const handleSelectAccountType = (next: AccountType) => {
    setAccountType(next);
    setError(null);
    if (next === 'restaurant_owner') {
      setBusinessType('restaurant');
      setSelectedMainCategoryId('food_restaurants');
      setSelectedSubcategoryId('restaurants');
      setStep(2);
    } else if (next === 'merchant') {
      if (businessType === 'restaurant' || businessType === 'real_estate') {
        const typeParam = searchParams.get('type');
        setBusinessType(
          isKnownBusinessType(typeParam) && typeParam !== 'restaurant' && typeParam !== 'real_estate'
            ? typeParam
            : 'general_store'
        );
      }
      setStep(1);
    }
  };

  const handleSelectRealEstate = () => {
    setAccountType('merchant');
    setBusinessType('real_estate');
    setError(null);
    setStep(2);
  };

  // Step 3: Location
  const [city, setCity] = useState('Karachi');
  const [address, setAddress] = useState('');
  const resolvedLocation = useMemo(() => getPakistanLocation(city), [city]);

  // Step 4: Auth, Contact & CNIC
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [cnic, setCnic] = useState('');
  const [pendingCnicAudit, setPendingCnicAudit] = useState(false);

  // Referral / Salesman Attribution
  const [referralCode, setReferralCode] = useState(() => {
    const paramRef = searchParams.get('ref');
    if (paramRef) return paramRef.trim().toUpperCase();
    return getStoredReferralContext().code;
  });
  const [referralOwnerName, setReferralOwnerName] = useState<string | null>(null);
  const [leadId] = useState(() => searchParams.get('leadId') || '');

  // Step 5: Dynamic Industry Settings
  const [codEnabled, setCodEnabled] = useState(true);
  const [deliveryRadiusKm, setDeliveryRadiusKm] = useState('15');
  const [minimumOrderValue, setMinimumOrderValue] = useState('5000');
  const [wholesaleCreditTerms, setWholesaleCreditTerms] = useState('7 Days / Cash');
  const [dailyExpenseMode, setDailyExpenseMode] = useState(true);
  const [whatsappOrderOnly, setWhatsappOrderOnly] = useState(false);
  const [defaultWarrantyDays, setDefaultWarrantyDays] = useState('7');
  const [clinicDisclaimerAck, setClinicDisclaimerAck] = useState(true);
  const [serviceBaysOrChairs, setServiceBaysOrChairs] = useState('3');
  const [dairyMorningEvening, setDairyMorningEvening] = useState('Morning & Evening');
  const [agencyLicenseNumber, setAgencyLicenseNumber] = useState('');
  const [defaultCommissionPercent, setDefaultCommissionPercent] = useState('2');
  const [draftRestored, setDraftRestored] = useState(false);

  // Restore non-sensitive draft progress on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draft && typeof draft === 'object') {
        if (
          !searchParams.get('accountType') &&
          !searchParams.get('type') &&
          (draft.accountType === 'merchant' ||
            draft.accountType === 'restaurant_owner' ||
            draft.accountType === 'service_provider' ||
            draft.accountType === 'customer')
        ) {
          setAccountType(draft.accountType);
        }
        const initAcct = resolveInitialAccountType(searchParams);
        if (
          initAcct === 'merchant' &&
          !searchParams.get('type') &&
          isKnownBusinessType(draft.businessType)
        ) {
          setBusinessType(draft.businessType);
        }
        if (typeof draft.shopName === 'string' && draft.shopName) setShopName(draft.shopName);
        if (typeof draft.city === 'string' && draft.city) setCity(draft.city);
        if (typeof draft.address === 'string' && draft.address) setAddress(draft.address);
        if (typeof draft.configurableBusinessLabel === 'string') {
          setConfigurableBusinessLabel(draft.configurableBusinessLabel);
        }
        if (typeof draft.selectedMainCategoryId === 'string' && draft.selectedMainCategoryId) {
          setSelectedMainCategoryId(draft.selectedMainCategoryId);
        }
        if (typeof draft.selectedSubcategoryId === 'string' && draft.selectedSubcategoryId) {
          setSelectedSubcategoryId(draft.selectedSubcategoryId);
        }
        setDraftRestored(true);
      }
    } catch {
      // Ignore corrupt draft
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save non-sensitive draft fields (never save password or CNIC)
  useEffect(() => {
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          accountType,
          businessType,
          selectedMainCategoryId,
          selectedSubcategoryId,
          shopName,
          city,
          address,
          configurableBusinessLabel,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [accountType, businessType, selectedMainCategoryId, selectedSubcategoryId, shopName, city, address, configurableBusinessLabel]);

  // Step 6: URL Slug & Preview
  const [shopSlug, setShopSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugStatus, setSlugStatus] = useState<{ checking: boolean; available?: boolean; reason?: string }>({
    checking: false,
  });

  // Step 7: Plan & Optional Payment Proof
  const [selectedPlanId, setSelectedPlanId] = useState(searchParams.get('plan') || 'free-trial');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    searchParams.get('cycle') === 'yearly' ? 'yearly' : 'monthly'
  );
  const [submitPaymentNow, setSubmitPaymentNow] = useState(false);
  const [payMethod, setPayMethod] = useState<'easypaisa' | 'jazzcash' | 'bank_transfer'>('easypaisa');
  const [transactionId, setTransactionId] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [proofImages, setProofImages] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingSyncShop, setPendingSyncShop] = useState<{ shop: Shop; uid: string } | null>(null);

  useEffect(() => {
    getSubscriptionPlans(true).then(setPlans).catch(() => {});
    getPlatformSettings().then(setPlatformSettings).catch(() => {});
  }, []);

  useEffect(() => {
    const code = referralCode.trim().toUpperCase();
    if (!code || code.length < 4) {
      setReferralOwnerName(null);
      return;
    }
    const t = setTimeout(async () => {
      const owner = await getReferralCodeOwner(code);
      setReferralOwnerName(owner && owner.accountStatus === 'active' ? owner.salesmanName : null);
    }, 300);
    return () => clearTimeout(t);
  }, [referralCode]);

  useEffect(() => {
    if (currentUser) {
      setOwnerName((prev) => prev || currentUser.displayName || '');
      setOwnerEmail((prev) => prev || currentUser.email || '');
      ownerHasPendingCnicAudit(currentUser.uid)
        .then(setPendingCnicAudit)
        .catch(() => setPendingCnicAudit(false));
    } else {
      setPendingCnicAudit(false);
    }
  }, [currentUser]);

  // Auto-default home_seller to WhatsApp order mode cleanly on selection
  useEffect(() => {
    if (businessType === 'home_seller') {
      setWhatsappOrderOnly(true);
    } else if (businessType !== 'micro_vendor') {
      setWhatsappOrderOnly(false);
    }
  }, [businessType]);

  // Auto-generate slug from shop name unless manually edited
  useEffect(() => {
    if (!slugTouched && shopName) {
      setShopSlug(sanitizeShopSlug(shopName));
    }
  }, [shopName, slugTouched]);

  // Debounced live slug availability check
  useEffect(() => {
    if (!shopSlug || shopSlug.length < 3) {
      setSlugStatus({ checking: false, available: false, reason: 'Minimum 3 characters required.' });
      return;
    }
    setSlugStatus({ checking: true });
    const timer = setTimeout(async () => {
      const res = await checkSlugAvailability(shopSlug);
      setSlugStatus({ checking: false, available: res.available, reason: res.reason });
    }, 350);
    return () => clearTimeout(timer);
  }, [shopSlug]);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0];
  const isPaidPlan = selectedPlan && selectedPlan.monthlyPrice > 0;
  const planAmount = selectedPlan
    ? billingCycle === 'yearly'
      ? selectedPlan.yearlyPrice
      : selectedPlan.monthlyPrice
    : 0;
  const publicPrefix = getIndustryPublicPrefix(businessType);
  const selectedIndustryMeta = getIndustryMeta(businessType);
  const onboardingFields = selectedIndustryMeta.onboardingFields;

  const validateCurrentStep = (targetStep: number): string | null => {
    if (targetStep === 2) {
      if (!shopName.trim()) {
        return 'Please enter your business or shop name.';
      }
      if (businessType === 'other_retail' && configurableBusinessLabel.trim().length > 0 && configurableBusinessLabel.trim().length < 2) {
        return 'Please enter a valid custom business category label.';
      }
    }
    if (targetStep === 3) {
      if (!city.trim()) return 'Please select your business city.';
      if (!address.trim()) return 'Please enter your business or pickup address.';
    }
    if (targetStep === 4) {
      if (pendingCnicAudit) return CNIC_AUDIT_BLOCK_MESSAGE;
      if (!currentUser) {
        if (!ownerName.trim()) return 'Please enter the owner full name.';
        if (!ownerEmail.trim() || !ownerEmail.includes('@')) return 'Please enter a valid email address.';
        if (password.length < 6) return 'Please enter a password of at least 6 characters.';
      }
      if (!isValidPakistaniPhone(ownerPhone)) {
        return 'Please enter a valid Pakistani mobile number (e.g. 03001234567).';
      }
      const cnicValidation = isValidCnic(cnic);
      if (!cnicValidation.valid) {
        return cnicValidation.error || 'Please enter a valid 13-digit Pakistani CNIC number (e.g. 35202-1234567-1).';
      }
    }
    if (targetStep === 5) {
      if (businessType === 'clinic' && !clinicDisclaimerAck) {
        return 'Please acknowledge the administrative recordkeeping notice for clinics.';
      }
    }
    if (targetStep === 6) {
      if (!slugStatus.available) {
        return slugStatus.reason || 'Please choose an available store URL slug.';
      }
    }
    return null;
  };

  const handleNextStep = () => {
    setError(null);
    const err = validateCurrentStep(step);
    if (err) {
      setError(err);
      return;
    }
    setStep((s) => Math.min(7, s + 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    for (const s of [2, 3, 4, 5, 6]) {
      const stepErr = validateCurrentStep(s);
      if (stepErr) {
        setStep(s);
        setError(stepErr);
        return;
      }
    }

    if (isPaidPlan && submitPaymentNow && (!transactionId.trim() || !senderNumber.trim())) {
      setError('Please enter your Transaction ID and sender mobile/account number, or skip payment proof upload for now.');
      return;
    }

    setSubmitting(true);
    try {
      let uid = currentUser?.uid;
      let finalEmail = currentUser?.email || ownerEmail.trim();
      let finalName = ownerName.trim() || currentUser?.displayName || 'Store Owner';

      if (!uid) {
        if (!finalEmail || password.length < 6) {
          throw new Error('Please enter a valid email and a password of at least 6 characters.');
        }
        try {
          await registerWithEmail(finalName, finalEmail, password, ownerPhone);
        } catch (regErr: any) {
          const regMsg = String(regErr?.message || '').toLowerCase();
          if (regMsg.includes('already exists') || regMsg.includes('email-already-in-use')) {
            try {
              await loginWithEmail(finalEmail, password);
            } catch {
              throw new Error(
                'An account with this email already exists. Enter your existing password or click "Sign In" above to register your store.'
              );
            }
          } else {
            throw regErr;
          }
        }
        uid = auth.currentUser?.uid;
        if (!uid) throw new Error('Account created, please try again.');
      }

      let referralSource: 'referral_link' | 'qr_scan' | 'manual_assisted' | 'code_entry' = 'code_entry';
      let referralCapturedAt: string | undefined;
      const storedCtx = getStoredReferralContext();
      if (!storedCtx.expired && storedCtx.code && storedCtx.code === referralCode.trim().toUpperCase()) {
        referralSource = storedCtx.source;
        referralCapturedAt = storedCtx.capturedAt;
      } else if (leadId) {
        referralSource = 'manual_assisted';
      }

      const industrySettings: Record<string, string | number | boolean> = {
        codEnabled,
        deliveryRadiusKm: Math.max(0, Number(deliveryRadiusKm) || 10),
        whatsappOrderOnly,
        dailyExpenseMode,
        minimumOrderValue: Math.max(0, Number(minimumOrderValue) || 0),
        wholesaleCreditTerms: wholesaleCreditTerms.trim(),
        defaultWarrantyDays: Math.max(0, Number(defaultWarrantyDays) || 0),
        serviceBaysOrChairs: Math.max(1, Number(serviceBaysOrChairs) || 1),
        dairyShifts: dairyMorningEvening,
        agencyLicenseNumber: agencyLicenseNumber.trim(),
        defaultCommissionPercent: Math.max(0, Number(defaultCommissionPercent) || 2),
      };

      const newShop = await registerNewShop({
        ownerId: uid,
        ownerName: finalName,
        ownerEmail: finalEmail,
        ownerPhone: ownerPhone.trim(),
        cnic: cnic.trim(),
        shopName: shopName.trim(),
        shopSlug,
        businessType,
        mainCategoryId: selectedMainCategoryId || undefined,
        subcategoryId: selectedSubcategoryId || undefined,
        configurableBusinessLabel:
          businessType === 'other_retail' ? configurableBusinessLabel.trim() : undefined,
        enabledModules: selectedIndustryMeta.enabledModules,
        industrySettings,
        city,
        province: resolvedLocation?.province,
        address: address.trim(),
        planId: selectedPlanId,
        billingCycle,
        referralCode: referralCode.trim() ? referralCode.trim().toUpperCase() : undefined,
        referralSource: referralCode.trim() ? referralSource : undefined,
        referralCapturedAt,
        leadId: leadId || undefined,
        paymentProof:
          isPaidPlan && submitPaymentNow
            ? {
                method: payMethod,
                transactionId: transactionId.trim(),
                senderNumber: senderNumber.trim(),
                proofUrl: proofImages[0] || '',
              }
            : undefined,
      });

      clearStoredReferralContext();
      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore
      }
      trackSignUp({
        method: auth.currentUser?.providerData?.some((p) => p.providerId === 'google.com')
          ? 'google'
          : 'email',
        businessType,
        planId: selectedPlanId,
      });

      setPendingSyncShop({ shop: newShop, uid });
      const synced = await refreshMemberships({
        expectedShopId: newShop.id,
        uidOverride: uid,
        fallbackShop: newShop,
      });
      if (!synced.some((m) => m.shopId === newShop.id)) {
        setError(
          `Your store "${newShop.name}" was created successfully, but your dashboard session is still syncing. Click "Retry Opening Dashboard" below (no duplicate store will be created).`
        );
        return;
      }

      setActiveShopId(newShop.id, uid);
      setPendingSyncShop(null);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Registration failed. Please review your details.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetryDashboardSync = async () => {
    if (!pendingSyncShop) return;
    setSubmitting(true);
    setError(null);
    try {
      const uid = auth.currentUser?.uid || pendingSyncShop.uid;
      const synced = await refreshMemberships({
        expectedShopId: pendingSyncShop.shop.id,
        uidOverride: uid,
        fallbackShop: pendingSyncShop.shop,
      });
      if (!synced.some((m) => m.shopId === pendingSyncShop.shop.id)) {
        setError(
          'Your store membership is still syncing. Please check your internet connection and retry opening your dashboard.'
        );
        return;
      }
      setActiveShopId(pendingSyncShop.shop.id, uid);
      setPendingSyncShop(null);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Could not sync your dashboard yet. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedAccountMeta =
    ACCOUNT_TYPE_OPTIONS.find((o) => o.id === accountType) || ACCOUNT_TYPE_OPTIONS[0];

  const isMerchantWizard = accountType === 'merchant' || accountType === 'restaurant_owner';

  return (
    <div className="min-h-screen bg-[#FAF9F6] py-8 sm:py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="flex items-center">
            <BrandLogo variant="full" tone="dark" size="md" />
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link to="/login" className="text-xs font-semibold text-slate-600 hover:text-slate-900">
              {t('auth.alreadyHaveStore')} <span className="text-[#065F46] font-bold">{t('common.signIn')}</span>
            </Link>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2.5">
                <Store className="w-6 h-6 text-[#065F46]" />
                Create Your {BRAND.name} Account
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                One centralized registration for shop owners, restaurants, service providers, and customers.
              </p>
            </div>
            {currentUser && isMerchantWizard && (
              <span className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#065F46] tabular-nums">
                {t('onboarding.stepOf', { step, total: 7 })}
              </span>
            )}
          </div>

          {campaignParams.ref && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-[#065F46]" />
                Referral code applied: <strong className="font-mono">{campaignParams.ref.toUpperCase()}</strong>
                {referralOwnerName ? ` (${referralOwnerName})` : ''}
              </span>
              {campaignParams.utm_campaign && (
                <span className="text-[11px] text-emerald-800">
                  Campaign: {campaignParams.utm_campaign}
                </span>
              )}
            </div>
          )}

          {/* Step A: Differentiated Account & Business Goal Selection */}
          <AccountTypeSelector
            selected={accountType}
            selectedBusinessType={businessType}
            selectedMainCategoryId={selectedMainCategoryId}
            selectedSubcategoryId={selectedSubcategoryId}
            onSelect={handleSelectAccountType}
            onSelectRealEstate={handleSelectRealEstate}
            onSelectBusinessSubcategory={handleSelectBusinessSubcategory}
          />

          {/* Step B: Existing Account / Role Shortcuts */}
          {currentUser && isSuperAdmin && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-950 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold">Signed in as Platform Super Admin</p>
                <p className="text-[11px] text-emerald-800 mt-0.5">{currentUser.email}</p>
              </div>
              <Link
                to="/super-admin"
                className="px-4 py-2 bg-[#065F46] hover:bg-emerald-900 text-white rounded-lg font-bold whitespace-nowrap inline-flex items-center gap-1.5 self-start sm:self-auto"
              >
                Open Super Admin <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {currentUser && (isSalesManager || isSalesman || isReferralAgent) && (
            <div className="p-4 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold">You have an active partner portal account</p>
                <p className="text-[11px] text-slate-600 mt-0.5">{currentUser.email}</p>
              </div>
              <Link
                to={isSalesManager ? '/sales-manager' : isReferralAgent ? '/referral' : '/salesman'}
                className="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-lg font-bold whitespace-nowrap inline-flex items-center gap-1.5 self-start sm:self-auto"
              >
                Open Partner Portal <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {currentUser && workspaceResolutionState === 'ready' && pendingMerchantInvites.length > 0 && (
            <div className="p-4 bg-amber-50 border border-amber-200 text-amber-950 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold">
                  You already have {pendingMerchantInvites.length === 1 ? 'an assigned store' : `${pendingMerchantInvites.length} assigned stores`} waiting to be activated!
                </p>
                <p className="text-[11px] text-amber-900 mt-0.5">
                  {pendingMerchantInvites.map((i) => i.shopName).join(', ')} — assigned to {currentUser.email}.
                </p>
              </div>
              <Link
                to="/activate-shop"
                className="px-4 py-2 bg-amber-900 hover:bg-amber-950 text-white rounded-lg font-bold whitespace-nowrap inline-flex items-center gap-1.5 self-start sm:self-auto"
              >
                Activate Assigned Store <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {currentUser && workspaceResolutionState === 'ready' && (shopMemberships.length > 0 || assignedShops.length > 0) && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-950 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold">
                  You already manage {Math.max(shopMemberships.length, assignedShops.length)}{' '}
                  {Math.max(shopMemberships.length, assignedShops.length) === 1 ? 'workspace' : 'workspaces'} on {BRAND.name}
                </p>
                <p className="text-[11px] text-emerald-800 mt-0.5">
                  {shopMemberships.map((m) => m.shopName).join(', ') ||
                    assignedShops.map((s) => s.name).join(', ')}
                </p>
              </div>
              <Link
                to={Math.max(shopMemberships.length, assignedShops.length) > 1 ? '/select-shop' : '/dashboard'}
                className="px-4 py-2 bg-[#065F46] hover:bg-emerald-900 text-white rounded-lg font-bold whitespace-nowrap inline-flex items-center gap-1.5 self-start sm:self-auto"
              >
                {Math.max(shopMemberships.length, assignedShops.length) > 1
                  ? 'Select Workspace'
                  : 'Open My Dashboard'}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {/* Step C: Unified Shared Authentication (Email/Password + Google) */}
          <SharedAuthStep
            accountType={accountType}
            defaultName={ownerName}
            defaultEmail={ownerEmail}
            defaultPhone={ownerPhone}
            onAuthenticated={(info) => {
              if (info.name) setOwnerName((prev) => prev || info.name);
              if (info.email) setOwnerEmail((prev) => prev || info.email);
              if (info.phone) setOwnerPhone((prev) => prev || info.phone);
            }}
          />

          {/* Step D: Dynamic Onboarding Form (Shown After Authentication) */}
          {currentUser && accountType === 'customer' && (
            <div className="pt-2 border-t border-slate-100">
              <CustomerOnboardingForm
                redirectPath={redirectTarget}
                referralCode={referralCode}
              />
            </div>
          )}

          {currentUser && accountType === 'service_provider' && (
            <div className="pt-4 border-t border-slate-100">
              <ServiceProviderRegisterPage
                embedded
                initialReferralCode={referralCode}
                initialLeadId={leadId}
                initialPlanId={searchParams.get('plan') || undefined}
                initialBillingCycle={billingCycle}
                initialMainCategoryId={selectedMainCategoryId}
                initialSubcategoryId={selectedSubcategoryId}
              />
            </div>
          )}

          {currentUser && isMerchantWizard && (
            <div className="pt-4 border-t border-slate-100 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#065F46]">
                    {businessType === 'real_estate'
                      ? 'Real Estate Agency Onboarding'
                      : `${selectedAccountMeta.label} Onboarding`}
                  </p>
                  <p className="text-xs text-slate-500">
                    {accountType === 'restaurant_owner'
                      ? 'Restaurant Digital Ordering is pre-selected. Finish setup to launch your QR menu and tables.'
                      : businessType === 'real_estate'
                      ? 'Real Estate Agency is pre-selected. Finish setup to list properties, track buyer leads, and manage deals.'
                      : 'Complete the guided steps below to provision your store workspace.'}
                  </p>
                </div>
                {(accountType === 'restaurant_owner' || businessType === 'real_estate') && (
                  <button
                    type="button"
                    onClick={() => {
                      setAccountType('merchant');
                      setBusinessType('general_store');
                      setStep(1);
                    }}
                    className="text-xs font-semibold text-[#065F46] hover:underline"
                  >
                    Switch business category
                  </button>
                )}
              </div>

              {/* 7-Step Progress Bar */}
              <div className="grid grid-cols-7 gap-1.5" aria-label="Onboarding Steps">
                {STEP_LABELS.map((label, idx) => {
                  const sNum = idx + 1;
                  const isCurrent = step === sNum;
                  const isCompleted = step > sNum;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        if (sNum <= step) {
                          setError(null);
                          setStep(sNum);
                        }
                      }}
                      className={`text-left p-2 rounded-xl border transition ${
                        isCurrent
                          ? 'border-[#065F46] bg-emerald-50/80 text-[#065F46]'
                          : isCompleted
                          ? 'border-emerald-200 bg-emerald-50/40 text-emerald-900 cursor-pointer'
                          : 'border-slate-200 bg-slate-50 text-slate-400 cursor-default'
                      }`}
                    >
                      <div className="text-[10px] font-bold tabular-nums">0{sNum}</div>
                      <div className="text-[11px] font-bold truncate hidden sm:block">{label}</div>
                    </button>
                  );
                })}
              </div>

              {pendingCnicAudit && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs font-medium flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                  <span>{CNIC_AUDIT_BLOCK_MESSAGE}</span>
                </div>
              )}

              {error && (
                <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                  {pendingSyncShop && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleRetryDashboardSync}
                      className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#065F46] hover:bg-emerald-900 text-white text-xs font-bold disabled:opacity-60"
                    >
                      {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Retry Opening Dashboard
                    </button>
                  )}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
            {/* STEP 1: BUSINESS TYPE (6 MAIN CATEGORIES) */}
            {step === 1 && (
              <BusinessTypeSelector
                options={BUSINESS_TYPE_OPTIONS}
                selectedType={businessType}
                onSelect={(nextType) => setBusinessType(nextType)}
              />
            )}

            {/* STEP 2: BUSINESS NAME */}
            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">2. Business Name &amp; Category Label</h2>
                  <p className="text-xs text-slate-500">
                    Selected industry: <strong className="text-[#065F46]">{selectedIndustryMeta.label}</strong>
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className={businessType === 'other_retail' ? '' : 'sm:col-span-2'}>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {selectedIndustryMeta.isServiceIndustry ? 'Business / Center Name *' : 'Shop / Brand Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      placeholder={
                        businessType === 'wholesaler' || businessType === 'distributor'
                          ? 'Al-Madina Wholesale Traders'
                          : businessType === 'micro_vendor'
                          ? 'Bismillah Fruit & Chaat Stall'
                          : businessType === 'home_seller'
                          ? 'Ayesha Homemade Kitchen & Crafts'
                          : businessType === 'mobile_repair'
                          ? 'FastFix Mobile & Laptop Lab'
                          : businessType === 'service_provider' || businessType === 'repair_service'
                          ? 'Master AC & Appliance Care'
                          : businessType === 'gym'
                          ? 'Iron Peak Fitness'
                          : businessType === 'clinic'
                          ? 'Al-Shifa Medical Clinic'
                          : businessType === 'carwash'
                          ? 'Shine Hub Auto Detailing'
                          : businessType === 'car_dealer'
                          ? 'Lahore Motors Showroom'
                          : businessType === 'barber_shop'
                          ? "Crown Men's Salon & Barber"
                          : businessType === 'milk_shop'
                          ? 'Pure Valley Dairy & Milk Shop'
                          : 'Lahore Heritage General Store'
                      }
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#065F46] focus:outline-none"
                    />
                  </div>

                  {businessType === 'other_retail' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Custom Business Category Label (Optional)
                      </label>
                      <input
                        type="text"
                        value={configurableBusinessLabel}
                        onChange={(e) => setConfigurableBusinessLabel(e.target.value)}
                        placeholder="e.g. Stationery Shop, Pet Store, Tailoring"
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#065F46] focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <p className="font-bold text-slate-900">Enabled Workspace Modules</p>
                  <p className="text-slate-600">
                    Layout Mode: <span className="font-semibold uppercase">{selectedIndustryMeta.dashboardLayout.replace('_', ' ')}</span> ·
                    Default Quick Actions: {selectedIndustryMeta.defaultQuickActions.join(', ')}
                  </p>
                </div>
              </div>
            )}

            {/* STEP 3: CITY, PROVINCE & ADDRESS */}
            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">3. City, Province &amp; Business Address</h2>
                  <p className="text-xs text-slate-500">
                    Your province &amp; district help assign regional support and local discovery across Pakistan.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                    <CitySelect
                      value={city}
                      onChange={setCity}
                      required
                      placeholder="Select business city..."
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Province / Region</label>
                    <input
                      type="text"
                      readOnly
                      value={resolvedLocation?.province || 'Pakistan'}
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs bg-slate-50 text-slate-700 font-semibold"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {selectedIndustryMeta.isServiceIndustry
                        ? 'Business / Workshop Address *'
                        : businessType === 'micro_vendor'
                        ? 'Stall / Bazaar Location *'
                        : 'Shop Address (also used for Self-Pickup counter) *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Plot 14, Main Boulevard, Gulberg III"
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#065F46] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: CONTACT, CNIC, AUTH & REFERRAL */}
            {step === 4 && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">4. Merchant Account, Mobile &amp; CNIC</h2>
                    <p className="text-xs text-slate-500">
                      Sign in with Google or email and verify your Pakistani mobile &amp; CNIC.
                    </p>
                  </div>
                  {!currentUser && (
                    <button
                      type="button"
                      disabled={oauthLoading || submitting}
                      onClick={async () => {
                        setError(null);
                        setOauthLoading(true);
                        try {
                          await loginWithGoogle();
                        } catch (e: any) {
                          setError(e?.message || 'Google sign-in failed.');
                        } finally {
                          setOauthLoading(false);
                        }
                      }}
                      className="px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-50 transition disabled:opacity-60 inline-flex items-center gap-1.5"
                    >
                      {oauthLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {oauthLoading ? 'Connecting Google...' : 'Continue with Google'}
                    </button>
                  )}
                </div>

                {currentUser ? (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-emerald-900">Signed in as:</span>{' '}
                      <span className="text-emerald-800">{currentUser.email}</span>
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Full Name *</label>
                      <input
                        type="text"
                        required
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="Ali Raza"
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#065F46] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        value={ownerEmail}
                        onChange={(e) => setOwnerEmail(e.target.value)}
                        placeholder="owner@myshop.pk"
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#065F46] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min 6 characters"
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#065F46] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Contact Mobile (WhatsApp / Support) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={ownerPhone}
                      onChange={(e) => setOwnerPhone(e.target.value)}
                      placeholder="0300 1234567"
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#065F46] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Owner CNIC Number (13 digits) *
                    </label>
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      maxLength={15}
                      value={cnic}
                      onChange={(e) => setCnic(formatCnicInput(e.target.value))}
                      placeholder="35202-1234567-1"
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-[#065F46] focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      One SB Khush business account is allowed per CNIC. Verified securely on the server.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sales Representative / Referral Code <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <input
                      type="text"
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                      placeholder={`e.g. ${BRAND.salesEmployeePrefix}1024`}
                      className="sm:w-72 px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-mono uppercase focus:ring-2 focus:ring-[#065F46] focus:outline-none"
                    />
                    {referralOwnerName && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Referred by {referralOwnerName}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5: INDUSTRY-SPECIFIC SETUP FIELDS */}
            {step === 5 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    5. {selectedIndustryMeta.shortLabel} Workspace Configuration
                  </h2>
                  <p className="text-xs text-slate-500">
                    Quick defaults tailored to your business model. You can adjust any setting later inside Dashboard -&gt; Settings.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {onboardingFields.includes('delivery_cod') && (
                    <>
                      <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={codEnabled}
                          onChange={(e) => setCodEnabled(e.target.checked)}
                          className="rounded text-[#065F46]"
                        />
                        <span>
                          <strong className="block text-slate-900">Enable Cash on Delivery (COD)</strong>
                          <span className="text-slate-500">Allow local &amp; nationwide COD orders</span>
                        </span>
                      </label>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Local Delivery Radius (KM)
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={deliveryRadiusKm}
                          onChange={(e) => setDeliveryRadiusKm(e.target.value)}
                          className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs tabular-nums"
                        />
                      </div>
                    </>
                  )}

                  {onboardingFields.includes('wholesale_moq_terms') && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Default Minimum Wholesale Order (PKR)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={minimumOrderValue}
                          onChange={(e) => setMinimumOrderValue(e.target.value)}
                          className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Default B2B Credit / Settlement Terms
                        </label>
                        <input
                          type="text"
                          value={wholesaleCreditTerms}
                          onChange={(e) => setWholesaleCreditTerms(e.target.value)}
                          className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs"
                        />
                      </div>
                    </>
                  )}

                  {onboardingFields.includes('daily_expense_mode') && (
                    <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 bg-emerald-50/50 text-xs cursor-pointer sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={dailyExpenseMode}
                        onChange={(e) => setDailyExpenseMode(e.target.checked)}
                        className="rounded text-[#065F46]"
                      />
                      <span>
                        <strong className="block text-slate-900">Ultra-Simple Daily Cash &amp; Kharcha Mode</strong>
                        <span className="text-slate-600">
                          Big mobile buttons for Aaj Ki Sale, Udhaar &amp; Daily Expense without complex accounting menus.
                        </span>
                      </span>
                    </label>
                  )}

                  {onboardingFields.includes('whatsapp_catalog_only') && (
                    <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 bg-emerald-50/50 text-xs cursor-pointer sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={whatsappOrderOnly}
                        onChange={(e) => setWhatsappOrderOnly(e.target.checked)}
                        className="rounded text-[#065F46]"
                      />
                      <span>
                        <strong className="block text-slate-900">Enable 1-Tap WhatsApp Catalog Orders</strong>
                        <span className="text-slate-600">
                          Show direct WhatsApp order buttons on your public catalog alongside regular checkout.
                        </span>
                      </span>
                    </label>
                  )}

                  {onboardingFields.includes('service_warranty_tech') && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Default Repair / Service Warranty (Days)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={defaultWarrantyDays}
                        onChange={(e) => setDefaultWarrantyDays(e.target.value)}
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs tabular-nums"
                      />
                    </div>
                  )}

                  {(onboardingFields.includes('carwash_bays') || onboardingFields.includes('barber_chair_slots')) && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {businessType === 'carwash' ? 'Number of Wash Bays' : 'Number of Barber Chairs / Stations'}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={serviceBaysOrChairs}
                        onChange={(e) => setServiceBaysOrChairs(e.target.value)}
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs tabular-nums"
                      />
                    </div>
                  )}

                  {onboardingFields.includes('dairy_delivery_shifts') && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Milk Delivery Shifts
                      </label>
                      <select
                        value={dairyMorningEvening}
                        onChange={(e) => setDairyMorningEvening(e.target.value)}
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs bg-white"
                      >
                        <option value="Morning & Evening">Morning &amp; Evening</option>
                        <option value="Morning Only">Morning Only</option>
                        <option value="Evening Only">Evening Only</option>
                      </select>
                    </div>
                  )}

                  {onboardingFields.includes('clinic_disclaimer') && (
                    <label className="flex items-start gap-3 p-4 rounded-xl border border-amber-200 bg-amber-50 text-xs cursor-pointer sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={clinicDisclaimerAck}
                        onChange={(e) => setClinicDisclaimerAck(e.target.checked)}
                        className="rounded text-[#065F46] mt-0.5"
                      />
                      <span className="text-amber-950">
                        <strong className="block">Administrative Clinic Recordkeeping Acknowledgement *</strong>
                        I confirm clinic notes are private administrative records with audit logging and do not replace licensed clinical judgment.
                      </span>
                    </label>
                  )}

                  {onboardingFields.includes('dealer_margin_privacy') && (
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:col-span-2 flex items-start gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                      <span>
                        <strong>Isolated Dealer Profit &amp; Registration Vault Enabled:</strong> Purchase price, net margin, broker commission &amp; private reg # are stored in a restricted subcollection visible only to owners and permitted managers.
                      </span>
                    </div>
                  )}

                  {onboardingFields.includes('real_estate_setup') && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Agency License / Registration # (Optional)
                        </label>
                        <input
                          type="text"
                          value={agencyLicenseNumber}
                          onChange={(e) => setAgencyLicenseNumber(e.target.value)}
                          placeholder="e.g. RERA / Association ID"
                          className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Default Commission Rate (%)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          value={defaultCommissionPercent}
                          onChange={(e) => setDefaultCommissionPercent(e.target.value)}
                          className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs tabular-nums bg-white"
                        />
                      </div>
                      <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/70 text-xs sm:col-span-2 flex items-start gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                        <span>
                          <strong>Public Approval Gate Active:</strong> Property listings stay private inside your agency CRM until approved for publication. Owner contact details and commission rates are never exposed publicly.
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* STEP 6: URL SLUG & PREVIEW */}
            {step === 6 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">6. Live Storefront / Public Link Preview</h2>
                  <p className="text-xs text-slate-500">
                    Share this link on WhatsApp, Instagram, Google Maps, and printed QR cards.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Unique Public URL Slug *
                  </label>
                  <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-[#065F46]">
                    <span className="px-3 py-2.5 bg-slate-50 border-r border-slate-200 text-xs font-mono text-slate-500">
                      {publicPrefix}/
                    </span>
                    <input
                      type="text"
                      required
                      value={shopSlug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setShopSlug(sanitizeShopSlug(e.target.value));
                      }}
                      placeholder="lahore-heritage"
                      className="flex-1 px-3 py-2.5 text-xs font-mono focus:outline-none"
                    />
                  </div>
                  <div className="mt-1.5 text-[11px] flex items-center gap-1">
                    {slugStatus.checking ? (
                      <span className="text-slate-500 flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" /> Checking availability...
                      </span>
                    ) : slugStatus.available ? (
                      <span className="text-emerald-700 font-semibold">
                        Available: https://sbkhush.com{buildIndustryPublicPath(shopSlug, businessType)}
                      </span>
                    ) : (
                      <span className="text-red-600">{slugStatus.reason}</span>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <p className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-[#065F46]" />
                    Public Experience Summary
                  </p>
                  <p className="text-slate-600">
                    Business: <strong>{shopName || 'Your Business'}</strong> ({configurableBusinessLabel || selectedIndustryMeta.label}) ·
                    Location: <strong>{city}, {resolvedLocation?.province || 'Pakistan'}</strong>
                  </p>
                </div>
              </div>
            )}

            {/* STEP 7: PLAN & LAUNCH */}
            {step === 7 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-slate-900">
                    7. Choose Subscription Plan &amp; Launch
                  </h2>
                  <div className="inline-flex border border-slate-200 rounded-lg p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setBillingCycle('monthly')}
                      className={`px-3 py-1 rounded-md ${billingCycle === 'monthly' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillingCycle('yearly')}
                      className={`px-3 py-1 rounded-md ${billingCycle === 'yearly' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
                    >
                      Yearly
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-950 space-y-1">
                  <p className="font-extrabold">
                    Review Your Business Setup &amp; Select a Plan Tier
                  </p>
                  <p className="text-[11px] text-emerald-900">
                    Business: <strong>{shopName || 'Your Business'}</strong> ({selectedIndustryMeta.label}) · Location: <strong>{city}</strong> · Public URL: <strong>https://sbkhush.com{buildIndustryPublicPath(shopSlug, businessType)}</strong>. Contact us for finalized subscription pricing.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {plans.map((p) => {
                    const pPrice = billingCycle === 'yearly' ? p.yearlyPrice : p.monthlyPrice;
                    const priceDisplay = formatPublicPlanPriceLabel(p, billingCycle);
                    const active = selectedPlanId === p.id;
                    return (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => {
                          setSelectedPlanId(p.id);
                          trackSubscriptionSelection({
                            planId: p.id,
                            planName: p.name,
                            billingCycle,
                            pricePkr: priceDisplay.isApproved ? pPrice : 0,
                            source: 'register_page',
                          });
                        }}
                        className={`text-left p-4 rounded-xl border transition ${
                          active
                            ? 'border-[#065F46] bg-emerald-50/50 ring-1 ring-[#065F46]'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-900">{p.name}</span>
                          {active && <CheckCircle2 className="w-4 h-4 text-[#065F46]" />}
                        </div>
                        <p className={`font-extrabold text-slate-900 mt-1 tabular-nums ${priceDisplay.isApproved ? 'text-lg' : 'text-sm'}`}>
                          {priceDisplay.main}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {sanitizePublicPlanDescription(p.description) || priceDisplay.sub}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1.5">
                          {selectedIndustryMeta.isServiceIndustry
                            ? p.maxRecords === -1 || p.maxProducts === -1
                              ? `Unlimited ${selectedIndustryMeta.recordPluralNoun.toLowerCase()}`
                              : `${p.maxRecords ?? p.maxProducts} ${selectedIndustryMeta.recordPluralNoun.toLowerCase()}`
                            : `${p.maxProducts === -1 ? 'Unlimited' : p.maxProducts} ${p.maxProducts === 1 ? 'product' : 'products'}`}{' '}
                          · {p.maxStorageMB} MB · {p.maxStaff} staff
                        </p>
                      </button>
                    );
                  })}
                </div>

                {isPaidPlan && (
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          Selected Tier: {selectedPlan?.name} — Contact Us for Pricing
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Your workspace provisions immediately so you can complete your onboarding checklist. Submit payment proof now only if you have confirmed billing details with our team.
                        </p>
                      </div>
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={submitPaymentNow}
                          onChange={(e) => setSubmitPaymentNow(e.target.checked)}
                          className="rounded text-[#065F46]"
                        />
                        Submit payment proof now
                      </label>
                    </div>

                    {submitPaymentNow && platformSettings && (
                      <div className="pt-3 border-t border-slate-200 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => setPayMethod('easypaisa')}
                            className={`p-2.5 rounded-lg border text-left ${payMethod === 'easypaisa' ? 'border-[#065F46] bg-white' : 'border-slate-200'}`}
                          >
                            <p className="font-bold">EasyPaisa</p>
                            <p className="text-[11px] text-slate-500">{platformSettings.easypaisaDetails.accountNumber}</p>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPayMethod('jazzcash')}
                            className={`p-2.5 rounded-lg border text-left ${payMethod === 'jazzcash' ? 'border-[#065F46] bg-white' : 'border-slate-200'}`}
                          >
                            <p className="font-bold">JazzCash</p>
                            <p className="text-[11px] text-slate-500">{platformSettings.jazzcashDetails.accountNumber}</p>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPayMethod('bank_transfer')}
                            className={`p-2.5 rounded-lg border text-left ${payMethod === 'bank_transfer' ? 'border-[#065F46] bg-white' : 'border-slate-200'}`}
                          >
                            <p className="font-bold">{platformSettings.bankDetails.bankName}</p>
                            <p className="text-[11px] text-slate-500">{platformSettings.bankDetails.accountNumber}</p>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={transactionId}
                            onChange={(e) => setTransactionId(e.target.value)}
                            placeholder="Transaction ID (TID)"
                            className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                          />
                          <input
                            type="text"
                            value={senderNumber}
                            onChange={(e) => setSenderNumber(e.target.value)}
                            placeholder="Your Sender Account / Mobile"
                            className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                          />
                        </div>

                        {currentUser && isValidShopSlug(sanitizeShopSlug(shopSlug)) ? (
                          <ImageUploader
                            shopId={sanitizeShopSlug(shopSlug)}
                            folder="platform_subscription"
                            images={proofImages}
                            onChange={setProofImages}
                            label="Payment Receipt Screenshot"
                          />
                        ) : (
                          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                            Sign in with Google or create your account in Step 4, or upload your receipt later inside Dashboard -&gt; Subscription.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Wizard Navigation Footer */}
            <div className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Lock className="w-3.5 h-3.5 text-[#065F46]" />
                <span>Isolated tenant storefront &amp; database provisioned automatically.</span>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                {step > 1 && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setError(null);
                      setStep((s) => Math.max(1, s - 1));
                    }}
                    className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    {t('common.back')}
                  </button>
                )}

                {step < 7 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="px-6 py-2.5 bg-[#065F46] hover:bg-emerald-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    {t('common.continueBtn')}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting || !slugStatus.available}
                    className="w-full sm:w-auto px-7 py-3 bg-[#065F46] hover:bg-emerald-900 disabled:opacity-50 text-white rounded-xl text-sm font-bold transition flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {t('onboarding.provisioning')}
                      </>
                    ) : (
                      <>
                        {t('onboarding.launchStore')}
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
            </form>
            </div>
          )}
        </div>

        <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 px-1">
          <span>&copy; {new Date().getFullYear()} {BRAND.name}. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link to="/privacy-policy" className="hover:text-[#065F46]">Privacy Policy</Link>
            <Link to="/terms-and-conditions" className="hover:text-[#065F46]">Terms &amp; Conditions</Link>
            <Link to="/contact" className="hover:text-[#065F46]">Help</Link>
            {draftRestored && (
              <button
                type="button"
                onClick={() => {
                  try { localStorage.removeItem(DRAFT_STORAGE_KEY); } catch {}
                  setDraftRestored(false);
                }}
                className="text-slate-400 hover:text-slate-700 underline"
              >
                Clear saved draft
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
};
