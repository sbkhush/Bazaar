import {
  Category,
  StoreSettings,
  PaymentMethod,
  FulfillmentMethod,
  OrderStatus,
  PickupStatus,
  SubscriptionPlan,
  PlatformSettings,
  StaffPermission,
  BusinessType,
  ProductUnit,
  PickupSlotConfig,
} from '../types';

export const DEFAULT_SHOP_ID = 'bazaarpk';
export const SUPER_ADMIN_EMAIL = 'hasanaamir815@gmail.com';

export const BUSINESS_TYPE_OPTIONS: {
  value: BusinessType;
  label: string;
  description: string;
  group: 'Retail & Commerce' | 'Wholesale & Distribution' | 'Small & Home Sellers' | 'Service & Vertical SaaS';
}[] = [
  {
    value: 'general_store',
    label: 'General Store / Kiryana',
    description: 'Groceries, staples, beverages, household items with Piece/KG/Gram/Litre/Carton units',
    group: 'Retail & Commerce',
  },
  {
    value: 'clothing',
    label: 'Clothing & Fashion',
    description: 'Eastern wear, stitched/unstitched suits, footwear, sizes, colors & style variants',
    group: 'Retail & Commerce',
  },
  {
    value: 'cosmetics',
    label: 'Cosmetics & Beauty Products',
    description: 'Skincare, makeup shades, fragrances, hair care & beauty essentials',
    group: 'Retail & Commerce',
  },
  {
    value: 'electronics',
    label: 'Electronics & Accessories',
    description: 'Mobiles, accessories, appliances, chargers, gadgets & warranty-friendly POS',
    group: 'Retail & Commerce',
  },
  {
    value: 'pharmacy',
    label: 'Pharmacy',
    description: 'Medicines, OTC health supplies, personal care & fast counter billing',
    group: 'Retail & Commerce',
  },
  {
    value: 'gym',
    label: 'Gym & Fitness Center',
    description: 'Members, monthly/quarterly plans, QR attendance check-in, trainers & fee collection',
    group: 'Service & Vertical SaaS',
  },
  {
    value: 'clinic',
    label: 'Clinic & Medical Center',
    description: 'Patient registry, doctor schedules, appointments, administrative visit notes & fees',
    group: 'Service & Vertical SaaS',
  },
  {
    value: 'carwash',
    label: 'Car Wash & Detailing',
    description: 'Vehicle registry, wash packages, live job queue, staff assignment & billing',
    group: 'Service & Vertical SaaS',
  },
  {
    value: 'car_dealer',
    label: 'Car Dealer / Used Cars',
    description: 'Showroom inventory, private cost & profit tracking, test drives, leads & commission deals',
    group: 'Service & Vertical SaaS',
  },
  {
    value: 'barber_shop',
    label: 'Barber Shop / Men\'s Salon',
    description: 'Grooming services, barber profiles, online & walk-in appointments & customer history',
    group: 'Service & Vertical SaaS',
  },
  {
    value: 'milk_shop',
    label: 'Milk Shop / Dairy Store',
    description: 'Fresh milk & dairy catalog, Litre/Half-Litre/KG rates, daily deliveries & recurring subscriptions',
    group: 'Retail & Commerce',
  },
  {
    value: 'other_retail',
    label: 'Other Business',
    description: 'Flexible multi-category Pakistani business storefront & POS billing',
    group: 'Retail & Commerce',
  },
  {
    value: 'wholesaler',
    label: 'Wholesaler / Mandi & Trade',
    description: 'Bulk tier pricing, MOQ controls, B2B quotations, bulk orders & buyer credit ledger',
    group: 'Wholesale & Distribution',
  },
  {
    value: 'distributor',
    label: 'Distributor & Supply Agency',
    description: 'Multi-tier retailer supply, dispatch orders, trade quotations & warehouse stock',
    group: 'Wholesale & Distribution',
  },
  {
    value: 'micro_vendor',
    label: 'Small Vendor / Thelay Walay',
    description: 'Ultra-simple mobile daily sale entry, cash received, udhaar & expense register',
    group: 'Small & Home Sellers',
  },
  {
    value: 'home_seller',
    label: 'Home-Based Seller / Instagram & WhatsApp',
    description: 'Simple product catalog with direct WhatsApp order links, COD & delivery tracking',
    group: 'Small & Home Sellers',
  },
  {
    value: 'service_provider',
    label: 'General Service Provider',
    description: 'Service catalog, client quotations, job cards, online bookings & invoicing',
    group: 'Service & Vertical SaaS',
  },
  {
    value: 'repair_service',
    label: 'Repair & Maintenance Center',
    description: 'Appliance, AC, electronics repair job cards, estimates, spare parts & technician workflow',
    group: 'Service & Vertical SaaS',
  },
  {
    value: 'mobile_repair',
    label: 'Mobile & Laptop Repair Shop',
    description: 'Device model/IMEI repair tickets, fault notes, spare parts cost & warranty receipts',
    group: 'Service & Vertical SaaS',
  },
  {
    value: 'restaurant',
    label: 'Restaurant, Cafe & Dine-In',
    description: 'Table QR ordering, digital menu, variants & add-ons, live orders, kitchen display (KDS) & cash/online payments',
    group: 'Service & Vertical SaaS',
  },
  {
    value: 'home_services',
    label: 'Home & Professional Services',
    description: 'Plumbers, electricians, AC/HVAC, cleaning, solar, CCTV, movers, tutors & custom service providers listed on the national marketplace',
    group: 'Service & Vertical SaaS',
  },
  {
    value: 'real_estate',
    label: 'Real Estate & Property Agency',
    description: 'Houses, plots, flats, shops, offices, rentals, CRM leads, site visits, commissions & public property listings',
    group: 'Service & Vertical SaaS',
  },
];

