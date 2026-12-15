import { FaqSchemaItem } from '../utils/seo';

export interface SeoCityPageData {
  slug: string;
  cityName: string;
  province: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  eyebrow: string;
  heroSummary: string;
  commercialProfile: string;
  tradeHubs: string[];
  topIndustries: Array<{ label: string; solutionSlug: string; useCase: string }>;
  localWorkflows: string[];
  faqs: FaqSchemaItem[];
  relatedCitySlugs: string[];
  relatedGuideSlugs: string[];
}

export const SEO_CITIES: SeoCityPageData[] = [
  {
    slug: 'karachi',
    cityName: 'Karachi',
    province: 'Sindh',
    metaTitle: 'Ecommerce, POS & Business Software in Karachi | SB Khush',
    metaDescription:
      'Run online stores, counter POS billing, wholesale B2B ledgers, and COD/wallet checkouts for retail, garments, electronics & clinics across Karachi.',
    h1: 'Ecommerce & Business Management Software for Karachi Merchants',
    eyebrow: 'Karachi · Sindh Commercial Cloud',
    heroSummary:
      'From Saddar electronics and Tariq Road apparel to Clifton clinics and Korangi wholesale suppliers, manage storefronts, POS counters, and PKR ledgers in one system.',
    commercialProfile:
      'Karachi operates as Pakistan’s highest-volume wholesale port and multi-neighborhood retail market. High transaction frequency across Clifton, DHA, Gulshan-e-Iqbal, North Nazimabad, and Saddar requires shared online-plus-counter stock control and rapid mobile wallet verification.',
    tradeHubs: ['Saddar & Zainab Market', 'Tariq Road & Bahadurabad', 'Clifton & DHA', 'Gulshan & Johar', 'Jodia Bazaar & SITE'],
    topIndustries: [
      { label: 'Retail & Departmental POS', solutionSlug: 'retail-shop-management-software', useCase: 'Barcode counter billing and neighborhood timed self-pickup across Gulshan & DHA.' },
      { label: 'Wholesalers & Port Distributors', solutionSlug: 'wholesale-management-software', useCase: 'Carton MOQ rate cards, B2B quotations, and retailer credit limits.' },
      { label: 'Apparel & Cosmetics D2C', solutionSlug: 'online-shopping-store-creator-pakistan', useCase: 'Nationwide COD checkout from Karachi warehouses with order tracking.' },
    ],
    localWorkflows: [
      'Offer same-day store pickup slots in high-density neighborhoods to cut courier return rates.',
      'Sync Clifton or Saddar counter stock directly with web orders so popular SKUs never oversell.',
      'Verify EasyPaisa, JazzCash, and Meezan/HBL IBFT screenshots privately inside your tenant portal.',
    ],
    faqs: [
      {
        q: 'Can Karachi wholesalers separate public storefront prices from landed import costs?',
        a: 'Yes. The Wholesaler and Distributor modes protect landed purchase costs behind owner-only permissions while showing structured MOQ tiers to buyers.',
      },
      {
        q: 'Does SB Khush support multiple cashiers for busy Karachi retail counters?',
        a: 'Yes. Paid plans include team seats with cashier and manager permissions plus individual sales accountability.',
      },
      {
        q: 'Can stores configure Karachi-wide delivery fees and free shipping limits?',
        a: 'Yes. Configure flat delivery fees, free-shipping order minimums, and optional store pickup in Payment & Delivery settings.',
      },
      {
        q: 'Is there an upfront setup fee for Karachi merchants?',
        a: 'No. Every Karachi store starts on a 14-day Free Trial at Rs. 0 with PKR plans starting from Rs. 799/month.',
      },
    ],
    relatedCitySlugs: ['hyderabad', 'lahore', 'islamabad'],
    relatedGuideSlugs: ['wholesale-moq-b2b-quotations-guide', 'easypaisa-jazzcash-cod-checkout-setup'],
  },
  {
    slug: 'lahore',
    cityName: 'Lahore',
    province: 'Punjab',
    metaTitle: 'Ecommerce, POS & Shop Software in Lahore | SB Khush',
    metaDescription:
      'Power your Lahore retail boutique, Shah Alam wholesale trade, gym, salon, or clinic with SB Khush online stores, counter POS billing, and PKR reports.',
    h1: 'Online Store & POS Management Software for Lahore Businesses',
    eyebrow: 'Lahore · Punjab Retail & Service Hub',
    heroSummary:
      'Built for Gulberg boutiques, Shah Alam Market wholesalers, Hall Road electronics, Johar Town clinics & gyms, and DHA salons scaling digitally.',
    commercialProfile:
      'Lahore combines vibrant boutique D2C fashion, sprawling wholesale bazaars like Shah Alam and Azam Cloth Market, and booming fitness, salon, and private clinic chains across DHA, Gulberg, Model Town, and Johar Town.',
    tradeHubs: ['Gulberg & Liberty Market', 'Shah Alam & Anarkali', 'Hall Road & Hafeez Center', 'DHA & Bahria Town', 'Johar Town & Model Town'],
    topIndustries: [
      { label: 'Clothing & Boutique Stores', solutionSlug: 'ecommerce-platform-pakistan', useCase: 'Size/fabric variant tracking and editorial storefront cards for Lahore fashion labels.' },
      { label: 'Gyms, Clinics & Salons', solutionSlug: 'gym-management-software', useCase: 'QR member check-ins, OPD appointment requests, and chair reservations.' },
      { label: 'Electronics & Counter POS', solutionSlug: 'pos-and-sales-management', useCase: 'Rapid Hall Road & Hafeez Center counter billing with warranty/supplier records.' },
    ],
    localWorkflows: [
      'Handle high-volume seasonal Eid collections online while scanning walk-in retail bills at your outlet counter.',
      'Let salon and clinic customers reserve exact slots online via /barber/ or /clinic/ links.',
      'Switch staff dashboards cleanly to Urdu or Roman Urdu for fast cashier onboarding.',
    ],
    faqs: [
      {
        q: 'Can Lahore fashion stores track unstitched and stitched variants in one SKU list?',
        a: 'Yes. Variant pricing and stock controls let boutiques manage sizes, colors, and pieces seamlessly.',
      },
      {
        q: 'Do Lahore gyms get QR attendance tracking without buying biometric hardware?',
        a: 'Yes. Members check in at the front desk using digital QR codes right inside SB Khush Gym Management.',
      },
      {
        q: 'Can car showrooms along Jail Road or Maulana Shaukat Ali Road use SB Khush?',
        a: 'Yes. The Car Dealer mode showcases showroom stock publicly while keeping purchase cost and broker splits strictly private.',
      },
      {
        q: 'How do merchants pay for subscriptions in Lahore?',
        a: 'Merchants can evaluate free for 14 days and upgrade via local PKR payment workflows with zero commission on store sales.',
      },
    ],
    relatedCitySlugs: ['gujranwala', 'faisalabad', 'islamabad'],
    relatedGuideSlugs: ['how-to-start-online-store-pakistan-2026', 'gym-qr-attendance-renewal-guide'],
  },
  {
    slug: 'islamabad',
    cityName: 'Islamabad',
    province: 'Islamabad Capital Territory',
    metaTitle: 'SaaS Business, Clinic, Salon & Store Software Islamabad | SB Khush',
    metaDescription:
      'Online store builder, clinic appointments, gym QR check-in, car detailing queues & modern retail POS software for Islamabad sectors F, G, I, E & Bahria/DHA.',
    h1: 'Modern Storefront, Clinic & Service Software for Islamabad',
    eyebrow: 'Islamabad · Capital Territory',
    heroSummary:
      'Streamline sector markets across F-6, F-7, F-10, G-9, G-11, I-8, and Blue Area with appointment booking portals, boutique retail checkouts, and real-time analytics.',
    commercialProfile:
      'Islamabad’s commercial sector markets rely heavily on organized appointment-driven services—specialist clinics, grooming studios, boutique gyms, auto detailing centers—alongside modern neighborhood grocery and specialty stores serving families who value online convenience and OTP self-pickup.',
    tradeHubs: ['Blue Area & Jinnah Super (F-7)', 'Super Market (F-6) & F-10 Markaz', 'I-8 & G-9 Karachi Company', 'G-11 & G-13 Markaz', 'DHA & Bahria Enclave'],
    topIndustries: [
      { label: 'Clinics & Pharmacies', solutionSlug: 'clinic-management-software', useCase: 'Privacy-first OPD scheduling and pharmacy self-pickup counters in F-8, F-10 & I-8.' },
      { label: 'Salons & Car Detailing', solutionSlug: 'car-wash-management-software', useCase: 'Plate-based wash bay queues and online barber chair bookings.' },
      { label: 'Boutique & Specialty Stores', solutionSlug: 'online-store-builder-pakistan', useCase: 'Clean storefronts with timed sector pickup slots and EasyPaisa/IBFT checkout.' },
    ],
    localWorkflows: [
      'Offer busy commuters timed self-pickup slots with 6-digit OTP verification in sector markaz shops.',
      'Manage multi-doctor OPD calendars with strict administrative patient data isolation.',
      'Equip service reception desks with bilingual English/Urdu appointment and billing tools.',
    ],
    faqs: [
      {
        q: 'Can Islamabad clinics take online appointment requests safely?',
        a: 'Yes. Dedicated /clinic/your-clinic portals present verified doctor schedules and capture booking requests while keeping patient logs strictly private.',
      },
      {
        q: 'Can sector markaz grocers and chemists offer timed evening pickup?',
        a: 'Yes. Built-in Store Self-Pickup lets shoppers select a collection window online to skip waiting lines.',
      },
      {
        q: 'Is SB Khush cloud-hosted for multi-branch owners working between Islamabad and Rawalpindi?',
        a: 'Yes. Owners can manage operations cleanly over the web from any desktop or smartphone across both cities.',
      },
      {
        q: 'Can home-based bakers and artisans in Islamabad sell without full storefront setup overhead?',
        a: 'Yes. Home-Based Seller mode supports fast catalog creation and WhatsApp ordering.',
      },
    ],
    relatedCitySlugs: ['rawalpindi', 'lahore', 'peshawar'],
    relatedGuideSlugs: ['clinic-privacy-first-opd-booking-guide', 'car-wash-bay-queue-revenue-guide'],
  },
  {
    slug: 'rawalpindi',
    cityName: 'Rawalpindi',
    province: 'Punjab',
    metaTitle: 'Shop POS, Dairy, Kiryana & Repair Software Rawalpindi | SB Khush',
    metaDescription:
      'Digital dukaan, kiryana POS, Khata ledger, dairy delivery sheets & repair shop job cards for businesses across Raja Bazaar, Saddar, Satellite Town & Chaklala.',
    h1: 'POS, Khata & Online Store Software for Rawalpindi Businesses',
    eyebrow: 'Rawalpindi · Twin Cities Commerce',
    heroSummary:
      'Built for Raja Bazaar wholesalers, Saddar electronics and mobile repair shops, Satellite Town boutiques, and neighborhood dairies across Rawalpindi.',
    commercialProfile:
      'Rawalpindi spans dense wholesale and repair ecosystems around Raja Bazaar, Murree Road, and Saddar alongside busy residential communities in Satellite Town, Chaklala Scheme III, and Bahria Town Phases 1–8 requiring reliable dairy deliveries, pharmacies, and kiryana Khata tracking.',
    tradeHubs: ['Raja Bazaar & Moti Bazaar', 'Saddar & Bank Road', 'Commercial Market & Satellite Town', 'Murree Road & Six Road', 'Chaklala & Bahria Town'],
    topIndustries: [
      { label: 'Mobile & Electronics Repair', solutionSlug: 'service-business-management', useCase: 'IMEI/serial repair job cards, spare parts margins, and warranty tracking around Saddar.' },
      { label: 'Milk Shops & Dairy Routes', solutionSlug: 'dairy-business-management', useCase: 'Morning/evening litre sheets and monthly household dairy balances.' },
      { label: 'Kiryana, Pharmacy & Wholesale', solutionSlug: 'digital-dukaan-pakistan', useCase: 'Roman Urdu & Urdu billing with customer Udhaar Khata and counter POS.' },
    ],
    localWorkflows: [
      'Track morning and evening milk deliveries across Satellite Town & Chaklala streets without paper errors.',
      'Manage IMEI repair tickets and spare parts margins cleanly for Saddar & Murree Road shops.',
      'Run customer Udhaar ledgers with one-tap WhatsApp payment reminders.',
    ],
    faqs: [
      {
        q: 'Can Rawalpindi milk shops track daily morning and evening deliveries?',
        a: 'Yes. The Dairy mode manages AM/PM delivery quantities, recurring litre plans, and monthly customer bills.',
      },
      {
        q: 'Does SB Khush work well in Roman Urdu or Urdu for Raja Bazaar staff?',
        a: 'Yes. Instant language switching across Urdu, Roman Urdu, and English simplifies daily billing.',
      },
      {
        q: 'Can mobile repair shops track technician jobs and spare part costs?',
        a: 'Yes. Dedicated job cards track device serial/IMEI, fault details, parts vs. labor cost, and warranties.',
      },
      {
        q: 'Can Twin Cities merchants serve customers in both Rawalpindi and Islamabad?',
        a: 'Yes. Storefronts accept orders across both cities with customizable delivery or store pickup options.',
      },
    ],
    relatedCitySlugs: ['islamabad', 'sargodha', 'lahore'],
    relatedGuideSlugs: ['service-repair-job-cards-warranty-guide', 'dairy-morning-evening-delivery-ledger-guide'],
  },
  {
    slug: 'faisalabad',
    cityName: 'Faisalabad',
    province: 'Punjab',
    metaTitle: 'Wholesale, Textile & POS Software in Faisalabad | SB Khush',
    metaDescription:
      'B2B wholesale rate cards, garment variants, MOQ quotations, counter POS, and inventory software for Faisalabad clock tower bazaars & textile traders.',
    h1: 'Wholesale, Textile & Retail Software for Faisalabad Commerce',
    eyebrow: 'Faisalabad · Textile & Trade Powerhouse',
    heroSummary:
      'Equip Clock Tower bazaar traders, factory outlet clothing brands, yarn/fabric wholesalers, and city retailers with B2B quotations, MOQ rules, and retail POS.',
    commercialProfile:
      'As Pakistan’s textile and industrial trade capital, Faisalabad merchants move high-volume carton, bale, and suit orders across the Eight Bazaars, Susan Road retail, and Kohinoor City outlets—balancing B2B credit accounts alongside nationwide D2C apparel orders.',
    tradeHubs: ['Clock Tower & Eight Bazaars', 'Montgomery & Karkhana Bazaar', 'Susan Road & Kohinoor', 'People’s Colony', 'D-Ground'],
    topIndustries: [
      { label: 'B2B Wholesale & Supply', solutionSlug: 'wholesale-management-software', useCase: 'Carton/bale MOQs, dealer quotations, and retailer credit ceilings.' },
      { label: 'Factory Outlet & Clothing D2C', solutionSlug: 'online-store-builder-pakistan', useCase: 'Sell stitched/unstitched lawn and winter suits nationwide with COD.' },
      { label: 'Warehouse Stock Control', solutionSlug: 'inventory-management-software', useCase: 'Multi-unit pack, carton, and piece inventory tracking with real COGS.' },
    ],
    localWorkflows: [
      'Convert wholesale B2B price quotations into bulk orders without re-entering line items.',
      'Protect factory landed costs from field staff while showing structured tier prices to buyers.',
      'Run Susan Road or D-Ground counter POS directly synced with online inventory.',
    ],
    faqs: [
      {
        q: 'Can Faisalabad textile wholesalers enforce minimum order quantities (MOQ)?',
        a: 'Yes. Wholesale Price Lists support MOQ thresholds and multi-tier bulk pricing.',
      },
      {
        q: 'Can garment factory outlets sell both wholesale lots and single retail suits?',
        a: 'Yes. You can configure unit options and product variants to support both trade and consumer buyers.',
      },
      {
        q: 'Does SB Khush track retailer credit balances (Khata)?',
        a: 'Yes. Monitor party balances, credit limits, and partial recoveries cleanly inside the Khata ledger.',
      },
      {
        q: 'What is the starting cost for Faisalabad businesses?',
        a: 'Start with a 14-day Free Trial for Rs. 0; Business plans with full POS, Khata, and wholesale operations start at Rs. 1,499/month.',
      },
    ],
    relatedCitySlugs: ['lahore', 'multan', 'gujranwala'],
    relatedGuideSlugs: ['wholesale-moq-b2b-quotations-guide', 'reduce-pos-and-online-stock-mismatch'],
  },
  {
    slug: 'multan',
    cityName: 'Multan',
    province: 'Punjab',
    metaTitle: 'Ecommerce, Dairy & Business Software in Multan | SB Khush',
    metaDescription:
      'Manage retail stores, handicrafts/blue pottery D2C, dairy deliveries, agricultural supply & medical clinics across Multan with SB Khush.',
    h1: 'Ecommerce, Dairy & Retail Management Software for Multan',
    eyebrow: 'Multan · Southern Punjab Hub',
    heroSummary:
      'Help Multan’s Hussaini Chowk stores, Bosan Road outlets, handicraft & food sellers, and regional suppliers sell across Pakistan and manage counter operations cleanly.',
    commercialProfile:
      'Multan bridges Southern Punjab wholesale trade, specialty regional food and craft brands shipping nationwide, and rapidly growing retail corridors along Bosan Road, Cantt, and Gulgasht Colony.',
    tradeHubs: ['Hussain Agahi & Chowk Bazaar', 'Bosan Road & Gulgasht', 'Multan Cantt', 'Shah Rukn-e-Alam', 'Vehari Chowk'],
    topIndustries: [
      { label: 'Specialty & Regional Goods D2C', solutionSlug: 'online-shopping-store-creator-pakistan', useCase: 'Sell Multani handicrafts, food specialties, and garments across Pakistan.' },
      { label: 'Dairy & Kiryana Operations', solutionSlug: 'dairy-business-management', useCase: 'Track daily milk routes, groceries by KG/Litre, and neighborhood Udhaar.' },
      { label: 'Small Business & Home Sellers', solutionSlug: 'small-business-software-pakistan', useCase: 'Simple mobile cash, expenses, and WhatsApp catalog sharing.' },
    ],
    localWorkflows: [
      'Price regional products by KG, half-KG, bottle, or gift carton accurately.',
      'Manage Hussain Agahi supplier bills and retailer credit without paper mistakes.',
      'Use Roman Urdu or Urdu screens for effortless counter onboarding.',
    ],
    faqs: [
      {
        q: 'Can Multan specialty food or handicraft brands ship nationwide with COD?',
        a: 'Yes. Enable nationwide Cash on Delivery, shipping fee rules, and public parcel tracking out of the box.',
      },
      {
        q: 'Does SB Khush support KG, Gram, and Carton pricing together?',
        a: 'Yes. Multi-unit inventory handles bulk weights, retail packets, and gift boxes smoothly.',
      },
      {
        q: 'Can home-based Multan sellers start without paying upfront?',
        a: 'Yes. The 14-day Free Trial costs Rs. 0 and lets home sellers share a working catalog right away.',
      },
      {
        q: 'Can pharmacies and clinics in Cantt & Nishtar area use SB Khush?',
        a: 'Yes. Dedicated Pharmacy POS and Clinic OPD booking modules are included.',
      },
    ],
    relatedCitySlugs: ['bahawalpur', 'faisalabad', 'lahore'],
    relatedGuideSlugs: ['multi-unit-pricing-kg-litre-piece-guide', 'home-seller-whatsapp-to-online-store-guide'],
  },
  {
    slug: 'peshawar',
    cityName: 'Peshawar',
    province: 'Khyber Pakhtunkhwa',
    metaTitle: 'Ecommerce, POS & Wholesale Software Peshawar | SB Khush',
    metaDescription:
      'Run Karkhano Market trade, Saddar electronics, Qissa Khwani retail, pharmacies, and service workshops in Peshawar with POS, Khata & online stores.',
    h1: 'Business, POS & Storefront Software for Peshawar Merchants',
    eyebrow: 'Peshawar · Khyber Pakhtunkhwa Hub',
    heroSummary:
      'Give Peshawar wholesalers, Hayatabad retailers, Saddar electronics dealers, and neighborhood stores real-time inventory, Khata credit tracking, and nationwide storefronts.',
    commercialProfile:
      'Peshawar connects cross-border wholesale and dry fruit/footwear/electronics trade in Karkhano Market and Saddar with fast-growing family retail, clinics, and pharmacies across University Road and Hayatabad.',
    tradeHubs: ['Karkhano Market', 'Qissa Khwani & Hashtnagri', 'Peshawar Saddar', 'University Road', 'Hayatabad'],
    topIndustries: [
      { label: 'Wholesale & Electronics Trade', solutionSlug: 'wholesale-management-software', useCase: 'Track bulk lots, dealer quotes, and IBFT settlements clearly.' },
      { label: 'Footwear, Apparel & Dry Fruit D2C', solutionSlug: 'online-store-builder-pakistan', useCase: 'Ship Peshawari chappal, dry fruits, and electronics nationwide on COD.' },
      { label: 'Clinics, Pharmacies & Service', solutionSlug: 'pharmacy-management-software', useCase: 'Fast counter POS billing and Hayatabad clinic scheduling.' },
    ],
    localWorkflows: [
      'Organize sizes, weights (KG/Gram), and warranty items with serialized SKU records.',
      'Share public catalog links with buyers across Pakistan while tracking customer Udhaar cleanly.',
      'Use mobile-friendly Urdu and Roman Urdu interfaces for shop assistants.',
    ],
    faqs: [
      {
        q: 'Can Peshawar chappal or dry fruit merchants sell online across Pakistan?',
        a: 'Yes. Size variants and Gram/KG weights let specialty Peshawar stores list products cleanly with nationwide COD and wallet options.',
      },
      {
        q: 'Are wholesale purchase rates kept hidden from counter cashiers?',
        a: 'Yes. Role-based access limits sensitive purchase costs and margin reports to owners/managers.',
      },
      {
        q: 'Does SB Khush work reliably on mobile data connections?',
        a: 'Yes. Lightweight PWA asset caching and clean layouts work smoothly across 3G/4G connections.',
      },
      {
        q: 'Can Hayatabad gyms, clinics, and salons use SB Khush?',
        a: 'Yes. Dedicated service vertical portals work out of the box.',
      },
    ],
    relatedCitySlugs: ['islamabad', 'rawalpindi', 'quetta'],
    relatedGuideSlugs: ['bilingual-urdu-roman-urdu-shop-management', 'easypaisa-jazzcash-cod-checkout-setup'],
  },
  {
    slug: 'gujranwala',
    cityName: 'Gujranwala',
    province: 'Punjab',
    metaTitle: 'POS, Inventory & Wholesale Software Gujranwala | SB Khush',
    metaDescription:
      'Built for Gujranwala industrial traders, appliances, ceramics, car showrooms, and retail shops: B2B quotes, POS billing, Khata & online stores.',
    h1: 'POS, Inventory & B2B Trade Software for Gujranwala',
    eyebrow: 'Gujranwala · Industrial & Commercial Center',
    heroSummary:
      'Support Gujranwala appliance dealers, sanitary & ceramics suppliers, automotive showrooms, and GT Road retailers with clean stock, credit, and storefront workflows.',
    commercialProfile:
      'Known for light manufacturing, home appliances, sanitary ware, and active GT Road vehicle and retail markets, Gujranwala merchants need dependable distributor billing, quotation conversion, showroom privacy, and counter POS.',
    tradeHubs: ['GT Road & Satellite Town', 'Gondlanwala Road & Urdu Bazaar', 'Model Town & Civil Lines', 'Master City & Citi Housing'],
    topIndustries: [
      { label: 'Appliances, Hardware & Distributors', solutionSlug: 'inventory-management-software', useCase: 'Track serial models, distributor dispatches, and bulk carton orders.' },
      { label: 'Car Showrooms & Auto Services', solutionSlug: 'car-dealer-management-software', useCase: 'Manage vehicle stock inquiries and private showroom margins.' },
      { label: 'Retail & Kiryana POS', solutionSlug: 'pos-and-sales-management', useCase: 'Thermal receipt counter billing and customer Khata ledgers.' },
    ],
    localWorkflows: [
      'Create itemized B2B quotations for contractors and regional retailers in seconds.',
      'Track credit limits cleanly across multi-tier distribution buyers.',
      'List appliances, ceramics, or showroom cars online with WhatsApp and inquiry tracking.',
    ],
    faqs: [
      {
        q: 'Can sanitary, hardware, and appliance wholesalers issue quotations cleanly?',
        a: 'Yes. Create dealer quotations in the Wholesale workspace and convert accepted quotes directly into orders.',
      },
      {
        q: 'Can GT Road used-car dealers showcase vehicles without leaking purchase cost?',
        a: 'Yes. Dealer listings keep purchase price and refurbishment costs hidden from public visitors.',
      },
      {
        q: 'Does POS billing handle cash plus remaining Khata credit?',
        a: 'Yes. Customers can settle part cash/wallet and log the balance to Khata.',
      },
      {
        q: 'How many staff members can access one shop?',
        a: 'Plans support up to 2, 4, or 15 team seats depending on Starter, Business, or Professional.',
      },
    ],
    relatedCitySlugs: ['sialkot', 'lahore', 'faisalabad'],
    relatedGuideSlugs: ['wholesale-moq-b2b-quotations-guide', 'pkr-profit-cogs-expense-tracking-guide'],
  },
  {
    slug: 'sialkot',
    cityName: 'Sialkot',
    province: 'Punjab',
    metaTitle: 'Ecommerce, B2B & Business Software in Sialkot | SB Khush',
    metaDescription:
      'Online storefronts, B2B wholesale catalogs, quotation management, counter POS, and gym/clinic tools for Sialkot sports, apparel & local businesses.',
    h1: 'Ecommerce & B2B Operations Software for Sialkot Businesses',
    eyebrow: 'Sialkot · Sports, Leather & Retail Hub',
    heroSummary:
      'Empower Sialkot sports goods brands, leather/apparel workshops, B2B suppliers, and Cantt/Model Town shops with digital catalogs, quotations, and POS control.',
    commercialProfile:
      'Sialkot blends entrepreneurial sports and leather workshops selling D2C/B2B with upscale consumer retail and fitness/grooming venues across Sialkot Cantt, Paris Road, and Shahabpura.',
    tradeHubs: ['Sialkot Cantt & Mall', 'Paris Road & Allama Iqbal Chowk', 'Shahabpura & Uggoki Road', 'Model Town'],
    topIndustries: [
      { label: 'Sports & Leather Catalogs (B2B/D2C)', solutionSlug: 'ecommerce-platform-pakistan', useCase: 'Showcase gear lines and accept direct domestic orders or B2B quotes.' },
      { label: 'Wholesale Supply & Workshop Orders', solutionSlug: 'wholesale-management-software', useCase: 'MOQ rate cards and structured order conversion.' },
      { label: 'Gyms, Salons & Retail Outlets', solutionSlug: 'salon-management-software', useCase: 'Appointments, memberships, and sleek storefront branding.' },
    ],
    localWorkflows: [
      'Maintain clean online product catalogs for sportswear, gloves, and accessories with size variants.',
      'Track local dealer orders and advance payments using Khata & IBFT proof logs.',
      'Operate retail factory outlets on unified web + counter inventory.',
    ],
    faqs: [
      {
        q: 'Can Sialkot sports goods brands manage size and color variations online?',
        a: 'Yes. Product variants track separate stock and prices for sizes, kits, and colors.',
      },
      {
        q: 'Can workshops send formal B2B quotations to domestic retailers?',
        a: 'Yes. The Wholesale module includes MOQ price tiers and formal quotations.',
      },
      {
        q: 'Does SB Khush lock merchants into marketplace commissions?',
        a: 'No. Zero commission fees apply to orders on your store.',
      },
      {
        q: 'Can Cantt salons and fitness centers manage appointments and QR check-ins?',
        a: 'Yes. Vertical Barber/Salon and Gym portals include those workflows natively.',
      },
    ],
    relatedCitySlugs: ['gujranwala', 'lahore', 'islamabad'],
    relatedGuideSlugs: ['how-to-start-online-store-pakistan-2026', 'wholesale-moq-b2b-quotations-guide'],
  },
  {
    slug: 'sargodha',
    cityName: 'Sargodha',
    province: 'Punjab',
    metaTitle: 'Dairy, Kiryana & Retail Software in Sargodha | SB Khush',
    metaDescription:
      'Manage Sargodha dairy shops, agricultural traders, kiryana stores, clinics, and small businesses digitally with POS billing, Khata & online ordering.',
    h1: 'Dairy, Retail & Small Business Software for Sargodha',
    eyebrow: 'Sargodha · Heartland Agriculture & Retail',
    heroSummary:
      'Organize fresh milk routes, kiryana & grocery stores, seasonal citrus/farm sales, clinics, and repair workshops across Sargodha University Road and Satellite Town.',
    commercialProfile:
      'Sargodha’s economy centers on dairy and agri-supply trade alongside busy neighborhood retail, medical centers, and service shops across Satellite Town, University Road, and Katchery Bazaar.',
    tradeHubs: ['Katchery Bazaar & Urdu Bazaar', 'University Road', 'Satellite Town', 'Lahore Road'],
    topIndustries: [
      { label: 'Dairy & Fresh Milk Shops', solutionSlug: 'dairy-business-management', useCase: 'Track morning/evening milk deliveries and monthly subscriber bills cleanly.' },
      { label: 'Kiryana, Pharmacy & Agro Retail', solutionSlug: 'digital-dukaan-pakistan', useCase: 'KG/Litre/Carton stock control with Roman Urdu/Urdu billing.' },
      { label: 'Clinics & Service Centers', solutionSlug: 'clinic-management-software', useCase: 'Organize OPD appointments and repair/maintenance job cards.' },
    ],
    localWorkflows: [
      'Eliminate monthly paper diary confusion for morning/evening milk customers.',
      'Track seasonal farm/orchard produce boxes alongside everyday retail packs.',
      'Manage staff and customer Khata cleanly on Android browsers.',
    ],
    faqs: [
      {
        q: 'Is SB Khush easy for Sargodha dairy and kiryana shops to learn?',
        a: 'Yes. Switch between Urdu, Roman Urdu, and English and use simplified daily cash/delivery sheets.',
      },
      {
        q: 'Can seasonal fruit or farm stores sell gift cartons online?',
        a: 'Yes. Use Carton/Box/KG units and publish a clean storefront with EasyPaisa/JazzCash/COD.',
      },
      {
        q: 'How do clinics near DHQ / University Road manage appointments?',
        a: 'Use the /clinic/your-clinic portal to share doctor hours and collect booking requests privately.',
      },
      {
        q: 'Can I start free to test with my shop data?',
        a: 'Yes, start with the 14-day Free Trial for Rs. 0.',
      },
    ],
    relatedCitySlugs: ['rawalpindi', 'faisalabad', 'multan'],
    relatedGuideSlugs: ['dairy-morning-evening-delivery-ledger-guide', 'kiryana-udhaar-khata-digital-guide'],
  },
  {
    slug: 'bahawalpur',
    cityName: 'Bahawalpur',
    province: 'Punjab',
    metaTitle: 'Shop, POS & Online Store Software in Bahawalpur | SB Khush',
    metaDescription:
      'Digital dukaan, boutique ecommerce, pharmacy POS, clinic scheduling, and Udhaar Khata software for businesses in Bahawalpur.',
    h1: 'Digital Dukaan, Storefront & POS Software for Bahawalpur',
    eyebrow: 'Bahawalpur · South Punjab Retail & Services',
    heroSummary:
      'Support Bahawalpur apparel/embroidery sellers, Farid Gate bazaars, Model Town pharmacies, and clinics with affordable PKR cloud software.',
    commercialProfile:
      'Bahawalpur merchants balance historic bazaar commerce around Farid Gate and Shahi Bazaar with growing residential retail, student-serving eateries/shops near University Chowk, and traditional craft/apparel brands selling across Pakistan.',
    tradeHubs: ['Farid Gate & Shahi Bazaar', 'Model Town A & B', 'Circular Road & University Chowk', 'Satellite Town'],
    topIndustries: [
      { label: 'Clothing & Traditional Embroidery D2C', solutionSlug: 'free-online-store-pakistan', useCase: 'Showcase suits, chunri, and home crafts online across Pakistan.' },
      { label: 'Retail Shops & Pharmacies', solutionSlug: 'pharmacy-management-software', useCase: 'Fast counter POS billing and reliable stock restock logs.' },
      { label: 'Small Shops & Home Sellers', solutionSlug: 'small-business-software-pakistan', useCase: 'Affordable PKR plans with WhatsApp catalog sharing.' },
    ],
    localWorkflows: [
      'Share clean catalog links instead of flooding customer chats with heavy photo albums.',
      'Keep counter sales, supplier bills, and Udhaar recoveries together in one mobile ledger.',
      'Verify EasyPaisa/JazzCash advance payments smoothly for out-of-city COD parcels.',
    ],
    faqs: [
      {
        q: 'Can Bahawalpur embroidery and home sellers launch online without coding?',
        a: 'Yes. Pick Home-Based Seller or Clothing & Fashion during signup to publish an instant storefront.',
      },
      {
        q: 'What is the cheapest paid plan after the 14-day free trial?',
        a: 'Starter costs Rs. 799/month with no commission deducted from your product orders.',
      },
      {
        q: 'Can shops near Farid Gate run bilingual Roman Urdu POS and Khata?',
        a: 'Yes. Business plans unlock full POS, Khata, and suppliers in English, Urdu, and Roman Urdu.',
      },
      {
        q: 'Can doctors in Model Town manage evening OPD queues cleanly?',
        a: 'Yes, via the privacy-first Clinic module.',
      },
    ],
    relatedCitySlugs: ['multan', 'hyderabad', 'faisalabad'],
    relatedGuideSlugs: ['home-seller-whatsapp-to-online-store-guide', 'bilingual-urdu-roman-urdu-shop-management'],
  },
  {
    slug: 'quetta',
    cityName: 'Quetta',
    province: 'Balochistan',
    metaTitle: 'POS, Khata & Ecommerce Software in Quetta | SB Khush',
    metaDescription:
      'Run dry fruit stores, retail bazaars, wholesale depots, electronics shops & pharmacies in Quetta with cloud POS, Udhaar Khata, and nationwide online stores.',
    h1: 'POS, Wholesale & Online Store Software for Quetta Businesses',
    eyebrow: 'Quetta · Balochistan Commercial Gateway',
    heroSummary:
      'Help Quetta’s Jinnah Road shops, Liaquat Bazaar traders, dry fruit exporters, and service businesses manage inventory, credit ledgers, and nationwide orders reliably.',
    commercialProfile:
      'Quetta businesses around Jinnah Road, Kandahari Bazaar, and Liaquat Bazaar serve both local Balochistan households and nationwide buyers ordering dry fruits, winter apparel, footwear, and electronics.',
    tradeHubs: ['Jinnah Road & Kandahari Bazaar', 'Liaquat Bazaar', 'Sariab Road', 'Chiltan & Cantt'],
    topIndustries: [
      { label: 'Dry Fruit & Specialty Retail D2C', solutionSlug: 'online-shopping-store-creator-pakistan', useCase: 'Gram/KG packs, nationwide COD, and bank/wallet proof verification.' },
      { label: 'Wholesale & General Trade', solutionSlug: 'wholesale-management-software', useCase: 'Bulk rate cards, carton stock control, and customer Khata.' },
      { label: 'Digital Dukaan & POS', solutionSlug: 'digital-dukaan-pakistan', useCase: 'Urdu/Roman Urdu quick billing and low-bandwidth mobile resilience.' },
    ],
    localWorkflows: [
      'Price dry fruits and specialty staples cleanly across 250g, 500g, 1KG, and gift box variants.',
      'Keep encrypted cloud sales records safe from local power outages or hardware failures.',
      'Accept IBFT, EasyPaisa, JazzCash, and COD with clear order tracking codes.',
    ],
    faqs: [
      {
        q: 'Can Quetta dry fruit merchants sell by Gram and KG variants online?',
        a: 'Yes. Built-in unit options and product variants handle multi-weight packaging cleanly.',
      },
      {
        q: 'Are shop records safe if power cuts happen at the shop?',
        a: 'Yes. Sales and inventory save to cloud Firestore rather than staying trapped on a single desktop hard drive.',
      },
      {
        q: 'Can Quetta traders use Urdu or Roman Urdu screens?',
        a: 'Yes. Full multilingual switching is built in.',
      },
      {
        q: 'Does SB Khush charge extra fees for inter-city orders?',
        a: 'No. Zero transaction commission applies regardless of where buyers order from.',
      },
    ],
    relatedCitySlugs: ['karachi', 'peshawar', 'multan'],
    relatedGuideSlugs: ['multi-unit-pricing-kg-litre-piece-guide', 'easypaisa-jazzcash-cod-checkout-setup'],
  },
  {
    slug: 'hyderabad',
    cityName: 'Hyderabad',
    province: 'Sindh',
    metaTitle: 'Retail, POS & Store Software in Hyderabad Sindh | SB Khush',
    metaDescription:
      'POS billing, Khata ledger, online stores, pharmacy inventory, and salon/clinic tools for businesses across Latifabad, Qasimabad & Saddar Hyderabad.',
    h1: 'Online Store & POS Management Software for Hyderabad',
    eyebrow: 'Hyderabad · Interior Sindh Commerce Hub',
    heroSummary:
      'Serve Hyderabad’s Resham Bazaar, Saddar electronics, Latifabad & Qasimabad retail corridors, pharmacies, and service centers with unified cloud management.',
    commercialProfile:
      'Hyderabad acts as the retail and distribution anchor for interior Sindh—spanning Resham Gali bangles and fashion, Saddar electronics, Latifabad supermarkets and clinics, and growing Qasimabad family businesses.',
    tradeHubs: ['Resham Bazaar & Shahi Bazaar', 'Hyderabad Saddar & Tilak Chari', 'Latifabad Units 6–11', 'Qasimabad & Autobahn Road'],
    topIndustries: [
      { label: 'Fashion, Bangles & Retail Stores', solutionSlug: 'retail-shop-management-software', useCase: 'Fast counter checkout, variant tracking, and nationwide gift/fashion shipping.' },
      { label: 'Electronics & Repair Workshops', solutionSlug: 'service-business-management', useCase: 'Saddar gadget stock, IMEI repair cards, and warranty receipts.' },
      { label: 'Clinics, Pharmacies & Salons', solutionSlug: 'pharmacy-management-software', useCase: 'Latifabad & Qasimabad patient appointments and chemist POS.' },
    ],
    localWorkflows: [
      'Unify shop stock across Saddar or Autobahn outlets and online social orders.',
      'Manage distributor bills and retailer Udhaar cleanly across nearby Sindh towns.',
      'Offer self-pickup slots to neighborhood Latifabad and Qasimabad customers.',
    ],
    faqs: [
      {
        q: 'Can Hyderabad retailers sell online across Karachi and interior Sindh?',
        a: 'Yes. Publish a dedicated storefront with configurable delivery rates, self-pickup, and local payment verification.',
      },
      {
        q: 'Does SB Khush handle POS + Khata for Latifabad supermarkets and general stores?',
        a: 'Yes. Barcode POS billing, KG/Piece units, supplier purchases, and Udhaar Khata work together.',
      },
      {
        q: 'Can Autobahn Road salons and clinics accept online bookings?',
        a: 'Yes. Dedicated /barber/ and /clinic/ portals let customers request slots cleanly.',
      },
      {
        q: 'Is support available if our shop needs setup guidance?',
        a: 'Yes. Reach support@sbkhush.com or start free with the 14-day guided onboarding trial.',
      },
    ],
    relatedCitySlugs: ['karachi', 'bahawalpur', 'multan'],
    relatedGuideSlugs: ['reduce-pos-and-online-stock-mismatch', 'kiryana-udhaar-khata-digital-guide'],
  },
];

export const SEO_CITY_SLUGS = SEO_CITIES.map((c) => c.slug);

export function getSeoCityBySlug(slug?: string): SeoCityPageData | undefined {
  if (!slug) return undefined;
  const normalized = slug.trim().toLowerCase();
  return SEO_CITIES.find((c) => c.slug === normalized);
}
