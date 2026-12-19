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

  const cards: VisualCardConfig[] = [
    {
      key: 'merchant',
      title: 'Sell Products / Run a Shop',
      description:
        merchantMeta?.description ||
        'Launch an online store with counter POS, inventory, khata ledger, and delivery orders.',
      examples: 'Retail, Kiryana, Clothing, Electronics, Pharmacy',
      ctaLabel: 'Start Selling',
      activeClass: 'border-[#065F46] bg-emerald-50/70 ring-1 ring-[#065F46]',
      iconActiveClass: 'bg-[#065F46] text-white',
      iconIdleClass: 'bg-emerald-50 text-[#065F46] group-hover:bg-emerald-100',
      ctaActiveClass: 'text-[#065F46]',
      icon: Store,
      isActive: (s, bt) => s === 'merchant' && bt !== 'real_estate',
      onClick: (sel) => sel('merchant'),
    },
    {
      key: 'service_provider',
      title: 'Offer Services / Get Bookings',
      description:
        serviceMeta?.description ||
        'Get listed on Pakistan’s Services Marketplace with booking calendars and job tracking.',
      examples: 'Plumber, Electrician, AC Tech, Solar, Cleaning',
      ctaLabel: 'Become a Service Provider',
      activeClass: 'border-teal-700 bg-teal-50/70 ring-1 ring-teal-700',
      iconActiveClass: 'bg-teal-700 text-white',
      iconIdleClass: 'bg-teal-50 text-teal-700 group-hover:bg-teal-100',
      ctaActiveClass: 'text-teal-800',
      icon: Wrench,
      isActive: (s) => s === 'service_provider',
      onClick: (sel) => sel('service_provider'),
    },
    {
      key: 'real_estate',
      title: 'Real Estate / Property Business',
      description:
        'Manage agency listings, buyer leads, site visits, and commission deals with marketplace publishing.',
      examples: 'Houses, Plots, Flats, Commercial, Rentals',
      ctaLabel: 'Start Property Business',
      activeClass: 'border-sky-700 bg-sky-50/70 ring-1 ring-sky-700',
      iconActiveClass: 'bg-sky-700 text-white',
      iconIdleClass: 'bg-sky-50 text-sky-700 group-hover:bg-sky-100',
      ctaActiveClass: 'text-sky-800',
      icon: Building2,
      isActive: (s, bt) => s === 'merchant' && bt === 'real_estate',
      onClick: (sel, selRE) => {
        if (selRE) selRE();
        else sel('merchant');
      },
    },
    {
      key: 'restaurant_owner',
      title: 'Restaurant / Food Business',
      description:
        restaurantMeta?.description ||
        'Run QR digital menus, table ordering, kitchen tickets, pickup, and manual payment checkout.',
      examples: 'Restaurants, Cafes, Fast Food, Bakeries',
      ctaLabel: 'Register Restaurant',
      activeClass: 'border-amber-700 bg-amber-50/70 ring-1 ring-amber-700',
      iconActiveClass: 'bg-amber-700 text-white',
      iconIdleClass: 'bg-amber-50 text-amber-700 group-hover:bg-amber-100',
      ctaActiveClass: 'text-amber-800',
      icon: UtensilsCrossed,
      isActive: (s) => s === 'restaurant_owner',
      onClick: (sel) => sel('restaurant_owner'),
    },
    {
      key: 'customer',
      title: 'Shop & Book as a Customer',
      description:
        customerMeta?.description ||
        'Order from SB Khush stores, book local professionals, and track orders from one account.',
      examples: 'Shoppers, Service Bookings, Order Tracking',
      ctaLabel: 'Create Customer Account',
      activeClass: 'border-slate-700 bg-slate-100/80 ring-1 ring-slate-700',
      iconActiveClass: 'bg-slate-800 text-white',
      iconIdleClass: 'bg-slate-100 text-slate-700 group-hover:bg-slate-200',
      ctaActiveClass: 'text-slate-900',
      icon: ShoppingBag,
      isActive: (s) => s === 'customer',
      onClick: (sel) => sel('customer'),
    },
  ];

  return (
    <div className="space-y-3.5">
      <div>
        <h2 className="font-display text-lg font-extrabold text-slate-900">
          How do you want to use SB Khush?
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Pick the workspace that matches your goal. You can sign in once with email or Google and we will load only the fields you need.
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label="How do you want to use SB Khush?"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
      >
        {cards.map((card) => {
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
              className={`group relative text-left p-4 rounded-xl border transition flex flex-col justify-between gap-3 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                active
                  ? card.activeClass
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center transition ${
                      active ? card.iconActiveClass : card.iconIdleClass
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  {active && <CheckCircle2 className={`w-5 h-5 shrink-0 ${card.ctaActiveClass}`} />}
                </div>

                <div className="space-y-1">
                  <p className="text-sm font-extrabold text-slate-900 leading-snug">
                    {card.title}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {card.description}
                  </p>
                  <p className="text-[11px] text-slate-400 pt-0.5">
                    {card.examples}
                  </p>
                </div>
              </div>

              <div
                className={`pt-2.5 border-t flex items-center justify-between text-xs font-semibold ${
                  active
                    ? `border-black/10 ${card.ctaActiveClass}`
                    : 'border-slate-100 text-slate-600 group-hover:text-slate-900'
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
