import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_HOME_SERVICE_CATEGORIES,
  DEFAULT_HOME_SERVICE_MARKETPLACE_SETTINGS,
  buildProviderWhatsAppUrl,
  buildServiceDetailPublicUrl,
  buildServiceProviderPublicUrl,
  buildServiceTrackingUrl,
  calculateQuotationTotal,
  canTransitionServiceBookingStatus,
  computeHomeServiceMetrics,
  findTechnicianScheduleConflict,
  formatCsvCellSafe,
  formatServicePriceDisplay,
  getActiveServicePaymentAccounts,
  isConfiguredServicePaymentAccount,
  isValidPakistanMobile,
  normalizePakistanPhone,
  parseSlotToMinutes,
  resolveProviderTierLimits,
  sanitizeServiceText,
  slugifyServiceValue,
} from '../src/utils/homeServicesDomain';
import type {
  HomeServiceBooking,
  HomeServicePayment,
  HomeServiceQuotation,
  HomeServiceReview,
  HomeServiceTechnician,
} from '../src/types/homeServices';
import { getIndustryGroup, getPermissionsForIndustry, getSidebarNavForIndustry } from '../src/config/industryConfig';

const readRepoFile = (relPath: string) =>
  fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');

function makeBooking(overrides: Partial<HomeServiceBooking> = {}): HomeServiceBooking {
  return {
    id: 'bk_1',
    shopId: 'shop_1',
    bookingNumber: 'SRV-261218-1001',
    trackingId: 'sbt_hash',
    trackingTokenHash: 'hash',
    source: 'public_marketplace',
    customerName: 'Ali Khan',
    customerPhone: '03001234567',
    serviceTitle: 'AC General Service',
    province: 'Punjab',
    city: 'Lahore',
    area: 'Johar Town',
    address: 'House 12, Block G',
    preferredDate: '2026-12-20',
    preferredTime: '10:00',
    durationMinutes: 60,
    problemDescription: 'Cooling low',
    homeVisitRequired: true,
    status: 'scheduled',
    statusHistory: [],
    estimatedPrice: 2500,
    finalAmount: 2500,
    paidAmount: 0,
    paymentMethod: 'cash',
    paymentStatus: 'unpaid',
    createdAt: '2026-12-18T08:00:00.000Z',
    updatedAt: '2026-12-18T08:00:00.000Z',
    ...overrides,
  };
}