export const PRODUCT_UNITS: ProductUnit[] = [
  'Piece',
  'KG',
  'Gram',
  'Litre',
  'Half-Litre',
  'Millilitre',
  'Packet',
  'Carton',
  'Box',
  'Dozen',
  'Set',
];

export function getDefaultCategoriesForBusinessType(
  businessType: BusinessType = 'general_store'
): Omit<Category, 'id' | 'shopId'>[] {
  switch (businessType) {
    case 'cosmetics':
      return [
        { name: 'Skincare & Serums', slug: 'skincare', description: 'Cleansers, moisturizers, serums & sunscreens', order: 1 },
        { name: 'Makeup & Lipsticks', slug: 'makeup', description: 'Foundations, lip shades, palettes & brushes', order: 2 },
        { name: 'Hair & Body Care', slug: 'hair-care', description: 'Shampoos, oils, masks & body lotions', order: 3 },
        { name: 'Fragrances & Perfumes', slug: 'fragrances', description: 'Attar, body mists & designer perfumes', order: 4 },
      ];
    case 'clothing':
      return [
        { name: 'Men & Boys Wear', slug: 'menswear', description: 'Shalwar kameez, kurtas, shirts & trousers', order: 1 },
        { name: 'Women & Lawn Suits', slug: 'womenswear', description: 'Stitched & unstitched 3-piece suites and pret', order: 2 },
        { name: 'Footwear & Chappals', slug: 'footwear', description: 'Casual shoes, sandals, Peshawari & khussa', order: 3 },
        { name: 'Accessories & Bags', slug: 'accessories', description: 'Shawls, dupattas, handbags & belts', order: 4 },
      ];
    case 'electronics':
      return [
        { name: 'Mobile Accessories', slug: 'mobile-accessories', description: 'Chargers, cables, power banks & audio', order: 1 },
        { name: 'Smartphones & Tablets', slug: 'smartphones-tablets', description: 'Phones, tablets & smart wearables', order: 2 },
        { name: 'Computers & Peripherals', slug: 'computers-peripherals', description: 'Laptops, keyboards, mice & storage', order: 3 },
        { name: 'Home Appliances', slug: 'home-appliances', description: 'Small kitchen & home electronics', order: 4 },
      ];
    case 'pharmacy':
      return [
        { name: 'OTC & Daily Relief', slug: 'otc-relief', description: 'First aid, pain relief & everyday care', order: 1 },
        { name: 'Vitamins & Supplements', slug: 'vitamins-supplements', description: 'Multivitamins, minerals & nutrition', order: 2 },
        { name: 'Mother & Baby Care', slug: 'baby-care', description: 'Infant nutrition, diapers & baby care', order: 3 },
        { name: 'Medical Devices', slug: 'medical-devices', description: 'Thermometers, BP monitors & glucometers', order: 4 },
      ];
    case 'milk_shop':
      return [
        { name: 'Fresh Milk (Buffalo & Cow)', slug: 'fresh-milk', description: 'Farm-fresh chilled milk sold by Litre & Half-Litre', order: 1 },
        { name: 'Yogurt & Dahi', slug: 'yogurt-dahi', description: 'Thick creamy dahi, lassi & cultured dairy', order: 2 },
        { name: 'Butter & Cream (Makhan/Malai)', slug: 'butter-cream', description: 'White makhan, fresh dairy cream & khoya', order: 3 },
        { name: 'Desi Ghee & Paneer', slug: 'desi-ghee-paneer', description: 'Pure desi ghee, cottage cheese & dairy specialties', order: 4 },
      ];
    case 'gym':
    case 'clinic':
    case 'carwash':
    case 'car_dealer':
    case 'barber_shop':
    case 'service_provider':
    case 'repair_service':
    case 'mobile_repair':
    case 'restaurant':
    case 'home_services':
    case 'real_estate':
      return [];
    case 'wholesaler':
    case 'distributor':
      return [
        { name: 'Bulk Cartons & Master Packs', slug: 'bulk-cartons', description: 'Carton-level & master case wholesale items', order: 1 },
        { name: 'Fast-Moving Trade Lines', slug: 'fast-moving', description: 'High-turnover mandi & retail supply stock', order: 2 },
        { name: 'Seasonal & Clearance Lots', slug: 'clearance-lots', description: 'High-volume trade lot offers', order: 3 },
      ];
    case 'micro_vendor':
      return [
        { name: 'Daily Stock', slug: 'daily-stock', description: 'Everyday fast-selling items', order: 1 },
      ];
    case 'home_seller':
      return [
        { name: 'Homemade & Handcrafted', slug: 'homemade', description: 'Signature home-based items & batches', order: 1 },
        { name: 'Gift Boxes & Bundles', slug: 'gift-bundles', description: 'Ready-to-order curated packages', order: 2 },
      ];
    case 'other_retail':
      return [
        { name: 'Featured Essentials', slug: 'featured-essentials', description: 'Popular everyday store products', order: 1 },
        { name: 'New Arrivals', slug: 'new-arrivals', description: 'Latest stock added to the store', order: 2 },
        { name: 'Value Bundles', slug: 'value-bundles', description: 'Saver packs and combo deals', order: 3 },
      ];
    case 'general_store':
    default:
      return [
        { name: 'Atta, Rice & Pulses', slug: 'staples-grains', description: 'Everyday kitchen staples, flour, rice & daal', order: 1 },
        { name: 'Cooking Oil & Beverages', slug: 'oils-beverages', description: 'Cooking oils, ghee, tea, milk & cold drinks', order: 2 },
        { name: 'Personal & Home Care', slug: 'home-personal-care', description: 'Soaps, detergents, cleaners & hygiene essentials', order: 3 },
        { name: 'Snacks & Bakery', slug: 'snacks-bakery', description: 'Biscuits, spices, sauces & breakfast items', order: 4 },
      ];
  }
}

