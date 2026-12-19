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
import { SafeImage } from '../../components/common/SafeImage';
import { ALL_INDUSTRY_META } from '../../config/industryConfig';
import { getPrimarySolutionSlugForBusinessType, SEO_SOLUTIONS } from '../../data/seoSolutionsData';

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
  visual?: React.ReactNode;
}

const CarWashBayIllustration: React.FC = () => (
  <svg
    viewBox="0 0 640 480"
    role="img"
    aria-label="Architectural illustration of a modern car wash and detailing bay"
    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300 select-none"
  >
    <rect width="640" height="480" fill="#F8FAFC" />

    {/* Subtle architectural bay elevation grid */}
    <g stroke="#E2E8F0" strokeWidth="1">
      <line x1="64" y1="72" x2="576" y2="72" />
      <line x1="64" y1="168" x2="576" y2="168" />
      <line x1="64" y1="264" x2="576" y2="264" />
      <line x1="64" y1="360" x2="576" y2="360" />
      <line x1="128" y1="56" x2="128" y2="416" />
      <line x1="320" y1="56" x2="320" y2="416" />
      <line x1="512" y1="56" x2="512" y2="416" />
    </g>

    {/* Overhead Wash Bay Arch & LED Light Gantry */}
    <path
      d="M84 360 V132 C84 102 108 82 138 82 H502 C532 82 556 102 556 132 V360"
      fill="none"
      stroke="#0F172A"
      strokeWidth="3"
    />
    <rect x="136" y="102" width="368" height="10" rx="5" fill="#065F46" />
    <line x1="176" y1="128" x2="464" y2="128" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="6 6" />

    {/* Diagonal high-pressure spray & foam curtain lines */}
    <g stroke="#065F46" strokeOpacity="0.28" strokeWidth="1.75" strokeDasharray="4 6" strokeLinecap="round">
      <line x1="176" y1="128" x2="152" y2="246" />
      <line x1="224" y1="128" x2="208" y2="232" />
      <line x1="272" y1="128" x2="264" y2="218" />
      <line x1="320" y1="128" x2="320" y2="212" />
      <line x1="368" y1="128" x2="376" y2="218" />
      <line x1="416" y1="128" x2="432" y2="232" />
      <line x1="464" y1="128" x2="488" y2="246" />
    </g>

    {/* Wet bay floor drain strip & shadow */}
    <rect x="116" y="360" width="408" height="8" rx="4" fill="#E2E8F0" />
    <ellipse cx="320" cy="356" rx="188" ry="12" fill="#0F172A" fillOpacity="0.1" />

    {/* Side-profile modern sedan silhouette */}
    <path
      d="M144 334
         L150 296
         C153 284 166 276 184 274
         L232 268
         L276 232
         C292 222 316 218 346 218
         L406 220
         C428 222 448 238 468 266
         L502 276
         C516 280 524 290 524 304
         L522 334
         C522 340 516 344 508 344
         H482
         A34 34 0 0 0 414 344
         H246
         A34 34 0 0 0 178 344
         H154
         C148 344 144 340 144 334 Z"
      fill="#0F172A"
    />

    {/* Cabin side glass */}
    <path
      d="M244 268 L282 237 C296 229 314 226 344 226 L398 227 C416 228 432 241 446 268 Z"
      fill="#FFFFFF"
      fillOpacity="0.92"
    />
    <line x1="342" y1="226" x2="338" y2="268" stroke="#0F172A" strokeWidth="3" />

    {/* Emerald ceramic gloss accent line along body shoulder */}
    <path
      d="M180 288 C258 282 390 282 486 288"
      fill="none"
      stroke="#10B981"
      strokeWidth="2.5"
      strokeLinecap="round"
    />

    {/* Wheels */}
    <g>
      <circle cx="212" cy="344" r="28" fill="#0F172A" stroke="#FFFFFF" strokeWidth="4" />
      <circle cx="212" cy="344" r="14" fill="#F8FAFC" />
      <circle cx="212" cy="344" r="5" fill="#065F46" />

      <circle cx="448" cy="344" r="28" fill="#0F172A" stroke="#FFFFFF" strokeWidth="4" />
      <circle cx="448" cy="344" r="14" fill="#F8FAFC" />
      <circle cx="448" cy="344" r="5" fill="#065F46" />
    </g>

    {/* Clean architectural telemetry footer */}
    <line x1="64" y1="406" x2="576" y2="406" stroke="#CBD5E1" strokeWidth="1" />
    <text x="64" y="434" fill="#0F172A" fontSize="13" fontWeight="700" fontFamily="monospace">
      BAY 02 · FOAM + CERAMIC DETAILING
    </text>
    <text x="576" y="434" textAnchor="end" fill="#065F46" fontSize="13" fontWeight="700" fontFamily="monospace">
      LIVE JOB QUEUE
    </text>
  </svg>
);

