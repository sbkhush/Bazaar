import type {
  HomeServiceBooking,
  HomeServiceCategory,
  HomeServiceManualPaymentAccount,
  HomeServiceMarketplaceSettings,
  HomeServicePayment,
  HomeServiceQuotation,
  HomeServiceReview,
  HomeServiceTechnician,
  HomeServiceTierLimits,
  ServiceBookingStatus,
  ServicePaymentMethod,
  ServicePaymentStatus,
  ServicePricingType,
  ServiceQuotationStatus,
} from '../types/homeServices';

export const HOME_SERVICE_WEEKDAYS = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
] as const;

export const DEFAULT_HOME_SERVICE_CATEGORIES: HomeServiceCategory[] = [
  { id: 'plumber', slug: 'plumber', name: 'Plumbers', nameUr: 'پلمبر', description: 'Pipe repair, bathroom fitting, sinks, water motors & drain cleaning', suggestedServices: ['Pipe leakage repair', 'Bathroom fitting', 'Kitchen sink installation', 'Water motor repair', 'Drain blockage removal'], order: 1, isActive: true },
  { id: 'electrician', slug: 'electrician', name: 'Electricians', nameUr: 'الیکٹریشن', description: 'House wiring, fans, switches, DB panels & UPS setup', suggestedServices: ['Wiring', 'Fan installation', 'Switch replacement', 'DB panel repair', 'UPS installation'], order: 2, isActive: true },
  { id: 'ac-technician', slug: 'ac-technician', name: 'AC Technicians', nameUr: 'اے سی ٹیکنیشن', description: 'Split/inverter AC servicing, installation, gas charging & repair', suggestedServices: ['AC servicing', 'AC installation', 'Gas charging', 'AC repair'], order: 3, isActive: true },
  { id: 'hvac-technician', slug: 'hvac-technician', name: 'HVAC Technicians', nameUr: 'ایچ وی اے سی', description: 'Commercial cooling, ducting, ventilation & chiller maintenance', suggestedServices: ['Central AC service', 'Duct cleaning', 'Chiller diagnostics'], order: 4, isActive: true },
  { id: 'carpenter', slug: 'carpenter', name: 'Carpenters', nameUr: 'بڑھئی', description: 'Doors, locks, cabinets, wardrobes & custom woodwork', suggestedServices: ['Door lock replacement', 'Furniture repair', 'Cabinet installation'], order: 5, isActive: true },
  { id: 'painter', slug: 'painter', name: 'Painters', nameUr: 'پینٹر', description: 'Interior/exterior painting, polish, distemper & wall putty', suggestedServices: ['Room painting', 'Exterior weather shield', 'Door polish'], order: 6, isActive: true },
  { id: 'home-cleaning', slug: 'home-cleaning', name: 'Home Cleaning', nameUr: 'گھر کی صفائی', description: 'Regular home cleaning, kitchen & washroom sanitization', suggestedServices: ['Full house cleaning', 'Kitchen degreasing', 'Sofa cleaning'], order: 7, isActive: true },
  { id: 'deep-cleaning', slug: 'deep-cleaning', name: 'Deep Cleaning', nameUr: 'ڈیپ کلیننگ', description: 'Move-in/out deep cleaning, marble polish, carpet & water tank wash', suggestedServices: ['Water tank cleaning', 'Carpet shampooing', 'Post-renovation cleanup'], order: 8, isActive: true },
  { id: 'pest-control', slug: 'pest-control', name: 'Pest Control', nameUr: 'پیسٹ کنٹرول', description: 'Termite proofing, fumigation, cockroach & bedbug treatments', suggestedServices: ['General fumigation', 'Termite treatment', 'Cockroach gel treatment'], order: 9, isActive: true },
  { id: 'solar-installation', slug: 'solar-installation', name: 'Solar Installation', nameUr: 'سولر انسٹالیشن', description: 'Solar panels, hybrid inverters, net metering & battery backup', suggestedServices: ['Solar panel cleaning', 'Hybrid system installation', 'Inverter troubleshooting'], order: 10, isActive: true },
  { id: 'cctv-installation', slug: 'cctv-installation', name: 'CCTV Installation', nameUr: 'سی سی ٹی وی', description: 'Security cameras, DVR/NVR setup, remote mobile viewing & cabling', suggestedServices: ['CCTV camera installation', 'DVR/NVR setup', 'Camera troubleshooting'], order: 11, isActive: true },
  { id: 'mobile-repair', slug: 'mobile-repair', name: 'Mobile Repair', nameUr: 'موبائل ریپیئر', description: 'Screen replacement, battery swap, charging port & software repair', suggestedServices: ['Screen replacement', 'Battery replacement', 'Charging jack repair'], order: 12, isActive: true },
  { id: 'electronics-repair', slug: 'electronics-repair', name: 'Electronics Repair', nameUr: 'الیکٹرانکس ریپیئر', description: 'LED TVs, laptops, audio systems, stabilizers & circuit repair', suggestedServices: ['LED TV repair', 'Laptop servicing', 'Stabilizer repair'], order: 13, isActive: true },
  { id: 'fridge-washing-machine', slug: 'fridge-washing-machine', name: 'Refrigerator & Washing Machine', nameUr: 'فریج اور واشنگ مشین', description: 'Fridge gas refill, compressor & automatic washing machine repair', suggestedServices: ['Fridge gas refill', 'Compressor replacement', 'Washing machine drum repair'], order: 14, isActive: true },
  { id: 'mechanic', slug: 'mechanic', name: 'Mechanics', nameUr: 'مکینک', description: 'Car/bike tune-up, doorstep battery jumpstart, brakes & diagnostics', suggestedServices: ['Doorstep tune-up', 'Oil change', 'Battery replacement'], order: 15, isActive: true },
  { id: 'appliance-repair', slug: 'appliance-repair', name: 'Home Appliance Repair', nameUr: 'اپلائنس ریپیئر', description: 'Microwaves, geysers, dispensers, ovens & kitchen hoods', suggestedServices: ['Geyser service', 'Microwave repair', 'Kitchen hood cleaning'], order: 16, isActive: true },
  { id: 'internet-networking', slug: 'internet-networking', name: 'Internet & Networking', nameUr: 'انٹرنیٹ نیٹ ورکنگ', description: 'Wi-Fi routers, mesh setup, LAN cabling & office firewall support', suggestedServices: ['Wi-Fi router setup', 'Mesh extender install', 'LAN cabling'], order: 17, isActive: true },
  { id: 'movers-packers', slug: 'movers-packers', name: 'Movers & Packers', nameUr: 'موورز اینڈ پیکرز', description: 'Home/office shifting, bubble packing, loading & interstate transport', suggestedServices: ['Apartment shifting', 'Office relocation', 'Furniture packing'], order: 18, isActive: true },
  { id: 'gardener', slug: 'gardener', name: 'Gardeners', nameUr: 'مالی', description: 'Lawn mowing, landscaping, tree trimming & seasonal plant care', suggestedServices: ['Lawn mowing', 'Garden landscaping', 'Plant maintenance'], order: 19, isActive: true },
  { id: 'tutors-academies', slug: 'tutors-academies', name: 'Tutors & Academies', nameUr: 'ٹیوٹر اور اکیڈمی', description: 'Home tutors, Quran teachers, O/A Level, matric & test prep', suggestedServices: ['Home tutoring', 'O/A Level coaching', 'Quran teaching'], order: 20, isActive: true },
  { id: 'photographer', slug: 'photographer', name: 'Photographers', nameUr: 'فوٹوگرافر', description: 'Events, weddings, product shoots, portraits & drone videography', suggestedServices: ['Event photography', 'Product shoot', 'Portrait session'], order: 21, isActive: true },
  { id: 'tailor', slug: 'tailor', name: 'Tailors', nameUr: 'درزی', description: 'Gents & ladies stitching, alterations, bridal & custom fittings', suggestedServices: ['Shalwar kameez stitching', 'Suit alteration', 'Ladies stitching'], order: 22, isActive: true },
  { id: 'construction-renovation', slug: 'construction-renovation', name: 'Construction & Renovation', nameUr: 'تعمیر و مرمت', description: 'Masonry, tiling, false ceiling, waterproofing & turnkey renovation', suggestedServices: ['Tile fixing', 'Roof waterproofing', 'False ceiling work'], order: 23, isActive: true },
  { id: 'interior-designer', slug: 'interior-designer', name: 'Interior Designers', nameUr: 'انٹیرئیر ڈیزائنر', description: '3D space planning, modular kitchens, lighting & decor execution', suggestedServices: ['3D interior concept', 'Modular kitchen design', 'Home makeover'], order: 24, isActive: true },
  { id: 'other-services', slug: 'other-services', name: 'Other Custom Services', nameUr: 'دیگر خدمات', description: 'Specialized local and professional services across Pakistan', suggestedServices: ['Custom service visit', 'Inspection & estimate'], order: 25, isActive: true },
];

