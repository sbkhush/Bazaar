import catBakerySnacks from '../assets/images/cat_bakery_snacks_1797096972845.webp';
import catCarCare from '../assets/images/cat_car_care_1797096974116.webp';
import catFoodRestaurant from '../assets/images/cat_food_restaurant_1797096974415.webp';
import catMobileGadgets from '../assets/images/cat_mobile_gadgets_1797096973671.webp';
import catOilsBeverages from '../assets/images/cat_oils_beverages_1797096972815.webp';
import catSkincareSerums from '../assets/images/cat_skincare_serums_1797096972836.webp';
import solBarberSalon from '../assets/images/solution_barber_salon_1797092963086.webp';
import solChemistMedical from '../assets/images/solution_chemist_medical_1797092961714.webp';
import solClinicMedical from '../assets/images/solution_clinic_medical_1797092962984.webp';
import solClothingStore from '../assets/images/solution_clothing_store_1795085192837.webp';
import solCosmeticsStore from '../assets/images/solution_cosmetics_store_1795085193246.webp';
import solDairyMilk from '../assets/images/solution_dairy_milk_1797092962262.webp';
import solElectronicsStore from '../assets/images/solution_electronics_store_1797092961269.webp';
import solFitnessGym from '../assets/images/solution_fitness_gym_1797092964592.webp';
import solGeneralStore from '../assets/images/solution_general_store_1795085193366.webp';
import solSpecialtyRetail from '../assets/images/solution_specialty_retail_1797093000000.webp';
import { BusinessType, Category } from '../types';
import { FALLBACK_PRODUCT_IMAGE } from '../data/seedData';

export const DEFAULT_CATEGORY_IMAGE_BY_SLUG: Record<string, string> = {
  // General Store / Kiryana & Grocery
  'staples-grains': solGeneralStore,
  'oils-beverages': catOilsBeverages,
  'home-personal-care': solSpecialtyRetail,
  'snacks-bakery': catBakerySnacks,
  grocery: solGeneralStore,
  kiryana: solGeneralStore,
  beverages: catOilsBeverages,
  bakery: catBakerySnacks,

  // Clothing & Fashion
  menswear: solClothingStore,
  womenswear: solClothingStore,
  footwear: solClothingStore,
  accessories: solSpecialtyRetail,
  fashion: solClothingStore,

  // Cosmetics & Beauty
  skincare: catSkincareSerums,
  makeup: solCosmeticsStore,
  'hair-care': catSkincareSerums,
  fragrances: solCosmeticsStore,
  cosmetics: solCosmeticsStore,
  salon: solBarberSalon,

  // Electronics & Gadgets
  'mobile-accessories': catMobileGadgets,
  'smartphones-tablets': solElectronicsStore,
  'computers-peripherals': solElectronicsStore,
  'home-appliances': solElectronicsStore,
  electronics: solElectronicsStore,

  // Pharmacy & Healthcare
  'otc-relief': solChemistMedical,
  'vitamins-supplements': solClinicMedical,
  'baby-care': solChemistMedical,
  'medical-devices': solClinicMedical,
  pharmacy: solChemistMedical,

  // Milk & Dairy Store
  'fresh-milk': solDairyMilk,
  'yogurt-dahi': solDairyMilk,
  'yogurt-lassi': solDairyMilk,
  'butter-cream': solDairyMilk,
  'butter-ghee': solDairyMilk,
  'desi-ghee-paneer': solDairyMilk,
  'cheese-paneer': solDairyMilk,
  dairy: solDairyMilk,

  // Food, Services, Automotive, Fitness & Specialty Retail
  restaurant: catFoodRestaurant,
  food: catFoodRestaurant,
  'car-accessories': catCarCare,
  'auto-repair': catCarCare,
  carwash: catCarCare,
  car_dealer: catCarCare,
  barber: solBarberSalon,
  'barber-shop': solBarberSalon,
  gym: solFitnessGym,
  fitness: solFitnessGym,
  'featured-essentials': solSpecialtyRetail,
  'new-arrivals': solSpecialtyRetail,
  'value-bundles': solGeneralStore,
  'bulk-cartons': solGeneralStore,
  'fast-moving': catOilsBeverages,
  'clearance-lots': solSpecialtyRetail,
  'daily-stock': solGeneralStore,
  homemade: catBakerySnacks,
  'gift-bundles': solSpecialtyRetail,
  'service-packages': solSpecialtyRetail,
  'spare-parts': catMobileGadgets,
};

export const DEFAULT_CATEGORY_IMAGE_BY_BUSINESS_TYPE: Record<BusinessType, string> = {
  general_store: solGeneralStore,
  clothing: solClothingStore,
  cosmetics: solCosmeticsStore,
  electronics: solElectronicsStore,
  pharmacy: solChemistMedical,
  milk_shop: solDairyMilk,
  gym: solFitnessGym,
  clinic: solClinicMedical,
  carwash: catCarCare,
  car_dealer: catCarCare,
  barber_shop: solBarberSalon,
  other_retail: solSpecialtyRetail,
  wholesaler: solGeneralStore,
  distributor: solGeneralStore,
  micro_vendor: solGeneralStore,
  home_seller: solSpecialtyRetail,
  service_provider: solSpecialtyRetail,
  repair_service: solElectronicsStore,
  mobile_repair: catMobileGadgets,
  restaurant: catFoodRestaurant,
  home_services: solSpecialtyRetail,
  real_estate: solSpecialtyRetail,
};

