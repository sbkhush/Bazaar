import {
  BusinessType,
  IndustryGroup,
  PlanFeatures,
  StaffPermission,
  StaffRole,
} from '../types';

export type IndustryPublicPrefix =
  | '/s'
  | '/gym'
  | '/clinic'
  | '/carwash'
  | '/dealer'
  | '/barber'
  | '/dairy'
  | '/service'
  | '/r'
  | '/service-provider'
  | '/agency';

export type DashboardLayoutMode =
  | 'standard'
  | 'b2b'
  | 'ultra_simple'
  | 'catalog_whatsapp'
  | 'job_board'
  | 'vertical';

export type OnboardingFieldKey =
  | 'delivery_cod'
  | 'custom_business_label'
  | 'wholesale_moq_terms'
  | 'daily_expense_mode'
  | 'whatsapp_catalog_only'
  | 'service_warranty_tech'
  | 'clinic_disclaimer'
  | 'gym_qr_desk'
  | 'carwash_bays'
  | 'dealer_margin_privacy'
  | 'barber_chair_slots'
  | 'dairy_delivery_shifts'
  | 'restaurant_tables_setup'
  | 'home_services_setup'
  | 'real_estate_setup';

export interface IndustryMetadata {
  id: BusinessType;
  label: string;
  shortLabel: string;
  group: IndustryGroup;
  publicPrefix: IndustryPublicPrefix;
  description: string;
  recordNoun: string;
  recordPluralNoun: string;
  isServiceIndustry: boolean;
  dashboardLayout: DashboardLayoutMode;
  enabledModules: string[];
  defaultQuickActions: string[];
  dashboardMetrics: string[];
  publicStorefrontType: 'retail_catalog' | 'b2b_catalog' | 'whatsapp_catalog' | 'service_booking' | 'vertical_portal' | 'restaurant_menu' | 'property_agency';
  relevantReports: string[];
  onboardingFields: OnboardingFieldKey[];
}

