# SB Khush — Unified Category Mapping

**Source of Truth:** `src/config/directoryCategories.ts` (`DEFAULT_DIRECTORY_CATEGORIES`, `LEGACY_TO_UNIFIED_MAPPING`, `resolveDirectoryCategory`)

## 1. Design Principles

- **Preserve existing data:** Original `BusinessType` IDs stored on merchant documents are never overwritten destructively.
- **No silent misassignment:** Unknown or unmapped business types return `mainCategoryId: 'unmapped'` with **`needsAdminReview: true`** rather than guessing `general_store`.
- **Merge-safe resolution:** Admin-configured `mergedIntoId` targets are automatically followed during category resolution.
- **Feature-flag respect:** `property_real_estate` stays hidden in public navigation and signup pickers unless `FEATURE_FLAGS.REAL_ESTATE_ENABLED` is `true`.

## 2. The 8 Parent Categories & Subcategories

| # | Parent ID | Parent Name | Directory Slug | Section Key | Subcategories (slug) |
| ---: | --- | --- | --- | --- | --- |
| 1 | `retail_shopping` | Retail & Shopping | `retail-shopping` | `shops_retailers` | `grocery-kiryana`, `clothing-fashion`, `cosmetics-beauty`, `electronics-mobile`, `wholesale-distribution`, `other-retail` |
| 2 | `food_restaurants` | Food & Restaurants | `food-restaurants` | `restaurants_food` | `restaurants`, `fast-food`, `cafes`, `bakeries`, `home-food` |
| 3 | `home_professional_services` | Home & Professional Services | `home-professional-services` | `professional_services` | `plumbing`, `electrical`, `ac-hvac`, `solar-installation`, `carpentry`, `painting`, `cleaning`, `pest-control`, `appliance-repair`, `other-home-services` |
| 4 | `automotive` | Automotive | `automotive` | `automotive_workshops` | `car-mechanics`, `denting-painting`, `auto-electricians`, `car-wash`, `auto-parts`, `car-dealers` |
| 5 | `property_real_estate` | Property & Real Estate | `property-real-estate` | `property_real_estate` | `property-dealers`, `real-estate-agencies`, `property-consultants` *(gated by `REAL_ESTATE_ENABLED`)* |
| 6 | `health_beauty` | Health & Beauty | `health-beauty` | `health_beauty_fitness` | `clinics`, `pharmacies`, `salons`, `barbers`, `gyms` |
| 7 | `technology_repair` | Technology & Repair | `technology-repair` | `professional_services` *(own section on `/services`)* | `mobile-repair`, `computer-repair`, `electronics-repair` |
| 8 | `other_businesses` | Other Businesses | `other-businesses` | `recently_added` | `general-business` |

## 3. Legacy-to-Unified Mapping Table (`LEGACY_TO_UNIFIED_MAPPING`)

| Legacy ID / Alias | Target Parent Category | Target Subcategory | Notes |
| --- | --- | --- | --- |
| `general_store` | `retail_shopping` | `grocery_kiryana` | Direct Kiryana / Grocery match |
| `clothing` | `retail_shopping` | `clothing_fashion` | Direct Clothing & Fashion match |
| `cosmetics` | `retail_shopping` | `cosmetics_beauty` | Direct Cosmetics & Beauty match |
| `electronics` | `retail_shopping` | `electronics_mobile` | Direct Electronics & Mobile match |
| `wholesaler` | `retail_shopping` | `wholesale_distribution` | Merged Wholesale & Distributor |
| `distributor` | `retail_shopping` | `wholesale_distribution` | Merged Wholesale & Distributor |
| `micro_vendor` | `retail_shopping` | `other_retail` | Grouped under Other Retail |
| `home_seller` | `retail_shopping` | `other_retail` | Grouped under Other Retail |
| `other_retail` | `retail_shopping` | `other_retail` | Direct Other Retail match |
| `restaurant` | `food_restaurants` | `restaurants` | Direct Restaurants match |
| `milk_shop` | `food_restaurants` | `home_food` | Grouped under Home Food & Dairy |
| `home-cleaning` | `home_professional_services` | `cleaning` | Merged cleaning variants |
| `deep-cleaning` | `home_professional_services` | `cleaning` | Merged cleaning variants |
| `ac-technician` | `home_professional_services` | `ac_hvac` | Merged AC & HVAC variants |
| `hvac-technician` | `home_professional_services` | `ac_hvac` | Merged AC & HVAC variants |
| `home-appliance-repair` | `home_professional_services` | `appliance_repair` | Grouped under Appliance Repair |
| `repair_service` | `home_professional_services` | `appliance_repair` | Mapped Repair Center to Appliance Repair |
| `home_services` | `home_professional_services` | `other_home_services` | Default parent for multi-skill providers |
| `service_provider` | `home_professional_services` | `other_home_services` | General service provider mapping |
| `carwash` | `automotive` | `car_wash` | Direct Car Wash match |
| `car_dealer` | `automotive` | `car_dealers` | Direct Car Dealers match |
| `real_estate` | `property_real_estate` | `property_dealers` | Direct Property Dealers match (flagged) |
| `clinic` | `health_beauty` | `clinics` | Direct Clinics match |
| `pharmacy` | `health_beauty` | `pharmacies` | Consolidated under Health & Beauty → Pharmacies |
| `barber_shop` | `health_beauty` | `barbers` | Direct Barbers match |
| `gym` | `health_beauty` | `gyms` | Direct Gyms & Fitness match |
| `mobile_repair` | `technology_repair` | `mobile_repair` | Moved to Technology & Repair → Mobile Repair |

## 4. Resolution Order

`resolveDirectoryCategory()` resolves in strict priority order:
1. Explicit `mainCategoryId` (following `mergedIntoId` if merged by Super Admin).
2. Explicit `subcategoryId` / alias or `serviceCategoryIds` array matching subcategory `id`, `slug`, or `legacyAliases`.
3. Canonical normalized `businessType` matched against subcategory `businessTypes`.
4. Fallback: `{ mainCategoryId: 'unmapped', mainCategoryName: 'Needs Admin Review', sectionKey: 'recently_added', needsAdminReview: true }`.

## 5. Super Admin Controls

Super Admins manage live categories at `/super-admin/directory` (Categories & Subcategories tab):
- Add new categories or subcategories.
- Disable categories without deleting historical merchant data.
- Merge legacy categories into a target parent via `mergedIntoId`.
- Deletion protection warns/blocks removing categories that still have linked listings.