export const DEFAULT_HOME_SERVICE_MARKETPLACE_SETTINGS: HomeServiceMarketplaceSettings = {
  id: 'global',
  enabled: true,
  requireVerificationForPublic: false,
  allowGuestBookings: true,
  featuredProviderIds: [],
  defaultLimits: {
    free: {
      maxServices: 5,
      maxTechnicians: 1,
      maxBookingsPerMonth: 40,
      maxServiceAreas: 3,
      quotationsEnabled: true,
      calendarEnabled: true,
      advancedReportsEnabled: false,
      customBrandingEnabled: false,
    },
    basic: {
      maxServices: 25,
      maxTechnicians: 3,
      maxBookingsPerMonth: 250,
      maxServiceAreas: 10,
      quotationsEnabled: true,
      calendarEnabled: true,
      advancedReportsEnabled: false,
      customBrandingEnabled: true,
    },
    professional: {
      maxServices: 100,
      maxTechnicians: 15,
      maxBookingsPerMonth: -1,
      maxServiceAreas: 30,
      quotationsEnabled: true,
      calendarEnabled: true,
      advancedReportsEnabled: true,
      customBrandingEnabled: true,
    },
    business: {
      maxServices: -1,
      maxTechnicians: -1,
      maxBookingsPerMonth: -1,
      maxServiceAreas: -1,
      quotationsEnabled: true,
      calendarEnabled: true,
      advancedReportsEnabled: true,
      customBrandingEnabled: true,
    },
  },
};

