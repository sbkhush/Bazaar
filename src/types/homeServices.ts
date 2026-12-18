export type ServiceProviderEntityType = 'individual' | 'company' | 'agency' | 'team';

export type ServiceProviderVerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type ServicePricingType = 'starting' | 'fixed' | 'hourly' | 'per_visit' | 'quotation';

export type ServiceBookingStatus =
  | 'new_request'
  | 'accepted'
  | 'technician_assigned'
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'rejected'
  | 'cancelled'
  | 'rescheduled';

export type ServiceQuotationStatus = 'pending' | 'sent' | 'accepted' | 'rejected' | 'expired';

export type ServicePaymentMethod =
  | 'cash'
  | 'bank_transfer'
  | 'jazzcash'
  | 'easypaisa'
  | 'other_manual';

export type ServicePaymentStatus =
  | 'unpaid'
  | 'pending_verification'
  | 'partially_paid'
  | 'paid'
  | 'refunded'
  | 'rejected';

export type ServiceStorefrontLayout = 'modern' | 'compact' | 'classic';

export interface HomeServiceAdminConfig {
  enabled: boolean;
  verified?: boolean;
  featured?: boolean;
  maxServices?: number; // -1 unlimited
  maxTechnicians?: number; // -1 unlimited
  maxBookingsPerMonth?: number; // -1 unlimited
  maxServiceAreas?: number; // -1 unlimited
  quotationsEnabled?: boolean;
  calendarEnabled?: boolean;
  advancedReportsEnabled?: boolean;
  customBrandingEnabled?: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

export interface HomeServiceManualPaymentAccount {
  id: Exclude<ServicePaymentMethod, 'cash'>;
  method: Exclude<ServicePaymentMethod, 'cash'>;
  label: string;
  enabled: boolean;
  accountTitle: string;
  accountNumber: string;
  iban?: string;
  bankName?: string;
  instructions?: string;
  updatedAt?: string;
}

export interface HomeServiceCategory {
  id: string;
  slug: string;
  name: string;
  nameUr?: string;
  description?: string;
  iconKey?: string;
  suggestedServices?: string[];
  order: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface HomeServiceCustomLocation {
  id: string;
  province: string;
  provinceSlug: string;
  district?: string;
  city: string;
  citySlug: string;
  area?: string;
  locality?: string;
  housingSociety?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface HomeServiceMarketplaceSettings {
  id: 'global';
  enabled: boolean;
  requireVerificationForPublic: boolean;
  allowGuestBookings: boolean;
  featuredProviderIds: string[];
  defaultLimits: {
    free: HomeServiceTierLimits;
    basic: HomeServiceTierLimits;
    professional: HomeServiceTierLimits;
    business: HomeServiceTierLimits;
  };
  updatedAt?: string;
  updatedBy?: string;
}

export interface HomeServiceTierLimits {
  maxServices: number; // -1 unlimited
  maxTechnicians: number;
  maxBookingsPerMonth: number;
  maxServiceAreas: number;
  quotationsEnabled: boolean;
  calendarEnabled: boolean;
  advancedReportsEnabled: boolean;
  customBrandingEnabled: boolean;
}

export interface HomeServiceAreaEntry {
  id: string;
  province: string;
  city: string;
  district?: string;
  area?: string;
  locality?: string;
  housingSociety?: string;
  label: string;
  isActive: boolean;
}

export interface HomeServiceBranding {
  primaryColor: string;
  accentColor: string;
  layout: ServiceStorefrontLayout;
  tagline?: string;
}

export interface HomeServiceProviderPublic {
  id: string; // equals shopId
  shopId: string;
  slug: string;
  businessName: string;
  ownerName: string;
  description: string;
  logoUrl?: string;
  coverUrl?: string;
  primaryCategoryId: string;
  primaryCategoryName: string;
  categoryIds: string[];
  categoryNames: string[];
  businessEntityType: ServiceProviderEntityType;
  province: string;
  city: string;
  district?: string;
  area?: string;
  address?: string;
  coverageAreas: HomeServiceAreaEntry[];
  yearsExperience: number;
  workingDays: string[];
  workingHours: string; // e.g., "09:00 AM - 08:00 PM"
  emergencyAvailable: boolean;
  publicPhone?: string;
  whatsappNumber?: string;
  verificationStatus: ServiceProviderVerificationStatus;
  verificationNote?: string;
  isActive: boolean;
  isFeatured: boolean;
  ratingAvg: number;
  ratingCount: number;
  completedJobsCount: number;
  servicesCount: number;
  minPrice?: number;
  branding: HomeServiceBranding;
  manualPaymentMethodsActive?: Array<Exclude<ServicePaymentMethod, 'cash'>>;
  createdAt: string;
  updatedAt: string;
}

export interface HomeServiceItem {
  id: string;
  shopId: string;
  providerSlug?: string;
  title: string;
  categoryId: string;
  categoryName: string;
  description: string;
  images: string[];
  pricingType: ServicePricingType;
  price: number; // 0 when pricingType === 'quotation'
  durationMinutes: number;
  availableDays: string[];
  serviceAreas: string[];
  emergencyAvailable: boolean;
  isActive: boolean;
  bookingsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface HomeServiceListingPublic {
  id: string; // `${shopId}_${serviceId}`
  serviceId: string;
  shopId: string;
  providerSlug: string;
  providerName: string;
  providerLogoUrl?: string;
  providerProvince: string;
  providerCity: string;
  providerArea?: string;
  providerVerified: boolean;
  providerFeatured: boolean;
  providerEntityType: ServiceProviderEntityType;
  providerRatingAvg: number;
  providerRatingCount: number;
  providerIsActive: boolean;
  title: string;
  categoryId: string;
  categoryName: string;
  description: string;
  imageUrl?: string;
  pricingType: ServicePricingType;
  price: number;
  durationMinutes: number;
  availableDays: string[];
  serviceAreas: string[];
  emergencyAvailable: boolean;
  isActive: boolean;
  updatedAt: string;
}

export interface HomeServiceSettings {
  id: 'general';
  shopId: string;
  bookingPrefix: string;
  cashEnabled: boolean;
  allowGuestBookings: boolean;
  autoConfirmAvailabilityCheck: boolean;
  whatsappContactNumber?: string;
  whatsappCloudConfigured?: boolean;
  manualPaymentAccounts: Partial<Record<Exclude<ServicePaymentMethod, 'cash'>, HomeServiceManualPaymentAccount>>;
  defaultTerms?: string;
  defaultVisitCharge?: number;
  branding: HomeServiceBranding;
  workingDays: string[];
  workingHours: string;
  emergencyAvailable: boolean;
  coverageAreas: HomeServiceAreaEntry[];
  updatedAt: string;
}

export interface HomeServiceStatusHistoryEntry {
  status: ServiceBookingStatus;
  at: string;
  actorUid?: string;
  actorEmail?: string;
  note?: string;
}

export interface HomeServiceBooking {
  id: string;
  shopId: string;
  bookingNumber: string;
  trackingId: string; // sbt_<sha256>
  trackingTokenHash: string;
  source: 'public_marketplace' | 'provider_storefront' | 'dashboard' | 'quotation';
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerWhatsapp?: string;
  serviceId?: string;
  serviceTitle: string;
  categoryId?: string;
  categoryName?: string;
  province: string;
  city: string;
  area: string;
  address: string;
  coordinates?: { lat: number; lng: number };
  preferredDate: string; // YYYY-MM-DD
  preferredTime: string; // HH:mm
  durationMinutes: number;
  problemDescription: string;
  problemImagePaths?: string[];
  homeVisitRequired: boolean;
  status: ServiceBookingStatus;
  statusHistory: HomeServiceStatusHistoryEntry[];
  assignedTechnicianId?: string;
  assignedTechnicianName?: string;
  assignedTechnicianUid?: string;
  quotationId?: string;
  estimatedPrice: number;
  finalAmount: number;
  paidAmount: number;
  paymentMethod: ServicePaymentMethod;
  paymentStatus: ServicePaymentStatus;
  latestPaymentId?: string;
  paymentReference?: string;
  paymentRejectionReason?: string;
  reviewSubmitted?: boolean;
  reviewId?: string;
  cancellationReason?: string;
  internalNotes?: string;
  idempotencyKey?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HomeServiceBookingTrackingPublic {
  id: string; // sbt_<sha256>
  shopId: string;
  bookingId: string;
  bookingNumber: string;
  providerName: string;
  providerSlug: string;
  serviceTitle: string;
  preferredDate: string;
  preferredTime: string;
  durationMinutes: number;
  city: string;
  area: string;
  status: ServiceBookingStatus;
  assignedTechnicianName?: string;
  estimatedPrice: number;
  finalAmount: number;
  paidAmount: number;
  paymentMethod: ServicePaymentMethod;
  paymentStatus: ServicePaymentStatus;
  paymentReference?: string;
  paymentRejectionReason?: string;
  quotation?: {
    id: string;
    quotationNumber: string;
    status: ServiceQuotationStatus;
    estimatedPrice: number;
    laborCharges: number;
    materialCharges: number;
    additionalCharges: number;
    totalAmount: number;
    notes?: string;
    expiryDate?: string;
  };
  reviewSubmitted?: boolean;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HomeServiceQuotation {
  id: string;
  shopId: string;
  quotationNumber: string;
  bookingId?: string;
  trackingId?: string;
  trackingTokenHash?: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerWhatsapp?: string;
  serviceId?: string;
  serviceTitle: string;
  city?: string;
  area?: string;
  address?: string;
  problemDescription: string;
  estimatedPrice: number;
  laborCharges: number;
  materialCharges: number;
  additionalCharges: number;
  totalAmount: number;
  notes?: string;
  expiryDate?: string; // YYYY-MM-DD
  status: ServiceQuotationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface HomeServiceTechnician {
  id: string;
  shopId: string;
  uid?: string; // linked Firebase Auth user ID if staff account exists
  name: string;
  phone: string;
  email?: string;
  role: 'manager' | 'technician';
  skills: string[];
  assignedServiceIds: string[];
  serviceAreas: string[];
  workingHours: string;
  availabilityStatus: 'available' | 'busy' | 'on_leave';
  isActive: boolean;
  completedJobsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface HomeServiceCustomer {
  id: string;
  shopId: string;
  name: string;
  phone: string;
  phoneNormalized: string;
  whatsapp?: string;
  city?: string;
  area?: string;
  address?: string;
  notes?: string;
  bookingsCount: number;
  completedBookingsCount: number;
  totalRecordedSpending: number;
  totalPaidAmount: number;
  lastBookingAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface HomeServicePaymentAuditEntry {
  id: string;
  action: 'submitted' | 'approved' | 'rejected' | 'refunded' | 'cash_recorded' | 'partial_recorded' | 'resubmitted';
  previousStatus?: ServicePaymentStatus;
  nextStatus: ServicePaymentStatus;
  actorUid?: string;
  actorEmail?: string;
  note?: string;
  at: string;
}

export interface HomeServicePayment {
  id: string;
  shopId: string;
  bookingId: string;
  bookingNumber: string;
  customerName: string;
  serviceTitle: string;
  method: ServicePaymentMethod;
  status: ServicePaymentStatus;
  amount: number;
  expectedBookingAmount: number;
  transactionRef?: string;
  proofStoragePath?: string;
  proofStorageBackend?: 'firebase_storage' | 'private_firestore';
  proofDocId?: string;
  proofFileName?: string;
  proofMimeType?: string;
  proofSizeBytes?: number;
  proofUploadedAt?: string;
  trackingTokenHash?: string;
  isPrivateProof: boolean;
  verifiedByUid?: string;
  verifiedByEmail?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  notes?: string;
  auditHistory: HomeServicePaymentAuditEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface HomeServiceReview {
  id: string; // deterministic: rev_${bookingId}
  shopId: string;
  providerName?: string;
  bookingId: string;
  bookingNumber: string;
  customerName: string;
  serviceTitle: string;
  rating: number; // 1..5
  comment: string;
  photos?: string[];
  providerResponse?: string;
  providerRespondedAt?: string;
  isVerified: boolean;
  isReported?: boolean;
  reportReason?: string;
  isHidden?: boolean;
  trackingTokenHash?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HomeServiceNotification {
  id: string;
  shopId: string;
  type:
    | 'new_booking'
    | 'booking_accepted'
    | 'booking_rejected'
    | 'technician_assigned'
    | 'booking_rescheduled'
    | 'quotation_requested'
    | 'quotation_sent'
    | 'quotation_accepted'
    | 'job_completed'
    | 'payment_submitted'
    | 'payment_verified'
    | 'payment_rejected'
    | 'review_posted';
  title: string;
  message: string;
  entityId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface HomeServiceMarketplaceReport {
  id: string;
  targetType: 'provider' | 'service' | 'review';
  targetId: string;
  shopId: string;
  targetName: string;
  reason: string;
  reporterName?: string;
  reporterContact?: string;
  status: 'open' | 'resolved' | 'dismissed';
  adminNote?: string;
  createdAt: string;
  updatedAt?: string;
}
