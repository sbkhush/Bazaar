import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, setDoc } from 'firebase/firestore';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, ShoppingBag } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../firebase/config';
import { DEFAULT_SHOP_ID, isValidPakistaniPhone } from '../../data/seedData';
import { CitySelect } from '../common/CitySelect';
import { sanitizeInternalRedirect } from '../../config/registration';
import { clearStoredReferralContext } from '../../services/salesService';
import { stripUndefined } from '../../services/platformService';
import { trackSignUp } from '../../utils/analytics';

interface CustomerOnboardingFormProps {
  redirectPath?: string | null;
  referralCode?: string;
}

export const CustomerOnboardingForm: React.FC<CustomerOnboardingFormProps> = ({
  redirectPath,
  referralCode,
}) => {
  const { currentUser, userProfile, updateProfileDetails } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(
    userProfile?.displayName || currentUser?.displayName || ''
  );
  const [phoneNumber, setPhoneNumber] = useState(userProfile?.phoneNumber || '');
  const [defaultCity, setDefaultCity] = useState('Karachi');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile?.displayName && !displayName) {
      setDisplayName(userProfile.displayName);
    } else if (currentUser?.displayName && !displayName) {
      setDisplayName(currentUser.displayName);
    }
    if (userProfile?.phoneNumber && !phoneNumber) {
      setPhoneNumber(userProfile.phoneNumber);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.uid, userProfile?.displayName, userProfile?.phoneNumber]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!currentUser) {
      setError('Please sign in first to complete your customer profile.');
      return;
    }
    const cleanName = displayName.trim();
    if (!cleanName) {
      setError('Please enter your full name.');
      return;
    }
    if (phoneNumber.trim() && !isValidPakistaniPhone(phoneNumber.trim())) {
      setError('Please enter a valid Pakistani mobile number (e.g. 03001234567) or leave it blank.');
      return;
    }

    setSaving(true);
    try {
      await updateProfileDetails({
        displayName: cleanName,
        phoneNumber: phoneNumber.trim() || undefined,
      });

      const metadataPatch = stripUndefined({
        defaultCity: defaultCity.trim() || undefined,
        referralCode: referralCode?.trim() ? referralCode.trim().toUpperCase() : undefined,
        updatedAt: new Date().toISOString(),
      });
      await setDoc(doc(db, 'users', currentUser.uid), metadataPatch, { merge: true });

      clearStoredReferralContext();
      trackSignUp({
        method: currentUser.providerData?.some((p) => p.providerId === 'google.com')
          ? 'google'
          : 'email',
        businessType: 'customer',
        planId: 'customer',
      });

      const safeTarget = sanitizeInternalRedirect(redirectPath);
      navigate(safeTarget || `/s/${DEFAULT_SHOP_ID}/account`, { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-[#065F46] flex items-center justify-center shrink-0">
          <ShoppingBag className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Complete Your Customer Profile
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track orders, manage saved delivery addresses, wishlist items, and service bookings across SB Khush.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g. Muhammad Ali"
            className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#065F46] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Mobile Number <span className="text-slate-400 font-normal">(Optional)</span>
          </label>
          <input
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="0300 1234567"
            className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#065F46] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Default City <span className="text-slate-400 font-normal">(Optional)</span>
          </label>
          <CitySelect
            value={defaultCity}
            onChange={setDefaultCity}
            placeholder="Select your city..."
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full sm:w-auto px-7 py-3 bg-[#065F46] hover:bg-emerald-900 disabled:opacity-60 text-white rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer"
      >
        {saving ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" /> Saving Profile...
          </>
        ) : (
          <>
            <CheckCircle2 className="w-4 h-4" /> Continue to My Account
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </form>
  );
};