export const ALL_DEFAULT_CATEGORY_IMAGES = new Set<string>([
  FALLBACK_PRODUCT_IMAGE,
  catBakerySnacks,
  catCarCare,
  catFoodRestaurant,
  catMobileGadgets,
  catOilsBeverages,
  catSkincareSerums,
  solBarberSalon,
  solChemistMedical,
  solClinicMedical,
  solClothingStore,
  solCosmeticsStore,
  solDairyMilk,
  solElectronicsStore,
  solFitnessGym,
  solGeneralStore,
  solSpecialtyRetail,
]);

const KEYWORD_CATEGORY_IMAGES: Array<{ keywords: string[]; image: string }> = [
  {
    keywords: ['milk', 'dairy', 'yogurt', 'dahi', 'lassi', 'butter', 'ghee', 'paneer', 'cream', 'makhan'],
    image: solDairyMilk,
  },
  {
    keywords: ['bakery', 'biscuit', 'cake', 'bread', 'pastry', 'snack', 'namkeen', 'sweet', 'mithai', 'croissant'],
    image: catBakerySnacks,
  },
  {
    keywords: ['oil', 'ghee', 'beverage', 'juice', 'tea', 'coffee', 'drink', 'chai', 'soda', 'water'],
    image: catOilsBeverages,
  },
  {
    keywords: ['food', 'restaurant', 'cafe', 'meal', 'biryani', 'karahi', 'burger', 'pizza', 'fast food', 'catering'],
    image: catFoodRestaurant,
  },
  {
    keywords: ['skincare', 'serum', 'cleanser', 'moisturizer', 'sunscreen', 'lotion', 'hair', 'shampoo', 'beauty'],
    image: catSkincareSerums,
  },
  {
    keywords: ['makeup', 'lipstick', 'cosmetic', 'perfume', 'fragrance', 'attar', 'foundation', 'palette'],
    image: solCosmeticsStore,
  },
  {
    keywords: ['barber', 'salon', 'grooming', 'haircut', 'beard', 'facial', 'spa'],
    image: solBarberSalon,
  },
  {
    keywords: ['mobile', 'charger', 'cable', 'earbud', 'headphone', 'power bank', 'watch', 'gadget', 'accessory'],
    image: catMobileGadgets,
  },
  {
    keywords: ['electronic', 'smartphone', 'phone', 'tablet', 'laptop', 'computer', 'appliance', 'tv', 'hardware'],
    image: solElectronicsStore,
  },
  {
    keywords: ['car', 'auto', 'vehicle', 'detailing', 'garage', 'tyre', 'engine', 'wash', 'polish'],
    image: catCarCare,
  },
  {
    keywords: ['pharmacy', 'medicine', 'otc', 'tablet', 'syrup', 'first aid', 'baby', 'diaper', 'chemist'],
    image: solChemistMedical,
  },
  {
    keywords: ['vitamin', 'supplement', 'medical', 'clinic', 'health', 'device', 'monitor', 'wellness'],
    image: solClinicMedical,
  },
  {
    keywords: ['gym', 'fitness', 'workout', 'protein', 'supplement', 'sport', 'training'],
    image: solFitnessGym,
  },
  {
    keywords: ['cloth', 'fashion', 'wear', 'menswear', 'womenswear', 'suit', 'kurta', 'lawn', 'shoe', 'footwear', 'apparel'],
    image: solClothingStore,
  },
  {
    keywords: ['grocery', 'kiryana', 'atta', 'rice', 'pulse', 'daal', 'flour', 'spice', 'staple', 'grain', 'sugar'],
    image: solGeneralStore,
  },
  {
    keywords: ['home', 'hygiene', 'soap', 'detergent', 'cleaner', 'personal', 'bag', 'gift', 'bundle', 'arrival', 'essential'],
    image: solSpecialtyRetail,
  },
];

export function isCustomCategoryImage(imageUrl?: string | null): boolean {
  const clean = String(imageUrl || '').trim();
  if (!clean) return false;
  if (clean === FALLBACK_PRODUCT_IMAGE) return false;
  if (ALL_DEFAULT_CATEGORY_IMAGES.has(clean)) return false;
  return true;
}

export function getDefaultCategoryImage(
  category?: Partial<Pick<Category, 'slug' | 'name'>> | null,
  businessType?: BusinessType | string | null
): string {
  const cleanSlug = String(category?.slug || '').trim().toLowerCase();
  const cleanName = String(category?.name || '').trim().toLowerCase();

  if (cleanSlug && DEFAULT_CATEGORY_IMAGE_BY_SLUG[cleanSlug]) {
    return DEFAULT_CATEGORY_IMAGE_BY_SLUG[cleanSlug];
  }

  const combined = `${cleanSlug} ${cleanName}`.trim();
  if (combined) {
    for (const rule of KEYWORD_CATEGORY_IMAGES) {
      if (rule.keywords.some((kw) => combined.includes(kw))) {
        return rule.image;
      }
    }
  }

  if (businessType && businessType in DEFAULT_CATEGORY_IMAGE_BY_BUSINESS_TYPE) {
    return DEFAULT_CATEGORY_IMAGE_BY_BUSINESS_TYPE[businessType as BusinessType];
  }

  return solGeneralStore;
}

export function resolveCategoryImage(
  category?: Partial<Pick<Category, 'slug' | 'name' | 'imageUrl'>> | null,
  businessType?: BusinessType | string | null
): string {
  const raw = String(category?.imageUrl || '').trim();
  if (isCustomCategoryImage(raw)) {
    return raw;
  }
  return getDefaultCategoryImage(category, businessType);
}