export const ALL_STAFF_PERMISSIONS: { key: StaffPermission; label: string }[] = [
  { key: 'overview', label: 'Dashboard Overview' },
  { key: 'pos', label: 'POS & Counter Billing' },
  { key: 'products', label: 'Products Management' },
  { key: 'categories', label: 'Categories' },
  { key: 'orders', label: 'Orders & Invoices' },
  { key: 'customers', label: 'Customers' },
  { key: 'khata', label: 'Customer Khata / Credit Ledger' },
  { key: 'inventory', label: 'Inventory & Stock Movements' },
  { key: 'purchases', label: 'Purchase Invoices' },
  { key: 'suppliers', label: 'Suppliers & Payables' },
  { key: 'coupons', label: 'Coupons & Discounts' },
  { key: 'banners', label: 'Promotional Banners' },
  { key: 'marketing_qr', label: 'QR Marketing & Posters' },
  { key: 'appearance', label: 'Storefront Appearance & SEO' },
  { key: 'settings', label: 'Payment, Delivery & Self-Pickup' },
  { key: 'staff', label: 'Staff Management' },
  { key: 'reports', label: 'Reports, Expenses & Profit' },
  { key: 'subscription', label: 'Subscription & Billing' },
  { key: 'payments_record', label: 'Fee & Payment Collection' },
  { key: 'gym_members', label: 'Gym Members & Plans' },
  { key: 'gym_attendance', label: 'Gym Attendance & QR' },
  { key: 'gym_trainers', label: 'Gym Trainers & Workouts' },
  { key: 'clinic_appointments', label: 'Clinic Appointments' },
  { key: 'clinic_patients', label: 'Clinic Patients' },
  { key: 'clinic_notes', label: 'Clinic Visit Notes & Prescriptions' },
  { key: 'clinic_doctors', label: 'Clinic Doctors & Schedules' },
  { key: 'carwash_queue', label: 'Car Wash Queue & Job Cards' },
  { key: 'carwash_vehicles', label: 'Car Wash Customers & Vehicles' },
  { key: 'carwash_packages', label: 'Car Wash Packages' },
  { key: 'dealer_vehicles', label: 'Dealer Vehicle Inventory' },
  { key: 'dealer_private_pricing', label: 'Dealer Purchase Cost & Profit' },
  { key: 'dealer_leads', label: 'Dealer Inquiries & Leads' },
  { key: 'dealer_deals', label: 'Dealer Deals & Commissions' },
  { key: 'barber_services', label: 'Barber Services & Pricing' },
  { key: 'barber_staff', label: 'Barber Staff Profiles' },
  { key: 'barber_appointments', label: 'Barber Appointments' },
  { key: 'barber_customers', label: 'Barber Customer Directory' },
  { key: 'dairy_subscriptions', label: 'Dairy Milk Subscriptions' },
  { key: 'dairy_deliveries', label: 'Dairy Daily Deliveries' },
  { key: 'dairy_ledger', label: 'Dairy Customer Balance Ledger' },
  { key: 'wholesale_pricing', label: 'Wholesale Price Lists & MOQ' },
  { key: 'wholesale_quotations', label: 'Wholesale B2B Quotations' },
  { key: 'wholesale_orders', label: 'Wholesale Bulk Orders & Credit' },
  { key: 'wholesale_private_costs', label: 'Wholesale Private Supplier Cost' },
  { key: 'vendor_quick_sale', label: 'Quick Daily Sale, Udhaar & Expense' },
  { key: 'home_catalog', label: 'Home Seller WhatsApp Catalog' },
  { key: 'service_catalog', label: 'Service Catalog & Base Rates' },
  { key: 'service_jobs', label: 'Service & Repair Job Cards' },
  { key: 'service_quotations', label: 'Service & Repair Quotations' },
  { key: 'restaurant_tables', label: 'Restaurant Tables & Floor Setup' },
  { key: 'restaurant_qr', label: 'Restaurant QR Codes & Printing' },
  { key: 'restaurant_menu', label: 'Restaurant Digital Menu & Modifiers' },
  { key: 'restaurant_orders', label: 'Restaurant Live Orders & Receipts' },
  { key: 'restaurant_kitchen', label: 'Restaurant Kitchen Display (KDS)' },
  { key: 'restaurant_payments', label: 'Restaurant Payments & Refunds' },
  { key: 'restaurant_whatsapp', label: 'Restaurant WhatsApp Alerts' },
  { key: 'restaurant_reports', label: 'Restaurant Sales Reports' },
  { key: 'restaurant_settings', label: 'Restaurant Settings & Tax' },
  { key: 'hs_services', label: 'Home Services Catalog & Pricing' },
  { key: 'hs_bookings', label: 'Home Services Bookings & Workflow' },
  { key: 'hs_calendar', label: 'Home Services Calendar' },
  { key: 'hs_quotations', label: 'Home Services Quotations' },
  { key: 'hs_customers', label: 'Home Services Customer CRM' },
  { key: 'hs_technicians', label: 'Home Services Technicians & Staff' },
  { key: 'hs_areas', label: 'Home Services Coverage Areas' },
  { key: 'hs_reviews', label: 'Home Services Reviews' },
  { key: 'hs_payments', label: 'Home Services Payments & Verification' },
  { key: 'hs_reports', label: 'Home Services Reports & Exports' },
  { key: 'hs_profile', label: 'Home Services Profile & Storefront' },
  { key: 'hs_settings', label: 'Home Services Settings' },
];

