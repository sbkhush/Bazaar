import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Boxes,
  Car,
  Cpu,
  CreditCard,
  Droplets,
  Dumbbell,
  Pill,
  Scissors,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  Store,
} from 'lucide-react';
import generalStoreImg from '../../assets/images/solution_general_store_1795085193366.webp';
import cosmeticsStoreImg from '../../assets/images/solution_cosmetics_store_1795085193246.webp';
import clothingStoreImg from '../../assets/images/solution_clothing_store_1795085192837.webp';
import { SafeImage } from '../../components/common/SafeImage';
import { ALL_INDUSTRY_META } from '../../config/industryConfig';

type CatalogFilter = 'all' | 'retail' | 'health_beauty' | 'services';

interface CatalogCategoryItem {
  id: string;
  filterGroup: Exclude<CatalogFilter, 'all'>;
  categoryLabel: string;
  title: string;
  description: string;
  routeLabel: string;
  image?: string;
  imageAlt?: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  previewMetrics: [string, string];
}

const CAPABILITY_ITEMS = [
  {
    icon: Boxes,
    title: 'Inventory & Catalog',
    desc: 'Track Piece, KG, Litre, and Carton units, shade or size variants, low-stock alerts, and automatic deductions.',
  },
  {
    icon: CreditCard,
    title: 'Counter POS & Billing',
    desc: 'Process walk-in sales with barcode lookup, cash or wallet payments, and thermal receipt printing in seconds.',
  },
  {
    icon: Store,
    title: 'Storefronts & Orders',
    desc: 'Publish a dedicated store link with EasyPaisa, JazzCash, COD, courier tracking, and timed self-pickup slots.',
  },
  {
    icon: BarChart3,
    title: 'Khata & Profit Reports',
    desc: 'Manage customer Udhaar ledgers, wholesaler purchases, COGS expenses, and live net profit in PKR.',
  },
];

const FILTER_TABS: Array<{ id: CatalogFilter; label: string }> = [
  { id: 'all', label: 'All Categories' },
  { id: 'retail', label: 'Retail & Stores' },
  { id: 'health_beauty', label: 'Health & Beauty' },
  { id: 'services', label: 'Service Centers' },
];

const CATALOG_ITEMS: CatalogCategoryItem[] = [
  {
    id: 'general_store',
    filterGroup: 'retail',
    categoryLabel: 'Retail & Stores',
    title: 'General Stores & Kiryana',
    description:
      'Barcode counter billing, multi-unit groceries (Piece, KG, Gram, Litre), supplier bills, and customer Khata.',
    routeLabel: '/s/your-store',
    image: generalStoreImg,
    imageAlt: 'Pakistani general store shelves with staples, spices, and clear price labels',
    icon: Store,
    previewMetrics: ['Barcode POS', 'Khata Ledger'],
  },
  {
    id: 'cosmetics',
    filterGroup: 'health_beauty',
    categoryLabel: 'Health & Beauty',
    title: 'Cosmetics & Beauty Stores',
    description:
      'Apothecary storefront designed for skincare, makeup shades, serums, fragrances, and nationwide wallet checkout.',
    routeLabel: '/s/your-store',
    image: cosmeticsStoreImg,
    imageAlt: 'Skincare and cosmetics retail display with glass serum bottles and matte lipsticks',
    icon: Sparkles,
    previewMetrics: ['Shade Variants', 'Wallet Proof'],
  },
  {
    id: 'clothing',
    filterGroup: 'retail',
    categoryLabel: 'Retail & Stores',
    title: 'Clothing & Garments',
    description:
      'Editorial lookbook storefront with portrait cards, size/color/fabric variants, and parcel courier tracking.',
    routeLabel: '/s/your-store',
    image: clothingStoreImg,
    imageAlt: 'Apparel display featuring folded tailored kurtas and leather footwear',
    icon: ShoppingBag,
    previewMetrics: ['Size Matrix', 'Courier Dispatch'],
  },
  {
    id: 'electronics',
    filterGroup: 'retail',
    categoryLabel: 'Retail & Stores',
    title: 'Electronics & Accessories',
    description:
      'Specification-driven hardware storefront with warranty tracking, serialized SKU inventory, and counter invoicing.',
    routeLabel: '/s/your-store',
    icon: Cpu,
    previewMetrics: ['IMEI & Serials', 'Warranty Notes'],
  },
  {
    id: ALL_INDUSTRY_META[4].id,
    filterGroup: 'health_beauty',
    categoryLabel: 'Health & Beauty',
    title: 'Chemist & Medical Stores',
    description:
      'Calm clinical storefront with batch and expiry alerts, dosage categorization, and rapid counter pickup.',
    routeLabel: '/s/your-store',
    icon: Pill,
    previewMetrics: ['Batch & Expiry', 'Counter Pickup'],
  },
  {
    id: 'milk_shop',
    filterGroup: 'retail',
    categoryLabel: 'Retail & Stores',
    title: 'Milk Shops & Dairy Stores',
    description:
      'Morning and evening delivery sheets, recurring daily milk plans, customer balances, and fresh dairy checkout.',
    routeLabel: '/dairy/your-dairy',
    icon: Droplets,
    previewMetrics: ['Daily Routes', 'Recurring Plans'],
  },
  {
    id: 'gym',
    filterGroup: 'services',
    categoryLabel: 'Service Centers',
    title: 'Gyms & Fitness Centers',
    description:
      'Athletic public page with membership plans, freeze and renewal tracking, QR attendance check-ins, and trainer rosters.',
    routeLabel: '/gym/your-gym',
    icon: Dumbbell,
    previewMetrics: ['QR Check-In', 'Membership Dues'],
  },
  {
    id: 'clinic',
    filterGroup: 'health_beauty',
    categoryLabel: 'Health & Beauty',
    title: 'Clinics & Medical Centers',
    description:
      'OPD doctor schedules, online appointment booking, privacy-isolated patient visit records, and fee receipts.',
    routeLabel: '/clinic/your-clinic',
    icon: Stethoscope,
    previewMetrics: ['OPD Slots', 'Visit Records'],
  },
  {
    id: 'carwash',
    filterGroup: 'services',
    categoryLabel: 'Service Centers',
    title: 'Car Wash & Detailing',
    description:
      'Live bay queue board, vehicle plate job cards, detailing package tiers, and online bay reservations.',
    routeLabel: '/carwash/your-station',
    icon: Sparkles,
    previewMetrics: ['Live Bay Queue', 'Job Cards'],
  },
  {
    id: 'car_dealer',
    filterGroup: 'services',
    categoryLabel: 'Service Centers',
    title: 'Car Dealers & Showrooms',
    description:
      'Vehicle showroom listings, test drive inquiries, private purchase cost tracking, and showroom deal ledger.',
    routeLabel: '/dealer/your-showroom',
    icon: Car,
    previewMetrics: ['Showroom Stock', 'Deal Margin'],
  },
  {
    id: 'barber_shop',
    filterGroup: 'services',
    categoryLabel: 'Service Centers',
    title: 'Barber Shops & Salons',
    description:
      'Grooming service menu, barber profiles, chair booking queue, and repeat client history tracking.',
    routeLabel: '/barber/your-salon',
    icon: Scissors,
    previewMetrics: ['Chair Booking', 'Service Menu'],
  },
  {
    id: 'other_retail',
    filterGroup: 'retail',
    categoryLabel: 'Retail & Stores',
    title: 'Specialty & Custom Retail',
    description:
      'Warm boutique storefront layout tailored for gifts, books, stationery, home goods, and specialty crafts.',
    routeLabel: '/s/your-store',
    icon: ShoppingBag,
    previewMetrics: ['Custom Slug', 'Self-Pickup'],
  },
];