export const ALL_INDUSTRY_META: IndustryMetadata[] = [
  {
    id: 'general_store',
    label: 'General Store / Kiryana',
    shortLabel: 'Kiryana & Grocery',
    group: 'retail',
    publicPrefix: '/s',
    description: 'Groceries, staples, beverages, household items with Piece/KG/Litre units, POS & Khata.',
    recordNoun: 'Product',
    recordPluralNoun: 'Products',
    isServiceIndustry: false,
    dashboardLayout: 'standard',
    enabledModules: ['pos', 'products', 'orders', 'khata', 'inventory', 'suppliers', 'purchases', 'reports'],
    defaultQuickActions: ['pos', 'products', 'orders', 'khata'],
    dashboardMetrics: ['today_sales', 'orders_count', 'low_stock', 'khata_due'],
    publicStorefrontType: 'retail_catalog',
    relevantReports: ['sales', 'profit', 'khata', 'inventory', 'expenses'],
    onboardingFields: ['delivery_cod'],
  },
  {
    id: 'clothing',
    label: 'Clothing & Fashion',
    shortLabel: 'Clothing & Fashion',
    group: 'retail',
    publicPrefix: '/s',
    description: 'Eastern wear, stitched & unstitched suits, footwear, sizes, colors & style variants.',
    recordNoun: 'Product',
    recordPluralNoun: 'Products',
    isServiceIndustry: false,
    dashboardLayout: 'standard',
    enabledModules: ['pos', 'products', 'orders', 'coupons', 'banners', 'inventory', 'reports'],
    defaultQuickActions: ['products', 'orders', 'pos', 'banners'],
    dashboardMetrics: ['today_sales', 'orders_count', 'top_styles', 'low_stock'],
    publicStorefrontType: 'retail_catalog',
    relevantReports: ['sales', 'profit', 'inventory', 'expenses'],
    onboardingFields: ['delivery_cod'],
  },
  {
    id: 'cosmetics',
    label: 'Cosmetics & Beauty Products',
    shortLabel: 'Cosmetics & Beauty',
    group: 'retail',
    publicPrefix: '/s',
    description: 'Skincare, makeup shades, fragrances, hair care & beauty essentials.',
    recordNoun: 'Product',
    recordPluralNoun: 'Products',
    isServiceIndustry: false,
    dashboardLayout: 'standard',
    enabledModules: ['pos', 'products', 'orders', 'coupons', 'banners', 'inventory', 'reports'],
    defaultQuickActions: ['products', 'orders', 'coupons', 'pos'],
    dashboardMetrics: ['today_sales', 'orders_count', 'low_stock', 'customer_repeat'],
    publicStorefrontType: 'retail_catalog',
    relevantReports: ['sales', 'profit', 'inventory', 'expenses'],
    onboardingFields: ['delivery_cod'],
  },
  {
    id: 'electronics',
    label: 'Electronics & Accessories',
    shortLabel: 'Electronics',
    group: 'retail',
    publicPrefix: '/s',
    description: 'Mobiles, laptops, chargers, gadgets, warranty tracking & retail billing.',
    recordNoun: 'Product',
    recordPluralNoun: 'Products',
    isServiceIndustry: false,
    dashboardLayout: 'standard',
    enabledModules: ['pos', 'products', 'orders', 'inventory', 'suppliers', 'purchases', 'reports'],
    defaultQuickActions: ['pos', 'products', 'orders', 'purchases'],
    dashboardMetrics: ['today_sales', 'orders_count', 'inventory_value', 'suppliers_payable'],
    publicStorefrontType: 'retail_catalog',
    relevantReports: ['sales', 'profit', 'inventory', 'purchases'],
    onboardingFields: ['delivery_cod'],
  },
  {
    id: 'pharmacy',
    label: 'Pharmacy',
    shortLabel: 'Pharmacy',
    group: 'retail',
    publicPrefix: '/s',
    description: 'Medicines, wellness items, health supplies, batch/expiry stock & counter POS.',
    recordNoun: 'Product',
    recordPluralNoun: 'Products',
    isServiceIndustry: false,
    dashboardLayout: 'standard',
    enabledModules: ['pos', 'products', 'orders', 'inventory', 'suppliers', 'purchases', 'reports'],
    defaultQuickActions: ['pos', 'products', 'inventory', 'orders'],
    dashboardMetrics: ['today_sales', 'orders_count', 'low_stock', 'suppliers_payable'],
    publicStorefrontType: 'retail_catalog',
    relevantReports: ['sales', 'profit', 'inventory', 'expenses'],
    onboardingFields: ['delivery_cod'],
  },
  {
    id: 'gym',
    label: 'Gym & Fitness Center',
    shortLabel: 'Gym & Fitness',
    group: 'gym',
    publicPrefix: '/gym',
    description: 'Member profiles, membership plans, renewals/freeze, QR check-in, trainers & fee collection.',
    recordNoun: 'Member',
    recordPluralNoun: 'Members',
    isServiceIndustry: true,
    dashboardLayout: 'vertical',
    enabledModules: ['gym_members', 'gym_attendance', 'gym_trainers', 'payments_record', 'industry_reports'],
    defaultQuickActions: ['gym_members', 'gym_attendance', 'payments_record', 'gym_trainers'],
    dashboardMetrics: ['active_members', 'today_attendance', 'monthly_fees', 'pending_dues'],
    publicStorefrontType: 'vertical_portal',
    relevantReports: ['memberships', 'attendance', 'fees'],
    onboardingFields: ['gym_qr_desk'],
  },
  {
    id: 'clinic',
    label: 'Clinic & Medical Center',
    shortLabel: 'Clinic & Medical',
    group: 'clinic',
    publicPrefix: '/clinic',
    description: 'Privacy-first patient profiles, doctor schedules, appointments, administrative visit notes & fee billing.',
    recordNoun: 'Patient / Appointment',
    recordPluralNoun: 'Records',
    isServiceIndustry: true,
    dashboardLayout: 'vertical',
    enabledModules: ['clinic_appointments', 'clinic_patients', 'clinic_doctors', 'payments_record', 'industry_reports'],
    defaultQuickActions: ['clinic_appointments', 'clinic_patients', 'payments_record', 'clinic_doctors'],
    dashboardMetrics: ['today_appointments', 'registered_patients', 'monthly_fees', 'pending_dues'],
    publicStorefrontType: 'vertical_portal',
    relevantReports: ['appointments', 'fees', 'audit'],
    onboardingFields: ['clinic_disclaimer'],
  },
  {
    id: 'carwash',
    label: 'Car Wash & Detailing',
    shortLabel: 'Car Wash & Detailing',
    group: 'carwash',
    publicPrefix: '/carwash',
    description: 'Vehicle registration, wash packages, live service queue & job cards, staff assignment & billing.',
    recordNoun: 'Job / Vehicle',
    recordPluralNoun: 'Jobs & Vehicles',
    isServiceIndustry: true,
    dashboardLayout: 'vertical',
    enabledModules: ['carwash_queue', 'carwash_vehicles', 'carwash_packages', 'payments_record', 'industry_reports'],
    defaultQuickActions: ['carwash_queue', 'carwash_vehicles', 'carwash_packages', 'payments_record'],
    dashboardMetrics: ['today_bookings', 'jobs_in_progress', 'today_revenue', 'pending_payments'],
    publicStorefrontType: 'vertical_portal',
    relevantReports: ['jobs', 'revenue'],
    onboardingFields: ['carwash_bays'],
  },
  {
    id: 'car_dealer',
    label: 'Car Dealer / Used Cars',
    shortLabel: 'Car Showroom',
    group: 'car_dealer',
    publicPrefix: '/dealer',
    description: 'Showroom inventory, private purchase cost & profit tracking, test drives, leads & commission deals.',
    recordNoun: 'Vehicle',
    recordPluralNoun: 'Vehicles',
    isServiceIndustry: true,
    dashboardLayout: 'vertical',
    enabledModules: ['dealer_vehicles', 'dealer_leads', 'dealer_deals', 'payments_record', 'industry_reports'],
    defaultQuickActions: ['dealer_vehicles', 'dealer_leads', 'payments_record', 'industry_reports'],
    dashboardMetrics: ['available_vehicles', 'open_inquiries', 'active_leads', 'deals_closed'],
    publicStorefrontType: 'vertical_portal',
    relevantReports: ['deals', 'profit', 'inventory'],
    onboardingFields: ['dealer_margin_privacy'],
  },
  {
    id: 'barber_shop',
    label: 'Barber Shop / Men\'s Salon',
    shortLabel: 'Barber & Salon',
    group: 'barber',
    publicPrefix: '/barber',
    description: 'Salon services, barber profiles, online & walk-in appointments, customer history & revenue tracking.',
    recordNoun: 'Appointment / Service',
    recordPluralNoun: 'Services & Bookings',
    isServiceIndustry: true,
    dashboardLayout: 'vertical',
    enabledModules: ['barber_appointments', 'barber_services', 'barber_staff', 'barber_customers', 'payments_record', 'industry_reports'],
    defaultQuickActions: ['barber_appointments', 'barber_services', 'barber_staff', 'payments_record'],
    dashboardMetrics: ['today_appointments', 'completed_today', 'monthly_revenue', 'repeat_clients'],
    publicStorefrontType: 'vertical_portal',
    relevantReports: ['appointments', 'revenue'],
    onboardingFields: ['barber_chair_slots'],
  },
  {
    id: 'milk_shop',
    label: 'Milk Shop / Dairy Store',
    shortLabel: 'Dairy & Milk Store',
    group: 'milk_shop',
    publicPrefix: '/dairy',
    description: 'Fresh milk, yogurt, butter & desi ghee catalog, morning/evening deliveries, recurring plans & customer balances.',
    recordNoun: 'Product / Subscription',
    recordPluralNoun: 'Products & Plans',
    isServiceIndustry: false,
    dashboardLayout: 'vertical',
    enabledModules: ['dairy_deliveries', 'dairy_subscriptions', 'dairy_ledger', 'pos', 'products', 'orders', 'reports'],
    defaultQuickActions: ['dairy_deliveries', 'dairy_subscriptions', 'dairy_ledger', 'pos'],
    dashboardMetrics: ['today_litres', 'active_subscriptions', 'outstanding_ledger', 'today_sales'],
    publicStorefrontType: 'retail_catalog',
    relevantReports: ['deliveries', 'sales', 'ledger'],
    onboardingFields: ['dairy_delivery_shifts', 'delivery_cod'],
  },
  {
    id: 'other_retail',
    label: 'Other Business',
    shortLabel: 'General Business',
    group: 'retail',
    publicPrefix: '/s',
    description: 'Flexible configurable Pakistani small & medium business storefront, billing & operations.',
    recordNoun: 'Item',
    recordPluralNoun: 'Items',
    isServiceIndustry: false,
    dashboardLayout: 'standard',
    enabledModules: ['pos', 'products', 'orders', 'customers', 'khata', 'inventory', 'reports'],
    defaultQuickActions: ['products', 'pos', 'orders', 'khata'],
    dashboardMetrics: ['today_sales', 'orders_count', 'customers_count', 'khata_due'],
    publicStorefrontType: 'retail_catalog',
    relevantReports: ['sales', 'profit', 'expenses'],
    onboardingFields: ['custom_business_label', 'delivery_cod'],
  },
  // ====================================================
  // NATIONAL EXPANSION VERTICALS (INDICES 12..18)
  // ====================================================
  {
    id: 'wholesaler',
    label: 'Wholesaler / Mandi & Trade',
    shortLabel: 'Wholesaler (B2B)',
    group: 'wholesale',
    publicPrefix: '/s',
    description: 'Bulk tier pricing, MOQ controls, B2B quotations, bulk orders, retailer credit ledger & private landed cost control.',
    recordNoun: 'SKU / Bulk Order',
    recordPluralNoun: 'Wholesale Records',
    isServiceIndustry: false,
    dashboardLayout: 'b2b',
    enabledModules: ['wholesale_pricing', 'wholesale_quotations', 'wholesale_orders', 'products', 'khata', 'inventory', 'suppliers', 'purchases', 'reports'],
    defaultQuickActions: ['wholesale_quotations', 'wholesale_orders', 'wholesale_pricing', 'khata'],
    dashboardMetrics: ['monthly_b2b_volume', 'open_quotations', 'credit_receivable', 'low_stock'],
    publicStorefrontType: 'b2b_catalog',
    relevantReports: ['wholesale_sales', 'credit_ledger', 'margins', 'inventory'],
    onboardingFields: ['wholesale_moq_terms', 'delivery_cod'],
  },
  {
    id: 'distributor',
    label: 'Distributor & Supply Agency',
    shortLabel: 'Distributor',
    group: 'wholesale',
    publicPrefix: '/s',
    description: 'Multi-tier retailer supply, MOQ rate cards, quotation-to-order dispatch, territory supply ledger & stock tracking.',
    recordNoun: 'SKU / Dispatch',
    recordPluralNoun: 'Distribution Records',
    isServiceIndustry: false,
    dashboardLayout: 'b2b',
    enabledModules: ['wholesale_pricing', 'wholesale_quotations', 'wholesale_orders', 'products', 'khata', 'inventory', 'suppliers', 'purchases', 'reports'],
    defaultQuickActions: ['wholesale_orders', 'wholesale_quotations', 'wholesale_pricing', 'inventory'],
    dashboardMetrics: ['monthly_b2b_volume', 'pending_dispatches', 'credit_receivable', 'low_stock'],
    publicStorefrontType: 'b2b_catalog',
    relevantReports: ['wholesale_sales', 'credit_ledger', 'margins', 'inventory'],
    onboardingFields: ['wholesale_moq_terms', 'delivery_cod'],
  },
  {
    id: 'micro_vendor',
    label: 'Small Vendor / Thelay Walay',
    shortLabel: 'Quick Cash & Udhaar',
    group: 'micro_vendor',
    publicPrefix: '/s',
    description: 'Ultra-simple mobile-first daily sale entry, cash received, udhaar recovery, daily expenses & simple item rates.',
    recordNoun: 'Daily Entry',
    recordPluralNoun: 'Daily Entries',
    isServiceIndustry: false,
    dashboardLayout: 'ultra_simple',
    enabledModules: ['vendor_quick_sale', 'products', 'khata'],
    defaultQuickActions: ['vendor_quick_sale', 'products', 'settings'],
    dashboardMetrics: ['today_sales', 'cash_received', 'udhaar_due', 'today_expense'],
    publicStorefrontType: 'whatsapp_catalog',
    relevantReports: ['daily_summary'],
    onboardingFields: ['daily_expense_mode'],
  },
  {
    id: 'home_seller',
    label: 'Home-Based Seller / Instagram & WhatsApp',
    shortLabel: 'Home Business',
    group: 'home_seller',
    publicPrefix: '/s',
    description: 'Simple product catalog, direct WhatsApp order links, COD/wallet tracking & lightweight delivery/customer status.',
    recordNoun: 'Catalog Item',
    recordPluralNoun: 'Catalog Items',
    isServiceIndustry: false,
    dashboardLayout: 'catalog_whatsapp',
    enabledModules: ['home_catalog', 'products', 'orders', 'customers', 'marketing_qr', 'reports'],
    defaultQuickActions: ['home_catalog', 'products', 'orders', 'marketing_qr'],
    dashboardMetrics: ['today_sales', 'pending_orders', 'catalog_items', 'customers_count'],
    publicStorefrontType: 'whatsapp_catalog',
    relevantReports: ['sales', 'orders'],
    onboardingFields: ['whatsapp_catalog_only', 'delivery_cod'],
  },
  {
    id: 'service_provider',
    label: 'General Service Provider',
    shortLabel: 'Services & Bookings',
    group: 'service_provider',
    publicPrefix: '/service',
    description: 'Service catalog, client quotations, job cards, bookings, technician assignment & billing.',
    recordNoun: 'Job / Booking',
    recordPluralNoun: 'Jobs & Bookings',
    isServiceIndustry: true,
    dashboardLayout: 'job_board',
    enabledModules: ['service_catalog', 'service_quotations', 'service_jobs', 'payments_record', 'industry_reports'],
    defaultQuickActions: ['service_jobs', 'service_quotations', 'service_catalog', 'payments_record'],
    dashboardMetrics: ['open_jobs', 'pending_bookings', 'monthly_revenue', 'pending_dues'],
    publicStorefrontType: 'service_booking',
    relevantReports: ['service_jobs', 'revenue', 'quotations'],
    onboardingFields: ['service_warranty_tech'],
  },
  {
    id: 'repair_service',
    label: 'Repair & Maintenance Center',
    shortLabel: 'Repair Workshop',
    group: 'service_provider',
    publicPrefix: '/service',
    description: 'Appliance, AC, computer & electrical repair job cards, estimates, spare parts cost, technician status & warranties.',
    recordNoun: 'Repair Job',
    recordPluralNoun: 'Repair Jobs',
    isServiceIndustry: true,
    dashboardLayout: 'job_board',
    enabledModules: ['service_catalog', 'service_quotations', 'service_jobs', 'payments_record', 'industry_reports'],
    defaultQuickActions: ['service_jobs', 'service_quotations', 'service_catalog', 'payments_record'],
    dashboardMetrics: ['open_jobs', 'ready_for_delivery', 'monthly_revenue', 'pending_dues'],
    publicStorefrontType: 'service_booking',
    relevantReports: ['service_jobs', 'revenue', 'parts_cost'],
    onboardingFields: ['service_warranty_tech'],
  },
  {
    id: 'mobile_repair',
    label: 'Mobile & Laptop Repair Shop',
    shortLabel: 'Mobile Repair',
    group: 'service_provider',
    publicPrefix: '/service',
    description: 'Device model & IMEI/serial job cards, fault diagnosis, repair quotations, spare parts margin & warranty invoices.',
    recordNoun: 'Repair Ticket',
    recordPluralNoun: 'Repair Tickets',
    isServiceIndustry: true,
    dashboardLayout: 'job_board',
    enabledModules: ['service_catalog', 'service_quotations', 'service_jobs', 'payments_record', 'industry_reports'],
    defaultQuickActions: ['service_jobs', 'service_quotations', 'service_catalog', 'payments_record'],
    dashboardMetrics: ['open_jobs', 'ready_for_delivery', 'monthly_revenue', 'pending_dues'],
    publicStorefrontType: 'service_booking',
    relevantReports: ['service_jobs', 'revenue', 'parts_cost'],
    onboardingFields: ['service_warranty_tech'],
  },
  {
    id: 'restaurant',
    label: 'Restaurant / Cafe & Dine-In',
    shortLabel: 'Restaurant & Cafe',
    group: 'restaurant',
    publicPrefix: '/r',
    description: 'QR table ordering, digital menu with variants & add-ons, live orders, kitchen display (KDS), cash & online payments, and WhatsApp alerts.',
    recordNoun: 'Menu Item / Order',
    recordPluralNoun: 'Menu Items & Orders',
    isServiceIndustry: false,
    dashboardLayout: 'vertical',
    enabledModules: [
      'restaurant_tables',
      'restaurant_qr',
      'restaurant_menu',
      'restaurant_orders',
      'restaurant_kitchen',
      'restaurant_payments',
      'restaurant_whatsapp',
      'restaurant_reports',
      'restaurant_settings',
    ],
    defaultQuickActions: ['restaurant_orders', 'restaurant_kitchen', 'restaurant_tables', 'restaurant_menu'],
    dashboardMetrics: ['today_orders', 'today_revenue', 'active_orders', 'active_tables'],
    publicStorefrontType: 'restaurant_menu',
    relevantReports: ['restaurant_sales', 'best_sellers', 'table_sales', 'payments'],
    onboardingFields: ['restaurant_tables_setup'],
  },
  {
    id: 'home_services',
    label: 'Home & Professional Services',
    shortLabel: 'Services Marketplace',
    group: 'home_services',
    publicPrefix: '/service-provider',
    description: 'On-demand plumbers, electricians, AC/HVAC, cleaning, solar, CCTV, movers, tutors, contractors & custom service providers with national marketplace listing.',
    recordNoun: 'Service / Booking',
    recordPluralNoun: 'Services & Bookings',
    isServiceIndustry: true,
    dashboardLayout: 'vertical',
    enabledModules: [
      'hs_services',
      'hs_bookings',
      'hs_calendar',
      'hs_customers',
      'hs_quotations',
      'hs_technicians',
      'hs_areas',
      'hs_reviews',
      'hs_payments',
      'hs_reports',
      'hs_profile',
      'hs_settings',
    ],
    defaultQuickActions: ['hs_bookings', 'hs_services', 'hs_quotations', 'hs_calendar'],
    dashboardMetrics: ['total_bookings', 'new_requests', 'today_appointments', 'verified_earnings'],
    publicStorefrontType: 'service_booking',
    relevantReports: ['bookings', 'services', 'technicians', 'earnings'],
    onboardingFields: ['home_services_setup'],
  },
  {
    id: 'real_estate',
    label: 'Real Estate & Property Agency',
    shortLabel: 'Real Estate',
    group: 'real_estate',
    publicPrefix: '/agency',
    description: 'Property agencies, brokers & dealers managing houses, plots, flats, commercial rentals, CRM leads, site visits, commissions & public listings.',
    recordNoun: 'Property',
    recordPluralNoun: 'Properties',
    isServiceIndustry: true,
    dashboardLayout: 'vertical',
    enabledModules: [
      're_properties',
      're_leads',
      're_deals',
      're_settings',
    ],
    defaultQuickActions: ['re_properties', 're_leads', 're_deals', 're_settings'],
    dashboardMetrics: ['published_properties', 'pending_approvals', 'active_leads', 'closed_deals'],
    publicStorefrontType: 'property_agency',
    relevantReports: ['listings', 'leads', 'commissions', 'deals'],
    onboardingFields: ['real_estate_setup'],
  },
];

