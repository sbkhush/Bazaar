import { FaqSchemaItem } from '../utils/seo';

export interface SeoGuideSection {
  heading: string;
  paragraphs: string[];
  checklist?: string[];
}

export interface SeoGuideData {
  slug: string;
  category: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  summary: string;
  datePublished: string;
  dateModified: string;
  readTimeMinutes: number;
  keywords: string[];
  sections: SeoGuideSection[];
  faqs: FaqSchemaItem[];
  recommendedSolutionSlug: string;
  relatedCitySlugs: string[];
}

export const SEO_GUIDES: SeoGuideData[] = [
  {
    slug: 'how-to-start-online-store-pakistan-2026',
    category: 'Ecommerce Launch Guide',
    metaTitle: 'How to Start an Online Store in Pakistan Without Coding | SB Khush',
    metaDescription:
      'Step-by-step operational guide to launching a PKR online store in Pakistan with mobile checkout, COD, EasyPaisa/JazzCash verification, and synced stock.',
    h1: 'How to Launch a Profitable Online Store in Pakistan Step by Step',
    summary:
      'A practical merchant checklist covering slug selection, PKR unit pricing, EasyPaisa/JazzCash/COD setup, and avoiding manual DM errors.',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readTimeMinutes: 6,
    keywords: ['start online store Pakistan', 'online store builder Pakistan', 'COD storefront guide'],
    sections: [
      {
        heading: '1. Choose a Clean Store Slug & Industry Structure',
        paragraphs: [
          'Pakistani buyers check brand credibility before ordering on Cash on Delivery. Instead of sharing long marketplace links or scattered Google Forms, pick a memorable storefront slug like /s/your-brand matching your exact shop name.',
          'Selecting the right industry blueprint during onboarding automatically configures relevant units (Piece, KG, Litre, or Size/Color variants) and dashboards without cluttering your screen.',
        ],
        checklist: [
          'Keep your store slug short, easy to spell on WhatsApp voice notes, and city-neutral if shipping nationwide.',
          'Upload a clear square logo and concise welcome announcement explaining delivery times and COD support.',
          'Configure support email or verified store contact information cleanly in Store Settings.',
        ],
      },
      {
        heading: '2. Structure Catalog Prices, Shipping Thresholds & Pickup Slots',
        paragraphs: [
          'Transparent delivery charges boost checkout completion. Set a flat nationwide or city delivery fee alongside a realistic free-shipping PKR threshold—for example Rs. 3,500—to lift average order value naturally.',
          'If you operate a physical counter in Lahore, Karachi, Islamabad, or Rawalpindi, enabling Store Self-Pickup lets neighborhood shoppers book a collection window and verify collection with a 6-digit OTP.',
        ],
      },
      {
        heading: '3. Connect Local Payments Without Friction',
        paragraphs: [
          'Most Pakistani shoppers prefer either Cash on Delivery or direct wallet transfers via EasyPaisa, JazzCash, and bank IBFT. Allowing customers to enter their 11-digit Transaction ID (TID) and upload receipt proof eliminates manual screenshot hunting across WhatsApp threads.',
        ],
      },
    ],
    faqs: [
      {
        q: 'How much does it cost to test launching an online store on SB Khush?',
        a: 'New merchants receive a 14-day Free Trial at Rs. 0 upfront cost, followed by optional PKR plans starting at Rs. 799/month.',
      },
      {
        q: 'Can I edit prices and stock from my phone after publishing?',
        a: 'Yes. The merchant dashboard works smoothly on mobile browsers and updates your storefront immediately.',
      },
    ],
    recommendedSolutionSlug: 'online-store-builder-pakistan',
    relatedCitySlugs: ['karachi', 'lahore', 'islamabad'],
  },
  {
    slug: 'easypaisa-jazzcash-cod-checkout-setup',
    category: 'Payments & Conversion',
    metaTitle: 'Setting Up COD, EasyPaisa, JazzCash & IBFT Checkout | SB Khush',
    metaDescription:
      'Reduce fake COD returns and reconcile wallet transfers accurately using TID capture, private receipt storage, and timed self-pickup OTPs.',
    h1: 'How to Configure Cash on Delivery, EasyPaisa & JazzCash Checkouts',
    summary:
      'Practical workflow to verify manual wallet transfers safely, cut courier return losses, and organize self-pickup payments for Pakistani stores.',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readTimeMinutes: 5,
    keywords: ['EasyPaisa ecommerce checkout', 'JazzCash online store', 'COD return reduction Pakistan'],
    sections: [
      {
        heading: '1. Balance COD Accessibility With Advance Wallet Incentives',
        paragraphs: [
          'Cash on Delivery remains essential for first-time Pakistani online buyers, yet unconfirmed COD parcels can increase return shipping costs. Offering clear EasyPaisa, JazzCash, and Bank IBFT options right at checkout gives returning customers a quick digital option.',
        ],
        checklist: [
          'Provide clear account title and account number instructions inside Payment Settings.',
          'Require an 11-digit Transaction ID (TID) or private payment receipt upload when customers select wallet/IBFT transfers.',
          'Store customer payment proofs inside tenant-restricted private storage rather than public chat folders.',
        ],
      },
      {
        heading: '2. Use Store Self-Pickup to Capture High-Intent Local Buyers',
        paragraphs: [
          'Walkable neighborhood shoppers often abandon delivery checkouts over a Rs. 200 courier fee. Enabling timed Self-Pickup with configurable capacity slots converts nearby buyers while saving packing and rider expenses.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Are uploaded EasyPaisa/JazzCash payment screenshots visible to other shoppers?',
        a: 'No. Payment proofs are saved behind private authentication and tenant-owner verification rules.',
      },
      {
        q: 'Can stores customize IBFT bank instructions per shop?',
        a: 'Yes. Each tenant configures its own bank title, IBAN, EasyPaisa, and JazzCash account instructions independently.',
      },
    ],
    recommendedSolutionSlug: 'online-shopping-store-creator-pakistan',
    relatedCitySlugs: ['karachi', 'peshawar', 'quetta'],
  },
  {
    slug: 'kiryana-udhaar-khata-digital-guide',
    category: 'Retail & Khata',
    metaTitle: 'How to Shift Kiryana & Shopkeeper Udhaar Khata to Digital | SB Khush',
    metaDescription:
      'Move your paper kiryana register to a clean digital Khata ledger in Urdu, Roman Urdu, or English with zero lost balances and clear recovery tracking.',
    h1: 'Moving Your Paper Udhaar Register to a Digital Khata Without Confusion',
    summary:
      'Step-by-step transition plan for kiryana, grocery, and general stores replacing handwritten udhaar notebooks with structured Khata records.',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readTimeMinutes: 5,
    keywords: ['digital khata Pakistan', 'udhaar ledger app', 'kiryana shop software'],
    sections: [
      {
        heading: '1. Migrate Active Balances Before Starting Fresh Entries',
        paragraphs: [
          'Do not wait for month-end to clean old notebooks. Pick one quiet afternoon to enter your top 20–30 regular credit customers with their opening Udhaar balance.',
          'Once opening balances sit inside your digital Khata ledger, every subsequent credit purchase or partial cash recovery updates the running net balance automatically.',
        ],
        checklist: [
          'Record customer full name, verified phone number, and clear opening balance.',
          'Switch POS checkout to settle partial cash + remaining Khata in a single bill.',
          'Share polite payment reminders via WhatsApp directly from overdue accounts.',
        ],
      },
      {
        heading: '2. Use Roman Urdu or Urdu Labels for Counter Helpers',
        paragraphs: [
          'A major reason digital registers fail in neighborhood bazaars is unfamiliar English accounting jargon. Enabling Urdu (RTL) or Roman Urdu lets every family helper or cashier enter bills confidently.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Does POS billing connect directly with customer Khata balances?',
        a: 'Yes. Cashiers can attach a customer to any counter POS sale and record full or partial Udhaar balances cleanly.',
      },
      {
        q: 'Can single-operator stalls track Udhaar without full retail ERP clutter?',
        a: 'Yes. The Small Vendor / Quick Cash & Udhaar mode offers a simplified four-button daily workflow.',
      },
    ],
    recommendedSolutionSlug: 'digital-dukaan-pakistan',
    relatedCitySlugs: ['rawalpindi', 'multan', 'sargodha'],
  },
  {
    slug: 'reduce-pos-and-online-stock-mismatch',
    category: 'POS & Inventory',
    metaTitle: 'Preventing Overselling Across Walk-In POS and Web Orders | SB Khush',
    metaDescription:
      'Eliminate stock mismatch when selling simultaneously in-store and online. Learn how shared inventory ledgers keep SKU counts accurate.',
    h1: 'How to Eliminate Stock Mismatch Between Walk-In POS and Online Orders',
    summary:
      'Why separate billing apps cause overselling in Pakistani retail stores—and how unified atomic stock deductions solve it.',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readTimeMinutes: 5,
    keywords: ['POS inventory sync', 'prevent overselling ecommerce', 'shared stock ledger'],
    sections: [
      {
        heading: '1. The Hidden Cost of Separate Walk-In and Web Registers',
        paragraphs: [
          'When a shop uses an offline PC billing program at the counter and tracks Instagram or website orders in a separate notebook, last units inevitably get sold twice—leading to awkward customer cancellation calls.',
        ],
      },
      {
        heading: '2. One Inventory Record Across Counter, Web & Supplier Restocks',
        paragraphs: [
          'Inside SB Khush, walk-in POS receipts, online customer checkouts, and incoming supplier purchase invoices all update the exact same product stock balance.',
        ],
        checklist: [
          'Enter supplier purchase bills immediately when stock arrives at the shop.',
          'Use barcode/SKU scan at the counter so walk-ins never bypass inventory deduction.',
          'Review low-stock alerts daily before running paid social promotions.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Does cancelling a fake order restore product inventory?',
        a: 'Yes. Order lifecycle and inventory adjustments keep available stock balanced accurately.',
      },
    ],
    recommendedSolutionSlug: 'pos-and-sales-management',
    relatedCitySlugs: ['lahore', 'karachi', 'hyderabad'],
  },
  {
    slug: 'multi-unit-pricing-kg-litre-piece-guide',
    category: 'Inventory & Operations',
    metaTitle: 'Managing KG, Gram, Litre & Carton Stock Together | SB Khush',
    metaDescription:
      'Practical inventory setup for groceries, dry fruits, spices, wholesale cartons, and dairy shops selling across Piece, KG, Gram, Litre, and Carton units.',
    h1: 'Pricing and Tracking Piece, KG, Gram, Litre & Carton Inventory Cleanly',
    summary:
      'Stop forcing loose spices, dry fruits, cooking oil, and wholesale cartons into generic "1 unit" fields.',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readTimeMinutes: 4,
    keywords: ['KG gram inventory software', 'litre milk unit billing', 'carton wholesale stock'],
    sections: [
      {
        heading: '1. Match Catalog Units to How Customers Actually Buy',
        paragraphs: [
          'Pakistani groceries, dry fruit shops, and kiryana counters rarely sell everything by single Piece. Customers ask for 250g, 500g, 1 KG, Half-Litre, Litre, Packet, or full Carton.',
          'Defining explicit measurement units and pack variants prevents billing guesswork and protects per-gram margins.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Which measurement units are supported in SB Khush catalogs?',
        a: 'Merchants can select Piece, KG, Gram, Litre, Half-Litre, Packet, Box, Dozen, Carton, and custom variants.',
      },
    ],
    recommendedSolutionSlug: 'inventory-management-software',
    relatedCitySlugs: ['quetta', 'multan', 'faisalabad'],
  },
  {
    slug: 'pharmacy-batch-expiry-counter-pos-guide',
    category: 'Industry Operations',
    metaTitle: 'Pharmacy POS & Expiry Stock Control Checklist | SB Khush',
    metaDescription:
      'Best practices for Pakistani chemists and medical stores organizing strip/box sales, distributor restocks, near-expiry visibility, and counter pickup.',
    h1: 'Pharmacy Counter POS, Distributor Bills & Stock Control Guide',
    summary:
      'Keep evening clinic queues moving smoothly while controlling strip vs. pack pricing and distributor payables.',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readTimeMinutes: 5,
    keywords: ['pharmacy POS Pakistan', 'chemist store inventory', 'medical store billing guide'],
    sections: [
      {
        heading: '1. Speed Up Counter Lookup With Clean Naming & Barcodes',
        paragraphs: [
          'Evening medical rushes leave zero time for slow folder digging. Structuring brand names, dosage categories, and barcode scans keeps checkout times under seconds.',
        ],
        checklist: [
          'Log distributor invoices under Purchases so payables and batch costs remain traceable.',
          'Offer timed counter pickup for repeat chronic wellness supplies.',
          'Restrict supplier purchase edits to lead pharmacists or owners.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Does SB Khush support both counter POS and online pickup for pharmacies?',
        a: 'Yes. Both counter billing and online Store Self-Pickup share the same stock list.',
      },
    ],
    recommendedSolutionSlug: 'pharmacy-management-software',
    relatedCitySlugs: ['rawalpindi', 'lahore', 'hyderabad'],
  },
  {
    slug: 'gym-qr-attendance-renewal-guide',
    category: 'Service Verticals',
    metaTitle: 'How Gyms Cut Fee Leakage With QR Check-Ins & Renewals | SB Khush',
    metaDescription:
      'Operational guide for Pakistani fitness centers replacing paper cards with digital QR member check-ins, freezes, trainer rosters & fee reminders.',
    h1: 'Eliminating Unpaid Gym Renewals With Digital QR Attendance',
    summary:
      'Practical front-desk playbook for gyms managing monthly packages, seasonal freezes, and trainer schedules cleanly.',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readTimeMinutes: 4,
    keywords: ['gym QR attendance Pakistan', 'fitness membership renewals', 'gym software guide'],
    sections: [
      {
        heading: '1. Verify Membership Status at the Desk in Two Seconds',
        paragraphs: [
          'Paper attendance registers rarely catch expired members slipping past peak evening hours. Scanning digital QR passes surfaces active vs. expired status immediately at reception.',
        ],
      },
      {
        heading: '2. Handle Membership Freezes Transparently',
        paragraphs: [
          'Tracking travel or Ramadan freezes in a digital profile ensures fair end-date adjustments without billing disputes.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Do gyms need expensive turnstile scanners to use QR attendance?',
        a: 'No. Front-desk staff can validate member QR check-ins right from the web dashboard.',
      },
    ],
    recommendedSolutionSlug: 'gym-management-software',
    relatedCitySlugs: ['lahore', 'islamabad', 'karachi'],
  },
  {
    slug: 'clinic-privacy-first-opd-booking-guide',
    category: 'Service Verticals',
    metaTitle: 'Privacy-First OPD Scheduling for Pakistani Clinics | SB Khush',
    metaDescription:
      'Learn how private clinics publish doctor timings and accept online appointments without ever exposing private patient data publicly.',
    h1: 'Organizing OPD Appointments While Keeping Patient Records Strictly Private',
    summary:
      'How to publish consultant rosters and take booking requests online safely with isolated clinic tenant permissions.',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readTimeMinutes: 5,
    keywords: ['OPD clinic booking Pakistan', 'doctor appointment privacy', 'clinic reception software'],
    sections: [
      {
        heading: '1. Separate Public Doctor Schedules From Private Patient Logs',
        paragraphs: [
          'Patients need clear doctor names, consultation hours, and an easy appointment request form—nothing more. Administrative visit records and fee receipts must remain strictly isolated behind authenticated clinic staff permissions.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Who can access clinic patient notes inside SB Khush?',
        a: 'Only authenticated, authorized staff members assigned to that specific clinic workspace.',
      },
    ],
    recommendedSolutionSlug: 'clinic-management-software',
    relatedCitySlugs: ['islamabad', 'lahore', 'rawalpindi'],
  },
  {
    slug: 'car-wash-bay-queue-revenue-guide',
    category: 'Service Verticals',
    metaTitle: 'Managing Car Wash Bays, Vehicle Plates & Package Revenue | SB Khush',
    metaDescription:
      'Stop losing daily wash bay cash with plate-linked job cards, detailing package tiers, and live queue tracking for car wash stations.',
    h1: 'Stopping Revenue Leakage in Multi-Bay Car Wash & Detailing Centers',
    summary:
      'How registration-plate job cards and live wash bay queues protect every rupee during weekend surges.',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readTimeMinutes: 4,
    keywords: ['car wash bay management', 'auto detailing billing Pakistan', 'car wash job card'],
    sections: [
      {
        heading: '1. Log Every Entering Car by Number Plate Before Spray Starts',
        paragraphs: [
          'Requiring a quick plate-number job card at bay entry aligns wash staff activity with collected cash or wallet payments cleanly.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Can car wash operators separate standard wash vs. ceramic detailing rates?',
        a: 'Yes. Configure custom vehicle packages with clear PKR pricing on both your bay board and public /carwash/ portal.',
      },
    ],
    recommendedSolutionSlug: 'car-wash-management-software',
    relatedCitySlugs: ['islamabad', 'rawalpindi', 'lahore'],
  },
  {
    slug: 'dairy-morning-evening-delivery-ledger-guide',
    category: 'Industry Operations',
    metaTitle: 'Digitizing Morning & Evening Milk Delivery Ledgers | SB Khush',
    metaDescription:
      'End monthly litre billing arguments with shift-based AM/PM dairy sheets, pause controls, and monthly subscriber Khata ledgers.',
    h1: 'Replacing Paper Milk Route Diaries With AM/PM Digital Delivery Sheets',
    summary:
      'Keep morning and evening milk deliveries, extra dahi/ghee add-ons, and monthly household bills accurate every single day.',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readTimeMinutes: 5,
    keywords: ['milk delivery ledger software', 'dairy shop khata Pakistan', 'daily milk subscription app'],
    sections: [
      {
        heading: '1. Track Morning and Evening Litres With Zero Pencil Erasures',
        paragraphs: [
          'Recurring subscriber schedules record exact morning/evening Litre or Half-Litre allocations, letting riders mark deliveries and paused days directly from mobile.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Can dairy customers also order extra butter or yogurt online?',
        a: 'Yes. Your /dairy/your-dairy storefront showcases all fresh dairy items alongside delivery subscriptions.',
      },
    ],
    recommendedSolutionSlug: 'dairy-business-management',
    relatedCitySlugs: ['rawalpindi', 'sargodha', 'multan'],
  },
  {
    slug: 'wholesale-moq-b2b-quotations-guide',
    category: 'B2B & Wholesale',
    metaTitle: 'B2B Wholesale MOQs, Quotations & Retailer Credit Control | SB Khush',
    metaDescription:
      'How Pakistani wholesalers manage bulk tier prices, formal quotations, one-click order conversion, and safe retailer credit ceilings.',
    h1: 'Running B2B Quotations, Bulk MOQs & Credit Limits Without Leaks',
    summary:
      'Keep factory landed costs private while issuing clean dealer quotations and managing retailer Khata credit ceilings.',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readTimeMinutes: 5,
    keywords: ['B2B wholesale software Pakistan', 'MOQ quotation billing', 'distributor credit limit'],
    sections: [
      {
        heading: '1. Quote Cleanly, Convert Fast & Guard Landed Costs',
        paragraphs: [
          'Using formal B2B quotations avoids verbal price disputes on carton orders. Once approved, convert the quote into a bulk order while keeping supplier purchase costs visible strictly to owners.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Can field staff create quotes without seeing factory purchase costs?',
        a: 'Yes. Wholesale permissions strictly protect landed cost and supplier margin figures.',
      },
    ],
    recommendedSolutionSlug: 'wholesale-management-software',
    relatedCitySlugs: ['faisalabad', 'karachi', 'gujranwala'],
  },
  {
    slug: 'home-seller-whatsapp-to-online-store-guide',
    category: 'Small & Home Business',
    metaTitle: 'Upgrading From WhatsApp DMs to a Structured Catalog | SB Khush',
    metaDescription:
      'Stop sending 40 photos per chat. Learn how home-based clothing, food, and craft sellers organize products, prices & WhatsApp orders cleanly.',
    h1: 'How Home-Based Sellers Upgrade From Endless WhatsApp Chats to One Store Link',
    summary:
      'Turn Instagram and WhatsApp inquiries into clean catalog orders in minutes with Rs. 0 upfront.',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readTimeMinutes: 4,
    keywords: ['home based business Pakistan', 'WhatsApp catalog store', 'sell online from home Pakistan'],
    sections: [
      {
        heading: '1. Send One Clean Catalog URL Instead of Heavy Image Albums',
        paragraphs: [
          'Sending dozens of photos over chat buries prices and confuses shoppers. A lightweight SB Khush link displays current PKR prices, availability, and direct WhatsApp or cart ordering in one scroll.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Does Home-Based Seller mode force complex warehouse menus?',
        a: 'No. It hides heavy warehouse screens so home entrepreneurs manage only items, orders, customers, and quick sharing.',
      },
    ],
    recommendedSolutionSlug: 'free-online-store-pakistan',
    relatedCitySlugs: ['bahawalpur', 'multan', 'lahore'],
  },
  {
    slug: 'service-repair-job-cards-warranty-guide',
    category: 'Service Verticals',
    metaTitle: 'Managing Repair Job Cards, Parts Margin & Warranties | SB Khush',
    metaDescription:
      'Operational guide for mobile, laptop, AC, and appliance repair shops tracking IMEI/serial job tickets, spare parts vs. labor cost, and warranty terms.',
    h1: 'Tracking Repair Job Cards, Spare Parts Costs & Warranties Cleanly',
    summary:
      'How repair workshops replace paper intake slips with organized diagnostic stages and clear profit visibility.',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readTimeMinutes: 5,
    keywords: ['mobile repair job card software', 'repair shop billing Pakistan', 'parts margin tracker'],
    sections: [
      {
        heading: '1. Separate Parts Expenditure From Workshop Labor Earnings',
        paragraphs: [
          'Without tracking spare part costs separately from customer bill totals, workshops overestimate monthly profit. Structured job cards track device IDs, fault notes, parts cost, labor charges, and warranty days together.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Can technicians update job stages from Diagnosing to Ready?',
        a: 'Yes. Job boards support Received, Diagnosing, Quoted, In Progress, Ready, and Delivered stages.',
      },
    ],
    recommendedSolutionSlug: 'service-business-management',
    relatedCitySlugs: ['rawalpindi', 'karachi', 'hyderabad'],
  },
  {
    slug: 'bilingual-urdu-roman-urdu-shop-management',
    category: 'Localization & Team',
    metaTitle: 'Running Bilingual Urdu, Roman Urdu & English Shop Teams | SB Khush',
    metaDescription:
      'Help shopkeepers, cashiers, and customers operate comfortably across Urdu (RTL), Roman Urdu, and English in one unified PKR system.',
    h1: 'Onboarding Cashiers & Helpers Faster With Urdu & Roman Urdu Controls',
    summary:
      'Why multi-language UI switching boosts staff adoption and reduces counter billing errors across Pakistani cities.',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readTimeMinutes: 4,
    keywords: ['Urdu POS software Pakistan', 'Roman Urdu business app', 'bilingual shop software'],
    sections: [
      {
        heading: '1. Match Your Team’s Comfort Without Switching Databases',
        paragraphs: [
          'Inside SB Khush, an owner can inspect profit analytics in English while a counter cashier switches seamlessly to Urdu (RTL) or Roman Urdu—all reading the exact same real-time store records.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Does changing interface language affect customer storefront URLs or SKU data?',
        a: 'No. Your store slug, SKU inventory, and order ledger stay identical regardless of UI language.',
      },
    ],
    recommendedSolutionSlug: 'business-management-software-pakistan',
    relatedCitySlugs: ['peshawar', 'rawalpindi', 'bahawalpur'],
  },
  {
    slug: 'pkr-profit-cogs-expense-tracking-guide',
    category: 'Finance & Reporting',
    metaTitle: 'Tracking Real PKR Profit, COGS & Shop Expenses Daily | SB Khush',
    metaDescription:
      'Move beyond gross daily cash counting. Learn how COGS purchase tracking and daily operating expenses reveal true net store profit in PKR.',
    h1: 'Understanding Real Net Profit vs. Gross Daily Cash in Pakistani Shops',
    summary:
      'Why high daily counter cash does not always equal net profit—and how tracking COGS + shop expenses changes decision-making.',
    datePublished: '2026-12-15',
    dateModified: '2026-12-15',
    readTimeMinutes: 5,
    keywords: ['COGS profit report Pakistan', 'retail net profit PKR', 'shop expense tracker'],
    sections: [
      {
        heading: '1. Record Purchase Costs and Shop Overheads Together',
        paragraphs: [
          'Counting the cash drawer every night shows cash inflow, not net profit. Recording unit cost prices alongside rent, utilities, packaging, and rider expenses highlights which categories actually generate margin.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Which plans include COGS and Net Profit reports?',
        a: 'Business and Professional plans unlock full COGS, expense logging, and net profitability analytics.',
      },
    ],
    recommendedSolutionSlug: 'business-management-software-pakistan',
    relatedCitySlugs: ['lahore', 'gujranwala', 'islamabad'],
  },
];

export const SEO_GUIDE_SLUGS = SEO_GUIDES.map((g) => g.slug);

export function getSeoGuideBySlug(slug?: string): SeoGuideData | undefined {
  if (!slug) return undefined;
  const normalized = slug.trim().toLowerCase();
  return SEO_GUIDES.find((g) => g.slug === normalized);
}
