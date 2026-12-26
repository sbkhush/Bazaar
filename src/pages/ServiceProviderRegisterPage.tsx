import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { auth } from '../firebase/config';
import {
  logFirebasePermissionDiagnostic,
  OperationType,
} from '../firebase/errorHandler';
import {
  ALL_PAKISTAN_LOCATION_NODES,
  ALL_PAKISTAN_PROVINCES,
} from '../data/pakistanHierarchy';
import type {
  HomeServiceAreaEntry,
  HomeServiceCategory,
  ServiceProviderEntityType,
} from '../types/homeServices';
import {
  DEFAULT_HOME_SERVICE_CATEGORIES,
  HOME_SERVICE_WEEKDAYS,
  isValidPakistanMobile,
  slugifyServiceValue,
} from '../utils/homeServicesDomain';
import { formatCnicInput, isValidCnic } from '../utils/cnic';
import {
  checkSlugAvailability,
  getSubscriptionPlans,
  registerNewShop,
} from '../services/platformService';
import {
  createOrUpdateServiceProviderProfile,
  listHomeServiceCategories,
  saveHomeServiceSettings,
} from '../services/homeServicesService';
import {
  clearStoredReferralContext,
  getReferralCodeOwner,
  getStoredReferralContext,
} from '../services/salesService';
import { trackSignUp } from '../utils/analytics';
import { BillingCycle } from '../types';
import { BrandLogo } from '../components/common/BrandLogo';
import { mapDirectorySubcategoryToHomeServiceCategoryId } from '../config/directoryCategories';

export interface ServiceProviderRegisterPageProps {
  embedded?: boolean;
  initialReferralCode?: string;
  initialLeadId?: string;
  initialPlanId?: string;
  initialBillingCycle?: BillingCycle;
  initialMainCategoryId?: string;
  initialSubcategoryId?: string;
}

