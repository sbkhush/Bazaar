import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Boxes,
  Building2,
  CreditCard,
  Store,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import generalStoreImg from '../../assets/images/solution_general_store_1795085193366.webp';
import cosmeticsStoreImg from '../../assets/images/solution_cosmetics_store_1795085193246.webp';
import clothingStoreImg from '../../assets/images/solution_clothing_store_1795085192837.webp';
import electronicsStoreImg from '../../assets/images/solution_electronics_store_1797092961269.webp';
import chemistMedicalImg from '../../assets/images/solution_chemist_medical_1797092961714.webp';
import dairyMilkImg from '../../assets/images/solution_dairy_milk_1797092962262.webp';
import fitnessGymImg from '../../assets/images/solution_fitness_gym_1797092964592.webp';
import clinicMedicalImg from '../../assets/images/solution_clinic_medical_1797092962984.webp';
import barberSalonImg from '../../assets/images/solution_barber_salon_1797092963086.webp';
import specialtyRetailImg from '../../assets/images/solution_specialty_retail_1797093000000.webp';
import restaurantFoodImg from '../../assets/images/cat_food_restaurant_1797096974415.webp';
import carCareImg from '../../assets/images/cat_car_care_1797096974116.webp';
import { SafeImage } from '../../components/common/SafeImage';
import { ALL_INDUSTRY_META } from '../../config/industryConfig';
import { FEATURE_FLAGS } from '../../config/featureFlags';
import { getPrimarySolutionSlugForBusinessType, SEO_SOLUTIONS } from '../../data/seoSolutionsData';

type CatalogFilter = 'all' | 'retail' | 'food_health' | 'services_auto';

interface CatalogCategoryItem {
  id: string;
  filterGroup: Exclude<CatalogFilter, 'all'>;
  categoryLabel: string;
  accentLabel: string;
  accentColor: string;
  title: string;
  description: string;
  routeLabel: string;
  image?: string;
  imageAlt?: string;
  visual?: React.ReactNode;
}

const CarShowroomIllustration: React.FC = () => (
  <svg
    viewBox="0 0 640 480"
    role="img"
    aria-label="Architectural illustration of an automotive dealership showroom floor"
    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300 select-none"
  >
    <rect width="640" height="480" fill="#13161B" />
    <g stroke="#262C35" strokeWidth="1">
      <line x1="64" y1="72" x2="576" y2="72" />
      <line x1="64" y1="168" x2="576" y2="168" />
      <line x1="64" y1="264" x2="576" y2="264" />
      <line x1="64" y1="360" x2="576" y2="360" />
      <line x1="166" y1="68" x2="166" y2="360" />
      <line x1="320" y1="68" x2="320" y2="360" />
      <line x1="474" y1="68" x2="474" y2="360" />
    </g>
    <rect x="64" y="68" width="512" height="292" fill="none" stroke="#3D4654" strokeWidth="1.5" />
    <rect x="64" y="68" width="512" height="5" fill="#C9A76A" />
    <polygon points="154,73 200,73 230,348 118,348" fill="#C5CDD8" fillOpacity="0.06" />
    <polygon points="440,73 486,73 522,348 410,348" fill="#C5CDD8" fillOpacity="0.06" />
    <rect x="108" y="346" width="424" height="14" rx="2" fill="#232830" />
    <rect x="132" y="342" width="376" height="3" fill="#9AA6B7" />
    <path
      d="M140 324 L146 286 C149 272 164 264 188 262 L238 258 L292 222 C312 210 342 208 378 212 C412 216 442 234 468 262 L506 270 C518 274 526 286 526 300 L524 324 C524 330 518 334 510 334 H482 A33 33 0 0 0 416 334 H244 A33 33 0 0 0 178 334 H150 C144 334 140 330 140 324 Z"
      fill="#C5CDD8"
    />
    <path d="M250 258 L296 227 C314 218 340 216 374 220 C398 223 422 237 444 258 Z" fill="#13161B" />
    <line x1="348" y1="217" x2="344" y2="258" stroke="#C5CDD8" strokeWidth="3" />
    <path d="M494 277 L518 282 L512 290 L488 286 Z" fill="#C9A76A" />
    <line x1="252" y1="316" x2="408" y2="316" stroke="#13161B" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
    <g>
      <circle cx="211" cy="334" r="27" fill="#0B0D10" stroke="#C5CDD8" strokeWidth="3.5" />
      <circle cx="211" cy="334" r="13" fill="#232830" />
      <circle cx="211" cy="334" r="4.5" fill="#C9A76A" />
      <circle cx="449" cy="334" r="27" fill="#0B0D10" stroke="#C5CDD8" strokeWidth="3.5" />
      <circle cx="449" cy="334" r="13" fill="#232830" />
      <circle cx="449" cy="334" r="4.5" fill="#C9A76A" />
    </g>
    <line x1="64" y1="406" x2="576" y2="406" stroke="#262C35" strokeWidth="1" />
    <text x="64" y="434" fill="#F4EFE6" fontSize="12" fontWeight="600" fontFamily="monospace">
      CERTIFIED SHOWROOM INVENTORY
    </text>
    <text x="576" y="434" textAnchor="end" fill="#C9A76A" fontSize="12" fontWeight="600" fontFamily="monospace">
      PKR DEAL LEDGER
    </text>
  </svg>
);

