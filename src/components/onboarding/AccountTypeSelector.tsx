import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Car,
  CheckCircle2,
  Cpu,
  HeartPulse,
  ShoppingBag,
  Store,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import { AccountType } from '../../config/registration';
import { FEATURE_FLAGS } from '../../config/featureFlags';
import {
  DEFAULT_DIRECTORY_CATEGORIES,
  resolveBusinessTypeForDirectorySubcategory,
} from '../../config/directoryCategories';
import type { DirectoryCategoryConfig, DirectoryParentCategoryId } from '../../types/directory';
import type { BusinessType } from '../../types';

interface AccountTypeSelectorProps {
  selected: AccountType;
  selectedBusinessType?: string;
  selectedMainCategoryId?: string;
  selectedSubcategoryId?: string;
  onSelect: (accountType: AccountType) => void;
  onSelectRealEstate?: () => void;
  onSelectBusinessSubcategory?: (payload: {
    mainCategoryId: DirectoryParentCategoryId;
    subcategoryId: string;
    businessType: BusinessType;
    accountType: AccountType;
  }) => void;
  disabled?: boolean;
}

const PARENT_ICONS: Record<DirectoryCategoryConfig['iconKey'], React.FC<{ className?: string }>> = {
  shopping_bag: ShoppingBag,
  utensils: UtensilsCrossed,
  wrench: Wrench,
  car: Car,
  building: Building2,
  heart_pulse: HeartPulse,
  cpu: Cpu,
  briefcase: Briefcase,
};

function resolveAccountTypeFromBusinessType(businessType: BusinessType): AccountType {
  if (businessType === 'restaurant') return 'restaurant_owner';
  if (businessType === 'home_services') return 'service_provider';
  return 'merchant';
}

function getDashboardPreviewLabel(businessType: BusinessType): string {
  switch (businessType) {
    case 'clinic':
      return 'Clinic Management';
    case 'gym':
      return 'Gym Management';
    case 'barber_shop':
      return 'Barber & Appointments';
    case 'carwash':
      return 'Car Wash Queue & Jobs';
    case 'car_dealer':
      return 'Vehicle Showroom Dashboard';
    case 'milk_shop':
      return 'Dairy & Deliveries';
    case 'wholesaler':
    case 'distributor':
      return 'Wholesale B2B Dashboard';
    case 'micro_vendor':
      return 'Quick Cash & Udhaar';
    case 'home_seller':
      return 'Catalog & WhatsApp Orders';
    case 'repair_service':
    case 'mobile_repair':
    case 'service_provider':
      return 'Service & Repair Jobs';
    case 'restaurant':
      return 'QR Menu & Restaurant POS';
    case 'home_services':
      return 'Service Booking Profile';
    case 'real_estate':
      return 'Property Listings';
    default:
      return 'Store & POS Dashboard';
  }
}

