import { BusinessType } from '../types';
import { FaqSchemaItem } from '../utils/seo';

export type SolutionCategory =
  | 'Ecommerce & Storefront'
  | 'POS, Inventory & Operations'
  | 'Service & Specialized Industries'
  | 'Small & Local Business';

export interface SeoSolutionPageData {
  slug: string;
  navLabel: string;
  category: SolutionCategory;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  h1: string;
  heroSummary: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  businessType: BusinessType;
  storeRoutePattern: string;
  idealFor: string[];
  painPoints: Array<{ problem: string; resolution: string }>;
  workflowSteps: Array<{ title: string; detail: string }>;
  includedCapabilities: string[];
  faqs: FaqSchemaItem[];
  relatedSolutionSlugs: string[];
  relatedCitySlugs: string[];
  relatedGuideSlugs: string[];
}

export const SEO_SOLUTIONS: SeoSolutionPageData[] = [
  {
    slug: 'online-store-builder-pakistan',
    navLabel: 'Online Store Builder Pakistan',
    category: 'Ecommerce & Storefront',
    metaTitle: 'Online Store Builder Pakistan – Launch in 60s | SB Khush',
    metaDescription:
      'Build an online store in Pakistan with SB Khush. Get a dedicated storefront URL, EasyPaisa, JazzCash, COD checkout, store pickup, and synced POS inventory.',
    eyebrow: 'Online Store Builder Pakistan',
    h1: 'Online Store Builder Built for Pakistani Businesses',
    heroSummary:
      'Launch a fast, mobile-ready online shop with PKR pricing, Cash on Delivery, EasyPaisa/JazzCash receipt upload, timed store pickup, and zero per-order commissions.',
    primaryKeyword: 'online store builder Pakistan',
    secondaryKeywords: ['create online store Pakistan', 'ecommerce storefront builder', 'COD online store'],
    businessType: 'general_store',
    storeRoutePattern: '/s/your-store',
    idealFor: [
      'Retail shops expanding beyond walk-in footfall',
      'Clothing, cosmetics, and electronics sellers accepting nationwide COD',
      'Neighborhood stores offering timed store self-pickup',
    ],
    painPoints: [
      {
        problem: 'Complex themes and expensive dollar plugins slow down launch',
        resolution:
          'Pick your business type during onboarding and get a pre-configured storefront with Pakistani payment methods and mobile navigation ready immediately.',
      },
      {
        problem: 'Marketplace commissions eat into retail margins',
        resolution:
          'SB Khush runs on predictable PKR subscriptions with zero percentage deduction per order, keeping full product margin with your store.',
      },
      {
        problem: 'WhatsApp DM orders create manual dispatch mistakes',
        resolution:
          'Every customer order receives an order ID, public tracking code, fulfillment status, and automatic inventory deduction.',
      },
    ],
    workflowSteps: [
      { title: 'Register & Pick Store Slug', detail: 'Choose your business category and reserve a clean public link like /s/your-brand.' },
      { title: 'Upload Products & Variants', detail: 'Add PKR prices, stock counts, sizes/shades, and WebP-compressed product photos.' },
      { title: 'Enable Local Wallets & COD', detail: 'Turn on Cash on Delivery, EasyPaisa, JazzCash, IBFT bank transfer, or store self-pickup slots.' },
      { title: 'Share Link & Fulfill Orders', detail: 'Accept customer checkouts from WhatsApp, Instagram, and Google while managing dispatch in one dashboard.' },
    ],
    includedCapabilities: [
      'Mobile-responsive storefront with category & deal filters',
      'Product Schema.org metadata & clean storefront URLs',
      'Guest checkout and registered customer order history',
      'Coupons, promotional banners, and featured item sections',
      'Public order status tracking without login friction',
      'Shared stock ledger connected to counter POS',
    ],
    faqs: [
      {
        q: 'How fast can I build an online store in Pakistan with SB Khush?',
        a: 'Registration takes under two minutes. Once you select your business category and store slug, your storefront URL is active immediately with guided onboarding.',
      },
      {
        q: 'Do I need coding or hosting setup to use the store builder?',
        a: 'No. SB Khush manages cloud hosting, SSL security, mobile PWA support, and tenant database isolation automatically.',
      },
      {
        q: 'Which payment methods can my Pakistani customers use at checkout?',
        a: 'You can enable Cash on Delivery (COD), EasyPaisa, JazzCash, direct bank transfer (IBFT) with receipt proof upload, and timed store self-pickup.',
      },
      {
        q: 'Does SB Khush charge commission on every online order?',
        a: 'No. Merchants pay predictable monthly or annual PKR subscription fees with zero per-order marketplace commissions.',
      },
    ],
    relatedSolutionSlugs: ['free-online-store-pakistan', 'ecommerce-platform-pakistan', 'online-shopping-store-creator-pakistan'],
    relatedCitySlugs: ['karachi', 'lahore', 'islamabad'],
    relatedGuideSlugs: ['how-to-start-online-store-pakistan-2026', 'easypaisa-jazzcash-cod-checkout-setup'],
  },
  {
    slug: 'ecommerce-platform-pakistan',
    navLabel: 'eCommerce Platform Pakistan',
    category: 'Ecommerce & Storefront',
    metaTitle: 'eCommerce Platform Pakistan – Storefront, POS & Khata | SB Khush',
    metaDescription:
      'Complete eCommerce platform in Pakistan combining online stores, walk-in POS billing, supplier bills, customer Khata, and English/Urdu/Roman Urdu tools.',
    eyebrow: 'eCommerce Platform Pakistan',
    h1: 'Complete eCommerce Platform for Pakistani Merchants',
    heroSummary:
      'Run web orders, counter POS sales, supplier purchases, and customer Udhaar from one cloud platform engineered around PKR billing and multi-industry workflows.',
    primaryKeyword: 'ecommerce platform Pakistan',
    secondaryKeywords: ['Pakistan ecommerce software', 'multi-industry commerce cloud', 'online retail platform'],
    businessType: 'clothing',
    storeRoutePattern: '/s/your-store',
    idealFor: [
      'Growing omnichannel brands selling both online and in physical outlets',
      'Multi-staff businesses needing cashier and manager access control',
      'Merchants serving customers in English, Urdu, and Roman Urdu',
    ],
    painPoints: [
      {
        problem: 'Online cart systems and physical shop POS stay out of sync',
        resolution:
          'Online orders and walk-in counter bills deduct from one unified inventory ledger so you never oversell a SKU.',
      },
      {
        problem: 'International platforms lack local Udhaar and IBFT receipt workflows',
        resolution:
          'Built-in customer Khata ledgers, EasyPaisa/JazzCash TID entry, and private receipt verification match local commerce reality.',
      },
      {
        problem: 'Staff need access without seeing sensitive owner profit margins',
        resolution:
          'Role-based permissions keep COGS, purchase rates, and billing settings visible only to authorized managers and owners.',
      },
    ],
    workflowSteps: [
      { title: 'Select Storefront Blueprint', detail: 'Choose from retail, dairy, wholesale, or specialized industry layouts.' },
      { title: 'Sync Catalog & Warehouse Stock', detail: 'Define SKU units, cost prices, variant levels, and low-stock thresholds.' },
      { title: 'Connect Online + Counter Channels', detail: 'Process web orders and counter receipts from one admin workspace.' },
      { title: 'Track Net Profit in PKR', detail: 'Review revenue, COGS, operating expenses, and Khata recoveries cleanly.' },
    ],
    includedCapabilities: [
      'Isolated Firestore multi-tenant architecture per merchant',
      'Unified online catalog and barcode counter POS',
      'English, Urdu (RTL), and Roman Urdu workspace interface',
      'Private payment receipt storage with signed access rules',
      'Wholesale MOQ & retail storefront flexibility',
      'Exportable CSV sales, inventory, and profit reports',
    ],
    faqs: [
      {
        q: 'What makes SB Khush different from generic website builders?',
        a: 'Generic builders only show a catalog. SB Khush unifies your storefront, counter POS billing, supplier purchases, Khata credit ledger, and staff roles inside one PKR-native system.',
      },
      {
        q: 'Can multiple stores operate securely on the platform?',
        a: 'Yes. Every registered business gets isolated database collections, distinct slugs, and tenant-scoped authentication rules.',
      },
      {
        q: 'Is Urdu and Roman Urdu supported?',
        a: 'Yes. Store owners, staff, and customers can switch smoothly between English, Urdu (with RTL layout), and Roman Urdu.',
      },
      {
        q: 'What plans are available as order volume grows?',
        a: 'Choose Starter, Business, or Professional based on your business needs. Contact us for current pricing.',
      },
    ],
    relatedSolutionSlugs: ['online-store-builder-pakistan', 'inventory-management-software', 'wholesale-management-software'],
    relatedCitySlugs: ['karachi', 'lahore', 'faisalabad'],
    relatedGuideSlugs: ['how-to-start-online-store-pakistan-2026', 'reduce-pos-and-online-stock-mismatch'],
  },
  {
    slug: 'free-online-store-pakistan',
    navLabel: 'Free Online Store Pakistan',
    category: 'Ecommerce & Storefront',
    metaTitle: 'Free Online Store Pakistan – Easy Onboarding | SB Khush',
    metaDescription:
      'Start a free online store in Pakistan with easy onboarding on SB Khush. Test product listings, POS billing, COD/wallet checkout, and customer orders with guided setup.',
    eyebrow: 'Free Online Store Pakistan',
    h1: 'Start Your Free Online Store in Pakistan With Rs. 0 Upfront',
    heroSummary:
      'Test real product listings, mobile checkout, counter billing, and order tracking free with guided setup before committing to a monthly or annual PKR subscription.',
    primaryKeyword: 'free online store Pakistan',
    secondaryKeywords: ['free ecommerce store builder', 'online shop builder Pakistan', 'easy online store setup Pakistan'],
    businessType: 'home_seller',
    storeRoutePattern: '/s/your-store',
    idealFor: [
      'Home-based sellers testing online demand before renting shop space',
      'New entrepreneurs launching their first PKR product line',
      'Brick-and-mortar shops evaluating digital ordering risk-free',
    ],
    painPoints: [
      {
        problem: 'Upfront developer quotes make testing an online shop risky',
        resolution:
          'Launch immediately on the guided onboarding (contact us for pricing) and validate customer orders directly via your store URL.',
      },
      {
        problem: 'Trial data disappears when switching to a paid tier',
        resolution:
          'Your products, categories, customer records, and Khata entries stay preserved when you upgrade to Starter, Business, or Professional.',
      },
      {
        problem: 'No card or international gateway to start',
        resolution:
          'Sign up with email or Google without credit card lock-in and upgrade later via local Pakistani payment channels.',
      },
    ],
    workflowSteps: [
      { title: 'Create Your Account', detail: 'Sign up in seconds with Google or email—no card details needed.' },
      { title: 'Add Initial Products', detail: 'Upload photos, PKR prices, and stock quantities from phone or laptop.' },
      { title: 'Share Your Store Link', detail: 'Place your store URL on WhatsApp bio, Instagram stories, or shop counter QR.' },
      { title: 'Upgrade Only When Ready', detail: 'Move to Starter, Business, or Professional seamlessly keeping all data intact.' },
    ],
    includedCapabilities: [
      'Guided onboarding across retail, restaurant, real estate, and service modes',
      'Public mobile storefront link ready to share on social apps',
      'Up to 25 active items/records during evaluation',
      'Order management and status alerts for customers',
      'Safe preservation of store catalog after trial ends',
      'Zero commission deducted from trial sales',
    ],
    faqs: [
      {
        q: 'Do I need a credit card to start my free trial store?',
        a: 'No. You can launch your guided onboarding (contact us for pricing) upfront using email or Google sign-in.',
      },
      {
        q: 'Are my catalog and orders preserved if my plan changes?',
        a: 'Your catalog, orders, and Khata history remain safely stored. Editing pauses until you activate a Starter, Business, or Professional plan.',
      },
      {
        q: 'Can home-based Instagram or WhatsApp sellers use the free trial?',
        a: 'Yes. SB Khush includes a dedicated Home-Based Seller mode with quick catalog sharing and WhatsApp order links.',
      },
      {
        q: 'Are paid upgrades billed in PKR?',
        a: 'Yes, contact our team for finalized PKR subscription pricing tailored to your business.',
      },
    ],
    relatedSolutionSlugs: ['online-store-builder-pakistan', 'digital-dukaan-pakistan', 'small-business-software-pakistan'],
    relatedCitySlugs: ['rawalpindi', 'karachi', 'lahore'],
    relatedGuideSlugs: ['home-seller-whatsapp-to-online-store-guide', 'how-to-start-online-store-pakistan-2026'],
  },
  {
    slug: 'digital-dukaan-pakistan',
    navLabel: 'Digital Dukaan Pakistan',
    category: 'Ecommerce & Storefront',
    metaTitle: 'Digital Dukaan Pakistan – Apni Shop Online Banayein | SB Khush',
    metaDescription:
      'Apni digital dukaan Pakistan mein banayein SB Khush ke sath. Online catalog, counter bill, stock alerts, aur customer Udhaar Khata ek mobile-friendly dashboard mein.',
    eyebrow: 'Digital Dukaan · Har Karobar Ka Digital Saathi',
    h1: 'Digital Dukaan Software Built for Pakistani Shopkeepers',
    heroSummary:
      'Apni physical dukaan ko online catalog, quick counter billing, aur digital Udhaar Khata ke sath modern banayein—English, Urdu, aur Roman Urdu mein.',
    primaryKeyword: 'digital dukaan Pakistan',
    secondaryKeywords: ['online dukaan app Pakistan', 'dukaan khata billing software', 'kiryana digital shop'],
    businessType: 'micro_vendor',
    storeRoutePattern: '/s/your-dukaan',
    idealFor: [
      'Local kiryana, bakery, stationery, and neighborhood shops',
      'Small vendors and stalls wanting simple daily cash + udhaar tracking',
      'Merchants who prefer Roman Urdu or Urdu screens over complex ERP jargon',
    ],
    painPoints: [
      {
        problem: 'Paper registers get misplaced and calculating daily udhaar takes hours',
        resolution:
          'Digital Khata and quick cash entries record every sale, recovery, and daily expense on mobile in seconds.',
      },
      {
        problem: 'Customers keep asking for prices and photos on WhatsApp',
        resolution:
          'Send one clean digital dukaan link where neighborhood buyers see updated PKR prices and stock.',
      },
      {
        problem: 'Complex English-only POS screens confuse shop helpers',
        resolution:
          'Switch the interface cleanly between Urdu, Roman Urdu, and English with minimal tap friction.',
      },
    ],
    workflowSteps: [
      { title: 'Pick Your Dukaan Language', detail: 'Choose English, Urdu, or Roman Urdu anytime from the header switcher.' },
      { title: 'List Top Daily Items', detail: 'Add groceries, packs, or single-rate items with Piece, KG, Gram, or Litre units.' },
      { title: 'Record Cash & Udhaar Sales', detail: 'Log walk-in cash, EasyPaisa, JazzCash, or customer credit in one tap.' },
      { title: 'Accept Neighborhood Orders', detail: 'Offer home delivery or self-pickup slots for regular muhalla customers.' },
    ],
    includedCapabilities: [
      'Roman Urdu, Urdu (RTL), and English shop controls',
      'Ultra-simple Quick Sale & daily cash/udhaar screen for small vendors',
      'Customer Khata balance ledger and WhatsApp reminder templates',
      'Shareable neighborhood storefront URL',
      'Daily expense entry alongside cash received summary',
      'Works cleanly on budget Android browsers and desktop PCs',
    ],
    faqs: [
      {
        q: 'Kya SB Khush small kiryana aur local dukaan ke liye easy hai?',
        a: 'Ji haan. Aap English, Urdu, ya Roman Urdu mein dukaan chala sakte hain aur Quick Cash / Udhaar screens mobile par aasani se kaam karti hain.',
      },
      {
        q: 'Kya customers mera catalog bina app download kiye dekh sakte hain?',
        a: 'Bilkul. Customer browser mein aapka storefront link open kar ke direct order ya self-pickup select kar sakta hai.',
      },
      {
        q: 'Kya Udhaar Khata aur POS ek sath milte hain?',
        a: 'Business aur Professional plans mein POS billing, suppliers, purchases, aur complete customer Khata ledger shamil hain.',
      },
      {
        q: 'Kya mein SB Khush ko pehle try kar sakta hoon?',
        a: 'Haan, SB Khush onboarding asaan hai — tafseelat aur pricing ke liye hum se rabta karein.',
      },
    ],
    relatedSolutionSlugs: ['retail-shop-management-software', 'small-business-software-pakistan', 'free-online-store-pakistan'],
    relatedCitySlugs: ['rawalpindi', 'multan', 'peshawar'],
    relatedGuideSlugs: ['kiryana-udhaar-khata-digital-guide', 'bilingual-urdu-roman-urdu-shop-management'],
  },
  {
    slug: 'business-management-software-pakistan',
    navLabel: 'Business Management Software Pakistan',
    category: 'POS, Inventory & Operations',
    metaTitle: 'Business Management Software Pakistan – 19+ Industries | SB Khush',
    metaDescription:
      'Adaptive business management software in Pakistan supporting retail, wholesale, dairy, gyms, clinics, car washes, salons, showrooms, and repair workshops.',
    eyebrow: 'Business Management Software Pakistan',
    h1: 'Adaptive Business Management Software for Every Trade in Pakistan',
    heroSummary:
      'Instead of forcing every shop into one rigid template, SB Khush adapts dashboards, customer booking flows, and reports to your actual industry.',
    primaryKeyword: 'business management software Pakistan',
    secondaryKeywords: ['Karobar software Pakistan', 'SME ERP Pakistan', 'cloud business software'],
    businessType: 'other_retail',
    storeRoutePattern: '/s/your-business',
    idealFor: [
      'Retailers, wholesalers, and specialty brands across Pakistan',
      'Service centers: gyms, clinics, salons, car washes, and repair workshops',
      'Growing SMEs transitioning from paper registers and spreadsheets',
    ],
    painPoints: [
      {
        problem: 'Using separate spreadsheets for sales, expenses, staff, and inventory',
        resolution:
          'Centralize daily transactions, inventory value, expenses, and staff permissions inside one cloud workspace.',
      },
      {
        problem: 'Off-the-shelf software does not match Pakistani service or dairy businesses',
        resolution:
          'Dedicated vertical modes handle morning/evening milk deliveries, gym QR check-ins, clinic OPD slots, and repair job cards.',
      },
      {
        problem: 'High hardware server costs and local PC crashes risk losing records',
        resolution:
          'Cloud storage on Firebase keeps encrypted tenant records accessible across devices with role-based access.',
      },
    ],
    workflowSteps: [
      { title: 'Choose From 19 Business Blueprints', detail: 'Enable retail, wholesale B2B, service booking, dairy, or vertical modules.' },
      { title: 'Set Staff Permissions', detail: 'Add cashiers, receptionists, or managers without exposing owner financials.' },
      { title: 'Track Daily Revenue & Expenses', detail: 'Monitor sales, pending dues, COGS, and net cash flow from one overview.' },
      { title: 'Publish Your Public Portal', detail: 'Get an indexed storefront or online booking page linked to your back office.' },
    ],
    includedCapabilities: [
      '19 tailored retail, B2B wholesale, micro-vendor, and service blueprints',
      'Adaptive navigation hiding irrelevant clutter per business type',
      'Role-based access control for staff and managers',
      'Real-time PKR profit, expense, and pending dues dashboards',
      'PWA installable experience for desktop & mobile counters',
      'Multilingual support in English, Urdu, and Roman Urdu',
    ],
    faqs: [
      {
        q: 'Which industries can run on SB Khush?',
        a: 'SB Khush covers retail shops, kiryana, clothing, cosmetics, electronics, pharmacies, wholesalers, distributors, small vendors, home sellers, dairy stores, gyms, clinics, car washes, car showrooms, barber salons, and repair services.',
      },
      {
        q: 'Can staff log in on their own email without seeing owner profit reports?',
        a: 'Yes. Staff seats support scoped permissions so cashiers or receptionists only access the workflows they need.',
      },
      {
        q: 'Does it work on laptops and mobile phones?',
        a: 'Yes. SB Khush is a responsive web app and installable PWA designed for desktop counters and Android/iOS browsers.',
      },
      {
        q: 'Is each business database private?',
        a: 'Yes. Every shop tenant operates under strict Firestore security isolation.',
      },
    ],
    relatedSolutionSlugs: ['pos-and-sales-management', 'inventory-management-software', 'small-business-software-pakistan'],
    relatedCitySlugs: ['lahore', 'karachi', 'islamabad'],
    relatedGuideSlugs: ['bilingual-urdu-roman-urdu-shop-management', 'pkr-profit-cogs-expense-tracking-guide'],
  },
  {
    slug: 'retail-shop-management-software',
    navLabel: 'Retail Shop Management Software',
    category: 'POS, Inventory & Operations',
    metaTitle: 'Retail Shop Management Software Pakistan | SB Khush',
    metaDescription:
      'Run your kiryana, garments, cosmetics, or electronics retail shop cleanly with SB Khush POS billing, unit stock control, supplier bills, and online orders.',
    eyebrow: 'Retail Shop Management Software',
    h1: 'Retail Shop Management Software for Counter & Online Sales',
    heroSummary:
      'Speed up checkout queues, track unit-level inventory across Piece/KG/Litre, manage supplier payables, and accept neighborhood online orders cleanly.',
    primaryKeyword: 'retail shop management software',
    secondaryKeywords: ['retail POS Pakistan', 'kiryana store software', 'garments shop management'],
    businessType: 'general_store',
    storeRoutePattern: '/s/your-shop',
    idealFor: [
      'Kiryana & departmental stores handling weighted & packaged SKUs',
      'Garment & footwear shops tracking size, color, and fabric variants',
      'Cosmetics, electronics, and gift stores managing high SKU variety',
    ],
    painPoints: [
      {
        problem: 'Price lookup errors and slow manual bill calculation during rush hours',
        resolution:
          'Barcode/SKU quick search and instant discount/tax totals let cashiers print thermal receipts in seconds.',
      },
      {
        problem: 'Weighted goods and loose items ruin inventory counts',
        resolution:
          'Native support for Piece, KG, Gram, Litre, Half-Litre, Packet, Box, and Carton units keeps stock accurate.',
      },
      {
        problem: 'Losing repeat walk-in customers to online-only competitors',
        resolution:
          'Your retail catalog doubles as an instant online storefront with timed self-pickup slots and local COD.',
      },
    ],
    workflowSteps: [
      { title: 'Import Products & Units', detail: 'Assign retail prices, cost prices, barcodes, and unit measures.' },
      { title: 'Record Supplier Purchases', detail: 'Log incoming stock invoices to automatically replenish inventory counts.' },
      { title: 'Bill Walk-Ins via Counter POS', detail: 'Accept Cash, EasyPaisa, JazzCash, or Khata split payments cleanly.' },
      { title: 'Serve Online & Pickup Buyers', detail: 'Verify OTP pickup passes or dispatch COD parcels without double stock counts.' },
    ],
    includedCapabilities: [
      'Barcode & SKU instant counter search',
      'Multi-unit support (Piece, KG, Gram, Litre, Packet, Carton)',
      'Variant pricing for sizes, colors, and pack weights',
      'Supplier purchase ledger and restock history',
      'Thermal invoice & order receipt formatting',
      'Low-stock alerts before fast-moving items run out',
    ],
    faqs: [
      {
        q: 'Can one system handle both walk-in counter bills and online orders?',
        a: 'Yes. Counter POS bills and web storefront checkouts deduct from the same central product stock automatically.',
      },
      {
        q: 'Does retail inventory support loose KG and Gram items?',
        a: 'Yes. Kiryana and grocery retailers can track Piece, KG, Gram, Litre, Half-Litre, Packet, and Carton units.',
      },
      {
        q: 'Can I offer timed self-pickup at my retail shop counter?',
        a: 'Yes. Customers can book a pickup slot online and present a 6-digit OTP verification pass at collection.',
      },
      {
        q: 'Which plans include Counter POS and Suppliers?',
        a: 'You can run full POS, Suppliers, and Khata on Business and Professional plans. Contact us for finalized pricing.',
      },
    ],
    relatedSolutionSlugs: ['pos-and-sales-management', 'inventory-management-software', 'digital-dukaan-pakistan'],
    relatedCitySlugs: ['karachi', 'lahore', 'faisalabad'],
    relatedGuideSlugs: ['multi-unit-pricing-kg-litre-piece-guide', 'kiryana-udhaar-khata-digital-guide'],
  },
  {
    slug: 'inventory-management-software',
    navLabel: 'Inventory Management Software',
    category: 'POS, Inventory & Operations',
    metaTitle: 'Inventory Management Software Pakistan – Stock & Variants | SB Khush',
    metaDescription:
      'Control stock accurately with SB Khush inventory management software: variant tracking, multi-unit measures, supplier purchases, COGS, and low-stock alerts.',
    eyebrow: 'Inventory Management Software',
    h1: 'Real-Time Inventory Management Software for Retail & Wholesale',
    heroSummary:
      'Eliminate dead stock and stockouts across warehouses and counters with unit conversions, supplier purchase tracking, audit logs, and automated order deductions.',
    primaryKeyword: 'inventory management software',
    secondaryKeywords: ['stock management software Pakistan', 'warehouse stock control', 'COGS inventory tracker'],
    businessType: 'electronics',
    storeRoutePattern: '/s/your-store',
    idealFor: [
      'Shops juggling hundreds of variants, shades, sizes, or serial items',
      'Stores losing margin from unrecorded spoilage or manual miscounts',
      'Merchants needing accurate COGS vs. retail revenue reporting',
    ],
    painPoints: [
      {
        problem: 'Fast-selling SKUs hit zero unnoticed while overstocked items sit idle',
        resolution:
          'Automated low-stock alerts surface items needing reorder while sales reports spotlight slow-moving inventory.',
      },
      {
        problem: 'Online orders arrive for products already sold over the shop counter',
        resolution:
          'Real-time shared deduction syncs counter POS transactions and storefront orders instantly.',
      },
      {
        problem: 'True profit is invisible because supplier purchase prices fluctuate',
        resolution:
          'Track supplier bills and unit cost prices cleanly so net profit analytics calculate real COGS.',
      },
    ],
    workflowSteps: [
      { title: 'Structure Categories & SKUs', detail: 'Organize products by brand, category, SKU code, barcode, and unit.' },
      { title: 'Configure Variant Matrices', detail: 'Track independent stock counts per size, color, flavor, or wattage.' },
      { title: 'Log Restocks & Adjustments', detail: 'Record supplier purchase bills and damage/return stock adjustments with audit history.' },
      { title: 'Monitor Stock & Valuation', detail: 'Review stock health, reorder alerts, and inventory COGS value anytime.' },
    ],
    includedCapabilities: [
      'Atomic stock deductions across POS and ecommerce checkouts',
      'Size, color, shade, and pack variant stock control',
      'Supplier directory & purchase invoice logging',
      'Inventory adjustment audit trail',
      'Low-stock dashboard filtering',
      'Multi-unit support including KG, Gram, Litre, Carton, and Piece',
    ],
    faqs: [
      {
        q: 'How does SB Khush prevent overselling between counter and web?',
        a: 'Both channels read and deduct from the exact same Firestore product document inside your store tenant.',
      },
      {
        q: 'Can staff view inventory without seeing wholesale purchase cost?',
        a: 'Yes. Cost price and supplier bill figures stay protected for owners and authorized finance roles.',
      },
      {
        q: 'Does inventory support product variants like S/M/L or shades?',
        a: 'Yes. Variants let you manage separate stock and pricing overrides under one main catalog product.',
      },
      {
        q: 'Can I audit why stock numbers changed?',
        a: 'Yes. Purchase entries, POS sales, web orders, and manual adjustments maintain clear tracking records.',
      },
    ],
    relatedSolutionSlugs: ['pos-and-sales-management', 'wholesale-management-software', 'pharmacy-management-software'],
    relatedCitySlugs: ['faisalabad', 'gujranwala', 'karachi'],
    relatedGuideSlugs: ['reduce-pos-and-online-stock-mismatch', 'multi-unit-pricing-kg-litre-piece-guide'],
  },
  {
    slug: 'pos-and-sales-management',
    navLabel: 'POS and Sales Management',
    category: 'POS, Inventory & Operations',
    metaTitle: 'POS and Sales Management Software Pakistan | SB Khush',
    metaDescription:
      'Fast counter POS software Pakistan merchants trust: barcode scanning, cash/EasyPaisa/JazzCash/Khata split settlements, thermal receipts & daily sales reports.',
    eyebrow: 'POS Software Pakistan · Counter Billing',
    h1: 'POS and Sales Management Engineered for Pakistani Counters',
    heroSummary:
      'Bill walk-in shoppers quickly with barcode lookup, instant discounts, Cash/EasyPaisa/JazzCash/Khata tender tracking, and printed thermal receipts.',
    primaryKeyword: 'POS software Pakistan',
    secondaryKeywords: ['point of sale system Pakistan', 'counter billing software', 'POS and sales management'],
    businessType: 'general_store',
    storeRoutePattern: '/s/your-store',
    idealFor: [
      'Busy retail counters needing sub-10-second bill completion',
      'Stores accepting mixed cash, mobile wallet, and Udhaar settlements',
      'Owners tracking cashier activity and end-of-day cash drawer reconciliation',
    ],
    painPoints: [
      {
        problem: 'Expensive legacy desktop POS boxes lock data to one shop PC',
        resolution:
          'Cloud browser POS runs on existing laptops, tablets, or counter PCs with data safely accessible anywhere.',
      },
      {
        problem: 'Manual receipts skip discount tracking and leave cash drawer gaps',
        resolution:
          'Every POS bill records tender method, discount given, cashier identity, and change due.',
      },
      {
        problem: 'Regular neighborhood buyers put part of the bill on Udhaar',
        resolution:
          'Link bills directly to customer profiles and settle partial or full credit onto their Khata balance.',
      },
    ],
    workflowSteps: [
      { title: 'Scan Barcode or Search SKU', detail: 'Add items instantly using USB/Bluetooth barcode scanners or quick text lookup.' },
      { title: 'Apply Discounts & Customer Link', detail: 'Attach a repeat customer for Khata or loyalty history when needed.' },
      { title: 'Collect Payment & Print Receipt', detail: 'Accept Cash, EasyPaisa, JazzCash, or Khata and print clean receipts.' },
      { title: 'Close Daily Sales Register', detail: 'Inspect total revenue, COGS margin, and cashier-level breakdowns.' },
    ],
    includedCapabilities: [
      'Barcode scanner & SKU search compatibility',
      'Cash, EasyPaisa, JazzCash, IBFT & Customer Khata settlements',
      'Printable thermal and standard A4/PDF receipts',
      'Instant inventory deduction synchronized with online store',
      'Cashier/staff role restrictions',
      'Daily, weekly, and monthly PKR sales analytics',
    ],
    faqs: [
      {
        q: 'Do I need proprietary POS hardware to run SB Khush POS?',
        a: 'No. Any standard laptop, Windows PC, or tablet with a modern browser and standard USB barcode scanner or thermal printer works seamlessly.',
      },
      {
        q: 'Can cashiers bill customers onto Khata credit from POS?',
        a: 'Yes. Select a registered customer on the POS screen to record partial payments or Khata credit balances.',
      },
      {
        q: 'Does counter billing update online storefront stock automatically?',
        a: 'Yes, online and walk-in stock share the exact same inventory ledger.',
      },
      {
        q: 'Which plans include Counter POS Billing?',
        a: 'Counter POS is included in Business and Professional plans. Contact us for finalized pricing.',
      },
    ],
    relatedSolutionSlugs: ['retail-shop-management-software', 'inventory-management-software', 'pharmacy-management-software'],
    relatedCitySlugs: ['lahore', 'rawalpindi', 'karachi'],
    relatedGuideSlugs: ['reduce-pos-and-online-stock-mismatch', 'pkr-profit-cogs-expense-tracking-guide'],
  },
  {
    slug: 'gym-management-software',
    navLabel: 'Gym Management Software',
    category: 'Service & Specialized Industries',
    metaTitle: 'Gym Management Software Pakistan – QR Check-In & Fees | SB Khush',
    metaDescription:
      'Manage gym members, monthly packages, freeze/renewals, trainer rosters, QR attendance check-ins, and fee dues in PKR with SB Khush Gym Management Software.',
    eyebrow: 'Gym & Fitness Center Software',
    h1: 'Gym Management Software With QR Attendance & Fee Tracking',
    heroSummary:
      'Replace paper membership cards and messy renewal notebooks with digital member rosters, QR desk check-ins, trainer schedules, and automated renewal alerts.',
    primaryKeyword: 'gym management software Pakistan',
    secondaryKeywords: ['fitness club management app', 'gym QR attendance system', 'gym membership billing PKR'],
    businessType: 'gym',
    storeRoutePattern: '/gym/your-gym',
    idealFor: [
      'Neighborhood strength gyms, CrossFit studios, and ladies-only fitness centers',
      'Clubs managing monthly, quarterly, and annual PKR packages',
      'Gyms struggling with overdue membership renewals and unlogged entry',
    ],
    painPoints: [
      {
        problem: 'Expired members walk in because front-desk registers take too long to check',
        resolution:
          'QR check-in immediately flags active, expiring, or overdue membership status at reception.',
      },
      {
        problem: 'Freezing memberships for travel or Ramadan causes manual date disputes',
        resolution:
          'Built-in freeze/unfreeze controls extend expiry dates transparently with full audit logs.',
      },
      {
        problem: 'Prospective members ask for timings and package fees repeatedly on WhatsApp',
        resolution:
          'Your dedicated public portal (/gym/your-gym) showcases membership tiers, trainers, and admission inquiry forms.',
      },
    ],
    workflowSteps: [
      { title: 'Define Membership Packages', detail: 'Set monthly, quarterly, personal training, and admission fee tiers in PKR.' },
      { title: 'Enroll Members & Trainers', detail: 'Create member profiles, assign coaches, and issue digital QR passes.' },
      { title: 'Track Daily QR Attendance', detail: 'Scan member QRs at reception to record visits and detect expired dues.' },
      { title: 'Collect & Reconcile Fees', detail: 'Log cash or EasyPaisa/JazzCash renewals and inspect monthly gym revenue.' },
    ],
    includedCapabilities: [
      'Dedicated athletic public gym portal (/gym/your-gym)',
      'Member lifecycle: Active, Frozen, Expiring, and Expired states',
      'Front-desk QR attendance check-in scanner',
      'Trainer profiles and assigned member tracking',
      'Fee payment receipts and pending dues view',
      'Automated WhatsApp renewal reminder templates',
    ],
    faqs: [
      {
        q: 'Can members check in with a QR pass at the gym reception?',
        a: 'Yes. Starter, Business, and Professional tiers include QR attendance tracking so reception can log visits and verify membership validity instantly.',
      },
      {
        q: 'Does the gym portal support package freezes and renewals?',
        a: 'Yes. Staff can pause/freeze a membership and renew monthly or multi-month cycles cleanly.',
      },
      {
        q: 'Do gyms get a public website link to share with prospects?',
        a: 'Yes. Every gym gets a dedicated /gym/your-gym public page displaying plans, trainers, and timings.',
      },
      {
        q: 'Can gym owners separate trainer access from financial reports?',
        a: 'Yes. Role-based staff controls ensure reception or trainers only view permitted gym operations.',
      },
    ],
    relatedSolutionSlugs: ['barber-shop-management-software', 'clinic-management-software', 'service-business-management'],
    relatedCitySlugs: ['islamabad', 'lahore', 'karachi'],
    relatedGuideSlugs: ['gym-qr-attendance-renewal-guide', 'pkr-profit-cogs-expense-tracking-guide'],
  },
  {
    slug: 'clinic-management-software',
    navLabel: 'Clinic Management Software',
    category: 'Service & Specialized Industries',
    metaTitle: 'Clinic Management Software Pakistan – OPD & Bookings | SB Khush',
    metaDescription:
      'Privacy-first clinic management software in Pakistan for OPD appointment bookings, doctor schedules, patient visit logs, and fee receipts.',
    eyebrow: 'Clinic & Medical Center Software',
    h1: 'Privacy-First Clinic & OPD Management Software for Pakistan',
    heroSummary:
      'Organize doctor schedules, online patient appointment requests, front-desk token queues, and administrative fee receipts inside isolated tenant records.',
    primaryKeyword: 'clinic management software Pakistan',
    secondaryKeywords: ['OPD appointment booking software', 'doctor clinic queue system', 'medical center software'],
    businessType: 'clinic',
    storeRoutePattern: '/clinic/your-clinic',
    idealFor: [
      'Private GP clinics, dental practices, physiotherapy, and specialist centers',
      'Multi-doctor OPD setups managing morning and evening shifts',
      'Reception teams eliminating phone-call booking confusion',
    ],
    painPoints: [
      {
        problem: 'Double-booked time slots frustrate waiting patients and doctors',
        resolution:
          'Structured doctor schedules and online slot bookings keep reception queues predictable.',
      },
      {
        problem: 'Patient contact notes and fee registers sit exposed at reception desks',
        resolution:
          'Patient profiles and administrative visit logs stay strictly private behind authenticated clinic staff rules.',
      },
      {
        problem: 'Patients do not know consultant timings before visiting',
        resolution:
          'A dedicated /clinic/your-clinic public page presents verified doctor schedules and online booking requests.',
      },
    ],
    workflowSteps: [
      { title: 'Publish Doctor Rosters', detail: 'Add specialists, consultation days, shift hours, and fee structures.' },
      { title: 'Accept Online & Walk-In Bookings', detail: 'Confirm online requests or book phone/walk-in slots at reception.' },
      { title: 'Manage Administrative Patient Logs', detail: 'Maintain organized visit history and administrative follow-up notes.' },
      { title: 'Issue Consultation Fee Receipts', detail: 'Track paid vs. pending fees across doctors and shifts.' },
    ],
    includedCapabilities: [
      'Public clinic showcase & appointment request form (/clinic/your-clinic)',
      'Doctor roster with department and shift availability',
      'Strict tenant & role isolation for private patient records',
      'Consultation fee ledger & receipt history',
      'Appointment status workflow (Requested, Confirmed, Completed)',
      'Clear non-diagnostic administrative record safeguards',
    ],
    faqs: [
      {
        q: 'Are patient records publicly accessible on the clinic link?',
        a: 'Never. Only clinic hours, doctor rosters, and the appointment request form are public; patient records require authenticated clinic authorization.',
      },
      {
        q: 'Can patients request appointments online?',
        a: 'Yes. Your /clinic/your-clinic page lets patients pick a doctor, preferred date, and submit a booking request.',
      },
      {
        q: 'Does SB Khush replace clinical EHR/diagnosis software?',
        a: 'SB Khush provides clinic operations—appointment scheduling, OPD queue coordination, administrative visit notes, and fee billing—without making clinical diagnostic claims.',
      },
      {
        q: 'Can clinics manage multiple doctors under one workspace?',
        a: 'Yes. Add multiple doctor profiles, schedules, and consultation fees inside one clinic dashboard.',
      },
    ],
    relatedSolutionSlugs: ['pharmacy-management-software', 'gym-management-software', 'service-business-management'],
    relatedCitySlugs: ['islamabad', 'lahore', 'rawalpindi'],
    relatedGuideSlugs: ['clinic-privacy-first-opd-booking-guide', 'bilingual-urdu-roman-urdu-shop-management'],
  },
  {
    slug: 'car-wash-management-software',
    navLabel: 'Car Wash Management Software',
    category: 'Service & Specialized Industries',
    metaTitle: 'Car Wash Management Software Pakistan – Bay Queue & Jobs | SB Khush',
    metaDescription:
      'Manage car wash bays, detailing packages, vehicle plate job cards, live wash queue status, and daily PKR billing cleanly with SB Khush.',
    eyebrow: 'Car Wash & Detailing Software',
    h1: 'Car Wash & Detailing Management Software With Live Bay Queues',
    heroSummary:
      'Track every vehicle by number plate, assign detailing bays and technicians, display wash packages online, and collect every rupee accurately.',
    primaryKeyword: 'car wash management software',
    secondaryKeywords: ['auto detailing software Pakistan', 'car wash billing app', 'wash bay queue system'],
    businessType: 'carwash',
    storeRoutePattern: '/carwash/your-station',
    idealFor: [
      'Service stations, foam wash centers, and ceramic detailing studios',
      'Multi-bay operators losing track of walk-in vehicles and staff commissions',
      'Auto care centers accepting weekend slot reservations',
    ],
    painPoints: [
      {
        problem: 'Unlogged washes at busy bays leak daily cash revenue',
        resolution:
          'Every vehicle entering a bay gets a plate-linked job card tied to a priced wash package.',
      },
      {
        problem: 'Customers wait without knowing whether drying or polishing is finished',
        resolution:
          'Job queue stages move cleanly from Queued -> Washing -> Detailing -> Ready -> Delivered.',
      },
      {
        problem: 'Weekend rush leaves detailing slots double-booked',
        resolution:
          'Your /carwash/your-station portal showcases packages (Foam, Interior, Ceramic) with online slot requests.',
      },
    ],
    workflowSteps: [
      { title: 'Publish Wash & Detailing Tiers', detail: 'Set sedan, SUV, hatchback, and ceramic coating package prices in PKR.' },
      { title: 'Check In Vehicles by Plate', detail: 'Log vehicle plate, model, customer phone, and selected package at entry.' },
      { title: 'Move Jobs Through Live Bays', detail: 'Update bay status and track technician assignment in real time.' },
      { title: 'Settle Bills & Inspect Revenue', detail: 'Mark cash/wallet payments and review daily per-package earnings.' },
    ],
    includedCapabilities: [
      'Public package menu & bay booking portal (/carwash/your-station)',
      'Vehicle number plate & history registry for repeat cars',
      'Live multi-bay job card queue board',
      'Package builder for standard washes and multi-step detailing',
      'Daily PKR billing and pending payment tracking',
      'Clean mobile tablet view for bay supervisors',
    ],
    faqs: [
      {
        q: 'Can I set different prices for hatchbacks, sedans, and SUVs?',
        a: 'Yes. Package tiers let you define clear pricing by vehicle category or detailing level.',
      },
      {
        q: 'Does SB Khush store vehicle history by registration plate?',
        a: 'Yes. Returning vehicles can be pulled up quickly by plate number to see past washes or ceramic treatments.',
      },
      {
        q: 'Can car wash customers book weekend slots online?',
        a: 'Yes. Your /carwash/your-station public page publishes packages and captures slot booking requests.',
      },
      {
        q: 'Does it track both walk-in bays and pre-booked detailing jobs?',
        a: 'Yes, both appear together on your live bay queue board.',
      },
    ],
    relatedSolutionSlugs: ['car-dealer-management-software', 'service-business-management', 'pos-and-sales-management'],
    relatedCitySlugs: ['islamabad', 'rawalpindi', 'lahore'],
    relatedGuideSlugs: ['car-wash-bay-queue-revenue-guide', 'pkr-profit-cogs-expense-tracking-guide'],
  },
  {
    slug: 'car-dealer-management-software',
    navLabel: 'Car Dealer Management Software',
    category: 'Service & Specialized Industries',
    metaTitle: 'Car Dealer Management Software Pakistan – Showrooms | SB Khush',
    metaDescription:
      'Used car showroom & car dealer software in Pakistan: showcase verified vehicles online, keep purchase cost private, track buyer leads & close commission deals.',
    eyebrow: 'Car Dealer & Showroom Software',
    h1: 'Car Dealer & Used-Car Showroom Management Software',
    heroSummary:
      'Publish clean showroom stock online while keeping private purchase costs, refurbishment expenses, investor splits, and profit margins strictly confidential.',
    primaryKeyword: 'car dealer management software',
    secondaryKeywords: ['used car showroom software Pakistan', 'car dealership CRM PKR', 'auto showroom inventory'],
    businessType: 'car_dealer',
    storeRoutePattern: '/dealer/your-showroom',
    idealFor: [
      'Used-car showrooms and certified pre-owned dealerships across Pakistan',
      'Showrooms managing consignment cars, buyer leads, and token advances',
      'Dealers wanting a public vehicle showcase without leaking purchase prices',
    ],
    painPoints: [
      {
        problem: 'Public WhatsApp blasts lack specs while spreadsheets mix up private cost prices',
        resolution:
          'Showroom inventory publishes asking price, mileage, grade, and photos publicly while locking purchase cost inside private dealer documents.',
      },
      {
        problem: 'Serious buyer leads and test drive follow-ups slip through notebooks',
        resolution:
          'Every showroom inquiry feeds directly into an organized Lead & Deal pipeline.',
      },
      {
        problem: 'Tracking token advances, remaining balance, and broker commissions is messy',
        resolution:
          'Dedicated deal records track buyer milestones, payment installments, and net dealer margin.',
      },
    ],
    workflowSteps: [
      { title: 'Add Vehicle Specs & Private Cost', detail: 'Enter public make, model, mileage, and asking price separately from private purchase cost.' },
      { title: 'Showcase Online at /dealer/slug', detail: 'Share your showroom link across social media and car buyer groups.' },
      { title: 'Capture Test Drive & Price Leads', detail: 'Collect qualified inquiries and follow up cleanly inside the leads board.' },
      { title: 'Close Deal & Calculate Profit', detail: 'Track token payments, transfer status, commission, and true PKR margin.' },
    ],
    includedCapabilities: [
      'Public executive showroom gallery (/dealer/your-showroom)',
      'Strict field-level privacy separating purchase cost from public listings',
      'Buyer lead and test-drive inquiry pipeline',
      'Token, balance payment, and deal-closing ledger',
      'Vehicle availability status (Available, Reserved, Sold)',
      'Dealer profitability reports strictly for authorized owners',
    ],
    faqs: [
      {
        q: 'Are purchase prices and dealer profit margins kept completely hidden from buyers?',
        a: 'Yes. Public showroom pages only expose vehicle specifications and asking price; cost and margin fields remain strictly owner-private.',
      },
      {
        q: 'Can customers request test drives or vehicle inspections online?',
        a: 'Yes. Your /dealer/your-showroom portal includes test-drive and buyer inquiry forms tied to specific cars.',
      },
      {
        q: 'Can dealers mark a car as Reserved after receiving token money?',
        a: 'Yes. Inventory status updates cleanly so buyers and sales staff see current availability.',
      },
      {
        q: 'Does it support consignment and showroom-owned cars?',
        a: 'Yes. Deal notes and settlement records let you track brokerage commissions or direct showroom margins.',
      },
    ],
    relatedSolutionSlugs: ['car-wash-management-software', 'business-management-software-pakistan', 'service-business-management'],
    relatedCitySlugs: ['lahore', 'karachi', 'rawalpindi'],
    relatedGuideSlugs: ['pkr-profit-cogs-expense-tracking-guide', 'how-to-start-online-store-pakistan-2026'],
  },
  {
    slug: 'barber-shop-management-software',
    navLabel: 'Barber Shop Management Software',
    category: 'Service & Specialized Industries',
    metaTitle: 'Barber Shop Management Software Pakistan – Bookings | SB Khush',
    metaDescription:
      'Barber shop software in Pakistan for grooming menus, barber chair schedules, online & walk-in bookings, repeat client history, and daily counter revenue.',
    eyebrow: 'Barber Shop & Grooming Studio Software',
    h1: 'Barber Shop Management Software for Chair Bookings & Clients',
    heroSummary:
      'Let clients browse grooming packages, pick their preferred barber, and reserve chair slots online while keeping walk-in queues smooth.',
    primaryKeyword: 'barber shop management software',
    secondaryKeywords: ['barber booking system Pakistan', 'mens salon software', 'grooming shop management'],
    businessType: 'barber_shop',
    storeRoutePattern: '/barber/your-salon',
    idealFor: [
      'Modern barber shops, men’s grooming lounges, and multi-chair studios',
      'Salons offering haircut, beard styling, facial, and groom packages',
      'Owners tracking revenue per barber chair and client retention',
    ],
    painPoints: [
      {
        problem: 'Clients wait too long during Friday and weekend peaks and walk away',
        resolution:
          'Online chair booking slots spread demand evenly across barbers and time windows.',
      },
      {
        problem: 'Unclear cash tracking across multiple barber chairs',
        resolution:
          'Every service ticket logs the assigned barber, package price, and payment collected.',
      },
      {
        problem: 'Forgetting regular clients’ preferred styles or grooming intervals',
        resolution:
          'Client visit history keeps grooming preferences and past bookings easy to look up.',
      },
    ],
    workflowSteps: [
      { title: 'Build Grooming Service Menu', detail: 'Publish haircut, beard trim, skin care, and groom package rates in PKR.' },
      { title: 'Add Barber Profiles & Shifts', detail: 'List stylists and active working hours for online slot selection.' },
      { title: 'Accept Chair Reservations & Walk-Ins', detail: 'Manage confirmed online bookings alongside live walk-in guests.' },
      { title: 'Review Barber & Shop Earnings', detail: 'Track daily service volume, repeat customers, and cash/wallet totals.' },
    ],
    includedCapabilities: [
      'Editorial grooming storefront (/barber/your-salon)',
      'Service duration & PKR package menu',
      'Barber selection & chair time-slot appointments',
      'Repeat client history and preference notes',
      'Walk-in & online unified appointment board',
      'Daily service revenue tracking',
    ],
    faqs: [
      {
        q: 'Can clients select their favorite barber when booking online?',
        a: 'Yes. Your public /barber/your-salon page lets customers pick a service package, preferred barber, and available slot.',
      },
      {
        q: 'Can reception add walk-in customers quickly into the same schedule?',
        a: 'Yes. Staff can log walk-in visits right alongside online chair appointments.',
      },
      {
        q: 'Does it work for multi-chair grooming shops?',
        a: 'Yes. You can configure multiple barber profiles and monitor bookings across chairs.',
      },
      {
        q: 'What if we also sell grooming oils or beard care retail items?',
        a: 'Paid plans provide full payment and revenue tracking across services, or retail catalog modules.',
      },
    ],
    relatedSolutionSlugs: ['salon-management-software', 'gym-management-software', 'service-business-management'],
    relatedCitySlugs: ['islamabad', 'lahore', 'karachi'],
    relatedGuideSlugs: ['bilingual-urdu-roman-urdu-shop-management', 'pkr-profit-cogs-expense-tracking-guide'],
  },
  {
    slug: 'salon-management-software',
    navLabel: 'Salon Management Software',
    category: 'Service & Specialized Industries',
    metaTitle: 'Salon Management Software Pakistan – Appointments & Staff | SB Khush',
    metaDescription:
      'Beauty salon & grooming management software in Pakistan: bridal/party service menus, stylist schedules, online bookings, repeat client tracking & billing.',
    eyebrow: 'Salon & Beauty Studio Software',
    h1: 'Salon Management Software for Appointments, Stylists & Packages',
    heroSummary:
      'Showcase beauty and grooming services cleanly online, organize specialist appointment calendars, remember client preferences, and reconcile daily receipts.',
    primaryKeyword: 'salon management software',
    secondaryKeywords: ['beauty salon software Pakistan', 'parlor appointment system', 'salon booking software'],
    businessType: 'barber_shop',
    storeRoutePattern: '/barber/your-salon',
    idealFor: [
      'Beauty salons, skin studios, hair studios, and unisex grooming centers',
      'Boutique parlors managing bridal, facial, and hair treatment appointments',
      'Salons balancing walk-in grooming with scheduled studio sessions',
    ],
    painPoints: [
      {
        problem: 'Appointment overlaps during wedding seasons and Eid weekends',
        resolution:
          'Structured booking slots per stylist keep treatment durations realistic and conflict-free.',
      },
      {
        problem: 'Customers message repeatedly asking for treatment package pricing',
        resolution:
          'Publish transparent package menus online with duration and clear PKR pricing.',
      },
      {
        problem: 'No clear visibility into daily stylist productivity or repeat visits',
        resolution:
          'Staff assignment and repeat client logs highlight top treatments and retention.',
      },
    ],
    workflowSteps: [
      { title: 'List Treatments & Bridal Packages', detail: 'Group hair, skin, styling, and grooming tiers cleanly.' },
      { title: 'Set Stylist Roster & Hours', detail: 'Configure staff availability and booking intervals.' },
      { title: 'Confirm Online & Phone Appointments', detail: 'Track upcoming, in-chair, and completed client sessions.' },
      { title: 'Record Daily Receipts & Tips', detail: 'Monitor cash, EasyPaisa, JazzCash, and IBFT settlements clearly.' },
    ],
    includedCapabilities: [
      'Dedicated public service showcase & online booking page',
      'Stylist & specialist calendar assignment',
      'Client visit & treatment history notes',
      'Multi-tier PKR package & duration catalog',
      'Clean receipt generation and revenue summaries',
      'Role-based staff access protecting owner records',
    ],
    faqs: [
      {
        q: 'Can salons manage bridal and high-duration packages?',
        a: 'Yes. Each service item supports custom duration and pricing tiers so booking slots reflect realistic session lengths.',
      },
      {
        q: 'Can customers book online without installing a mobile app?',
        a: 'Yes. Clients simply open your salon link in any mobile browser to view services and request a slot.',
      },
      {
        q: 'Are customer phone numbers protected from unauthorized access?',
        a: 'Yes. Customer records remain secured inside authenticated salon workspace permissions.',
      },
      {
        q: 'Can I start with a free trial first?',
        a: 'Yes. Every new workspace starts with guided onboarding. Contact us for pricing.',
      },
    ],
    relatedSolutionSlugs: ['barber-shop-management-software', 'gym-management-software', 'small-business-software-pakistan'],
    relatedCitySlugs: ['lahore', 'islamabad', 'karachi'],
    relatedGuideSlugs: ['bilingual-urdu-roman-urdu-shop-management', 'easypaisa-jazzcash-cod-checkout-setup'],
  },
  {
    slug: 'pharmacy-management-software',
    navLabel: 'Pharmacy Management Software',
    category: 'Service & Specialized Industries',
    metaTitle: 'Pharmacy Management Software Pakistan – POS & Stock | SB Khush',
    metaDescription:
      'Pharmacy & chemist store management software in Pakistan: rapid POS counter billing, batch & expiry visibility, supplier purchases & online wellness pickup.',
    eyebrow: 'Chemist & Pharmacy Software',
    h1: 'Pharmacy & Medical Store Management Software for Pakistan',
    heroSummary:
      'Bill medicines and wellness products rapidly at the counter, keep batch and expiry visibility organized, track distributor bills, and offer timed pickup.',
    primaryKeyword: 'pharmacy management software',
    secondaryKeywords: ['medical store POS Pakistan', 'chemist billing software', 'pharmacy inventory tracking'],
    businessType: 'pharmacy',
    storeRoutePattern: '/s/your-pharmacy',
    idealFor: [
      'Community chemists, medical stores, and wellness pharmacies',
      'Hospital-adjacent counters handling fast walk-in queues',
      'Pharmacies offering home medicine delivery or counter self-pickup',
    ],
    painPoints: [
      {
        problem: 'Near-expiry medicine packs cause silent financial write-offs',
        resolution:
          'Clear stock categorization and purchase logs help staff prioritize older batches cleanly.',
      },
      {
        problem: 'Slow manual price lookups during evening clinic rushes',
        resolution:
          'Barcode/SKU quick search bills strips, packs, or full boxes cleanly in seconds.',
      },
      {
        problem: 'Frequent distributor deliveries create supplier balance confusion',
        resolution:
          'Log distributor invoices inside Suppliers & Purchases to keep stock and payables accurate.',
      },
    ],
    workflowSteps: [
      { title: 'Add Medicines & Wellness Units', detail: 'Track strips, boxes, bottles, or pieces with clear unit pricing.' },
      { title: 'Record Distributor Purchases', detail: 'Log supplier restocks so counter stock increments automatically.' },
      { title: 'Process Fast Counter POS Bills', detail: 'Search by brand/salt name or barcode and settle cash/wallets swiftly.' },
      { title: 'Offer Verified Self-Pickup & COD', detail: 'Let local patients order wellness essentials online for pickup or delivery.' },
    ],
    includedCapabilities: [
      'Fast counter POS with barcode & keyword lookup',
      'Clean clinical storefront layout (/s/your-pharmacy)',
      'Pack, strip, bottle, and piece unit management',
      'Distributor / supplier purchase bill tracking',
      'Timed pickup counter slots with 6-digit OTP verification',
      'Strict tenant data privacy and staff cashier permissions',
    ],
    faqs: [
      {
        q: 'Can pharmacies sell by both box and strip/piece units?',
        a: 'Yes. Flexible units and variant options let chemists price boxes, strips, bottles, and pieces clearly.',
      },
      {
        q: 'Does SB Khush include a counter POS for busy pharmacy desks?',
        a: 'Yes. Barcode search, instant totals, discounts, and receipt printing work right inside the browser POS.',
      },
      {
        q: 'Can patients place wellness refill orders for fast counter pickup?',
        a: 'Yes. Timed self-pickup lets shoppers pick a collection slot and verify pickup with a 6-digit OTP.',
      },
      {
        q: 'Can cashiers bill walk-ins without changing distributor cost prices?',
        a: 'Yes. Staff roles protect supplier cost and profit reporting from cashier accounts.',
      },
    ],
    relatedSolutionSlugs: ['clinic-management-software', 'inventory-management-software', 'pos-and-sales-management'],
    relatedCitySlugs: ['rawalpindi', 'lahore', 'multan'],
    relatedGuideSlugs: ['pharmacy-batch-expiry-counter-pos-guide', 'multi-unit-pricing-kg-litre-piece-guide'],
  },
  {
    slug: 'wholesale-management-software',
    navLabel: 'Wholesale Management Software',
    category: 'POS, Inventory & Operations',
    metaTitle: 'Wholesale Management Software Pakistan – MOQ & B2B | SB Khush',
    metaDescription:
      'B2B wholesale & distribution software in Pakistan: bulk tier pricing, MOQ rules, B2B quotations, bulk orders, retailer credit ledger & private landed cost control.',
    eyebrow: 'Wholesalers, Mandi & Distributors (B2B)',
    h1: 'Wholesale & Distribution Management Software for Pakistani Trade',
    heroSummary:
      'Manage MOQ thresholds, carton/bulk tier rate cards, B2B price quotations, credit-limit Khata ledgers, and supplier payables with strict landed-cost privacy.',
    primaryKeyword: 'wholesale management software',
    secondaryKeywords: ['distributor software Pakistan', 'B2B wholesale billing app', 'mandi trade software'],
    businessType: 'wholesaler',
    storeRoutePattern: '/s/your-wholesale',
    idealFor: [
      'Mandi traders, factory wholesalers, and regional supply agencies',
      'Distributors supplying kiryana, garments, cosmetics, or hardware retailers',
      'B2B teams issuing recurring bulk quotations and managing retailer credit limits',
    ],
    painPoints: [
      {
        problem: 'Retail buyers see factory/wholesale tiers or staff expose supplier costs',
        resolution:
          'B2B layout protects private landed costs and shows structured MOQ/tiered bulk rates cleanly.',
      },
      {
        problem: 'Quotation-to-dispatch tracking lives across scattered PDFs and phone calls',
        resolution:
          'Generate B2B quotations directly in the system and convert approved quotes into bulk orders in one click.',
      },
      {
        problem: 'Retailer Udhaar spirals past safe credit limits without warning',
        resolution:
          'Track credit limits, outstanding balances, and recovery dates per retailer inside your Khata ledger.',
      },
    ],
    workflowSteps: [
      { title: 'Set Bulk Rate Cards & MOQs', detail: 'Define minimum order quantities and carton/dozen/pack tier prices.' },
      { title: 'Issue Structured B2B Quotations', detail: 'Create itemized dealer quotes with validity dates and tax/discount rules.' },
      { title: 'Convert Quotes to Bulk Orders', detail: 'Turn accepted quotes into fulfillment orders with automatic stock deduction.' },
      { title: 'Control Retailer Credit & Recoveries', detail: 'Track dues, credit ceilings, and partial IBFT/cash settlements.' },
    ],
    includedCapabilities: [
      'B2B wholesale dashboard mode (/dashboard/wholesale/*)',
      'Bulk tier pricing and MOQ enforcement',
      'Quotation builder with one-click order conversion',
      'Retailer credit ledger with credit-limit tracking',
      'Protected supplier & landed cost privacy controls',
      'Carton, dozen, bag, and bulk unit stock management',
    ],
    faqs: [
      {
        q: 'Can wholesalers manage tiered pricing by carton or bulk quantity?',
        a: 'Yes. Wholesale Price Lists let you set MOQ thresholds and volume discounts clearly.',
      },
      {
        q: 'Can approved quotations convert straight into sales orders?',
        a: 'Yes. Open quotations convert directly into bulk orders while updating stock counts cleanly.',
      },
      {
        q: 'How are factory purchase prices protected from sales agents or buyers?',
        a: 'Supplier cost and profit margin fields stay protected inside owner/finance permissions.',
      },
      {
        q: 'Is it suitable for both wholesalers and regional distributors?',
        a: 'Yes. Dedicated Wholesaler and Distributor blueprints cover both trade operations cleanly.',
      },
    ],
    relatedSolutionSlugs: ['inventory-management-software', 'business-management-software-pakistan', 'pos-and-sales-management'],
    relatedCitySlugs: ['faisalabad', 'karachi', 'gujranwala'],
    relatedGuideSlugs: ['wholesale-moq-b2b-quotations-guide', 'kiryana-udhaar-khata-digital-guide'],
  },
  {
    slug: 'dairy-business-management',
    navLabel: 'Dairy Business Management',
    category: 'Service & Specialized Industries',
    metaTitle: 'Dairy Business Management Pakistan – Milk Routes & Khata | SB Khush',
    metaDescription:
      'Milk shop & dairy farm software in Pakistan: morning/evening delivery sheets, recurring litre subscriptions, customer monthly balances & fresh dairy store.',
    eyebrow: 'Milk Shops & Dairy Businesses',
    h1: 'Dairy & Milk Shop Management Software for Daily Deliveries',
    heroSummary:
      'Replace handwritten morning/evening milk registers with digital delivery sheets, recurring daily Litre subscriptions, customer monthly ledgers, and an online dairy catalog.',
    primaryKeyword: 'dairy business management',
    secondaryKeywords: ['milk shop software Pakistan', 'daily milk delivery app', 'dairy subscription ledger'],
    businessType: 'milk_shop',
    storeRoutePattern: '/dairy/your-dairy',
    idealFor: [
      'Neighborhood milk shops and fresh dairy farms running morning & evening routes',
      'Stores delivering milk, yogurt (dahi), butter, and desi ghee daily',
      'Dairies collecting monthly household bills and tracking paused delivery days',
    ],
    painPoints: [
      {
        problem: 'End-of-month dairy billing disputes over missed or extra litre days',
        resolution:
          'Daily morning/evening shift logs create an exact, dispute-free litre history per customer.',
      },
      {
        problem: 'Riders forget temporary customer pauses or holiday quantity changes',
        resolution:
          'Active subscription sheets reflect pauses and extra-litre adjustments before dispatch.',
      },
      {
        problem: 'Collecting monthly dairy bills via WhatsApp or paper slips delays cash flow',
        resolution:
          'Consolidated customer balances show exact monthly dues with easy payment recording.',
      },
    ],
    workflowSteps: [
      { title: 'List Fresh Dairy Products & Litre Rates', detail: 'Publish milk, dahi, butter, paneer, and desi ghee at /dairy/your-dairy.' },
      { title: 'Enroll Daily Subscribers', detail: 'Set morning/evening quantities (Litre / Half-Litre) and delivery shifts.' },
      { title: 'Check Off Daily Deliveries', detail: 'Mark delivered, skipped, or extra litres in seconds on mobile.' },
      { title: 'Settle Monthly Customer Balances', detail: 'Track running bills, EasyPaisa/JazzCash payments, and leftover dues.' },
    ],
    includedCapabilities: [
      'Dedicated fresh dairy storefront (/dairy/your-dairy)',
      'Morning & evening shift delivery sheets',
      'Recurring Litre & Half-Litre daily milk subscriptions',
      'Automated monthly customer billing ledger',
      'Walk-in dairy counter POS + online ordering',
      'English, Urdu, and Roman Urdu language options',
    ],
    faqs: [
      {
        q: 'Can dairy shops track separate morning and evening milk deliveries?',
        a: 'Yes. Built-in dairy delivery shifts log morning and evening quantities accurately per subscriber.',
      },
      {
        q: 'Does SB Khush handle Half-Litre and Litre units cleanly?',
        a: 'Yes. Litre and Half-Litre measurements are built directly into dairy products and subscription sheets.',
      },
      {
        q: 'Can customers also order yogurt, butter, or desi ghee online?',
        a: 'Yes. Your /dairy/your-dairy storefront lets households order fresh dairy items alongside recurring milk plans.',
      },
      {
        q: 'How are monthly milk bills settled?',
        a: 'Each subscriber has an organized dairy ledger recording daily totals and cash/wallet payments received.',
      },
    ],
    relatedSolutionSlugs: ['retail-shop-management-software', 'digital-dukaan-pakistan', 'business-management-software-pakistan'],
    relatedCitySlugs: ['rawalpindi', 'sargodha', 'multan'],
    relatedGuideSlugs: ['dairy-morning-evening-delivery-ledger-guide', 'multi-unit-pricing-kg-litre-piece-guide'],
  },
  {
    slug: 'service-business-management',
    navLabel: 'Service Business Management',
    category: 'Service & Specialized Industries',
    metaTitle: 'Service Business Management Software Pakistan – Jobs & Quotes | SB Khush',
    metaDescription:
      'Manage AC/appliance repair, mobile/laptop workshops, and home services in Pakistan with service catalogs, quotations, job cards, parts vs. labor margin & warranties.',
    eyebrow: 'Service, Repair & Maintenance Businesses',
    h1: 'Service & Repair Business Management Software for Job Cards & Quotes',
    heroSummary:
      'Replace lost paper slips with structured job cards, repair estimates, spare parts vs. labor cost tracking, technician assignment, and warranty receipts.',
    primaryKeyword: 'service business management',
    secondaryKeywords: ['repair shop software Pakistan', 'mobile repair job card app', 'AC service management software'],
    businessType: 'service_provider',
    storeRoutePattern: '/service/your-services',
    idealFor: [
      'Mobile, laptop, and electronics repair counters tracking IMEI/serial job tickets',
      'AC, generator, appliance, solar, and automotive maintenance providers',
      'Home-service agencies quoting diagnostics, parts, and labor charges',
    ],
    painPoints: [
      {
        problem: 'Customers argue over repair estimates or claim lost accessories/parts',
        resolution:
          'Every job card records device details, fault notes, quoted amount, and parts vs. labor breakdown.',
      },
      {
        problem: 'Workshop owners cannot tell profit vs. spare parts expenditure cleanly',
        resolution:
          'Separate spare parts cost and labor fee fields surface true service margin on every job.',
      },
      {
        problem: 'Clients repeatedly call reception asking if their device is ready',
        resolution:
          'Structured job stages (Received -> Diagnosing -> Quoted -> In Progress -> Ready -> Delivered) keep counters organized.',
      },
    ],
    workflowSteps: [
      { title: 'Publish Your Service Catalog', detail: 'List inspection fees, packages, and service categories at /service/your-services.' },
      { title: 'Send Client Quotations', detail: 'Generate clear PKR estimates separating spare parts and labor charges.' },
      { title: 'Assign Technician & Track Job Card', detail: 'Log device model/serial, fault description, and live progress stages.' },
      { title: 'Deliver With Warranty Tracking', detail: 'Close billing cleanly and note warranty duration on completed repairs.' },
    ],
    includedCapabilities: [
      'Dedicated online booking & service catalog (/service/your-services)',
      'Digital job cards with device/asset & fault capture',
      'Quotation builder with spare parts & labor split',
      'Warranty day tracking per completed repair job',
      'Technician assignment & live status workflow',
      'Specialized modes for Mobile Repair, Repair Workshop & General Services',
    ],
    faqs: [
      {
        q: 'Can mobile repair shops log IMEI or serial numbers on job cards?',
        a: 'Yes. The Mobile & Laptop Repair mode captures device model, serial/IMEI, fault notes, and repair warranty days.',
      },
      {
        q: 'Does it track spare parts cost separately from labor charges?',
        a: 'Yes. Every job card and quotation keeps parts costs separate so owners can inspect real net service margin.',
      },
      {
        q: 'Can customers request a service booking or quote online?',
        a: 'Yes. Your /service/your-services portal publishes services and captures incoming client requests.',
      },
      {
        q: 'Which business types cover repairs and services?',
        a: 'Choose General Service Provider, Repair & Maintenance Center, or Mobile & Laptop Repair Shop during onboarding.',
      },
    ],
    relatedSolutionSlugs: ['car-wash-management-software', 'clinic-management-software', 'business-management-software-pakistan'],
    relatedCitySlugs: ['rawalpindi', 'karachi', 'lahore'],
    relatedGuideSlugs: ['service-repair-job-cards-warranty-guide', 'pkr-profit-cogs-expense-tracking-guide'],
  },
  {
    slug: 'small-business-software-pakistan',
    navLabel: 'Small Business Software Pakistan',
    category: 'Small & Local Business',
    metaTitle: 'Small Business Software Pakistan – Affordable PKR Plans | SB Khush',
    metaDescription:
      'Practical small business software in Pakistan with guided onboarding. Manage sales, expenses, Udhaar, and online orders. Contact us for pricing.',
    eyebrow: 'Small Business Software Pakistan',
    h1: 'Simple, Affordable Software Built for Pakistani Small Businesses',
    heroSummary:
      'Whether you run a neighborhood shop, home kitchen/boutique, or one-person stall, keep sales, Udhaar, daily expenses, and customer orders clean on mobile.',
    primaryKeyword: 'small business software Pakistan',
    secondaryKeywords: ['karobar app Pakistan', 'micro vendor billing software', 'affordable shop software PKR'],
    businessType: 'micro_vendor',
    storeRoutePattern: '/s/your-business',
    idealFor: [
      'Solo shopkeepers, micro vendors, and thelay walay tracking daily cash & udhaar',
      'Home-based entrepreneurs selling food, crafts, or garments via WhatsApp',
      'Family-run stores upgrading without hiring dedicated IT staff',
    ],
    painPoints: [
      {
        problem: 'Enterprise ERPs cost lakhs per year and take weeks of training',
        resolution:
          'SB Khush offers guided business onboarding across retail and service tiers. Contact us for pricing.',
      },
      {
        problem: 'Busy small owners cannot sit behind a desk entering complex vouchers',
        resolution:
          'Quick Sale, Cash Received, Udhaar, and Daily Expense buttons work directly on a smartphone screen.',
      },
      {
        problem: 'Switching software feels intimidating in English-only interfaces',
        resolution:
          'Built-in Urdu and Roman Urdu interfaces let owners and helpers start cleanly on day one.',
      },
    ],
    workflowSteps: [
      { title: 'Pick Simple Mode at Signup', detail: 'Choose Small Vendor, Home Seller, or General Store based on how you work.' },
      { title: 'Record Daily Cash & Udhaar', detail: 'Tap Quick Sale or Daily Expense in seconds from any phone.' },
      { title: 'Share Your Link or WhatsApp Catalog', detail: 'Let local buyers browse items cleanly without endless chat photos.' },
      { title: 'Review Net Cash Balance', detail: 'Check today’s cash received, udhaar due, and expenses every evening.' },
    ],
    includedCapabilities: [
      'guided onboarding (contact us for pricing) and multiple subscription tiers — contact us for pricing',
      'Ultra-simple Quick Cash & Udhaar mode for solo vendors',
      'WhatsApp-ready catalog sharing for home businesses',
      'Urdu (RTL), Roman Urdu, and English support',
      'Zero transaction fees on your store sales',
      'Safe cloud backup across phones and laptops',
    ],
    faqs: [
      {
        q: 'Is SB Khush affordable for a single-person shop or home seller?',
        a: 'Yes. Start free with guided setup and continue on a plan tailored to your shop (contact us for pricing).',
      },
      {
        q: 'Do I need a desktop computer to manage my small business?',
        a: 'No. Every quick-sale, order, and expense screen is designed to work comfortably on a mobile phone browser.',
      },
      {
        q: 'Can I upgrade later if I open a second counter or add staff?',
        a: 'Yes. Moving up to Business or Professional unlocks multi-staff accounts, full POS, suppliers, and advanced reports.',
      },
      {
        q: 'Does it include customer Udhaar tracking?',
        a: 'Yes. Both quick micro-vendor Udhaar and full Khata ledgers keep customer balances clear.',
      },
    ],
    relatedSolutionSlugs: ['digital-dukaan-pakistan', 'free-online-store-pakistan', 'online-shopping-store-creator-pakistan'],
    relatedCitySlugs: ['multan', 'sargodha', 'bahawalpur'],
    relatedGuideSlugs: ['home-seller-whatsapp-to-online-store-guide', 'kiryana-udhaar-khata-digital-guide'],
  },
  {
    slug: 'online-shopping-store-creator-pakistan',
    navLabel: 'Online Shopping Store Creator Pakistan',
    category: 'Ecommerce & Storefront',
    metaTitle: 'Online Shopping Store Creator Pakistan – Mobile Ready | SB Khush',
    metaDescription:
      'Create an online shopping store in Pakistan with mobile cart drawer, wishlists, promo coupons, COD/wallet checkout, and parcel tracking on SB Khush.',
    eyebrow: 'Online Shopping Store Creator Pakistan',
    h1: 'Create an Online Shopping Store Ready for Pakistani Shoppers',
    heroSummary:
      'Give shoppers an effortless cart, wishlist, coupon codes, mobile wallet payment proof upload, and live order tracking under your own store link.',
    primaryKeyword: 'online shopping store creator Pakistan',
    secondaryKeywords: ['shopping website maker Pakistan', 'COD shopping cart Pakistan', 'mobile store builder'],
    businessType: 'cosmetics',
    storeRoutePattern: '/s/your-brand',
    idealFor: [
      'Beauty, fashion, electronics, and gift brands launching D2C shopping sites',
      'Social media sellers tired of losing orders in unread DMs',
      'Retailers wanting promo banners, featured collections, and discount coupons',
    ],
    painPoints: [
      {
        problem: 'Shoppers abandon carts on slow, desktop-heavy foreign themes',
        resolution:
          'Fast WebP asset loading, slide-over cart drawer, and clear PKR checkout flow keep mobile conversion smooth.',
      },
      {
        problem: 'Fake wallet screenshots or unclear payment confirmation slows shipping',
        resolution:
          'Customers upload TID and payment screenshots safely to private tenant storage for owner verification.',
      },
      {
        problem: 'Support teams spend hours answering "where is my parcel?"',
        resolution:
          'Public order tracking pages let shoppers check Processing, Shipped, or Delivered status anytime.',
      },
    ],
    workflowSteps: [
      { title: 'Pick Your Storefront Look', detail: 'Select Cosmetics, Clothing, Electronics, or Boutique retail themes automatically.' },
      { title: 'Launch Promo Banners & Coupons', detail: 'Publish hero deals, flash collections, and PKR/% coupon codes.' },
      { title: 'Configure Shipping & Pickup Rules', detail: 'Set delivery fees, free-shipping thresholds, and counter pickup time slots.' },
      { title: 'Convert Social Traffic Into Orders', detail: 'Link your shopping site directly from Instagram, TikTok, Facebook, and Google.' },
    ],
    includedCapabilities: [
      'Slide-over shopping cart, wishlists & predictive product search',
      'Promo coupon codes and customizable storefront banners',
      'Free shipping thresholds and city delivery fee controls',
      'Cash on Delivery, EasyPaisa, JazzCash, IBFT & Timed Self-Pickup',
      'Public order status tracking tokens',
      'Product Schema.org SEO tags automatically generated per SKU',
    ],
    faqs: [
      {
        q: 'Do shoppers have to create an account before buying?',
        a: 'No. Customers can check out swiftly as guests or sign in to view saved wishlists and past orders.',
      },
      {
        q: 'Can my shopping store accept coupon codes and free shipping limits?',
        a: 'Yes. Built-in coupon management and free-shipping PKR thresholds are included cleanly.',
      },
      {
        q: 'Are product pages SEO-friendly for Google search?',
        a: 'Yes. Each product page dynamically renders Product + Offer Schema.org JSON-LD, OpenGraph, and canonical URLs.',
      },
      {
        q: 'Can customers upload EasyPaisa or JazzCash screenshots securely?',
        a: 'Yes. Payment proofs are uploaded directly to private storage rules readable only by the verified merchant.',
      },
    ],
    relatedSolutionSlugs: ['online-store-builder-pakistan', 'ecommerce-platform-pakistan', 'free-online-store-pakistan'],
    relatedCitySlugs: ['karachi', 'lahore', 'islamabad'],
    relatedGuideSlugs: ['easypaisa-jazzcash-cod-checkout-setup', 'home-seller-whatsapp-to-online-store-guide'],
  },
  {
    slug: 'restaurant-management-software',
    navLabel: 'Restaurant Management Software',
    category: 'Service & Specialized Industries',
    metaTitle: 'Restaurant Management Software Pakistan | SB Khush',
    metaDescription:
      'Run your cafe or restaurant with SB Khush. Manage digital menus, tables, kitchen display queue, cash and manual payment proofs, and daily sales reports in PKR.',
    eyebrow: 'Restaurant Management Software Pakistan',
    h1: 'Restaurant Management Software Built for Cafes & Dine-In Teams',
    heroSummary:
      'Control your digital menu, table list, kitchen order statuses, cash and manual wallet transfer verification, and staff permissions from one cloud dashboard.',
    primaryKeyword: 'restaurant management software Pakistan',
    secondaryKeywords: ['cafe management software Pakistan', 'digital restaurant menu', 'kitchen order system'],
    businessType: 'restaurant',
    storeRoutePattern: '/r/:slug/menu',
    idealFor: ['Dine-in restaurants & family halls', 'Cafes & chai dhabas', 'Fast-food & burger joints', 'BBQ & karahi spots'],
    painPoints: [
      {
        problem: 'Paper slips get lost between floor waiters and the kitchen during rush hours',
        resolution: 'Every table order lands directly in the live orders board and kitchen queue with instant status tracking.',
      },
      {
        problem: 'Manual JazzCash, Easypaisa, or bank transfer confirmations slow down table billing',
        resolution: 'Customers submit TID and payment receipts directly inside checkout for authorized staff review and approval.',
      },
      {
        problem: 'Updating printed menu rates every time ingredient prices change is expensive',
        resolution: 'Edit menu prices, stock availability, and modifier groups once to update every table QR menu immediately.',
      },
    ],
    workflowSteps: [
      { title: 'Create Menu Categories & Modifiers', detail: 'Publish dishes, variants, add-ons, and real-time PKR pricing under /r/your-restaurant/menu.' },
      { title: 'Set Up Tables & Payment Options', detail: 'Configure dine-in tables, cash at table/counter, and your verified manual wallet/bank accounts.' },
      { title: 'Track Kitchen Prep Live', detail: 'Move orders through New, Accepted, Preparing, Ready, and Served from one clean screen.' },
      { title: 'Verify Payments & Daily Totals', detail: 'Approve manual transfer proofs and monitor daily restaurant collections and pending dues.' },
    ],
    includedCapabilities: [
      'Public mobile-ready digital menu at /r/:slug/menu',
      'Modifier groups, variants, add-ons & special instructions',
      'Live kitchen status tracking (New → Accepted → Preparing → Ready → Served)',
      'Cash at table/counter plus manual JazzCash, Easypaisa & bank transfer verification',
      'Role-based staff access & isolated multi-tenant restaurant workspace',
      'Restaurant Schema.org structured data using genuine public business details',
    ],
    faqs: [
      {
        q: 'Do I need external payment gateway API keys to accept digital transfers?',
        a: 'No. SB Khush supports cash payments and manual JazzCash, Easypaisa, and bank transfer verification with receipt upload.',
      },
      {
        q: 'Can customers see my restaurant menu on Google without scanning a table QR?',
        a: 'Yes. Your public menu page (/r/your-slug/menu) is cleanly structured for search discovery, while table order tracking links remain private and noindex.',
      },
      {
        q: 'Can I hide out-of-stock dishes without deleting them?',
        a: 'Yes. Toggle dish availability from the menu manager and it updates immediately on customer menus.',
      },
    ],
    relatedSolutionSlugs: ['restaurant-pos-qr-ordering', 'pos-and-sales-management', 'inventory-management-software'],
    relatedCitySlugs: ['lahore', 'karachi', 'islamabad'],
    relatedGuideSlugs: ['easypaisa-jazzcash-cod-checkout-setup', 'pkr-profit-cogs-expense-tracking-guide'],
  },
  {
    slug: 'restaurant-pos-qr-ordering',
    navLabel: 'Restaurant POS & QR Ordering',
    category: 'POS, Inventory & Operations',
    metaTitle: 'Restaurant POS & QR Table Ordering Pakistan | SB Khush',
    metaDescription:
      'Let diners scan a table QR code, browse your digital menu, customize dishes, submit orders, and pay via cash or manual transfer proof with SB Khush.',
    eyebrow: 'Restaurant POS & QR Ordering',
    h1: 'Restaurant POS & QR Table Ordering for Faster Service',
    heroSummary:
      'Generate unique table QR codes so guests can scan, order with modifiers, upload transfer screenshots when paying digitally, and track kitchen progress right from their phones.',
    primaryKeyword: 'restaurant QR ordering Pakistan',
    secondaryKeywords: ['QR menu Pakistan', 'table ordering system', 'restaurant POS software'],
    businessType: 'restaurant',
    storeRoutePattern: '/r/:slug/menu',
    idealFor: ['Modern cafes & coffee bars', 'Food courts & rooftop lounges', 'Busy dine-in eateries', 'Restaurants with small waiter teams'],
    painPoints: [
      {
        problem: 'Guests wait long minutes just to receive a menu or reorder drinks',
        resolution: 'Every table displays a scannable QR code that opens the live menu with modifiers and instant cart checkout.',
      },
      {
        problem: 'Verbal add-on requests cause kitchen mistakes and billing disputes',
        resolution: 'Diners select exact variants, spice levels, extras, and notes before confirming their table order.',
      },
      {
        problem: 'Private order status links could leak if exposed publicly',
        resolution: 'Table ordering and live tracking routes require secure tokens and remain strictly excluded from search indexing.',
      },
    ],
    workflowSteps: [
      { title: 'Generate Table QR Codes', detail: 'Create secure QR codes per table inside your SB Khush restaurant dashboard.' },
      { title: 'Guests Scan & Customize', detail: 'Diners browse categories, pick required variants or optional add-ons, and confirm in PKR.' },
      { title: 'Kitchen Receives Structured Tickets', detail: 'Orders arrive labeled with table number, selected modifiers, and special instructions.' },
      { title: 'Settle Cash or Verify Proof', detail: 'Accept cash at table/counter or approve uploaded manual transfer screenshots with one click.' },
    ],
    includedCapabilities: [
      'Per-table QR codes with tokenized ordering links',
      'Mobile-first cart with modifier validation and live PKR totals',
      'Automatic WhatsApp click-to-chat order confirmation support',
      'Manual receipt upload (JPG, JPEG, PNG, PDF) with replacement resubmission flow',
      'Noindex protection on private table QR ordering and tracking URLs',
    ],
    faqs: [
      {
        q: 'Do diners need to install an app to scan and order?',
        a: 'No. Scanning the table QR opens the menu directly in any mobile browser.',
      },
      {
        q: 'Are customer order tracking links indexed by Google?',
        a: 'No. Private table ordering and order tracking pages are strictly blocked with noindex and robots.txt rules.',
      },
      {
        q: 'Can guests reorder from the same table after paying?',
        a: 'Yes. The table QR remains active so guests can browse the menu and place additional orders anytime.',
      },
    ],
    relatedSolutionSlugs: ['restaurant-management-software', 'pos-and-sales-management', 'retail-shop-management-software'],
    relatedCitySlugs: ['lahore', 'karachi', 'rawalpindi'],
    relatedGuideSlugs: ['reduce-pos-and-online-stock-mismatch', 'easypaisa-jazzcash-cod-checkout-setup'],
  },
  {
    slug: 'services-marketplace-pakistan',
    navLabel: 'Services Marketplace Pakistan',
    category: 'Service & Specialized Industries',
    metaTitle: 'Home & Professional Services Marketplace Pakistan | SB Khush',
    metaDescription:
      'Discover verified plumbers, electricians, AC technicians, solar installers, cleaners, and mechanics across Pakistan or list your own service business on SB Khush.',
    eyebrow: 'Home & Professional Services Marketplace',
    h1: 'Home & Professional Services Marketplace Across Pakistan',
    heroSummary:
      'Connect customers with verified local technicians, teams, and agencies across all provinces and cities of Pakistan—with booking management, quotations, and verified reviews.',
    primaryKeyword: 'services marketplace Pakistan',
    secondaryKeywords: ['home services Pakistan', 'book local technicians Pakistan', 'service provider directory'],
    businessType: 'home_services',
    storeRoutePattern: '/services',
    idealFor: ['Home maintenance & repair teams', 'Solar & CCTV installation companies', 'Cleaning & pest-control services', 'Independent local professionals'],
    painPoints: [
      {
        problem: 'Customers struggle to find genuine, area-specific technicians they can trust',
        resolution: 'Every listed provider goes through moderation, displays real service areas, and collects reviews only from completed jobs.',
      },
      {
        problem: 'Freelancers and agencies lose leads inside scattered WhatsApp chats',
        resolution: 'A dedicated provider storefront lets clients request quotes, book slots, upload problem photos, and track job progress.',
      },
      {
        problem: 'Unverified cash or wallet transfers create payment confusion',
        resolution: 'Providers can accept cash or configure manual JazzCash, Easypaisa, and bank transfer accounts with proof review.',
      },
    ],
    workflowSteps: [
      { title: 'Browse or Register Your Service', detail: 'Customers filter by category, province, city, or urgency; providers apply at /register?accountType=service_provider.' },
      { title: 'Compare Verified Provider Profiles', detail: 'Inspect real descriptions, pricing models (fixed, starting, quotation), and working hours.' },
      { title: 'Book Slot or Request Custom Quote', detail: 'Submit service address, preferred date/time, and optional problem photos.' },
      { title: 'Track Job & Leave Verified Review', detail: 'Use the private tracking token to approve quotes, confirm progress, and post a verified review after completion.' },
    ],
    includedCapabilities: [
      '25 nationwide service categories including plumbing, electrical, AC, solar, CCTV & cleaning',
      'Dedicated public provider storefronts at /service-provider/:slug',
      'Private booking tracking tokens with quote approval and proof resubmission',
      'Verified post-completion reviews only (no fabricated ratings)',
      'Technician assignment, calendar schedule, and payment verification dashboard',
    ],
    faqs: [
      {
        q: 'Can individual technicians as well as registered companies join?',
        a: 'Yes. SB Khush supports individuals, small teams, companies, and agencies across Pakistan.',
      },
      {
        q: 'Are ratings on provider profiles verified?',
        a: 'Yes. Reviews can only be submitted by customers using the private token of a completed booking.',
      },
      {
        q: 'Are provider registration and booking tracking pages indexed by Google?',
        a: 'No. Only public marketplace category pages and approved provider storefronts are indexable.',
      },
    ],
    relatedSolutionSlugs: ['plumber-electrician-service-marketplace', 'service-business-management', 'small-business-software-pakistan'],
    relatedCitySlugs: ['lahore', 'karachi', 'islamabad'],
    relatedGuideSlugs: ['service-repair-job-cards-warranty-guide', 'easypaisa-jazzcash-cod-checkout-setup'],
  },
  {
    slug: 'plumber-electrician-service-marketplace',
    navLabel: 'Plumber & Electrician Marketplace',
    category: 'Service & Specialized Industries',
    metaTitle: 'Plumber & Electrician Services Marketplace Pakistan | SB Khush',
    metaDescription:
      'Find or offer trusted plumber, electrician, AC repair, wiring, pipe leakage, and emergency home maintenance services across Pakistani cities on SB Khush.',
    eyebrow: 'Plumber & Electrician Services',
    h1: 'Plumber & Electrician Booking Platform for Pakistani Homes',
    heroSummary:
      'Book local plumbers, electricians, and AC technicians by city, area, and emergency availability—or launch your own branded technician booking page in minutes.',
    primaryKeyword: 'plumber electrician service Pakistan',
    secondaryKeywords: ['plumber near me Pakistan', 'electrician booking Pakistan', 'AC technician service'],
    businessType: 'home_services',
    storeRoutePattern: '/services/plumber',
    idealFor: ['Plumbing & water motor technicians', 'House wiring & UPS electricians', 'Split/inverter AC repair specialists', 'Emergency home maintenance crews'],
    painPoints: [
      {
        problem: 'Urgent pipe leaks or short circuits require fast local area filtering',
        resolution: 'Customers filter by city, locality, and urgent/emergency availability directly inside the marketplace.',
      },
      {
        problem: 'Unclear repair charges create awkward doorstep negotiations',
        resolution: 'Technicians list inspection or starting rates upfront and send structured labor + material quotations before starting work.',
      },
      {
        problem: 'Solo technicians have no simple way to build online reputation',
        resolution: 'Completed jobs unlock verified customer reviews on your shareable QR and WhatsApp booking page.',
      },
    ],
    workflowSteps: [
      { title: 'Pick Plumber, Electrician or AC Category', detail: 'Browse /services/plumber, /services/electrician, or /services/ac-technician.' },
      { title: 'Filter by City & Urgent Support', detail: 'Narrow results by province, city, locality, provider type, and max starting rate.' },
      { title: 'Send Booking or Quotation Request', detail: 'Share issue description and optional photo for clear upfront estimation.' },
      { title: 'Complete Work & Record Settlement', detail: 'Pay cash after inspection or submit manual transfer proof tracked cleanly in the job record.' },
    ],
    includedCapabilities: [
      'Direct category hubs for Plumbers, Electricians, AC & HVAC Technicians',
      'Emergency / urgent availability badges configured by real providers',
      'Structured quotation breakdown (base, labor, material, extra charges)',
      'Shareable QR code and WhatsApp inquiry button on every provider page',
      'Zero fake listings — only approved real service providers appear publicly',
    ],
    faqs: [
      {
        q: 'How do I list my plumbing or electrical business?',
        a: 'Register at /register?accountType=service_provider, choose your service category and coverage areas, and submit your profile for approval.',
      },
      {
        q: 'Can customers request urgent or emergency visits?',
        a: 'Yes. Providers who enable emergency availability can be filtered directly in the marketplace.',
      },
    ],
    relatedSolutionSlugs: ['services-marketplace-pakistan', 'service-business-management', 'auto-workshop-management-software'],
    relatedCitySlugs: ['karachi', 'lahore', 'rawalpindi'],
    relatedGuideSlugs: ['service-repair-job-cards-warranty-guide', 'bilingual-urdu-roman-urdu-shop-management'],
  },
  {
    slug: 'auto-workshop-management-software',
    navLabel: 'Auto Workshop Management Software',
    category: 'Service & Specialized Industries',
    metaTitle: 'Auto Workshop Management Software Pakistan | SB Khush',
    metaDescription:
      'Manage car and bike workshop job cards, spare parts vs labor quotations, technician assignments, warranties, and PKR billing with SB Khush.',
    eyebrow: 'Auto Workshop Software Pakistan',
    h1: 'Auto Workshop & Garage Management Software for Pakistan',
    heroSummary:
      'Replace messy garage registers with digital job cards, spare parts and labor estimates, mechanic assignments, customer status updates, and clean PKR invoicing.',
    primaryKeyword: 'auto workshop management software Pakistan',
    secondaryKeywords: ['garage management software', 'mechanic job card software', 'car repair shop software'],
    businessType: 'repair_service',
    storeRoutePattern: '/service/:slug',
    idealFor: ['Car mechanics & tuning workshops', 'Auto electrical & AC garages', 'Denting, painting & detailing bays', 'Motorcycle service centers'],
    painPoints: [
      {
        problem: 'Paper job sheets hide whether a car is waiting for parts or ready for pickup',
        resolution: 'Track every vehicle through Intake, Diagnosing, Waiting for Parts, Repairing, Ready, and Delivered stages.',
      },
      {
        problem: 'Spare parts and labor charges get mixed together on handwritten bills',
        resolution: 'Generate itemized PKR quotations separating parts, oil/consumables, and mechanic labor charges.',
      },
      {
        problem: 'Customers repeatedly call to ask when their vehicle will be ready',
        resolution: 'Share a clean service portal link and record WhatsApp-ready pickup and warranty notes.',
      },
    ],
    workflowSteps: [
      { title: 'List Service Packages & Rates', detail: 'Publish oil change, tuning, brake service, and inspection rates on /service/your-workshop.' },
      { title: 'Create Vehicle Job Cards', detail: 'Log make/model, registration or serial note, reported fault, and assigned technician.' },
      { title: 'Send Parts + Labor Estimate', detail: 'Issue clear PKR quotations before ordering expensive replacement parts.' },
      { title: 'Close Bill & Track Warranty', detail: 'Record cash or transfer payment, close the job card, and store service warranty terms.' },
    ],
    includedCapabilities: [
      'Digital repair & inspection job cards with technician assignment',
      'Separate spare parts and labor charge estimates in PKR',
      'Multi-stage workflow tracking with delivery & warranty notes',
      'Expense, cash drawer, and daily workshop revenue reports',
      'English, Urdu & Roman Urdu interface for workshop staff',
    ],
    faqs: [
      {
        q: 'Does it work for both car workshops and bike mechanics?',
        a: 'Yes. You can define your own vehicle types, service packages, and spare parts categories.',
      },
      {
        q: 'Can I separate spare parts cost from mechanic labor?',
        a: 'Yes. Quotations and job cards track parts and labor lines separately for accurate profit visibility.',
      },
    ],
    relatedSolutionSlugs: ['car-wash-management-software', 'car-dealer-management-software', 'service-business-management'],
    relatedCitySlugs: ['lahore', 'rawalpindi', 'faisalabad'],
    relatedGuideSlugs: ['service-repair-job-cards-warranty-guide', 'pkr-profit-cogs-expense-tracking-guide'],
  },
  {
    slug: 'real-estate-management-software',
    navLabel: 'Real Estate Management Software',
    category: 'Service & Specialized Industries',
    metaTitle: 'Real Estate Agency & Office Software Pakistan | SB Khush',
    metaDescription:
      'Organize real estate agency client inquiries, site-visit bookings, commission quotations, staff access, and PKR expense tracking from one SB Khush workspace.',
    eyebrow: 'Real Estate Office Software Pakistan',
    h1: 'Real Estate Agency Operations & Client Inquiry Software',
    heroSummary:
      'Give your real estate office a professional public inquiry page, structured client quotation workflow, payment proof verification, and isolated staff records in PKR.',
    primaryKeyword: 'real estate management software Pakistan',
    secondaryKeywords: ['real estate agency software', 'property office management software', 'broker CRM Pakistan'],
    businessType: 'service_provider',
    storeRoutePattern: '/service/:slug',
    idealFor: ['Real estate agencies & offices', 'Independent property consultants', 'Plot & rental advisory teams', 'Housing society sales desks'],
    painPoints: [
      {
        problem: 'Client inquiries and viewing requests get buried inside personal phones',
        resolution: 'Direct prospects to a branded agency inquiry page where requests are logged cleanly inside your team workspace.',
      },
      {
        problem: 'Token receipts, office expenses, and commission records live in scattered notebooks',
        resolution: 'Track client quotes, manual bank/wallet transfer proofs, and office expenses inside one auditable PKR workspace.',
      },
      {
        problem: 'Agents leave and take client contact sheets with them',
        resolution: 'Keep tenant-isolated client records inside the agency dashboard with role-based staff permissions.',
      },
    ],
    workflowSteps: [
      { title: 'Launch Your Agency Profile', detail: 'Publish consultation, valuation, and site-visit service options at /service/your-agency.' },
      { title: 'Log Client Inquiries & Follow-Ups', detail: 'Capture buyer/renter needs, budgets, and scheduled visit dates in one place.' },
      { title: 'Issue Structured PKR Quotes', detail: 'Document brokerage fees, booking estimates, and payment terms clearly.' },
      { title: 'Track Expenses & Team Roles', detail: 'Monitor office expenses, pending balances, and agent access permissions securely.' },
    ],
    includedCapabilities: [
      'Branded agency service portal with WhatsApp & inquiry capture',
      'Client record isolation with role-based staff permissions',
      'Structured PKR quotations & manual payment proof records',
      'Daily office expense tracking and clean monthly summaries',
      'Note: Dedicated public MLS property listing directory is not yet included in SB Khush',
    ],
    faqs: [
      {
        q: 'Does SB Khush currently include a public property listing portal with plots and photos?',
        a: 'No. Today SB Khush supports real estate offices with branded inquiry/service pages, quotations, client tracking, payment proof logs, and office expense management—not a dedicated public MLS property database.',
      },
      {
        q: 'Can multiple agents share one agency workspace safely?',
        a: 'Yes. The agency owner can add staff accounts with controlled role permissions inside an isolated tenant workspace.',
      },
    ],
    relatedSolutionSlugs: ['property-dealer-software', 'service-business-management', 'business-management-software-pakistan'],
    relatedCitySlugs: ['islamabad', 'lahore', 'karachi'],
    relatedGuideSlugs: ['pkr-profit-cogs-expense-tracking-guide', 'bilingual-urdu-roman-urdu-shop-management'],
  },
  {
    slug: 'property-dealer-software',
    navLabel: 'Property Dealer Software',
    category: 'Small & Local Business',
    metaTitle: 'Property Dealer Software Pakistan – Client & Ledger | SB Khush',
    metaDescription:
      'Simple PKR client inquiry, quotation, token receipt logging, and office expense tracking built for Pakistani property dealers and estate brokers.',
    eyebrow: 'Property Dealer Software Pakistan',
    h1: 'Simple Office & Client Management Software for Property Dealers',
    heroSummary:
      'Keep buyer/seller contacts, consultation bookings, commission quotes, transfer receipts, and daily office expenses organized in English, Urdu, or Roman Urdu.',
    primaryKeyword: 'property dealer software Pakistan',
    secondaryKeywords: ['estate agent software Pakistan', 'broker ledger software', 'property office khata'],
    businessType: 'service_provider',
    storeRoutePattern: '/service/:slug',
    idealFor: ['Local estate dealers & brokers', 'Rental & commercial property advisors', 'Small property consultancy offices'],
    painPoints: [
      {
        problem: 'Paper diaries fail when checking past client discussions or token dates',
        resolution: 'Store structured client inquiry records and reference notes safely in the cloud with fast search.',
      },
      {
        problem: 'Commission dues and office expenses are hard to reconcile at month end',
        resolution: 'Record incoming fees, pending balances, and daily office spending inside one clear PKR ledger.',
      },
      {
        problem: 'Software built for foreign brokers is confusing and overly expensive',
        resolution: 'Get started with guided onboarding and switch smoothly between English, Urdu, and Roman Urdu.',
      },
    ],
    workflowSteps: [
      { title: 'Set Up Your Dealer Profile', detail: 'Create your office profile, WhatsApp contact, and consultation categories.' },
      { title: 'Record Client Requests', detail: 'Save buyer/renter contact info, area preference notes, and viewing schedules.' },
      { title: 'Log Commission & Transfer Proofs', detail: 'Attach quotation breakdowns and verified bank/wallet transfer details.' },
      { title: 'Review Monthly Office Summary', detail: 'Check collected fees, pending recoveries, and total office expenses anytime.' },
    ],
    includedCapabilities: [
      'Cloud client & inquiry management from mobile or desktop',
      'PKR quotation and brokerage fee tracking',
      'Office expense & daily cash balance tracking',
      'English, Urdu (RTL) & Roman Urdu language support',
      'Note: Focused on dealer office operations (no public property listing marketplace yet)',
    ],
    faqs: [
      {
        q: 'Can I use SB Khush in Urdu or Roman Urdu for my property office?',
        a: 'Yes. Switch between English, Urdu, and Roman Urdu anytime from your account settings.',
      },
      {
        q: 'Is there a free way to try the software first?',
        a: 'Yes. Businesses can register with guided onboarding. Contact us for pricing.',
      },
    ],
    relatedSolutionSlugs: ['real-estate-management-software', 'small-business-software-pakistan', 'service-business-management'],
    relatedCitySlugs: ['lahore', 'rawalpindi', 'karachi'],
    relatedGuideSlugs: ['bilingual-urdu-roman-urdu-shop-management', 'pkr-profit-cogs-expense-tracking-guide'],
  },
];