const INDUSTRY_MAP: Record<BusinessType, IndustryMetadata> = ALL_INDUSTRY_META.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<BusinessType, IndustryMetadata>
);

const BUSINESS_TYPE_ALIASES: Record<string, BusinessType> = {
  generalstore: 'general_store',
  'general-store': 'general_store',
  'general store': 'general_store',
  retail: 'general_store',
  shop: 'general_store',
  grocery: 'general_store',
  kirana: 'general_store',
  restaurant_owner: 'restaurant',
  'restaurant-owner': 'restaurant',
  cafe: 'restaurant',
  bakery: 'restaurant',
  food: 'restaurant',
  fast_food: 'restaurant',
  'fast-food': 'restaurant',
  'real-estate': 'real_estate',
  'real estate': 'real_estate',
  realestate: 'real_estate',
  property: 'real_estate',
  property_dealer: 'real_estate',
  'property-dealer': 'real_estate',
  agency: 'real_estate',
  'home-services': 'home_services',
  'home services': 'home_services',
  home_service: 'home_services',
  homeservices: 'home_services',
  'service-provider': 'service_provider',
  'service provider': 'service_provider',
  serviceprovider: 'service_provider',
  repair: 'repair_service',
  'repair-service': 'repair_service',
  service_repair: 'repair_service',
  'service-repair': 'repair_service',
  'mobile-repair': 'mobile_repair',
  milk: 'milk_shop',
  dairy: 'milk_shop',
  'milk-shop': 'milk_shop',
  'dairy-shop': 'milk_shop',
  barber: 'barber_shop',
  salon: 'barber_shop',
  'barber-shop': 'barber_shop',
  car_wash: 'carwash',
  'car-wash': 'carwash',
  'car wash': 'carwash',
  'car-dealer': 'car_dealer',
  'car dealer': 'car_dealer',
  auto_dealer: 'car_dealer',
  pharmacy_store: 'pharmacy',
  medical_store: 'pharmacy',
  chemist: 'pharmacy',
  clinic_medical: 'clinic',
  fitness_gym: 'gym',
  fitness: 'gym',
  'micro-vendor': 'micro_vendor',
  'home-seller': 'home_seller',
  wholesale: 'wholesaler',
  distribution: 'distributor',
  'other-retail': 'other_retail',
};

export function normalizeBusinessType(raw?: string | null): BusinessType | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return null;
  if (trimmed in INDUSTRY_MAP) return trimmed as BusinessType;
  const underscored = trimmed.replace(/[\s-]+/g, '_');
  if (underscored in INDUSTRY_MAP) return underscored as BusinessType;
  if (trimmed in BUSINESS_TYPE_ALIASES) return BUSINESS_TYPE_ALIASES[trimmed];
  if (underscored in BUSINESS_TYPE_ALIASES) return BUSINESS_TYPE_ALIASES[underscored];
  return null;
}

export function isKnownBusinessType(val?: string | null): val is BusinessType {
  return Boolean(val && val in INDUSTRY_MAP);
}

export function tryGetIndustryMeta(
  businessType?: BusinessType | string | null
): IndustryMetadata | null {
  const normalized = normalizeBusinessType(businessType);
  return normalized ? INDUSTRY_MAP[normalized] : null;
}

export function getIndustryMeta(businessType?: BusinessType | string | null): IndustryMetadata {
  return tryGetIndustryMeta(businessType) || INDUSTRY_MAP.general_store;
}

export function getIndustryGroup(businessType?: BusinessType | string | null): IndustryGroup {
  return getIndustryMeta(businessType).group;
}

export function getIndustryPublicPrefix(
  businessType?: BusinessType | string | null
): IndustryPublicPrefix {
  return getIndustryMeta(businessType).publicPrefix;
}

export function buildIndustryPublicPath(
  shopSlug: string,
  businessType?: BusinessType | string | null,
  subpath = ''
): string {
  const cleanSlug = (shopSlug || '').trim().toLowerCase() || 'store';
  const prefix = getIndustryPublicPrefix(businessType);
  const cleanSub = subpath ? (subpath.startsWith('/') ? subpath : `/${subpath}`) : '';
  if (prefix === '/r' && !cleanSub) {
    return `/r/${cleanSlug}/menu`;
  }
  return `${prefix}/${cleanSlug}${cleanSub}`;
}

export function getRequiredPlanFeatureForIndustry(
  businessType?: BusinessType | string | null
): keyof PlanFeatures | null {
  switch (getIndustryGroup(businessType)) {
    case 'gym':
      return 'gymModule';
    case 'clinic':
      return 'clinicModule';
    case 'carwash':
      return 'carwashModule';
    case 'car_dealer':
      return 'dealerModule';
    case 'barber':
      return 'barberModule';
    case 'milk_shop':
      return 'milkModule';
    case 'wholesale':
      return 'wholesaleModule';
    case 'service_provider':
      return 'serviceJobsModule';
    case 'restaurant':
      return 'restaurantModule';
    case 'home_services':
      return 'homeServicesModule';
    case 'real_estate':
      return 'realEstateModule';
    default:
      return null;
  }
}