describe('Home & Professional Services Marketplace — Domain Logic', () => {
  it('provides all 25 default Pakistan service categories with unique slugs and active flags', () => {
    expect(DEFAULT_HOME_SERVICE_CATEGORIES).toHaveLength(25);
    const slugs = new Set(DEFAULT_HOME_SERVICE_CATEGORIES.map((c) => c.slug));
    expect(slugs.size).toBe(25);
    expect(DEFAULT_HOME_SERVICE_CATEGORIES.every((c) => c.isActive && c.name.trim().length > 0)).toBe(true);
    expect(slugs.has('plumber')).toBe(true);
    expect(slugs.has('electrician')).toBe(true);
    expect(slugs.has('ac-technician')).toBe(true);
    expect(slugs.has('solar-installation')).toBe(true);
    expect(slugs.has('other-services')).toBe(true);
  });

  it('registers home_services industry group, 12 hs_* permissions, and full sidebar navigation', () => {
    expect(getIndustryGroup('home_services')).toBe('home_services');
    const perms = getPermissionsForIndustry('home_services').map((p) => p.key);
    expect(perms).toContain('hs_services');
    expect(perms).toContain('hs_bookings');
    expect(perms).toContain('hs_calendar');
    expect(perms).toContain('hs_customers');
    expect(perms).toContain('hs_quotations');
    expect(perms).toContain('hs_technicians');
    expect(perms).toContain('hs_areas');
    expect(perms).toContain('hs_reviews');
    expect(perms).toContain('hs_payments');
    expect(perms).toContain('hs_reports');
    expect(perms).toContain('hs_profile');
    expect(perms).toContain('hs_settings');

    const nav = getSidebarNavForIndustry('home_services');
    expect(nav.some((n) => n.to === '/dashboard/home-services/bookings')).toBe(true);
    expect(nav.some((n) => n.to === '/dashboard/home-services/calendar')).toBe(true);
    expect(nav.some((n) => n.to === '/dashboard/home-services/payments')).toBe(true);
  });

  it('resolves subscription tier limits and honors Super Admin per-provider overrides', () => {
    const freeLimits = resolveProviderTierLimits({ planSlug: 'free' });
    expect(freeLimits.maxServices).toBe(DEFAULT_HOME_SERVICE_MARKETPLACE_SETTINGS.defaultLimits.free.maxServices);
    expect(freeLimits.advancedReportsEnabled).toBe(false);

    const proLimits = resolveProviderTierLimits({ planSlug: 'professional' });
    expect(proLimits.maxBookingsPerMonth).toBe(-1);
    expect(proLimits.advancedReportsEnabled).toBe(true);

    const overridden = resolveProviderTierLimits({
      planSlug: 'free',
      adminConfig: {
        maxServices: 99,
        advancedReportsEnabled: true,
      },
    });
    expect(overridden.maxServices).toBe(99);
    expect(overridden.maxTechnicians).toBe(freeLimits.maxTechnicians);
    expect(overridden.advancedReportsEnabled).toBe(true);
  });

  it('enforces valid booking status transitions and rejects invalid jumps', () => {
    expect(canTransitionServiceBookingStatus('new_request', 'accepted')).toBe(true);
    expect(canTransitionServiceBookingStatus('new_request', 'rejected')).toBe(true);
    expect(canTransitionServiceBookingStatus('new_request', 'completed')).toBe(false);
    expect(canTransitionServiceBookingStatus('in_progress', 'completed')).toBe(true);
    expect(canTransitionServiceBookingStatus('completed', 'cancelled')).toBe(false);
    expect(canTransitionServiceBookingStatus('rejected', 'accepted')).toBe(false);
  });

  it('prevents technician double-booking on overlapping time slots while allowing adjacent slots', () => {
    expect(parseSlotToMinutes('2026-12-20', '10:00')).not.toBeNull();
    expect(parseSlotToMinutes('invalid', '10:00')).toBeNull();

    const existing = [
      makeBooking({ id: 'b1', assignedTechnicianId: 't1', preferredDate: '2026-12-20', preferredTime: '10:00', durationMinutes: 60, status: 'scheduled' }),
      makeBooking({ id: 'b2', assignedTechnicianId: 't1', preferredDate: '2026-12-20', preferredTime: '14:00', durationMinutes: 60, status: 'cancelled' }),
    ];

    // Overlapping slot: 10:30-11:30
    expect(
      findTechnicianScheduleConflict({
        bookings: existing,
        technicianId: 't1',
        date: '2026-12-20',
        time: '10:30',
        durationMinutes: 60,
      })?.id
    ).toBe('b1');

    // Adjacent slot: 11:00-12:00 (no conflict)
    expect(
      findTechnicianScheduleConflict({
        bookings: existing,
        technicianId: 't1',
        date: '2026-12-20',
        time: '11:00',
        durationMinutes: 60,
      })
    ).toBeNull();

    // Cancelled slot at 14:00 should not block
    expect(
      findTechnicianScheduleConflict({
        bookings: existing,
        technicianId: 't1',
        date: '2026-12-20',
        time: '14:00',
        durationMinutes: 60,
      })
    ).toBeNull();

    // Excluding self should not conflict
    expect(
      findTechnicianScheduleConflict({
        bookings: existing,
        technicianId: 't1',
        date: '2026-12-20',
        time: '10:00',
        durationMinutes: 60,
        excludeBookingId: 'b1',
      })
    ).toBeNull();
  });

  it('calculates quotation totals accurately and ignores negative values', () => {
    expect(
      calculateQuotationTotal({
        estimatedPrice: 1500,
        laborCharges: 1000,
        materialCharges: 2450.4,
        additionalCharges: -500,
      })
    ).toBe(4950);
  });

  it('separates total recorded earnings from verified received payments and payment statuses', () => {
    const bookings: HomeServiceBooking[] = [
      makeBooking({ id: 'b1', status: 'completed', finalAmount: 5000, preferredDate: '2026-12-18', assignedTechnicianId: 't1', assignedTechnicianName: 'Usman' }),
      makeBooking({ id: 'b2', status: 'completed', finalAmount: 3000, preferredDate: '2026-12-18', assignedTechnicianId: 't1', assignedTechnicianName: 'Usman' }),
      makeBooking({ id: 'b3', status: 'new_request', finalAmount: 4000, preferredDate: '2026-12-18' }),
      makeBooking({ id: 'b4', status: 'cancelled', finalAmount: 2000, preferredDate: '2026-12-18' }),
    ];
    const payments: HomeServicePayment[] = [
      { id: 'p1', shopId: 's', bookingId: 'b1', bookingNumber: '1', customerName: 'A', serviceTitle: 'AC', method: 'cash', status: 'paid', amount: 5000, expectedBookingAmount: 5000, isPrivateProof: true, auditHistory: [], createdAt: '2026-12-18T10:00:00Z', updatedAt: '2026-12-18T10:00:00Z' },
      { id: 'p2', shopId: 's', bookingId: 'b2', bookingNumber: '2', customerName: 'B', serviceTitle: 'AC', method: 'jazzcash', status: 'pending_verification', amount: 3000, expectedBookingAmount: 3000, isPrivateProof: true, auditHistory: [], createdAt: '2026-12-18T10:00:00Z', updatedAt: '2026-12-18T10:00:00Z' },
      { id: 'p3', shopId: 's', bookingId: 'b2', bookingNumber: '2', customerName: 'B', serviceTitle: 'AC', method: 'easypaisa', status: 'paid', amount: 1500, expectedBookingAmount: 3000, isPrivateProof: true, auditHistory: [], createdAt: '2026-12-18T10:00:00Z', updatedAt: '2026-12-18T10:00:00Z' },
      { id: 'p4', shopId: 's', bookingId: 'b3', bookingNumber: '3', customerName: 'C', serviceTitle: 'AC', method: 'bank_transfer', status: 'rejected', amount: 4000, expectedBookingAmount: 4000, isPrivateProof: true, auditHistory: [], createdAt: '2026-12-18T10:00:00Z', updatedAt: '2026-12-18T10:00:00Z' },
      { id: 'p5', shopId: 's', bookingId: 'b4', bookingNumber: '4', customerName: 'D', serviceTitle: 'AC', method: 'bank_transfer', status: 'refunded', amount: 1000, expectedBookingAmount: 2000, isPrivateProof: true, auditHistory: [], createdAt: '2026-12-18T10:00:00Z', updatedAt: '2026-12-18T10:00:00Z' },
    ];
    const quotes: HomeServiceQuotation[] = [
      { id: 'q1', shopId: 's', quotationNumber: 'QT-1', customerName: 'A', customerPhone: '0300', serviceTitle: 'AC', problemDescription: '', estimatedPrice: 0, laborCharges: 0, materialCharges: 0, additionalCharges: 0, totalAmount: 0, status: 'pending', createdAt: '', updatedAt: '' },
    ];
    const reviews: HomeServiceReview[] = [
      { id: 'r1', shopId: 's', bookingId: 'b1', bookingNumber: '1', customerName: 'A', serviceTitle: 'AC', rating: 5, comment: 'Great', isVerified: true, isHidden: false, createdAt: '', updatedAt: '' },
      { id: 'r2', shopId: 's', bookingId: 'b2', bookingNumber: '2', customerName: 'B', serviceTitle: 'AC', rating: 3, comment: 'Okay', isVerified: true, isHidden: false, createdAt: '', updatedAt: '' },
      { id: 'r3', shopId: 's', bookingId: 'b3', bookingNumber: '3', customerName: 'C', serviceTitle: 'AC', rating: 1, comment: 'Hidden', isVerified: true, isHidden: true, createdAt: '', updatedAt: '' },
    ];
    const techs: HomeServiceTechnician[] = [
      { id: 't1', shopId: 's', name: 'Usman', phone: '0300', role: 'technician', skills: [], assignedServiceIds: [], serviceAreas: [], workingHours: '', availabilityStatus: 'available', isActive: true, completedJobsCount: 2, createdAt: '', updatedAt: '' },
      { id: 't2', shopId: 's', name: 'Bilal', phone: '0301', role: 'technician', skills: [], assignedServiceIds: [], serviceAreas: [], workingHours: '', availabilityStatus: 'on_leave', isActive: false, completedJobsCount: 0, createdAt: '', updatedAt: '' },
    ];

    const m = computeHomeServiceMetrics({ bookings, quotations: quotes, payments, reviews, technicians: techs, todayDateKey: '2026-12-18' });
    expect(m.totalRecordedEarnings).toBe(8000);
    expect(m.verifiedReceivedPayments).toBe(6500);
    expect(m.cashReceivedAmount).toBe(5000);
    expect(m.manualTransferReceivedAmount).toBe(1500);
    expect(m.pendingVerificationAmount).toBe(3000);
    expect(m.pendingVerificationCount).toBe(1);
    expect(m.rejectedPaymentsAmount).toBe(4000);
    expect(m.refundedAmount).toBe(1000);
    expect(m.pendingQuotationsCount).toBe(1);
    expect(m.averageRating).toBe(4);
    expect(m.reviewsCount).toBe(2);
    expect(m.activeTechniciansCount).toBe(1);
    expect(m.todayAppointmentsCount).toBe(3); // excludes cancelled
  });

  it('validates manual payment accounts strictly (hides disabled or incomplete accounts)', () => {
    expect(isConfiguredServicePaymentAccount({ id: 'jazzcash', method: 'jazzcash', label: 'JazzCash', enabled: false, accountTitle: 'Ali', accountNumber: '03001234567' })).toBe(false);
    expect(isConfiguredServicePaymentAccount({ id: 'bank_transfer', method: 'bank_transfer', label: 'Bank', enabled: true, accountTitle: 'Ali', accountNumber: '12345' })).toBe(false); // missing bankName
    expect(isConfiguredServicePaymentAccount({ id: 'bank_transfer', method: 'bank_transfer', label: 'Bank', enabled: true, accountTitle: 'Ali', accountNumber: '12345', bankName: 'Meezan Bank' })).toBe(true);

    const active = getActiveServicePaymentAccounts({
      jazzcash: { id: 'jazzcash', method: 'jazzcash', label: 'JazzCash', enabled: true, accountTitle: 'Ali Tech', accountNumber: '03001234567' },
      easypaisa: { id: 'easypaisa', method: 'easypaisa', label: 'Easypaisa', enabled: false, accountTitle: '', accountNumber: '' },
    });
    expect(active).toHaveLength(1);
    expect(active[0].method).toBe('jazzcash');
  });

  it('normalizes Pakistan phone numbers, builds WhatsApp/public URLs, and sanitizes CSV formulas', () => {
    expect(normalizePakistanPhone('0300-1234567')).toBe('923001234567');
    expect(normalizePakistanPhone('3001234567')).toBe('923001234567');
    expect(isValidPakistanMobile('03001234567')).toBe(true);
    expect(isValidPakistanMobile('02135555555')).toBe(false);

    const wa = buildProviderWhatsAppUrl('0300-1234567', 'Hello AC Service');
    expect(wa).toBe('https://wa.me/923001234567?text=Hello%20AC%20Service');

    expect(buildServiceProviderPublicUrl('ali-ac', 'https://sbkhush.com/')).toBe('https://sbkhush.com/service-provider/ali-ac');
    expect(buildServiceDetailPublicUrl('ali-ac', 'srv_1', 'https://sbkhush.com')).toBe('https://sbkhush.com/service-provider/ali-ac/service/srv_1');
    expect(buildServiceTrackingUrl('ali-ac', 'bk_1', 'tok123', 'https://sbkhush.com')).toContain('/service-provider/ali-ac/track?bookingId=bk_1&token=tok123');

    expect(formatServicePriceDisplay('quotation', 0)).toBe('Price on quotation');
    expect(formatServicePriceDisplay('hourly', 1500)).toBe('Rs. 1,500/hr');
    expect(sanitizeServiceText('  hello\u0000world  ', 20)).toBe('helloworld');
    expect(slugifyServiceValue('AC & HVAC Service!')).toBe('ac-hvac-service');

    expect(formatCsvCellSafe('=CMD()')).toBe("'=CMD()");
    expect(formatCsvCellSafe('+1234')).toBe("'+1234");
    expect(formatCsvCellSafe('Lahore, PK')).toBe('"Lahore, PK"');
  });
});

