import { BusinessType } from '../types';
import { FaqSchemaItem } from '../utils/seo';
import {
  ALL_PAKISTAN_PROVINCES,
  getLocationNodeBySlugs,
  PakistanLocationNode,
} from './pakistanHierarchy';

export interface SeoBusinessCategoryMeta {
  slug: string;
  businessType: BusinessType;
  label: string;
  shortLabel: string;
  urduLabel: string;
  romanUrduLabel: string;
  solutionSlug: string;
  keywordPrefix: string;
  painPoint: string;
  coreCapability: string;
  workflows: string[];
}

export const SEO_BUSINESS_CATEGORIES: SeoBusinessCategoryMeta[] = [
  {
    slug: 'online-store-software',
    businessType: 'general_store',
    label: 'Online Store Software',
    shortLabel: 'Online Store',
    urduLabel: 'آن لائن اسٹور سافٹ ویئر',
    romanUrduLabel: 'Online Store Software',
    solutionSlug: 'online-store-builder-pakistan',
    keywordPrefix: 'Online Store Software',
    painPoint: 'Manual WhatsApp order slips, unverified payment screenshots, and stock mismatches',
    coreCapability: 'Mobile-first PKR storefront with Cash on Delivery, EasyPaisa, JazzCash, and store pickup',
    workflows: [
      'Launch a branded storefront link with category filters and guest mobile checkout.',
      'Sync online order deductions immediately with counter inventory.',
      'Verify EasyPaisa, JazzCash, and IBFT screenshots inside your isolated admin panel.',
    ],
  },
  {
    slug: 'shop-management-software',
    businessType: 'general_store',
    label: 'Shop & Kiryana Management Software',
    shortLabel: 'Shop & Kiryana',
    urduLabel: 'دکان اور کریانہ مینجمنٹ',
    romanUrduLabel: 'Dukaan aur Kiryana Software',
    solutionSlug: 'kiryana-general-store-pos-khata',
    keywordPrefix: 'Shop Management Software',
    painPoint: 'Paper Udhaar registers, pricing guesswork across Piece/KG/Litre, and slow checkout queues',
    coreCapability: 'Counter POS billing, multi-unit inventory, supplier purchases, and customer Khata ledger',
    workflows: [
      'Scan barcodes or tap fast items at the counter in English, Urdu, or Roman Urdu.',
      'Track customer Udhaar / Khata balances and partial cash recovery in PKR.',
      'Calculate daily net profit after cost of goods and shop expenses automatically.',
    ],
  },
  {
    slug: 'clothing-store-software',
    businessType: 'clothing',
    label: 'Clothing & Fashion Store Software',
    shortLabel: 'Clothing & Fashion',
    urduLabel: 'کپڑے اور فیشن اسٹور',
    romanUrduLabel: 'Clothing Store Software',
    solutionSlug: 'ecommerce-platform-pakistan',
    keywordPrefix: 'Clothing Store Software',
    painPoint: 'Scattered stitched/unstitched sizes, colors, and unsold seasonal stock',
    coreCapability: 'Variant size/color inventory synced across outlet counters and D2C storefront',
    workflows: [
      'List stitched, unstitched, footwear, and size/color variants with dedicated stock counts.',
      'Publish Eid and seasonal campaign banners with discount coupon codes.',
      'Ship nationwide on COD while offering instant outlet self-pickup.',
    ],
  },
  {
    slug: 'cosmetics-store-software',
    businessType: 'cosmetics',
    label: 'Cosmetics & Beauty Store Software',
    shortLabel: 'Cosmetics & Beauty',
    urduLabel: 'کاسمیٹکس اسٹور سافٹ ویئر',
    romanUrduLabel: 'Cosmetics Store Software',
    solutionSlug: 'retail-shop-management-software',
    keywordPrefix: 'Cosmetics Store Software',
    painPoint: 'Shade mismatches, bundle offers, and supplier cost tracking across imported items',
    coreCapability: 'Shade/brand catalog organization, coupon promos, and counter + web billing',
    workflows: [
      'Organize skincare, fragrance, and shade variants cleanly for mobile shoppers.',
      'Track supplier purchase costs, retail margins, and promo discounts.',
      'Process repeat customer orders faster with saved order histories.',
    ],
  },
  {
    slug: 'electronics-shop-software',
    businessType: 'electronics',
    label: 'Electronics & Appliance Shop Software',
    shortLabel: 'Electronics Shop',
    urduLabel: 'الیکٹرانکس شاپ سافٹ ویئر',
    romanUrduLabel: 'Electronics Shop Software',
    solutionSlug: 'pos-and-sales-management',
    keywordPrefix: 'Electronics Shop Software',
    painPoint: 'High-ticket SKU margins, supplier payables, and accessory stock leakage',
    coreCapability: 'Barcode POS invoicing, purchase cost ledgers, and catalog storefront',
    workflows: [
      'Bill mobiles, accessories, solar gear, and home appliances with instant receipts.',
      'Keep supplier purchase balances and wholesale costs separated from cashier views.',
      'Accept verified IBFT bank transfers and store pickup OTPs for high-value orders.',
    ],
  },
  {
    slug: 'pharmacy-management-software',
    businessType: 'pharmacy',
    label: 'Pharmacy & Medical Store Software',
    shortLabel: 'Pharmacy & Medical',
    urduLabel: 'فارمیسی اور میڈیکل اسٹور',
    romanUrduLabel: 'Pharmacy Management Software',
    solutionSlug: 'pharmacy-medical-store-software',
    keywordPrefix: 'Pharmacy Management Software',
    painPoint: 'Strip vs. box unit pricing errors, distributor bills, and urgent counter queues',
    coreCapability: 'Box/strip/tablet units, supplier purchase ledger, fast POS, and online pharmacy orders',
    workflows: [
      'Bill medicines cleanly by pack, strip, or single unit with automated stock deduction.',
      'Monitor low-stock alerts and distributor credit payables in PKR.',
      'Let local patients order refills online or reserve timed counter pickup.',
    ],
  },
  {
    slug: 'wholesale-management-software',
    businessType: 'wholesaler',
    label: 'Wholesale & Mandi Management Software',
    shortLabel: 'Wholesale & B2B',
    urduLabel: 'ہول سیل اور منڈی سافٹ ویئر',
    romanUrduLabel: 'Wholesale Management Software',
    solutionSlug: 'wholesale-management-software',
    keywordPrefix: 'Wholesale Management Software',
    painPoint: 'Manual carton MOQ spreadsheets, quotation delays, and uncollected retailer Udhaar',
    coreCapability: 'MOQ price lists, B2B quotations convertible into bulk orders, and private supplier costs',
    workflows: [
      'Maintain carton/dozen MOQ rate cards while shielding sensitive purchase costs.',
      'Convert formal B2B quotations directly into bulk invoices with credit tracking.',
      'Reconcile partial buyer settlements inside the Trade Credit Khata ledger.',
    ],
  },
  {
    slug: 'distributor-management-software',
    businessType: 'distributor',
    label: 'Distributor & Supply Chain Software',
    shortLabel: 'Distributor Software',
    urduLabel: 'ڈسٹری بیوٹر مینجمنٹ سافٹ ویئر',
    romanUrduLabel: 'Distributor Software',
    solutionSlug: 'wholesale-management-software',
    keywordPrefix: 'Distributor Management Software',
    painPoint: 'Lost field-order slips, unverified dealer dues, and warehouse stock discrepancies',
    coreCapability: 'Warehouse inventory ledgers, salesperson permissions, and dealer credit accounts',
    workflows: [
      'Assign restricted salesperson permissions for field order entry and buyer management.',
      'Audit warehouse purchase receipts vs. outgoing bulk dispatches.',
      'Review gross margin and outstanding dealer balances by region.',
    ],
  },
  {
    slug: 'small-vendor-khata-software',
    businessType: 'micro_vendor',
    label: 'Small Vendor & Thelay Walay Hisab App',
    shortLabel: 'Small Vendors',
    urduLabel: 'چھوٹے کاروبار اور کھاتہ ایپ',
    romanUrduLabel: 'Chhote Karobar Hisab App',
    solutionSlug: 'small-vendor-khata-app',
    keywordPrefix: 'Small Vendor Khata Software',
    painPoint: 'Lost paper parchi notes for daily cash sales, Udhaar, and morning mandi expenses',
    coreCapability: 'Ultra-simple Aaj Ka Hisab mobile ledger in Urdu, Roman Urdu, and English',
    workflows: [
      'Record quick cash sales, daily expenses, and customer Udhaar in under 10 seconds.',
      'Operate cleanly in Urdu or Roman Urdu on any Android smartphone browser.',
      'View clear daily profit without complicated accounting screens.',
    ],
  },
  {
    slug: 'home-business-software',
    businessType: 'home_seller',
    label: 'Home-Based Seller & WhatsApp Catalog Software',
    shortLabel: 'Home Sellers',
    urduLabel: 'گھریلو کاروبار اور واٹس ایپ اسٹور',
    romanUrduLabel: 'Home Business Storefront',
    solutionSlug: 'home-based-seller-storefront',
    keywordPrefix: 'Home Business Software',
    painPoint: 'Resending 30 photos manually in DMs and losing track of COD or EasyPaisa orders',
    coreCapability: 'Shareable mobile product catalog with built-in cart, COD, and wallet proof upload',
    workflows: [
      'Share one clean storefront link on WhatsApp Status, Instagram, and Facebook.',
      'Collect customer address, delivery fee, and EasyPaisa/JazzCash screenshots cleanly.',
      'Track pending orders, packing status, and home-kitchen or boutique profit.',
    ],
  },
  {
    slug: 'gym-management-software',
    businessType: 'gym',
    label: 'Gym & Fitness Center Management Software',
    shortLabel: 'Gyms & Fitness',
    urduLabel: 'جم اور فٹنس مینجمنٹ سافٹ ویئر',
    romanUrduLabel: 'Gym Management Software',
    solutionSlug: 'gym-management-software',
    keywordPrefix: 'Gym Management Software',
    painPoint: 'Expired memberships slipping past front desk and costly biometric hardware maintenance',
    coreCapability: 'QR attendance check-in, trainer rosters, workout plans, and automated renewal tracking',
    workflows: [
      'Publish a public /gym/your-club showcase with monthly, quarterly, and PT packages.',
      'Check members in via digital QR code right at reception with instant expiry flags.',
      'Track pending monthly dues, admission fees, and trainer payouts in PKR.',
    ],
  },
  {
    slug: 'clinic-management-software',
    businessType: 'clinic',
    label: 'Clinic & Medical Center Management Software',
    shortLabel: 'Clinics & Doctors',
    urduLabel: 'کلینک اور میڈیکل سینٹر سافٹ ویئر',
    romanUrduLabel: 'Clinic Management Software',
    solutionSlug: 'clinic-management-software',
    keywordPrefix: 'Clinic Management Software',
    painPoint: 'Unorganized OPD appointment slips and unprotected access to confidential patient notes',
    coreCapability: 'Public /clinic/ consultation scheduling plus role-isolated patient & doctor visit records',
    workflows: [
      'Display doctor specializations, fees, and consultation hours publicly for online booking.',
      'Keep confidential patient files and doctor clinical notes strictly protected by RBAC.',
      'Record OPD fee collections, walk-in tokens, and clinic revenue summaries.',
    ],
  },
  {
    slug: 'car-wash-management-software',
    businessType: 'carwash',
    label: 'Car Wash & Detailing Management Software',
    shortLabel: 'Car Wash & Detailing',
    urduLabel: 'کار واش اور ڈیٹیلنگ سافٹ ویئر',
    romanUrduLabel: 'Car Wash Management Software',
    solutionSlug: 'car-wash-management-software',
    keywordPrefix: 'Car Wash Management Software',
    painPoint: 'Missed service tickets, bay bottlenecks, and untracked ceramic/detailing repeat customers',
    coreCapability: 'Live wash bay queue cards, vehicle history by plate, and /carwash/ booking links',
    workflows: [
      'Let car owners book wash, polish, or ceramic packages online via /carwash/your-bay.',
      'Track vehicles from Waiting -> Washing -> Drying -> Ready for Pickup.',
      'Maintain service history per vehicle registration and daily bay collection totals.',
    ],
  },
  {
    slug: 'car-dealer-showroom-software',
    businessType: 'car_dealer',
    label: 'Car Dealer & Used-Car Showroom Software',
    shortLabel: 'Car Showrooms',
    urduLabel: 'کار شوروم اور ڈیلر سافٹ ویئر',
    romanUrduLabel: 'Car Showroom Software',
    solutionSlug: 'car-dealer-management-software',
    keywordPrefix: 'Car Dealer Showroom Software',
    painPoint: 'Salespeople or public catalogs accidentally seeing showroom purchase cost or commission splits',
    coreCapability: 'Public /dealer/ vehicle gallery strictly separated from private purchase cost & profit P&L',
    workflows: [
      'Publish clean showroom stock with mileage, model, and inquiry capture at /dealer/your-motors.',
      'Lock purchase cost, denting/repair spend, and net margin behind owner-only permissions.',
      'Manage buyer test-drive leads, token money deposits, and closed deal records.',
    ],
  },
  {
    slug: 'salon-management-software',
    businessType: 'barber_shop',
    label: 'Barber Shop & Salon Management Software',
    shortLabel: 'Salons & Barbers',
    urduLabel: 'باربر شاپ اور سیلون سافٹ ویئر',
    romanUrduLabel: 'Salon Management Software',
    solutionSlug: 'barber-salon-management-software',
    keywordPrefix: 'Salon Management Software',
    painPoint: 'Weekend chair chaos, missed appointments, and manual barber service tallying',
    coreCapability: 'Chair schedule management, grooming packages, walk-in queue, and /barber/ booking page',
    workflows: [
      'Publish haircut, beard, facial, and groom packages online with stylist availability.',
      'Manage walk-in chair assignments alongside pre-booked customer appointments.',
      'Track daily collection by barber, service category, and cash vs. mobile wallet.',
    ],
  },
  {
    slug: 'dairy-milk-shop-software',
    businessType: 'milk_shop',
    label: 'Milk Shop & Dairy Delivery Software',
    shortLabel: 'Milk & Dairy',
    urduLabel: 'ملک شاپ اور ڈیری مینجمنٹ',
    romanUrduLabel: 'Milk Shop & Dairy Software',
    solutionSlug: 'milk-shop-dairy-management-software',
    keywordPrefix: 'Milk Shop Management Software',
    painPoint: 'Morning/evening Litre delivery disputes and time-consuming monthly milk bill calculations',
    coreCapability: 'Shift delivery logs, Litre/Half-Litre rate plans, and automated monthly customer Khata',
    workflows: [
      'Schedule morning and evening milk/yogurt delivery shifts per household route.',
      'Adjust temporary pauses or extra Litre quantities without messing up monthly totals.',
      'Generate clear PKR monthly dairy bills and collect payments via cash or wallets.',
    ],
  },
  {
    slug: 'service-provider-software',
    businessType: 'service_provider',
    label: 'General Service Provider Software',
    shortLabel: 'Service Providers',
    urduLabel: 'سروس پرووائیڈر مینجمنٹ',
    romanUrduLabel: 'Service Provider Software',
    solutionSlug: 'service-repair-center-software',
    keywordPrefix: 'Service Provider Software',
    painPoint: 'Disorganized customer requests, verbal estimates, and delayed job invoicing',
    coreCapability: 'Public /service/ booking portal, formal estimates, technician job cards, and invoices',
    workflows: [
      'Accept booking and quote requests online for AC, plumbing, solar, or IT services.',
      'Convert approved customer quotations into live job cards assigned to technicians.',
      'Track advance deposits, spare parts costs, and final PKR payment collection.',
    ],
  },
  {
    slug: 'repair-center-software',
    businessType: 'repair_service',
    label: 'Repair & Maintenance Center Software',
    shortLabel: 'Repair Centers',
    urduLabel: 'ریپئر اور مینٹیننس سافٹ ویئر',
    romanUrduLabel: 'Repair Center Software',
    solutionSlug: 'service-repair-center-software',
    keywordPrefix: 'Repair Center Software',
    painPoint: 'Untracked workshop devices, missing warranty notes, and delayed status updates',
    coreCapability: 'Ticketed repair workflow from intake and quotation to technician repair and collection',
    workflows: [
      'Log customer device details, issue notes, and diagnostic estimates at intake.',
      'Update repair stage progress and spare part charges cleanly.',
      'Issue clear PKR service receipts with warranty reference notes.',
    ],
  },
  {
    slug: 'mobile-repair-software',
    businessType: 'mobile_repair',
    label: 'Mobile & Electronics Repair Software',
    shortLabel: 'Mobile Repair',
    urduLabel: 'موبائل ریپئرنگ سافٹ ویئر',
    romanUrduLabel: 'Mobile Repair Software',
    solutionSlug: 'service-repair-center-software',
    keywordPrefix: 'Mobile Repair Software',
    painPoint: 'Parts inventory mix-ups, technician assignment confusion, and disputed repair quotes',
    coreCapability: 'Device repair job boards, spare parts invoicing, and customer estimate approvals',
    workflows: [
      'Record IMEI/model, intake condition, and estimated turnaround time per customer.',
      'Track spare screen/battery costs separately from technician labor fees.',
      'Allow online repair inquiry capture via your /service/your-shop page.',
    ],
  },
  {
    slug: 'smb-business-software',
    businessType: 'other_retail',
    label: 'Configurable SMB Business Software',
    shortLabel: 'Custom SMB',
    urduLabel: 'کاروباری مینجمنٹ سافٹ ویئر',
    romanUrduLabel: 'Business Management Software',
    solutionSlug: 'digital-dukaan-pakistan',
    keywordPrefix: 'Business Management Software',
    painPoint: 'Outgrowing notebooks while wanting flexible workflows without enterprise bloat',
    coreCapability: 'Modular POS, storefront, Khata, expenses, and staff permissions configurable in minutes',
    workflows: [
      'Customize your business label, categories, units, and delivery methods in Store Settings.',
      'Keep private cost margins and financial reports restricted to business owners.',
      'Start free for 14 days at Rs. 0 with zero per-order commission.',
    ],
  },
];

