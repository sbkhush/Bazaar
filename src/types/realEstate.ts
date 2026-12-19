export type RealEstateCategory =
  | 'house'
  | 'residential_plot'
  | 'commercial_plot'
  | 'flat'
  | 'shop'
  | 'office'
  | 'agricultural_land'
  | 'farmhouse'
  | 'warehouse'
  | 'rental_property';

export type RealEstatePurpose = 'sale' | 'rent';

export type RealEstateAreaUnit = 'marla' | 'kanal' | 'sq_ft' | 'sq_yd' | 'acre';

export type RealEstatePropertyStatus =
  | 'draft'
  | 'pending_approval'
  | 'published'
  | 'under_offer'
  | 'sold'
  | 'rented'
  | 'archived'
  | 'rejected';

export type RealEstateModerationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type RealEstateLeadStage =
  | 'new'
  | 'contacted'
  | 'interested'
  | 'site_visit_scheduled'
  | 'negotiation'
  | 'deal_closed'
  | 'deal_lost';

export interface RealEstateCategoryMeta {
  id: RealEstateCategory;
  label: string;
  shortLabel: string;
  description: string;
}

export const REAL_ESTATE_CATEGORIES: RealEstateCategoryMeta[] = [
  { id: 'house', label: 'Houses & Villas', shortLabel: 'Houses', description: 'Independent homes, portions, bungalows, and villas.' },
  { id: 'residential_plot', label: 'Residential Plots', shortLabel: 'Res. Plots', description: 'Plot files and developed residential plots.' },
  { id: 'commercial_plot', label: 'Commercial Plots', shortLabel: 'Comm. Plots', description: 'Corner, boulevard, and plaza commercial plots.' },
  { id: 'flat', label: 'Flats & Apartments', shortLabel: 'Flats', description: 'Apartments, studios, and penthouses.' },
  { id: 'shop', label: 'Shops & Showrooms', shortLabel: 'Shops', description: 'Market shops, plazas, and commercial showrooms.' },
  { id: 'office', label: 'Offices', shortLabel: 'Offices', description: 'Corporate floors, coworking suites, and private offices.' },
  { id: 'agricultural_land', label: 'Agricultural Land', shortLabel: 'Agri Land', description: 'Farmland, orchards, and rural acreage.' },
  { id: 'farmhouse', label: 'Farmhouses', shortLabel: 'Farmhouses', description: 'Countryside farmhouses and weekend estates.' },
  { id: 'warehouse', label: 'Warehouses & Industrial', shortLabel: 'Warehouses', description: 'Godowns, factories, and storage units.' },
  { id: 'rental_property', label: 'Rental Properties', shortLabel: 'Rentals', description: 'Residential and commercial properties for rent.' },
];

export const REAL_ESTATE_AREA_UNITS: { id: RealEstateAreaUnit; label: string }[] = [
  { id: 'marla', label: 'Marla' },
  { id: 'kanal', label: 'Kanal' },
  { id: 'sq_ft', label: 'Sq. Ft.' },
  { id: 'sq_yd', label: 'Sq. Yd.' },
  { id: 'acre', label: 'Acre' },
];

export const REAL_ESTATE_AMENITIES = [
  'Electricity',
  'Gas',
  'Water Supply',
  'Corner Plot',
  'Main Boulevard',
  'Park Facing',
  'Parking / Garage',
  'Furnished',
  'Security / Gated',
  'Boundary Wall',
  'Lift / Elevator',
  'Backup Generator',
  'Solar Installed',
  'Servant Quarter',
  'Mosque Nearby',
  'School Nearby',
] as const;