export const SERVICE_BOOKING_STATUS_LABELS: Record<ServiceBookingStatus, string> = {
  new_request: 'New Request',
  accepted: 'Accepted',
  technician_assigned: 'Technician Assigned',
  scheduled: 'Scheduled',
  in_progress: 'In Progress',
  completed: 'Completed',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  rescheduled: 'Rescheduled',
};

export const SERVICE_BOOKING_TRANSITIONS: Record<ServiceBookingStatus, ServiceBookingStatus[]> = {
  new_request: ['accepted', 'technician_assigned', 'scheduled', 'rescheduled', 'rejected', 'cancelled'],
  accepted: ['technician_assigned', 'scheduled', 'in_progress', 'rescheduled', 'cancelled'],
  technician_assigned: ['scheduled', 'in_progress', 'rescheduled', 'cancelled'],
  scheduled: ['in_progress', 'rescheduled', 'cancelled', 'technician_assigned'],
  rescheduled: ['accepted', 'technician_assigned', 'scheduled', 'in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled', 'rescheduled'],
  completed: [],
  rejected: [],
  cancelled: [],
};

export function canTransitionServiceBookingStatus(
  from: ServiceBookingStatus,
  to: ServiceBookingStatus
): boolean {
  if (from === to) return true;
  return (SERVICE_BOOKING_TRANSITIONS[from] || []).includes(to);
}

export const SERVICE_QUOTATION_STATUS_LABELS: Record<ServiceQuotationStatus, string> = {
  pending: 'Pending',
  sent: 'Sent',
  accepted: 'Accepted',
  rejected: 'Rejected',
  expired: 'Expired',
};

export const SERVICE_PAYMENT_STATUS_LABELS: Record<ServicePaymentStatus, string> = {
  unpaid: 'Unpaid',
  pending_verification: 'Pending Verification',
  partially_paid: 'Partially Paid',
  paid: 'Paid',
  refunded: 'Refunded',
  rejected: 'Rejected',
};

export const SERVICE_PAYMENT_METHOD_LABELS: Record<ServicePaymentMethod, string> = {
  cash: 'Cash',
  bank_transfer: 'Bank Transfer',
  jazzcash: 'JazzCash',
  easypaisa: 'Easypaisa',
  other_manual: 'Other / Manual Payment',
};