export const SEO_BUSINESS_CATEGORY_SLUGS = SEO_BUSINESS_CATEGORIES.map((c) => c.slug);

export function getSeoBusinessCategoryBySlug(slug?: string): SeoBusinessCategoryMeta | undefined {
  const clean = String(slug || '').trim().toLowerCase();
  if (!clean) return undefined;
  return SEO_BUSINESS_CATEGORIES.find((c) => c.slug === clean);
}

/**
 * Curated, high-signal Location + Category combinations guaranteed to have rich localized
 * value and pass Google anti-doorway quality checks (plus any additional combos published
 * via Firestore CMS `seo_location_pages`).
 */
export const FEATURED_CATEGORY_LOCATION_COMBOS: Array<{
  provinceSlug: string;
  locationSlug: string;
  categorySlug: string;
  customInsight: string;
}> = [
  {
    provinceSlug: 'punjab',
    locationSlug: 'rawalpindi',
    categorySlug: 'gym-management-software',
    customInsight:
      'Rawalpindi gyms across Satellite Town, Bahria Town, Chaklala, and Saddar rely on paperless QR attendance and automated PKR fee expiry reminders.',
  },
  {
    provinceSlug: 'punjab',
    locationSlug: 'lahore',
    categorySlug: 'clinic-management-software',
    customInsight:
      'Lahore medical clinics across Johar Town, Gulberg, Model Town, and DHA streamline doctor consultation booking and confidential patient records.',
  },
  {
    provinceSlug: 'sindh',
    locationSlug: 'karachi',
    categorySlug: 'car-wash-management-software',
    customInsight:
      'Karachi car washes and ceramic studios in Clifton, DHA, Gulshan, and PECHS manage multi-bay queues, vehicle service history, and daily PKR collections.',
  },
  {
    provinceSlug: 'punjab',
    locationSlug: 'faisalabad',
    categorySlug: 'pharmacy-management-software',
    customInsight:
      'Faisalabad pharmacies and medical stores along Jinnah Colony, D Ground, and Satiana Road track strip/box stock units and distributor payables cleanly.',
  },
  {
    provinceSlug: 'punjab',
    locationSlug: 'multan',
    categorySlug: 'wholesale-management-software',
    customInsight:
      'Multan wholesalers around Hussain Agahi and Bosan Road issue carton MOQ rate lists, B2B quotations, and retailer credit ledgers in PKR.',
  },
  {
    provinceSlug: 'khyber-pakhtunkhwa',
    locationSlug: 'peshawar',
    categorySlug: 'salon-management-software',
    customInsight:
      'Men’s salons and barber shops in Hayatabad, University Road, and Saddar Peshawar manage stylist chairs, walk-in queues, and online appointments.',
  },
  {
    provinceSlug: 'sindh',
    locationSlug: 'karachi',
    categorySlug: 'online-store-software',
    customInsight:
      'Karachi D2C brands and retail shops run COD, EasyPaisa, JazzCash, and store pickup storefronts synced with Saddar or Clifton outlet stock.',
  },
  {
    provinceSlug: 'punjab',
    locationSlug: 'lahore',
    categorySlug: 'clothing-store-software',
    customInsight:
      'Lahore apparel and boutique brands across Liberty, Gulberg, and Shah Alam manage stitched/unstitched size variants across web and POS.',
  },
  {
    provinceSlug: 'islamabad-capital-territory',
    locationSlug: 'islamabad',
    categorySlug: 'clinic-management-software',
    customInsight:
      'Islamabad sector clinics across F-7, G-9, I-8, and Blue Area accept online consultation slot bookings with strict doctor-only clinical notes privacy.',
  },
  {
    provinceSlug: 'punjab',
    locationSlug: 'sahiwal',
    categorySlug: 'dairy-milk-shop-software',
    customInsight:
      'Sahiwal milk shops and dairy suppliers run daily morning and evening Litre delivery routes with transparent monthly customer ledgers.',
  },
  {
    provinceSlug: 'punjab',
    locationSlug: 'chichawatni',
    categorySlug: 'shop-management-software',
    customInsight:
      'Chichawatni retail stores, kiryana shops, and Ghalla Mandi merchants manage daily counter POS and digital Udhaar Khata in Urdu and Roman Urdu.',
  },
  {
    provinceSlug: 'balochistan',
    locationSlug: 'quetta',
    categorySlug: 'shop-management-software',
    customInsight:
      'Quetta merchants along Jinnah Road and Liaquat Bazaar manage fast mobile counter sales, supplier bills, and customer credit ledgers.',
  },
  {
    provinceSlug: 'sindh',
    locationSlug: 'hyderabad',
    categorySlug: 'pharmacy-management-software',
    customInsight:
      'Hyderabad and Qasimabad medical stores reconcile medicine purchases, strip/box pricing, and daily retail cash collections accurately.',
  },
  {
    provinceSlug: 'punjab',
    locationSlug: 'sialkot',
    categorySlug: 'wholesale-management-software',
    customInsight:
      'Sialkot sports, activewear, and manufacturing suppliers manage B2B price sheets, MOQ tiers, and custom wholesale quotations.',
  },
  {
    provinceSlug: 'punjab',
    locationSlug: 'gujranwala',
    categorySlug: 'distributor-management-software',
    customInsight:
      'Gujranwala appliance and hardware distributors track warehouse stock, field sales teams, and dealer recovery accounts.',
  },
  {
    provinceSlug: 'gilgit-baltistan',
    locationSlug: 'gilgit',
    categorySlug: 'online-store-software',
    customInsight:
      'Gilgit dry fruit, honey, and regional D2C merchants sell across Pakistan with KG/Gram pricing and EasyPaisa/JazzCash/COD checkout.',
  },
  {
    provinceSlug: 'azad-jammu-kashmir',
    locationSlug: 'mirpur-ajk',
    categorySlug: 'salon-management-software',
    customInsight:
      'Mirpur AJK grooming salons and boutiques manage chair booking links, walk-in service menus, and transparent daily staff collections.',
  },
  {
    provinceSlug: 'azad-jammu-kashmir',
    locationSlug: 'muzaffarabad',
    categorySlug: 'pharmacy-management-software',
    customInsight:
      'Muzaffarabad pharmacies along Bank Road and Chehla track daily counter billing, supplier bills, and multi-unit medicine stock.',
  },
];

