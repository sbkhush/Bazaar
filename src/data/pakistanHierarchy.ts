import { FaqSchemaItem } from '../utils/seo';

export type LocationLevel =
  | 'country'
  | 'province'
  | 'division'
  | 'district'
  | 'tehsil'
  | 'city'
  | 'town';

export interface PakistanProvinceMeta {
  slug: string;
  nameEn: string;
  nameUr: string;
  nameRomanUrdu: string;
  shortProvinceCode: string;
  capitalName: string;
  eyebrow: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  heroSummary: string;
  commercialProfile: string;
  divisions: string[];
  keyIndustries: string[];
  localWorkflows: string[];
  faqs: FaqSchemaItem[];
  indexEligible: boolean;
}

export interface PakistanLocationNode {
  id: string;
  slug: string;
  level: Exclude<LocationLevel, 'country' | 'province'>;
  nameEn: string;
  nameUr: string;
  nameRomanUrdu: string;
  provinceSlug: string;
  provinceName: string;
  divisionName: string;
  districtName: string;
  tehsilName?: string;
  parentId: string;
  isMajorCommercialHub: boolean;
  /**
   * Determines whether this node has enough verified, unique regional trade context
   * to be indexed in Google & included in XML sitemaps. Thin entries remain browseable
   * in the directory & onboarding selector with `noindex, follow` until enriched.
   */
  indexEligible: boolean;
  heroSummary: string;
  commercialProfile?: string;
  tradeHubs?: string[];
  localWorkflows?: string[];
  recommendedIndustries?: Array<{
    categorySlug: string;
    label: string;
    solutionSlug: string;
    useCase: string;
  }>;
  faqs?: FaqSchemaItem[];
  relatedLocationSlugs?: string[];
  relatedGuideSlugs?: string[];
}

export const ALL_PAKISTAN_PROVINCES: PakistanProvinceMeta[] = [
  {
    slug: 'punjab',
    nameEn: 'Punjab',
    nameUr: 'پنجاب',
    nameRomanUrdu: 'Punjab',
    shortProvinceCode: 'Punjab',
    capitalName: 'Lahore',
    eyebrow: 'Punjab · Nationwide Business Cloud',
    h1: 'Business, Ecommerce & POS Software Across Punjab',
    metaTitle: 'Shop, Ecommerce & POS Management Software in Punjab | SB Khush',
    metaDescription:
      'Complete online store builder, POS counter billing, customer Khata ledger & industry software for retail, pharmacies, gyms, clinics, dairy & wholesalers across Punjab.',
    heroSummary:
      'Powering kiryana stores, textile wholesalers, medical centers, dairy suppliers, gyms, and service workshops across all 10 divisions, 41 districts, and tehsils of Punjab.',
    commercialProfile:
      'Punjab drives Pakistan’s dense retail, agri-dairy, textile manufacturing, wholesale mandi, and urban service economy—from Lahore, Faisalabad, Rawalpindi, Multan, Gujranwala, and Sialkot to Sahiwal, Chichawatni, Bahawalpur, Sargodha, and Dera Ghazi Khan.',
    divisions: [
      'Lahore',
      'Rawalpindi',
      'Faisalabad',
      'Multan',
      'Gujranwala',
      'Gujrat',
      'Sargodha',
      'Bahawalpur',
      'Sahiwal',
      'Dera Ghazi Khan',
    ],
    keyIndustries: [
      'Retail & Kiryana POS',
      'Textile, Clothing & Footwear',
      'Wholesale Mandis & Distributors',
      'Milk Shops & Daily Dairy Routes',
      'Pharmacies, Clinics & Gyms',
      'Auto Showrooms & Car Washes',
    ],
    localWorkflows: [
      'Switch staff dashboards cleanly between English, Urdu (اردو), and Roman Urdu.',
      'Run counter barcode POS synced live with COD, EasyPaisa, JazzCash & self-pickup store orders.',
      'Manage B2B mandi rate lists, seasonal fashion variants, and daily milk delivery shifts in PKR.',
    ],
    faqs: [
      {
        q: 'Does SB Khush cover smaller tehsils and towns across Punjab outside major cities?',
        a: 'Yes. Businesses in any district, tehsil, or town of Punjab—including Sahiwal, Chichawatni, Okara, Vehari, Jhelum, Chakwal, Attock, and Bahawalnagar—operate on the exact same cloud platform.',
      },
      {
        q: 'Can Punjab wholesalers and kiryana merchants track customer Udhaar / Khata?',
        a: 'Yes. Digital Khata tracks customer receivables, partial settlements, and daily dairy/retail credit balances accurately in PKR.',
      },
      {
        q: 'Are Urdu and Roman Urdu interfaces supported for Punjab shop staff?',
        a: 'Yes. Store owners and cashiers can switch between English, Urdu, and Roman Urdu anytime.',
      },
    ],
    indexEligible: true,
  },
  {
    slug: 'sindh',
    nameEn: 'Sindh',
    nameUr: 'سندھ',
    nameRomanUrdu: 'Sindh',
    shortProvinceCode: 'Sindh',
    capitalName: 'Karachi',
    eyebrow: 'Sindh · Port Trade & Urban Commerce Cloud',
    h1: 'Ecommerce, Wholesale & Shop Management Software in Sindh',
    metaTitle: 'Ecommerce, POS & Business Management Software in Sindh | SB Khush',
    metaDescription:
      'Run online stores, port wholesale distribution, clinics, salons, car washes & retail POS software across Karachi, Hyderabad, Sukkur, Larkana & all districts of Sindh.',
    heroSummary:
      'Built for Karachi’s import wholesale corridors, Hyderabad’s bazaars, and Sukkur, Larkana, Shaheed Benazirabad, and Mirpur Khas trade centers.',
    commercialProfile:
      'Sindh combines Pakistan’s largest commercial port city with thriving regional agricultural and retail trade corridors across Hyderabad, Sukkur, Larkana, Jamshoro, Kotri, Nawabshah, Thatta, Badin, and Tharparkar.',
    divisions: ['Karachi', 'Hyderabad', 'Sukkur', 'Larkana', 'Mirpur Khas', 'Shaheed Benazirabad'],
    keyIndustries: [
      'Port Wholesalers & Importers',
      'Apparel, Cosmetics & D2C Stores',
      'Electronics & Mobile Accessories',
      'Clinics, Pharmacies & Diagnostic Centers',
      'Car Wash, Detailing & Auto Services',
    ],
    localWorkflows: [
      'Protect landed import and supplier costs behind owner-only permissions while showing B2B MOQ tiers.',
      'Offer neighborhood timed store pickup slots and Cash on Delivery across Karachi and interior Sindh.',
      'Verify EasyPaisa, JazzCash, and bank IBFT payment screenshots inside each isolated tenant dashboard.',
    ],
    faqs: [
      {
        q: 'Can Karachi and interior Sindh wholesalers manage multi-tier carton pricing?',
        a: 'Yes. Wholesaler and Distributor modes support carton/MOQ pricing tiers, formal quotations, and buyer credit limits.',
      },
      {
        q: 'Does SB Khush work for businesses across Sukkur, Hyderabad, and Larkana?',
        a: 'Yes. Every Sindh city, taluka, and town gets full access to online stores, counter POS, Khata, and service portals.',
      },
      {
        q: 'How much does SB Khush cost per month in PKR?',
        a: 'Every business starts with guided onboarding (contact us for pricing), with Contact us for finalized pricing and contact us for pricing.',
      },
    ],
    indexEligible: true,
  },
  {
    slug: 'khyber-pakhtunkhwa',
    nameEn: 'Khyber Pakhtunkhwa',
    nameUr: 'خیبر پختونخوا',
    nameRomanUrdu: 'Khyber Pakhtunkhwa',
    shortProvinceCode: 'Khyber Pakhtunkhwa',
    capitalName: 'Peshawar',
    eyebrow: 'Khyber Pakhtunkhwa · Regional Commerce & Service Cloud',
    h1: 'Shop, Salon, Clinic & Ecommerce Software in Khyber Pakhtunkhwa',
    metaTitle: 'POS, Shop & Ecommerce Management Software in KPK | SB Khush',
    metaDescription:
      'Cloud POS billing, online stores, salon & clinic booking, pharmacy stock & Khata software for Peshawar, Mardan, Abbottabad, Swat, Kohat & all districts of KPK.',
    heroSummary:
      'Helping retail shops, salons, medical stores, electronics traders, and service providers digitize across Peshawar, Hazara, Malakand, Mardan, Kohat, Bannu, and D.I. Khan divisions.',
    commercialProfile:
      'Khyber Pakhtunkhwa sustains active wholesale bazaars, border-corridor electronics and hardware trade, Hazara & Malakand tourism hospitality, and rapidly growing urban salon, pharmacy, and clinic ecosystems.',
    divisions: ['Peshawar', 'Mardan', 'Hazara', 'Malakand', 'Kohat', 'Bannu', 'Dera Ismail Khan'],
    keyIndustries: [
      'Retail, Electronics & Hardware Shops',
      'Barber Shops & Men’s Salons',
      'Pharmacies & Healthcare Clinics',
      'Wholesalers & Cross-District Suppliers',
      'Auto Detailing & Repair Centers',
    ],
    localWorkflows: [
      'Manage walk-in counter billing, Urdu/Roman Urdu labels, and customer credit ledgers cleanly.',
      'Accept online salon chair bookings, clinic consultation requests, and repair job quotations.',
      'Track stock across Peshawar, Mardan, Abbottabad, Swat, and Kohat from mobile or desktop.',
    ],
    faqs: [
      {
        q: 'Is SB Khush tailored for salons, clinics, and electronics dealers in KPK?',
        a: 'Yes. Dedicated Barber/Salon, Clinic, Pharmacy, and Electronics modules launch pre-configured with relevant PKR workflows.',
      },
      {
        q: 'Can merchants in Swat, Mansehra, Abbottabad, or D.I. Khan use the same platform?',
        a: 'Yes. All KPK divisions, districts, and tehsils are supported with cloud access and PKR subscription pricing.',
      },
    ],
    indexEligible: true,
  },
  {
    slug: 'balochistan',
    nameEn: 'Balochistan',
    nameUr: 'بلوچستان',
    nameRomanUrdu: 'Balochistan',
    shortProvinceCode: 'Balochistan',
    capitalName: 'Quetta',
    eyebrow: 'Balochistan · Trade, Retail & Service Cloud',
    h1: 'Business, Inventory & Ecommerce Software Across Balochistan',
    metaTitle: 'Business, POS & Store Software in Balochistan | SB Khush',
    metaDescription:
      'Reliable cloud storefront, Khata ledger, inventory management & POS software for Quetta, Gwadar, Turbat, Khuzdar, Chaman, Hub & all districts of Balochistan.',
    heroSummary:
      'Empowering merchants, wholesalers, medical stores, and service workshops across Quetta, Gwadar, Turbat, Khuzdar, Sibi, Zhob, Loralai, and Hub.',
    commercialProfile:
      'From Quetta’s historic wholesale markets and Hub’s industrial corridor to Makran coastal trade in Gwadar and Turbat, Balochistan merchants need lightweight, mobile-friendly billing, stock control, and customer credit tracking.',
    divisions: ['Quetta', 'Kalat', 'Makran', 'Nasirabad', 'Sibi', 'Zhob', 'Rakhshan', 'Loralai'],
    keyIndustries: [
      'General Stores & Wholesalers',
      'Pharmacies & Clinics',
      'Auto Repair & Car Wash Centers',
      'Electronics & Solar Equipment',
      'Small Vendors & Home Businesses',
    ],
    localWorkflows: [
      'Operate low-bandwidth friendly web POS and Khata ledgers from any Android phone or laptop.',
      'Keep supplier payables and customer Udhaar separated accurately in PKR.',
      'Share digital WhatsApp product catalogs with Cash on Delivery and IBFT wallet confirmation.',
    ],
    faqs: [
      {
        q: 'Does SB Khush work on mobile phones for merchants in Quetta, Gwadar, or Turbat?',
        a: 'Yes. The responsive web app and PWA run smoothly on mobile phones without requiring heavy desktop POS terminals.',
      },
      {
        q: 'Can Balochistan wholesalers and solar/electronics stores track batch suppliers?',
        a: 'Yes. Purchase invoices, supplier ledgers, and multi-unit inventory movements are included across plans.',
      },
    ],
    indexEligible: true,
  },
  {
    slug: 'islamabad-capital-territory',
    nameEn: 'Islamabad Capital Territory',
    nameUr: 'اسلام آباد',
    nameRomanUrdu: 'Islamabad',
    shortProvinceCode: 'ICT',
    capitalName: 'Islamabad',
    eyebrow: 'Islamabad Capital Territory · Modern Commerce Cloud',
    h1: 'Online Store, Clinic, Gym & Retail POS Software in Islamabad',
    metaTitle: 'Store, Clinic, Gym & POS Software in Islamabad (ICT) | SB Khush',
    metaDescription:
      'Modern storefront builder, clinic OPD booking, gym QR attendance, car detailing & retail POS software across Islamabad sectors F, G, I, E, DHA & Bahria Enclave.',
    heroSummary:
      'Designed for Islamabad’s sector markets (markaz), DHA/Bahria studios, specialty pharmacies, D2C brands, cafes/grocers, and executive detailing centers.',
    commercialProfile:
      'Islamabad Capital Territory combines high digital-wallet adoption across sectors F-6, F-7, F-10, G-9, G-11, I-8, I-10, and Blue Area with rapid growth in suburban DHA, Bahria Enclave, Bani Gala, and Bara Kahu retail & service businesses.',
    divisions: ['Islamabad'],
    keyIndustries: [
      'Boutique Retail & D2C Stores',
      'Clinics, Labs & Pharmacies',
      'Gyms, Yoga & Fitness Studios',
      'Car Detailing & Ceramic Studios',
      'Men’s Salons & Grooming Lounges',
    ],
    localWorkflows: [
      'Accept scheduled sector pickup windows, EasyPaisa/JazzCash, and bank transfers.',
      'Run paperless QR gym check-ins and online clinic consultation slot bookings.',
      'Manage isolated multi-staff permissions for sector showrooms and clinics.',
    ],
    faqs: [
      {
        q: 'Can Islamabad clinics and salons take online bookings across sectors?',
        a: 'Yes. Dedicated /clinic/ and /barber/ public booking pages let patients and clients pick services, doctors/barbers, and preferred slots.',
      },
      {
        q: 'Can D2C stores in Islamabad ship nationwide with COD and pickup options?',
        a: 'Yes. Merchants can offer courier COD nationwide alongside sector timed self-pickup.',
      },
    ],
    indexEligible: true,
  },
  {
    slug: 'gilgit-baltistan',
    nameEn: 'Gilgit-Baltistan',
    nameUr: 'گلگت بلتستان',
    nameRomanUrdu: 'Gilgit-Baltistan',
    shortProvinceCode: 'Gilgit-Baltistan',
    capitalName: 'Gilgit',
    eyebrow: 'Gilgit-Baltistan · Mountain Commerce & Hospitality Cloud',
    h1: 'Shop, Storefront & Service Management Software in Gilgit-Baltistan',
    metaTitle: 'Shop, POS & Online Store Software in Gilgit-Baltistan | SB Khush',
    metaDescription:
      'Cloud POS, inventory, Khata ledger & online storefront platform for dry-fruit sellers, retailers, pharmacies & service shops in Gilgit, Skardu, Hunza, Diamer & Ghizer.',
    heroSummary:
      'Supporting dry-fruit & organic D2C brands, retail bazaars, medical stores, and auto/hospitality services across Gilgit, Skardu, Hunza, Nagar, Ghizer, Diamer, and Ghanche.',
    commercialProfile:
      'Merchants in Gilgit-Baltistan increasingly sell regional specialties (dry fruits, gemstones, handicrafts, organic honey) nationwide while managing local seasonal retail, pharmacies, and vehicle maintenance workshops.',
    divisions: ['Gilgit', 'Baltistan', 'Diamer'],
    keyIndustries: [
      'Dry Fruits, Crafts & D2C Online Stores',
      'General Stores & Pharmacies',
      'Home-Based Sellers & WhatsApp Catalogs',
      'Auto Service & Repair Centers',
    ],
    localWorkflows: [
      'Sell Gilgit and Hunza dry fruits or crafts across Pakistan with automated PKR storefront checkout.',
      'Track winter supply stock, supplier bills, and local customer Khata reliably.',
      'Run simple mobile-first billing without costly local server installations.',
    ],
    faqs: [
      {
        q: 'Can Gilgit and Skardu sellers ship regional goods across Pakistan using SB Khush?',
        a: 'Yes. Every storefront supports nationwide shipping rules, COD, EasyPaisa, JazzCash, and IBFT confirmation.',
      },
      {
        q: 'Does SB Khush work for shops in Hunza, Chilas, Astore, and Ghizer?',
        a: 'Yes. Any merchant across all districts of Gilgit-Baltistan can launch a digital storefront and POS workspace.',
      },
    ],
    indexEligible: true,
  },
  {
    slug: 'azad-jammu-kashmir',
    nameEn: 'Azad Jammu & Kashmir',
    nameUr: 'آزاد جموں و کشمیر',
    nameRomanUrdu: 'Azad Kashmir',
    shortProvinceCode: 'Azad Jammu & Kashmir',
    capitalName: 'Muzaffarabad',
    eyebrow: 'Azad Jammu & Kashmir · Valley Trade & Retail Cloud',
    h1: 'Ecommerce, POS & Business Management Software in Azad Kashmir (AJK)',
    metaTitle: 'POS, Online Store & Shop Software in Azad Kashmir (AJK) | SB Khush',
    metaDescription:
      'Manage retail stores, pharmacies, salons, clinics, car washes & online shops across Muzaffarabad, Mirpur, Rawalakot, Kotli, Bhimber & Bagh on SB Khush.',
    heroSummary:
      'Built for thriving retail markets and diaspora-connected commerce across Muzaffarabad, Mirpur, Kotli, Rawalakot (Poonch), Bhimber, Bagh, and Neelum.',
    commercialProfile:
      'Azad Jammu & Kashmir features high consumer retail activity in Mirpur, Bhimber, Kotli, Muzaffarabad, and Rawalakot—where pharmacies, fashion boutiques, electronics outlets, salons, and food stores benefit from unified online and counter operations.',
    divisions: ['Muzaffarabad', 'Mirpur', 'Poonch'],
    keyIndustries: [
      'Boutiques, Cosmetics & Retail Stores',
      'Pharmacies & Medical Clinics',
      'Barber Salons & Car Detailing',
      'Home-Based & Handicraft Sellers',
    ],
    localWorkflows: [
      'Offer clean mobile storefronts for Mirpur, Muzaffarabad, and Kotli buyers plus nationwide delivery.',
      'Manage walk-in counter billing, Urdu/Roman Urdu team access, and supplier payables.',
      'Track salon appointments, clinic bookings, and store orders inside one secure workspace.',
    ],
    faqs: [
      {
        q: 'Can merchants in Mirpur, Muzaffarabad, Kotli, and Rawalakot register easily?',
        a: 'Yes. Onboarding takes under a minute and supports every city and tehsil across Azad Jammu & Kashmir.',
      },
      {
        q: 'Does SB Khush support both Urdu and English dashboards for AJK staff?',
        a: 'Yes. Staff can switch between English, Urdu, and Roman Urdu per preference.',
      },
    ],
    indexEligible: true,
  },
];