export const FALLBACK_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=800&auto=format&fit=crop&q=80';

import { PAKISTAN_CITY_NAMES } from './locations';

export const PAKISTAN_CITIES = PAKISTAN_CITY_NAMES;

export const COURIERS = [
  { id: 'tcs', name: 'TCS Express', trackingUrl: 'https://www.tcsexpress.com/tracking' },
  { id: 'leopards', name: 'Leopards Courier', trackingUrl: 'https://leopardscourier.com/leopards-tracking' },
  { id: 'trax', name: 'Trax Logistics', trackingUrl: 'https://trax.pk/tracking' },
  { id: 'callcourier', name: 'Call Courier', trackingUrl: 'https://callcourier.com.pk/tracking' },
  { id: 'postex', name: 'PostEx', trackingUrl: 'https://postex.pk/tracking' },
  { id: 'mnp', name: 'M&P Courier', trackingUrl: 'https://www.mulphilog.com/tracking' },
];

export function formatPKR(amount: number): string {
  return `Rs. ${Math.round(amount || 0).toLocaleString('en-PK')}`;
}

export function sanitizeShopSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
}

export function isValidShopSlug(slug: string): boolean {
  return (
    /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/.test(slug) &&
    ![
      'admin',
      'super-admin',
      'dashboard',
      'login',
      'merchant',
      'register',
      'api',
      's',
      'shop',
      'gym',
      'clinic',
      'carwash',
      'dealer',
      'barber',
      'dairy',
      'milk',
      'service',
      'services',
      'service-provider',
      'privacy-policy',
      'terms-and-conditions',
      'salesman',
      'sales-manager',
      'referral',
      'r',
    ].includes(slug)
  );
}

