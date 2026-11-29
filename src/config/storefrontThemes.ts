import { BusinessType, StoreSettings } from '../types';
import { normalizeHexColor } from '../utils/storefrontHero';

export type RetailHeroVariant =
  | 'bazaar_split'
  | 'editorial_lookbook'
  | 'luminous_center'
  | 'tech_grid'
  | 'clinical_clean'
  | 'atelier_warm';

export type CategoryTileShape = 'circle' | 'portrait' | 'square' | 'compact';

export interface StorefrontTrustItem {
  title: string;
  subtitle: string;
}

export interface StorefrontThemeProfile {
  id: BusinessType;
  themeName: string;
  taglineLabel: string;
  isDarkSurface: boolean;
  pageBgClass: string;
  surfaceClass: string;
  surfaceMutedClass: string;
  borderClass: string;
  headingTextClass: string;
  mutedTextClass: string;
  headingFontClass: string;
  bodyFontClass: string;
  defaultPrimary: string;
  defaultAccent: string;
  heroLayout: RetailHeroVariant;
  cardAspectClass: string;
  cardRadiusClass: string;
  categoryTileShape: CategoryTileShape;
  heroEyebrow: string;
  categoriesEyebrow: string;
  categoriesTitle: string;
  trendingEyebrow: string;
  trendingTitle: string;
  promoEyebrow: string;
  promoBgClass: string;
  promoButtonClass: string;
  promoHeadline: (siteName: string) => string;
  promoDescription: (city: string, threshold: number) => string;
  promoButtonText: string;
  bestSellersEyebrow: string;
  bestSellersTitle: string;
  trustItems: [StorefrontTrustItem, StorefrontTrustItem, StorefrontTrustItem, StorefrontTrustItem];
  footerTagline: (siteName: string, city: string) => string;
}