const CAPABILITY_ITEMS = [
  {
    index: '01',
    icon: Boxes,
    title: 'Inventory & Multi-Unit Control',
    desc: 'Track Piece, KG, Litre, and Carton units, shade or size variants, batch alerts, and automatic stock deductions across counter and web orders.',
  },
  {
    index: '02',
    icon: CreditCard,
    title: 'Counter POS & Restaurant Billing',
    desc: 'Process walk-in retail invoices with barcode lookup, or run dedicated dine-in, takeaway, and table-transfer restaurant POS bills.',
  },
  {
    index: '03',
    icon: Store,
    title: 'Independent Storefront & QR URLs',
    desc: 'Publish a permanent brand link with EasyPaisa, JazzCash, COD, courier tracking, QR menus, and timed counter self-pickup.',
  },
  {
    index: '04',
    icon: BarChart3,
    title: 'Khata, Expenses & Net Profit',
    desc: 'Maintain customer Udhaar ledgers, wholesaler purchases, COGS expenses, staff permissions, and live PKR profitability reports.',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01.',
    title: 'Select Your Industry Blueprint',
    desc: 'Choose from 22 tailored retail, food, health, automotive, and service business modules with matching dashboards and URLs.',
  },
  {
    step: '02.',
    title: 'Configure Catalog, POS & Wallets',
    desc: 'Upload products, menus, or services, assign team roles, and enable Cash on Delivery, EasyPaisa, JazzCash, IBFT, or Self-Pickup.',
  },
  {
    step: '03.',
    title: 'Sell Online & at the Counter',
    desc: 'Share your storefront or QR link, print bills, track orders or bookings, and monitor daily PKR performance from one workspace.',
  },
];

const FILTER_TABS: Array<{ id: CatalogFilter; label: string }> = [
  { id: 'all', label: 'All Industries' },
  { id: 'retail', label: 'Retail & Stores' },
  { id: 'food_health', label: 'Food & Health' },
  { id: 'services_auto', label: 'Services & Auto' },
];

