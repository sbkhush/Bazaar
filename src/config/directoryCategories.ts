import type { BusinessType } from '../types';
import type {
  DirectoryCategoryConfig,
  DirectoryLifecycleStatus,
  DirectoryParentCategoryId,
  DirectorySectionKey,
  UnifiedDirectoryListing,
} from '../types/directory';
import { isKnownBusinessType, normalizeBusinessType } from './industryConfig';

/**
 * Single centralized parent-subcategory taxonomy for the Pakistan-wide
 * SB Khush unified business directory and simplified registration flow.
 * Existing BusinessType IDs are preserved verbatim; legacy category slugs
 * are resolved through LEGACY_CATEGORY_ALIASES without mutating records.
 */
export const DEFAULT_DIRECTORY_CATEGORIES: DirectoryCategoryConfig[] = [
  {
    id: 'retail_shopping',
    name: 'Retail & Shopping',
    slug: 'retail-shopping',
    shortDescription: 'Kiryana, grocery, clothing, cosmetics, electronics, wholesale & local shops.',
    iconKey: 'shopping_bag',
    sectionKey: 'shops_retailers',
    order: 1,
    isActive: true,
    subcategories: [
      {
        id: 'grocery_kiryana',
        parentId: 'retail_shopping',
        name: 'Grocery & Kiryana',
        slug: 'grocery-kiryana',
        description: 'General stores, supermarkets, staples & daily essentials.',
        businessTypes: ['general_store'],
        legacyAliases: ['general_store', 'kiryana', 'grocery', 'supermarket', 'mart'],
        order: 1,
        isActive: true,
      },
      {
        id: 'clothing_fashion',
        parentId: 'retail_shopping',
        name: 'Clothing & Fashion',
        slug: 'clothing-fashion',
        description: 'Apparel, eastern wear, footwear & accessories.',
        businessTypes: ['clothing'],
        legacyAliases: ['clothing', 'fashion', 'boutique', 'garments', 'apparel'],
        order: 2,
        isActive: true,
      },
      {
        id: 'cosmetics_beauty',
        parentId: 'retail_shopping',
        name: 'Cosmetics & Beauty Products',
        slug: 'cosmetics-beauty',
        description: 'Skincare, makeup, perfumes & personal care stores.',
        businessTypes: ['cosmetics'],
        legacyAliases: ['cosmetics', 'beauty-products', 'makeup', 'skincare', 'fragrances'],
        order: 3,
        isActive: true,
      },
      {
        id: 'electronics_mobile',
        parentId: 'retail_shopping',
        name: 'Electronics & Mobile',
        slug: 'electronics-mobile',
        description: 'Smartphones, gadgets, home appliances & accessories.',
        businessTypes: ['electronics'],
        legacyAliases: ['electronics', 'mobile-shop', 'gadgets', 'appliances'],
        order: 4,
        isActive: true,
      },
      {
        id: 'wholesale_distribution',
        parentId: 'retail_shopping',
        name: 'Wholesale & Distribution',
        slug: 'wholesale-distribution',
        description: 'Bulk suppliers, mandi traders & distribution agencies.',
        businessTypes: ['wholesaler', 'distributor'],
        legacyAliases: ['wholesaler', 'distributor', 'wholesale', 'bulk-trade', 'mandi'],
        order: 5,
        isActive: true,
      },
      {
        id: 'other_retail',
        parentId: 'retail_shopping',
        name: 'Other Retail',
        slug: 'other-retail',
        description: 'Specialty stores, bookshops, gifts, micro vendors & home sellers.',
        businessTypes: ['other_retail', 'micro_vendor', 'home_seller'],
        legacyAliases: ['other_retail', 'micro_vendor', 'home_seller', 'specialty-retail', 'general-retail'],
        order: 6,
        isActive: true,
      },
    ],
  },
  {
    id: 'food_restaurants',
    name: 'Food & Restaurants',
    slug: 'food-restaurants',
    shortDescription: 'Restaurants, cafes, bakeries, fast food, home kitchens & fresh dairy.',
    iconKey: 'utensils',
    sectionKey: 'restaurants_food',
    order: 2,
    isActive: true,
    subcategories: [
      {
        id: 'restaurants',
        parentId: 'food_restaurants',
        name: 'Restaurants',
        slug: 'restaurants',
        description: 'Dine-in restaurants, BBQ, Pakistani & family dining.',
        businessTypes: ['restaurant'],
        legacyAliases: ['restaurant', 'restaurants', 'dine-in', 'bbq', 'desi-food'],
        order: 1,
        isActive: true,
      },
      {
        id: 'fast_food',
        parentId: 'food_restaurants',
        name: 'Fast Food',
        slug: 'fast-food',
        description: 'Burgers, pizza, shawarma, fries & takeaway counters.',
        legacyAliases: ['fast-food', 'pizza', 'burgers', 'takeaway'],
        order: 2,
        isActive: true,
      },
      {
        id: 'cafes',
        parentId: 'food_restaurants',
        name: 'Cafes',
        slug: 'cafes',
        description: 'Coffee shops, chai spots, lounges & dessert bars.',
        legacyAliases: ['cafe', 'cafes', 'coffee-shop', 'chai'],
        order: 3,
        isActive: true,
      },
      {
        id: 'bakeries',
        parentId: 'food_restaurants',
        name: 'Bakeries',
        slug: 'bakeries',
        description: 'Cakes, bread, pastries, sweets & mithai shops.',
        legacyAliases: ['bakery', 'bakeries', 'sweets', 'mithai'],
        order: 4,
        isActive: true,
      },
      {
        id: 'home_food',
        parentId: 'food_restaurants',
        name: 'Home Food & Dairy',
        slug: 'home-food',
        description: 'Fresh milk shops, dairy stores, tiffin & homemade food.',
        businessTypes: ['milk_shop'],
        legacyAliases: ['milk_shop', 'dairy', 'milk-shop', 'home-food', 'tiffin', 'catering'],
        order: 5,
        isActive: true,
      },
    ],
  },
  {
    id: 'home_professional_services',
    name: 'Home & Professional Services',
    slug: 'home-professional-services',
    shortDescription: 'Plumbers, electricians, AC & HVAC, solar, carpentry, cleaning & pest control.',
    iconKey: 'wrench',
    sectionKey: 'professional_services',
    order: 3,
    isActive: true,
    subcategories: [
      {
        id: 'plumbing',
        parentId: 'home_professional_services',
        name: 'Plumbing',
        slug: 'plumbing',
        description: 'Pipe repair, leak fixes, water tanks, motors & sanitary work.',
        legacyAliases: ['plumber', 'plumbing', 'plumbing-services'],
        order: 1,
        isActive: true,
      },
      {
        id: 'electrical',
        parentId: 'home_professional_services',
        name: 'Electrical',
        slug: 'electrical',
        description: 'Home wiring, UPS, breakers, switches & fault diagnostics.',
        legacyAliases: ['electrician', 'electrical', 'electrical-services', 'ups-inverter'],
        order: 2,
        isActive: true,
      },
      {
        id: 'ac_hvac',
        parentId: 'home_professional_services',
        name: 'AC & HVAC',
        slug: 'ac-hvac',
        description: 'AC installation, gas refill, servicing & chiller/HVAC maintenance.',
        legacyAliases: [
          'ac-hvac',
          'ac-technician',
          'ac-repair',
          'hvac',
          'hvac-technician',
          'ac-and-hvac',
        ],
        order: 3,
        isActive: true,
      },
      {
        id: 'solar_installation',
        parentId: 'home_professional_services',
        name: 'Solar Installation',
        slug: 'solar-installation',
        description: 'Solar panels, hybrid inverters, net metering & maintenance.',
        legacyAliases: ['solar', 'solar-energy', 'solar-installation', 'solar-technician'],
        order: 4,
        isActive: true,
      },
      {
        id: 'carpentry',
        parentId: 'home_professional_services',
        name: 'Carpentry',
        slug: 'carpentry',
        description: 'Furniture repair, doors, cabinets, locks & custom woodwork.',
        legacyAliases: ['carpenter', 'carpentry', 'woodwork', 'furniture-repair'],
        order: 5,
        isActive: true,
      },
      {
        id: 'painting',
        parentId: 'home_professional_services',
        name: 'Painting',
        slug: 'painting',
        description: 'Interior, exterior, wall texture & waterproofing paint work.',
        legacyAliases: ['painter', 'painting', 'paint-services', 'wall-painting'],
        order: 6,
        isActive: true,
      },
      {
        id: 'cleaning',
        parentId: 'home_professional_services',
        name: 'Cleaning',
        slug: 'cleaning',
        description: 'Home cleaning, deep cleaning, sofa, carpet & water tank wash.',
        legacyAliases: [
          'cleaning',
          'home-cleaning',
          'deep-cleaning',
          'house-cleaning',
          'sofa-cleaning',
          'carpet-cleaning',
          'water-tank-cleaning',
        ],
        order: 7,
        isActive: true,
      },
      {
        id: 'pest_control',
        parentId: 'home_professional_services',
        name: 'Pest Control',
        slug: 'pest-control',
        description: 'Termite proofing, fumigation & insect control treatments.',
        legacyAliases: ['pest-control', 'fumigation', 'termite-control'],
        order: 8,
        isActive: true,
      },
      {
        id: 'appliance_repair',
        parentId: 'home_professional_services',
        name: 'Appliance Repair',
        slug: 'appliance-repair',
        description: 'Fridge, washing machine, microwave, oven & geyser repair.',
        businessTypes: ['repair_service'],
        legacyAliases: [
          'repair_service',
          'home-appliance-repair',
          'appliance-repair',
          'fridge-repair',
          'washing-machine-repair',
        ],
        order: 9,
        isActive: true,
      },
      {
        id: 'other_home_services',
        parentId: 'home_professional_services',
        name: 'Other Home Services',
        slug: 'other-home-services',
        description: 'CCTV, networking, moving, tutoring, event & custom services.',
        businessTypes: ['home_services', 'service_provider'],
        legacyAliases: [
          'home_services',
          'service_provider',
          'cctv-security',
          'internet-networking',
          'moving-shifting',
          'tutors-education',
          'custom-service',
          'other-home-services',
        ],
        order: 10,
        isActive: true,
      },
    ],
  },
  {
    id: 'automotive',
    name: 'Automotive',
    slug: 'automotive',
    shortDescription: 'Mechanics, denting & painting, auto electricians, car wash, parts & dealers.',
    iconKey: 'car',
    sectionKey: 'automotive_workshops',
    order: 4,
    isActive: true,
    subcategories: [
      {
        id: 'car_mechanics',
        parentId: 'automotive',
        name: 'Car Mechanics',
        slug: 'car-mechanics',
        description: 'Engine tuning, suspension, oil change & roadside assistance.',
        legacyAliases: ['mechanic', 'car-mechanic', 'auto-mechanic', 'workshop', 'mechanics'],
        order: 1,
        isActive: true,
      },
      {
        id: 'denting_painting',
        parentId: 'automotive',
        name: 'Denting & Painting',
        slug: 'denting-painting',
        description: 'Body repair, bumper alignment, booth paint & rust protection.',
        legacyAliases: ['denting', 'painting-auto', 'denting-painting', 'body-shop'],
        order: 2,
        isActive: true,
      },
      {
        id: 'auto_electricians',
        parentId: 'automotive',
        name: 'Auto Electricians',
        slug: 'auto-electricians',
        description: 'Car wiring, EFI scanning, batteries, starters & car AC.',
        legacyAliases: ['auto-electrician', 'car-electrician', 'efi-tuning', 'car-ac'],
        order: 3,
        isActive: true,
      },
      {
        id: 'car_wash',
        parentId: 'automotive',
        name: 'Car Wash & Detailing',
        slug: 'car-wash',
        description: 'Service stations, interior detailing, ceramic coating & polish.',
        businessTypes: ['carwash'],
        legacyAliases: ['carwash', 'car-wash', 'detailing', 'service-station'],
        order: 4,
        isActive: true,
      },
      {
        id: 'auto_parts',
        parentId: 'automotive',
        name: 'Auto Parts',
        slug: 'auto-parts',
        description: 'Spare parts, tyres, oils, lubricants & car accessories.',
        legacyAliases: ['auto-parts', 'spare-parts-auto', 'car-accessories', 'tyres'],
        order: 5,
        isActive: true,
      },
      {
        id: 'car_dealers',
        parentId: 'automotive',
        name: 'Car Dealers',
        slug: 'car-dealers',
        description: 'Used & new car showrooms, buying, selling & exchange.',
        businessTypes: ['car_dealer'],
        legacyAliases: ['car_dealer', 'car-dealer', 'showroom', 'used-cars'],
        order: 6,
        isActive: true,
      },
    ],
  },
  {
    id: 'property_real_estate',
    name: 'Property & Real Estate',
    slug: 'property-real-estate',
    shortDescription: 'Property dealers, real estate agencies, plots, houses & rental consultants.',
    iconKey: 'building',
    sectionKey: 'property_real_estate',
    order: 5,
    isActive: true,
    subcategories: [
      {
        id: 'property_dealers',
        parentId: 'property_real_estate',
        name: 'Property Dealers',
        slug: 'property-dealers',
        description: 'Residential & commercial buying, selling & rentals.',
        businessTypes: ['real_estate'],
        legacyAliases: ['real_estate', 'property-dealer', 'property-dealers', 'estate-dealer'],
        order: 1,
        isActive: true,
      },
      {
        id: 'real_estate_agencies',
        parentId: 'property_real_estate',
        name: 'Real Estate Agencies',
        slug: 'real-estate-agencies',
        description: 'Licensed real estate brokerages & project marketing firms.',
        legacyAliases: ['real-estate-agency', 'agency', 'brokerage'],
        order: 2,
        isActive: true,
      },
      {
        id: 'property_consultants',
        parentId: 'property_real_estate',
        name: 'Property Consultants',
        slug: 'property-consultants',
        description: 'Plot advisory, commercial leasing & investment guidance.',
        legacyAliases: ['property-consultant', 'property-advisory', 'real-estate-consultant'],
        order: 3,
        isActive: true,
      },
    ],
  },
  {
    id: 'health_beauty',
    name: 'Health & Beauty',
    slug: 'health-beauty',
    shortDescription: 'Clinics, pharmacies, salons, barber shops & gyms across Pakistan.',
    iconKey: 'heart_pulse',
    sectionKey: 'health_beauty_fitness',
    order: 6,
    isActive: true,
    subcategories: [
      {
        id: 'clinics',
        parentId: 'health_beauty',
        name: 'Clinics',
        slug: 'clinics',
        description: 'Medical clinics, dental centers & diagnostic consultations.',
        businessTypes: ['clinic'],
        legacyAliases: ['clinic', 'medical-center', 'dental-clinic'],
        order: 1,
        isActive: true,
      },
      {
        id: 'pharmacies',
        parentId: 'health_beauty',
        name: 'Pharmacies',
        slug: 'pharmacies',
        description: 'Medical stores, OTC essentials & wellness supplies.',
        businessTypes: ['pharmacy'],
        legacyAliases: ['pharmacy', 'medical-store', 'chemist'],
        order: 2,
        isActive: true,
      },
      {
        id: 'salons',
        parentId: 'health_beauty',
        name: 'Salons',
        slug: 'salons',
        description: 'Beauty parlors, skincare studios & bridal grooming.',
        legacyAliases: ['salon', 'beauty-parlor', 'parlor', 'beauty-salon'],
        order: 3,
        isActive: true,
      },
      {
        id: 'barbers',
        parentId: 'health_beauty',
        name: 'Barbers',
        slug: 'barbers',
        description: 'Men’s salons, haircuts, beard styling & grooming.',
        businessTypes: ['barber_shop'],
        legacyAliases: ['barber_shop', 'barber', 'mens-salon'],
        order: 4,
        isActive: true,
      },
      {
        id: 'gyms',
        parentId: 'health_beauty',
        name: 'Gyms & Fitness',
        slug: 'gyms',
        description: 'Fitness clubs, training studios & strength centers.',
        businessTypes: ['gym'],
        legacyAliases: ['gym', 'fitness', 'fitness-center'],
        order: 5,
        isActive: true,
      },
    ],
  },
  {
    id: 'technology_repair',
    name: 'Technology & Repair',
    slug: 'technology-repair',
    shortDescription: 'Mobile repair labs, computer repair & electronics servicing.',
    iconKey: 'cpu',
    sectionKey: 'professional_services',
    order: 7,
    isActive: true,
    subcategories: [
      {
        id: 'mobile_repair',
        parentId: 'technology_repair',
        name: 'Mobile Repair',
        slug: 'mobile-repair',
        description: 'Smartphone screens, batteries, boards & software repair.',
        businessTypes: ['mobile_repair'],
        legacyAliases: ['mobile_repair', 'phone-repair', 'mobile-repair'],
        order: 1,
        isActive: true,
      },
      {
        id: 'computer_repair',
        parentId: 'technology_repair',
        name: 'Computer Repair',
        slug: 'computer-repair',
        description: 'Laptops, desktops, SSD upgrades, printers & networking.',
        legacyAliases: ['computer-repair', 'laptop-repair', 'pc-repair', 'it-repair'],
        order: 2,
        isActive: true,
      },
      {
        id: 'electronics_repair',
        parentId: 'technology_repair',
        name: 'Electronics Repair',
        slug: 'electronics-repair',
        description: 'LED TVs, inverters, audio gear & circuit board servicing.',
        legacyAliases: ['electronics-repair', 'tv-repair', 'inverter-repair'],
        order: 3,
        isActive: true,
      },
    ],
  },
  {
    id: 'other_businesses',
    name: 'Other Businesses',
    slug: 'other-businesses',
    shortDescription: 'Additional approved shops, consultants & custom Pakistani businesses.',
    iconKey: 'briefcase',
    sectionKey: 'recently_added',
    order: 8,
    isActive: true,
    subcategories: [
      {
        id: 'general_business',
        parentId: 'other_businesses',
        name: 'Custom / General Business',
        slug: 'general-business',
        description: 'Businesses categorized under custom local specialties.',
        legacyAliases: ['other', 'general-business', 'custom'],
        order: 1,
        isActive: true,
      },
    ],
  },
];