export const STOREFRONT_THEMES: Record<BusinessType, StorefrontThemeProfile> = {
  general_store: {
    id: 'general_store',
    themeName: 'Everyday Bazaar Market',
    taglineLabel: 'Daily Groceries & Essentials',
    isDarkSurface: false,
    pageBgClass: 'bg-[#FAF9F5] text-slate-900',
    surfaceClass: 'bg-white',
    surfaceMutedClass: 'bg-[#F3F1EA]',
    borderClass: 'border-slate-200/90',
    headingTextClass: 'text-slate-950',
    mutedTextClass: 'text-slate-600',
    headingFontClass: 'font-extrabold tracking-tight',
    bodyFontClass: '',
    defaultPrimary: '#065F46',
    defaultAccent: '#D97706',
    heroLayout: 'bazaar_split',
    cardAspectClass: 'aspect-square',
    cardRadiusClass: 'rounded-2xl',
    categoryTileShape: 'circle',
    heroEyebrow: 'Daily Grocery & Household Dispatch',
    categoriesEyebrow: 'Aisles & Departments',
    categoriesTitle: 'Shop by Department',
    trendingEyebrow: 'Fresh Stock & Best Value',
    trendingTitle: 'Popular Everyday Picks',
    promoEyebrow: 'Monthly Ration & Family Packs',
    promoBgClass: 'bg-gradient-to-r from-emerald-950 via-emerald-900 to-slate-950 text-white',
    promoButtonClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
    promoHeadline: (siteName) => `Save More on Weekly Stock-Ups at ${siteName}`,
    promoDescription: (city, threshold) =>
      `Same-day dispatch in ${city} with Cash on Delivery, EasyPaisa, or Rs. 0 Self-Pickup. Free shipping above Rs. ${threshold.toLocaleString('en-PK')}.`,
    promoButtonText: 'Browse Featured Deals',
    bestSellersEyebrow: 'Household Staples',
    bestSellersTitle: 'Repeat Customer Favorites',
    trustItems: [
      { title: 'Nationwide COD', subtitle: 'Pay cash safely at your doorstep' },
      { title: 'EasyPaisa & JazzCash', subtitle: 'Mobile wallets & bank transfer' },
      { title: 'Freshness Checked', subtitle: 'Sealed packs & verified expiry dates' },
      { title: 'Counter Self-Pickup', subtitle: 'Skip queues with QR pickup pass' },
    ],
    footerTagline: (_siteName, city) =>
      `Trusted neighborhood & online mart serving ${city} with groceries, household goods, fast delivery, and self-pickup.`,
  },

  clothing: {
    id: 'clothing',
    themeName: 'Editorial Fashion Atelier',
    taglineLabel: 'Apparel & Seasonal Collections',
    isDarkSurface: false,
    pageBgClass: 'bg-[#FDFBF7] text-stone-900',
    surfaceClass: 'bg-white',
    surfaceMutedClass: 'bg-[#F6F2EA]',
    borderClass: 'border-[#E7E2D8]',
    headingTextClass: 'text-stone-950',
    mutedTextClass: 'text-stone-600',
    headingFontClass: 'font-display-serif font-bold tracking-tight',
    bodyFontClass: '',
    defaultPrimary: '#881337',
    defaultAccent: '#1C1917',
    heroLayout: 'editorial_lookbook',
    cardAspectClass: 'aspect-[4/5]',
    cardRadiusClass: 'rounded-xl',
    categoryTileShape: 'portrait',
    heroEyebrow: 'New Seasonal Lookbook',
    categoriesEyebrow: 'Curated Wardrobe',
    categoriesTitle: 'Explore Collections',
    trendingEyebrow: 'Studio Arrivals',
    trendingTitle: 'Signature Pieces',
    promoEyebrow: 'Limited Atelier Edit',
    promoBgClass: 'bg-gradient-to-r from-[#1C1917] via-[#2E1019] to-[#4C0519] text-stone-50',
    promoButtonClass: 'bg-[#FDFBF7] hover:bg-stone-200 text-stone-950',
    promoHeadline: (siteName) => `Curated Festive & Pret Edits from ${siteName}`,
    promoDescription: (city, threshold) =>
      `Tailored silhouettes, unstitched fabrics, and artisan footwear dispatched from ${city}. Complimentary shipping on orders above Rs. ${threshold.toLocaleString('en-PK')}.`,
    promoButtonText: 'View Featured Edit',
    bestSellersEyebrow: 'Most Requested',
    bestSellersTitle: 'Signature Bestsellers',
    trustItems: [
      { title: 'Size & Fit Guarantee', subtitle: 'Easy 7-day size exchange policy' },
      { title: 'Carefully Tailored', subtitle: 'Verified fabrics & stitched finish' },
      { title: 'Secure Wallets & COD', subtitle: 'EasyPaisa, JazzCash, IBFT or Cash' },
      { title: 'Express Parcel Dispatch', subtitle: 'Tracked delivery across Pakistan' },
    ],
    footerTagline: (_siteName, city) =>
      `Contemporary eastern & modern apparel boutique shipping nationwide from ${city} with easy size exchanges.`,
  },

  cosmetics: {
    id: 'cosmetics',
    themeName: 'Lumière Beauty Apothecary',
    taglineLabel: 'Skincare, Makeup & Fragrance',
    isDarkSurface: false,
    pageBgClass: 'bg-[#FFF9FA] text-stone-900',
    surfaceClass: 'bg-white',
    surfaceMutedClass: 'bg-[#FDF0F3]',
    borderClass: 'border-rose-100',
    headingTextClass: 'text-stone-950',
    mutedTextClass: 'text-stone-600',
    headingFontClass: 'font-display-cormorant font-bold tracking-tight',
    bodyFontClass: 'font-body-dm',
    defaultPrimary: '#9D174D',
    defaultAccent: '#BE185D',
    heroLayout: 'luminous_center',
    cardAspectClass: 'aspect-[4/5]',
    cardRadiusClass: 'rounded-2xl',
    categoryTileShape: 'circle',
    heroEyebrow: 'Authentic Beauty & Rituals',
    categoriesEyebrow: 'Beauty Regimens',
    categoriesTitle: 'Shop by Ritual',
    trendingEyebrow: 'Top Rated Formulas',
    trendingTitle: 'Trending Skincare & Shades',
    promoEyebrow: 'Glow & Gift Sets',
    promoBgClass: 'bg-gradient-to-r from-[#4A0D25] via-[#701A3E] to-[#2B0917] text-rose-50',
    promoButtonClass: 'bg-rose-100 hover:bg-white text-rose-950',
    promoHeadline: (siteName) => `100% Authentic Skincare & Shades at ${siteName}`,
    promoDescription: (city, threshold) =>
      `Batch-verified cosmetics, serums, and fragrances shipped in protective cushioning from ${city}. Free delivery over Rs. ${threshold.toLocaleString('en-PK')}.`,
    promoButtonText: 'Explore Beauty Deals',
    bestSellersEyebrow: 'Cult Classics',
    bestSellersTitle: 'Most Loved Formulas',
    trustItems: [
      { title: 'Batch Verified Authentic', subtitle: 'Sealed original beauty & skincare' },
      { title: 'Protective Cushioning', subtitle: 'Safe glass-bottle packaging' },
      { title: 'COD & Digital Wallets', subtitle: 'Pay on delivery or mobile wallet' },
      { title: 'Shade & Routine Help', subtitle: 'Direct WhatsApp beauty guidance' },
    ],
    footerTagline: (_siteName, city) =>
      `Authentic skincare, cosmetics, and fragrances curated in ${city} with batch-checked seals and cushioned nationwide shipping.`,
  },

  electronics: {
    id: 'electronics',
    themeName: 'Precision Tech Showroom',
    taglineLabel: 'Smart Devices & Genuine Accessories',
    isDarkSurface: false,
    pageBgClass: 'bg-[#F8FAFC] text-slate-900',
    surfaceClass: 'bg-white',
    surfaceMutedClass: 'bg-slate-100',
    borderClass: 'border-slate-200',
    headingTextClass: 'text-slate-950',
    mutedTextClass: 'text-slate-600',
    headingFontClass: 'font-display-grotesk font-bold tracking-tight',
    bodyFontClass: '',
    defaultPrimary: '#1D4ED8',
    defaultAccent: '#0EA5E9',
    heroLayout: 'tech_grid',
    cardAspectClass: 'aspect-[4/3]',
    cardRadiusClass: 'rounded-xl',
    categoryTileShape: 'square',
    heroEyebrow: 'Official Warranty & Sealed Stock',
    categoriesEyebrow: 'Hardware Categories',
    categoriesTitle: 'Browse Tech & Gear',
    trendingEyebrow: 'New Spec Releases',
    trendingTitle: 'Featured Hardware',
    promoEyebrow: 'Showroom Tech Offers',
    promoBgClass: 'bg-gradient-to-r from-[#0B1120] via-[#172554] to-[#0F172A] text-white',
    promoButtonClass: 'bg-sky-400 hover:bg-sky-300 text-slate-950',
    promoHeadline: (siteName) => `Genuine Devices & Official Warranty at ${siteName}`,
    promoDescription: (city, threshold) =>
      `Box-packed smartphones, audio gear, chargers, and accessories from ${city} with invoice warranty. Free insured shipping above Rs. ${threshold.toLocaleString('en-PK')}.`,
    promoButtonText: 'Inspect Featured Gear',
    bestSellersEyebrow: 'Top Rated Hardware',
    bestSellersTitle: 'Highest Rated Tech',
    trustItems: [
      { title: 'Brand Warranty', subtitle: 'Official serial & invoice coverage' },
      { title: 'Sealed Box Dispatch', subtitle: 'Tamper-checked electronics packing' },
      { title: 'IBFT, Wallet & COD', subtitle: 'Safe bank transfer or cash options' },
      { title: 'Counter Store Pickup', subtitle: 'Inspect & collect in person' },
    ],
    footerTagline: (_siteName, city) =>
      `Authorized electronics, smartphones, and genuine accessories desk in ${city} with invoice-backed warranty support.`,
  },

  pharmacy: {
    id: 'pharmacy',
    themeName: 'Clinical Care Dispensary',
    taglineLabel: 'Medicines, Wellness & Health Care',
    isDarkSurface: false,
    pageBgClass: 'bg-[#F4FAFB] text-slate-900',
    surfaceClass: 'bg-white',
    surfaceMutedClass: 'bg-[#E8F5F6]',
    borderClass: 'border-teal-200/80',
    headingTextClass: 'text-slate-950',
    mutedTextClass: 'text-slate-600',
    headingFontClass: 'font-display-manrope font-extrabold tracking-tight',
    bodyFontClass: 'font-body-manrope',
    defaultPrimary: '#0F766E',
    defaultAccent: '#0284C7',
    heroLayout: 'clinical_clean',
    cardAspectClass: 'aspect-square',
    cardRadiusClass: 'rounded-xl',
    categoryTileShape: 'square',
    heroEyebrow: 'Licensed Health & Wellness Store',
    categoriesEyebrow: 'Health Care Sections',
    categoriesTitle: 'Shop by Health Need',
    trendingEyebrow: 'Daily Wellness Stock',
    trendingTitle: 'Essential Medicines & Care',
    promoEyebrow: 'Temperature & Expiry Monitored',
    promoBgClass: 'bg-gradient-to-r from-[#0F4C5C] via-[#0F766E] to-[#115E59] text-white',
    promoButtonClass: 'bg-white hover:bg-teal-50 text-teal-950',
    promoHeadline: (siteName) => `Reliable Pharmacy & Wellness Care at ${siteName}`,
    promoDescription: (city, threshold) =>
      `Genuine wellness supplies, supplements, and daily health essentials dispatched quickly across ${city}. Free delivery over Rs. ${threshold.toLocaleString('en-PK')}.`,
    promoButtonText: 'Browse Health Essentials',
    bestSellersEyebrow: 'Trusted Daily Care',
    bestSellersTitle: 'Most Ordered Care Items',
    trustItems: [
      { title: 'Expiry Verified Stock', subtitle: 'Batch-tracked authentic supplies' },
      { title: 'Priority City Dispatch', subtitle: 'Rapid pharmacy courier & pickup' },
      { title: 'Pharmacist WhatsApp', subtitle: 'Confirm items & dosage availability' },
      { title: 'Sealed Hygiene Packing', subtitle: 'Tamper-evident medical parcels' },
    ],
    footerTagline: (_siteName, city) =>
      `Clean, reliable pharmacy & wellness store serving ${city} with authentic healthcare essentials and fast doorstep delivery.`,
  },

  gym: {
    id: 'gym',
    themeName: 'Iron & Performance Athletics',
    taglineLabel: 'Strength Training & Conditioning',
    isDarkSurface: true,
    pageBgClass: 'bg-[#0B0F19] text-slate-100',
    surfaceClass: 'bg-[#131A2A]',
    surfaceMutedClass: 'bg-[#1B2438]',
    borderClass: 'border-slate-800',
    headingTextClass: 'text-white',
    mutedTextClass: 'text-slate-300',
    headingFontClass: 'font-display-oswald uppercase tracking-wide font-bold',
    bodyFontClass: '',
    defaultPrimary: '#16A34A',
    defaultAccent: '#EAB308',
    heroLayout: 'tech_grid',
    cardAspectClass: 'aspect-[4/3]',
    cardRadiusClass: 'rounded-xl',
    categoryTileShape: 'square',
    heroEyebrow: 'Membership Plans & Coaching',
    categoriesEyebrow: 'Training Programs',
    categoriesTitle: 'Membership Tiers',
    trendingEyebrow: 'Memberships & Passes',
    trendingTitle: 'Choose Your Training Plan',
    promoEyebrow: 'Free Trial & Locker Access',
    promoBgClass: 'bg-[#131A2A] border border-slate-800 text-white',
    promoButtonClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
    promoHeadline: (siteName) => `Train Consistently at ${siteName}`,
    promoDescription: (city) =>
      `Modern strength & cardio floor in ${city} with QR reception check-in and certified coaching.`,
    promoButtonText: 'Book Trial Session',
    bestSellersEyebrow: 'Club Facilities',
    bestSellersTitle: 'Facility Highlights',
    trustItems: [
      { title: 'QR Member Check-In', subtitle: 'Instant digital attendance pass' },
      { title: 'Certified Trainers', subtitle: 'Structured workout supervision' },
      { title: 'Flexible Plan Cycles', subtitle: 'Monthly, quarterly & annual passes' },
      { title: 'Separate Shifts', subtitle: 'Dedicated morning & evening hours' },
    ],
    footerTagline: (_siteName, city) =>
      `Performance fitness center in ${city} offering flexible memberships, trainer coaching, and instant QR access.`,
  },

  clinic: {
    id: 'clinic',
    themeName: 'CareFirst Medical Specialist',
    taglineLabel: 'Appointments & Specialist Care',
    isDarkSurface: false,
    pageBgClass: 'bg-[#F7FAFC] text-slate-900',
    surfaceClass: 'bg-white',
    surfaceMutedClass: 'bg-[#EEF6FB]',
    borderClass: 'border-sky-200/80',
    headingTextClass: 'text-slate-950',
    mutedTextClass: 'text-slate-600',
    headingFontClass: 'font-display-manrope font-extrabold tracking-tight',
    bodyFontClass: 'font-body-manrope',
    defaultPrimary: '#0369A1',
    defaultAccent: '#0F766E',
    heroLayout: 'clinical_clean',
    cardAspectClass: 'aspect-[4/3]',
    cardRadiusClass: 'rounded-2xl',
    categoryTileShape: 'square',
    heroEyebrow: 'Outpatient Clinic & Consultations',
    categoriesEyebrow: 'Medical Specialists',
    categoriesTitle: 'Doctors & Consultation Timings',
    trendingEyebrow: 'OPD Schedule',
    trendingTitle: 'Available Specialists',
    promoEyebrow: 'Private & Audit-Protected',
    promoBgClass: 'bg-gradient-to-r from-[#0C4A6E] to-[#0F766E] text-white',
    promoButtonClass: 'bg-white hover:bg-sky-50 text-sky-950',
    promoHeadline: (siteName) => `Book Your OPD Slot Online at ${siteName}`,
    promoDescription: (city) =>
      `Reserve confirmed doctor consultation slots in ${city} with private patient records and zero waiting-room guesswork.`,
    promoButtonText: 'Request Appointment',
    bestSellersEyebrow: 'Clinic Standards',
    bestSellersTitle: 'Patient Care Promise',
    trustItems: [
      { title: 'Confirmed OPD Slots', subtitle: 'Scheduled times with less waiting' },
      { title: 'Private Records', subtitle: 'Patient notes never exposed publicly' },
      { title: 'Clear Fee Schedule', subtitle: 'Transparent PKR consultation fees' },
      { title: 'Reception WhatsApp', subtitle: 'Direct follow-up confirmation' },
    ],
    footerTagline: (_siteName, city) =>
      `Patient-focused outpatient clinic in ${city} offering online appointment requests and privacy-isolated care records.`,
  },

  carwash: {
    id: 'carwash',
    themeName: 'HydroGloss Auto Spa',
    taglineLabel: 'Detailing, Ceramic & Express Wash',
    isDarkSurface: false,
    pageBgClass: 'bg-[#F1F5F9] text-slate-900',
    surfaceClass: 'bg-white',
    surfaceMutedClass: 'bg-sky-50',
    borderClass: 'border-slate-200',
    headingTextClass: 'text-slate-950',
    mutedTextClass: 'text-slate-600',
    headingFontClass: 'font-display-outfit font-bold tracking-tight',
    bodyFontClass: '',
    defaultPrimary: '#0284C7',
    defaultAccent: '#0F172A',
    heroLayout: 'tech_grid',
    cardAspectClass: 'aspect-[4/3]',
    cardRadiusClass: 'rounded-2xl',
    categoryTileShape: 'square',
    heroEyebrow: 'Express Bay & Detailing Studio',
    categoriesEyebrow: 'Service Menu',
    categoriesTitle: 'Wash & Detailing Packages',
    trendingEyebrow: 'Live Service Bays',
    trendingTitle: 'Auto Care Packages',
    promoEyebrow: 'Pre-Book Your Bay',
    promoBgClass: 'bg-gradient-to-r from-[#0F172A] via-[#0369A1] to-[#0284C7] text-white',
    promoButtonClass: 'bg-white hover:bg-sky-50 text-slate-950',
    promoHeadline: (siteName) => `Skip the Queue at ${siteName}`,
    promoDescription: (city) =>
      `Reserve your car wash or ceramic detailing bay in ${city} with live vehicle plate tracking.`,
    promoButtonText: 'Book Bay Slot',
    bestSellersEyebrow: 'Studio Standards',
    bestSellersTitle: 'Why Drivers Choose Us',
    trustItems: [
      { title: 'Live Queue Tracking', subtitle: 'Organized bay job cards by plate' },
      { title: 'pH-Neutral Foam', subtitle: 'Clear-coat safe detailing chemistry' },
      { title: 'Sedan, SUV & Bike', subtitle: 'Tailored pricing per vehicle class' },
      { title: 'Digital Receipts', subtitle: 'Cash, EasyPaisa & JazzCash accepted' },
    ],
    footerTagline: (_siteName, city) =>
      `Modern car wash & auto detailing station in ${city} with scheduled bay slots and multi-vehicle care packages.`,
  },

  car_dealer: {
    id: 'car_dealer',
    themeName: 'Signature Auto Motors',
    taglineLabel: 'Inspected Used & Showroom Vehicles',
    isDarkSurface: false,
    pageBgClass: 'bg-[#F8F7F4] text-stone-900',
    surfaceClass: 'bg-white',
    surfaceMutedClass: 'bg-stone-100',
    borderClass: 'border-stone-200',
    headingTextClass: 'text-stone-950',
    mutedTextClass: 'text-stone-600',
    headingFontClass: 'font-display-outfit font-extrabold tracking-tight',
    bodyFontClass: '',
    defaultPrimary: '#B45309',
    defaultAccent: '#0F172A',
    heroLayout: 'tech_grid',
    cardAspectClass: 'aspect-[16/10]',
    cardRadiusClass: 'rounded-xl',
    categoryTileShape: 'square',
    heroEyebrow: 'Verified Showroom Inventory',
    categoriesEyebrow: 'Showroom Stock',
    categoriesTitle: 'Inspected Showroom Vehicles',
    trendingEyebrow: 'Ready For Transfer',
    trendingTitle: 'Available Vehicles',
    promoEyebrow: 'Test Drive & Inspection Desk',
    promoBgClass: 'bg-gradient-to-r from-[#0C1018] via-[#1C1917] to-[#292524] text-white',
    promoButtonClass: 'bg-amber-500 hover:bg-amber-400 text-stone-950',
    promoHeadline: (siteName) => `Transparent Vehicle Deals at ${siteName}`,
    promoDescription: (city) =>
      `Browse verified mileage, city registration, and schedule test drives directly with our ${city} showroom team.`,
    promoButtonText: 'Book Test Drive',
    bestSellersEyebrow: 'Buyer Assurance',
    bestSellersTitle: 'Showroom Guarantees',
    trustItems: [
      { title: 'Document Verification', subtitle: 'Complete file & biometric support' },
      { title: 'Test Drive Booking', subtitle: 'Schedule showroom inspections online' },
      { title: 'Transparent Specs', subtitle: 'Verified mileage, city & engine info' },
      { title: 'Token & Transfer Desk', subtitle: 'Structured sale & deal closure' },
    ],
    footerTagline: (_siteName, city) =>
      `Trusted automobile showroom in ${city} offering inspected vehicles, test drives, and complete transfer documentation.`,
  },

  barber_shop: {
    id: 'barber_shop',
    themeName: 'Heritage Grooming Lounge',
    taglineLabel: 'Haircuts, Beard Craft & Men\'s Grooming',
    isDarkSurface: true,
    pageBgClass: 'bg-[#141210] text-stone-100',
    surfaceClass: 'bg-[#1F1C18]',
    surfaceMutedClass: 'bg-[#292524]',
    borderClass: 'border-stone-800',
    headingTextClass: 'text-stone-50',
    mutedTextClass: 'text-stone-300',
    headingFontClass: 'font-display-serif font-bold tracking-tight',
    bodyFontClass: '',
    defaultPrimary: '#292524',
    defaultAccent: '#D97706',
    heroLayout: 'atelier_warm',
    cardAspectClass: 'aspect-[4/3]',
    cardRadiusClass: 'rounded-xl',
    categoryTileShape: 'square',
    heroEyebrow: 'Master Barbers & Grooming Desk',
    categoriesEyebrow: 'Salon Menu',
    categoriesTitle: 'Services & Grooming Packages',
    trendingEyebrow: 'Signature Craft',
    trendingTitle: 'Popular Chair Services',
    promoEyebrow: 'Online Chair Reservation',
    promoBgClass: 'bg-[#1F1C18] border border-stone-800 text-stone-100',
    promoButtonClass: 'bg-amber-500 hover:bg-amber-400 text-stone-950',
    promoHeadline: (siteName) => `Reserve Your Chair Online at ${siteName}`,
    promoDescription: (city) =>
      `Skip waiting lines in ${city}. Pick your favorite master barber, grooming package, and convenient time slot in seconds.`,
    promoButtonText: 'Book Appointment',
    bestSellersEyebrow: 'Lounge Standards',
    bestSellersTitle: 'Why Gentlemen Choose Us',
    trustItems: [
      { title: 'Sanitized Tools', subtitle: 'Fresh blades & UV-sterilized kits' },
      { title: 'Master Barbers', subtitle: 'Specialist fade, beard & facial artists' },
      { title: 'Zero Wait Slots', subtitle: 'Online chair booking & WhatsApp confirm' },
      { title: 'Transparent Menu', subtitle: 'Fixed PKR service rates upfront' },
    ],
    footerTagline: (_siteName, city) =>
      `Classic & contemporary men's grooming salon in ${city} with online chair reservations and verified service rates.`,
  },

  milk_shop: {
    id: 'milk_shop',
    themeName: 'Fresh Creamery & Dairy',
    taglineLabel: 'Farm-Fresh Milk, Dahi & Desi Ghee',
    isDarkSurface: false,
    pageBgClass: 'bg-[#F7FBF8] text-slate-900',
    surfaceClass: 'bg-white',
    surfaceMutedClass: 'bg-[#ECF7F0]',
    borderClass: 'border-emerald-200/80',
    headingTextClass: 'text-slate-950',
    mutedTextClass: 'text-slate-600',
    headingFontClass: 'font-extrabold tracking-tight',
    bodyFontClass: '',
    defaultPrimary: '#047857',
    defaultAccent: '#F59E0B',
    heroLayout: 'bazaar_split',
    cardAspectClass: 'aspect-square',
    cardRadiusClass: 'rounded-2xl',
    categoryTileShape: 'circle',
    heroEyebrow: 'Morning & Evening Farm Dispatch',
    categoriesEyebrow: 'Dairy Counter',
    categoriesTitle: 'Shop Fresh Dairy',
    trendingEyebrow: 'Daily Milk & Creamery',
    trendingTitle: 'Fresh Today',
    promoEyebrow: 'Daily Doorstep Milk Plans',
    promoBgClass: 'bg-gradient-to-r from-[#064E3B] via-[#047857] to-[#065F46] text-white',
    promoButtonClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
    promoHeadline: (siteName) => `Start Morning & Evening Milk Delivery with ${siteName}`,
    promoDescription: (city, threshold) =>
      `Pure buffalo & cow milk, fresh dahi, makhan, and desi ghee delivered across ${city}. Free delivery over Rs. ${threshold.toLocaleString('en-PK')}.`,
    promoButtonText: 'Join Milk Plan',
    bestSellersEyebrow: 'Family Essentials',
    bestSellersTitle: 'Most Ordered Dairy Items',
    trustItems: [
      { title: 'Lactometer Checked', subtitle: 'Pure chilled milk with zero additives' },
      { title: 'Twice-Daily Routes', subtitle: 'Morning 6–9 AM & evening 5–8 PM' },
      { title: 'Flexible Plans', subtitle: 'Daily, weekly & monthly subscriptions' },
      { title: 'Digital & Cash', subtitle: 'Monthly ledger, COD, EasyPaisa & JazzCash' },
    ],
    footerTagline: (_siteName, city) =>
      `Neighborhood dairy & milk delivery store in ${city} offering pure milk subscriptions, yogurt, butter, and desi ghee.`,
  },

  other_retail: {
    id: 'other_retail',
    themeName: 'Modern Heritage Boutique',
    taglineLabel: 'Curated Goods & Specialty Retail',
    isDarkSurface: false,
    pageBgClass: 'bg-[#FAF8F5] text-slate-900',
    surfaceClass: 'bg-white',
    surfaceMutedClass: 'bg-[#F2EFE9]',
    borderClass: 'border-stone-200/90',
    headingTextClass: 'text-slate-950',
    mutedTextClass: 'text-slate-600',
    headingFontClass: 'font-extrabold tracking-tight',
    bodyFontClass: 'font-body-dm',
    defaultPrimary: '#1E293B',
    defaultAccent: '#B45309',
    heroLayout: 'atelier_warm',
    cardAspectClass: 'aspect-square',
    cardRadiusClass: 'rounded-2xl',
    categoryTileShape: 'square',
    heroEyebrow: 'Curated Specialty Catalog',
    categoriesEyebrow: 'Shop Selections',
    categoriesTitle: 'Browse Collections',
    trendingEyebrow: 'Featured Selection',
    trendingTitle: 'Latest Store Arrivals',
    promoEyebrow: 'Storewide Offers',
    promoBgClass: 'bg-gradient-to-r from-slate-900 via-stone-900 to-slate-950 text-white',
    promoButtonClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
    promoHeadline: (siteName) => `Handpicked Quality Goods at ${siteName}`,
    promoDescription: (city, threshold) =>
      `Order online for nationwide Cash on Delivery or collect directly from our ${city} counter. Free shipping above Rs. ${threshold.toLocaleString('en-PK')}.`,
    promoButtonText: 'Explore Catalog',
    bestSellersEyebrow: 'Customer Favorites',
    bestSellersTitle: 'Most Popular Picks',
    trustItems: [
      { title: 'Nationwide COD', subtitle: 'Reliable door-to-door courier' },
      { title: 'Wallets & Bank IBFT', subtitle: 'EasyPaisa, JazzCash & direct transfer' },
      { title: '7-Day Exchange', subtitle: 'Clear customer care support' },
      { title: 'Store Self-Pickup', subtitle: 'Collect fast from our counter' },
    ],
    footerTagline: (_siteName, city) =>
      `Specialty Pakistani retail storefront based in ${city} with nationwide delivery, digital wallets, and self-pickup.`,
  },
};