export function isValidPakistaniPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s-]/g, '');
  return /^((\+92)|(92)|(0))?3[0-9]{9}$/.test(cleaned);
}

export function getPaymentMethodLabel(
  method?: PaymentMethod | string,
  fulfillmentMethod?: FulfillmentMethod | string
): string {
  switch (method) {
    case 'cod':
      return fulfillmentMethod === 'self_pickup' ? 'Pay at Pickup Counter (Cash)' : 'Cash on Delivery (COD)';
    case 'easypaisa':
      return 'EasyPaisa Mobile Wallet';
    case 'jazzcash':
      return 'JazzCash Mobile Wallet';
    case 'bank_transfer':
      return 'Bank Transfer / IBFT';
    case 'online':
      return 'Online Card Gateway';
    default:
      return String(method || 'COD').toUpperCase();
  }
}

export function getFulfillmentLabel(method?: FulfillmentMethod | string): string {
  return method === 'self_pickup' ? 'Self-Pickup / Store Pickup' : 'Home Delivery (Courier)';
}

export function isSelfPickupEnabled(settings?: Partial<StoreSettings> | null): boolean {
  return Boolean(settings?.selfPickupDetails?.enabled === true);
}

export function isCashOnPickupAllowed(settings?: Partial<StoreSettings> | null): boolean {
  const pickup = settings?.selfPickupDetails;
  if (pickup?.requireAdvancePayment === true) return false;
  if (typeof pickup?.cashOnPickupEnabled === 'boolean') {
    return pickup.cashOnPickupEnabled;
  }
  return settings?.codEnabled !== false;
}

export function derivePickupStatusFromOrderStatus(orderStatus?: OrderStatus | string): PickupStatus {
  switch (orderStatus) {
    case 'Cancelled':
    case 'Returned':
    case 'Refunded':
      return 'Cancelled';
    case 'Collected':
    case 'Completed':
    case 'Delivered':
      return 'Picked Up';
    case 'Ready for Pickup':
      return 'Ready for Pickup';
    case 'Preparing':
    case 'Processing':
      return 'Preparing';
    case 'Pending':
    case 'Confirmed':
    case 'Accepted':
    default:
      return 'New Pickup Order';
  }
}

export function buildPickupQrPayload(orderNumber: string, pickupOtp: string): string {
  const cleanOrd = String(orderNumber || '').trim().toUpperCase();
  const cleanOtp = String(pickupOtp || '').replace(/\D/g, '').slice(0, 6);
  return `SBKHUSH-PICKUP|${cleanOrd}|${cleanOtp}`;
}