export const DIRECTORY_SECTION_LABELS: Record<DirectorySectionKey, string> = {
  featured: 'Featured Businesses',
  popular_near_you: 'Popular Businesses Near You',
  shops_retailers: 'Shops & Retailers',
  restaurants_food: 'Restaurants & Food',
  professional_services: 'Professional Services',
  property_real_estate: 'Property & Real Estate',
  automotive_workshops: 'Automotive & Workshops',
  health_beauty_fitness: 'Health, Beauty & Fitness',
  recently_added: 'Recently Added Businesses',
};

export interface LegacyMigrationEntry {
  legacyId: string;
  targetParentId: DirectoryParentCategoryId;
  targetSubcategoryId: string;
  reason: string;
}

/**
 * Audit-friendly explicit mapping from legacy businessType / service category IDs
 * into the unified 8-category directory hierarchy.
 */
export const LEGACY_TO_UNIFIED_MAPPING: LegacyMigrationEntry[] = [
  { legacyId: 'general_store', targetParentId: 'retail_shopping', targetSubcategoryId: 'grocery_kiryana', reason: 'Direct Kiryana/Grocery match' },
  { legacyId: 'clothing', targetParentId: 'retail_shopping', targetSubcategoryId: 'clothing_fashion', reason: 'Direct Clothing & Fashion match' },
  { legacyId: 'cosmetics', targetParentId: 'retail_shopping', targetSubcategoryId: 'cosmetics_beauty', reason: 'Direct Cosmetics & Beauty match' },
  { legacyId: 'electronics', targetParentId: 'retail_shopping', targetSubcategoryId: 'electronics_mobile', reason: 'Direct Electronics & Mobile match' },
  { legacyId: 'wholesaler', targetParentId: 'retail_shopping', targetSubcategoryId: 'wholesale_distribution', reason: 'Merged Wholesale & Distributor' },
  { legacyId: 'distributor', targetParentId: 'retail_shopping', targetSubcategoryId: 'wholesale_distribution', reason: 'Merged Wholesale & Distributor' },
  { legacyId: 'micro_vendor', targetParentId: 'retail_shopping', targetSubcategoryId: 'other_retail', reason: 'Grouped under Other Retail' },
  { legacyId: 'home_seller', targetParentId: 'retail_shopping', targetSubcategoryId: 'other_retail', reason: 'Grouped under Other Retail' },
  { legacyId: 'other_retail', targetParentId: 'retail_shopping', targetSubcategoryId: 'other_retail', reason: 'Direct Other Retail match' },
  { legacyId: 'restaurant', targetParentId: 'food_restaurants', targetSubcategoryId: 'restaurants', reason: 'Direct Restaurants match' },
  { legacyId: 'milk_shop', targetParentId: 'food_restaurants', targetSubcategoryId: 'home_food', reason: 'Grouped under Home Food & Dairy' },
  { legacyId: 'home-cleaning', targetParentId: 'home_professional_services', targetSubcategoryId: 'cleaning', reason: 'Merged cleaning variants' },
  { legacyId: 'deep-cleaning', targetParentId: 'home_professional_services', targetSubcategoryId: 'cleaning', reason: 'Merged cleaning variants' },
  { legacyId: 'ac-technician', targetParentId: 'home_professional_services', targetSubcategoryId: 'ac_hvac', reason: 'Merged AC & HVAC variants' },
  { legacyId: 'hvac-technician', targetParentId: 'home_professional_services', targetSubcategoryId: 'ac_hvac', reason: 'Merged AC & HVAC variants' },
  { legacyId: 'home-appliance-repair', targetParentId: 'home_professional_services', targetSubcategoryId: 'appliance_repair', reason: 'Grouped under Appliance Repair' },
  { legacyId: 'repair_service', targetParentId: 'home_professional_services', targetSubcategoryId: 'appliance_repair', reason: 'Mapped Repair Center to Appliance Repair' },
  { legacyId: 'home_services', targetParentId: 'home_professional_services', targetSubcategoryId: 'other_home_services', reason: 'Default parent for multi-skill service providers' },
  { legacyId: 'service_provider', targetParentId: 'home_professional_services', targetSubcategoryId: 'other_home_services', reason: 'General service provider mapping' },
  { legacyId: 'carwash', targetParentId: 'automotive', targetSubcategoryId: 'car_wash', reason: 'Direct Car Wash match' },
  { legacyId: 'car_dealer', targetParentId: 'automotive', targetSubcategoryId: 'car_dealers', reason: 'Direct Car Dealers match' },
  { legacyId: 'real_estate', targetParentId: 'property_real_estate', targetSubcategoryId: 'property_dealers', reason: 'Direct Property Dealers match' },
  { legacyId: 'clinic', targetParentId: 'health_beauty', targetSubcategoryId: 'clinics', reason: 'Direct Clinics match' },
  { legacyId: 'pharmacy', targetParentId: 'health_beauty', targetSubcategoryId: 'pharmacies', reason: 'Consolidated under Health & Beauty → Pharmacies' },
  { legacyId: 'barber_shop', targetParentId: 'health_beauty', targetSubcategoryId: 'barbers', reason: 'Direct Barbers match' },
  { legacyId: 'gym', targetParentId: 'health_beauty', targetSubcategoryId: 'gyms', reason: 'Direct Gyms & Fitness match' },
  { legacyId: 'mobile_repair', targetParentId: 'technology_repair', targetSubcategoryId: 'mobile_repair', reason: 'Moved to Technology & Repair → Mobile Repair' },
];