export const SERVICE_PRICING_TYPE_LABELS: Record<ServicePricingType, string> = {
  starting: 'Starting from',
  fixed: 'Fixed price',
  hourly: 'Per hour',
  per_visit: 'Per visit',
  quotation: 'Price on quotation',
};

export const MANUAL_SERVICE_PAYMENT_METHODS: Array<Exclude<ServicePaymentMethod, 'cash'>> = [
  'jazzcash',
  'easypaisa',
  'bank_transfer',
  'other_manual',
];

export const DEFAULT_SERVICE_PAYMENT_TEMPLATES: Record<
  Exclude<ServicePaymentMethod, 'cash'>,
  Omit<HomeServiceManualPaymentAccount, 'updatedAt'>
> = {
  jazzcash: {
    id: 'jazzcash',
    method: 'jazzcash',
    label: 'JazzCash',
    enabled: false,
    accountTitle: '',
    accountNumber: '',
    instructions: 'Send payment via JazzCash and upload screenshot with Transaction ID.',
  },
  easypaisa: {
    id: 'easypaisa',
    method: 'easypaisa',
    label: 'Easypaisa',
    enabled: false,
    accountTitle: '',
    accountNumber: '',
    instructions: 'Send payment via Easypaisa and upload screenshot with Transaction ID.',
  },
  bank_transfer: {
    id: 'bank_transfer',
    method: 'bank_transfer',
    label: 'Bank Transfer',
    enabled: false,
    accountTitle: '',
    accountNumber: '',
    iban: '',
    bankName: '',
    instructions: 'Transfer via Raast / IBFT / Mobile Banking and upload transfer receipt.',
  },
  other_manual: {
    id: 'other_manual',
    method: 'other_manual',
    label: 'Other Manual Payment',
    enabled: false,
    accountTitle: '',
    accountNumber: '',
    instructions: 'Follow provider instructions and share payment reference.',
  },
};