export function getRoleOptionsForIndustry(
  businessType?: BusinessType | string | null
): { value: Exclude<StaffRole, 'shop_owner'>; label: string; description: string }[] {
  const group = getIndustryGroup(businessType);
  const base: { value: Exclude<StaffRole, 'shop_owner'>; label: string; description: string }[] = [
    { value: 'shop_admin', label: 'Admin', description: 'Full management access across modules & staff' },
    { value: 'manager', label: 'Manager', description: 'Operational supervisor for daily records & payments' },
    { value: 'shop_staff', label: 'Front Desk / Staff', description: 'Assigned day-to-day module permissions' },
  ];
  if (group === 'gym') {
    base.splice(2, 0, {
      value: 'trainer',
      label: 'Trainer / Coach',
      description: 'Manages members, attendance & workout plans',
    });
  } else if (group === 'clinic') {
    base.splice(2, 0, {
      value: 'doctor',
      label: 'Doctor / Practitioner',
      description: 'Appointments, patient profiles & audit-logged visit notes',
    });
  } else if (group === 'car_dealer' || group === 'wholesale') {
    base.splice(2, 0, {
      value: 'salesperson',
      label: group === 'wholesale' ? 'Wholesale Sales Rep' : 'Showroom Salesperson',
      description:
        group === 'wholesale'
          ? 'Prepares quotations, bulk orders & manages buyer credit without seeing supplier cost'
          : 'Handles inquiries, test drives, leads & vehicle deals',
    });
  } else if (group === 'service_provider') {
    base.splice(2, 0, {
      value: 'technician',
      label: 'Repair Technician',
      description: 'Diagnoses devices/appliances, updates repair job cards & logs spare parts',
    });
  } else if (group === 'restaurant') {
    base.splice(
      2,
      0,
      {
        value: 'chef',
        label: 'Chef / Kitchen Staff',
        description: 'Operates Kitchen Display (KDS), updates preparing & ready order statuses',
      },
      {
        value: 'waiter',
        label: 'Waiter / Floor Staff',
        description: 'Monitors live table orders, marks ready dishes served & views table QR codes',
      },
      {
        value: 'cashier',
        label: 'Cashier / Billing',
        description: 'Manages live orders, confirms cash payments, views payment logs & receipts',
      }
    );
  } else if (group === 'home_services') {
    base.splice(2, 0, {
      value: 'technician',
      label: 'Service Technician',
      description: 'Views assigned service bookings, updates job progress & checks schedule calendar',
    });
  } else if (group === 'real_estate') {
    base.splice(2, 0, {
      value: 'salesperson',
      label: 'Property Agent / Broker',
      description: 'Manages assigned listings, leads, site visits, and deal negotiations',
    });
  }
  return base;
}

export function getPermissionsForIndustry(
  businessType?: BusinessType | string | null
): { key: StaffPermission; label: string }[] {
  const group = getIndustryGroup(businessType);

  const sharedTail: { key: StaffPermission; label: string }[] = [
    { key: 'marketing_qr', label: 'QR Marketing & Posters' },
    { key: 'appearance', label: 'Public Page Appearance' },
    { key: 'settings', label: 'Payments, Hours & Settings' },
    { key: 'staff', label: 'Staff & Roles' },
    { key: 'reports', label: 'Reports & Revenue' },
    { key: 'subscription', label: 'Subscription & Billing' },
  ];

  if (group === 'gym') {
    return [
      { key: 'overview', label: 'Gym Overview' },
      { key: 'gym_members', label: 'Members & Membership Plans' },
      { key: 'gym_attendance', label: 'Daily Attendance & QR Check-in' },
      { key: 'gym_trainers', label: 'Trainers & Workout Plans' },
      { key: 'payments_record', label: 'Fee Collection & Pending Payments' },
      ...sharedTail,
    ];
  }

  if (group === 'clinic') {
    return [
      { key: 'overview', label: 'Clinic Overview' },
      { key: 'clinic_appointments', label: 'Appointments & Waiting List' },
      { key: 'clinic_patients', label: 'Patients & Visit History (Audit-Logged)' },
      { key: 'clinic_notes', label: 'Medical Notes & Prescriptions (Restricted)' },
      { key: 'clinic_doctors', label: 'Doctors & Schedules' },
      { key: 'payments_record', label: 'Consultation Fees & Pending Dues' },
      ...sharedTail,
    ];
  }

  if (group === 'carwash') {
    return [
      { key: 'overview', label: 'Car Wash Overview' },
      { key: 'carwash_queue', label: 'Service Queue & Job Cards' },
      { key: 'carwash_vehicles', label: 'Customers & Vehicles' },
      { key: 'carwash_packages', label: 'Wash & Detailing Packages' },
      { key: 'payments_record', label: 'Payments & Pending Bills' },
      ...sharedTail,
    ];
  }

  if (group === 'car_dealer') {
    return [
      { key: 'overview', label: 'Showroom Overview' },
      { key: 'dealer_vehicles', label: 'Vehicle Inventory & Catalog' },
      { key: 'dealer_private_pricing', label: 'Private Purchase Cost & Profit Margin' },
      { key: 'dealer_leads', label: 'Inquiries, Test Drives & Leads' },
      { key: 'dealer_deals', label: 'Deals, Commissions & Sales Record' },
      { key: 'payments_record', label: 'Booking & Delivery Payments' },
      ...sharedTail,
    ];
  }

  if (group === 'barber') {
    return [
      { key: 'overview', label: 'Salon Overview' },
      { key: 'barber_appointments', label: 'Appointments & Walk-In Queue' },
      { key: 'barber_services', label: 'Grooming Services & Pricing' },
      { key: 'barber_staff', label: 'Barbers & Shift Profiles' },
      { key: 'barber_customers', label: 'Customers & Visit History' },
      { key: 'payments_record', label: 'Service Payments & Collection' },
      ...sharedTail,
    ];
  }

  if (group === 'milk_shop') {
    return [
      { key: 'overview', label: 'Dairy Overview' },
      { key: 'dairy_deliveries', label: 'Daily Morning/Evening Deliveries' },
      { key: 'dairy_subscriptions', label: 'Milk Subscriptions & Plans' },
      { key: 'dairy_ledger', label: 'Customer Balance & Payments' },
      { key: 'pos', label: 'Counter POS Billing' },
      { key: 'products', label: 'Dairy Products & Rates' },
      { key: 'categories', label: 'Dairy Categories' },
      { key: 'orders', label: 'Online Storefront Orders' },
      { key: 'inventory', label: 'Milk & Stock Inventory' },
      { key: 'purchases', label: 'Daily Farm Purchases' },
      { key: 'suppliers', label: 'Farm Suppliers' },
      { key: 'customers', label: 'Customers Directory' },
      { key: 'khata', label: 'Customer Khata Ledger' },
      { key: 'payments_record', label: 'Payment Recording' },
      ...sharedTail,
    ];
  }

  if (group === 'wholesale') {
    return [
      { key: 'overview', label: 'Wholesale Overview' },
      { key: 'wholesale_pricing', label: 'Wholesale Price Lists & MOQ Tiers' },
      { key: 'wholesale_quotations', label: 'B2B Quotations' },
      { key: 'wholesale_orders', label: 'Bulk Orders & Credit Ledger' },
      { key: 'wholesale_private_costs', label: 'Private Supplier Cost & Margin' },
      { key: 'products', label: 'Wholesale SKU Catalog' },
      { key: 'categories', label: 'Categories' },
      { key: 'orders', label: 'Online Storefront Orders' },
      { key: 'inventory', label: 'Warehouse Stock' },
      { key: 'purchases', label: 'Supplier Purchases' },
      { key: 'suppliers', label: 'Suppliers & Payables' },
      { key: 'customers', label: 'Retailer / Buyer Accounts' },
      { key: 'khata', label: 'Trade Credit Khata' },
      ...sharedTail,
    ];
  }

  if (group === 'micro_vendor') {
    return [
      { key: 'overview', label: 'Quick Daily Dashboard' },
      { key: 'vendor_quick_sale', label: 'Quick Sale, Cash, Udhaar & Expenses' },
      { key: 'products', label: 'Simple Item Rates' },
      { key: 'khata', label: 'Customer Udhaar List' },
      { key: 'settings', label: 'Shop & Payment Details' },
      { key: 'subscription', label: 'Subscription Plan' },
    ];
  }

  if (group === 'home_seller') {
    return [
      { key: 'overview', label: 'Home Business Overview' },
      { key: 'home_catalog', label: 'WhatsApp Catalog & Direct Links' },
      { key: 'products', label: 'Products & Photos' },
      { key: 'categories', label: 'Categories' },
      { key: 'orders', label: 'Customer Orders & Delivery Status' },
      { key: 'customers', label: 'Customer List' },
      { key: 'khata', label: 'Pending Payments / Udhaar' },
      ...sharedTail,
    ];
  }

  if (group === 'service_provider') {
    return [
      { key: 'overview', label: 'Service Center Overview' },
      { key: 'service_jobs', label: 'Repair & Service Job Cards' },
      { key: 'service_quotations', label: 'Customer Quotations & Estimates' },
      { key: 'service_catalog', label: 'Service Catalog & Base Rates' },
      { key: 'payments_record', label: 'Job Invoices & Payment Collection' },
      ...sharedTail,
    ];
  }

  if (group === 'restaurant') {
    return [
      { key: 'overview', label: 'Restaurant Overview' },
      { key: 'restaurant_tables', label: 'Table Management' },
      { key: 'restaurant_qr', label: 'QR Code Management & Printing' },
      { key: 'restaurant_menu', label: 'Digital Menu, Categories & Modifiers' },
      { key: 'restaurant_orders', label: 'Live Orders & Receipts' },
      { key: 'restaurant_kitchen', label: 'Kitchen Display System (KDS)' },
      { key: 'restaurant_payments', label: 'Cash & Online Payments' },
      { key: 'restaurant_whatsapp', label: 'WhatsApp Notifications' },
      { key: 'restaurant_reports', label: 'Restaurant Reports & Analytics' },
      { key: 'restaurant_settings', label: 'Restaurant Settings & Tax' },
      ...sharedTail,
    ];
  }

  if (group === 'home_services') {
    return [
      { key: 'overview', label: 'Provider Overview' },
      { key: 'hs_services', label: 'Service Catalog & Pricing' },
      { key: 'hs_bookings', label: 'Bookings & Job Workflow' },
      { key: 'hs_calendar', label: 'Booking Calendar' },
      { key: 'hs_customers', label: 'Customer CRM' },
      { key: 'hs_quotations', label: 'Quotations & Estimates' },
      { key: 'hs_technicians', label: 'Technicians & Staff' },
      { key: 'hs_areas', label: 'Service Areas & Coverage' },
      { key: 'hs_reviews', label: 'Customer Reviews' },
      { key: 'hs_payments', label: 'Payments & Manual Proof Verification' },
      { key: 'hs_reports', label: 'Service Reports & Exports' },
      { key: 'hs_profile', label: 'Business Profile & Storefront' },
      { key: 'hs_settings', label: 'Service Settings & Hours' },
      ...sharedTail,
    ];
  }

  if (group === 'real_estate') {
    return [
      { key: 'overview', label: 'Agency Overview' },
      { key: 're_properties', label: 'Property Listings & Media' },
      { key: 're_leads', label: 'CRM Leads & Site Visits' },
      { key: 're_deals', label: 'Deals & Commission Ledger' },
      { key: 're_settings', label: 'Agency Profile & Verification' },
      ...sharedTail,
    ];
  }

  return [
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
    { key: 'marketing_qr', label: 'Shop QR & Marketing' },
    { key: 'appearance', label: 'Storefront Appearance & SEO' },
    { key: 'settings', label: 'Payment, Delivery & Self-Pickup' },
    { key: 'staff', label: 'Staff Management' },
    { key: 'reports', label: 'Reports, Expenses & Profit' },
    { key: 'subscription', label: 'Subscription & Billing' },
  ];
}