export function parsePickupVerificationInput(
  rawInput: string,
  expectedOrderNumber?: string
): { otp: string; orderNumber?: string } {
  const trimmed = String(rawInput || '').trim();
  if (trimmed.startsWith('SBKHUSH-PICKUP|')) {
    const parts = trimmed.split('|');
    const scannedOrder = String(parts[1] || '').trim().toUpperCase();
    const scannedOtp = String(parts[2] || '').replace(/\D/g, '');
    if (
      expectedOrderNumber &&
      scannedOrder &&
      scannedOrder !== expectedOrderNumber.trim().toUpperCase()
    ) {
      throw new Error(
        `Scanned QR belongs to order ${scannedOrder}, not ${expectedOrderNumber}.`
      );
    }
    return { otp: scannedOtp, orderNumber: scannedOrder || undefined };
  }
  return { otp: trimmed.replace(/\D/g, '') };
}

export function validatePickupDateInWindow(
  pickupDate: string,
  advanceDays = 5,
  referenceDate: Date = new Date()
): boolean {
  const clean = String(pickupDate || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return false;
  const options = buildPickupDateOptions(advanceDays, referenceDate);
  return options.some((opt) => opt.date === clean);
}

export function getDefaultPickupSlots(): PickupSlotConfig[] {
  return [
    {
      id: 'slot_morning',
      label: 'Morning (10:00 AM – 1:00 PM)',
      startTime: '10:00',
      endTime: '13:00',
      maxOrdersPerSlot: 10,
      isActive: true,
    },
    {
      id: 'slot_afternoon',
      label: 'Afternoon (2:00 PM – 5:00 PM)',
      startTime: '14:00',
      endTime: '17:00',
      maxOrdersPerSlot: 12,
      isActive: true,
    },
    {
      id: 'slot_evening',
      label: 'Evening (6:00 PM – 9:30 PM)',
      startTime: '18:00',
      endTime: '21:30',
      maxOrdersPerSlot: 12,
      isActive: true,
    },
  ];
}

export function buildPickupSlotKey(date: string, slotId: string): string {
  const safeDate = String(date || '').replace(/[^0-9-]/g, '').slice(0, 10);
  const safeSlot = String(slotId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  return `${safeDate}__${safeSlot}`;
}

export function buildPickupDateOptions(advanceDays = 5, referenceDate: Date = new Date()): { date: string; label: string }[] {
  const daysCount = Math.max(1, Math.min(14, Math.floor(advanceDays) || 5));
  const list: { date: string; label: string }[] = [];
  for (let i = 0; i < daysCount; i++) {
    const d = new Date(referenceDate.getTime() + i * 86400000);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const iso = `${yyyy}-${mm}-${dd}`;
    const dayLabel =
      i === 0
        ? 'Today'
        : i === 1
        ? 'Tomorrow'
        : d.toLocaleDateString('en-PK', { weekday: 'short', month: 'short', day: 'numeric' });
    list.push({ date: iso, label: `${dayLabel} (${dd}/${mm})` });
  }
  return list;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  platformName: 'SB Khush',
  tagline: 'Multi-Tenant Retail & Online Storefront Cloud',
  logoUrl: '',
  websiteUrl: 'https://sbkhush.com',
  announcement: '',
  supportEmail: 'support@sbkhush.com',
  supportPhone: '+92 300 0000000',
  whatsappNumber: '+923000000000',
  seoTitle: 'SB Khush – Business Management & POS Software in Pakistan',
  seoDescription:
    'Manage your business with SB Khush. Create an online store, manage POS billing, inventory, customer Khata, orders and business operations from one platform.',
  ogImageUrl: '',
  canonicalDomain: 'https://sbkhush.com',
  robotsIndexEnabled: true,
  currency: 'PKR',
  currencySymbol: 'Rs.',
  socialLinks: {},
  easypaisaDetails: {
    enabled: true,
    accountTitle: 'SB Khush',
    accountNumber: '',
    instructions: 'Send subscription fee to the configured EasyPaisa wallet and enter your 11-digit TID + receipt screenshot.',
  },
  jazzcashDetails: {
    enabled: true,
    accountTitle: 'SB Khush',
    accountNumber: '',
    instructions: 'Transfer via JazzCash App or *786# and upload your payment receipt screenshot.',
  },
  bankDetails: {
    enabled: true,
    bankName: 'Meezan Bank Limited',
    accountTitle: 'SB Khush Commerce Technologies',
    accountNumber: '',
    iban: '',
  },
  gracePeriodDays: 5,
  freeTrialConfig: {
    enabled: true,
    planId: 'free-trial',
    planName: 'Free Trial',
    durationDays: 14,
    maxProducts: 50,
    maxRecords: 120,
    maxStorageMB: 150,
    maxStaff: 2,
    allowImageUploads: true,
    allowCategoryFeatures: true,
    allowCustomerManagement: true,
    allowBasicReports: true,
    allowPos: true,
    allowCustomBranding: true,
  },
};

export const DEFAULT_FREE_TRIAL_CONFIG = DEFAULT_PLATFORM_SETTINGS.freeTrialConfig!;

export const DEFAULT_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'free-trial',
    name: 'Free Trial',
    slug: 'free-trial',
    description: 'Onboarding trial workspace with dashboard, catalog, orders, customers, images & category tools. Contact us for current trial terms.',
    monthlyPrice: 0,
    yearlyPrice: 0,
    durationDays: 14,
    maxProducts: 50,
    maxRecords: 120,
    maxStorageMB: 150,
    maxStaff: 2,
    features: {
      customBranding: true,
      coupons: true,
      banners: true,
      analytics: true,
      selfPickup: true,
      buyingGuide: false,
      staffAccounts: true,
      customPages: true,
      pos: true,
      barcode: false,
      suppliersPurchases: false,
      khata: true,
      advancedInventory: false,
      advancedReports: false,
      prioritySupport: false,
      gymModule: true,
      clinicModule: true,
      carwashModule: true,
      dealerModule: true,
      barberModule: true,
      milkModule: true,
      wholesaleModule: true,
      serviceJobsModule: true,
      microVendorModule: true,
      homeSellerModule: true,
      restaurantModule: true,
      qrAttendance: true,
      automatedReminders: true,
    },
    isActive: true,
    isPopular: false,
    order: 0,
  },
  {
    id: 'free-starter',
    name: 'Free Plan',
    slug: 'free-starter',
    description: 'Launch a live online storefront or service page with basic starter capacity — free permanently.',
    monthlyPrice: 0,
    yearlyPrice: 0,
    durationDays: 36500,
    maxProducts: 1,
    maxRecords: 15,
    maxStorageMB: 25,
    maxStaff: 1,
    features: {
      customBranding: false,
      coupons: false,
      banners: true,
      analytics: false,
      selfPickup: true,
      buyingGuide: false,
      staffAccounts: false,
      customPages: true,
      pos: false,
      barcode: false,
      suppliersPurchases: false,
      khata: false,
      advancedInventory: false,
      advancedReports: false,
      prioritySupport: false,
      gymModule: true,
      clinicModule: true,
      carwashModule: true,
      dealerModule: true,
      barberModule: true,
      milkModule: true,
      wholesaleModule: true,
      serviceJobsModule: true,
      microVendorModule: true,
      homeSellerModule: true,
      restaurantModule: true,
      qrAttendance: false,
      automatedReminders: false,
    },
    isActive: true,
    isPopular: false,
    order: 1,
  },
  {
    id: 'starter',
    name: 'Starter Plan',
    slug: 'starter',
    description: 'Built for growing retail stores, salons, dairies, gyms, clinics, car washes & showrooms with up to 50 products/records.',
    monthlyPrice: 799,
    yearlyPrice: 7990,
    durationDays: 30,
    maxProducts: 50,
    maxRecords: 120,
    maxStorageMB: 150,
    maxStaff: 2,
    features: {
      customBranding: true,
      coupons: true,
      banners: true,
      analytics: true,
      selfPickup: true,
      buyingGuide: false,
      staffAccounts: true,
      customPages: true,
      pos: false,
      barcode: false,
      suppliersPurchases: false,
      khata: false,
      advancedInventory: false,
      advancedReports: false,
      prioritySupport: false,
      gymModule: true,
      clinicModule: true,
      carwashModule: true,
      dealerModule: true,
      barberModule: true,
      milkModule: true,
      wholesaleModule: true,
      serviceJobsModule: true,
      microVendorModule: true,
      homeSellerModule: true,
      restaurantModule: true,
      qrAttendance: true,
      automatedReminders: false,
    },
    isActive: true,
    isPopular: false,
    order: 2,
  },
  {
    id: 'business',
    name: 'Business Plan',
    slug: 'business',
    description: 'Complete POS billing, QR attendance, automated WhatsApp reminders, Khata & multi-industry operations up to 500 records.',
    monthlyPrice: 1499,
    yearlyPrice: 14990,
    durationDays: 30,
    maxProducts: 500,
    maxRecords: 1000,
    maxStorageMB: 750,
    maxStaff: 4,
    features: {
      customBranding: true,
      coupons: true,
      banners: true,
      analytics: true,
      selfPickup: true,
      buyingGuide: true,
      staffAccounts: true,
      customPages: true,
      pos: true,
      barcode: true,
      suppliersPurchases: true,
      khata: true,
      advancedInventory: true,
      advancedReports: true,
      prioritySupport: false,
      gymModule: true,
      clinicModule: true,
      carwashModule: true,
      dealerModule: true,
      barberModule: true,
      milkModule: true,
      wholesaleModule: true,
      serviceJobsModule: true,
      microVendorModule: true,
      homeSellerModule: true,
      restaurantModule: true,
      qrAttendance: true,
      automatedReminders: true,
    },
    isActive: true,
    isPopular: true,
    order: 3,
  },
  {
    id: 'professional',
    name: 'Professional Plan',
    slug: 'professional',
    description: 'Unlimited active products & vertical records, COGS & P&L analytics, multi-staff RBAC & priority support.',
    monthlyPrice: 2499,
    yearlyPrice: 24990,
    durationDays: 30,
    maxProducts: -1,
    maxRecords: -1,
    maxStorageMB: 3072,
    maxStaff: 15,
    features: {
      customBranding: true,
      coupons: true,
      banners: true,
      analytics: true,
      selfPickup: true,
      buyingGuide: true,
      staffAccounts: true,
      customPages: true,
      pos: true,
      barcode: true,
      suppliersPurchases: true,
      khata: true,
      advancedInventory: true,
      advancedReports: true,
      prioritySupport: true,
      gymModule: true,
      clinicModule: true,
      carwashModule: true,
      dealerModule: true,
      barberModule: true,
      milkModule: true,
      wholesaleModule: true,
      serviceJobsModule: true,
      microVendorModule: true,
      homeSellerModule: true,
      restaurantModule: true,
      qrAttendance: true,
      automatedReminders: true,
    },
    isActive: true,
    isPopular: false,
    order: 4,
  },
];