export function sanitizeServiceText(raw: unknown, maxLen = 500): string {
  return String(raw ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function slugifyServiceValue(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function formatServicePriceDisplay(pricingType: ServicePricingType, price: number): string {
  const clean = Math.max(0, Math.round(Number(price) || 0));
  if (pricingType === 'quotation' || (clean === 0 && pricingType !== 'fixed')) {
    return 'Price on quotation';
  }
  const formatted = `Rs. ${clean.toLocaleString('en-PK')}`;
  switch (pricingType) {
    case 'starting':
      return `From ${formatted}`;
    case 'hourly':
      return `${formatted}/hr`;
    case 'per_visit':
      return `${formatted}/visit`;
    case 'fixed':
    default:
      return formatted;
  }
}

export function roundServicePkr(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value);
}

export function calculateQuotationTotal(params: {
  estimatedPrice: number;
  laborCharges: number;
  materialCharges: number;
  additionalCharges: number;
}): number {
  return roundServicePkr(
    Math.max(0, Number(params.estimatedPrice) || 0) +
      Math.max(0, Number(params.laborCharges) || 0) +
      Math.max(0, Number(params.materialCharges) || 0) +
      Math.max(0, Number(params.additionalCharges) || 0)
  );
}

export function normalizePakistanPhone(raw?: string): string {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('92') && digits.length >= 12) return digits;
  if (digits.startsWith('0') && digits.length === 11) return `92${digits.slice(1)}`;
  if (digits.startsWith('3') && digits.length === 10) return `92${digits}`;
  return digits;
}

export function isValidPakistanMobile(raw?: string): boolean {
  const norm = normalizePakistanPhone(raw);
  return /^923[0-9]{9}$/.test(norm);
}

export function buildProviderWhatsAppUrl(phone: string | undefined, message: string): string {
  const clean = normalizePakistanPhone(phone);
  if (!clean) return '';
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function generateServiceBookingNumber(prefix = 'SRV'): string {
  const now = new Date();
  const yymmdd = `${String(now.getUTCFullYear()).slice(-2)}${String(now.getUTCMonth() + 1).padStart(
    2,
    '0'
  )}${String(now.getUTCDate()).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${yymmdd}-${rand}`;
}

export function generateQuotationNumber(): string {
  const now = new Date();
  const yymmdd = `${String(now.getUTCFullYear()).slice(-2)}${String(now.getUTCMonth() + 1).padStart(
    2,
    '0'
  )}${String(now.getUTCDate()).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `QT-${yymmdd}-${rand}`;
}

export function isConfiguredServicePaymentAccount(
  account?: Partial<HomeServiceManualPaymentAccount> | null
): account is HomeServiceManualPaymentAccount {
  if (!account || !account.enabled || !account.method) return false;
  if (!sanitizeServiceText(account.accountTitle, 120)) return false;
  if (!sanitizeServiceText(account.accountNumber, 64) && !sanitizeServiceText(account.iban, 64)) {
    return false;
  }
  if (account.method === 'bank_transfer' && !sanitizeServiceText(account.bankName, 100)) {
    return false;
  }
  return true;
}

export function getActiveServicePaymentAccounts(
  map?: Partial<Record<Exclude<ServicePaymentMethod, 'cash'>, HomeServiceManualPaymentAccount>>
): HomeServiceManualPaymentAccount[] {
  if (!map) return [];
  const active: HomeServiceManualPaymentAccount[] = [];
  for (const key of MANUAL_SERVICE_PAYMENT_METHODS) {
    const raw = map[key];
    if (raw && isConfiguredServicePaymentAccount({ ...raw, id: key, method: key })) {
      active.push({
        ...DEFAULT_SERVICE_PAYMENT_TEMPLATES[key],
        ...raw,
        id: key,
        method: key,
      });
    }
  }
  return active;
}

/**
 * Parses "YYYY-MM-DD" + "HH:mm" into minutes since epoch UTC (pure comparison key for conflict detection).
 */
export function parseSlotToMinutes(dateStr: string, timeStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const tMatch = /^(\d{1,2}):(\d{2})/.exec(String(timeStr || '').trim());
  if (!tMatch) return null;
  const hh = Number(tMatch[1]);
  const mm = Number(tMatch[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d, hh, mm) / 60_000);
}

const ACTIVE_CALENDAR_STATUSES = new Set<ServiceBookingStatus>([
  'new_request',
  'accepted',
  'technician_assigned',
  'scheduled',
  'rescheduled',
  'in_progress',
]);

/**
 * Checks whether assigning a technician to [date, time, durationMinutes] overlaps another active booking.
 */
export function findTechnicianScheduleConflict(params: {
  bookings: HomeServiceBooking[];
  technicianId: string;
  date: string;
  time: string;
  durationMinutes: number;
  excludeBookingId?: string;
}): HomeServiceBooking | null {
  const { bookings, technicianId, date, time, durationMinutes, excludeBookingId } = params;
  if (!technicianId) return null;
  const start = parseSlotToMinutes(date, time);
  if (start === null) return null;
  const dur = Math.max(15, Number(durationMinutes) || 60);
  const end = start + dur;

  for (const b of bookings) {
    if (b.id === excludeBookingId) continue;
    if (b.assignedTechnicianId !== technicianId) continue;
    if (!ACTIVE_CALENDAR_STATUSES.has(b.status)) continue;
    if (b.preferredDate !== date) continue;
    const bStart = parseSlotToMinutes(b.preferredDate, b.preferredTime);
    if (bStart === null) continue;
    const bEnd = bStart + Math.max(15, Number(b.durationMinutes) || 60);
    if (start < bEnd && bStart < end) {
      return b;
    }
  }
  return null;
}

export function resolveProviderTierLimits(params: {
  planSlug?: string | null;
  adminConfig?: Partial<HomeServiceTierLimits> | null;
  marketplaceSettings?: HomeServiceMarketplaceSettings | null;
}): HomeServiceTierLimits {
  const defaults =
    params.marketplaceSettings?.defaultLimits ||
    DEFAULT_HOME_SERVICE_MARKETPLACE_SETTINGS.defaultLimits;
  const slug = String(params.planSlug || '').toLowerCase();
  let tier = defaults.free;
  if (slug.includes('business') || slug.includes('enterprise')) tier = defaults.business;
  else if (slug.includes('pro')) tier = defaults.professional;
  else if (slug.includes('basic') || slug.includes('starter')) tier = defaults.basic;

  return {
    maxServices: params.adminConfig?.maxServices ?? tier.maxServices,
    maxTechnicians: params.adminConfig?.maxTechnicians ?? tier.maxTechnicians,
    maxBookingsPerMonth: params.adminConfig?.maxBookingsPerMonth ?? tier.maxBookingsPerMonth,
    maxServiceAreas: params.adminConfig?.maxServiceAreas ?? tier.maxServiceAreas,
    quotationsEnabled: params.adminConfig?.quotationsEnabled ?? tier.quotationsEnabled,
    calendarEnabled: params.adminConfig?.calendarEnabled ?? tier.calendarEnabled,
    advancedReportsEnabled:
      params.adminConfig?.advancedReportsEnabled ?? tier.advancedReportsEnabled,
    customBrandingEnabled:
      params.adminConfig?.customBrandingEnabled ?? tier.customBrandingEnabled,
  };
}

export interface HomeServiceReportMetrics {
  totalBookings: number;
  newRequestsCount: number;
  acceptedCount: number;
  todayAppointmentsCount: number;
  inProgressCount: number;
  completedCount: number;
  cancelledCount: number;
  rejectedCount: number;
  pendingQuotationsCount: number;
  totalRecordedEarnings: number;
  verifiedReceivedPayments: number;
  pendingVerificationAmount: number;
  pendingVerificationCount: number;
  rejectedPaymentsAmount: number;
  refundedAmount: number;
  cashReceivedAmount: number;
  manualTransferReceivedAmount: number;
  averageRating: number;
  reviewsCount: number;
  activeTechniciansCount: number;
  serviceBreakdown: Array<{ serviceTitle: string; bookings: number; revenue: number }>;
  technicianPerformance: Array<{
    technicianId: string;
    name: string;
    assigned: number;
    completed: number;
    revenue: number;
  }>;
  monthlySeries: Array<{ month: string; bookings: number; verifiedRevenue: number }>;
}

export function computeHomeServiceMetrics(params: {
  bookings: HomeServiceBooking[];
  quotations: HomeServiceQuotation[];
  payments: HomeServicePayment[];
  reviews: HomeServiceReview[];
  technicians: HomeServiceTechnician[];
  todayDateKey?: string;
}): HomeServiceReportMetrics {
  const todayKey = params.todayDateKey || new Date().toISOString().slice(0, 10);

  let newRequestsCount = 0;
  let acceptedCount = 0;
  let todayAppointmentsCount = 0;
  let inProgressCount = 0;
  let completedCount = 0;
  let cancelledCount = 0;
  let rejectedCount = 0;
  let totalRecordedEarnings = 0;

  const serviceMap = new Map<string, { serviceTitle: string; bookings: number; revenue: number }>();
  const techMap = new Map<
    string,
    { technicianId: string; name: string; assigned: number; completed: number; revenue: number }
  >();
  const monthMap = new Map<string, { month: string; bookings: number; verifiedRevenue: number }>();

  for (const b of params.bookings) {
    if (b.status === 'new_request') newRequestsCount += 1;
    if (b.status === 'accepted' || b.status === 'technician_assigned' || b.status === 'scheduled') {
      acceptedCount += 1;
    }
    if (b.status === 'in_progress') inProgressCount += 1;
    if (b.status === 'completed') completedCount += 1;
    if (b.status === 'cancelled') cancelledCount += 1;
    if (b.status === 'rejected') rejectedCount += 1;
    if (
      b.preferredDate === todayKey &&
      b.status !== 'cancelled' &&
      b.status !== 'rejected'
    ) {
      todayAppointmentsCount += 1;
    }

    const amount = Math.max(0, Number(b.finalAmount || b.estimatedPrice || 0));
    if (b.status === 'completed') {
      totalRecordedEarnings = roundServicePkr(totalRecordedEarnings + amount);
    }

    const svcKey = b.serviceTitle || 'Custom Service';
    const svc = serviceMap.get(svcKey) || { serviceTitle: svcKey, bookings: 0, revenue: 0 };
    svc.bookings += 1;
    if (b.status === 'completed') svc.revenue = roundServicePkr(svc.revenue + amount);
    serviceMap.set(svcKey, svc);

    if (b.assignedTechnicianId) {
      const t = techMap.get(b.assignedTechnicianId) || {
        technicianId: b.assignedTechnicianId,
        name: b.assignedTechnicianName || 'Technician',
        assigned: 0,
        completed: 0,
        revenue: 0,
      };
      t.assigned += 1;
      if (b.status === 'completed') {
        t.completed += 1;
        t.revenue = roundServicePkr(t.revenue + amount);
      }
      techMap.set(b.assignedTechnicianId, t);
    }

    const monthKey = String(b.preferredDate || b.createdAt || '').slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(monthKey)) {
      const m = monthMap.get(monthKey) || { month: monthKey, bookings: 0, verifiedRevenue: 0 };
      m.bookings += 1;
      monthMap.set(monthKey, m);
    }
  }

  let verifiedReceivedPayments = 0;
  let pendingVerificationAmount = 0;
  let pendingVerificationCount = 0;
  let rejectedPaymentsAmount = 0;
  let refundedAmount = 0;
  let cashReceivedAmount = 0;
  let manualTransferReceivedAmount = 0;

  for (const p of params.payments) {
    const amt = Math.max(0, Number(p.amount) || 0);
    if (p.status === 'paid' || p.status === 'partially_paid') {
      verifiedReceivedPayments = roundServicePkr(verifiedReceivedPayments + amt);
      if (p.method === 'cash') {
        cashReceivedAmount = roundServicePkr(cashReceivedAmount + amt);
      } else {
        manualTransferReceivedAmount = roundServicePkr(manualTransferReceivedAmount + amt);
      }
      const mKey = String(p.verifiedAt || p.createdAt || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(mKey)) {
        const m = monthMap.get(mKey) || { month: mKey, bookings: 0, verifiedRevenue: 0 };
        m.verifiedRevenue = roundServicePkr(m.verifiedRevenue + amt);
        monthMap.set(mKey, m);
      }
    } else if (p.status === 'pending_verification') {
      pendingVerificationAmount = roundServicePkr(pendingVerificationAmount + amt);
      pendingVerificationCount += 1;
    } else if (p.status === 'rejected') {
      rejectedPaymentsAmount = roundServicePkr(rejectedPaymentsAmount + amt);
    } else if (p.status === 'refunded') {
      refundedAmount = roundServicePkr(refundedAmount + amt);
    }
  }

  const pendingQuotationsCount = params.quotations.filter(
    (q) => q.status === 'pending' || q.status === 'sent'
  ).length;

  const visibleReviews = params.reviews.filter((r) => !r.isHidden);
  const averageRating =
    visibleReviews.length > 0
      ? Number(
          (
            visibleReviews.reduce((s, r) => s + Math.min(5, Math.max(1, Number(r.rating) || 0)), 0) /
            visibleReviews.length
          ).toFixed(1)
        )
      : 0;

  const activeTechniciansCount = params.technicians.filter((t) => t.isActive).length;

  return {
    totalBookings: params.bookings.length,
    newRequestsCount,
    acceptedCount,
    todayAppointmentsCount,
    inProgressCount,
    completedCount,
    cancelledCount,
    rejectedCount,
    pendingQuotationsCount,
    totalRecordedEarnings,
    verifiedReceivedPayments,
    pendingVerificationAmount,
    pendingVerificationCount,
    rejectedPaymentsAmount,
    refundedAmount,
    cashReceivedAmount,
    manualTransferReceivedAmount,
    averageRating,
    reviewsCount: visibleReviews.length,
    activeTechniciansCount,
    serviceBreakdown: Array.from(serviceMap.values()).sort((a, b) => b.bookings - a.bookings),
    technicianPerformance: Array.from(techMap.values()).sort((a, b) => b.completed - a.completed),
    monthlySeries: Array.from(monthMap.values()).sort((a, b) => a.month.localeCompare(b.month)),
  };
}

export function buildServiceProviderPublicUrl(slug: string, origin?: string): string {
  const cleanOrigin = (origin || (typeof window !== 'undefined' ? window.location.origin : 'https://sbkhush.com')).replace(/\/+$/, '');
  return `${cleanOrigin}/service-provider/${encodeURIComponent(slug)}`;
}

export function buildServiceDetailPublicUrl(slug: string, serviceId: string, origin?: string): string {
  return `${buildServiceProviderPublicUrl(slug, origin)}/service/${encodeURIComponent(serviceId)}`;
}

export function buildServiceTrackingUrl(slug: string, bookingId: string, token: string, origin?: string): string {
  return `${buildServiceProviderPublicUrl(slug, origin)}/track?bookingId=${encodeURIComponent(
    bookingId
  )}&token=${encodeURIComponent(token)}`;
}

export function formatCsvCellSafe(raw: unknown): string {
  let str = String(raw ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