function makeEnrichedCity(
  input: Omit<PakistanLocationNode, 'id' | 'parentId' | 'isMajorCommercialHub' | 'indexEligible'> & {
    isMajorCommercialHub?: boolean;
    indexEligible?: boolean;
  }
): PakistanLocationNode {
  return {
    id: `${input.provinceSlug}__${input.slug}`,
    parentId: input.provinceSlug,
    isMajorCommercialHub: input.isMajorCommercialHub ?? true,
    indexEligible: input.indexEligible ?? true,
    ...input,
  };
}

function makeStandardRegistryLocation(params: {
  slug: string;
  level?: PakistanLocationNode['level'];
  nameEn: string;
  nameUr: string;
  nameRomanUrdu?: string;
  provinceSlug: string;
  provinceName: string;
  divisionName: string;
  districtName: string;
  tehsilName?: string;
}): PakistanLocationNode {
  return {
    id: `${params.provinceSlug}__${params.slug}`,
    slug: params.slug,
    level: params.level || 'city',
    nameEn: params.nameEn,
    nameUr: params.nameUr,
    nameRomanUrdu: params.nameRomanUrdu || params.nameEn,
    provinceSlug: params.provinceSlug,
    provinceName: params.provinceName,
    divisionName: params.divisionName,
    districtName: params.districtName,
    tehsilName: params.tehsilName || params.nameEn,
    parentId: params.provinceSlug,
    isMajorCommercialHub: false,
    // Intentionally false until unique localized commercial copy & FAQs are added (prevents thin/doorway indexing)
    indexEligible: false,
    heroSummary: `Browse SB Khush retail, wholesale, POS, Khata, and service management capabilities available for merchants in ${params.nameEn} (${params.districtName}, ${params.provinceName}).`,
  };
}