const CarShowroomIllustration: React.FC = () => (
  <svg
    viewBox="0 0 640 480"
    role="img"
    aria-label="Architectural illustration of an automotive dealership showroom floor"
    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300 select-none"
  >
    <rect width="640" height="480" fill="#F8FAFC" />

    {/* Modern Showroom Glass Facade */}
    <rect x="64" y="68" width="512" height="292" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
    <rect x="64" y="68" width="512" height="22" fill="#0F172A" />
    <rect x="64" y="90" width="512" height="4" fill="#065F46" />

    {/* Vertical glass mullions */}
    <g stroke="#E2E8F0" strokeWidth="1.5">
      <line x1="166" y1="94" x2="166" y2="360" />
      <line x1="268" y1="94" x2="268" y2="360" />
      <line x1="372" y1="94" x2="372" y2="360" />
      <line x1="474" y1="94" x2="474" y2="360" />
    </g>

    {/* Architectural gallery lighting beams */}
    <polygon points="154,94 186,94 218,354 122,354" fill="#065F46" fillOpacity="0.04" />
    <polygon points="454,94 486,94 518,354 422,354" fill="#065F46" fillOpacity="0.04" />

    {/* Showroom display plinth */}
    <rect x="108" y="346" width="424" height="14" rx="2" fill="#E2E8F0" />
    <rect x="132" y="342" width="376" height="4" fill="#065F46" />

    {/* Executive fastback coupe profile */}
    <path
      d="M140 324
         L146 286
         C149 272 164 264 188 262
         L238 258
         L292 222
         C312 210 342 208 378 212
         C412 216 442 234 468 262
         L506 270
         C518 274 526 286 526 300
         L524 324
         C524 330 518 334 510 334
         H482
         A33 33 0 0 0 416 334
         H244
         A33 33 0 0 0 178 334
         H150
         C144 334 140 330 140 324 Z"
      fill="#0F172A"
    />

    {/* Coupe daylight opening / cabin glass */}
    <path
      d="M250 258 L296 227 C314 218 340 216 374 220 C398 223 422 237 444 258 Z"
      fill="#F8FAFC"
    />
    <line x1="348" y1="217" x2="344" y2="258" stroke="#0F172A" strokeWidth="3" />

    {/* Headlight & sill detail */}
    <path d="M494 277 L518 282 L512 290 L488 286 Z" fill="#10B981" />
    <line x1="252" y1="316" x2="408" y2="316" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />

    {/* Alloy wheels */}
    <g>
      <circle cx="211" cy="334" r="27" fill="#0F172A" stroke="#FFFFFF" strokeWidth="4" />
      <circle cx="211" cy="334" r="14" fill="#FFFFFF" />
      <circle cx="211" cy="334" r="5" fill="#065F46" />

      <circle cx="449" cy="334" r="27" fill="#0F172A" stroke="#FFFFFF" strokeWidth="4" />
      <circle cx="449" cy="334" r="14" fill="#FFFFFF" />
      <circle cx="449" cy="334" r="5" fill="#065F46" />
    </g>

    {/* Architectural specification strip */}
    <line x1="64" y1="406" x2="576" y2="406" stroke="#CBD5E1" strokeWidth="1" />
    <text x="64" y="434" fill="#0F172A" fontSize="13" fontWeight="700" fontFamily="monospace">
      CERTIFIED SHOWROOM INVENTORY
    </text>
    <text x="576" y="434" textAnchor="end" fill="#065F46" fontSize="13" fontWeight="700" fontFamily="monospace">
      PKR DEAL LEDGER
    </text>
  </svg>
);

