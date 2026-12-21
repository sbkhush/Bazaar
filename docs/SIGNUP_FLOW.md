# SB Khush — Simplified Signup & Onboarding Flow

**Primary Files:**
- `src/components/onboarding/AccountTypeSelector.tsx`
- `src/platform/RegisterShopPage.tsx`
- `src/services/platformService.ts` (`registerNewShop`)
- `src/config/directoryCategories.ts` (`resolveBusinessTypeForDirectorySubcategory`)

## 1. Entry Points (`/register` & `/merchant/register`)

Registration is simplified into **2 clear account types**:

1. **Customer Account**
   - For shoppers and service seekers browsing businesses, placing orders, booking services, and tracking activity.
   - Routes into standard customer registration without business-only fields.
2. **Business Owner Account**
   - Single entry point for all merchants, restaurants, clinics, gyms, car washes, dealers, repair shops, and service providers.
   - Step 1: Select **Main Category** from `DEFAULT_DIRECTORY_CATEGORIES` (`property_real_estate` hidden unless `FEATURE_FLAGS.REAL_ESTATE_ENABLED` is `true`).
   - Step 2: Select **Subcategory / Business Type** within that category.
   - Automatically maps the chosen subcategory to its canonical `BusinessType` via `resolveBusinessTypeForDirectorySubcategory()`.
   - Preserves existing industry-specific onboarding fields (store slug, city, WhatsApp/phone, CNIC verification where required, referral attribution, Google Sign-In, email/password auth).

## 2. Safe Defaults Written on New Business Creation

When `registerNewShop()` creates a new business in `shops_public` (`batch2`), it strictly initializes moderation and monetization flags to safe non-privileged values:
- `directoryStatus: 'pending_review'` (never auto-published to public directory until reviewed/approved by Super Admin)
- `isFeatured: false`
- `isVerified: false`
- Optional `mainCategoryId` and `subcategoryId` stored alongside canonical `businessType`
- Preserves the existing 19-key `buildValidShopPublicProjection()` contract so existing security rules and storefronts remain compatible.

Firestore Security Rules prevent non-Super Admin users from escalating `directoryStatus`, `isFeatured`, `featured*`, `isVerified`, `status`, or `slug` on create or update.

## 3. Deep-Link & Legacy Query Compatibility

Existing marketing, referral, and email links continue working seamlessly:
- `?accountType=service_provider` or `?accountType=customer` — pre-selects the matching flow (and `/services/register` redirects cleanly into `/register`).
- `?type=<businessType>` — pre-selects legacy business type and resolves its unified category/subcategory.
- `?ref=<code>` — preserves salesman / referral attribution across registration.
- `?redirect=<path>` — returns authenticated users to their intended destination (sanitized to internal relative paths).

## 4. Existing Authentication & Security Preserved

- Firebase Auth email/password and Google Sign-In flows preserved unchanged.
- CNIC registration/verification Cloud Function (`registerShopWithCnic`) preserved unchanged.
- Multi-shop selector (`/select-shop`), activation screen (`/activate-shop`), and restricted access guard (`/restricted`) preserved unchanged.
- No existing merchant account is altered or required to re-register.