export interface ResolvedDirectoryCategory {
  mainCategoryId: DirectoryParentCategoryId | 'unmapped';
  mainCategoryName: string;
  subcategoryId?: string;
  subcategoryName: string;
  sectionKey: DirectorySectionKey;
  needsAdminReview: boolean;
}

/**
 * Resolves a businessType + optional explicit category/subcategory slug into the
 * unified directory taxonomy. NEVER silently reassigns unknown types to General Store;
 * instead flags them with `needsAdminReview: true`.
 */
export function resolveDirectoryCategory(
  businessType?: string | null,
  explicitMainCategoryId?: string | null,
  explicitSubcategoryIdOrAlias?: string | null,
  serviceCategoryIds?: string[] | null,
  categories: DirectoryCategoryConfig[] = DEFAULT_DIRECTORY_CATEGORIES
): ResolvedDirectoryCategory {
  // 1. Follow any admin-configured merge target for explicitMainCategoryId
  if (explicitMainCategoryId) {
    const directParent = categories.find((c) => c.id === explicitMainCategoryId || c.slug === explicitMainCategoryId);
    const resolvedParent = directParent?.mergedIntoId
      ? categories.find((c) => c.id === directParent.mergedIntoId)
      : directParent;
    if (resolvedParent && resolvedParent.isActive) {
      const sub = explicitSubcategoryIdOrAlias
        ? resolvedParent.subcategories.find(
            (s) =>
              s.id === explicitSubcategoryIdOrAlias ||
              s.slug === explicitSubcategoryIdOrAlias ||
              s.legacyAliases?.includes(explicitSubcategoryIdOrAlias.toLowerCase())
          )
        : undefined;
      return {
        mainCategoryId: resolvedParent.id as DirectoryParentCategoryId,
        mainCategoryName: resolvedParent.name,
        subcategoryId: sub?.id,
        subcategoryName: sub?.name || resolvedParent.name,
        sectionKey: resolvedParent.sectionKey,
        needsAdminReview: false,
      };
    }
  }

  // 2. Check explicit subcategory or service category aliases (great for plumbers, mechanics, AC techs!)
  const candidates = [
    explicitSubcategoryIdOrAlias,
    ...(Array.isArray(serviceCategoryIds) ? serviceCategoryIds : []),
  ]
    .filter((v): v is string => Boolean(v && v.trim()))
    .map((v) => v.trim().toLowerCase());

  for (const cand of candidates) {
    for (const parent of categories) {
      if (!parent.isActive) continue;
      for (const sub of parent.subcategories) {
        if (!sub.isActive) continue;
        if (
          sub.id.toLowerCase() === cand ||
          sub.slug.toLowerCase() === cand ||
          sub.legacyAliases?.some((a) => a.toLowerCase() === cand)
        ) {
          return {
            mainCategoryId: parent.id as DirectoryParentCategoryId,
            mainCategoryName: parent.name,
            subcategoryId: sub.id,
            subcategoryName: sub.name,
            sectionKey: parent.sectionKey,
            needsAdminReview: false,
          };
        }
      }
    }
  }

  // 3. Match canonical BusinessType ID
  const rawType = String(businessType || '').trim().toLowerCase();
  const normalizedType = normalizeBusinessType(rawType);
  if (normalizedType && isKnownBusinessType(normalizedType)) {
    for (const parent of categories) {
      if (!parent.isActive) continue;
      for (const sub of parent.subcategories) {
        if (!sub.isActive) continue;
        if (sub.businessTypes?.includes(normalizedType)) {
          return {
            mainCategoryId: parent.id as DirectoryParentCategoryId,
            mainCategoryName: parent.name,
            subcategoryId: sub.id,
            subcategoryName: sub.name,
            sectionKey: parent.sectionKey,
            needsAdminReview: false,
          };
        }
      }
    }
  }

  // 4. Unknown category -> flag for Super Admin review instead of guessing General Store
  return {
    mainCategoryId: 'unmapped',
    mainCategoryName: 'Needs Admin Review',
    subcategoryId: undefined,
    subcategoryName: rawType ? rawType.replace(/_/g, ' ') : 'Unassigned Category',
    sectionKey: 'recently_added',
    needsAdminReview: true,
  };
}

