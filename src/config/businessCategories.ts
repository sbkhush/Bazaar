import { BusinessType } from '../types';
import { normalizeBusinessType } from './industryConfig';
import { FEATURE_FLAGS } from './featureFlags';

export type MainBusinessCategoryId =
  | 'retail_shopping'
  | 'food_hospitality'
  | 'property_real_estate'
  | 'home_professional_services'
  | 'health_fitness'
  | 'automotive';

export interface MainBusinessCategory {
  id: MainBusinessCategoryId;
  name: string;
  shortDescription: string;
  iconKey: 'shopping_bag' | 'utensils' | 'building' | 'wrench' | 'heart_pulse' | 'car';
  businessTypes: BusinessType[];
}

/**
 * Exact 6 main categories organizing all 22 BusinessType IDs without renaming
 * or removing any existing business type identifier.
 */
export const MAIN_BUSINESS_CATEGORIES: MainBusinessCategory[] = [
  {
    id: 'retail_shopping',
    name: 'Retail & Shopping',
    shortDescription: 'Shops, online stores, wholesale, distribution, home sellers & daily vendors.',
    iconKey: 'shopping_bag',
    businessTypes: [
      'general_store',
      'clothing',
      'cosmetics',
      'electronics',
      'other_retail',
      'wholesaler',
      'distributor',
      'micro_vendor',
      'home_seller',
    ],
  },
  {
    id: 'food_hospitality',
    name: 'Food & Hospitality',
    shortDescription: 'Restaurants, cafes, dine-in QR ordering & fresh dairy delivery.',
    iconKey: 'utensils',
    businessTypes: ['restaurant', 'milk_shop'],
  },
  {
    id: 'property_real_estate',
    name: 'Property & Real Estate',
    shortDescription: 'Property agencies, dealers, plots, rentals, CRM leads & public listings.',
    iconKey: 'building',
    businessTypes: ['real_estate'],
  },
  {
    id: 'home_professional_services',
    name: 'Home & Professional Services',
    shortDescription: 'On-demand technicians, home services marketplace, repair labs & pros.',
    iconKey: 'wrench',
    businessTypes: ['home_services', 'service_provider', 'repair_service', 'mobile_repair'],
  },
  {
    id: 'health_fitness',
    name: 'Health & Fitness',
    shortDescription: 'Pharmacies, medical clinics, gyms, fitness clubs & grooming salons.',
    iconKey: 'heart_pulse',
    businessTypes: ['pharmacy', 'clinic', 'gym', 'barber_shop'],
  },
  {
    id: 'automotive',
    name: 'Automotive',
    shortDescription: 'Car dealerships, showrooms, car washes & auto detailing centers.',
    iconKey: 'car',
    businessTypes: ['car_dealer', 'carwash'],
  },
];

export function findMainCategoryForBusinessType(
  businessType?: BusinessType | string | null
): MainBusinessCategory | null {
  const normalized = normalizeBusinessType(businessType);
  if (!normalized) return null;
  return MAIN_BUSINESS_CATEGORIES.find((cat) => cat.businessTypes.includes(normalized)) || null;
}

export function getMainCategoryForBusinessType(
  businessType: BusinessType | string
): MainBusinessCategory {
  return findMainCategoryForBusinessType(businessType) || MAIN_BUSINESS_CATEGORIES[0];
}

export interface BusinessTypeSearchOption {
  value: BusinessType;
  label: string;
  description: string;
}

export function getVisibleMainBusinessCategories(
  includeHidden = false
): MainBusinessCategory[] {
  if (includeHidden || FEATURE_FLAGS.REAL_ESTATE_ENABLED) {
    return MAIN_BUSINESS_CATEGORIES;
  }
  return MAIN_BUSINESS_CATEGORIES.filter((cat) => cat.id !== 'property_real_estate');
}

export function searchMainBusinessCategories(
  query: string,
  options: BusinessTypeSearchOption[],
  includeHidden = true
): { category: MainBusinessCategory; matchingOptions: BusinessTypeSearchOption[] }[] {
  const q = query.trim().toLowerCase();
  const optionMap = new Map(options.map((o) => [o.value, o]));
  const categories =
    includeHidden || FEATURE_FLAGS.REAL_ESTATE_ENABLED
      ? MAIN_BUSINESS_CATEGORIES
      : MAIN_BUSINESS_CATEGORIES.filter((cat) => cat.id !== 'property_real_estate');

  return categories.map((category) => {
    const categoryOptions = category.businessTypes
      .map((bt) => optionMap.get(bt))
      .filter((o): o is BusinessTypeSearchOption => Boolean(o));

    if (!q) {
      return { category, matchingOptions: categoryOptions };
    }

    const catMatches =
      category.name.toLowerCase().includes(q) ||
      category.shortDescription.toLowerCase().includes(q);

    const matchingOptions = catMatches
      ? categoryOptions
      : categoryOptions.filter(
          (opt) =>
            opt.label.toLowerCase().includes(q) ||
            opt.description.toLowerCase().includes(q) ||
            opt.value.toLowerCase().replace(/_/g, ' ').includes(q)
        );

    return { category, matchingOptions };
  }).filter((entry) => entry.matchingOptions.length > 0);
}