export const ServiceProviderRegisterPage: React.FC<ServiceProviderRegisterPageProps> = ({
  embedded = false,
  initialReferralCode = '',
  initialLeadId = '',
  initialPlanId,
  initialBillingCycle = 'monthly',
  initialMainCategoryId,
  initialSubcategoryId,
}) => {
  const { currentUser, loginWithGoogle, refreshMemberships, setActiveShopId } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<HomeServiceCategory[]>(
    DEFAULT_HOME_SERVICE_CATEGORIES
  );
  const [businessName, setBusinessName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugStatus, setSlugStatus] = useState<'idle' | 'checking' | 'ok' | 'taken'>('idle');
  const [slugMsg, setSlugMsg] = useState('');

  const [ownerName, setOwnerName] = useState(currentUser?.displayName || '');
  const [ownerEmail, setOwnerEmail] = useState(currentUser?.email || '');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [cnic, setCnic] = useState('');
  const [password, setPassword] = useState('');

  const [entityType, setEntityType] = useState<ServiceProviderEntityType>('individual');
  const [primaryCategoryId, setPrimaryCategoryId] = useState(() =>
    initialSubcategoryId
      ? mapDirectorySubcategoryToHomeServiceCategoryId(initialSubcategoryId)
      : 'plumber'
  );
  const [extraCategoryIds, setExtraCategoryIds] = useState<string[]>([]);
  const [province, setProvince] = useState('Punjab');
  const [city, setCity] = useState('Lahore');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [coverageText, setCoverageText] = useState('');
  const [yearsExperience, setYearsExperience] = useState('2');
  const [workingDays, setWorkingDays] = useState<string[]>([
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
  ]);
  const [workingHours, setWorkingHours] = useState('09:00 AM - 08:00 PM');
  const [emergencyAvailable, setEmergencyAvailable] = useState(false);
  const [description, setDescription] = useState('');

  const [referralCode, setReferralCode] = useState(
    () => (initialReferralCode || getStoredReferralContext().code || '').trim().toUpperCase()
  );
  const [referralOwnerName, setReferralOwnerName] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { registerWithEmail } = useAuth();

  useEffect(() => {
    const code = referralCode.trim().toUpperCase();
    if (!code || code.length < 4) {
      setReferralOwnerName(null);
      return;
    }
    const timer = setTimeout(async () => {
      const owner = await getReferralCodeOwner(code).catch(() => null);
      setReferralOwnerName(owner && owner.accountStatus === 'active' ? owner.salesmanName : null);
    }, 300);
    return () => clearTimeout(timer);
  }, [referralCode]);

  useEffect(() => {
    listHomeServiceCategories(false)
      .then((cats) => setCategories(cats))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (initialSubcategoryId) {
      setPrimaryCategoryId(mapDirectorySubcategoryToHomeServiceCategoryId(initialSubcategoryId));
    }
  }, [initialSubcategoryId]);

  useEffect(() => {
    if (currentUser) {
      if (!ownerName) setOwnerName(currentUser.displayName || '');
      if (!ownerEmail) setOwnerEmail(currentUser.email || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  const cityOptions = useMemo(() => {
    const names = new Set<string>();
    for (const node of ALL_PAKISTAN_LOCATION_NODES) {
      if (
        node.provinceName === province &&
        (node.level === 'city' || node.level === 'district' || node.level === 'town')
      ) {
        names.add(node.nameEn);
      }
    }
    return Array.from(names).sort();
  }, [province]);

  useEffect(() => {
    if (!businessName || slug) return;
    setSlug(slugifyServiceValue(businessName));
  }, [businessName, slug]);

  useEffect(() => {
    const clean = slugifyServiceValue(slug);
    if (!clean || clean.length < 3) {
      setSlugStatus('idle');
      setSlugMsg('');
      return;
    }
    let active = true;
    const t = setTimeout(async () => {
      setSlugStatus('checking');
      try {
        const res = await checkSlugAvailability(clean);
        if (!active) return;
        setSlugStatus(res.available ? 'ok' : 'taken');
        setSlugMsg(res.available ? 'Available' : res.reason || 'Already taken');
      } catch {
        if (active) setSlugStatus('idle');
      }
    }, 350);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [slug]);

  const toggleDay = (day: string) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const toggleExtraCategory = (id: string) => {
    if (id === primaryCategoryId) return;
    setExtraCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanSlug = slugifyServiceValue(slug);
    if (!businessName.trim() || cleanSlug.length < 3) {
      setError('Enter a business/provider name and a valid URL slug (at least 3 characters).');
      return;
    }
    if (!isValidPakistanMobile(ownerPhone)) {
      setError('Enter a valid Pakistani mobile number (e.g. 03001234567).');
      return;
    }
    if (!isValidCnic(cnic).valid) {
      setError('Enter a valid 13-digit Pakistani CNIC.');
      return;
    }
    if (!description.trim() || description.trim().length < 15) {
      setError('Please write a short description of your services (at least 15 characters).');
      return;
    }
    if (!currentUser && (!ownerEmail.trim() || password.length < 6)) {
      setError('Sign in with Google or provide an email and password (min 6 characters).');
      return;
    }

    setSubmitting(true);
    let step = 'auth';
    let createdShopId = cleanSlug;
    try {
      let uid = auth.currentUser?.uid || '';
      let email = auth.currentUser?.email || ownerEmail.trim();
      if (!uid) {
        await registerWithEmail(ownerName.trim(), ownerEmail.trim(), password, ownerPhone.trim());
        uid = auth.currentUser?.uid || '';
        email = auth.currentUser?.email || ownerEmail.trim();
        if (!uid) {
          throw new Error('Account created, but session could not be verified. Please sign in and retry.');
        }
      }

      step = 'load_plans';
      const plans = await getSubscriptionPlans();
      const chosenPlan =
        (initialPlanId ? plans.find((p) => p.id === initialPlanId) : undefined) ||
        plans.find((p) => p.monthlyPrice === 0 || p.id.includes('free')) ||
        plans[0];
      if (!chosenPlan) {
        throw new Error('Could not load starter subscription plan. Please try again.');
      }

      const primaryCat =
        categories.find((c) => c.id === primaryCategoryId) || categories[0];
      const allCatIds = Array.from(new Set([primaryCat.id, ...extraCategoryIds]));
      const allCatNames = allCatIds
        .map((id) => categories.find((c) => c.id === id)?.name || id)
        .filter(Boolean);

      const cleanRef = referralCode.trim().toUpperCase();
      let referralSource: 'referral_link' | 'qr_scan' | 'manual_assisted' | 'code_entry' = 'code_entry';
      let referralCapturedAt: string | undefined;
      const storedCtx = getStoredReferralContext();
      if (!storedCtx.expired && storedCtx.code && storedCtx.code === cleanRef) {
        referralSource = storedCtx.source;
        referralCapturedAt = storedCtx.capturedAt;
      } else if (initialLeadId) {
        referralSource = 'manual_assisted';
      }

      step = 'register_shop';
      const shop = await registerNewShop({
        ownerId: uid,
        ownerName: ownerName.trim(),
        ownerEmail: email,
        ownerPhone: ownerPhone.trim(),
        cnic,
        shopName: businessName.trim(),
        shopSlug: cleanSlug,
        businessType: 'home_services',
        mainCategoryId: initialMainCategoryId || 'home_professional_services',
        subcategoryId: initialSubcategoryId || primaryCat.id,
        city: city.trim(),
        province,
        address: address.trim() || `${area.trim() || city.trim()}, ${province}`,
        planId: chosenPlan.id,
        billingCycle: initialBillingCycle,
        referralCode: cleanRef || undefined,
        referralSource: cleanRef ? referralSource : undefined,
        referralCapturedAt,
        leadId: initialLeadId || undefined,
      });
      createdShopId = shop.id;

      const coverageAreas: HomeServiceAreaEntry[] = coverageText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 20)
        .map((label, idx) => ({
          id: `area_${idx}_${slugifyServiceValue(label) || idx}`,
          province,
          city,
          area: label,
          label: `${label}, ${city}`,
          isActive: true,
        }));

      step = 'create_service_provider';
      await createOrUpdateServiceProviderProfile(
        shop.id,
        {
          slug: shop.slug,
          businessName: businessName.trim(),
          ownerName: ownerName.trim(),
          description: description.trim(),
          primaryCategoryId: primaryCat.id,
          primaryCategoryName: primaryCat.name,
          categoryIds: allCatIds,
          categoryNames: allCatNames,
          businessEntityType: entityType,
          province,
          city,
          area: area.trim() || undefined,
          address: address.trim() || undefined,
          coverageAreas,
          yearsExperience: Math.max(0, Number(yearsExperience) || 0),
          workingDays: workingDays.length > 0 ? workingDays : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          workingHours: workingHours.trim() || '09:00 AM - 08:00 PM',
          emergencyAvailable,
          publicPhone: ownerPhone.trim(),
          whatsappNumber: (whatsappNumber || ownerPhone).trim(),
          isActive: true,
          branding: {
            primaryColor: '#0f766e',
            accentColor: '#0284c7',
            layout: 'modern',
          },
        },
        true
      );

      step = 'save_service_settings';
      await saveHomeServiceSettings(shop.id, {
        workingDays: workingDays.length > 0 ? workingDays : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        workingHours: workingHours.trim() || '09:00 AM - 08:00 PM',
        emergencyAvailable,
        coverageAreas,
        whatsappContactNumber: (whatsappNumber || ownerPhone).trim(),
      });

      clearStoredReferralContext();
      trackSignUp({
        method: auth.currentUser?.providerData?.some((p) => p.providerId === 'google.com')
          ? 'google'
          : 'email',
        businessType: 'home_services',
        planId: chosenPlan.id,
      });

      step = 'refresh_memberships';
      await refreshMemberships({
        expectedShopId: shop.id,
        uidOverride: uid,
        fallbackShop: shop,
      });
      setActiveShopId(shop.id, uid);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      const collectionPath =
        step === 'create_service_provider'
          ? `serviceProviders/${createdShopId}`
          : step === 'save_service_settings'
            ? `shops/${createdShopId}/serviceSettings/general`
            : step === 'load_plans'
              ? 'platform_plans'
              : step === 'refresh_memberships'
                ? `users/${auth.currentUser?.uid || 'unknown'}/shopMemberships/${createdShopId}`
                : `shops/${createdShopId}`;
      const diag = logFirebasePermissionDiagnostic({
        error: err,
        collectionPath,
        operationType:
          step === 'load_plans' || step === 'refresh_memberships'
            ? OperationType.LIST
            : OperationType.CREATE,
        step,
        uid: auth.currentUser?.uid || null,
        businessId: createdShopId,
        businessType: 'home_services',
      });
      const baseMsg = err?.message || 'Registration failed. Please check all fields and try again.';
      const showCodeSuffix =
        diag.errorCode && diag.errorCode !== 'unknown' && !baseMsg.includes('[step:');
      setError(showCodeSuffix ? `${baseMsg} [step: ${diag.step}, code: ${diag.errorCode}]` : baseMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const formBody = (
    <div className={embedded ? 'space-y-5' : 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8'}>
      <div className="flex items-center gap-2 text-xs font-semibold text-teal-700">
        <Wrench className="h-4 w-4" />
        SB Khush Services Provider Onboarding
      </div>
      <h2 className={`${embedded ? 'text-lg' : 'text-2xl'} mt-1.5 font-bold text-slate-900`}>
        Register Your Service Business in Pakistan
      </h2>
      <p className="mt-1 text-xs sm:text-sm text-slate-600">
        Get your own branded booking page, service catalog, calendar, quotations, technician dispatch, and manual payment verification. Profiles go live publicly after Super Admin verification.
      </p>

      {!embedded && !currentUser && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs text-slate-700">
            <p className="font-bold text-slate-900">Fast start with Google</p>
            <p>Or enter your email &amp; password in the form below.</p>
          </div>
          <button
            type="button"
            onClick={() => loginWithGoogle().catch((e) => setError(e?.message))}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 shadow-sm hover:bg-slate-100"
          >
            Continue with Google
          </button>
        </div>
      )}

          {error && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Business / Provider Name *
                </label>
                <input
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Ali Cool AC & Electrical"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Public Storefront URL Slug *
                </label>
                <input
                  required
                  value={slug}
                  onChange={(e) => setSlug(slugifyServiceValue(e.target.value))}
                  placeholder="ali-cool-ac"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
                />
                <div className="mt-1 text-[11px]">
                  <span className="text-slate-500">/service-provider/{slug || 'your-slug'} · </span>
                  {slugStatus === 'checking' && <span className="text-slate-500">Checking...</span>}
                  {slugStatus === 'ok' && <span className="font-semibold text-emerald-700">Available</span>}
                  {slugStatus === 'taken' && <span className="font-semibold text-rose-600">{slugMsg}</span>}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Primary Category *
                </label>
                <select
                  value={primaryCategoryId}
                  onChange={(e) => setPrimaryCategoryId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Provider Type *</label>
                <select
                  value={entityType}
                  onChange={(e) => setEntityType(e.target.value as ServiceProviderEntityType)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                >
                  <option value="individual">Individual / Technician</option>
                  <option value="team">Small Team</option>
                  <option value="company">Company</option>
                  <option value="agency">Agency</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Years Experience
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={yearsExperience}
                  onChange={(e) => setYearsExperience(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Additional Categories (optional)
              </label>
              <div className="mt-1.5 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-slate-200 p-2.5">
                {categories
                  .filter((c) => c.id !== primaryCategoryId)
                  .map((c) => {
                    const selected = extraCategoryIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleExtraCategory(c.id)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                          selected
                            ? 'bg-teal-700 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {c.name}
                      </button>
                    );
                  })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Province *</label>
                <select
                  value={province}
                  onChange={(e) => {
                    setProvince(e.target.value);
                    setCity('');
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                >
                  {ALL_PAKISTAN_PROVINCES.map((p) => (
                    <option key={p.slug} value={p.nameEn}>
                      {p.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">City / Town *</label>
                <input
                  list="pk-hs-cities"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Enter or pick city"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
                <datalist id="pk-hs-cities">
                  {cityOptions.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Main Area</label>
                <input
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Gulberg III"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Coverage Areas (comma-separated)
                </label>
                <input
                  value={coverageText}
                  onChange={(e) => setCoverageText(e.target.value)}
                  placeholder="DHA, Model Town, Johar Town, Bahria"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Business Address</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Office / workshop address"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Working Days</label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {HOME_SERVICE_WEEKDAYS.map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                        workingDays.includes(day)
                          ? 'bg-teal-700 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Working Hours</label>
                <input
                  value={workingHours}
                  onChange={(e) => setWorkingHours(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
                <label className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={emergencyAvailable}
                    onChange={(e) => setEmergencyAvailable(e.target.checked)}
                  />
                  Accept emergency / urgent service requests
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Service Description *
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell customers about your specialties, guarantees, brands serviced, and response time..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>

            <div className="border-t border-slate-200 pt-5">
              <h2 className="text-sm font-bold text-slate-900">Owner &amp; Account Details</h2>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Owner Name *</label>
                  <input
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    CNIC (13 digits, encrypted lock) *
                  </label>
                  <input
                    required
                    value={cnic}
                    onChange={(e) => setCnic(formatCnicInput(e.target.value))}
                    placeholder="35202-1234567-1"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Mobile Number *
                  </label>
                  <input
                    required
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    placeholder="03001234567"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    WhatsApp Number
                  </label>
                  <input
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="Same as mobile if blank"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Email *</label>
                  <input
                    required
                    type="email"
                    disabled={Boolean(currentUser?.email)}
                    value={currentUser?.email || ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm disabled:bg-slate-100"
                  />
                </div>
                {!currentUser && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Password (min 6 chars) *
                    </label>
                    <input
                      required
                      type="password"
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                    />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Sales Representative / Referral Code <span className="font-normal text-slate-400">(Optional)</span>
                  </label>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <input
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                      placeholder="Optional referral code"
                      className="w-full sm:w-64 rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm uppercase"
                    />
                    {referralOwnerName && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Referred by {referralOwnerName}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-teal-50 p-3 text-xs text-teal-900">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <span>
                You will be taken straight to your dashboard after registration. Add your services, manual payment accounts, and technicians anytime. Public listing activates once Super Admin approves verification.
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || slugStatus === 'taken'}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Creating Provider Account...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Launch My Service Dashboard
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
  );

  if (embedded) {
    return formBody;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/services" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-teal-700">
              <ArrowLeft className="h-4 w-4" /> Marketplace
            </Link>
            <BrandLogo className="h-7 w-auto" />
          </div>
          <Link to="/login" className="text-xs font-semibold text-teal-700 hover:underline">
            Already registered? Log in
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        {formBody}
      </main>
    </div>
  );
};

export default ServiceProviderRegisterPage;
