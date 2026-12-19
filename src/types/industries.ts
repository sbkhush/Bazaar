export type IndustryGroup =
  | 'retail'
  | 'wholesale'
  | 'micro_vendor'
  | 'home_seller'
  | 'service_provider'
  | 'gym'
  | 'clinic'
  | 'carwash'
  | 'car_dealer'
  | 'barber'
  | 'milk_shop'
  | 'restaurant'
  | 'home_services'
  | 'real_estate';

export type ManualPaymentMethod =
  | 'cash'
  | 'bank_transfer'
  | 'easypaisa'
  | 'jazzcash'
  | 'ibft';

export type IndustryPaymentRecordStatus = 'paid' | 'verified' | 'pending' | 'partial' | 'refunded';

export interface IndustryPaymentRecord {
  id: string;
  shopId: string;
  module?:
    | 'gym'
    | 'clinic'
    | 'carwash'
    | 'car_dealer'
    | 'barber'
    | 'milk_shop'
    | 'wholesale'
    | 'service_provider';
  businessType?: string;
  industry?: IndustryGroup;
  referenceType:
    | 'membership'
    | 'gym_membership'
    | 'consultation'
    | 'clinic_appointment'
    | 'carwash_job'
    | 'dealer_deal'
    | 'barber_appointment'
    | 'milk_subscription'
    | 'milk_delivery'
    | 'dairy_balance'
    | 'wholesale_order'
    | 'service_job'
    | 'service_quotation'
    | 'other';
  referenceId: string;
  customerName: string;
  customerOrPatientName?: string;
  customerPhone?: string;
  description?: string;
  amount: number;
  paidAmount?: number;
  remainingAmount?: number;
  method: ManualPaymentMethod;
  status: IndustryPaymentRecordStatus;
  transactionRef?: string;
  transactionReference?: string;
  proofUrl?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  notes?: string;
  recordedBy?: string;
  recordedByEmail?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ShopAuditLog {
  id: string;
  shopId: string;
  actorId: string;
  actorUid?: string;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  entityType:
    | 'clinic_patient'
    | 'clinic_medical_note'
    | 'clinic_appointment'
    | 'gym_member'
    | 'dealer_vehicle'
    | 'dealer_private_financial'
    | 'dealer_deal'
    | 'carwash_job'
    | 'barber_appointment'
    | 'barber_service'
    | 'milk_subscription'
    | 'milk_delivery'
    | 'wholesale_order'
    | 'wholesale_quotation'
    | 'service_job'
    | 'service_quotation'
    | 'payment'
    | 'staff';
  entityId: string;
  resourceType?: string;
  resourceId?: string;
  details: string;
  createdAt: string;
}

export interface PublicOfferingItem {
  id: string;
  shopId: string;
  businessType?: string;
  category?:
    | 'gym_plan'
    | 'clinic_doctor'
    | 'carwash_package'
    | 'barber_service'
    | 'barber_staff'
    | 'milk_plan'
    | 'service'
    | 'wholesale_tier';
  title: string;
  subtitle?: string;
  description?: string;
  price: number;
  durationLabel?: string;
  scheduleLabel?: string;
  isActive: boolean;
  order?: number;
  updatedAt?: string;
}

export interface IndustryCategoryConfig {
  id: string;
  label: string;
  name?: string;
  group: IndustryGroup;
  enabled: boolean;
  publicPrefix: '/s' | '/gym' | '/clinic' | '/carwash' | '/dealer' | '/barber' | '/dairy' | '/service' | '/r' | '/service-provider' | '/agency';
  description?: string;
  defaultMaxRecords: number;
  maxFreeRecords?: number;
  notes?: string;
  updatedAt?: string;
}

// ====================================================
// 1. GYM & FITNESS CENTER MODULE
// ====================================================

export type GymPlanDuration = 'monthly' | 'quarterly' | 'half_yearly' | 'annual' | 'custom';
export type GymMemberStatus = 'active' | 'expired' | 'frozen' | 'cancelled';

export interface GymPlan {
  id: string;
  shopId: string;
  name: string;
  durationType: GymPlanDuration;
  durationDays: number;
  price: number;
  registrationFee?: number;
  description?: string;
  includesTrainer?: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface GymTrainer {
  id: string;
  shopId: string;
  name: string;
  phone: string;
  specialty: string;
  shiftTiming?: string;
  schedule?: string;
  monthlyFee?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface GymWorkoutPlan {
  id: string;
  shopId: string;
  title: string;
  goal: string;
  trainerId?: string;
  trainerName?: string;
  memberId?: string;
  memberName?: string;
  scheduleSummary?: string;
  scheduleNotes?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface GymMember {
  id: string;
  shopId: string;
  memberCode: string;
  name: string;
  fullName?: string;
  phone: string;
  email?: string;
  cnicLast4?: string;
  gender?: 'male' | 'female' | 'other';
  emergencyContact?: string;
  planId?: string;
  planName?: string;
  planPrice?: number;
  trainerId?: string;
  trainerName?: string;
  workoutPlanId?: string;
  startDate: string;
  expiryDate: string;
  status: GymMemberStatus;
  frozenAt?: string;
  feeAmount: number;
  paidAmount: number;
  feePaid?: number;
  pendingAmount: number;
  qrToken: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface GymAttendanceRecord {
  id: string;
  shopId: string;
  memberId: string;
  memberCode?: string;
  memberName: string;
  memberPhone?: string;
  date: string; // YYYY-MM-DD
  dateKey?: string;
  checkInAt: string;
  checkOutAt?: string;
  method: 'qr' | 'manual';
  recordedBy?: string;
}

// ====================================================
// 2. CLINIC & MEDICAL CENTER (ADMINISTRATIVE & PRIVACY-FIRST)
// ====================================================

export type ClinicAppointmentStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Checked In'
  | 'Completed'
  | 'Cancelled'
  | 'No Show';

export interface ClinicDoctor {
  id: string;
  shopId: string;
  name: string;
  specialty: string;
  specialization?: string;
  qualification?: string;
  phone?: string;
  consultationFee: number;
  availableDays: string[];
  timings: string;
  staffUid?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface ClinicPatient {
  id: string;
  shopId: string;
  patientCode: string;
  name: string;
  fullName?: string;
  phone: string;
  age?: number;
  gender?: 'Male' | 'Female' | 'Other' | 'male' | 'female' | 'other';
  bloodGroup?: string;
  address?: string;
  city?: string;
  guardianName?: string;
  allergiesNote?: string;
  totalVisits?: number;
  outstandingFee?: number;
  lastVisitAt?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ClinicAppointment {
  id: string;
  shopId: string;
  appointmentNumber?: string;
  patientId?: string;
  patientName: string;
  patientPhone: string;
  doctorId?: string;
  doctorName: string;
  appointmentDate: string; // YYYY-MM-DD
  timeSlot: string;
  visitType?: 'new' | 'follow_up' | 'walk_in';
  isFollowUp?: boolean;
  status: ClinicAppointmentStatus;
  consultationFee: number;
  feeStatus: 'unpaid' | 'paid' | 'partial';
  paidAmount: number;
  paymentMethod?: ManualPaymentMethod;
  visitReason?: string;
  reasonForVisit?: string;
  reminderSentAt?: string;
  source: 'dashboard' | 'staff_desk' | 'public_booking';
  createdAt: string;
  updatedAt?: string;
}

export interface ClinicPrescriptionItem {
  medicine: string;
  medicineName?: string;
  dosage: string;
  duration: string;
  instructions?: string;
}

export interface ClinicMedicalNote {
  id: string;
  shopId: string;
  patientId: string;
  patientName: string;
  appointmentId?: string;
  doctorId?: string;
  doctorName: string;
  doctorUid?: string;
  visitDate: string;
  chiefComplaint: string;
  vitalSignsNote?: string;
  clinicalObservations?: string;
  clinicalNotes?: string;
  prescriptions: ClinicPrescriptionItem[];
  advice?: string;
  followUpDate?: string;
  createdByUid: string;
  createdByEmail?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt?: string;
}

// ====================================================
// 3. CAR WASH & AUTO DETAILING
// ====================================================

export type CarWashJobStatus =
  | 'Booked'
  | 'Waiting'
  | 'In Progress'
  | 'Completed'
  | 'Delivered'
  | 'Cancelled';

export type CarWashVehicleType =
  | 'Sedan'
  | 'Hatchback'
  | 'SUV'
  | '4x4'
  | 'Van'
  | 'Bike'
  | 'All'
  | 'sedan'
  | 'hatchback'
  | 'suv'
  | 'pickup'
  | 'bike'
  | 'van'
  | 'other';

export interface CarWashServicePackage {
  id: string;
  shopId: string;
  name: string;
  category:
    | 'Basic Wash'
    | 'Premium Wash'
    | 'Interior Cleaning'
    | 'Exterior Detailing'
    | 'Full Detailing'
    | 'Polish & Wax'
    | 'Engine Cleaning'
    | 'Bike Wash'
    | 'Custom';
  vehicleType: CarWashVehicleType;
  price: number;
  estimatedMinutes: number;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CarWashCustomer {
  id: string;
  shopId: string;
  name: string;
  phone: string;
  totalVisits: number;
  visitsCount?: number;
  totalSpent: number;
  lastVisitAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CarWashVehicle {
  id: string;
  shopId: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  plateNumber: string;
  makeModel: string;
  vehicleType: CarWashVehicleType;
  color?: string;
  visitsCount?: number;
  lastServiceAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CarWashJobCard {
  id: string;
  shopId: string;
  jobNumber: string;
  source?: 'walk_in' | 'booking' | 'public_booking';
  bookingType?: 'walk_in' | 'booking';
  customerId?: string;
  customerName: string;
  customerPhone: string;
  vehicleId?: string;
  plateNumber: string;
  vehicleModel: string;
  makeModel?: string;
  vehicleType: CarWashVehicleType;
  packageId?: string;
  packageName: string;
  serviceId?: string;
  serviceName?: string;
  assignedStaffId?: string;
  assignedStaffName?: string;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime?: string;
  status: CarWashJobStatus;
  price: number;
  packagePrice?: number;
  discount: number;
  totalAmount: number;
  finalAmount?: number;
  paidAmount: number;
  paymentStatus: 'unpaid' | 'paid' | 'partial';
  paymentMethod?: ManualPaymentMethod;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// ====================================================
// 4. CAR DEALER & USED CAR SHOWROOM
// ====================================================

export type DealerVehicleStatus =
  | 'Available'
  | 'Reserved'
  | 'Sold'
  | 'Under Inspection'
  | 'Inactive';

export type DealerTransmission = 'Automatic' | 'Manual' | 'CVT' | 'Hybrid';
export type DealerFuelType = 'Petrol' | 'Diesel' | 'Hybrid' | 'Electric' | 'CNG';

/**
 * Private showroom inventory record (includes purchase cost, expected profit, internal notes, commissions).
 * NEVER exposed on public routes or publicVehicles collection.
 */
export interface DealerVehicle {
  id: string;
  shopId: string;
  title: string;
  stockCode?: string;
  make: string;
  model: string;
  variant?: string;
  year: number;
  registrationCity: string;
  registrationNumber?: string;
  mileageKm: number;
  transmission: DealerTransmission;
  fuelType: DealerFuelType;
  engineCapacity: string;
  engineCapacityCc?: string;
  color?: string;
  condition: string;
  conditionGrade?: string;
  exteriorDetails?: string;
  interiorDetails?: string;
  images: string[];
  askingPrice: number;
  purchasePrice?: number; // PRIVATE
  expectedProfit?: number; // PRIVATE
  commissionAmount?: number; // PRIVATE
  internalNotes?: string; // PRIVATE
  status: DealerVehicleStatus;
  featured: boolean;
  isFeatured?: boolean;
  createdAt: string;
  updatedAt?: string;
}

/**
 * Public-safe vehicle projection stored in shops/{shopId}/publicVehicles/{vehicleId}.
 * Strips purchasePrice, expectedProfit, commissionAmount, internalNotes, registrationNumber.
 */
export interface DealerPublicVehicle {
  id: string;
  shopId: string;
  title: string;
  stockCode?: string;
  make: string;
  model: string;
  variant?: string;
  year: number;
  registrationCity: string;
  mileageKm: number;
  transmission: DealerTransmission;
  fuelType: DealerFuelType;
  engineCapacity: string;
  engineCapacityCc?: string;
  color?: string;
  condition: string;
  conditionGrade?: string;
  exteriorDetails?: string;
  interiorDetails?: string;
  images: string[];
  askingPrice: number;
  status: 'Available' | 'Reserved';
  featured: boolean;
  isFeatured?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface DealerInquiry {
  id: string;
  shopId: string;
  vehicleId?: string;
  vehicleTitle?: string;
  customerName: string;
  customerPhone: string;
  inquiryType: 'test_drive' | 'price_offer' | 'general_inquiry' | 'inquiry';
  preferredDate?: string;
  message?: string;
  status: 'new' | 'contacted' | 'scheduled' | 'closed';
  source: 'public_storefront' | 'dashboard';
  createdAt: string;
  updatedAt?: string;
}

export interface DealerLead {
  id: string;
  shopId: string;
  customerName: string;
  customerPhone: string;
  interestedVehicleId?: string;
  interestedVehicleTitle?: string;
  budgetMax?: number;
  stage: 'new' | 'contacted' | 'follow_up' | 'test_drive' | 'negotiation' | 'won' | 'closed_won' | 'lost' | 'closed_lost';
  followUpDate?: string;
  assignedSalespersonId?: string;
  assignedSalespersonName?: string;
  assignedSalesperson?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DealerDeal {
  id: string;
  shopId: string;
  dealNumber?: string;
  vehicleId: string;
  vehicleTitle: string;
  buyerName: string;
  buyerPhone: string;
  buyerCnicLast4?: string;
  salespersonId?: string;
  salespersonName?: string;
  agreedPrice: number;
  salePrice?: number;
  purchaseCost?: number;
  netProfit?: number;
  bookingAmount: number;
  remainingPayment: number;
  remainingAmount?: number;
  paidTotal?: number;
  commissionAmount?: number;
  salespersonCommission?: number;
  paymentMethod: ManualPaymentMethod;
  deliveryStatus: 'booked' | 'pending_payment' | 'documents_ready' | 'delivered' | 'cancelled';
  closedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// ====================================================
// 5. BARBER SHOP / MEN'S SALON MODULE
// ====================================================

export type BarberAppointmentStatus =
  | 'Pending'
  | 'Confirmed'
  | 'In Chair'
  | 'Completed'
  | 'Cancelled'
  | 'No Show';

export interface BarberService {
  id: string;
  shopId: string;
  name: string;
  category: 'Haircut' | 'Beard & Shave' | 'Facial & Skincare' | 'Hair Color & Styling' | 'Grooming Package' | 'Other';
  price: number;
  durationMinutes: number;
  description?: string;
  isActive: boolean;
  order?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface BarberStaffProfile {
  id: string;
  shopId: string;
  name: string;
  specialty: string;
  experienceYears?: number;
  phone?: string;
  shiftTimings?: string;
  availableDays?: string[];
  bio?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface BarberAppointment {
  id: string;
  shopId: string;
  appointmentNumber?: string;
  customerName: string;
  customerPhone: string;
  serviceId?: string;
  serviceName: string;
  barberId?: string;
  barberName?: string;
  appointmentDate: string; // YYYY-MM-DD
  timeSlot: string;
  durationMinutes?: number;
  status: BarberAppointmentStatus;
  serviceFee: number;
  paidAmount: number;
  feeStatus: 'unpaid' | 'paid' | 'partial';
  paymentMethod?: ManualPaymentMethod;
  notes?: string;
  source: 'dashboard' | 'walk_in' | 'public_booking';
  createdAt: string;
  updatedAt?: string;
}

export interface BarberCustomerSummary {
  id: string;
  shopId: string;
  name: string;
  phone: string;
  totalVisits: number;
  totalSpent: number;
  lastVisitAt: string;
  favoriteBarber?: string;
  favoriteService?: string;
}

// ====================================================
// 6. MILK SHOP / DAIRY STORE MODULE
// ====================================================

export type MilkFrequency = 'daily' | 'weekly' | 'monthly';
export type MilkShift = 'morning' | 'evening' | 'both';
export type MilkSubscriptionStatus = 'Pending' | 'Active' | 'Paused' | 'Cancelled';
export type MilkDeliveryStatus = 'Pending' | 'Delivered' | 'Skipped' | 'Missed';

export interface MilkSubscriptionPlan {
  id: string;
  shopId: string;
  name: string;
  productName: string;
  frequency: MilkFrequency;
  unit: 'Litre' | 'Half-Litre' | 'KG' | 'Gram' | 'Piece';
  quantityPerDelivery: number;
  pricePerDelivery: number;
  monthlyEstimate?: number;
  shift: MilkShift;
  deliveryArea?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface MilkCustomerSubscription {
  id: string;
  shopId: string;
  subscriptionCode?: string;
  planId?: string;
  planName: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryArea?: string;
  productName: string;
  unit: 'Litre' | 'Half-Litre' | 'KG' | 'Gram' | 'Piece';
  quantityPerDelivery: number;
  unitPrice: number;
  frequency: MilkFrequency;
  shift: MilkShift;
  startDate: string; // YYYY-MM-DD
  status: MilkSubscriptionStatus;
  outstandingBalance: number;
  totalDeliveredQty?: number;
  totalBilledAmount?: number;
  totalPaidAmount?: number;
  notes?: string;
  source: 'dashboard' | 'public_subscription';
  createdAt: string;
  updatedAt?: string;
}

export interface MilkDeliveryLog {
  id: string;
  shopId: string;
  subscriptionId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryArea?: string;
  date: string; // YYYY-MM-DD
  shift: 'morning' | 'evening';
  productName: string;
  unit: string;
  plannedQuantity: number;
  deliveredQuantity: number;
  unitPrice: number;
  totalAmount: number;
  status: MilkDeliveryStatus;
  paymentStatus: 'unpaid' | 'paid' | 'billed_to_ledger';
  deliveredBy?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DairyPaymentEntry {
  id: string;
  shopId: string;
  subscriptionId: string;
  customerName: string;
  customerPhone: string;
  amount: number;
  method: ManualPaymentMethod;
  reference?: string;
  notes?: string;
  recordedBy: string;
  createdAt: string;
}

// ====================================================
// 4B. CAR DEALER PRIVATE FINANCIALS (PERMISSION-ISOLATED SUBCOLLECTION)
// ====================================================

export interface DealerVehiclePrivateFinancials {
  id: string; // matches vehicleId
  shopId: string;
  vehicleId: string;
  registrationNumber?: string;
  purchasePrice?: number;
  expectedProfit?: number;
  commissionAmount?: number;
  internalNotes?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt?: string;
}

// ====================================================
// 7. WHOLESALE & DISTRIBUTION MODULE
// ====================================================

export interface WholesalePriceTier {
  minQty: number;
  unitPrice: number;
  label?: string;
}

export interface WholesalePriceList {
  id: string;
  shopId: string;
  productId?: string;
  productTitle: string;
  sku?: string;
  unit: string;
  moq: number;
  baseWholesalePrice: number;
  tiers: WholesalePriceTier[];
  customerSegment?: 'all' | 'retailer' | 'distributor' | 'vip_buyer';
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface WholesaleLineItem {
  productId?: string;
  title: string;
  sku?: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export type WholesaleQuotationStatus = 'Draft' | 'Sent' | 'Accepted' | 'Converted' | 'Expired' | 'Cancelled';

export interface WholesaleQuotation {
  id: string;
  shopId: string;
  quoteNumber: string;
  buyerName: string;
  buyerPhone: string;
  buyerBusinessName?: string;
  city?: string;
  items: WholesaleLineItem[];
  subtotal: number;
  discount: number;
  total: number;
  validUntil?: string;
  status: WholesaleQuotationStatus;
  convertedOrderId?: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export type WholesaleOrderStatus =
  | 'Draft'
  | 'Confirmed'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export interface WholesaleBulkOrder {
  id: string;
  shopId: string;
  orderNumber: string;
  quotationId?: string;
  buyerName: string;
  buyerPhone: string;
  buyerBusinessName?: string;
  city?: string;
  deliveryAddress?: string;
  items: WholesaleLineItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  paidAmount: number;
  creditBalance: number;
  paymentStatus: 'paid' | 'partial' | 'credit_due';
  paymentMethod?: ManualPaymentMethod | 'credit_terms';
  status: WholesaleOrderStatus;
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export interface WholesaleSupplierCostRecord {
  id: string;
  shopId: string;
  productId: string;
  productTitle: string;
  supplierName?: string;
  landedCostPerUnit: number;
  marginNotes?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt?: string;
}

// ====================================================
// 8. SMALL VENDOR / MICRO-VENDOR / THELAY WALAY MODULE
// ====================================================

export type MicroVendorEntryType =
  | 'quick_sale'
  | 'cash_received'
  | 'udhaar_given'
  | 'udhaar_recovered'
  | 'expense';

export interface MicroVendorEntry {
  id: string;
  shopId: string;
  type: MicroVendorEntryType;
  title: string;
  customerName?: string;
  customerPhone?: string;
  amount: number;
  costAmount?: number; // Optional — daily profit is only calculated if entered
  paymentMode?: 'cash' | 'easypaisa' | 'jazzcash' | 'udhaar';
  date: string; // YYYY-MM-DD
  notes?: string;
  createdBy: string;
  createdAt: string;
}

// ====================================================
// 9. SERVICE PROVIDERS, REPAIR & MOBILE REPAIR MODULE
// ====================================================

export interface ServiceCatalogItem {
  id: string;
  shopId: string;
  name: string;
  category: string;
  basePrice: number;
  estimatedDuration: string;
  warrantyDays?: number;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type ServiceJobStatus =
  | 'Received'
  | 'Diagnosing'
  | 'Quoted'
  | 'In Progress'
  | 'Ready'
  | 'Delivered'
  | 'Cancelled';

export interface ServiceQuotation {
  id: string;
  shopId: string;
  quoteNumber: string;
  customerName: string;
  customerPhone: string;
  itemOrDevice: string;
  issueSummary: string;
  laborEstimate: number;
  partsEstimate: number;
  totalEstimate: number;
  warrantyNote?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Converted';
  jobCardId?: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ServiceJobCard {
  id: string;
  shopId: string;
  jobNumber: string;
  source: 'walk_in' | 'public_booking' | 'quotation';
  customerName: string;
  customerPhone: string;
  itemName: string; // Appliance / Device / Service item
  brandModel?: string;
  serialOrImei?: string;
  faultDescription: string;
  accessoriesLeft?: string;
  estimatedCost: number;
  sparePartsCost: number;
  laborCharges: number;
  discount: number;
  finalAmount: number;
  paidAmount: number;
  paymentStatus: 'unpaid' | 'partial' | 'paid';
  paymentMethod?: ManualPaymentMethod;
  assignedTechnician?: string;
  warrantyDays?: number;
  warrantyNote?: string;
  customerNotes?: string;
  internalTechnicianNotes?: string;
  status: ServiceJobStatus;
  dueDate?: string;
  deliveredAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ServiceBooking {
  id: string;
  shopId: string;
  customerName: string;
  customerPhone: string;
  serviceId?: string;
  serviceName: string;
  itemOrDevice?: string;
  preferredDate: string;
  preferredTime?: string;
  address?: string;
  notes?: string;
  status: 'Pending' | 'Confirmed' | 'Converted' | 'Cancelled';
  source: 'public_storefront' | 'dashboard';
  jobCardId?: string;
  createdAt: string;
  updatedAt?: string;
}