export type NavIconKey =
  | 'overview'
  | 'pos'
  | 'products'
  | 'categories'
  | 'orders'
  | 'purchases'
  | 'suppliers'
  | 'customers'
  | 'khata'
  | 'inventory'
  | 'coupons'
  | 'banners'
  | 'marketing'
  | 'appearance'
  | 'settings'
  | 'staff'
  | 'reports'
  | 'subscription'
  | 'profile'
  | 'members'
  | 'attendance'
  | 'trainers'
  | 'appointments'
  | 'patients'
  | 'doctors'
  | 'queue'
  | 'vehicles'
  | 'packages'
  | 'deals'
  | 'payments'
  | 'barber_services'
  | 'milk_deliveries'
  | 'milk_plans'
  | 'wholesale'
  | 'quotations'
  | 'quick_sale'
  | 'service_jobs'
  | 'restaurant_tables'
  | 'restaurant_qr'
  | 'restaurant_menu'
  | 'restaurant_modifiers'
  | 'restaurant_kitchen'
  | 'restaurant_whatsapp'
  | 'hs_calendar'
  | 'hs_areas'
  | 'hs_reviews';

export interface IndustryNavItem {
  to: string;
  label: string;
  labelKey?: string;
  iconKey: NavIconKey;
  perm: StaffPermission;
  feature?: keyof PlanFeatures;
  end?: boolean;
}