describe('Home & Professional Services Marketplace — Security Rules & Privacy Audit', () => {
  it('enforces private proof storage without getDownloadURL inside uploadHomeServiceProof', () => {
    const storageTs = readRepoFile('src/services/storageService.ts');
    const idx = storageTs.indexOf('export async function uploadHomeServiceProof');
    expect(idx).toBeGreaterThan(-1);
    const fnBody = storageTs.slice(idx);
    expect(fnBody).not.toContain('getDownloadURL(');
    expect(fnBody).toContain('getBlob(');
  });

  it('locks down private tenant collections and storage proofs in firestore.rules and storage.rules', () => {
    const fsRules = readRepoFile('firestore.rules');
    const stRules = readRepoFile('storage.rules');

    // Reserved slugs
    expect(fsRules).toContain("'services'");
    expect(fsRules).toContain("'service-provider'");

    // Private tenant collections exist
    for (const col of [
      'serviceSettings',
      'serviceBookings',
      'serviceBookingTracking',
      'serviceBookingIdempotency',
      'serviceQuotations',
      'serviceTechnicians',
      'serviceCustomers',
      'servicePayments',
      'servicePaymentProofs',
      'serviceReviews',
      'serviceNotifications',
    ]) {
      expect(fsRules).toContain(`match /${col}/`);
    }

    // No open public read on bookings/customers/technicians/payments/proofs
    for (const sensitiveCol of [
      'serviceBookings',
      'serviceCustomers',
      'serviceTechnicians',
      'servicePayments',
      'servicePaymentProofs',
    ]) {
      const start = fsRules.indexOf(`match /${sensitiveCol}/`);
      const block = fsRules.slice(start, start + 500);
      expect(block).not.toMatch(/allow\s+(read|get|list)\s*:\s*if\s+true/);
    }

    // Storage rules protect service_proofs strictly to shop members
    const proofStart = stRules.indexOf('match /shops/{shopId}/service_proofs/');
    expect(proofStart).toBeGreaterThan(-1);
    const proofBlock = stRules.slice(proofStart, proofStart + 900);
    expect(proofBlock).toContain('allow read: if isShopMember(shopId)');
    expect(proofBlock).toContain('allow update: if false;');
    expect(proofBlock).not.toMatch(/allow\s+read\s*:\s*if\s+true/);

    // serviceListings splits delete rule so request.resource.data is never read on delete
    const listingsStart = fsRules.indexOf('match /serviceListings/{listingId}');
    const listingsEnd = fsRules.indexOf('\n    }', listingsStart);
    const listingsBlock = fsRules.slice(listingsStart, listingsEnd > listingsStart ? listingsEnd : listingsStart + 1600);
    expect(listingsBlock).toContain('allow delete: if isValidId(listingId)');
    const deleteLine = listingsBlock.slice(listingsBlock.indexOf('allow delete:'));
    expect(deleteLine).not.toContain('incoming()');

    // Composite indexes exist for marketplace queries
    const indexes = JSON.parse(readRepoFile('firestore.indexes.json')) as {
      indexes: Array<{ collectionGroup: string }>;
    };
    const groups = new Set(indexes.indexes.map((i) => i.collectionGroup));
    expect(groups.has('serviceProviders')).toBe(true);
    expect(groups.has('serviceListings')).toBe(true);
  });

  it('contains no unsafe innerHTML or dangerouslySetInnerHTML in new Home Services modules', () => {
    const filesToCheck = [
      'src/pages/HomeServicesMarketplacePage.tsx',
      'src/pages/ServiceProviderStorefrontPage.tsx',
      'src/pages/ServiceProviderRegisterPage.tsx',
      'src/dashboard/homeServices/HomeServicesOverviewPage.tsx',
      'src/dashboard/homeServices/HomeServicesCatalogPage.tsx',
      'src/dashboard/homeServices/HomeServicesBookingsAndCalendarPages.tsx',
      'src/dashboard/homeServices/HomeServicesQuotationsAndCustomersPages.tsx',
      'src/dashboard/homeServices/HomeServicesTechniciansAreasReviewsPages.tsx',
      'src/dashboard/homeServices/HomeServicesPaymentsReportsProfileSettingsPages.tsx',
      'src/superadmin/SuperAdminHomeServicesPage.tsx',
    ];
    for (const file of filesToCheck) {
      const content = readRepoFile(file);
      expect(content).not.toContain('dangerouslySetInnerHTML');
      expect(content).not.toContain('.innerHTML');
    }
  });
});
