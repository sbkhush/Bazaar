import React from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ShoppingBag,
  Store,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import { ACCOUNT_TYPE_OPTIONS, AccountType } from '../../config/registration';
import { FEATURE_FLAGS } from '../../config/featureFlags';

interface AccountTypeSelectorProps {
  selected: AccountType;
  selectedBusinessType?: string;
  onSelect: (accountType: AccountType) => void;
  onSelectRealEstate?: () => void;
  disabled?: boolean;
}

interface VisualCardConfig {
  key: string;
  title: string;
  description: string;
  examples: string;
  ctaLabel: string;
  activeClass: string;
  iconActiveClass: string;
  iconIdleClass: string;
  ctaActiveClass: string;
  icon: React.FC<{ className?: string }>;
  isActive: (selected: AccountType, businessType?: string) => boolean;
  onClick: (
    onSelect: (t: AccountType) => void,
    onSelectRealEstate?: () => void
  ) => void;
}

export const AccountTypeSelector: React.FC<AccountTypeSelectorProps> = ({
  selected,
  selectedBusinessType,
  onSelect,
  onSelectRealEstate,
  disabled = false,
}) => {
  const merchantMeta = ACCOUNT_TYPE_OPTIONS.find((o) => o.id === 'merchant');
  const restaurantMeta = ACCOUNT_TYPE_OPTIONS.find((o) => o.id === 'restaurant_owner');
  const serviceMeta = ACCOUNT_TYPE_OPTIONS.find((o) => o.id === 'service_provider');
  const customerMeta = ACCOUNT_TYPE_OPTIONS.find((o) => o.id === 'customer');

  const allCards: VisualCardConfig[] = [
    {
      key: 'merchant',
      title: 'Sell Products / Run a Shop',
      description:
        merchantMeta?.description ||
        'Launch an online store with counter POS, inventory, khata ledger, and delivery orders.',
      examples: 'Retail · Kiryana · Clothing · Electronics · Pharmacy',
      ctaLabel: 'Start Selling',
      activeClass:
        'border-[#0B6B54] dark:border-[#18B88C] bg-[#0B6B54]/6 dark:bg-[#149B78]/12 ring-1 ring-[#0B6B54] dark:ring-[#18B88C]',
      iconActiveClass: 'bg-[#0B6B54] dark:bg-[#149B78] text-white',
      iconIdleClass:
        'bg-[#EFE8DC] dark:bg-[#191F27] text-[#0B6B54] dark:text-[#18B88C] group-hover:bg-[#0B6B54]/12',
      ctaActiveClass: 'text-[#0B6B54] dark:text-[#18B88C]',
      icon: Store,
      isActive: (s, bt) => s === 'merchant' && bt !== 'real_estate',
      onClick: (sel) => sel('merchant'),
    },
    {
      key: 'restaurant_owner',
      title: 'Restaurant / Food Business',
      description:
        restaurantMeta?.description ||
        'Run QR digital menus, table ordering, kitchen tickets, pickup, and manual payment checkout.',
      examples: 'Restaurants · Cafes · Fast Food · Bakeries',
      ctaLabel: 'Register Restaurant',
      activeClass:
        'border-[#A0522D] dark:border-[#D17A4A] bg-[#A0522D]/7 dark:bg-[#D17A4A]/12 ring-1 ring-[#A0522D] dark:ring-[#D17A4A]',
      iconActiveClass: 'bg-[#A0522D] dark:bg-[#D17A4A] text-white',
      iconIdleClass:
        'bg-[#EFE8DC] dark:bg-[#191F27] text-[#A0522D] dark:text-[#D17A4A] group-hover:bg-[#A0522D]/12',
      ctaActiveClass: 'text-[#A0522D] dark:text-[#D17A4A]',
      icon: UtensilsCrossed,
      isActive: (s) => s === 'restaurant_owner',
      onClick: (sel) => sel('restaurant_owner'),
    },
    {
      key: 'service_provider',
      title: 'Offer Services / Get Bookings',
      description:
        serviceMeta?.description ||
        'Get listed on Pakistan’s Services Marketplace with booking calendars and job tracking.',
      examples: 'Plumber · Electrician · AC Tech · Solar · Cleaning',
      ctaLabel: 'Become a Service Provider',
      activeClass:
        'border-[#0E7490] dark:border-[#22B3C8] bg-[#0E7490]/7 dark:bg-[#22B3C8]/12 ring-1 ring-[#0E7490] dark:ring-[#22B3C8]',
      iconActiveClass: 'bg-[#0E7490] dark:bg-[#1CA2B8] text-white',
      iconIdleClass:
        'bg-[#EFE8DC] dark:bg-[#191F27] text-[#0E7490] dark:text-[#22B3C8] group-hover:bg-[#0E7490]/12',
      ctaActiveClass: 'text-[#0E7490] dark:text-[#22B3C8]',
      icon: Wrench,
      isActive: (s) => s === 'service_provider',
      onClick: (sel) => sel('service_provider'),
    },
    ...(FEATURE_FLAGS.REAL_ESTATE_ENABLED
      ? [
          {
            key: 'real_estate',
            title: 'Real Estate / Property Business',
            description:
              'Manage agency listings, buyer leads, site visits, and commission deals with marketplace publishing.',
            examples: 'Houses · Plots · Flats · Commercial · Rentals',
            ctaLabel: 'Start Property Business',
            activeClass:
              'border-[#9A793E] dark:border-[#C9A76A] bg-[#9A793E]/8 dark:bg-[#C9A76A]/12 ring-1 ring-[#9A793E] dark:ring-[#C9A76A]',
            iconActiveClass: 'bg-[#9A793E] dark:bg-[#C9A76A] text-white dark:text-[#0B0D10]',
            iconIdleClass:
              'bg-[#EFE8DC] dark:bg-[#191F27] text-[#9A793E] dark:text-[#C9A76A]',
            ctaActiveClass: 'text-[#9A793E] dark:text-[#C9A76A]',
            icon: Building2,
            isActive: (s: AccountType, bt?: string) => s === 'merchant' && bt === 'real_estate',
            onClick: (sel: (t: AccountType) => void, selRE?: () => void) => {
              if (selRE) selRE();
              else sel('merchant');
            },
          },
        ]
      : []),
    {
      key: 'customer',
      title: 'Shop & Book as a Customer',
      description:
        customerMeta?.description ||
        'Order from SB Khush stores, book local professionals, and track orders from one account.',
      examples: 'Shoppers · Service Bookings · Order Tracking',
      ctaLabel: 'Create Customer Account',
      activeClass:
        'border-[#111317] dark:border-[#C9A76A] bg-[#EFE8DC]/70 dark:bg-[#191F27] ring-1 ring-[#111317] dark:ring-[#C9A76A]',
      iconActiveClass: 'bg-[#111317] dark:bg-[#C9A76A] text-[#F4EFE6] dark:text-[#0B0D10]',
      iconIdleClass:
        'bg-[#EFE8DC] dark:bg-[#191F27] text-[#3A3F47] dark:text-[#D4CEC2] group-hover:bg-[#DFD7C8]',
      ctaActiveClass: 'text-[#111317] dark:text-[#C9A76A]',
      icon: ShoppingBag,
      isActive: (s) => s === 'customer',
      onClick: (sel) => sel('customer'),
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-bold text-[#111317] dark:text-[#F4EFE6]">
          How do you want to use SB Khush?
        </h2>
        <p className="text-xs text-[#545861] dark:text-[#A3A8B2] mt-1">
          Pick the workspace that matches your business. Sign in once with email or Google and only relevant onboarding fields will load.
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label="How do you want to use SB Khush?"
        className={`grid grid-cols-1 sm:grid-cols-2 ${allCards.length === 4 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'} gap-3.5`}
      >
        {allCards.map((card) => {
          const Icon = card.icon;
          const active = card.isActive(selected, selectedBusinessType);
          return (
            <button
              key={card.key}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => card.onClick(onSelect, onSelectRealEstate)}
              className={`group relative text-left p-5 rounded-xl border transition-colors flex flex-col justify-between gap-3.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                active
                  ? card.activeClass
                  : 'border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] hover:border-[#B89452] dark:hover:border-[#C9A76A]/70'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
                      active ? card.iconActiveClass : card.iconIdleClass
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  {active && <CheckCircle2 className={`w-5 h-5 shrink-0 ${card.ctaActiveClass}`} />}
                </div>

                <div className="space-y-1">
                  <p className="font-display text-sm font-bold text-[#111317] dark:text-[#F4EFE6] leading-snug">
                    {card.title}
                  </p>
                  <p className="text-xs text-[#545861] dark:text-[#A3A8B2] leading-relaxed">
                    {card.description}
                  </p>
                  <p className="text-[11px] text-[#7A7E87] dark:text-[#848B98] pt-0.5">
                    {card.examples}
                  </p>
                </div>
              </div>

              <div
                className={`pt-3 border-t flex items-center justify-between text-xs font-semibold ${
                  active
                    ? `border-black/10 dark:border-white/10 ${card.ctaActiveClass}`
                    : 'border-[#DFD7C8]/80 dark:border-[#252C36] text-[#3A3F47] dark:text-[#D4CEC2] group-hover:text-[#111317] dark:group-hover:text-[#F4EFE6]'
                }`}
              >
                <span>{card.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