const BLOCKED_DIRECTORY_STATUSES = new Set<DirectoryLifecycleStatus>([
  'draft',
  'submitted',
  'pending_review',
  'rejected',
  'suspended',
  'archived',
]);

/**
 * Enforces strict public directory visibility:
 * - shopStatus must be 'active'
 * - If directoryStatus is explicitly set, it must be 'approved' or 'published'
 *   (legacy active shops without directoryStatus remain visible for safe backward compatibility)
 */
export function isDirectoryListingPubliclyVisible(
  listing: Pick<UnifiedDirectoryListing, 'shopStatus' | 'directoryStatus'>
): boolean {
  if (listing.shopStatus !== 'active') return false;
  if (BLOCKED_DIRECTORY_STATUSES.has(listing.directoryStatus)) return false;
  return listing.directoryStatus === 'approved' || listing.directoryStatus === 'published';
}

/**
 * Strictly evaluates Featured status including optional start and expiry ISO timestamps.
 */
export function isFeaturedListingActive(
  listing: Pick<UnifiedDirectoryListing, 'isFeatured' | 'featuredStartAt' | 'featuredEndAt'>,
  nowMs: number = Date.now()
): boolean {
  if (!listing.isFeatured) return false;
  if (listing.featuredStartAt) {
    const startMs = Date.parse(listing.featuredStartAt);
    if (Number.isFinite(startMs) && nowMs < startMs) return false;
  }
  if (listing.featuredEndAt) {
    const endMs = Date.parse(listing.featuredEndAt);
    if (Number.isFinite(endMs) && nowMs > endMs) return false;
  }
  return true;
}

