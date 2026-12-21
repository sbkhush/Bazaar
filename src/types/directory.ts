import type { BusinessType, ShopStatus } from './index';

export type DirectoryLifecycleStatus =
  | 'draft'
  | 'submitted'
  | 'pending_review'
  | 'approved'
  | 'published'
  | 'rejected'
  | 'suspended'
  | 'archived';

export type DirectorySectionKey =
  | 'featured'
  | 'popular_near_you'
  | 'shops_retailers'
  | 'restaurants_food'
  | 'professional_services'
  | 'property_real_estate'
  | 'automotive_workshops'
  | 'health_beauty_fitness'
  | 'recently_added';

export type DirectoryParentCategoryId =
  | 'retail_shopping'
  | 'food_restaurants'
  | 'home_professional_services'
  | 'automotive'
  | 'property_real_estate'
  | 'health_beauty'
  | 'technology_repair'
  | 'other_businesses';

export interface DirectorySubcategory {
  id: string;
  parentId: DirectoryParentCategoryId;
  name: string;
  slug: string;
  description?: string;
  businessTypes?: BusinessType[];
  legacyAliases?: string[];
  order: number;
  isActive: boolean;
}

export interface DirectoryCategoryConfig {
  id: DirectoryParentCategoryId | string;
  name: string;
  slug: string;
  shortDescription: string;
  iconKey:
    | 'shopping_bag'
    | 'utensils'
    | 'wrench'
    | 'car'
    | 'building'
    | 'heart_pulse'
    | 'cpu'
    | 'briefcase';
  sectionKey: DirectorySectionKey;
  order: number;
  isActive: boolean;
  subcategories: DirectorySubcategory[];
  mergedIntoId?: string | null;
  updatedAt?: string;
  updatedBy?: string;
}

export interface UnifiedDirectoryListing {
  id: string;
  shopId: string;
  slug: string;
  source: 'shops_public' | 'serviceProviders' | 'merged';
  name: string;
  businessType: BusinessType | string;
  mainCategoryId: DirectoryParentCategoryId | 'unmapped';
  mainCategoryName: string;
  subcategoryId?: string;
  subcategoryName: string;
  needsAdminReview: boolean;
  shortDescription: string;
  logoUrl?: string;
  coverImageUrl?: string;
  city: string;
  area?: string;
  province?: string;
  publicContactPhone?: string;
  publicWhatsApp?: string;
  publicUrl: string;
  actionLabel: string;
  actionUrl: string;
  shopStatus: ShopStatus;
  directoryStatus: DirectoryLifecycleStatus;
  isVerified: boolean;
  isFeatured: boolean;
  featuredStartAt?: string | null;
  featuredEndAt?: string | null;
  featuredPriority: number;
  featuredSections: DirectorySectionKey[];
  sectionKey: DirectorySectionKey;
  hasProducts: boolean;
  hasMenu: boolean;
  hasServices: boolean;
  hasProperties: boolean;
  ratingAvg?: number;
  ratingCount?: number;
  searchText: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DirectoryReportRecord {
  id: string;
  shopId: string;
  businessName: string;
  businessSlug: string;
  reason: string;
  reporterName?: string;
  reporterContact?: string;
  status: 'open' | 'reviewed' | 'resolved' | 'dismissed';
  adminNote?: string;
  createdAt: string;
  updatedAt?: string;
  reviewedBy?: string;
}

export interface DirectoryAuditLogRecord {
  id: string;
  action:
    | 'approve_listing'
    | 'publish_listing'
    | 'reject_listing'
    | 'suspend_listing'
    | 'archive_listing'
    | 'set_featured'
    | 'remove_featured'
    | 'update_featured_schedule'
    | 'update_category_mapping'
    | 'create_category'
    | 'update_category'
    | 'disable_category'
    | 'merge_category'
    | 'review_report'
    | 'flag_duplicate';
  targetType: 'listing' | 'category' | 'report';
  targetId: string;
  targetName: string;
  actorUid: string;
  actorEmail: string;
  previousValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  note?: string;
  createdAt: string;
}

export interface DirectoryQueryFilters {
  search?: string;
  mainCategoryId?: DirectoryParentCategoryId | string;
  subcategoryId?: string;
  city?: string;
  area?: string;
  businessType?: string;
  featuredOnly?: boolean;
  verifiedOnly?: boolean;
  sortBy?: 'featured' | 'newest' | 'name';
}