export function getSidebarNavForIndustry(
  businessType?: BusinessType | string | null
): IndustryNavItem[] {
  const group = getIndustryGroup(businessType);

  if (group === 'gym') {
    return [
      { to: '/dashboard', label: 'Gym Overview', labelKey: 'nav.gymOverview', iconKey: 'overview', perm: 'overview', end: true },
      { to: '/dashboard/gym/members', label: 'Members & Plans', labelKey: 'nav.gymMembers', iconKey: 'members', perm: 'gym_members' },
      { to: '/dashboard/gym/attendance', label: 'Attendance & QR', labelKey: 'nav.gymAttendance', iconKey: 'attendance', perm: 'gym_attendance' },
      { to: '/dashboard/gym/trainers', label: 'Trainers & Workouts', labelKey: 'nav.gymTrainers', iconKey: 'trainers', perm: 'gym_trainers' },
      { to: '/dashboard/payments', label: 'Fee Collection', labelKey: 'nav.feeCollection', iconKey: 'payments', perm: 'payments_record' },
      { to: '/dashboard/marketing', label: 'Gym QR & Marketing', labelKey: 'nav.marketingQr', iconKey: 'marketing', perm: 'overview' },
      { to: '/dashboard/appearance', label: 'Public Page Setup', labelKey: 'nav.appearance', iconKey: 'appearance', perm: 'appearance' },
      { to: '/dashboard/settings', label: 'Payments & Hours', labelKey: 'nav.settings', iconKey: 'settings', perm: 'settings' },
      { to: '/dashboard/staff', label: 'Staff & Trainers', labelKey: 'nav.staff', iconKey: 'staff', perm: 'staff' },
      { to: '/dashboard/industry-reports', label: 'Gym Reports', labelKey: 'nav.reports', iconKey: 'reports', perm: 'reports' },
      { to: '/dashboard/subscription', label: 'Subscription Plan', labelKey: 'nav.subscription', iconKey: 'subscription', perm: 'subscription' },
      { to: '/dashboard/profile', label: 'Support, Logs & Profile', labelKey: 'nav.profile', iconKey: 'profile', perm: 'overview' },
    ];
  }

  if (group === 'clinic') {
    return [
      { to: '/dashboard', label: 'Clinic Overview', labelKey: 'nav.clinicOverview', iconKey: 'overview', perm: 'overview', end: true },
      { to: '/dashboard/clinic/appointments', label: 'Appointments & Queue', labelKey: 'nav.clinicAppointments', iconKey: 'appointments', perm: 'clinic_appointments' },
      { to: '/dashboard/clinic/patients', label: 'Patients & Visit Notes', labelKey: 'nav.clinicPatients', iconKey: 'patients', perm: 'clinic_patients' },
      { to: '/dashboard/clinic/doctors', label: 'Doctors & Schedules', labelKey: 'nav.clinicDoctors', iconKey: 'doctors', perm: 'clinic_doctors' },
      { to: '/dashboard/payments', label: 'Consultation Fees', labelKey: 'nav.consultationFees', iconKey: 'payments', perm: 'payments_record' },
      { to: '/dashboard/marketing', label: 'Clinic Booking QR', labelKey: 'nav.marketingQr', iconKey: 'marketing', perm: 'overview' },
      { to: '/dashboard/appearance', label: 'Public Page Setup', labelKey: 'nav.appearance', iconKey: 'appearance', perm: 'appearance' },
      { to: '/dashboard/settings', label: 'Payments & Hours', labelKey: 'nav.settings', iconKey: 'settings', perm: 'settings' },
      { to: '/dashboard/staff', label: 'Doctors & Staff Roles', labelKey: 'nav.staff', iconKey: 'staff', perm: 'staff' },
      { to: '/dashboard/industry-reports', label: 'Clinic Reports', labelKey: 'nav.reports', iconKey: 'reports', perm: 'reports' },
      { to: '/dashboard/subscription', label: 'Subscription Plan', labelKey: 'nav.subscription', iconKey: 'subscription', perm: 'subscription' },
      { to: '/dashboard/profile', label: 'Support, Audit & Profile', labelKey: 'nav.profile', iconKey: 'profile', perm: 'overview' },
    ];
  }

  if (group === 'carwash') {
    return [
      { to: '/dashboard', label: 'Car Wash Overview', labelKey: 'nav.carwashOverview', iconKey: 'overview', perm: 'overview', end: true },
      { to: '/dashboard/carwash/queue', label: 'Queue & Job Cards', labelKey: 'nav.carwashQueue', iconKey: 'queue', perm: 'carwash_queue' },
      { to: '/dashboard/carwash/vehicles', label: 'Customers & Vehicles', labelKey: 'nav.carwashVehicles', iconKey: 'vehicles', perm: 'carwash_vehicles' },
      { to: '/dashboard/carwash/packages', label: 'Service Packages', labelKey: 'nav.carwashPackages', iconKey: 'packages', perm: 'carwash_packages' },
      { to: '/dashboard/payments', label: 'Payments & Pending', labelKey: 'nav.payments', iconKey: 'payments', perm: 'payments_record' },
      { to: '/dashboard/marketing', label: 'Station QR & Marketing', labelKey: 'nav.marketingQr', iconKey: 'marketing', perm: 'overview' },
      { to: '/dashboard/appearance', label: 'Public Page Setup', labelKey: 'nav.appearance', iconKey: 'appearance', perm: 'appearance' },
      { to: '/dashboard/settings', label: 'Payments & Hours', labelKey: 'nav.settings', iconKey: 'settings', perm: 'settings' },
      { to: '/dashboard/staff', label: 'Staff & Wash Crew', labelKey: 'nav.staff', iconKey: 'staff', perm: 'staff' },
      { to: '/dashboard/industry-reports', label: 'Car Wash Reports', labelKey: 'nav.reports', iconKey: 'reports', perm: 'reports' },
      { to: '/dashboard/subscription', label: 'Subscription Plan', labelKey: 'nav.subscription', iconKey: 'subscription', perm: 'subscription' },
      { to: '/dashboard/profile', label: 'Support, Logs & Profile', labelKey: 'nav.profile', iconKey: 'profile', perm: 'overview' },
    ];
  }

  if (group === 'car_dealer') {
    return [
      { to: '/dashboard', label: 'Showroom Overview', labelKey: 'nav.dealerOverview', iconKey: 'overview', perm: 'overview', end: true },
      { to: '/dashboard/dealer/inventory', label: 'Vehicle Inventory', labelKey: 'nav.dealerInventory', iconKey: 'vehicles', perm: 'dealer_vehicles' },
      { to: '/dashboard/dealer/leads-deals', label: 'Inquiries, Leads & Deals', labelKey: 'nav.dealerLeadsDeals', iconKey: 'deals', perm: 'dealer_leads' },
      { to: '/dashboard/payments', label: 'Payments & Bookings', labelKey: 'nav.payments', iconKey: 'payments', perm: 'payments_record' },
      { to: '/dashboard/marketing', label: 'Showroom QR & Posters', labelKey: 'nav.marketingQr', iconKey: 'marketing', perm: 'overview' },
      { to: '/dashboard/appearance', label: 'Showroom Appearance', labelKey: 'nav.appearance', iconKey: 'appearance', perm: 'appearance' },
      { to: '/dashboard/settings', label: 'Payments & Hours', labelKey: 'nav.settings', iconKey: 'settings', perm: 'settings' },
      { to: '/dashboard/staff', label: 'Salespersons & Staff', labelKey: 'nav.staff', iconKey: 'staff', perm: 'staff' },
      { to: '/dashboard/industry-reports', label: 'Inventory & P&L Reports', labelKey: 'nav.reports', iconKey: 'reports', perm: 'reports' },
      { to: '/dashboard/subscription', label: 'Subscription Plan', labelKey: 'nav.subscription', iconKey: 'subscription', perm: 'subscription' },
      { to: '/dashboard/profile', label: 'Support, Logs & Profile', labelKey: 'nav.profile', iconKey: 'profile', perm: 'overview' },
    ];
  }

  if (group === 'barber') {
    return [
      { to: '/dashboard', label: 'Salon Overview', labelKey: 'nav.barberOverview', iconKey: 'overview', perm: 'overview', end: true },
      { to: '/dashboard/barber/appointments', label: 'Appointments & Walk-ins', labelKey: 'nav.barberAppointments', iconKey: 'appointments', perm: 'barber_appointments' },
      { to: '/dashboard/barber/services', label: 'Services & Pricing', labelKey: 'nav.barberServices', iconKey: 'barber_services', perm: 'barber_services' },
      { to: '/dashboard/barber/staff', label: 'Barber Profiles', labelKey: 'nav.barberStaff', iconKey: 'trainers', perm: 'barber_staff' },
      { to: '/dashboard/barber/customers', label: 'Customers & History', labelKey: 'nav.customers', iconKey: 'customers', perm: 'barber_customers' },
      { to: '/dashboard/payments', label: 'Payments & Collection', labelKey: 'nav.payments', iconKey: 'payments', perm: 'payments_record' },
      { to: '/dashboard/marketing', label: 'Salon Booking QR', labelKey: 'nav.marketingQr', iconKey: 'marketing', perm: 'overview' },
      { to: '/dashboard/appearance', label: 'Salon Appearance', labelKey: 'nav.appearance', iconKey: 'appearance', perm: 'appearance' },
      { to: '/dashboard/settings', label: 'Hours & Payment Info', labelKey: 'nav.settings', iconKey: 'settings', perm: 'settings' },
      { to: '/dashboard/staff', label: 'Staff & Access', labelKey: 'nav.staff', iconKey: 'staff', perm: 'staff' },
      { to: '/dashboard/industry-reports', label: 'Salon Reports', labelKey: 'nav.reports', iconKey: 'reports', perm: 'reports' },
      { to: '/dashboard/subscription', label: 'Subscription Plan', labelKey: 'nav.subscription', iconKey: 'subscription', perm: 'subscription' },
      { to: '/dashboard/profile', label: 'Support, Logs & Profile', labelKey: 'nav.profile', iconKey: 'profile', perm: 'overview' },
    ];
  }

  if (group === 'milk_shop') {
    return [
      { to: '/dashboard', label: 'Dairy Overview', labelKey: 'nav.dairyOverview', iconKey: 'overview', perm: 'overview', end: true },
      { to: '/dashboard/dairy/deliveries', label: 'Daily Deliveries', labelKey: 'nav.dairyDeliveries', iconKey: 'milk_deliveries', perm: 'dairy_deliveries' },
      { to: '/dashboard/dairy/subscriptions', label: 'Milk Subscriptions', labelKey: 'nav.dairySubscriptions', iconKey: 'milk_plans', perm: 'dairy_subscriptions' },
      { to: '/dashboard/dairy/ledger', label: 'Customer Ledger', labelKey: 'nav.dairyLedger', iconKey: 'khata', perm: 'dairy_ledger' },
      { to: '/dashboard/pos', label: 'Counter POS', labelKey: 'nav.pos', iconKey: 'pos', perm: 'pos', feature: 'pos' },
      { to: '/dashboard/products', label: 'Dairy Products & Rates', labelKey: 'nav.products', iconKey: 'products', perm: 'products' },
      { to: '/dashboard/categories', label: 'Dairy Categories', labelKey: 'nav.categories', iconKey: 'categories', perm: 'categories' },
      { to: '/dashboard/orders', label: 'Online Orders', labelKey: 'nav.orders', iconKey: 'orders', perm: 'orders' },
      { to: '/dashboard/inventory', label: 'Milk Stock & Supply', labelKey: 'nav.inventory', iconKey: 'inventory', perm: 'inventory' },
      { to: '/dashboard/purchases', label: 'Farm Purchases', labelKey: 'nav.purchases', iconKey: 'purchases', perm: 'purchases', feature: 'suppliersPurchases' },
      { to: '/dashboard/suppliers', label: 'Farm Suppliers', labelKey: 'nav.suppliers', iconKey: 'suppliers', perm: 'suppliers', feature: 'suppliersPurchases' },
      { to: '/dashboard/marketing', label: 'Dairy Store QR', labelKey: 'nav.marketingQr', iconKey: 'marketing', perm: 'overview' },
      { to: '/dashboard/appearance', label: 'Dairy Page Setup', labelKey: 'nav.appearance', iconKey: 'appearance', perm: 'appearance' },
      { to: '/dashboard/settings', label: 'Delivery & Payments', labelKey: 'nav.settings', iconKey: 'settings', perm: 'settings' },
      { to: '/dashboard/staff', label: 'Staff & Riders', labelKey: 'nav.staff', iconKey: 'staff', perm: 'staff' },
      { to: '/dashboard/reports', label: 'Sales & Dairy Reports', labelKey: 'nav.reports', iconKey: 'reports', perm: 'reports' },
      { to: '/dashboard/subscription', label: 'Subscription Plan', labelKey: 'nav.subscription', iconKey: 'subscription', perm: 'subscription' },
      { to: '/dashboard/profile', label: 'Support, Logs & Profile', labelKey: 'nav.profile', iconKey: 'profile', perm: 'overview' },
    ];
  }

  if (group === 'wholesale') {
    return [
      { to: '/dashboard', label: 'Wholesale Overview', labelKey: 'nav.wholesaleOverview', iconKey: 'overview', perm: 'overview', end: true },
      { to: '/dashboard/wholesale/pricing', label: 'Bulk Price Lists & MOQ', labelKey: 'nav.wholesalePricing', iconKey: 'wholesale', perm: 'wholesale_pricing' },
      { to: '/dashboard/wholesale/quotations', label: 'B2B Quotations', labelKey: 'nav.wholesaleQuotations', iconKey: 'quotations', perm: 'wholesale_quotations' },
      { to: '/dashboard/wholesale/orders', label: 'Bulk Orders & Credit', labelKey: 'nav.wholesaleOrders', iconKey: 'deals', perm: 'wholesale_orders' },
      { to: '/dashboard/products', label: 'Wholesale Catalog', labelKey: 'nav.products', iconKey: 'products', perm: 'products' },
      { to: '/dashboard/orders', label: 'Storefront Orders', labelKey: 'nav.orders', iconKey: 'orders', perm: 'orders' },
      { to: '/dashboard/inventory', label: 'Warehouse Stock', labelKey: 'nav.inventory', iconKey: 'inventory', perm: 'inventory' },
      { to: '/dashboard/purchases', label: 'Supplier Purchases', labelKey: 'nav.purchases', iconKey: 'purchases', perm: 'purchases', feature: 'suppliersPurchases' },
      { to: '/dashboard/suppliers', label: 'Suppliers & Payables', labelKey: 'nav.suppliers', iconKey: 'suppliers', perm: 'suppliers', feature: 'suppliersPurchases' },
      { to: '/dashboard/khata', label: 'Trade Credit Khata', labelKey: 'nav.khata', iconKey: 'khata', perm: 'khata', feature: 'khata' },
      { to: '/dashboard/customers', label: 'Buyers & Retailers', labelKey: 'nav.customers', iconKey: 'customers', perm: 'customers' },
      { to: '/dashboard/marketing', label: 'Catalog QR & Share', labelKey: 'nav.marketingQr', iconKey: 'marketing', perm: 'overview' },
      { to: '/dashboard/settings', label: 'Payments & Terms', labelKey: 'nav.settings', iconKey: 'settings', perm: 'settings' },
      { to: '/dashboard/staff', label: 'Sales Team & Roles', labelKey: 'nav.staff', iconKey: 'staff', perm: 'staff' },
      { to: '/dashboard/reports', label: 'Trade & Profit Reports', labelKey: 'nav.reports', iconKey: 'reports', perm: 'reports' },
      { to: '/dashboard/subscription', label: 'Subscription Plan', labelKey: 'nav.subscription', iconKey: 'subscription', perm: 'subscription' },
      { to: '/dashboard/profile', label: 'Support & Profile', labelKey: 'nav.profile', iconKey: 'profile', perm: 'overview' },
    ];
  }

  if (group === 'micro_vendor') {
    return [
      { to: '/dashboard', label: 'Aaj Ka Hisab', labelKey: 'nav.quickDailyOverview', iconKey: 'overview', perm: 'overview', end: true },
      { to: '/dashboard/quick-vendor', label: 'Quick Sale & Expense', labelKey: 'nav.quickSale', iconKey: 'quick_sale', perm: 'vendor_quick_sale' },
      { to: '/dashboard/products', label: 'Simple Items & Rates', labelKey: 'nav.simpleItems', iconKey: 'products', perm: 'products' },
      { to: '/dashboard/khata', label: 'Udhaar Khata', labelKey: 'nav.khata', iconKey: 'khata', perm: 'khata' },
      { to: '/dashboard/settings', label: 'Shop & Wallet Info', labelKey: 'nav.settings', iconKey: 'settings', perm: 'settings' },
      { to: '/dashboard/subscription', label: 'Plan', labelKey: 'nav.subscription', iconKey: 'subscription', perm: 'subscription' },
      { to: '/dashboard/profile', label: 'Support & Profile', labelKey: 'nav.profile', iconKey: 'profile', perm: 'overview' },
    ];
  }

  if (group === 'home_seller') {
    return [
      { to: '/dashboard', label: 'Home Business Overview', labelKey: 'nav.homeSellerOverview', iconKey: 'overview', perm: 'overview', end: true },
      { to: '/dashboard/home-seller/catalog', label: 'WhatsApp Catalog & Share', labelKey: 'nav.homeCatalog', iconKey: 'marketing', perm: 'home_catalog' },
      { to: '/dashboard/products', label: 'Products & Photos', labelKey: 'nav.products', iconKey: 'products', perm: 'products' },
      { to: '/dashboard/categories', label: 'Categories', labelKey: 'nav.categories', iconKey: 'categories', perm: 'categories' },
      { to: '/dashboard/orders', label: 'Orders & Delivery', labelKey: 'nav.orders', iconKey: 'orders', perm: 'orders' },
      { to: '/dashboard/customers', label: 'Customers', labelKey: 'nav.customers', iconKey: 'customers', perm: 'customers' },
      { to: '/dashboard/khata', label: 'Udhaar & Pending', labelKey: 'nav.khata', iconKey: 'khata', perm: 'khata' },
      { to: '/dashboard/appearance', label: 'Storefront Setup', labelKey: 'nav.appearance', iconKey: 'appearance', perm: 'appearance' },
      { to: '/dashboard/settings', label: 'COD & Wallet Details', labelKey: 'nav.settings', iconKey: 'settings', perm: 'settings' },
      { to: '/dashboard/reports', label: 'Sales Summary', labelKey: 'nav.reports', iconKey: 'reports', perm: 'reports' },
      { to: '/dashboard/subscription', label: 'Subscription Plan', labelKey: 'nav.subscription', iconKey: 'subscription', perm: 'subscription' },
      { to: '/dashboard/profile', label: 'Support & Profile', labelKey: 'nav.profile', iconKey: 'profile', perm: 'overview' },
    ];
  }

  if (group === 'service_provider') {
    return [
      { to: '/dashboard', label: 'Service Center Overview', labelKey: 'nav.serviceOverview', iconKey: 'overview', perm: 'overview', end: true },
      { to: '/dashboard/service/jobs', label: 'Repair & Service Jobs', labelKey: 'nav.serviceJobs', iconKey: 'service_jobs', perm: 'service_jobs' },
      { to: '/dashboard/service/quotations', label: 'Quotations & Estimates', labelKey: 'nav.serviceQuotations', iconKey: 'quotations', perm: 'service_quotations' },
      { to: '/dashboard/service/catalog', label: 'Service Catalog & Rates', labelKey: 'nav.serviceCatalog', iconKey: 'packages', perm: 'service_catalog' },
      { to: '/dashboard/payments', label: 'Invoices & Collection', labelKey: 'nav.payments', iconKey: 'payments', perm: 'payments_record' },
      { to: '/dashboard/marketing', label: 'Service Booking QR', labelKey: 'nav.marketingQr', iconKey: 'marketing', perm: 'overview' },
      { to: '/dashboard/appearance', label: 'Public Page Setup', labelKey: 'nav.appearance', iconKey: 'appearance', perm: 'appearance' },
      { to: '/dashboard/settings', label: 'Hours & Payment Info', labelKey: 'nav.settings', iconKey: 'settings', perm: 'settings' },
      { to: '/dashboard/staff', label: 'Technicians & Staff', labelKey: 'nav.staff', iconKey: 'staff', perm: 'staff' },
      { to: '/dashboard/industry-reports', label: 'Service Revenue Reports', labelKey: 'nav.reports', iconKey: 'reports', perm: 'reports' },
      { to: '/dashboard/subscription', label: 'Subscription Plan', labelKey: 'nav.subscription', iconKey: 'subscription', perm: 'subscription' },
      { to: '/dashboard/profile', label: 'Support, Logs & Profile', labelKey: 'nav.profile', iconKey: 'profile', perm: 'overview' },
    ];
  }

  if (group === 'restaurant') {
    return [
      { to: '/dashboard', label: 'Restaurant Overview', iconKey: 'overview', perm: 'overview', end: true, feature: 'restaurantModule' },
      { to: '/dashboard/restaurant/pos', label: 'Restaurant POS', iconKey: 'pos', perm: 'restaurant_orders', feature: 'restaurantModule' },
      { to: '/dashboard/restaurant/tables', label: 'Table Management', iconKey: 'restaurant_tables', perm: 'restaurant_tables', feature: 'restaurantModule' },
      { to: '/dashboard/restaurant/qr-codes', label: 'QR Code Management', iconKey: 'restaurant_qr', perm: 'restaurant_qr', feature: 'restaurantModule' },
      { to: '/dashboard/restaurant/menu', label: 'Digital Menu', iconKey: 'restaurant_menu', perm: 'restaurant_menu', feature: 'restaurantModule' },
      { to: '/dashboard/restaurant/categories', label: 'Menu Categories', iconKey: 'categories', perm: 'restaurant_menu', feature: 'restaurantModule' },
      { to: '/dashboard/restaurant/products', label: 'Food Products', iconKey: 'products', perm: 'restaurant_menu', feature: 'restaurantModule' },
      { to: '/dashboard/restaurant/modifiers', label: 'Add-ons & Variants', iconKey: 'restaurant_modifiers', perm: 'restaurant_menu', feature: 'restaurantModule' },
      { to: '/dashboard/restaurant/orders', label: 'Live Orders', iconKey: 'orders', perm: 'restaurant_orders', feature: 'restaurantModule' },
      { to: '/dashboard/restaurant/kitchen', label: 'Kitchen Display', iconKey: 'restaurant_kitchen', perm: 'restaurant_kitchen', feature: 'restaurantModule' },
      { to: '/dashboard/restaurant/payments', label: 'Payments', iconKey: 'payments', perm: 'restaurant_payments', feature: 'restaurantModule' },
      { to: '/dashboard/restaurant/whatsapp', label: 'WhatsApp Settings', iconKey: 'restaurant_whatsapp', perm: 'restaurant_whatsapp', feature: 'restaurantModule' },
      { to: '/dashboard/restaurant/reports', label: 'Restaurant Reports', iconKey: 'reports', perm: 'restaurant_reports', feature: 'restaurantModule' },
      { to: '/dashboard/restaurant/settings', label: 'Restaurant Settings', iconKey: 'settings', perm: 'restaurant_settings', feature: 'restaurantModule' },
      { to: '/dashboard/staff', label: 'Staff & Roles', labelKey: 'nav.staff', iconKey: 'staff', perm: 'staff' },
      { to: '/dashboard/subscription', label: 'Subscription Plan', labelKey: 'nav.subscription', iconKey: 'subscription', perm: 'subscription' },
      { to: '/dashboard/profile', label: 'Support & Profile', labelKey: 'nav.profile', iconKey: 'profile', perm: 'overview' },
    ];
  }

  if (group === 'home_services') {
    return [
      { to: '/dashboard', label: 'Overview', iconKey: 'overview', perm: 'overview', end: true, feature: 'homeServicesModule' },
      { to: '/dashboard/home-services/services', label: 'Services', iconKey: 'packages', perm: 'hs_services', feature: 'homeServicesModule' },
      { to: '/dashboard/home-services/bookings', label: 'Bookings', iconKey: 'appointments', perm: 'hs_bookings', feature: 'homeServicesModule' },
      { to: '/dashboard/home-services/calendar', label: 'Calendar', iconKey: 'hs_calendar', perm: 'hs_calendar', feature: 'homeServicesModule' },
      { to: '/dashboard/home-services/customers', label: 'Customers', iconKey: 'customers', perm: 'hs_customers', feature: 'homeServicesModule' },
      { to: '/dashboard/home-services/quotations', label: 'Quotations', iconKey: 'quotations', perm: 'hs_quotations', feature: 'homeServicesModule' },
      { to: '/dashboard/home-services/technicians', label: 'Technicians / Staff', iconKey: 'trainers', perm: 'hs_technicians', feature: 'homeServicesModule' },
      { to: '/dashboard/home-services/areas', label: 'Service Areas', iconKey: 'hs_areas', perm: 'hs_areas', feature: 'homeServicesModule' },
      { to: '/dashboard/home-services/reviews', label: 'Reviews', iconKey: 'hs_reviews', perm: 'hs_reviews', feature: 'homeServicesModule' },
      { to: '/dashboard/home-services/payments', label: 'Payments', iconKey: 'payments', perm: 'hs_payments', feature: 'homeServicesModule' },
      { to: '/dashboard/home-services/reports', label: 'Reports', iconKey: 'reports', perm: 'hs_reports', feature: 'homeServicesModule' },
      { to: '/dashboard/home-services/profile', label: 'Business Profile', iconKey: 'profile', perm: 'hs_profile', feature: 'homeServicesModule' },
      { to: '/dashboard/home-services/settings', label: 'Settings', iconKey: 'settings', perm: 'hs_settings', feature: 'homeServicesModule' },
      { to: '/dashboard/staff', label: 'Login & Role Access', labelKey: 'nav.staff', iconKey: 'staff', perm: 'staff' },
      { to: '/dashboard/subscription', label: 'Subscription Plan', labelKey: 'nav.subscription', iconKey: 'subscription', perm: 'subscription' },
    ];
  }

  if (group === 'real_estate') {
    return [
      { to: '/dashboard', label: 'Agency Overview', iconKey: 'overview', perm: 'overview', end: true },
      { to: '/dashboard/real-estate/properties', label: 'Properties', iconKey: 'products', perm: 're_properties' },
      { to: '/dashboard/real-estate/leads', label: 'Leads & Site Visits', iconKey: 'customers', perm: 're_leads' },
      { to: '/dashboard/real-estate/deals', label: 'Deals & Commissions', iconKey: 'deals', perm: 're_deals' },
      { to: '/dashboard/real-estate/settings', label: 'Agency Settings', iconKey: 'settings', perm: 're_settings' },
      { to: '/dashboard/staff', label: 'Agents & Staff', labelKey: 'nav.staff', iconKey: 'staff', perm: 'staff' },
      { to: '/dashboard/subscription', label: 'Subscription Plan', labelKey: 'nav.subscription', iconKey: 'subscription', perm: 'subscription' },
      { to: '/dashboard/profile', label: 'Support & Profile', labelKey: 'nav.profile', iconKey: 'profile', perm: 'overview' },
    ];
  }

  return [
    { to: '/dashboard', label: 'Overview', labelKey: 'nav.overview', iconKey: 'overview', perm: 'overview', end: true },
    { to: '/dashboard/pos', label: 'POS & Billing', labelKey: 'nav.pos', iconKey: 'pos', perm: 'pos', feature: 'pos' },
    { to: '/dashboard/products', label: 'Products', labelKey: 'nav.products', iconKey: 'products', perm: 'products' },
    { to: '/dashboard/categories', label: 'Categories', labelKey: 'nav.categories', iconKey: 'categories', perm: 'categories' },
    { to: '/dashboard/orders', label: 'Orders & Invoices', labelKey: 'nav.orders', iconKey: 'orders', perm: 'orders' },
    { to: '/dashboard/purchases', label: 'Purchases', labelKey: 'nav.purchases', iconKey: 'purchases', perm: 'purchases', feature: 'suppliersPurchases' },
    { to: '/dashboard/suppliers', label: 'Suppliers', labelKey: 'nav.suppliers', iconKey: 'suppliers', perm: 'suppliers', feature: 'suppliersPurchases' },
    { to: '/dashboard/customers', label: 'Customers', labelKey: 'nav.customers', iconKey: 'customers', perm: 'customers' },
    { to: '/dashboard/khata', label: 'Customer Khata', labelKey: 'nav.khata', iconKey: 'khata', perm: 'khata', feature: 'khata' },
    { to: '/dashboard/inventory', label: 'Inventory', labelKey: 'nav.inventory', iconKey: 'inventory', perm: 'inventory' },
    { to: '/dashboard/coupons', label: 'Coupons', labelKey: 'nav.coupons', iconKey: 'coupons', perm: 'coupons' },
    { to: '/dashboard/banners', label: 'Banners', labelKey: 'nav.banners', iconKey: 'banners', perm: 'banners' },
    { to: '/dashboard/marketing', label: 'Shop QR & Marketing', labelKey: 'nav.marketingQr', iconKey: 'marketing', perm: 'overview' },
    { to: '/dashboard/appearance', label: 'Appearance & Pages', labelKey: 'nav.appearance', iconKey: 'appearance', perm: 'appearance' },
    { to: '/dashboard/settings', label: 'Payments & Self-Pickup', labelKey: 'nav.settings', iconKey: 'settings', perm: 'settings' },
    { to: '/dashboard/staff', label: 'Staff & Roles', labelKey: 'nav.staff', iconKey: 'staff', perm: 'staff' },
    { to: '/dashboard/reports', label: 'Reports & Profit', labelKey: 'nav.reports', iconKey: 'reports', perm: 'reports' },
    { to: '/dashboard/subscription', label: 'Subscription Plan', labelKey: 'nav.subscription', iconKey: 'subscription', perm: 'subscription' },
    { to: '/dashboard/profile', label: 'Support, Logs & Profile', labelKey: 'nav.profile', iconKey: 'profile', perm: 'overview' },
  ];
}