/**
 * Returns the default businessType value used when registering a subcategory inside
 * the simplified unified Business Owner flow.
 */
export function resolveBusinessTypeForDirectorySubcategory(
  subcategoryId: string,
  categories: DirectoryCategoryConfig[] = DEFAULT_DIRECTORY_CATEGORIES
): BusinessType {
  for (const parent of categories) {
    const sub = parent.subcategories.find((s) => s.id === subcategoryId || s.slug === subcategoryId);
    if (sub) {
      if (sub.businessTypes && sub.businessTypes.length > 0) {
        return sub.businessTypes[0];
      }
      if (parent.id === 'food_restaurants') return 'restaurant';
      if (parent.id === 'property_real_estate') return 'real_estate';
      if (parent.id === 'home_professional_services') return 'home_services';
      if (parent.id === 'automotive') {
        return sub.id === 'auto_parts' ? 'other_retail' : 'repair_service';
      }
      if (parent.id === 'technology_repair') return 'repair_service';
      if (parent.id === 'health_beauty') {
        return sub.id === 'salons' ? 'barber_shop' : 'service_provider';
      }
      return 'general_store';
    }
  }
  return 'general_store';
}

const DIRECTORY_TO_HOME_SERVICE_CATEGORY_MAP: Record<string, string> = {
  plumbing: 'plumber',
  plumber: 'plumber',
  electrical: 'electrician',
  electrician: 'electrician',
  ac_hvac: 'ac-technician',
  'ac-hvac': 'ac-technician',
  'ac-technician': 'ac-technician',
  'hvac-technician': 'hvac-technician',
  solar_installation: 'solar-installation',
  'solar-installation': 'solar-installation',
  carpentry: 'carpenter',
  carpenter: 'carpenter',
  painting: 'painter',
  painter: 'painter',
  cleaning: 'home-cleaning',
  'home-cleaning': 'home-cleaning',
  'deep-cleaning': 'deep-cleaning',
  pest_control: 'pest-control',
  'pest-control': 'pest-control',
  appliance_repair: 'appliance-repair',
  'appliance-repair': 'appliance-repair',
  other_home_services: 'other-services',
  'other-home-services': 'other-services',
  'other-services': 'other-services',
};