export const ALL_PAKISTAN_LOCATION_NODES: PakistanLocationNode[] = [
  // ===========================
  // ENRICHED COMMERCIAL HUBS (INDEXABLE)
  // ===========================
  makeEnrichedCity({
    slug: 'karachi',
    level: 'city',
    nameEn: 'Karachi',
    nameUr: 'کراچی',
    nameRomanUrdu: 'Karachi',
    provinceSlug: 'sindh',
    provinceName: 'Sindh',
    divisionName: 'Karachi',
    districtName: 'Karachi',
    heroSummary:
      'From Saddar electronics and Tariq Road apparel to Clifton clinics, car detailing bays, and Jodia Bazaar wholesalers, manage storefronts, POS counters, and PKR ledgers in one system.',
    commercialProfile:
      'Karachi operates as Pakistan’s highest-volume wholesale port and multi-district retail market spanning South, East, Central, West, Korangi, Malir, and Keamari. High transaction velocity requires real-time counter-plus-online stock synchronization and mobile wallet receipt verification.',
    tradeHubs: ['Saddar & Zainab Market', 'Tariq Road & Bahadurabad', 'Clifton & DHA', 'Gulshan & Johar', 'Jodia Bazaar & SITE'],
    localWorkflows: [
      'Offer same-day store pickup slots in dense neighborhoods to cut courier return rates.',
      'Sync retail outlet POS counters directly with online orders so high-demand SKUs never oversell.',
      'Verify EasyPaisa, JazzCash, and bank IBFT screenshots privately inside your tenant portal.',
    ],
    recommendedIndustries: [
      { categorySlug: 'online-store-software', label: 'Retail & D2C Storefronts', solutionSlug: 'online-store-builder-pakistan', useCase: 'Nationwide COD checkout from Karachi warehouses with order tracking.' },
      { categorySlug: 'wholesale-management-software', label: 'Wholesalers & Port Importers', solutionSlug: 'wholesale-management-software', useCase: 'Carton MOQ rate cards, B2B quotations, and retailer credit limits.' },
      { categorySlug: 'car-wash-management-software', label: 'Car Wash & Detailing Bays', solutionSlug: 'car-wash-management-software', useCase: 'Live bay queuing, ceramic package tracking, and vehicle history across DHA & Gulshan.' },
    ],
    faqs: [
      {
        q: 'Can Karachi wholesalers separate public prices from landed import costs?',
        a: 'Yes. Wholesaler and Distributor modes lock landed supplier costs behind owner-only permissions while exposing tiered MOQ pricing.',
      },
      {
        q: 'Does SB Khush support multi-cashier POS counters in Karachi shops?',
        a: 'Yes. Role-based staff seats support cashiers, managers, and branch operations on paid PKR plans.',
      },
    ],
    relatedLocationSlugs: ['hyderabad', 'sukkur', 'lahore'],
    relatedGuideSlugs: ['wholesale-moq-b2b-quotations-guide', 'easypaisa-jazzcash-cod-checkout-setup'],
  }),
  makeEnrichedCity({
    slug: 'lahore',
    level: 'city',
    nameEn: 'Lahore',
    nameUr: 'لاہور',
    nameRomanUrdu: 'Lahore',
    provinceSlug: 'punjab',
    provinceName: 'Punjab',
    divisionName: 'Lahore',
    districtName: 'Lahore',
    heroSummary:
      'Built for Gulberg boutiques, Shah Alam Market wholesalers, Hall Road electronics, Johar Town clinics & gyms, and DHA salons scaling across Lahore.',
    commercialProfile:
      'Lahore blends high-frequency D2C fashion retail, major wholesale markets like Shah Alam and Azam Cloth Market, and booming healthcare clinics, gyms, car showrooms, and salons across Gulberg, DHA, Model Town, Bahria Town, and Johar Town.',
    tradeHubs: ['Gulberg & Liberty Market', 'Shah Alam & Anarkali', 'Hall Road & Hafeez Center', 'DHA & Bahria Town', 'Johar Town & Model Town'],
    localWorkflows: [
      'Track seasonal stitched/unstitched apparel variants online alongside physical store POS billing.',
      'Enable /clinic/ doctor slot bookings, /gym/ QR front-desk check-ins, and /barber/ chair scheduling.',
      'Switch staff dashboards cleanly to Urdu or Roman Urdu for fast cashier training.',
    ],
    recommendedIndustries: [
      { categorySlug: 'clinic-management-software', label: 'Clinics & Medical Centers', solutionSlug: 'clinic-management-software', useCase: 'OPD appointment booking, doctor timetables, and isolated clinical notes across Lahore.' },
      { categorySlug: 'clothing-store-software', label: 'Clothing & Fashion Boutiques', solutionSlug: 'ecommerce-platform-pakistan', useCase: 'Size/color variants and fast COD mobile checkout.' },
      { categorySlug: 'car-dealer-showroom-software', label: 'Car Showrooms (Jail Road / Johar)', solutionSlug: 'car-dealer-management-software', useCase: 'Public vehicle showcases with strictly hidden purchase cost and profit margins.' },
    ],
    faqs: [
      {
        q: 'Can Lahore clinics manage multiple doctors and private patient notes securely?',
        a: 'Yes. Clinic Management separates public booking schedules from doctor-restricted patient history and visit notes.',
      },
      {
        q: 'Can Lahore boutiques run counter POS and online Eid drops from one catalog?',
        a: 'Yes. Every walk-in POS invoice and online order updates the same central inventory balance.',
      },
    ],
    relatedLocationSlugs: ['gujranwala', 'faisalabad', 'rawalpindi'],
    relatedGuideSlugs: ['how-to-start-online-store-pakistan-2026', 'gym-qr-attendance-renewal-guide'],
  }),
  makeEnrichedCity({
    slug: 'islamabad',
    level: 'city',
    nameEn: 'Islamabad',
    nameUr: 'اسلام آباد',
    nameRomanUrdu: 'Islamabad',
    provinceSlug: 'islamabad-capital-territory',
    provinceName: 'Islamabad Capital Territory',
    divisionName: 'Islamabad',
    districtName: 'Islamabad Capital Territory',
    heroSummary:
      'Online store builder, clinic OPD booking, gym QR attendance, car detailing queues & modern retail POS software across Islamabad sectors, DHA & Bahria Enclave.',
    commercialProfile:
      'Islamabad businesses across F-6, F-7, F-10, G-9, G-11, I-8, I-10, Blue Area, and Chak Shahzad rely heavily on digital wallets, scheduled appointments, and transparent e-commerce delivery or sector self-pickup.',
    tradeHubs: ['Blue Area & F-6/F-7 Markaz', 'G-9 Karachi Company & F-10', 'I-8 & I-10 Commercial', 'Bahria Enclave & DHA', 'Bani Gala & Bara Kahu'],
    localWorkflows: [
      'Offer neighborhood timed store pickup slots alongside EasyPaisa, JazzCash & IBFT confirmation.',
      'Automate gym membership dues reminders and clinic appointment requests.',
      'Configure clean Urdu, Roman Urdu, or English UI per staff member role.',
    ],
    recommendedIndustries: [
      { categorySlug: 'clinic-management-software', label: 'Clinics & Dental Practices', solutionSlug: 'clinic-management-software', useCase: 'Doctor consultation scheduling and patient records across sectors.' },
      { categorySlug: 'gym-management-software', label: 'Gyms & Fitness Studios', solutionSlug: 'gym-management-software', useCase: 'QR check-ins, trainer rosters, and automated PKR renewal reminders.' },
      { categorySlug: 'car-wash-management-software', label: 'Detailing & Car Studios', solutionSlug: 'car-wash-management-software', useCase: 'Wash queue tracking, ceramic packages, and customer pickup alerts.' },
    ],
    faqs: [
      {
        q: 'Can sector stores in Islamabad let customers pick up orders themselves?',
        a: 'Yes. Enable timed Self-Pickup slots with 6-digit OTP release codes in Payment & Delivery settings.',
      },
    ],
    relatedLocationSlugs: ['rawalpindi', 'abbottabad', 'lahore'],
    relatedGuideSlugs: ['clinic-appointment-opd-management-pakistan', 'pickup-slots-otp-verification-pakistan'],
  }),
  makeEnrichedCity({
    slug: 'rawalpindi',
    level: 'city',
    nameEn: 'Rawalpindi',
    nameUr: 'راولپنڈی',
    nameRomanUrdu: 'Rawalpindi',
    provinceSlug: 'punjab',
    provinceName: 'Punjab',
    divisionName: 'Rawalpindi',
    districtName: 'Rawalpindi',
    heroSummary:
      'Serving Raja Bazaar wholesalers, Saddar retail counters, Murree Road showrooms, Chaklala clinics & Bahria/Satellite Town gyms and salons.',
    commercialProfile:
      'Rawalpindi serves as northern Punjab’s commercial crossroads connecting Raja Bazaar wholesale trade, Saddar & Commercial Market retail, Murree Road auto showrooms, and dense gym, pharmacy, and salon networks across Satellite Town, Chaklala, and Bahria Town.',
    tradeHubs: ['Raja Bazaar & Bohar Bazaar', 'Saddar & Bank Road', 'Commercial Market (Satellite Town)', 'Murree Road Auto & Electronics', 'Bahria Town Phases 1–8'],
    localWorkflows: [
      'Sync Raja Bazaar wholesale credit ledgers with B2B MOQ quotation sheets.',
      'Run front-desk QR check-ins and fee tracking for gyms across Satellite Town & Bahria.',
      'Track repair jobs and warranty notes for electronics & mobile workshops.',
    ],
    recommendedIndustries: [
      { categorySlug: 'gym-management-software', label: 'Gyms & Health Clubs', solutionSlug: 'gym-management-software', useCase: 'QR attendance, trainer schedules, and monthly PKR dues across Rawalpindi.' },
      { categorySlug: 'pharmacy-management-software', label: 'Pharmacies & Medical Stores', solutionSlug: 'pharmacy-medical-store-software', useCase: 'Fast tablet/pack billing, supplier payables, and expiry-aware stock.' },
      { categorySlug: 'car-dealer-showroom-software', label: 'Murree Road Car Showrooms', solutionSlug: 'car-dealer-management-software', useCase: 'Public vehicle inventory separated from private profit and broker commissions.' },
    ],
    faqs: [
      {
        q: 'Does SB Khush work for Rawalpindi gyms without expensive turnstile hardware?',
        a: 'Yes. Members scan digital QR passes directly on desktop or mobile reception screens.',
      },
    ],
    relatedLocationSlugs: ['islamabad', 'wah-cantt', 'chakwal'],
    relatedGuideSlugs: ['gym-qr-attendance-renewal-guide', 'kiryana-khata-digital-register-guide'],
  }),
  makeEnrichedCity({
    slug: 'faisalabad',
    level: 'city',
    nameEn: 'Faisalabad',
    nameUr: 'فیصل آباد',
    nameRomanUrdu: 'Faisalabad',
    provinceSlug: 'punjab',
    provinceName: 'Punjab',
    divisionName: 'Faisalabad',
    districtName: 'Faisalabad',
    heroSummary:
      'Powering Eight Bazaars textile wholesalers, D Ground retail brands, Peoples Colony pharmacies, yarn distributors & local workshops across Faisalabad.',
    commercialProfile:
      'Pakistan’s textile manufacturing capital combines Clock Tower Eight Bazaars wholesale trade with modern retail hubs in D Ground, Susan Road, Peoples Colony, and Kohinoor City.',
    tradeHubs: ['Clock Tower & Eight Bazaars', 'D Ground & Peoples Colony', 'Susan Road & Madina Town', 'Kohinoor City & Satiana Road', 'Karkhana Bazaar & Montgomery Bazaar'],
    localWorkflows: [
      'Publish wholesale than/carton pricing tiers privately for B2B buyers while launching D2C fabrics.',
      'Run counter POS for busy pharmacies, grocery marts, and clothing showrooms.',
      'Keep supplier factory purchase invoices and distributor credit balances reconciled.',
    ],
    recommendedIndustries: [
      { categorySlug: 'pharmacy-management-software', label: 'Pharmacies & Medical Stores', solutionSlug: 'pharmacy-medical-store-software', useCase: 'Box/strip unit conversion, counter billing, and wholesaler payables.' },
      { categorySlug: 'wholesale-management-software', label: 'Textile & Fabric Wholesalers', solutionSlug: 'wholesale-management-software', useCase: 'Bulk rate lists, MOQ cartons, and buyer Udhaar Khata.' },
      { categorySlug: 'clothing-store-software', label: 'Apparel & D2C Textile Brands', solutionSlug: 'ecommerce-platform-pakistan', useCase: 'Sell stitched and unstitched collections across Pakistan.' },
    ],
    faqs: [
      {
        q: 'Can Faisalabad pharmacies and cloth merchants track strip/pack or metre/suit units?',
        a: 'Yes. Flexible units and variant options support retail pieces, packs, boxes, metres, and suits.',
      },
    ],
    relatedLocationSlugs: ['lahore', 'sargodha', 'chiniot'],
    relatedGuideSlugs: ['wholesale-moq-b2b-quotations-guide', 'pos-web-stock-sync-pakistan'],
  }),
  makeEnrichedCity({
    slug: 'multan',
    level: 'city',
    nameEn: 'Multan',
    nameUr: 'ملتان',
    nameRomanUrdu: 'Multan',
    provinceSlug: 'punjab',
    provinceName: 'Punjab',
    divisionName: 'Multan',
    districtName: 'Multan',
    heroSummary:
      'Wholesale distribution, dairy delivery, agricultural supply, retail POS & D2C storefronts across Hussain Agahi, Cantt, Gulgasht & Model Town Multan.',
    commercialProfile:
      'Multan anchors Southern Punjab’s trade across Hussain Agahi wholesale markets, Bosan Road & Gulgasht retail, Model Town clinics, and expansive regional distribution of FMCG, dairy, and artisanal crafts.',
    tradeHubs: ['Hussain Agahi Wholesale Market', 'Cantt & Mall Road', 'Gulgasht Colony & Bosan Road', 'Shah Rukn-e-Alam & Chowk Kumharanwala', 'Model Town & DHA Multan'],
    localWorkflows: [
      'Coordinate regional wholesale orders, B2B price tiers, and retailer credit recovery.',
      'Track daily morning and evening dairy subscriptions cleanly in Litres and Half-Litres.',
      'Operate retail POS billing with Urdu and Roman Urdu interface choices.',
    ],
    recommendedIndustries: [
      { categorySlug: 'wholesale-management-software', label: 'Southern Punjab Wholesalers', solutionSlug: 'wholesale-management-software', useCase: 'Hussain Agahi B2B rate cards, quotations, and credit billing.' },
      { categorySlug: 'dairy-milk-shop-software', label: 'Milk Shops & Dairy Farms', solutionSlug: 'milk-shop-dairy-management-software', useCase: 'Daily morning/evening Litre deliveries and monthly customer ledgers.' },
      { categorySlug: 'clinic-management-software', label: 'Medical Centers & Clinics', solutionSlug: 'clinic-management-software', useCase: 'Nishtar/Model Town clinic scheduling and patient visit tracking.' },
    ],
    faqs: [
      {
        q: 'Can Multan distributors manage retailer credit balances alongside daily sales?',
        a: 'Yes. Wholesale credit orders and Khata ledger entries reconcile balances automatically.',
      },
    ],
    relatedLocationSlugs: ['bahawalpur', 'sahiwal', 'muzaffargarh'],
    relatedGuideSlugs: ['milk-dairy-daily-delivery-khata-guide', 'wholesale-moq-b2b-quotations-guide'],
  }),
  makeEnrichedCity({
    slug: 'peshawar',
    level: 'city',
    nameEn: 'Peshawar',
    nameUr: 'پشاور',
    nameRomanUrdu: 'Peshawar',
    provinceSlug: 'khyber-pakhtunkhwa',
    provinceName: 'Khyber Pakhtunkhwa',
    divisionName: 'Peshawar',
    districtName: 'Peshawar',
    heroSummary:
      'Serving Hayatabad clinics & salons, University Road retail, Saddar electronics, Qissa Khwani & Karkhano wholesalers across Peshawar.',
    commercialProfile:
      'Peshawar connects regional trade across Saddar Road, Karkhano Market, University Road, Qissa Khwani, and Hayatabad—spanning electronics, footwear, pharmacies, medical centers, and modern grooming salons.',
    tradeHubs: ['Saddar & Deans Trade Center', 'University Road & Tehkal', 'Hayatabad Phases 1–7', 'Qissa Khwani & Hashtnagri', 'Karkhano Commercial Corridor'],
    localWorkflows: [
      'Run chair booking and walk-in queues for men’s salons across Hayatabad and University Road.',
      'Track electronics stock, repair job tickets, and wholesale invoices in PKR.',
      'Accept Cash on Delivery, EasyPaisa, JazzCash, and store pickup orders.',
    ],
    recommendedIndustries: [
      { categorySlug: 'salon-management-software', label: 'Barber Shops & Men’s Salons', solutionSlug: 'barber-salon-management-software', useCase: 'Stylist schedules, grooming packages, and /barber/ online appointment booking.' },
      { categorySlug: 'electronics-shop-software', label: 'Electronics & Repair Centers', solutionSlug: 'service-repair-center-software', useCase: 'Counter billing, serial notes, and repair tracking.' },
      { categorySlug: 'pharmacy-management-software', label: 'Pharmacies (Dabgari / Hayatabad)', solutionSlug: 'pharmacy-medical-store-software', useCase: 'Clean counter billing and supplier payables.' },
    ],
    faqs: [
      {
        q: 'Can salons in Hayatabad and Saddar Peshawar manage multiple barbers and packages?',
        a: 'Yes. Barber Shop mode manages individual barber schedules, service duration, and walk-in queues.',
      },
    ],
    relatedLocationSlugs: ['mardan', 'abbottabad', 'kohat'],
    relatedGuideSlugs: ['barber-salon-appointment-booking-pakistan', 'service-repair-job-card-guide'],
  }),
  makeEnrichedCity({
    slug: 'quetta',
    level: 'city',
    nameEn: 'Quetta',
    nameUr: 'کوئٹہ',
    nameRomanUrdu: 'Quetta',
    provinceSlug: 'balochistan',
    provinceName: 'Balochistan',
    divisionName: 'Quetta',
    districtName: 'Quetta',
    heroSummary:
      'Cloud POS, Khata ledger, pharmacy stock & storefront solutions for Jinnah Road, Liaquat Bazaar, Shahrah-e-Iqbal & Satellite Town Quetta.',
    commercialProfile:
      'Quetta acts as Balochistan’s primary wholesale, retail, medical, and educational services hub across Jinnah Road, Liaquat Bazaar, Kandahari Bazaar, Model Town, and Satellite Town.',
    tradeHubs: ['Jinnah Road & Shahrah-e-Iqbal', 'Liaquat Bazaar & Kandahari Bazaar', 'Alamdar Road & Sariab Road', 'Satellite Town & Samungli Road'],
    localWorkflows: [
      'Digitize customer credit registers and daily cash sales from mobile or counter.',
      'Manage pharmacy and general store inventory in Piece, Box, or KG units.',
      'Share digital catalogs over WhatsApp with COD and IBFT receipt verification.',
    ],
    recommendedIndustries: [
      { categorySlug: 'shop-management-software', label: 'General & Departmental Stores', solutionSlug: 'kiryana-general-store-pos-khata', useCase: 'Counter POS and digital Khata for everyday shoppers.' },
      { categorySlug: 'wholesale-management-software', label: 'Regional Wholesalers', solutionSlug: 'wholesale-management-software', useCase: 'B2B rate sheets and credit settlement ledgers.' },
      { categorySlug: 'pharmacy-management-software', label: 'Pharmacies & Clinics', solutionSlug: 'pharmacy-medical-store-software', useCase: 'Medical supply tracking and counter billing.' },
    ],
    faqs: [
      {
        q: 'Does SB Khush require expensive hardware to start in Quetta?',
        a: 'No. Any smartphone, tablet, or laptop browser runs your storefront, POS, and Khata dashboard.',
      },
    ],
    relatedLocationSlugs: ['gwadar', 'khuzdar', 'turbat'],
    relatedGuideSlugs: ['kiryana-khata-digital-register-guide', 'how-to-start-online-store-pakistan-2026'],
  }),
  makeEnrichedCity({
    slug: 'hyderabad',
    level: 'city',
    nameEn: 'Hyderabad',
    nameUr: 'حیدرآباد',
    nameRomanUrdu: 'Hyderabad',
    provinceSlug: 'sindh',
    provinceName: 'Sindh',
    divisionName: 'Hyderabad',
    districtName: 'Hyderabad',
    heroSummary:
      'Serving Latifabad retail stores, Qasimabad salons & gyms, Resham Bazaar merchants, and Kotri/Auto Bhan commercial corridors.',
    commercialProfile:
      'Hyderabad’s twin commercial corridors across Latifabad, Qasimabad, Saddar, and Hirabad combine heritage bangle/apparel manufacturing with bustling electronics markets, clinics, gyms, and FMCG distribution.',
    tradeHubs: ['Latifabad Units 2–12', 'Qasimabad & Autobahn Road', 'Resham Bazaar & Shahi Bazaar', 'Saddar & Tilak Incline'],
    localWorkflows: [
      'Accept COD, EasyPaisa, and store pickup from Qasimabad and Latifabad shoppers.',
      'Track wholesale consignments, retail POS sales, and daily expenses in PKR.',
      'Let service workshops and clinics confirm customer appointments online.',
    ],
    recommendedIndustries: [
      { categorySlug: 'online-store-software', label: 'Apparel & Crafts Storefronts', solutionSlug: 'online-store-builder-pakistan', useCase: 'Mobile catalogs and COD checkout across Sindh and nationwide.' },
      { categorySlug: 'pharmacy-management-software', label: 'Pharmacies & Diagnostics', solutionSlug: 'pharmacy-medical-store-software', useCase: 'Counter POS and supplier purchase billing.' },
      { categorySlug: 'gym-management-software', label: 'Fitness Centers & Salons', solutionSlug: 'gym-management-software', useCase: 'QR check-ins and automated fee reminders.' },
    ],
    faqs: [
      {
        q: 'Can Hyderabad and Kotri merchants run multiple staff cashiers?',
        a: 'Yes. Staff roles protect admin settings while enabling fast counter billing.',
      },
    ],
    relatedLocationSlugs: ['karachi', 'kotri', 'nawabshah'],
    relatedGuideSlugs: ['easypaisa-jazzcash-cod-checkout-setup', 'pos-web-stock-sync-pakistan'],
  }),
  makeEnrichedCity({
    slug: 'sialkot',
    level: 'city',
    nameEn: 'Sialkot',
    nameUr: 'سیالکوٹ',
    nameRomanUrdu: 'Sialkot',
    provinceSlug: 'punjab',
    provinceName: 'Punjab',
    divisionName: 'Gujranwala',
    districtName: 'Sialkot',
    heroSummary:
      'Sports goods, surgical & leather D2C storefronts, factory B2B catalogs, retail POS & fitness centers across Cantt, Paris Road & Shahabpura Sialkot.',
    commercialProfile:
      'Sialkot’s manufacturing ecosystem spans sports gear, activewear, leather goods, and surgical suppliers alongside thriving local retail along Paris Road, Cantt, Kashmir Road, and Daska.',
    tradeHubs: ['Paris Road & Saddar', 'Sialkot Cantt & Mall', 'Shahabpura & Wazirabad Road', 'Kashmir Road & Ugoki Corridor'],
    localWorkflows: [
      'Publish clean B2B/MOQ price lists for sports and apparel buyers across Pakistan.',
      'Track size/color variants and custom wholesale quotations.',
      'Run modern retail POS, gyms, and clinics across Sialkot Cantt.',
    ],
    recommendedIndustries: [
      { categorySlug: 'wholesale-management-software', label: 'Sports & Apparel Wholesalers', solutionSlug: 'wholesale-management-software', useCase: 'MOQ rate cards and quotation-to-order conversion.' },
      { categorySlug: 'clothing-store-software', label: 'Sportswear & Activewear Brands', solutionSlug: 'ecommerce-platform-pakistan', useCase: 'Direct-to-consumer PKR storefronts with nationwide COD.' },
      { categorySlug: 'gym-management-software', label: 'Gyms & Athletic Clubs', solutionSlug: 'gym-management-software', useCase: 'QR attendance and trainer packages.' },
    ],
    faqs: [
      {
        q: 'Can Sialkot sports brands use SB Khush for both domestic wholesale and retail?',
        a: 'Yes. Configure B2B MOQ pricing tiers alongside retail online checkout.',
      },
    ],
    relatedLocationSlugs: ['gujranwala', 'gujrat', 'lahore'],
    relatedGuideSlugs: ['wholesale-moq-b2b-quotations-guide', 'how-to-start-online-store-pakistan-2026'],
  }),
  makeEnrichedCity({
    slug: 'gujranwala',
    level: 'city',
    nameEn: 'Gujranwala',
    nameUr: 'گوجرانوالہ',
    nameRomanUrdu: 'Gujranwala',
    provinceSlug: 'punjab',
    provinceName: 'Punjab',
    divisionName: 'Gujranwala',
    districtName: 'Gujranwala',
    heroSummary:
      'Built for Satellite Town retail, GT Road wholesale & hardware traders, appliance dealers, dairy farms & clinics across Gujranwala.',
    commercialProfile:
      'Gujranwala’s industrial and trade base spans cookware, appliances, sanitary fittings, agricultural machinery, and busy Satellite Town & Model Town retail, clinic, and fitness businesses.',
    tradeHubs: ['Satellite Town & Model Town', 'Gondlanwala Road & Urdu Bazaar', 'GT Road Industrial & Showrooms', 'Citi Housing & Master City'],
    localWorkflows: [
      'Manage bulk distributor invoicing, dealer credit balances, and hardware SKUs.',
      'Operate multi-bay car washes, medical centers, and neighborhood marts.',
      'Keep Urdu & Roman Urdu billing accessible to warehouse and counter teams.',
    ],
    recommendedIndustries: [
      { categorySlug: 'distributor-management-software', label: 'Hardware & Appliance Distributors', solutionSlug: 'wholesale-management-software', useCase: 'Tiered dealer rates and credit Khata tracking.' },
      { categorySlug: 'dairy-milk-shop-software', label: 'Fresh Milk & Dairy Routes', solutionSlug: 'milk-shop-dairy-management-software', useCase: 'Scheduled Litre deliveries and monthly customer ledgers.' },
      { categorySlug: 'car-wash-management-software', label: 'Car Wash & Auto Services', solutionSlug: 'car-wash-management-software', useCase: 'Live wash queue tracking and service history.' },
    ],
    faqs: [
      {
        q: 'Can Gujranwala hardware and appliance wholesalers track credit ledgers per retailer?',
        a: 'Yes. Every buyer account records wholesale orders, partial payments, and due balances.',
      },
    ],
    relatedLocationSlugs: ['sialkot', 'gujrat', 'lahore'],
    relatedGuideSlugs: ['wholesale-moq-b2b-quotations-guide', 'kiryana-khata-digital-register-guide'],
  }),
  makeEnrichedCity({
    slug: 'sargodha',
    level: 'city',
    nameEn: 'Sargodha',
    nameUr: 'سرگودھا',
    nameRomanUrdu: 'Sargodha',
    provinceSlug: 'punjab',
    provinceName: 'Punjab',
    divisionName: 'Sargodha',
    districtName: 'Sargodha',
    heroSummary:
      'Supporting University Road shops, Urdu Bazaar traders, dairy & citrus wholesalers, pharmacies & clinics across Sargodha and Bhalwal.',
    commercialProfile:
      'Sargodha anchors central-west Punjab trade across citrus mandis, dairy farms, retail along University Road & Satellite Town, and private healthcare and pharmacy hubs.',
    tradeHubs: ['University Road & Queens Road', 'Urdu Bazaar & Kutchery Bazaar', 'Satellite Town Commercial', 'Club Road & Cantt'],
    localWorkflows: [
      'Manage seasonal wholesale produce & carton billing alongside local store POS.',
      'Track daily milk delivery subscriptions and household credit bills.',
      'Enable easy Urdu/Roman Urdu team access.',
    ],
    recommendedIndustries: [
      { categorySlug: 'shop-management-software', label: 'Retail & Kiryana POS', solutionSlug: 'kiryana-general-store-pos-khata', useCase: 'Fast counter billing and Udhaar tracking.' },
      { categorySlug: 'dairy-milk-shop-software', label: 'Dairy & Fresh Milk', solutionSlug: 'milk-shop-dairy-management-software', useCase: 'Recurring morning/evening deliveries and billing.' },
      { categorySlug: 'pharmacy-management-software', label: 'Medical & Pharmacy Stores', solutionSlug: 'pharmacy-medical-store-software', useCase: 'Supplier purchases and stock management.' },
    ],
    faqs: [
      {
        q: 'Does SB Khush work for merchants in Bhalwal, Shahpur, and Sillanwali too?',
        a: 'Yes. All tehsils of District Sargodha can register and operate online stores, POS, and Khata.',
      },
    ],
    relatedLocationSlugs: ['faisalabad', 'jhang', 'gujrat'],
    relatedGuideSlugs: ['milk-dairy-daily-delivery-khata-guide', 'kiryana-khata-digital-register-guide'],
  }),
  makeEnrichedCity({
    slug: 'bahawalpur',
    level: 'city',
    nameEn: 'Bahawalpur',
    nameUr: 'بہاولپور',
    nameRomanUrdu: 'Bahawalpur',
    provinceSlug: 'punjab',
    provinceName: 'Punjab',
    divisionName: 'Bahawalpur',
    districtName: 'Bahawalpur',
    heroSummary:
      'Retail POS, pharmacy stock, clinic bookings, handicrafts D2C & dairy workflows for Model Town, Farid Gate & Circular Road Bahawalpur.',
    commercialProfile:
      'Bahawalpur drives south-eastern Punjab retail, university/medical center demand, agricultural supply, and regional craft & apparel e-commerce.',
    tradeHubs: ['Farid Gate & Shahi Bazaar', 'Model Town A, B & C', 'Circular Road & University Chowk', 'Satellite Town & Baghdad Road'],
    localWorkflows: [
      'Launch online stores for Bahawalpur crafts and clothing with nationwide COD.',
      'Digitize retail Udhaar ledgers and supplier payables.',
      'Manage clinic consultations and salon appointments online.',
    ],
    recommendedIndustries: [
      { categorySlug: 'online-store-software', label: 'Local Brands & Boutiques', solutionSlug: 'online-store-builder-pakistan', useCase: 'Nationwide D2C storefront with EasyPaisa/JazzCash/COD.' },
      { categorySlug: 'pharmacy-management-software', label: 'Pharmacies & Medical Stores', solutionSlug: 'pharmacy-medical-store-software', useCase: 'Inventory control near Bahawal Victoria & Model Town.' },
      { categorySlug: 'clinic-management-software', label: 'Private Clinics & Labs', solutionSlug: 'clinic-management-software', useCase: 'Patient appointment requests and consultation timetables.' },
    ],
    faqs: [
      {
        q: 'Can Bahawalpur and Ahmadpur East shops accept mobile wallets online?',
        a: 'Yes. EasyPaisa, JazzCash, IBFT bank transfer proofs, and COD are built in.',
      },
    ],
    relatedLocationSlugs: ['multan', 'rahim-yar-khan', 'vehari'],
    relatedGuideSlugs: ['how-to-start-online-store-pakistan-2026', 'easypaisa-jazzcash-cod-checkout-setup'],
  }),
  makeEnrichedCity({
    slug: 'sahiwal',
    level: 'city',
    nameEn: 'Sahiwal',
    nameUr: 'ساہیوال',
    nameRomanUrdu: 'Sahiwal',
    provinceSlug: 'punjab',
    provinceName: 'Punjab',
    divisionName: 'Sahiwal',
    districtName: 'Sahiwal',
    heroSummary:
      'Empowering High Street & Farid Town retail, dairy farms, agri-wholesalers, clinics & workshops across Sahiwal Division.',
    commercialProfile:
      'Sahiwal connects central Punjab’s dairy belt, grain markets, Farid Town & High Street retail, and fast-growing medical and service businesses across Sahiwal, Okara, and Pakpattan.',
    tradeHubs: ['High Street & Jinnah Chowk', 'Farid Town & Shadman Town', 'Pakpattan Bazaar & Grain Market', 'GT Road Commercial Belt'],
    localWorkflows: [
      'Run morning/evening milk delivery routes and monthly customer Khata settlements.',
      'Manage kiryana, clothing, and electronics POS synced with online orders.',
      'Track auto workshops, clinics, and fitness studios.',
    ],
    recommendedIndustries: [
      { categorySlug: 'dairy-milk-shop-software', label: 'Dairy & Milk Supply Hubs', solutionSlug: 'milk-shop-dairy-management-software', useCase: 'Subscription shifts and PKR billing in Litres/Half-Litres.' },
      { categorySlug: 'shop-management-software', label: 'High Street Retail & POS', solutionSlug: 'kiryana-general-store-pos-khata', useCase: 'Counter POS and digital Udhaar.' },
      { categorySlug: 'clinic-management-software', label: 'Clinics & Pharmacies', solutionSlug: 'clinic-management-software', useCase: 'Appointment management and stock tracking.' },
    ],
    faqs: [
      {
        q: 'Does SB Khush support both Sahiwal city and tehsil towns like Chichawatni?',
        a: 'Yes. Merchants in Sahiwal, Chichawatni, Okara, Depalpur, and Pakpattan have dedicated support.',
      },
    ],
    relatedLocationSlugs: ['chichawatni', 'okara', 'multan'],
    relatedGuideSlugs: ['milk-dairy-daily-delivery-khata-guide', 'kiryana-khata-digital-register-guide'],
  }),
  makeEnrichedCity({
    slug: 'chichawatni',
    level: 'tehsil',
    nameEn: 'Chichawatni',
    nameUr: 'چیچہ وطنی',
    nameRomanUrdu: 'Chichawatni',
    provinceSlug: 'punjab',
    provinceName: 'Punjab',
    divisionName: 'Sahiwal',
    districtName: 'Sahiwal',
    tehsilName: 'Chichawatni',
    heroSummary:
      'Digital storefronts, POS counters, Khata ledgers, agri/wholesale billing & service management for merchants across Tehsil Chichawatni (District Sahiwal).',
    commercialProfile:
      'Chichawatni’s active railway/GT Road grain markets, timber & agricultural trade, retail bazaars, pharmacies, and dairy businesses benefit from easy mobile-first Urdu/Roman Urdu billing and Khata.',
    tradeHubs: ['Railway Road & Main Bazaar', 'Grain Market (Ghalla Mandi)', 'GT Road & Kamalia Chowk', 'Housing Colony Commercial'],
    localWorkflows: [
      'Switch staff dashboards into Roman Urdu or Urdu in one click.',
      'Replace paper Udhaar registers with searchable digital Khata ledgers.',
      'Accept Cash on Delivery and EasyPaisa/JazzCash orders online.',
    ],
    recommendedIndustries: [
      { categorySlug: 'shop-management-software', label: 'Kiryana & General Stores', solutionSlug: 'kiryana-general-store-pos-khata', useCase: 'Simple POS counter billing and Udhaar management.' },
      { categorySlug: 'wholesale-management-software', label: 'Ghalla Mandi & Agri Traders', solutionSlug: 'wholesale-management-software', useCase: 'Bulk quotations, carton/bag pricing, and buyer credit balances.' },
      { categorySlug: 'pharmacy-management-software', label: 'Pharmacies & Medical Stores', solutionSlug: 'pharmacy-medical-store-software', useCase: 'Medicine stock, supplier bills, and counter sales.' },
    ],
    faqs: [
      {
        q: 'Can Chichawatni shopkeepers start without prior accounting software experience?',
        a: 'Yes. Built-in Urdu and Roman Urdu modes make daily sales, POS, and Khata simple to learn in minutes.',
      },
    ],
    relatedLocationSlugs: ['sahiwal', 'okara', 'vehari'],
    relatedGuideSlugs: ['kiryana-khata-digital-register-guide', 'small-vendor-khata-micro-business'],
  }),
  makeEnrichedCity({
    slug: 'abbottabad',
    level: 'city',
    nameEn: 'Abbottabad',
    nameUr: 'ایبٹ آباد',
    nameRomanUrdu: 'Abbottabad',
    provinceSlug: 'khyber-pakhtunkhwa',
    provinceName: 'Khyber Pakhtunkhwa',
    divisionName: 'Hazara',
    districtName: 'Abbottabad',
    heroSummary:
      'Cloud POS, medical clinic bookings, pharmacies, salons & online retail stores across Mansehra Road, Supply Bazaar & Jinnahabad Abbottabad.',
    commercialProfile:
      'Abbottabad anchors Hazara Division’s educational, healthcare, retail, and tourism corridor—serving Ayub Medical/Mansehra Road pharmacies & clinics, Supply Bazaar retail, Mandian, and Jinnahabad.',
    tradeHubs: ['Mansehra Road & Mandian', 'Supply Bazaar & Main Bazaar', 'Jinnahabad & Mirpur Commercial', 'Havelian Trade Belt'],
    localWorkflows: [
      'Run /clinic/ doctor appointment bookings and isolated visit records.',
      'Sync shop POS counters with web delivery and store pickup.',
      'Track barber salon slots and fitness memberships digitally.',
    ],
    recommendedIndustries: [
      { categorySlug: 'clinic-management-software', label: 'Clinics & Medical Specialists', solutionSlug: 'clinic-management-software', useCase: 'Patient appointment queues and doctor timings across Mandian.' },
      { categorySlug: 'pharmacy-management-software', label: 'Pharmacies & Chemists', solutionSlug: 'pharmacy-medical-store-software', useCase: 'Accurate medicine inventory and supplier payables.' },
      { categorySlug: 'online-store-software', label: 'Boutiques & Retail Shops', solutionSlug: 'online-store-builder-pakistan', useCase: 'Online storefronts with local pickup and COD.' },
    ],
    faqs: [
      {
        q: 'Can shops in Havelian, Haripur, and Mansehra use SB Khush alongside Abbottabad?',
        a: 'Yes. The entire Hazara Division is fully supported on SB Khush.',
      },
    ],
    relatedLocationSlugs: ['peshawar', 'mardan', 'islamabad'],
    relatedGuideSlugs: ['clinic-appointment-opd-management-pakistan', 'pos-web-stock-sync-pakistan'],
  }),
  makeEnrichedCity({
    slug: 'mingora',
    level: 'city',
    nameEn: 'Mingora (Swat)',
    nameUr: 'مینگورہ (سوات)',
    nameRomanUrdu: 'Mingora Swat',
    provinceSlug: 'khyber-pakhtunkhwa',
    provinceName: 'Khyber Pakhtunkhwa',
    divisionName: 'Malakand',
    districtName: 'Swat',
    heroSummary:
      'Digital storefronts, retail POS, pharmacies, handicrafts & hospitality commerce across Mingora, Saidu Sharif & Swat Valley.',
    commercialProfile:
      'Mingora serves as Malakand Division’s commercial heart—connecting regional retail, Swati handicrafts and dry fruit D2C sellers, pharmacies near Saidu Sharif, and repair & auto service centers.',
    tradeHubs: ['Green Chowk & Main Bazaar', 'Saidu Sharif Road', 'Takhtaband & G.T. Road', 'Kanju Commercial Township'],
    localWorkflows: [
      'Ship Swati shawls, honey, and regional goods across Pakistan with COD storefronts.',
      'Track daily walk-in sales and customer credit balances in Urdu or Roman Urdu.',
      'Manage pharmacy and electronics counter inventory cleanly.',
    ],
    recommendedIndustries: [
      { categorySlug: 'home-business-software', label: 'Swati Handicrafts & D2C', solutionSlug: 'home-based-seller-storefront', useCase: 'WhatsApp-ready storefronts with nationwide COD checkout.' },
      { categorySlug: 'pharmacy-management-software', label: 'Pharmacies & Clinics', solutionSlug: 'pharmacy-medical-store-software', useCase: 'Medicine stock and clinic schedules.' },
      { categorySlug: 'shop-management-software', label: 'Retail & Electronics POS', solutionSlug: 'retail-shop-management-software', useCase: 'Walk-in counter billing and Khata.' },
    ],
    faqs: [
      {
        q: 'Can Mingora and Bahrain craft sellers take nationwide EasyPaisa/JazzCash orders?',
        a: 'Yes. Built-in COD, EasyPaisa, JazzCash, and bank IBFT flows work across Pakistan.',
      },
    ],
    relatedLocationSlugs: ['mardan', 'peshawar', 'abbottabad'],
    relatedGuideSlugs: ['how-to-start-online-store-pakistan-2026', 'easypaisa-jazzcash-cod-checkout-setup'],
  }),
  makeEnrichedCity({
    slug: 'mardan',
    level: 'district',
    nameEn: 'Mardan',
    nameUr: 'مردان',
    nameRomanUrdu: 'Mardan',
    provinceSlug: 'khyber-pakhtunkhwa',
    provinceName: 'Khyber Pakhtunkhwa',
    divisionName: 'Mardan',
    districtName: 'Mardan',
    heroSummary:
      'Cloud POS billing, Kiryana & retail Khata, restaurant QR ordering, pharmacies & property agency software across Bank Road, Charsadda Road, Shamsi Road & Sheikh Maltoon Town.',
    commercialProfile:
      'Mardan is Khyber Pakhtunkhwa’s second-largest commercial center, anchored by agricultural trade, retail bazaars, pharmacies, clinics, restaurants, and expanding residential schemes around Sheikh Maltoon Town.',
    tradeHubs: ['Bank Road & Bicket Gunj', 'Charsadda Road Bazaar', 'Shamsi Road', 'Sheikh Maltoon Town'],
    localWorkflows: [
      'Replace paper Udhaar registers with digital customer Khata and PKR daily summaries.',
      'Connect retail counter POS billing with online ordering and COD/EasyPaisa/JazzCash checkout.',
      'Run dine-in restaurant QR menus, pharmacy batch tracking, or property listings from one dashboard.',
    ],
    recommendedIndustries: [
      { categorySlug: 'shop-management-software', label: 'Retail & Kiryana POS', solutionSlug: 'retail-shop-management-software', useCase: 'Walk-in billing, multi-unit stock, and customer Khata.' },
      { categorySlug: 'pharmacy-management-software', label: 'Pharmacies & Medical Stores', solutionSlug: 'pharmacy-management-software', useCase: 'Batch, expiry alerts, and quick counter invoicing.' },
      { categorySlug: 'restaurant-management-software', label: 'Restaurants & Cafes', solutionSlug: 'restaurant-pos-qr-ordering', useCase: 'Counter POS, kitchen display, and dine-in QR ordering.' },
    ],
    faqs: [
      {
        q: 'Does SB Khush have a physical office in Mardan?',
        a: 'No. SB Khush is a cloud-based platform serving businesses in Mardan and across Pakistan online with remote onboarding and support.',
      },
      {
        q: 'Can Mardan shopkeepers use Urdu or Roman Urdu inside the dashboard?',
        a: 'Yes. Staff can switch between English, Urdu (RTL), and Roman Urdu without affecting store URLs or inventory records.',
      },
    ],
    relatedLocationSlugs: ['peshawar', 'abbottabad', 'mingora'],
    relatedGuideSlugs: ['kiryana-udhaar-khata-digital-guide', 'best-pos-software-in-pakistan'],
  }),
  makeEnrichedCity({
    slug: 'sukkur',
    level: 'city',
    nameEn: 'Sukkur',
    nameUr: 'سکھر',
    nameRomanUrdu: 'Sukkur',
    provinceSlug: 'sindh',
    provinceName: 'Sindh',
    divisionName: 'Sukkur',
    districtName: 'Sukkur',
    heroSummary:
      'Wholesale B2B ledgers, retail POS, pharmacies & storefronts across Clock Tower, Shahi Bazaar, Military Road & Rohri (Upper Sindh).',
    commercialProfile:
      'Sukkur acts as Upper Sindh’s commercial junction linking Rohri, Khairpur, Shikarpur, and Jacobabad in wholesale distribution, grain/date trading, electronics, and medical retail.',
    tradeHubs: ['Clock Tower & Shahi Bazaar', 'Military Road & Barrage Road', 'Workshop Road', 'Rohri Commercial Corridor'],
    localWorkflows: [
      'Issue formal wholesale quotations and track buyer Udhaar ledgers across Upper Sindh.',
      'Run counter barcode POS and online pickup/COD from one shared inventory.',
      'Track daily expenses and net PKR profit without spreadsheets.',
    ],
    recommendedIndustries: [
      { categorySlug: 'wholesale-management-software', label: 'Upper Sindh Wholesalers', solutionSlug: 'wholesale-management-software', useCase: 'Bulk rate lists, supplier payables, and credit balances.' },
      { categorySlug: 'shop-management-software', label: 'Retail & Kiryana POS', solutionSlug: 'kiryana-general-store-pos-khata', useCase: 'Counter billing and Khata tracking.' },
      { categorySlug: 'repair-center-software', label: 'Workshop & Auto Service', solutionSlug: 'service-repair-center-software', useCase: 'Job cards, customer estimates, and technician assignments.' },
    ],
    faqs: [
      {
        q: 'Does SB Khush serve businesses in Rohri, Khairpur, and Shikarpur as well?',
        a: 'Yes. All districts and talukas across Sukkur and Larkana Divisions are supported.',
      },
    ],
    relatedLocationSlugs: ['larkana', 'hyderabad', 'nawabshah'],
    relatedGuideSlugs: ['wholesale-moq-b2b-quotations-guide', 'pos-web-stock-sync-pakistan'],
  }),
  makeEnrichedCity({
    slug: 'gwadar',
    level: 'city',
    nameEn: 'Gwadar',
    nameUr: 'گوادر',
    nameRomanUrdu: 'Gwadar',
    provinceSlug: 'balochistan',
    provinceName: 'Balochistan',
    divisionName: 'Makran',
    districtName: 'Gwadar',
    heroSummary:
      'Mobile-ready POS, Khata, wholesale & coastal trade storefronts for Marine Drive, Airport Road & Port City Gwadar merchants.',
    commercialProfile:
      'Gwadar’s growing port, logistics, hospitality, retail, and fisheries/supply ecosystem benefits from lightweight cloud inventory, PKR invoicing, and remote owner oversight.',
    tradeHubs: ['Marine Drive & West Bay', 'Airport Road Commercial', 'Shahi Bazaar Gwadar', 'Pasni & Ormara Trade Route'],
    localWorkflows: [
      'Monitor store sales, expenses, and inventory remotely from any phone or laptop.',
      'Manage B2B supply quotations, supplier payables, and customer Khata.',
      'Run simple Urdu/Roman Urdu billing for counter staff.',
    ],
    recommendedIndustries: [
      { categorySlug: 'shop-management-software', label: 'Retail & Supply Stores', solutionSlug: 'retail-shop-management-software', useCase: 'Cloud POS and supplier ledger management.' },
      { categorySlug: 'distributor-management-software', label: 'Port Logistics & Distributors', solutionSlug: 'wholesale-management-software', useCase: 'Bulk stock allocation and credit invoicing.' },
      { categorySlug: 'service-provider-software', label: 'Service & Maintenance Firms', solutionSlug: 'service-repair-center-software', useCase: 'Quotations, job cards, and invoices.' },
    ],
    faqs: [
      {
        q: 'Can owners monitor Gwadar stores remotely from Karachi or Quetta?',
        a: 'Yes. Real-time cloud dashboards let owners track sales, stock, and staff permissions securely from anywhere.',
      },
    ],
    relatedLocationSlugs: ['turbat', 'quetta', 'karachi'],
    relatedGuideSlugs: ['how-to-start-online-store-pakistan-2026', 'kiryana-khata-digital-register-guide'],
  }),
  makeEnrichedCity({
    slug: 'gilgit',
    level: 'city',
    nameEn: 'Gilgit',
    nameUr: 'گلگت',
    nameRomanUrdu: 'Gilgit',
    provinceSlug: 'gilgit-baltistan',
    provinceName: 'Gilgit-Baltistan',
    divisionName: 'Gilgit',
    districtName: 'Gilgit',
    heroSummary:
      'Digital storefronts for regional dry fruits & crafts, counter POS, pharmacy stock & workshop tools across Jutial, Danyore & NLI Market Gilgit.',
    commercialProfile:
      'Gilgit serves as Gilgit-Baltistan’s commercial capital—connecting Jutial, Danyore, Riverview Road, and Raja Bazaar retail, medical stores, dry-fruit/craft D2C exporters, and vehicle repair hubs.',
    tradeHubs: ['Jutial & Riverview Road', 'NLI Market & Raja Bazaar', 'Danyore Commercial', 'KKH Trade Corridor'],
    localWorkflows: [
      'Launch mobile D2C stores selling Gilgit walnuts, apricots, and crafts nationwide.',
      'Run offline-resilient counter billing, Khata, and winter stock planning.',
      'Track vehicle maintenance and electronics repair jobs cleanly.',
    ],
    recommendedIndustries: [
      { categorySlug: 'online-store-software', label: 'Dry Fruit & Craft D2C Stores', solutionSlug: 'online-store-builder-pakistan', useCase: 'Ship mountain specialties across Pakistan via COD and wallets.' },
      { categorySlug: 'shop-management-software', label: 'General & Retail Stores', solutionSlug: 'kiryana-general-store-pos-khata', useCase: 'POS billing and customer Udhaar ledgers.' },
      { categorySlug: 'repair-center-software', label: 'Auto & Tech Workshops', solutionSlug: 'service-repair-center-software', useCase: 'Repair job tracking and customer estimates.' },
    ],
    faqs: [
      {
        q: 'Can dry fruit merchants in Gilgit sell in KG, Gram, and Packet units online?',
        a: 'Yes. Multi-unit pricing supports Gram, KG, Half-KG, Packet, and Carton seamlessly.',
      },
    ],
    relatedLocationSlugs: ['skardu', 'hunza', 'abbottabad'],
    relatedGuideSlugs: ['multi-unit-pricing-kg-litre-packet-pakistan', 'how-to-start-online-store-pakistan-2026'],
  }),
  makeEnrichedCity({
    slug: 'skardu',
    level: 'city',
    nameEn: 'Skardu',
    nameUr: 'سکردو',
    nameRomanUrdu: 'Skardu',
    provinceSlug: 'gilgit-baltistan',
    provinceName: 'Gilgit-Baltistan',
    divisionName: 'Baltistan',
    districtName: 'Skardu',
    heroSummary:
      'Storefront, POS, inventory & Khata software for Yadgar Chowk retail, Balti crafts D2C, pharmacies & hospitality suppliers across Skardu.',
    commercialProfile:
      'Skardu’s growing tourism, dry-fruit, gem, and retail economy along Yadgar Chowk, College Road, and Shigar/Khaplu roads relies on agile inventory planning and mobile digital commerce.',
    tradeHubs: ['Yadgar Chowk & Ali Chowk', 'College Road & Hussaini Chowk', 'Alamdar Chowk & Kazmi Bazaar'],
    localWorkflows: [
      'Sell Balti dry fruits, sea buckthorn, and wool crafts across Pakistan online.',
      'Manage seasonal stock, supplier purchases, and local Khata credits.',
      'Use mobile POS and Urdu/Roman Urdu screens with zero hardware lock-in.',
    ],
    recommendedIndustries: [
      { categorySlug: 'home-business-software', label: 'Balti Crafts & Home Brands', solutionSlug: 'home-based-seller-storefront', useCase: 'Shareable product links with EasyPaisa/JazzCash confirmation.' },
      { categorySlug: 'shop-management-software', label: 'General & Grocery Stores', solutionSlug: 'kiryana-general-store-pos-khata', useCase: 'Multi-unit stock control and Udhaar ledgers.' },
      { categorySlug: 'pharmacy-management-software', label: 'Pharmacies & Clinics', solutionSlug: 'pharmacy-medical-store-software', useCase: 'Medical store billing and stock records.' },
    ],
    faqs: [
      {
        q: 'Does SB Khush support merchants in Shigar, Khaplu, and Kharmang too?',
        a: 'Yes. Every district in Baltistan Division can use SB Khush online and counter workflows.',
      },
    ],
    relatedLocationSlugs: ['gilgit', 'hunza', 'khaplu'],
    relatedGuideSlugs: ['multi-unit-pricing-kg-litre-packet-pakistan', 'how-to-start-online-store-pakistan-2026'],
  }),
  makeEnrichedCity({
    slug: 'muzaffarabad',
    level: 'city',
    nameEn: 'Muzaffarabad',
    nameUr: 'مظفر آباد',
    nameRomanUrdu: 'Muzaffarabad',
    provinceSlug: 'azad-jammu-kashmir',
    provinceName: 'Azad Jammu & Kashmir',
    divisionName: 'Muzaffarabad',
    districtName: 'Muzaffarabad',
    heroSummary:
      'Ecommerce storefronts, POS counters, pharmacies, clinics & salons across Bank Road, Upper Adda, Chatter Kalas & Chehla Bandi Muzaffarabad.',
    commercialProfile:
      'As Azad Kashmir’s capital, Muzaffarabad centers retail, medical practices, bookstores, fashion shops, and consumer services along Bank Road, Madina Market, Chehla, and Upper Adda.',
    tradeHubs: ['Bank Road & Madina Market', 'Upper Adda & Lower Adda', 'Chehla Bandi & Gojra', 'Chatter Kalas Corridor'],
    localWorkflows: [
      'Operate retail POS synced with mobile storefront orders and local pickup.',
      'Take clinic OPD appointments and barber salon chair bookings online.',
      'Keep supplier invoices and customer Khata cleanly reconciled in PKR.',
    ],
    recommendedIndustries: [
      { categorySlug: 'shop-management-software', label: 'Retail & Apparel Shops', solutionSlug: 'retail-shop-management-software', useCase: 'Walk-in billing and digital storefronts.' },
      { categorySlug: 'clinic-management-software', label: 'Clinics & Pharmacies', solutionSlug: 'clinic-management-software', useCase: 'Doctor timetables and appointment intake.' },
      { categorySlug: 'salon-management-software', label: 'Salons & Grooming Studios', solutionSlug: 'barber-salon-management-software', useCase: 'Chair reservations and walk-in service menus.' },
    ],
    faqs: [
      {
        q: 'Does SB Khush serve Neelum and Hattian Bala merchants near Muzaffarabad?',
        a: 'Yes. All districts across Muzaffarabad Division operate seamlessly on SB Khush.',
      },
    ],
    relatedLocationSlugs: ['mirpur-ajk', 'rawalakot', 'abbottabad'],
    relatedGuideSlugs: ['clinic-appointment-opd-management-pakistan', 'barber-salon-appointment-booking-pakistan'],
  }),
  makeEnrichedCity({
    slug: 'mirpur-ajk',
    level: 'city',
    nameEn: 'Mirpur (AJK)',
    nameUr: 'میرپور (آزاد کشمیر)',
    nameRomanUrdu: 'Mirpur AJK',
    provinceSlug: 'azad-jammu-kashmir',
    provinceName: 'Azad Jammu & Kashmir',
    divisionName: 'Mirpur',
    districtName: 'Mirpur',
    heroSummary:
      'Boutique e-commerce, car detailing, salons, electronics & retail POS across Allama Iqbal Road, Sector F-1 to F-4, Islamgarh & Chakswari Mirpur.',
    commercialProfile:
      'Mirpur features strong consumer spending across fashion boutiques, salons, car detailing studios, electronics showrooms, and medical clinics throughout Sectors B–F, Allama Iqbal Road, and nearby Chakswari & Dadyal.',
    tradeHubs: ['Allama Iqbal Road & Chowk Shaheedan', 'Sectors F-1, F-2, F-3 & F-4', 'Kotli Road & Mirpur Mall', 'Chakswari & Dadyal'],
    localWorkflows: [
      'Showcase clothing, cosmetics, and electronics online with fast mobile checkout.',
      'Manage salon chair bookings, gym passes, and detailing job queues.',
      'Track staff sales commissions and daily cash vs. wallet collections.',
    ],
    recommendedIndustries: [
      { categorySlug: 'clothing-store-software', label: 'Boutiques & Cosmetics', solutionSlug: 'ecommerce-platform-pakistan', useCase: 'Variant catalogs and clean brand storefronts.' },
      { categorySlug: 'car-wash-management-software', label: 'Detailing & Car Care', solutionSlug: 'car-wash-management-software', useCase: 'Package tracking and customer job cards.' },
      { categorySlug: 'salon-management-software', label: 'Salons & Gyms', solutionSlug: 'barber-salon-management-software', useCase: 'Online slot reservations and team rosters.' },
    ],
    faqs: [
      {
        q: 'Can Mirpur boutiques serve both local Mirpur pickup and nationwide Pakistan delivery?',
        a: 'Yes. Both timed store pickup and nationwide courier COD can run side by side.',
      },
    ],
    relatedLocationSlugs: ['muzaffarabad', 'kotli', 'jhelum'],
    relatedGuideSlugs: ['how-to-start-online-store-pakistan-2026', 'barber-salon-appointment-booking-pakistan'],
  }),

  // ===========================
  // NATIONWIDE VERIFIED REGISTRY (ALL 7 ADMINISTRATIVE UNITS: DIVISIONS / DISTRICTS / TEHSILS / CITIES / TOWNS)
  // Browseable nationwide; marked indexEligible: false until enriched via Firestore CMS or verified local profiles
  // ===========================

  // Punjab Districts & Tehsils/Cities
  makeStandardRegistryLocation({ slug: 'wah-cantt', nameEn: 'Wah Cantt', nameUr: 'واہ کینٹ', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Rawalpindi', districtName: 'Rawalpindi', tehsilName: 'Taxila' }),
  makeStandardRegistryLocation({ slug: 'taxila', nameEn: 'Taxila', nameUr: 'ٹیکسلا', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Rawalpindi', districtName: 'Rawalpindi', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'gujar-khan', nameEn: 'Gujar Khan', nameUr: 'گوجر خان', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Rawalpindi', districtName: 'Rawalpindi', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'murree', nameEn: 'Murree', nameUr: 'مری', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Rawalpindi', districtName: 'Murree', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'attock', nameEn: 'Attock', nameUr: 'اٹک', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Rawalpindi', districtName: 'Attock', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'jhelum', nameEn: 'Jhelum', nameUr: 'جہلم', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Rawalpindi', districtName: 'Jhelum', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'chakwal', nameEn: 'Chakwal', nameUr: 'چکوال', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Rawalpindi', districtName: 'Chakwal', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'talagang', nameEn: 'Talagang', nameUr: 'تلہ گنگ', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Rawalpindi', districtName: 'Talagang', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'sheikhupura', nameEn: 'Sheikhupura', nameUr: 'شیخوپورہ', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Lahore', districtName: 'Sheikhupura', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'kasur', nameEn: 'Kasur', nameUr: 'قصور', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Lahore', districtName: 'Kasur', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'nankana-sahib', nameEn: 'Nankana Sahib', nameUr: 'ننکانہ صاحب', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Lahore', districtName: 'Nankana Sahib', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'pattoki', nameEn: 'Pattoki', nameUr: 'پتوکی', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Lahore', districtName: 'Kasur', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'gujrat', nameEn: 'Gujrat', nameUr: 'گجرات', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Gujrat', districtName: 'Gujrat', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'kharian', nameEn: 'Kharian', nameUr: 'کھاریاں', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Gujrat', districtName: 'Gujrat', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'mandi-bahauddin', nameEn: 'Mandi Bahauddin', nameUr: 'منڈی بہاؤالدین', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Gujrat', districtName: 'Mandi Bahauddin', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'hafizabad', nameEn: 'Hafizabad', nameUr: 'حافظ آباد', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Gujranwala', districtName: 'Hafizabad', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'wazirabad', nameEn: 'Wazirabad', nameUr: 'وزیر آباد', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Gujrat', districtName: 'Wazirabad', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'narowal', nameEn: 'Narowal', nameUr: 'نارووال', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Gujranwala', districtName: 'Narowal', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'daska', nameEn: 'Daska', nameUr: 'ڈسکہ', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Gujranwala', districtName: 'Sialkot', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'jhang', nameEn: 'Jhang', nameUr: 'جھنگ', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Faisalabad', districtName: 'Jhang', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'chiniot', nameEn: 'Chiniot', nameUr: 'چنیوٹ', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Faisalabad', districtName: 'Chiniot', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'toba-tek-singh', nameEn: 'Toba Tek Singh', nameUr: 'ٹوبہ ٹیک سنگھ', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Faisalabad', districtName: 'Toba Tek Singh', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'kamalia', nameEn: 'Kamalia', nameUr: 'کمالیہ', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Faisalabad', districtName: 'Toba Tek Singh', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'gojra', nameEn: 'Gojra', nameUr: 'گوجرہ', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Faisalabad', districtName: 'Toba Tek Singh', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'okara', nameEn: 'Okara', nameUr: 'اوکاڑہ', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Sahiwal', districtName: 'Okara', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'depalpur', nameEn: 'Depalpur', nameUr: 'دیپالپور', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Sahiwal', districtName: 'Okara', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'pakpattan', nameEn: 'Pakpattan', nameUr: 'پاکپتن', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Sahiwal', districtName: 'Pakpattan', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'arifwala', nameEn: 'Arifwala', nameUr: 'عارف والا', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Sahiwal', districtName: 'Pakpattan', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'vehari', nameEn: 'Vehari', nameUr: 'وہاڑی', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Multan', districtName: 'Vehari', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'burewala', nameEn: 'Burewala', nameUr: 'بورے والا', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Multan', districtName: 'Vehari', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'khanewal', nameEn: 'Khanewal', nameUr: 'خانیوال', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Multan', districtName: 'Khanewal', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'mian-channu', nameEn: 'Mian Channu', nameUr: 'میاں چنوں', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Multan', districtName: 'Khanewal', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'lodhran', nameEn: 'Lodhran', nameUr: 'لودھراں', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Multan', districtName: 'Lodhran', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'rahim-yar-khan', nameEn: 'Rahim Yar Khan', nameUr: 'رحیم یار خان', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Bahawalpur', districtName: 'Rahim Yar Khan', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'sadiqabad', nameEn: 'Sadiqabad', nameUr: 'صادق آباد', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Bahawalpur', districtName: 'Rahim Yar Khan', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'bahawalnagar', nameEn: 'Bahawalnagar', nameUr: 'بہاولنگر', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Bahawalpur', districtName: 'Bahawalnagar', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'hasilpur', nameEn: 'Hasilpur', nameUr: 'حاصل پور', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Bahawalpur', districtName: 'Bahawalpur', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'ahmadpur-east', nameEn: 'Ahmadpur East', nameUr: 'احمد پور شرقیہ', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Bahawalpur', districtName: 'Bahawalpur', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'dera-ghazi-khan', nameEn: 'Dera Ghazi Khan', nameUr: 'ڈیرہ غازی خان', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Dera Ghazi Khan', districtName: 'Dera Ghazi Khan', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'muzaffargarh', nameEn: 'Muzaffargarh', nameUr: 'مظفر گڑھ', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Dera Ghazi Khan', districtName: 'Muzaffargarh', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'rajanpur', nameEn: 'Rajanpur', nameUr: 'راجن پور', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Dera Ghazi Khan', districtName: 'Rajanpur', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'layyah', nameEn: 'Layyah', nameUr: 'لیہ', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Dera Ghazi Khan', districtName: 'Layyah', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'kot-addu', nameEn: 'Kot Addu', nameUr: 'کوٹ ادو', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Dera Ghazi Khan', districtName: 'Kot Addu', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'khushab', nameEn: 'Khushab', nameUr: 'خوشاب', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Sargodha', districtName: 'Khushab', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'mianwali', nameEn: 'Mianwali', nameUr: 'میانوالی', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Sargodha', districtName: 'Mianwali', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'bhakkar', nameEn: 'Bhakkar', nameUr: 'بھکر', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Sargodha', districtName: 'Bhakkar', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'bhalwal', nameEn: 'Bhalwal', nameUr: 'بھلوال', provinceSlug: 'punjab', provinceName: 'Punjab', divisionName: 'Sargodha', districtName: 'Sargodha', level: 'tehsil' }),

  // Sindh Districts & Talukas/Cities
  makeStandardRegistryLocation({ slug: 'larkana', nameEn: 'Larkana', nameUr: 'لاڑکانہ', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Larkana', districtName: 'Larkana', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'nawabshah', nameEn: 'Nawabshah', nameUr: 'نواب شاہ', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Shaheed Benazirabad', districtName: 'Shaheed Benazirabad', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'kotri', nameEn: 'Kotri', nameUr: 'کوٹری', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Hyderabad', districtName: 'Jamshoro', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'jamshoro', nameEn: 'Jamshoro', nameUr: 'جامشورو', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Hyderabad', districtName: 'Jamshoro', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'mirpur-khas', nameEn: 'Mirpur Khas', nameUr: 'میرپور خاص', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Mirpur Khas', districtName: 'Mirpur Khas', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'khairpur', nameEn: 'Khairpur', nameUr: 'خیرپور', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Sukkur', districtName: 'Khairpur', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'ghotki', nameEn: 'Ghotki', nameUr: 'گھوٹکی', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Sukkur', districtName: 'Ghotki', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'shikarpur', nameEn: 'Shikarpur', nameUr: 'شکارپور', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Larkana', districtName: 'Shikarpur', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'jacobabad', nameEn: 'Jacobabad', nameUr: 'جیکب آباد', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Larkana', districtName: 'Jacobabad', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'dadu', nameEn: 'Dadu', nameUr: 'دادو', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Hyderabad', districtName: 'Dadu', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'badin', nameEn: 'Badin', nameUr: 'بدین', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Hyderabad', districtName: 'Badin', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'thatta', nameEn: 'Thatta', nameUr: 'ٹھٹہ', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Hyderabad', districtName: 'Thatta', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'tando-allahyar', nameEn: 'Tando Allahyar', nameUr: 'ٹنڈو الہ یار', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Hyderabad', districtName: 'Tando Allahyar', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'sanghar', nameEn: 'Sanghar', nameUr: 'سانگھڑ', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Shaheed Benazirabad', districtName: 'Sanghar', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'umerkot', nameEn: 'Umerkot', nameUr: 'عمرکوٹ', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Mirpur Khas', districtName: 'Umerkot', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'mithi', nameEn: 'Mithi', nameUr: 'مٹھی', provinceSlug: 'sindh', provinceName: 'Sindh', divisionName: 'Mirpur Khas', districtName: 'Tharparkar', level: 'tehsil' }),

  // Khyber Pakhtunkhwa Districts & Tehsils/Cities
  makeStandardRegistryLocation({ slug: 'swabi', nameEn: 'Swabi', nameUr: 'صوابی', provinceSlug: 'khyber-pakhtunkhwa', provinceName: 'Khyber Pakhtunkhwa', divisionName: 'Mardan', districtName: 'Swabi', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'nowshera', nameEn: 'Nowshera', nameUr: 'نوشہرہ', provinceSlug: 'khyber-pakhtunkhwa', provinceName: 'Khyber Pakhtunkhwa', divisionName: 'Peshawar', districtName: 'Nowshera', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'charsadda', nameEn: 'Charsadda', nameUr: 'چارسدہ', provinceSlug: 'khyber-pakhtunkhwa', provinceName: 'Khyber Pakhtunkhwa', divisionName: 'Peshawar', districtName: 'Charsadda', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'kohat', nameEn: 'Kohat', nameUr: 'کوہاٹ', provinceSlug: 'khyber-pakhtunkhwa', provinceName: 'Khyber Pakhtunkhwa', divisionName: 'Kohat', districtName: 'Kohat', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'karak', nameEn: 'Karak', nameUr: 'کرک', provinceSlug: 'khyber-pakhtunkhwa', provinceName: 'Khyber Pakhtunkhwa', divisionName: 'Kohat', districtName: 'Karak', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'bannu', nameEn: 'Bannu', nameUr: 'بنوں', provinceSlug: 'khyber-pakhtunkhwa', provinceName: 'Khyber Pakhtunkhwa', divisionName: 'Bannu', districtName: 'Bannu', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'lakki-marwat', nameEn: 'Lakki Marwat', nameUr: 'لکی مروت', provinceSlug: 'khyber-pakhtunkhwa', provinceName: 'Khyber Pakhtunkhwa', divisionName: 'Bannu', districtName: 'Lakki Marwat', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'dera-ismail-khan', nameEn: 'Dera Ismail Khan', nameUr: 'ڈیرہ اسماعیل خان', provinceSlug: 'khyber-pakhtunkhwa', provinceName: 'Khyber Pakhtunkhwa', divisionName: 'Dera Ismail Khan', districtName: 'Dera Ismail Khan', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'haripur', nameEn: 'Haripur', nameUr: 'ہری پور', provinceSlug: 'khyber-pakhtunkhwa', provinceName: 'Khyber Pakhtunkhwa', divisionName: 'Hazara', districtName: 'Haripur', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'mansehra', nameEn: 'Mansehra', nameUr: 'مانسہرہ', provinceSlug: 'khyber-pakhtunkhwa', provinceName: 'Khyber Pakhtunkhwa', divisionName: 'Hazara', districtName: 'Mansehra', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'battagram', nameEn: 'Battagram', nameUr: 'بٹگرام', provinceSlug: 'khyber-pakhtunkhwa', provinceName: 'Khyber Pakhtunkhwa', divisionName: 'Hazara', districtName: 'Battagram', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'timergara', nameEn: 'Timergara', nameUr: 'تیمرگرہ', provinceSlug: 'khyber-pakhtunkhwa', provinceName: 'Khyber Pakhtunkhwa', divisionName: 'Malakand', districtName: 'Lower Dir', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'chitral', nameEn: 'Chitral', nameUr: 'چترال', provinceSlug: 'khyber-pakhtunkhwa', provinceName: 'Khyber Pakhtunkhwa', divisionName: 'Malakand', districtName: 'Lower Chitral', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'buner', nameEn: 'Buner', nameUr: 'بونیر', provinceSlug: 'khyber-pakhtunkhwa', provinceName: 'Khyber Pakhtunkhwa', divisionName: 'Malakand', districtName: 'Buner', level: 'district' }),

  // Balochistan Districts & Tehsils/Cities
  makeStandardRegistryLocation({ slug: 'turbat', nameEn: 'Turbat', nameUr: 'تربت', provinceSlug: 'balochistan', provinceName: 'Balochistan', divisionName: 'Makran', districtName: 'Kech', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'khuzdar', nameEn: 'Khuzdar', nameUr: 'خضدار', provinceSlug: 'balochistan', provinceName: 'Balochistan', divisionName: 'Kalat', districtName: 'Khuzdar', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'hub', nameEn: 'Hub', nameUr: 'حب', provinceSlug: 'balochistan', provinceName: 'Balochistan', divisionName: 'Kalat', districtName: 'Hub', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'chaman', nameEn: 'Chaman', nameUr: 'چمن', provinceSlug: 'balochistan', provinceName: 'Balochistan', divisionName: 'Quetta', districtName: 'Chaman', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'sibi', nameEn: 'Sibi', nameUr: 'سبی', provinceSlug: 'balochistan', provinceName: 'Balochistan', divisionName: 'Sibi', districtName: 'Sibi', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'zhob', nameEn: 'Zhob', nameUr: 'ژوب', provinceSlug: 'balochistan', provinceName: 'Balochistan', divisionName: 'Zhob', districtName: 'Zhob', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'loralai', nameEn: 'Loralai', nameUr: 'لورالائی', provinceSlug: 'balochistan', provinceName: 'Balochistan', divisionName: 'Loralai', districtName: 'Loralai', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'dera-murad-jamali', nameEn: 'Dera Murad Jamali', nameUr: 'ڈیرہ مراد جمالی', provinceSlug: 'balochistan', provinceName: 'Balochistan', divisionName: 'Nasirabad', districtName: 'Nasirabad', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'pishin', nameEn: 'Pishin', nameUr: 'پشین', provinceSlug: 'balochistan', provinceName: 'Balochistan', divisionName: 'Quetta', districtName: 'Pishin', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'panjgur', nameEn: 'Panjgur', nameUr: 'پنجگور', provinceSlug: 'balochistan', provinceName: 'Balochistan', divisionName: 'Makran', districtName: 'Panjgur', level: 'district' }),

  // Gilgit-Baltistan Districts & Towns
  makeStandardRegistryLocation({ slug: 'hunza', nameEn: 'Hunza (Karimabad)', nameUr: 'ہنزہ', provinceSlug: 'gilgit-baltistan', provinceName: 'Gilgit-Baltistan', divisionName: 'Gilgit', districtName: 'Hunza', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'chilas', nameEn: 'Chilas', nameUr: 'چلاس', provinceSlug: 'gilgit-baltistan', provinceName: 'Gilgit-Baltistan', divisionName: 'Diamer', districtName: 'Diamer', level: 'tehsil' }),
  makeStandardRegistryLocation({ slug: 'astore', nameEn: 'Astore', nameUr: 'استور', provinceSlug: 'gilgit-baltistan', provinceName: 'Gilgit-Baltistan', divisionName: 'Diamer', districtName: 'Astore', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'gahkuch', nameEn: 'Gahkuch (Ghizer)', nameUr: 'گاہکوچ (غذر)', provinceSlug: 'gilgit-baltistan', provinceName: 'Gilgit-Baltistan', divisionName: 'Gilgit', districtName: 'Ghizer', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'khaplu', nameEn: 'Khaplu (Ghanche)', nameUr: 'خپلو', provinceSlug: 'gilgit-baltistan', provinceName: 'Gilgit-Baltistan', divisionName: 'Baltistan', districtName: 'Ghanche', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'shigar', nameEn: 'Shigar', nameUr: 'شگر', provinceSlug: 'gilgit-baltistan', provinceName: 'Gilgit-Baltistan', divisionName: 'Baltistan', districtName: 'Shigar', level: 'district' }),

  // Azad Jammu & Kashmir Districts & Tehsils
  makeStandardRegistryLocation({ slug: 'kotli', nameEn: 'Kotli', nameUr: 'کوٹلی', provinceSlug: 'azad-jammu-kashmir', provinceName: 'Azad Jammu & Kashmir', divisionName: 'Mirpur', districtName: 'Kotli', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'bhimber', nameEn: 'Bhimber', nameUr: 'بھمبر', provinceSlug: 'azad-jammu-kashmir', provinceName: 'Azad Jammu & Kashmir', divisionName: 'Mirpur', districtName: 'Bhimber', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'rawalakot', nameEn: 'Rawalakot (Poonch)', nameUr: 'راولاکوٹ', provinceSlug: 'azad-jammu-kashmir', provinceName: 'Azad Jammu & Kashmir', divisionName: 'Poonch', districtName: 'Poonch', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'bagh', nameEn: 'Bagh', nameUr: 'باغ', provinceSlug: 'azad-jammu-kashmir', provinceName: 'Azad Jammu & Kashmir', divisionName: 'Poonch', districtName: 'Bagh', level: 'district' }),
  makeStandardRegistryLocation({ slug: 'athmuqam', nameEn: 'Athmuqam (Neelum)', nameUr: 'اٹھمقام (نیلم)', provinceSlug: 'azad-jammu-kashmir', provinceName: 'Azad Jammu & Kashmir', divisionName: 'Muzaffarabad', districtName: 'Neelum', level: 'district' }),
];

export const ALL_PROVINCE_SLUGS = ALL_PAKISTAN_PROVINCES.map((p) => p.slug);

export function getProvinceBySlug(slug?: string): PakistanProvinceMeta | undefined {
  const clean = String(slug || '').trim().toLowerCase();
  if (!clean) return undefined;
  return ALL_PAKISTAN_PROVINCES.find((p) => p.slug === clean);
}

export function getLocationsByProvince(provinceSlug: string): PakistanLocationNode[] {
  const clean = String(provinceSlug || '').trim().toLowerCase();
  return ALL_PAKISTAN_LOCATION_NODES.filter((loc) => loc.provinceSlug === clean);
}

export function getLocationNodeBySlugs(
  provinceSlug?: string,
  locationSlug?: string
): PakistanLocationNode | undefined {
  const p = String(provinceSlug || '').trim().toLowerCase();
  const l = String(locationSlug || '').trim().toLowerCase();
  if (!p || !l) return undefined;
  return ALL_PAKISTAN_LOCATION_NODES.find(
    (node) => node.provinceSlug === p && node.slug === l
  );
}

export function findLocationNodeBySlug(locationSlug?: string): PakistanLocationNode | undefined {
  const clean = String(locationSlug || '').trim().toLowerCase();
  if (!clean) return undefined;
  const normalized = clean === 'mirpur' ? 'mirpur-ajk' : clean;
  return ALL_PAKISTAN_LOCATION_NODES.find((node) => node.slug === normalized);
}

export function getIndexEligibleLocations(): PakistanLocationNode[] {
  return ALL_PAKISTAN_LOCATION_NODES.filter((loc) => loc.indexEligible);
}

export function buildProvincePath(provinceSlug: string): string {
  return `/business-software/${provinceSlug}`;
}

export function buildLocationPath(provinceSlug: string, locationSlug: string): string {
  return `/business-software/${provinceSlug}/${locationSlug}`;
}

export function buildCategoryLocationPath(
  provinceSlug: string,
  locationSlug: string,
  categorySlug: string
): string {
  return `/business-software/${provinceSlug}/${locationSlug}/${categorySlug}`;
}

/**
 * Resolves any legacy `/cities` or `/cities/:citySlug` route to its canonical nationwide path.
 */
export function resolveLegacyCityRedirectPath(citySlug?: string): string {
  const clean = String(citySlug || '').trim().toLowerCase();
  if (!clean) return '/business-software';
  const node = findLocationNodeBySlug(clean);
  if (!node) return '/business-software';
  return buildLocationPath(node.provinceSlug, node.slug);
}

export function searchNationwideLocations(
  query: string,
  provinceFilter?: string
): PakistanLocationNode[] {
  const cleanQuery = String(query || '').trim().toLowerCase();
  const cleanProvince = String(provinceFilter || '').trim().toLowerCase();
  return ALL_PAKISTAN_LOCATION_NODES.filter((loc) => {
    if (cleanProvince && loc.provinceSlug !== cleanProvince) return false;
    if (!cleanQuery) return true;
    return (
      loc.nameEn.toLowerCase().includes(cleanQuery) ||
      loc.nameUr.includes(cleanQuery) ||
      loc.nameRomanUrdu.toLowerCase().includes(cleanQuery) ||
      loc.districtName.toLowerCase().includes(cleanQuery) ||
      loc.divisionName.toLowerCase().includes(cleanQuery) ||
      loc.provinceName.toLowerCase().includes(cleanQuery) ||
      (loc.tehsilName || '').toLowerCase().includes(cleanQuery)
    );
  });
}

export function evaluateLocationQualityScore(node: {
  heroSummary?: string;
  commercialProfile?: string;
  tradeHubs?: string[];
  localWorkflows?: string[];
  faqs?: FaqSchemaItem[];
}): { score: number; eligible: boolean } {
  let score = 0;
  if ((node.heroSummary || '').trim().length >= 80) score += 25;
  if ((node.commercialProfile || '').trim().length >= 120) score += 25;
  if ((node.tradeHubs || []).length >= 2) score += 15;
  if ((node.localWorkflows || []).length >= 2) score += 15;
  if ((node.faqs || []).length >= 1) score += 20;
  return {
    score,
    eligible: score >= 80,
  };
}