const CAPABILITY_ITEMS = [
  {
    icon: Boxes,
    title: 'Inventory Management Software',
    desc: 'Track Piece, KG, Litre, and Carton units, shade or size variants, batch alerts, and automatic stock deductions across counter and online orders.',
  },
  {
    icon: CreditCard,
    title: 'POS Software Pakistan',
    desc: 'Process walk-in counter billing with barcode lookup, cash or mobile wallet settlements, and thermal invoice printing in seconds.',
  },
  {
    icon: Store,
    title: 'Online Store Management Software',
    desc: 'Launch an independent store URL with EasyPaisa, JazzCash, COD, courier tracking, and timed self-pickup slots.',
  },
  {
    icon: BarChart3,
    title: 'Khata & Ecommerce Admin Dashboard',
    desc: 'Manage customer Udhaar ledgers, wholesaler purchases, COGS expenses, staff roles, and live net profit in PKR.',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Select Your Industry Blueprint',
    desc: 'Pick from 12 retail and service templates—general store, clothing, cosmetics, chemist & medical, dairy, gym, clinic, salon, or showroom.',
  },
  {
    step: '02',
    title: 'Configure Catalog, POS & Wallets',
    desc: 'Add SKUs or service packages, assign team seats, and enable Cash on Delivery, EasyPaisa, JazzCash, IBFT, or Self-Pickup.',
  },
  {
    step: '03',
    title: 'Sell Online & at the Counter',
    desc: 'Share your storefront link, print counter POS bills, track courier dispatch, and review live PKR profit reports from one workspace.',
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
  },
  {
    id: 'electronics',
    filterGroup: 'retail',
    categoryLabel: 'Retail & Stores',
    title: 'Electronics & Accessories',
    description:
      'Specification-driven hardware storefront with warranty tracking, serialized SKU inventory, and counter invoicing.',
    routeLabel: '/s/your-store',
    image: electronicsStoreImg,
    imageAlt: 'Modern electronics store counter displaying laptop, smartphone, smartwatch, and wireless headphones',
  },
  {
    id: ALL_INDUSTRY_META[4].id,
    filterGroup: 'health_beauty',
    categoryLabel: 'Health & Beauty',
    title: 'Chemist & Medical Stores',
    description:
      'Calm clinical storefront with batch and expiry alerts, dosage categorization, and rapid counter pickup.',
    routeLabel: '/s/your-store',
    image: chemistMedicalImg,
    imageAlt: 'Bright chemist and medical wellness counter with packaged supplements, apothecary bottles, and digital thermometer',
  },
  {
    id: 'milk_shop',
    filterGroup: 'retail',
    categoryLabel: 'Retail & Stores',
    title: 'Milk Shops & Dairy Stores',
    description:
      'Morning and evening delivery sheets, recurring daily milk plans, customer balances, and fresh dairy checkout.',
    routeLabel: '/dairy/your-dairy',
    image: dairyMilkImg,
    imageAlt: 'Fresh glass bottles of whole milk, artisanal butter, and yogurt bowl on a marble dairy counter',
  },
  {
    id: 'gym',
    filterGroup: 'services',
    categoryLabel: 'Service Centers',
    title: 'Gyms & Fitness Centers',
    description:
      'Athletic public page with membership plans, freeze and renewal tracking, QR attendance check-ins, and trainer rosters.',
    routeLabel: '/gym/your-gym',
    image: fitnessGymImg,
    imageAlt: 'Modern strength training studio with dumbbell racks, power cages, and warm architectural lighting',
  },
  {
    id: 'clinic',
    filterGroup: 'health_beauty',
    categoryLabel: 'Health & Beauty',
    title: 'Clinics & Medical Centers',
    description:
      'OPD doctor schedules, online appointment booking, privacy-isolated patient visit records, and fee receipts.',
    routeLabel: '/clinic/your-clinic',
    image: clinicMedicalImg,
    imageAlt: 'Clean modern medical clinic reception desk with appointment tablet, stethoscope, and bright waiting lounge',
  },
  {
    id: 'carwash',
    filterGroup: 'services',
    categoryLabel: 'Service Centers',
    title: 'Car Wash & Detailing',
    description:
      'Live bay queue board, vehicle plate job cards, detailing package tiers, and online bay reservations.',
    routeLabel: '/carwash/your-station',
    visual: <CarWashBayIllustration />,
  },
  {
    id: 'car_dealer',
    filterGroup: 'services',
    categoryLabel: 'Service Centers',
    title: 'Car Dealers & Showrooms',
    description:
      'Vehicle showroom listings, test drive inquiries, private purchase cost tracking, and showroom deal ledger.',
    routeLabel: '/dealer/your-showroom',
    visual: <CarShowroomIllustration />,
  },
  {
    id: 'barber_shop',
    filterGroup: 'services',
    categoryLabel: 'Service Centers',
    title: 'Barber Shops & Salons',
    description:
      'Grooming service menu, barber profiles, chair booking queue, and repeat client history tracking.',
    routeLabel: '/barber/your-salon',
    image: barberSalonImg,
    imageAlt: 'Upscale barber shop and grooming salon with walnut mirrors, leather chairs, and warm lighting',
  },
  {
    id: 'other_retail',
    filterGroup: 'retail',
    categoryLabel: 'Retail & Stores',
    title: 'Specialty & Custom Retail',
    description:
      'Warm boutique storefront layout tailored for gifts, books, stationery, home goods, and specialty crafts.',
    routeLabel: '/s/your-store',
    image: specialtyRetailImg,
    imageAlt: 'Specialty boutique retail shelves stocked with gift boxes, ceramic goods, folded linens, and counter terminal',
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
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
                Business Management Software
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] text-balance">
                Everything Your Business Needs in One Workspace
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                Replace scattered paper registers and disconnected tools with a unified multi-vendor
                ecommerce platform engineered for retail and service operations.
              </p>
            </div>
            <Link
              to="/features"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#065F46] hover:text-[#047857] transition-colors whitespace-nowrap shrink-0"
            >
              Explore All Platform Features
              <ArrowRight className="w-4 h-4" />
            </Link>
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

          {/* About & How It Works Strip */}
          <div id="about" className="mt-14 pt-12 border-t border-[#E2E8F0] grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
                About SB Khush
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
                Built for Pakistani Merchants Ready to Scale
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                SB Khush combines an intuitive ecommerce admin dashboard, inventory management
                software, and counter POS software Pakistan retailers trust—giving every business an
                isolated tenant database and storefront without agency overhead.
              </p>
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#065F46] hover:text-[#047857] pt-1"
              >
                Read About SB Khush <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div id="how-it-works" className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {HOW_IT_WORKS_STEPS.map((s) => (
                <div
                  key={s.step}
                  className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5 space-y-2"
                >
                  <p className="text-xs font-mono font-bold text-[#065F46] tabular-nums">{s.step}</p>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">{s.title}</h3>
                  <p className="text-xs text-[#475569] leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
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
                Multi-Industry Blueprints
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] text-balance">
                Storefront &amp; Operations Tailored to Your Trade
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                Select your category during registration to provision a dedicated storefront layout
                and matching management dashboard, or explore our{' '}
                <Link to="/solutions" className="text-[#065F46] font-semibold hover:underline">
                  {SEO_SOLUTIONS.length} business solutions
                </Link>{' '}
                and{' '}
                <Link to="/business-software" className="text-[#065F46] font-semibold hover:underline">
                  nationwide location playbooks across Pakistan
                </Link>
                .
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

          {/* Public Marketplaces & Dedicated Verticals */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              to="/services"
              className="group flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#065F46]"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                  <Wrench className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-bold text-[#0F172A] group-hover:text-[#065F46]">
                  Home &amp; Professional Services
                </h3>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Browse verified plumbers, electricians, AC technicians, solar installers &amp; more across Pakistan.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#065F46]">
                Explore Services <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>

            <Link
              to="/properties"
              className="group flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#065F46]"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-bold text-[#0F172A] group-hover:text-[#065F46]">
                  Real Estate &amp; Properties
                </h3>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Discover admin-approved houses, plots, apartments &amp; commercial listings from registered agencies.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#065F46]">
                Browse Properties <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>

            <Link
              to="/register?accountType=restaurant_owner"
              className="group flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#065F46]"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                  <UtensilsCrossed className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-bold text-[#0F172A] group-hover:text-[#065F46]">
                  Restaurants &amp; QR Ordering
                </h3>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Launch table QR menus, kitchen tickets, pickup &amp; manual wallet checkout with proof uploads.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#065F46]">
                Register Restaurant <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleCatalog.map((item) => (
              <article
                key={item.id}
                className="group bg-white border border-[#E2E8F0] hover:border-[#065F46]/45 rounded-xl overflow-hidden flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden bg-slate-100 border-b border-[#E2E8F0]">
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
                    <p className="text-xs font-medium text-[#475569]">
                      {item.categoryLabel} · <span className="font-mono">{item.routeLabel}</span>
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#0F172A] tracking-tight">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#475569] leading-relaxed">{item.description}</p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-1 flex items-center justify-between gap-3 flex-wrap">
                  <Link
                    to={`/register?type=${item.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#065F46] hover:text-[#047857] transition-colors"
                  >
                    Launch Storefront
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                  {getPrimarySolutionSlugForBusinessType(item.id) && (
                    <Link
                      to={`/solutions/${getPrimarySolutionSlugForBusinessType(item.id)}`}
                      className="text-xs font-semibold text-[#475569] hover:text-[#065F46] hover:underline transition-colors"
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