export interface ResolvedCategoryLocationPage {
  provinceSlug: string;
  provinceName: string;
  location: PakistanLocationNode;
  category: SeoBusinessCategoryMeta;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  heroSummary: string;
  regionalContext: string;
  workflows: string[];
  faqs: FaqSchemaItem[];
  indexEligible: boolean;
  canonicalPath: string;
}

export function resolveCategoryLocationPageData(
  provinceSlug?: string,
  locationSlug?: string,
  categorySlug?: string
): ResolvedCategoryLocationPage | null {
  const location = getLocationNodeBySlugs(provinceSlug, locationSlug);
  const category = getSeoBusinessCategoryBySlug(categorySlug);
  const province = ALL_PAKISTAN_PROVINCES.find(
    (p) => p.slug === String(provinceSlug || '').trim().toLowerCase()
  );
  if (!location || !category || !province) return null;

  const curated = FEATURED_CATEGORY_LOCATION_COMBOS.find(
    (item) =>
      item.provinceSlug === location.provinceSlug &&
      item.locationSlug === location.slug &&
      item.categorySlug === category.slug
  );

  const isEligible = Boolean(curated && location.indexEligible);
  const regionalContext =
    curated?.customInsight ||
    `${category.label} built for merchants in ${location.nameEn} (${location.districtName}, ${location.provinceName}) — solving ${category.painPoint.toLowerCase()} with ${category.coreCapability.toLowerCase()}.`;

  return {
    provinceSlug: province.slug,
    provinceName: province.nameEn,
    location,
    category,
    h1: `${category.keywordPrefix} in ${location.nameEn}, ${location.provinceName}`,
    metaTitle: `${category.keywordPrefix} in ${location.nameEn} | SB Khush`,
    metaDescription: `Run ${category.label.toLowerCase()} for your business in ${location.nameEn} (${location.districtName}, ${location.provinceName}). ${category.coreCapability} in PKR with Urdu, Roman Urdu & English support.`,
    heroSummary: `${regionalContext} Start your 14-day Free Trial at Rs. 0 with zero per-order commission.`,
    regionalContext,
    workflows: [
      ...category.workflows,
      ...(location.localWorkflows || []).slice(0, 2),
    ],
    faqs: [
      {
        q: `Does SB Khush support ${category.shortLabel} businesses in ${location.nameEn}?`,
        a: `Yes. Businesses across ${location.nameEn} (${location.districtName}, ${location.provinceName}) receive dedicated ${category.label.toLowerCase()} pre-configured for PKR billing, local mobile wallets, and role-based team access.`,
      },
      {
        q: `Can ${location.nameEn} shopkeepers or staff use Urdu or Roman Urdu?`,
        a: `Yes. Team dashboards and navigation switch seamlessly between English, Urdu (اردو), and Roman Urdu.`,
      },
      {
        q: `How do I start using ${category.shortLabel} tools in ${location.nameEn}?`,
        a: `Register in under a minute with your business type selected. You receive a 14-day Free Trial at Rs. 0 and plans starting from Rs. 799/month.`,
      },
    ],
    indexEligible: isEligible,
    canonicalPath: `/business-software/${province.slug}/${location.slug}/${category.slug}`,
  };
}