export function getDefaultPermissionsForRole(
  role: StaffRole,
  businessType?: BusinessType | string | null
): StaffPermission[] {
  const available = getPermissionsForIndustry(businessType).map((p) => p.key);
  if (role === 'shop_owner' || role === 'shop_admin') {
    return available;
  }
  if (role === 'manager') {
    return available.filter(
      (k) => k !== 'subscription' && k !== 'dealer_private_pricing' && k !== 'wholesale_private_costs'
    );
  }
  if (role === 'doctor') {
    return ['overview', 'clinic_appointments', 'clinic_patients', 'clinic_notes', 'clinic_doctors', 'payments_record'];
  }
  if (role === 'trainer') {
    return ['overview', 'gym_members', 'gym_attendance', 'gym_trainers', 'payments_record'];
  }
  if (role === 'salesperson') {
    if (getIndustryGroup(businessType) === 'wholesale') {
      return ['overview', 'wholesale_pricing', 'wholesale_quotations', 'wholesale_orders', 'products', 'customers'];
    }
    return ['overview', 'dealer_vehicles', 'dealer_leads', 'dealer_deals', 'payments_record'];
  }
  if (role === 'technician') {
    if (getIndustryGroup(businessType) === 'home_services') {
      return ['overview', 'hs_bookings', 'hs_calendar', 'hs_services'];
    }
    return ['overview', 'service_jobs', 'service_quotations', 'service_catalog', 'payments_record'];
  }
  if (role === 'chef') {
    return ['overview', 'restaurant_kitchen', 'restaurant_orders'];
  }
  if (role === 'waiter') {
    return ['overview', 'restaurant_orders', 'restaurant_tables', 'restaurant_qr'];
  }
  if (role === 'cashier') {
    return ['overview', 'restaurant_orders', 'restaurant_payments', 'restaurant_reports'];
  }

  const group = getIndustryGroup(businessType);
  if (group === 'gym') return ['overview', 'gym_members', 'gym_attendance', 'payments_record'];
  if (group === 'clinic') return ['overview', 'clinic_appointments', 'clinic_patients', 'payments_record'];
  if (group === 'carwash') return ['overview', 'carwash_queue', 'carwash_vehicles', 'payments_record'];
  if (group === 'car_dealer') return ['overview', 'dealer_vehicles', 'dealer_leads', 'payments_record'];
  if (group === 'barber') return ['overview', 'barber_appointments', 'barber_services', 'barber_customers', 'payments_record'];
  if (group === 'milk_shop') return ['overview', 'dairy_deliveries', 'dairy_subscriptions', 'dairy_ledger', 'orders', 'products'];
  if (group === 'wholesale') return ['overview', 'wholesale_pricing', 'wholesale_quotations', 'wholesale_orders', 'orders'];
  if (group === 'micro_vendor') return ['overview', 'vendor_quick_sale', 'products', 'khata'];
  if (group === 'home_seller') return ['overview', 'home_catalog', 'products', 'orders'];
  if (group === 'service_provider') return ['overview', 'service_jobs', 'service_quotations', 'service_catalog', 'payments_record'];
  if (group === 'restaurant') return ['overview', 'restaurant_orders', 'restaurant_tables', 'restaurant_kitchen'];
  if (group === 'home_services') return ['overview', 'hs_bookings', 'hs_calendar', 'hs_services'];
  if (group === 'real_estate') return ['overview', 're_properties', 're_leads', 're_deals'];
  return ['overview', 'orders', 'products'];
}