export const FeaturesAndSolutionsSection: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<CatalogFilter>('all');

  const visibleCatalog = useMemo(() => {
    if (activeFilter === 'all') return CATALOG_ITEMS;
    return CATALOG_ITEMS.filter((item) => item.filterGroup === activeFilter);
  }, [activeFilter]);

  return (
    <>
      {/* Band 1: Core Platform Capabilities */}
      <section
        id="capabilities"
        className="bg-white text-[#0F172A] py-16 sm:py-24 border-y border-[#E2E8F0]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
              Platform Capabilities
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] text-balance">
              Everything Your Business Needs in One Workspace
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              Replace scattered notebooks and disconnected tools with a unified retail and service
              platform designed around Pakistani operations.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CAPABILITY_ITEMS.map((item) => (
              <div
                key={item.title}
                className="bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#065F46]/40 rounded-xl p-6 flex flex-col gap-3.5 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-white border border-[#E2E8F0] text-[#065F46] flex items-center justify-center">
                  <item.icon className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <h3 className="font-display text-base font-bold text-[#0F172A] tracking-tight">
                  {item.title}
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Band 2: Filterable Industry Storefront Catalog */}
      <section
        id="catalog"
        className="bg-[#F8FAFC] text-[#0F172A] py-16 sm:py-24 border-b border-[#E2E8F0]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
                12 Industry Blueprints
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] text-balance">
                Storefront &amp; Operations Tailored to Your Trade
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                Select your category during registration to provision a dedicated storefront layout
                and matching management dashboard.
              </p>
            </div>

            {/* Interactive Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filter industry catalog"
              className="flex items-center gap-2 overflow-x-auto pb-1 self-start lg:self-auto"
            >
              {FILTER_TABS.map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFilter(tab.id)}
                    className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                      isActive
                        ? 'bg-[#065F46] border-[#065F46] text-white'
                        : 'bg-white border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] hover:border-slate-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleCatalog.map((item) => (
              <article
                key={item.id}
                className="group bg-white border border-[#E2E8F0] hover:border-[#065F46]/45 rounded-xl overflow-hidden flex flex-col justify-between transition-colors"
              >
                <div>
                  {item.image ? (
                    <div className="aspect-[4/3] overflow-hidden bg-slate-100 border-b border-[#E2E8F0]">
                      <SafeImage
                        src={item.image}
                        alt={item.imageAlt || item.title}
                        width={640}
                        height={480}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                  ) : (
                    <div className="aspect-[4/3] bg-[#F8FAFC] border-b border-[#E2E8F0] p-6 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <div className="w-10 h-10 rounded-lg bg-white border border-[#E2E8F0] text-[#065F46] flex items-center justify-center">
                          <item.icon className="w-5 h-5" strokeWidth={1.75} />
                        </div>
                        <span className="font-mono text-xs text-[#475569]">{item.routeLabel}</span>
                      </div>

                      <div className="space-y-2.5 pt-4 border-t border-[#E2E8F0]">
                        <div className="flex items-center justify-between text-xs text-[#475569]">
                          <span>Included Workflow</span>
                          <span className="font-semibold text-[#0F172A]">{item.previewMetrics[0]}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-[#475569]">
                          <span>Ledger &amp; Desk</span>
                          <span className="font-semibold text-[#065F46]">{item.previewMetrics[1]}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="p-6 space-y-2.5">
                    <p className="text-xs font-medium text-[#475569]">
                      {item.categoryLabel} · <span className="font-mono">{item.routeLabel}</span>
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#0F172A] tracking-tight">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#475569] leading-relaxed">{item.description}</p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-1">
                  <Link
                    to={`/register?type=${item.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#065F46] hover:text-[#047857] transition-colors"
                  >
                    Launch Storefront
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