/**
 * Maps a directory subcategory ID (underscore style) to the matching
 * HomeServiceCategory ID (hyphen/singular style) in DEFAULT_HOME_SERVICE_CATEGORIES.
 */
export function mapDirectorySubcategoryToHomeServiceCategoryId(subcategoryId?: string | null): string {
  const key = String(subcategoryId || '').trim().toLowerCase();
  if (!key) return 'other-services';
  return DIRECTORY_TO_HOME_SERVICE_CATEGORY_MAP[key] || 'other-services';
}

const SERVICE_PROFILE_TITLE_MAP: Record<string, string> = {
  plumbing: 'Plumbing Service Profile',
  plumber: 'Plumbing Service Profile',
  electrical: 'Electrical Service Profile',
  electrician: 'Electrical Service Profile',
  ac_hvac: 'AC Service Profile',
  'ac-technician': 'AC Service Profile',
  'hvac-technician': 'AC & HVAC Service Profile',
  solar_installation: 'Solar Service Profile',
  'solar-installation': 'Solar Service Profile',
  carpentry: 'Carpentry Service Profile',
  carpenter: 'Carpentry Service Profile',
  painting: 'Painting Service Profile',
  painter: 'Painting Service Profile',
  cleaning: 'Cleaning Service Profile',
  'home-cleaning': 'Cleaning Service Profile',
  'deep-cleaning': 'Cleaning Service Profile',
  pest_control: 'Pest Control Service Profile',
  'pest-control': 'Pest Control Service Profile',
  appliance_repair: 'Appliance Repair & Jobs Profile',
  'appliance-repair': 'Appliance Repair & Jobs Profile',
  other_home_services: 'Professional Services Profile',
  'other-services': 'Professional Services Profile',
  car_mechanics: 'Auto Mechanic & Repair Profile',
  denting_painting: 'Denting & Painting Profile',
  auto_electricians: 'Auto Electrician Profile',
  mobile_repair: 'Mobile Repair & Jobs Profile',
};

export function getServiceProfileTitle(
  subcategoryId?: string | null,
  businessType?: string | null
): string {
  const subKey = String(subcategoryId || '').trim().toLowerCase();
  if (subKey && SERVICE_PROFILE_TITLE_MAP[subKey]) {
    return SERVICE_PROFILE_TITLE_MAP[subKey];
  }
  const typeKey = String(businessType || '').trim().toLowerCase();
  if (typeKey === 'mobile_repair') return 'Mobile Repair & Jobs Profile';
  if (typeKey === 'repair_service' || typeKey === 'service_repair') return 'Service & Repair Jobs Profile';
  if (typeKey === 'home_services') return 'Service Booking Profile';
  return 'Service Profile';
}

export function getLifecycleStatusLabel(status: DirectoryLifecycleStatus): string {
  switch (status) {
    case 'draft':
      return 'Draft';
    case 'submitted':
      return 'Submitted';
    case 'pending_review':
      return 'Pending Review';
    case 'approved':
      return 'Approved';
    case 'published':
      return 'Published';
    case 'rejected':
      return 'Rejected';
    case 'suspended':
      return 'Suspended';
    case 'archived':
      return 'Archived';
    default:
      return status;
  }
}