export const REAL_ESTATE_LEAD_STAGES: { id: RealEstateLeadStage; label: string; colorClass: string }[] = [
  { id: 'new', label: 'New Inquiry', colorClass: 'bg-sky-50 text-sky-800 border-sky-200' },
  { id: 'contacted', label: 'Contacted', colorClass: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  { id: 'interested', label: 'Interested', colorClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { id: 'site_visit_scheduled', label: 'Site Visit', colorClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  { id: 'negotiation', label: 'Negotiation', colorClass: 'bg-violet-50 text-violet-800 border-violet-200' },
  { id: 'deal_closed', label: 'Deal Closed', colorClass: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  { id: 'deal_lost', label: 'Lost', colorClass: 'bg-slate-100 text-slate-600 border-slate-200' },
];

/** Private agency property record stored at shops/{shopId}/realEstateProperties/{propertyId} */
export interface RealEstateProperty {
  id: string;
  shopId: string;
  agencySlug: string;
  agencyName: string;
  title: string;
  description: string;
  category: RealEstateCategory;
  purpose: RealEstatePurpose;
  price: number;
  currency: 'PKR';
  priceNegotiable?: boolean;
  province?: string;
  city: string;
  area: string;
  society?: string;
  address: string;
  areaValue: number;
  areaUnit: RealEstateAreaUnit;
  bedrooms?: number;
  bathrooms?: number;
  parkingSpaces?: number;
  floorNumber?: string;
  images: string[];
  amenities: string[];
  status: RealEstatePropertyStatus;
  moderationStatus: RealEstateModerationStatus;
  rejectionReason?: string;
  isFeatured?: boolean;
  assignedAgentId?: string;
  assignedAgentName?: string;
  contactPhone?: string;
  whatsappPhone?: string;
  // Private owner / commission fields (NEVER copied to publicProperties)
  privateOwnerName?: string;
  privateOwnerPhone?: string;
  privateCommissionPercent?: number;
  privateInternalNotes?: string;
  inquiryCount?: number;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

/**
 * Public read-safe projection stored at publicProperties/{propertyId}.
 * Contains ONLY approved & published properties with zero private owner info or commissions.
 */
export interface PublicRealEstateProperty {
  id: string;
  shopId: string;
  agencySlug: string;
  agencyName: string;
  agencyVerified?: boolean;
  title: string;
  description: string;
  category: RealEstateCategory;
  purpose: RealEstatePurpose;
  price: number;
  currency: 'PKR';
  priceNegotiable?: boolean;
  province?: string;
  city: string;
  area: string;
  society?: string;
  areaValue: number;
  areaUnit: RealEstateAreaUnit;
  bedrooms?: number;
  bathrooms?: number;
  parkingSpaces?: number;
  images: string[];
  amenities: string[];
  status: 'published' | 'under_offer' | 'sold' | 'rented';
  isFeatured?: boolean;
  contactPhone?: string;
  whatsappPhone?: string;
  publishedAt?: string;
  updatedAt: string;
}

export interface RealEstateLeadNote {
  id: string;
  text: string;
  authorId: string;
  authorName: string;
  createdAt: string;
}

export interface RealEstateLead {
  id: string;
  shopId: string;
  propertyId?: string;
  propertyTitle?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  source: 'public_inquiry' | 'site_visit_request' | 'phone' | 'walk_in' | 'whatsapp' | 'referral';
  stage: RealEstateLeadStage;
  budgetPkr?: number;
  preferredCity?: string;
  message?: string;
  siteVisitDate?: string;
  siteVisitTime?: string;
  followUpDate?: string;
  assignedAgentId?: string;
  assignedAgentName?: string;
  notes: RealEstateLeadNote[];
  createdAt: string;
  updatedAt: string;
}

export interface RealEstateDeal {
  id: string;
  shopId: string;
  propertyId?: string;
  propertyTitle: string;
  leadId?: string;
  clientName: string;
  clientPhone?: string;
  dealType: RealEstatePurpose;
  dealAmount: number;
  commissionPercent: number;
  commissionAmount: number;
  agentId?: string;
  agentName?: string;
  agentShareAmount?: number;
  closedAt: string;
  notes?: string;
  createdAt: string;
}

export interface RealEstateAgencyConfig {
  licenseNumber?: string;
  tagline?: string;
  primaryCity?: string;
  serviceAreas?: string[];
  defaultCommissionPercent?: number;
  agencyVerified?: boolean;
  autoSubmitForApproval?: boolean;
}