const CATALOG_ITEMS: CatalogCategoryItem[] = [
  {
    id: 'general_store',
    filterGroup: 'retail',
    categoryLabel: 'Retail & Shopping',
    accentLabel: 'Champagne · Jade',
    accentColor: '#0B6B54',
    title: 'General Stores & Kiryana',
    description:
      'Barcode counter billing, multi-unit groceries (Piece, KG, Gram, Litre), supplier bills, and customer Khata.',
    routeLabel: '/s/your-store',
    image: generalStoreImg,
    imageAlt: 'Pakistani general store shelves with staples, spices, and clear price labels',
  },
  {
    id: 'restaurant',
    filterGroup: 'food_health',
    categoryLabel: 'Food & Hospitality',
    accentLabel: 'Espresso · Copper',
    accentColor: '#A0522D',
    title: 'Restaurants & Cafes',
    description:
      'Dedicated dine-in & takeaway POS, per-table QR ordering, kitchen display tickets, modifiers, and receipt printing.',
    routeLabel: '/r/your-kitchen/menu',
    image: restaurantFoodImg,
    imageAlt: 'Restaurant dishes arranged cleanly for digital menu and table QR ordering',
  },
  {
    id: 'clothing',
    filterGroup: 'retail',
    categoryLabel: 'Retail & Shopping',
    accentLabel: 'Champagne · Jade',
    accentColor: '#0B6B54',
    title: 'Clothing & Garments',
    description:
      'Editorial lookbook storefront with portrait cards, size/color/fabric variants, and parcel courier tracking.',
    routeLabel: '/s/your-store',
    image: clothingStoreImg,
    imageAlt: 'Apparel display featuring folded tailored kurtas and leather footwear',
  },
  {
    id: 'cosmetics',
    filterGroup: 'retail',
    categoryLabel: 'Retail & Shopping',
    accentLabel: 'Champagne · Jade',
    accentColor: '#0B6B54',
    title: 'Cosmetics & Beauty Stores',
    description:
      'Apothecary storefront designed for skincare, makeup shades, serums, fragrances, and wallet checkout.',
    routeLabel: '/s/your-store',
    image: cosmeticsStoreImg,
    imageAlt: 'Skincare and cosmetics retail display with glass serum bottles and matte lipsticks',
  },
  {
    id: 'electronics',
    filterGroup: 'retail',
    categoryLabel: 'Retail & Shopping',
    accentLabel: 'Champagne · Jade',
    accentColor: '#0B6B54',
    title: 'Electronics & Accessories',
    description:
      'Specification-driven hardware storefront with warranty tracking, serialized SKU inventory, and counter invoicing.',
    routeLabel: '/s/your-store',
    image: electronicsStoreImg,
    imageAlt: 'Modern electronics store counter displaying laptop, smartphone, smartwatch, and wireless headphones',
  },
  {
    id: ALL_INDUSTRY_META[4].id,
    filterGroup: 'food_health',
    categoryLabel: 'Health & Fitness',
    accentLabel: 'Calm Emerald · Ivory',
    accentColor: '#0F6A52',
    title: 'Chemist & Medical Stores',
    description:
      'Calm clinical storefront with batch and expiry alerts, dosage categorization, and rapid counter pickup.',
    routeLabel: '/s/your-store',
    image: chemistMedicalImg,
    imageAlt: 'Bright chemist and medical wellness counter with packaged supplements and apothecary bottles',
  },
  {
    id: 'milk_shop',
    filterGroup: 'food_health',
    categoryLabel: 'Food & Hospitality',
    accentLabel: 'Espresso · Copper',
    accentColor: '#A0522D',
    title: 'Milk Shops & Dairy Stores',
    description:
      'Morning and evening delivery sheets, recurring daily milk plans, customer balances, and fresh dairy checkout.',
    routeLabel: '/dairy/your-dairy',
    image: dairyMilkImg,
    imageAlt: 'Fresh glass bottles of whole milk, artisanal butter, and yogurt bowl on a marble dairy counter',
  },
  {
    id: 'clinic',
    filterGroup: 'food_health',
    categoryLabel: 'Health & Fitness',
    accentLabel: 'Calm Emerald · Ivory',
    accentColor: '#0F6A52',
    title: 'Clinics & Medical Centers',
    description:
      'OPD doctor schedules, online appointment booking, privacy-isolated patient visit records, and fee receipts.',
    routeLabel: '/clinic/your-clinic',
    image: clinicMedicalImg,
    imageAlt: 'Clean modern medical clinic reception desk with appointment tablet and bright waiting lounge',
  },
  {
    id: 'gym',
    filterGroup: 'food_health',
    categoryLabel: 'Health & Fitness',
    accentLabel: 'Calm Emerald · Ivory',
    accentColor: '#0F6A52',
    title: 'Gyms & Fitness Centers',
    description:
      'Athletic public page with membership plans, freeze and renewal tracking, QR attendance check-ins, and trainer rosters.',
    routeLabel: '/gym/your-gym',
    image: fitnessGymImg,
    imageAlt: 'Modern strength training studio with dumbbell racks, power cages, and warm architectural lighting',
  },
  {
    id: 'barber_shop',
    filterGroup: 'services_auto',
    categoryLabel: 'Services & Grooming',
    accentLabel: 'Graphite · Teal',
    accentColor: '#0E7490',
    title: 'Barber Shops & Salons',
    description:
      'Grooming service menu, barber profiles, chair booking queue, and repeat client history tracking.',
    routeLabel: '/barber/your-salon',
    image: barberSalonImg,
    imageAlt: 'Upscale barber shop and grooming salon with walnut mirrors, leather chairs, and warm lighting',
  },
  {
    id: 'carwash',
    filterGroup: 'services_auto',
    categoryLabel: 'Automotive',
    accentLabel: 'Graphite · Silver',
    accentColor: '#64748B',
    title: 'Car Wash & Detailing',
    description:
      'Live bay queue board, vehicle plate job cards, detailing package tiers, and online bay reservations.',
    routeLabel: '/carwash/your-station',
    image: carCareImg,
    imageAlt: 'Automotive detailing and car care bay with polishing supplies and clean vehicle finish',
  },
  {
    id: 'car_dealer',
    filterGroup: 'services_auto',
    categoryLabel: 'Automotive',
    accentLabel: 'Graphite · Silver',
    accentColor: '#64748B',
    title: 'Car Dealers & Showrooms',
    description:
      'Vehicle showroom listings, test drive inquiries, private purchase cost tracking, and showroom deal ledger.',
    routeLabel: '/dealer/your-showroom',
    visual: <CarShowroomIllustration />,
  },
  {
    id: 'other_retail',
    filterGroup: 'retail',
    categoryLabel: 'Retail & Shopping',
    accentLabel: 'Champagne · Jade',
    accentColor: '#0B6B54',
    title: 'Specialty & Custom Retail',
    description:
      'Warm boutique storefront layout tailored for gifts, books, stationery, home goods, and specialty crafts.',
    routeLabel: '/s/your-store',
    image: specialtyRetailImg,
    imageAlt: 'Specialty boutique retail shelves stocked with gift boxes, ceramic goods, and folded linens',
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
        className="bg-[#FFFDFA] dark:bg-[#12161C] text-[#111317] dark:text-[#F4EFE6] py-16 sm:py-24 border-y border-[#DFD7C8] dark:border-[#252C36]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A793E] dark:text-[#C9A76A]">
                Platform Architecture
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111317] dark:text-[#F4EFE6] text-balance">
                Operational discipline built into every workspace
              </h2>
              <p className="text-sm sm:text-base text-[#545861] dark:text-[#A3A8B2] leading-relaxed">
                Replace scattered paper registers and disconnected apps with one secure multi-tenant
                cloud built for Pakistani retail, hospitality, health, automotive, and local services.
              </p>
            </div>
            <Link
              to="/features"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B6B54] dark:text-[#18B88C] hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              Explore All Features
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CAPABILITY_ITEMS.map((item) => (
              <div
                key={item.title}
                className="bg-[#F7F3EC] dark:bg-[#0B0D10] border border-[#DFD7C8] dark:border-[#252C36] hover:border-[#B89452] dark:hover:border-[#C9A76A]/65 rounded-xl p-6 flex flex-col gap-3.5 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#9A793E] dark:text-[#C9A76A] tabular-nums">
                    {item.index}.
                  </span>
                  <item.icon className="w-5 h-5 text-[#0B6B54] dark:text-[#18B88C]" strokeWidth={1.65} />
                </div>
                <h3 className="font-display text-base font-bold text-[#111317] dark:text-[#F4EFE6] tracking-tight">
                  {item.title}
                </h3>
                <p className="text-sm text-[#545861] dark:text-[#A3A8B2] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          {/* About & How It Works Strip */}
          <div
            id="about"
            className="mt-14 pt-12 border-t border-[#DFD7C8] dark:border-[#252C36] grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A793E] dark:text-[#C9A76A]">
                About SB Khush
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111317] dark:text-[#F4EFE6]">
                One brand standard across every Pakistani trade
              </h2>
              <p className="text-sm text-[#545861] dark:text-[#A3A8B2] leading-relaxed">
                Every merchant receives an isolated database workspace, a dedicated public URL,
                native PKR workflows, and role-based team controls without agency overhead.
              </p>
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B6B54] dark:text-[#18B88C] hover:underline pt-1"
              >
                Read About SB Khush <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div id="how-it-works" className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {HOW_IT_WORKS_STEPS.map((s) => (
                <div
                  key={s.step}
                  className="bg-[#F7F3EC] dark:bg-[#0B0D10] border border-[#DFD7C8] dark:border-[#252C36] rounded-xl p-5 space-y-2"
                >
                  <p className="font-mono text-xs font-bold text-[#9A793E] dark:text-[#C9A76A] tabular-nums">
                    {s.step}
                  </p>
                  <h3 className="font-display text-sm font-bold text-[#111317] dark:text-[#F4EFE6]">
                    {s.title}
                  </h3>
                  <p className="text-xs text-[#545861] dark:text-[#A3A8B2] leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Band 2: Marketplaces & Industry Blueprints */}
      <section
        id="catalog"
        className="bg-[#F7F3EC] dark:bg-[#0B0D10] text-[#111317] dark:text-[#F4EFE6] py-16 sm:py-24 border-b border-[#DFD7C8] dark:border-[#252C36]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A793E] dark:text-[#C9A76A]">
                Category Personalities
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111317] dark:text-[#F4EFE6] text-balance">
                Storefronts tailored to your industry
              </h2>
              <p className="text-sm sm:text-base text-[#545861] dark:text-[#A3A8B2] leading-relaxed">
                Each industry pairs the Obsidian Luxe foundation with its own functional workflow
                and coordinated accent palette. Browse our{' '}
                <Link
                  to="/solutions"
                  className="text-[#0B6B54] dark:text-[#18B88C] font-semibold hover:underline"
                >
                  {SEO_SOLUTIONS.length} business solutions
                </Link>{' '}
                and{' '}
                <Link
                  to="/business-software"
                  className="text-[#0B6B54] dark:text-[#18B88C] font-semibold hover:underline"
                >
                  nationwide Pakistan directory
                </Link>
                .
              </p>
            </div>

            {/* Interactive Segmented Filter Control */}
            <div
              role="tablist"
              aria-label="Filter industry catalog"
              className="inline-flex items-center p-1 rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-[#EFE8DC] dark:bg-[#12161C] overflow-x-auto self-start lg:self-auto"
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
                    className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#0E1116] dark:bg-[#F4EFE6] text-[#F4EFE6] dark:text-[#0B0D10]'
                        : 'text-[#545861] dark:text-[#A3A8B2] hover:text-[#111317] dark:hover:text-[#F4EFE6]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dedicated Active Verticals (Real Estate hidden when feature-flagged off) */}
          <div
            className={`grid grid-cols-1 ${
              FEATURE_FLAGS.REAL_ESTATE_ENABLED ? 'md:grid-cols-3' : 'md:grid-cols-3'
            } gap-4`}
          >
            <Link
              to="/services"
              className="group flex flex-col justify-between gap-4 rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-6 transition-colors hover:border-[#0E7490] dark:hover:border-[#22B3C8]"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-lg bg-[#0E7490]/10 text-[#0E7490] dark:text-[#22B3C8] flex items-center justify-center">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-medium text-[#545861] dark:text-[#A3A8B2]">
                    Graphite · Teal
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-[#111317] dark:text-[#F4EFE6] group-hover:text-[#0E7490] dark:group-hover:text-[#22B3C8] transition-colors">
                  Home &amp; Professional Services
                </h3>
                <p className="text-xs text-[#545861] dark:text-[#A3A8B2] leading-relaxed">
                  Browse verified plumbers, electricians, AC technicians, solar installers, and local
                  specialists across Pakistan.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E7490] dark:text-[#22B3C8]">
                Explore Services <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>

            <Link
              to="/register?accountType=restaurant_owner"
              className="group flex flex-col justify-between gap-4 rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-6 transition-colors hover:border-[#A0522D] dark:hover:border-[#D17A4A]"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-lg bg-[#A0522D]/12 text-[#A0522D] dark:text-[#D17A4A] flex items-center justify-center">
                    <UtensilsCrossed className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-medium text-[#545861] dark:text-[#A3A8B2]">
                    Espresso · Copper
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-[#111317] dark:text-[#F4EFE6] group-hover:text-[#A0522D] dark:group-hover:text-[#D17A4A] transition-colors">
                  Restaurants &amp; QR Ordering
                </h3>
                <p className="text-xs text-[#545861] dark:text-[#A3A8B2] leading-relaxed">
                  Launch table QR menus, dedicated counter POS, kitchen tickets, pickup, and verified
                  payment receipts.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A0522D] dark:text-[#D17A4A]">
                Register Restaurant <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>

            {FEATURE_FLAGS.REAL_ESTATE_ENABLED ? (
              <Link
                to="/properties"
                className="group flex flex-col justify-between gap-4 rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-6 transition-colors hover:border-[#9A793E] dark:hover:border-[#C9A76A]"
              >
                <div className="space-y-2.5">
                  <div className="w-10 h-10 rounded-lg bg-[#9A793E]/12 text-[#9A793E] dark:text-[#C9A76A] flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-base font-bold text-[#111317] dark:text-[#F4EFE6]">
                    Real Estate &amp; Properties
                  </h3>
                  <p className="text-xs text-[#545861] dark:text-[#A3A8B2] leading-relaxed">
                    Discover admin-approved houses, plots, apartments, and commercial listings from
                    registered agencies.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A793E] dark:text-[#C9A76A]">
                  Browse Properties <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Link>
            ) : (
              <Link
                to="/register?type=general_store"
                className="group flex flex-col justify-between gap-4 rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-6 transition-colors hover:border-[#0B6B54] dark:hover:border-[#18B88C]"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-lg bg-[#0B6B54]/10 text-[#0B6B54] dark:text-[#18B88C] flex items-center justify-center">
                      <Store className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-medium text-[#545861] dark:text-[#A3A8B2]">
                      Champagne · Jade
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#111317] dark:text-[#F4EFE6] group-hover:text-[#0B6B54] dark:group-hover:text-[#18B88C] transition-colors">
                    Retail Stores &amp; POS Billing
                  </h3>
                  <p className="text-xs text-[#545861] dark:text-[#A3A8B2] leading-relaxed">
                    Manage grocery, clothing, cosmetics, electronics, daily essentials, and wholesale catalogs
                    with live POS and Khata.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6B54] dark:text-[#18B88C]">
                  Launch Retail Store <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Link>
            )}
          </div>

          {/* Filterable Industry Showcase Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleCatalog.map((item) => (
              <article
                key={item.id}
                className="group bg-[#FFFDFA] dark:bg-[#12161C] border border-[#DFD7C8] dark:border-[#252C36] hover:border-[#B89452] dark:hover:border-[#C9A76A]/65 rounded-xl overflow-hidden flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden bg-[#EFE8DC] dark:bg-[#191F27] border-b border-[#DFD7C8] dark:border-[#252C36]">
                    {item.image ? (
                      <SafeImage
                        src={item.image}
                        alt={item.imageAlt || item.title}
                        width={640}
                        height={480}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      item.visual
                    )}
                  </div>

                  <div className="p-6 space-y-2.5">
                    <p className="text-xs text-[#545861] dark:text-[#A3A8B2]">
                      <span>{item.categoryLabel}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-medium" style={{ color: item.accentColor }}>
                        {item.accentLabel}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono text-[11px]">{item.routeLabel}</span>
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#111317] dark:text-[#F4EFE6] tracking-tight">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#545861] dark:text-[#A3A8B2] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-1 flex items-center justify-between gap-3 flex-wrap">
                  <Link
                    to={
                      item.id === 'restaurant'
                        ? '/register?accountType=restaurant_owner'
                        : `/register?type=${item.id}`
                    }
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B6B54] dark:text-[#18B88C] hover:underline transition-colors"
                  >
                    Launch Workspace
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                  {getPrimarySolutionSlugForBusinessType(item.id) && (
                    <Link
                      to={`/solutions/${getPrimarySolutionSlugForBusinessType(item.id)}`}
                      className="text-xs font-medium text-[#545861] dark:text-[#A3A8B2] hover:text-[#9A793E] dark:hover:text-[#C9A76A] hover:underline transition-colors"
                    >
                      Workflow Details
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