export const SEO_SOLUTION_SLUGS = SEO_SOLUTIONS.map((s) => s.slug);

export function getSeoSolutionBySlug(slug?: string): SeoSolutionPageData | undefined {
  if (!slug) return undefined;
  const normalized = slug.trim().toLowerCase();
  return SEO_SOLUTIONS.find((item) => item.slug === normalized);
}

const BUSINESS_TYPE_PRIMARY_SOLUTION_SLUG: Record<string, string> = {
  general_store: 'online-store-builder-pakistan',
  cosmetics: 'retail-shop-management-software',
  clothing: 'ecommerce-platform-pakistan',
  electronics: 'inventory-management-software',
  pharmacy: 'pharmacy-management-software',
  milk_shop: 'dairy-business-management',
  gym: 'gym-management-software',
  clinic: 'clinic-management-software',
  carwash: 'car-wash-management-software',
  car_dealer: 'car-dealer-management-software',
  barber_shop: 'barber-shop-management-software',
  restaurant: 'restaurant-management-software',
  home_services: 'services-marketplace-pakistan',
  repair_service: 'auto-workshop-management-software',
  service_provider: 'service-business-management',
  other_retail: 'small-business-software-pakistan',
};

export function getPrimarySolutionSlugForBusinessType(businessType: string): string | undefined {
  return BUSINESS_TYPE_PRIMARY_SOLUTION_SLUG[businessType];
}