export const AccountTypeSelector: React.FC<AccountTypeSelectorProps> = ({
  selected,
  selectedBusinessType,
  selectedMainCategoryId,
  selectedSubcategoryId,
  onSelect,
  onSelectRealEstate,
  onSelectBusinessSubcategory,
  disabled = false,
}) => {
  const isBusinessSelected = selected !== 'customer';

  const visibleCategories = useMemo(
    () =>
      DEFAULT_DIRECTORY_CATEGORIES.filter((cat) => {
        if (!cat.isActive) return false;
        if (cat.id === 'property_real_estate' && !FEATURE_FLAGS.REAL_ESTATE_ENABLED) return false;
        return true;
      }),
    []
  );

  const [activeParentId, setActiveParentId] = useState<string>(() => {
    if (selectedMainCategoryId && visibleCategories.some((c) => c.id === selectedMainCategoryId)) {
      return selectedMainCategoryId;
    }
    if (selected === 'restaurant_owner') return 'food_restaurants';
    if (selected === 'service_provider') return 'home_professional_services';
    if (selectedBusinessType === 'real_estate' && FEATURE_FLAGS.REAL_ESTATE_ENABLED) {
      return 'property_real_estate';
    }
    return 'retail_shopping';
  });

  const activeParent =
    visibleCategories.find((c) => c.id === activeParentId) || visibleCategories[0];

  const handleChooseBusinessOwner = () => {
    if (selected === 'customer') {
      onSelect('merchant');
    }
  };

  const handleSelectSubcategory = (
    parent: DirectoryCategoryConfig,
    subcategoryId: string
  ) => {
    const resolvedType = resolveBusinessTypeForDirectorySubcategory(
      subcategoryId,
      visibleCategories
    );
    const resolvedAccountType = resolveAccountTypeFromBusinessType(resolvedType);

    if (onSelectBusinessSubcategory) {
      onSelectBusinessSubcategory({
        mainCategoryId: parent.id as DirectoryParentCategoryId,
        subcategoryId,
        businessType: resolvedType,
        accountType: resolvedAccountType,
      });
      return;
    }

    if (resolvedType === 'real_estate' && onSelectRealEstate) {
      onSelectRealEstate();
      return;
    }
    onSelect(resolvedAccountType);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-lg font-bold text-[#0B1412] dark:text-[#F3E9D7]">
          How do you want to join SB Khush?
        </h2>
        <p className="text-xs text-[#545861] dark:text-[#A3A8B2] mt-1">
          Choose Customer or Business Owner. One shared login works for both—only the fields relevant to your selection will appear.
        </p>
      </div>

      {/* Two Clear Top-Level Entry Points */}
      <div
        role="radiogroup"
        aria-label="Choose account type"
        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
      >
        {/* A. Customer Account */}
        <button
          type="button"
          role="radio"
          aria-checked={selected === 'customer'}
          disabled={disabled}
          onClick={() => onSelect('customer')}
          className={`group text-left p-5 rounded-xl border transition-colors flex flex-col justify-between gap-4 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
            selected === 'customer'
              ? 'border-[#0B1412] dark:border-[#C9A24D] bg-[#F3E9D7]/60 dark:bg-[#192420] ring-1 ring-[#0B1412] dark:ring-[#C9A24D]'
              : 'border-[#DFD7C8] dark:border-[#243430] bg-[#FFFDFA] dark:bg-[#111C19] hover:border-[#C9A24D]'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div
                className={`w-11 h-11 rounded-lg flex items-center justify-center transition-colors ${
                  selected === 'customer'
                    ? 'bg-[#0B1412] dark:bg-[#C9A24D] text-[#F3E9D7] dark:text-[#0B1412]'
                    : 'bg-[#F3E9D7] dark:bg-[#1B2A26] text-[#0B1412] dark:text-[#C9A24D]'
                }`}
              >
                <ShoppingBag className="w-5 h-5" />
              </div>
              {selected === 'customer' && (
                <CheckCircle2 className="w-5 h-5 text-[#0B1412] dark:text-[#C9A24D] shrink-0" />
              )}
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C6D2B] dark:text-[#C9A24D]">
                Option A
              </p>
              <p className="font-display text-base font-bold text-[#0B1412] dark:text-[#F3E9D7] mt-0.5">
                Customer Account
              </p>
              <p className="text-xs text-[#545861] dark:text-[#A3A8B2] mt-1 leading-relaxed">
                Browse Pakistan’s unified business directory, contact verified businesses, place orders, and book local services.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-[#DFD7C8]/80 dark:border-[#243430] flex items-center justify-between text-xs font-semibold text-[#0B1412] dark:text-[#F3E9D7]">
            <span>Continue as Customer</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

        {/* B. Business Owner Account */}
        <button
          type="button"
          role="radio"
          aria-checked={isBusinessSelected}
          disabled={disabled}
          onClick={handleChooseBusinessOwner}
          className={`group text-left p-5 rounded-xl border transition-colors flex flex-col justify-between gap-4 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
            isBusinessSelected
              ? 'border-[#00A889] dark:border-[#00A889] bg-[#00A889]/8 dark:bg-[#00A889]/12 ring-1 ring-[#00A889]'
              : 'border-[#DFD7C8] dark:border-[#243430] bg-[#FFFDFA] dark:bg-[#111C19] hover:border-[#00A889]'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div
                className={`w-11 h-11 rounded-lg flex items-center justify-center transition-colors ${
                  isBusinessSelected
                    ? 'bg-[#00A889] text-[#0B1412]'
                    : 'bg-[#F3E9D7] dark:bg-[#1B2A26] text-[#007B64] dark:text-[#00A889]'
                }`}
              >
                <Store className="w-5 h-5" />
              </div>
              {isBusinessSelected && (
                <CheckCircle2 className="w-5 h-5 text-[#007B64] dark:text-[#00A889] shrink-0" />
              )}
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#007B64] dark:text-[#00A889]">
                Option B
              </p>
              <p className="font-display text-base font-bold text-[#0B1412] dark:text-[#F3E9D7] mt-0.5">
                Business Owner Account
              </p>
              <p className="text-xs text-[#545861] dark:text-[#A3A8B2] mt-1 leading-relaxed">
                List your shop, restaurant, workshop, clinic, or service business in the SB Khush directory and unlock your dedicated dashboard.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-[#DFD7C8]/80 dark:border-[#243430] flex items-center justify-between text-xs font-semibold text-[#007B64] dark:text-[#00A889]">
            <span>Choose Category &amp; Business Type</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>
      </div>

      {/* Unified Business Category -> Subcategory Selector */}
      {isBusinessSelected && (
        <div className="rounded-xl border border-[#DFD7C8] dark:border-[#243430] bg-[#FAF6EE] dark:bg-[#0D1715] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0B1412] dark:text-[#F3E9D7]">
                1. Select Main Category
              </h3>
              <p className="text-[11px] text-[#545861] dark:text-[#A3A8B2] mt-0.5">
                Then pick the exact subcategory or business type that describes your business.
              </p>
            </div>
            {selectedSubcategoryId && (
              <span className="text-[11px] font-semibold text-[#007B64] dark:text-[#00A889]">
                Selected: {activeParent.name}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {visibleCategories.map((cat) => {
              const Icon = PARENT_ICONS[cat.iconKey] || Briefcase;
              const isParentActive = cat.id === activeParent.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => setActiveParentId(cat.id)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition cursor-pointer ${
                    isParentActive
                      ? 'border-[#0B1412] dark:border-[#C9A24D] bg-[#0B1412] dark:bg-[#C9A24D] text-[#F3E9D7] dark:text-[#0B1412]'
                      : 'border-[#DFD7C8] dark:border-[#243430] bg-white dark:bg-[#111C19] text-[#0B1412] dark:text-[#F3E9D7] hover:border-[#C9A24D]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{cat.name}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#DFD7C8]/80 dark:border-[#243430] space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#0B1412] dark:text-[#F3E9D7]">
              2. Select Subcategory / Business Type ({activeParent.name})
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {activeParent.subcategories
                .filter((sub) => sub.isActive)
                .map((sub) => {
                  const subType = resolveBusinessTypeForDirectorySubcategory(
                    sub.id,
                    visibleCategories
                  );
                  const isSubSelected =
                    selectedSubcategoryId === sub.id ||
                    (!selectedSubcategoryId &&
                      selectedBusinessType &&
                      sub.businessTypes?.includes(selectedBusinessType as BusinessType));

                  return (
                    <button
                      key={sub.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleSelectSubcategory(activeParent, sub.id)}
                      className={`text-left rounded-lg border p-3 transition cursor-pointer ${
                        isSubSelected
                          ? 'border-[#00A889] bg-[#00A889]/10 ring-1 ring-[#00A889]'
                          : 'border-[#DFD7C8] dark:border-[#243430] bg-white dark:bg-[#111C19] hover:border-[#00A889]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-[#0B1412] dark:text-[#F3E9D7]">
                          {sub.name}
                        </span>
                        {isSubSelected && (
                          <CheckCircle2 className="w-4 h-4 text-[#007B64] dark:text-[#00A889] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#545861] dark:text-[#A3A8B2] mt-1 line-clamp-2">
                        {sub.description}
                      </p>
                      <p className="text-[10px] font-medium uppercase tracking-wider text-[#8C6D2B] dark:text-[#C9A24D] mt-2">
                        {getDashboardPreviewLabel(subType)}
                      </p>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