export const INITIAL_SETTINGS: StoreSettings = {
  siteName: 'SB Khush Store',
  logoUrl: '',
  websiteUrl: '',
  primaryColor: '#065f46',
  accentColor: '#d97706',
  announcement: 'Welcome to our online store — Cash on Delivery, EasyPaisa, JazzCash & Store Pickup available.',
  contactPhone: '',
  whatsappNumber: '',
  contactEmail: 'support@sbkhush.com',
  address: 'Karachi, Pakistan',
  city: 'Karachi',
  businessHours: 'Mon – Sat: 10:00 AM – 10:00 PM',
  seoTitle: '',
  seoDescription: '',
  ogImageUrl: '',
  codEnabled: true,
  shippingFee: 200,
  freeShippingThreshold: 3500,
  currency: 'PKR',
  currencySymbol: 'Rs.',
  aboutUs:
    'Welcome to our store! Browse authentic everyday products with transparent pricing, nationwide delivery across Pakistan, and convenient payment options.',
  bankDetails: {
    enabled: false,
    bankName: '',
    accountTitle: '',
    accountNumber: '',
    iban: '',
  },
  easypaisaDetails: {
    enabled: false,
    accountTitle: '',
    accountNumber: '',
    instructions: 'Open EasyPaisa App -> Send Money -> EasyPaisa Transfer, enter the account number above and paste your 11-digit TID below.',
  },
  jazzcashDetails: {
    enabled: false,
    accountTitle: '',
    accountNumber: '',
    instructions: 'Open JazzCash App or dial *786# -> Send Money -> JazzCash Account, send total amount and enter your TID below.',
  },
  selfPickupDetails: {
    enabled: false,
    title: 'Main Store Pickup Counter',
    address: '',
    city: 'Karachi',
    timings: 'Mon – Sat: 11:00 AM – 9:00 PM',
    contactPhone: '',
    mapUrl: '',
    preparationTime: '30–45 mins',
    requireAdvancePayment: false,
    cashOnPickupEnabled: true,
    advanceDays: 5,
    pickupSlots: getDefaultPickupSlots(),
    instructions: 'Bring your Order Number, registered mobile number, and 6-digit Pickup Verification Code / QR Pass when collecting your parcel.',
  },
  socialLinks: {},
};