export function getStorefrontTheme(businessType?: BusinessType | string | null): StorefrontThemeProfile {
  if (businessType && businessType in STOREFRONT_THEMES) {
    return STOREFRONT_THEMES[businessType as BusinessType];
  }
  return STOREFRONT_THEMES.general_store;
}

export function resolveThemeColors(
  theme: StorefrontThemeProfile,
  settings?: Pick<StoreSettings, 'primaryColor' | 'accentColor'> | null
): { primaryColor: string; accentColor: string } {
  const rawPrimary = normalizeHexColor(settings?.primaryColor, '');
  const rawAccent = normalizeHexColor(settings?.accentColor, '');

  // If merchant kept the starter default (#065f46) on a specialized industry theme,
  // apply that industry's distinct signature brand color while preserving custom overrides.
  const isStarterDefaultPrimary = !rawPrimary || rawPrimary === '#065f46';
  const primaryColor =
    theme.id !== 'general_store' && isStarterDefaultPrimary
      ? theme.defaultPrimary
      : rawPrimary || theme.defaultPrimary;

  const isStarterDefaultAccent = !rawAccent || rawAccent === '#b45309';
  const accentColor =
    theme.id !== 'general_store' && isStarterDefaultAccent
      ? theme.defaultAccent
      : rawAccent || theme.defaultAccent;

  return { primaryColor, accentColor };
}
