import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Outlet,
  Link,
  Navigate,
  useParams,
  useLocation,
} from 'react-router-dom';
import { getRouterBasename } from './utils/tenantDomain';
import { Store, ShieldAlert, ArrowRight, Loader2, RefreshCw } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './i18n';
import { TenantProvider, useTenant } from './context/TenantContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { ToastProvider } from './components/common/Toast';

// Layer 1: Critical Public Shell & Primary Landing/Storefront Home
import { PlatformLandingPage } from './platform/PlatformLandingPage';
import { HomePage } from './pages/HomePage';
import { PWAStatusBanner } from './components/common/PWAStatusBanner';
import { BRAND } from './config/brand';

// Layer 4: Critical Storefront Chrome
import { Header } from './components/common/Header';
import { Footer } from './components/common/Footer';
import { CartDrawer } from './components/common/CartDrawer';
import { WhatsAppButton } from './components/common/WhatsAppButton';
import { DynamicSeoHead } from './components/common/DynamicSeoHead';
import { isNoIndexPath } from './utils/seoRoutes';
import { trackPageView } from './utils/analytics';
import { usePublicWebMcpTools } from './utils/webmcp';
import { DEFAULT_SHOP_ID } from './data/seedData';
import { getIndustryGroup, getIndustryMeta, isKnownBusinessType } from './config/industryConfig';
import { getStorefrontTheme, resolveThemeColors } from './config/storefrontThemes';
import { getAccessibleContrastText } from './utils/storefrontHero';
import { FEATURE_FLAGS } from './config/featureFlags';
import { RealEstateUnavailablePage } from './components/common/RealEstateUnavailablePage';

function lazyNamed<T extends React.ComponentType<any>>(
  loader: () => Promise<Record<string, unknown>>,
  exportName: string
): React.LazyExoticComponent<T> {
  return React.lazy(() =>
    loader().then((mod) => ({ default: mod[exportName] as T }))
  );
}

const RouteLoader: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div
    className={`${
      compact ? 'min-h-[55vh]' : 'min-h-screen'
    } flex flex-col items-center justify-center bg-[#F7F3EC] dark:bg-[#0B0D10] gap-3 p-6`}
  >
    <Loader2 className="w-7 h-7 animate-spin text-[#0B6B54] dark:text-[#18B88C]" />
    <p className="text-xs font-medium text-[#545861] dark:text-[#A3A8B2] tracking-wide">
      Loading {BRAND.name}...
    </p>
  </div>
);

const WebMcpRegistrar: React.FC = () => {
  usePublicWebMcpTools();
  return null;
};

const RouteSeoAndAnalyticsBridge: React.FC = () => {
  const location = useLocation();

  React.useEffect(() => {
    const pathname = location.pathname;
    if (isNoIndexPath(pathname) && typeof document !== 'undefined') {
      let robots = document.head.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
      if (!robots) {
        robots = document.createElement('meta');
        robots.setAttribute('name', 'robots');
        document.head.appendChild(robots);
      }
      robots.setAttribute('content', 'noindex, nofollow');

      const canonical = document.head.querySelector('link[rel="canonical"]');
      if (canonical) canonical.remove();

      const jsonLd = document.head.querySelector('script#dynamic-seo-jsonld');
      if (jsonLd) jsonLd.remove();

      const jsonLdGraph = document.head.querySelector('script#dynamic-seo-jsonld-graph');
      if (jsonLdGraph) jsonLdGraph.remove();

      const describedBy = document.head.querySelector('link[rel="describedby"]');
      if (describedBy) describedBy.remove();

      const mdAlternate = document.head.querySelector('link[rel="alternate"][type="text/markdown"]');
      if (mdAlternate) mdAlternate.remove();

      document.head
        .querySelectorAll('link[data-seo-hreflang="true"], link[rel="alternate"][hreflang]')
        .forEach((node) => node.remove());
    }

    if (typeof window !== 'undefined') {
      const t = window.setTimeout(() => {
        trackPageView(pathname, typeof document !== 'undefined' ? document.title : undefined);
      }, 60);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [location.pathname]);

  return null;
};

// Layer 1 (Secondary): SaaS Platform Public SEO, Auth, Legal & Referral
const RegisterShopPage = lazyNamed(() => import('./platform/RegisterShopPage'), 'RegisterShopPage');
const LoginPage = lazyNamed(() => import('./platform/LoginPage'), 'LoginPage');
const SelectShopPage = lazyNamed(() => import('./platform/SelectShopPage'), 'SelectShopPage');
const ActivateShopPage = lazyNamed(() => import('./platform/ActivateShopPage'), 'ActivateShopPage');
const RestrictedAccessPage = lazyNamed(() => import('./platform/RestrictedAccessPage'), 'RestrictedAccessPage');
const ReferralRedirectPage = lazyNamed(() => import('./platform/ReferralRedirectPage'), 'ReferralRedirectPage');
const PlatformFeaturesPage = lazyNamed(() => import('./pages/PlatformSeoPages'), 'PlatformFeaturesPage');
const PlatformPricingPage = lazyNamed(() => import('./pages/PlatformSeoPages'), 'PlatformPricingPage');
const PlatformAboutPage = lazyNamed(() => import('./pages/PlatformSeoPages'), 'PlatformAboutPage');
const PlatformContactPage = lazyNamed(() => import('./pages/PlatformSeoPages'), 'PlatformContactPage');
const PlatformFaqPage = lazyNamed(() => import('./pages/PlatformSeoPages'), 'PlatformFaqPage');
const PlatformNotFoundPage = lazyNamed(() => import('./pages/PlatformSeoPages'), 'PlatformNotFoundPage');
const SeoSolutionsHubPage = lazyNamed(() => import('./pages/SeoSolutionsPages'), 'SeoSolutionsHubPage');
const SeoSolutionDetailPage = lazyNamed(() => import('./pages/SeoSolutionsPages'), 'SeoSolutionDetailPage');
const SeoCitiesHubPage = lazyNamed(() => import('./pages/SeoCitiesPages'), 'SeoCitiesHubPage');
const SeoCityDetailPage = lazyNamed(() => import('./pages/SeoCitiesPages'), 'SeoCityDetailPage');
const BusinessSoftwareHubPage = lazyNamed(() => import('./pages/BusinessSoftwarePages'), 'BusinessSoftwareHubPage');
const BusinessSoftwareProvincePage = lazyNamed(() => import('./pages/BusinessSoftwarePages'), 'BusinessSoftwareProvincePage');
const BusinessSoftwareLocationPage = lazyNamed(() => import('./pages/BusinessSoftwarePages'), 'BusinessSoftwareLocationPage');
const BusinessSoftwareCategoryLocationPage = lazyNamed(() => import('./pages/BusinessSoftwarePages'), 'BusinessSoftwareCategoryLocationPage');
const SeoGuidesHubPage = lazyNamed(() => import('./pages/SeoGuidesPages'), 'SeoGuidesHubPage');
const SeoGuideDetailPage = lazyNamed(() => import('./pages/SeoGuidesPages'), 'SeoGuideDetailPage');
const MultilingualSeoPage = lazyNamed<
  React.ComponentType<{ localeSlug: 'en' | 'ur' | 'roman-urdu'; subPageKey: 'home' | 'features' | 'pricing' | 'about' | 'contact' | 'faq' }>
>(() => import('./pages/MultilingualSeoPages'), 'MultilingualSeoPage');
const PlatformLegalPage = lazyNamed<React.ComponentType<{ type: 'privacy' | 'terms' }>>(
  () => import('./pages/PlatformLegalPage'),
  'PlatformLegalPage'
);

// Layer 2: Super Admin Portal (Lazy Chunked)
const SuperAdminLayout = lazyNamed(() => import('./superadmin/SuperAdminLayout'), 'SuperAdminLayout');
const SuperAdminDashboardPage = lazyNamed(() => import('./superadmin/SuperAdminDashboardPage'), 'SuperAdminDashboardPage');
const SuperAdminShopsPage = lazyNamed(() => import('./superadmin/SuperAdminShopsPage'), 'SuperAdminShopsPage');
const SuperAdminShopDetailPage = lazyNamed(() => import('./superadmin/SuperAdminShopDetailPage'), 'SuperAdminShopDetailPage');
const SuperAdminPlansPage = lazyNamed(() => import('./superadmin/SuperAdminPlansPage'), 'SuperAdminPlansPage');
const SuperAdminPaymentsPage = lazyNamed(() => import('./superadmin/SuperAdminPaymentsPage'), 'SuperAdminPaymentsPage');
const SuperAdminAnalyticsPage = lazyNamed(() => import('./superadmin/SuperAdminAnalyticsPage'), 'SuperAdminAnalyticsPage');
const SuperAdminSupportPage = lazyNamed(() => import('./superadmin/SuperAdminSupportPage'), 'SuperAdminSupportPage');
const SuperAdminAuditLogsPage = lazyNamed(() => import('./superadmin/SuperAdminAuditLogsPage'), 'SuperAdminAuditLogsPage');
const SuperAdminSettingsPage = lazyNamed(() => import('./superadmin/SuperAdminSettingsPage'), 'SuperAdminSettingsPage');
const SuperAdminSeoLocationsPage = lazyNamed(() => import('./superadmin/SuperAdminSeoLocationsPage'), 'SuperAdminSeoLocationsPage');
const SuperAdminRestaurantsPage = lazyNamed(() => import('./superadmin/SuperAdminRestaurantsPage'), 'SuperAdminRestaurantsPage');
const SuperAdminHomeServicesPage = lazyNamed(() => import('./superadmin/SuperAdminHomeServicesPage'), 'SuperAdminHomeServicesPage');
const SuperAdminDirectoryPage = lazyNamed(() => import('./superadmin/SuperAdminDirectoryPage'), 'SuperAdminDirectoryPage');
const SalesOverviewPage = lazyNamed(() => import('./superadmin/sales/SalesOverviewPage'), 'SalesOverviewPage');
const SalesPortalAccessPage = lazyNamed(() => import('./superadmin/sales/SalesPortalAccessPage'), 'SalesPortalAccessPage');
const SalesMembersPage = lazyNamed<React.ComponentType<{ defaultCreateOpen?: boolean }>>(
  () => import('./superadmin/sales/SalesMembersPage'),
  'SalesMembersPage'
);
const SalesMemberDetailPage = lazyNamed(() => import('./superadmin/sales/SalesMemberDetailPage'), 'SalesMemberDetailPage');
const SalesTeamsPage = lazyNamed(() => import('./superadmin/sales/SalesTeamsPage'), 'SalesTeamsPage');
const SalesLeadsPage = lazyNamed(() => import('./superadmin/sales/SalesLeadsPage'), 'SalesLeadsPage');
const SalesRegistrationsPage = lazyNamed(() => import('./superadmin/sales/SalesRegistrationsPage'), 'SalesRegistrationsPage');
const SalesReferralsPage = lazyNamed(() => import('./superadmin/sales/SalesReferralsPage'), 'SalesReferralsPage');
const SalesTargetsPage = lazyNamed(() => import('./superadmin/sales/SalesTargetsPage'), 'SalesTargetsPage');
const SalesCommissionsPage = lazyNamed(() => import('./superadmin/sales/SalesCommissionsPage'), 'SalesCommissionsPage');
const SalesPayoutsPage = lazyNamed(() => import('./superadmin/sales/SalesPayoutsPage'), 'SalesPayoutsPage');
const SalesQrCodesPage = lazyNamed(() => import('./superadmin/sales/SalesQrCodesPage'), 'SalesQrCodesPage');
const SalesReportsPage = lazyNamed(() => import('./superadmin/sales/SalesReportsPage'), 'SalesReportsPage');
const SalesActivityLogsPage = lazyNamed(() => import('./superadmin/sales/SalesActivityLogsPage'), 'SalesActivityLogsPage');
const SalesSettingsPage = lazyNamed(() => import('./superadmin/sales/SalesSettingsPage'), 'SalesSettingsPage');

// Layer 2B: Individual Salesman, Sales Manager & Referral Agent Portals
const SalesmanLoginPage = lazyNamed(() => import('./salesman/SalesmanLoginPage'), 'SalesmanLoginPage');
const SalesmanLayout = lazyNamed(() => import('./salesman/SalesmanLayout'), 'SalesmanLayout');
const SalesmanDashboardPage = lazyNamed(() => import('./salesman/SalesmanDashboardPage'), 'SalesmanDashboardPage');
const SalesManagerLoginPage = lazyNamed(() => import('./salesmanager/SalesManagerLoginPage'), 'SalesManagerLoginPage');
const SalesManagerLayout = lazyNamed(() => import('./salesmanager/SalesManagerLayout'), 'SalesManagerLayout');
const SalesManagerDashboardPage = lazyNamed(() => import('./salesmanager/SalesManagerDashboardPage'), 'SalesManagerDashboardPage');
const ReferralLoginPage = lazyNamed(() => import('./referral/ReferralLoginPage'), 'ReferralLoginPage');
const ReferralRegisterPage = lazyNamed(() => import('./referral/ReferralRegisterPage'), 'ReferralRegisterPage');
const ReferralLayout = lazyNamed(() => import('./referral/ReferralLayout'), 'ReferralLayout');
const ReferralDashboardPage = lazyNamed(() => import('./referral/ReferralDashboardPage'), 'ReferralDashboardPage');

// Layer 3: Merchant Shop Dashboard (Lazy Chunked)
const ShopDashboardLayout = lazyNamed(() => import('./dashboard/ShopDashboardLayout'), 'ShopDashboardLayout');
const ShopOverviewPage = lazyNamed(() => import('./dashboard/ShopOverviewPage'), 'ShopOverviewPage');
const ShopProductsPage = lazyNamed(() => import('./dashboard/ShopProductsPage'), 'ShopProductsPage');
const ShopCategoriesPage = lazyNamed(() => import('./dashboard/ShopCategoriesPage'), 'ShopCategoriesPage');
const ShopOrdersPage = lazyNamed(() => import('./dashboard/ShopOrdersPage'), 'ShopOrdersPage');
const ShopCustomersPage = lazyNamed(() => import('./dashboard/ShopCustomersPage'), 'ShopCustomersPage');
const ShopInventoryPage = lazyNamed(() => import('./dashboard/ShopInventoryPage'), 'ShopInventoryPage');
const ShopPosPage = lazyNamed(() => import('./dashboard/ShopPosPage'), 'ShopPosPage');
const ShopPurchasesPage = lazyNamed(() => import('./dashboard/ShopPurchasesPage'), 'ShopPurchasesPage');
const ShopSuppliersPage = lazyNamed(() => import('./dashboard/ShopSuppliersPage'), 'ShopSuppliersPage');
const ShopKhataPage = lazyNamed(() => import('./dashboard/ShopKhataPage'), 'ShopKhataPage');
const ShopCouponsPage = lazyNamed(() => import('./dashboard/ShopCouponsPage'), 'ShopCouponsPage');
const ShopBannersPage = lazyNamed(() => import('./dashboard/ShopBannersPage'), 'ShopBannersPage');
const ShopAppearancePage = lazyNamed(() => import('./dashboard/ShopAppearancePage'), 'ShopAppearancePage');
const ShopSettingsPage = lazyNamed(() => import('./dashboard/ShopSettingsPage'), 'ShopSettingsPage');
const ShopStaffPage = lazyNamed(() => import('./dashboard/ShopStaffPage'), 'ShopStaffPage');
const ShopReportsPage = lazyNamed(() => import('./dashboard/ShopReportsPage'), 'ShopReportsPage');
const ShopSubscriptionPage = lazyNamed(() => import('./dashboard/ShopSubscriptionPage'), 'ShopSubscriptionPage');
const ShopProfilePage = lazyNamed(() => import('./dashboard/ShopProfilePage'), 'ShopProfilePage');
const ShopMarketingPage = lazyNamed(() => import('./dashboard/ShopMarketingPage'), 'ShopMarketingPage');

// Layer 3B: Multi-Industry Vertical Dashboard Pages
const GymMembersPage = lazyNamed(() => import('./dashboard/industries/GymMembersPage'), 'GymMembersPage');
const GymAttendancePage = lazyNamed(() => import('./dashboard/industries/GymAttendancePage'), 'GymAttendancePage');
const GymTrainersPage = lazyNamed(() => import('./dashboard/industries/GymTrainersPage'), 'GymTrainersPage');
const ClinicAppointmentsPage = lazyNamed(() => import('./dashboard/industries/ClinicAppointmentsPage'), 'ClinicAppointmentsPage');
const ClinicPatientsPage = lazyNamed(() => import('./dashboard/industries/ClinicPatientsPage'), 'ClinicPatientsPage');
const ClinicDoctorsPage = lazyNamed(() => import('./dashboard/industries/ClinicDoctorsPage'), 'ClinicDoctorsPage');
const CarWashQueuePage = lazyNamed(() => import('./dashboard/industries/CarWashQueuePage'), 'CarWashQueuePage');
const CarWashVehiclesPage = lazyNamed(() => import('./dashboard/industries/CarWashVehiclesPage'), 'CarWashVehiclesPage');
const CarWashPackagesPage = lazyNamed(() => import('./dashboard/industries/CarWashPackagesPage'), 'CarWashPackagesPage');
const DealerInventoryPage = lazyNamed(() => import('./dashboard/industries/DealerInventoryPage'), 'DealerInventoryPage');
const DealerLeadsDealsPage = lazyNamed(() => import('./dashboard/industries/DealerLeadsDealsPage'), 'DealerLeadsDealsPage');
const BarberAppointmentsPage = lazyNamed(() => import('./dashboard/industries/BarberAppointmentsPage'), 'BarberAppointmentsPage');
const BarberServicesPage = lazyNamed(() => import('./dashboard/industries/BarberServicesPage'), 'BarberServicesPage');
const BarberStaffPage = lazyNamed(() => import('./dashboard/industries/BarberStaffPage'), 'BarberStaffPage');
const BarberCustomersPage = lazyNamed(() => import('./dashboard/industries/BarberCustomersPage'), 'BarberCustomersPage');
const MilkDeliveriesPage = lazyNamed(() => import('./dashboard/industries/MilkDeliveriesPage'), 'MilkDeliveriesPage');

// Layer 3C: Restaurant Digital Ordering Dashboard & Public QR Storefront
const RestaurantOverviewPage = lazyNamed(() => import('./dashboard/restaurant/RestaurantOverviewPage'), 'RestaurantOverviewPage');
const RestaurantPosPage = lazyNamed(() => import('./dashboard/restaurant/RestaurantPosPage'), 'RestaurantPosPage');
const RestaurantTablesPage = lazyNamed(() => import('./dashboard/restaurant/RestaurantTablesAndQrPages'), 'RestaurantTablesPage');
const RestaurantQrCodesPage = lazyNamed(() => import('./dashboard/restaurant/RestaurantTablesAndQrPages'), 'RestaurantQrCodesPage');
const RestaurantDigitalMenuPage = lazyNamed(() => import('./dashboard/restaurant/RestaurantMenuPages'), 'RestaurantDigitalMenuPage');
const RestaurantCategoriesPage = lazyNamed(() => import('./dashboard/restaurant/RestaurantMenuPages'), 'RestaurantCategoriesPage');
const RestaurantFoodProductsPage = lazyNamed(() => import('./dashboard/restaurant/RestaurantMenuPages'), 'RestaurantFoodProductsPage');
const RestaurantModifiersPage = lazyNamed(() => import('./dashboard/restaurant/RestaurantMenuPages'), 'RestaurantModifiersPage');
const RestaurantLiveOrdersPage = lazyNamed(() => import('./dashboard/restaurant/RestaurantOrdersAndKitchenPages'), 'RestaurantLiveOrdersPage');
const RestaurantKitchenDisplayPage = lazyNamed(() => import('./dashboard/restaurant/RestaurantOrdersAndKitchenPages'), 'RestaurantKitchenDisplayPage');
const RestaurantPaymentsPage = lazyNamed(() => import('./dashboard/restaurant/RestaurantPaymentsPage'), 'RestaurantPaymentsPage');
const RestaurantWhatsappPage = lazyNamed(() => import('./dashboard/restaurant/RestaurantWhatsappPage'), 'RestaurantWhatsappPage');
const RestaurantReportsPage = lazyNamed(() => import('./dashboard/restaurant/RestaurantReportsPage'), 'RestaurantReportsPage');
const RestaurantSettingsPage = lazyNamed(() => import('./dashboard/restaurant/RestaurantSettingsPage'), 'RestaurantSettingsPage');
const RestaurantPublicStorefrontPage = lazyNamed(() => import('./pages/RestaurantPublicStorefrontPage'), 'RestaurantPublicStorefrontPage');
const MilkSubscriptionsPage = lazyNamed(() => import('./dashboard/industries/MilkSubscriptionsPage'), 'MilkSubscriptionsPage');
const MilkLedgerPage = lazyNamed(() => import('./dashboard/industries/MilkLedgerPage'), 'MilkLedgerPage');
const IndustryPaymentsPage = lazyNamed(() => import('./dashboard/industries/IndustryPaymentsPage'), 'IndustryPaymentsPage');
const IndustryReportsPage = lazyNamed(() => import('./dashboard/industries/IndustryReportsPage'), 'IndustryReportsPage');
const WholesalePricingPage = lazyNamed(() => import('./dashboard/industries/WholesaleDashboardPages'), 'WholesalePricingPage');
const WholesaleQuotationsPage = lazyNamed(() => import('./dashboard/industries/WholesaleDashboardPages'), 'WholesaleQuotationsPage');
const WholesaleOrdersPage = lazyNamed(() => import('./dashboard/industries/WholesaleDashboardPages'), 'WholesaleOrdersPage');
const MicroVendorQuickPage = lazyNamed(() => import('./dashboard/industries/MicroVendorDashboardPage'), 'MicroVendorQuickPage');
const HomeSellerCatalogPage = lazyNamed(() => import('./dashboard/industries/HomeSellerPages'), 'HomeSellerCatalogPage');
const ServiceJobsPage = lazyNamed(() => import('./dashboard/industries/ServiceRepairPages'), 'ServiceJobsPage');
const ServiceQuotationsPage = lazyNamed(() => import('./dashboard/industries/ServiceRepairPages'), 'ServiceQuotationsPage');
const ServiceCatalogPage = lazyNamed(() => import('./dashboard/industries/ServiceRepairPages'), 'ServiceCatalogPage');

// Layer 3D: Pakistan-Wide Unified Business Directory & Service Provider Storefront
const UnifiedBusinessDirectoryPage = lazyNamed(() => import('./pages/UnifiedBusinessDirectoryPage'), 'UnifiedBusinessDirectoryPage');
const ServiceProviderStorefrontPage = lazyNamed<
  React.ComponentType<{ mode?: 'profile' | 'book' | 'service' | 'track' }>
>(() => import('./pages/ServiceProviderStorefrontPage'), 'ServiceProviderStorefrontPage');
const ServiceRegisterRedirect: React.FC = () => {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  params.set('accountType', 'service_provider');
  return <Navigate to={`/register?${params.toString()}`} replace />;
};
const HomeServicesCatalogPage = lazyNamed(() => import('./dashboard/homeServices/HomeServicesCatalogPage'), 'HomeServicesCatalogPage');
const HomeServicesBookingsPage = lazyNamed(() => import('./dashboard/homeServices/HomeServicesBookingsAndCalendarPages'), 'HomeServicesBookingsPage');
const HomeServicesCalendarPage = lazyNamed(() => import('./dashboard/homeServices/HomeServicesBookingsAndCalendarPages'), 'HomeServicesCalendarPage');
const HomeServicesQuotationsPage = lazyNamed(() => import('./dashboard/homeServices/HomeServicesQuotationsAndCustomersPages'), 'HomeServicesQuotationsPage');
const HomeServicesCustomersPage = lazyNamed(() => import('./dashboard/homeServices/HomeServicesQuotationsAndCustomersPages'), 'HomeServicesCustomersPage');
const HomeServicesTechniciansPage = lazyNamed(() => import('./dashboard/homeServices/HomeServicesTechniciansAreasReviewsPages'), 'HomeServicesTechniciansPage');
const HomeServicesAreasPage = lazyNamed(() => import('./dashboard/homeServices/HomeServicesTechniciansAreasReviewsPages'), 'HomeServicesAreasPage');
const HomeServicesReviewsPage = lazyNamed(() => import('./dashboard/homeServices/HomeServicesTechniciansAreasReviewsPages'), 'HomeServicesReviewsPage');
const HomeServicesPaymentsPage = lazyNamed(() => import('./dashboard/homeServices/HomeServicesPaymentsReportsProfileSettingsPages'), 'HomeServicesPaymentsPage');
const HomeServicesReportsPage = lazyNamed(() => import('./dashboard/homeServices/HomeServicesPaymentsReportsProfileSettingsPages'), 'HomeServicesReportsPage');
const HomeServicesProfilePage = lazyNamed(() => import('./dashboard/homeServices/HomeServicesPaymentsReportsProfileSettingsPages'), 'HomeServicesProfilePage');
const HomeServicesSettingsPage = lazyNamed(() => import('./dashboard/homeServices/HomeServicesPaymentsReportsProfileSettingsPages'), 'HomeServicesSettingsPage');

// Layer 3E: Real Estate & Property Management Module
const RealEstateMarketplacePage = lazyNamed(() => import('./pages/RealEstateMarketplacePage'), 'RealEstateMarketplacePage');
const RealEstateDetailPage = lazyNamed(() => import('./pages/RealEstateDetailPage'), 'RealEstateDetailPage');
const RealEstateAgencyStorefrontPage = lazyNamed(() => import('./pages/RealEstateAgencyStorefrontPage'), 'RealEstateAgencyStorefrontPage');
const SuperAdminRealEstatePage = lazyNamed(() => import('./superadmin/SuperAdminRealEstatePage'), 'SuperAdminRealEstatePage');
const RealEstatePropertiesPage = lazyNamed(() => import('./dashboard/realEstate/RealEstatePropertiesPage'), 'RealEstatePropertiesPage');
const RealEstateLeadsPage = lazyNamed(() => import('./dashboard/realEstate/RealEstateLeadsPage'), 'RealEstateLeadsPage');
const RealEstateDealsPage = lazyNamed(() => import('./dashboard/realEstate/RealEstateDealsPage'), 'RealEstateDealsPage');
const RealEstateSettingsPage = lazyNamed(() => import('./dashboard/realEstate/RealEstateSettingsPage'), 'RealEstateSettingsPage');

// Layer 4 (Secondary): Storefront Interior Pages & Service Industry Public Page
const IndustryPublicPage = lazyNamed(() => import('./pages/IndustryPublicPage'), 'IndustryPublicPage');
const MilkPublicHomePage = lazyNamed(() => import('./pages/MilkPublicHomePage'), 'MilkPublicHomePage');
const ShopPage = lazyNamed(() => import('./pages/ShopPage'), 'ShopPage');
const ProductDetailPage = lazyNamed(() => import('./pages/ProductDetailPage'), 'ProductDetailPage');
const CartPage = lazyNamed(() => import('./pages/CartPage'), 'CartPage');
const CheckoutPage = lazyNamed(() => import('./pages/CheckoutPage'), 'CheckoutPage');
const OrderSuccessPage = lazyNamed(() => import('./pages/OrderSuccessPage'), 'OrderSuccessPage');
const AccountPage = lazyNamed(() => import('./pages/AccountPage'), 'AccountPage');
const OrderTrackingPage = lazyNamed(() => import('./pages/OrderTrackingPage'), 'OrderTrackingPage');
const ContactPage = lazyNamed(() => import('./pages/ContactPage'), 'ContactPage');
const AboutPage = lazyNamed(() => import('./pages/PolicyPages'), 'AboutPage');
const FAQPage = lazyNamed(() => import('./pages/PolicyPages'), 'FAQPage');
const ReturnPolicyPage = lazyNamed(() => import('./pages/PolicyPages'), 'ReturnPolicyPage');
const TermsPage = lazyNamed(() => import('./pages/PolicyPages'), 'TermsPage');
const PrivacyPage = lazyNamed(() => import('./pages/PolicyPages'), 'PrivacyPage');

const StorefrontLayout: React.FC = () => {
  const { loading, notFound, isSuspended, shop, settings, storeBasePath } = useTenant();
  const { pathname } = useLocation();
  const hasChildSeo =
    pathname.includes('/product/') ||
    pathname.endsWith('/shop') ||
    /\/(about|faq|return-policy|terms|privacy|privacy-policy|terms-and-conditions)$/.test(pathname);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-3 p-6">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
        <p className="text-xs font-medium text-slate-500">Loading storefront...</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-slate-200/70 text-slate-600 flex items-center justify-center">
          <Store className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-black text-slate-900">Storefront Not Found</h1>
        <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
          No active store was found at <span className="font-mono text-slate-700">{storeBasePath}</span>. Verify the store URL or launch your own store on {BRAND.name}.
        </p>
        <div className="flex flex-wrap gap-3 pt-2 justify-center">
          <Link
            to="/register"
            className="px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
          >
            Launch Your Store <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/"
            className="px-5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition"
          >
            Back to Platform Home
          </Link>
        </div>
      </div>
    );
  }

  if (isSuspended) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-black text-slate-900">Store Temporarily Unavailable</h1>
        <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
          <strong>{settings.siteName}</strong> is currently paused by the store owner or platform administration. If you own this store, sign in to your workspace to review status or billing.
        </p>
        <div className="flex flex-wrap gap-3 pt-2 justify-center">
          <Link
            to="/login"
            className="px-5 py-2.5 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold transition"
          >
            Merchant Sign In
          </Link>
          <Link
            to="/"
            className="px-5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition"
          >
            Platform Home
          </Link>
        </div>
      </div>
    );
  }

  if (shop?.businessType && !isKnownBusinessType(shop.businessType)) {
    return (
      <div className="min-h-screen bg-[#F3E9D7] dark:bg-[#0B1412] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#0B1412] dark:text-[#F3E9D7]">
          Storefront Configuration Unavailable
        </h1>
        <p className="text-sm text-[#545861] dark:text-[#A3A8B2] max-w-md">
          This store has an unrecognized business module type ({shop.businessType}). Please contact support or update the store profile.
        </p>
        <Link
          to="/"
          className="px-5 py-2.5 bg-[#0B1412] text-[#F3E9D7] rounded-xl text-xs font-bold hover:opacity-90 transition"
        >
          Platform Home
        </Link>
      </div>
    );
  }

  const industryMeta = getIndustryMeta(shop?.businessType);
  const isServiceTenant = industryMeta.isServiceIndustry;
  const theme = getStorefrontTheme(shop?.businessType);
  const { primaryColor: brandColor } = resolveThemeColors(theme, settings);
  const brandContrast = getAccessibleContrastText(brandColor);

  // Fallback check if storeBasePath has unknown child route rendered via Outlet
  return (
    <div
      className={`min-h-screen flex flex-col antialiased selection:bg-emerald-600 selection:text-white ${theme.pageBgClass} ${theme.bodyFontClass}`}
      data-store-path={storeBasePath}
      data-storefront-theme={theme.id}
    >
      {!hasChildSeo && <DynamicSeoHead shop={shop} settings={settings} noindex={isNoIndexPath(pathname)} />}
      {isServiceTenant ? (
        <header
          className={`sticky top-0 z-30 border-b backdrop-blur-md ${
            theme.isDarkSurface
              ? 'bg-[#0B0F19]/95 border-slate-800 text-white'
              : `${theme.surfaceClass}/95 ${theme.borderClass} ${theme.headingTextClass}`
          }`}
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <Link to={storeBasePath} className="flex items-center gap-3 min-w-0">
              {settings.logoUrl || shop?.logoUrl ? (
                <img
                  src={settings.logoUrl || shop?.logoUrl}
                  alt={shop?.name || settings.siteName}
                  className={`w-9 h-9 rounded-lg object-cover border ${
                    theme.isDarkSurface ? 'border-slate-700' : theme.borderClass
                  }`}
                />
              ) : (
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 shadow-xs"
                  style={{ backgroundColor: brandColor, color: brandContrast }}
                >
                  {(shop?.name || settings.siteName || 'SB').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className={`text-sm sm:text-base truncate ${theme.headingFontClass} ${theme.headingTextClass}`}>
                  {shop?.name || settings.siteName}
                </p>
                <p
                  className="text-[10px] font-bold uppercase tracking-wider truncate"
                  style={{ color: theme.isDarkSurface ? theme.defaultAccent : brandColor }}
                >
                  {industryMeta.shortLabel} · {theme.taglineLabel}
                </p>
              </div>
            </Link>
            <div className="flex items-center gap-3 text-xs shrink-0">
              <Link
                to={`${storeBasePath}/contact`}
                className={`font-semibold hidden sm:inline transition ${
                  theme.isDarkSurface
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Contact
              </Link>
              <Link
                to="/login"
                className={`px-3.5 py-1.5 rounded-lg border font-semibold transition ${
                  theme.isDarkSurface
                    ? 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
                    : `${theme.borderClass} bg-white text-slate-800 hover:bg-slate-50`
                }`}
              >
                Staff Login
              </Link>
            </div>
          </div>
        </header>
      ) : (
        <Header />
      )}
      <main className="flex-1">
        <React.Suspense fallback={<RouteLoader compact />}>
          <Outlet />
        </React.Suspense>
      </main>
      {!isServiceTenant && <CartDrawer />}
      <WhatsAppButton />
      <Footer />
    </div>
  );
};

const StorefrontIndexPage: React.FC = () => {
  const { shop } = useTenant();
  const group = getIndustryGroup(shop?.businessType);
  if (group === 'milk_shop') {
    return <MilkPublicHomePage />;
  }
  if (group === 'home_services' && shop?.slug) {
    return <Navigate to={`/service-provider/${shop.slug}`} replace />;
  }
  if (group === 'restaurant' && shop?.slug) {
    return <Navigate to={`/r/${shop.slug}/menu`} replace />;
  }
  if (group === 'real_estate' && shop?.slug) {
    return <Navigate to={`/agency/${shop.slug}`} replace />;
  }
  if (getIndustryMeta(shop?.businessType).isServiceIndustry) {
    return <IndustryPublicPage />;
  }
  return <HomePage />;
};

const TenantRouteWrapper: React.FC<{
  basePrefix?: '/s' | '/shop' | '/gym' | '/clinic' | '/carwash' | '/dealer' | '/barber' | '/dairy' | '/service';
}> = ({ basePrefix = '/s' }) => {
  const { shopSlug } = useParams<{ shopSlug: string }>();
  return (
    <TenantProvider slug={shopSlug || DEFAULT_SHOP_ID} basePrefix={basePrefix}>
      <CartProvider>
        <WishlistProvider>
          <StorefrontLayout />
        </WishlistProvider>
      </CartProvider>
    </TenantProvider>
  );
};

const StoreNotFoundPage: React.FC = () => {
  const { storeBasePath, settings } = useTenant();
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6 space-y-4">
      <div className="w-20 h-20 bg-emerald-50 text-emerald-800 rounded-3xl flex items-center justify-center font-black text-3xl">
        404
      </div>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Page Not Found</h1>
      <p className="text-xs text-slate-500 max-w-sm">
        The link you followed inside {settings.siteName} may be broken or moved.
      </p>
      <Link
        to={storeBasePath}
        className="px-6 py-3 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold transition shadow-sm"
      >
        Return to {settings.siteName} Home
      </Link>
    </div>
  );
};

const LegacyProductRedirect: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={`/s/${DEFAULT_SHOP_ID}/product/${id || ''}`} replace />;
};

const LegacyOrderSuccessRedirect: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={`/s/${DEFAULT_SHOP_ID}/order-success/${id || ''}`} replace />;
};

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-black text-slate-900">Something went wrong</h1>
          <p className="text-xs text-slate-500 max-w-md">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reload Application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const basename = getRouterBasename();

  return (
    <AppErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <ToastProvider>
          <BrowserRouter basename={basename}>
            <WebMcpRegistrar />
            <RouteSeoAndAnalyticsBridge />
            <PWAStatusBanner />
            <React.Suspense fallback={<RouteLoader />}>
            <Routes>
              {/* Layer 1: SaaS Platform Marketing, Legal & Auth */}
              <Route path="/" element={<PlatformLandingPage />} />
              <Route path="/features" element={<PlatformFeaturesPage />} />
              <Route path="/pricing" element={<PlatformPricingPage />} />
              <Route path="/about" element={<PlatformAboutPage />} />
              <Route path="/contact" element={<PlatformContactPage />} />
              <Route path="/faq" element={<PlatformFaqPage />} />
              <Route path="/solutions" element={<SeoSolutionsHubPage />} />
              <Route path="/solutions/restaurant-pos" element={<Navigate to="/solutions/restaurant-pos-qr-ordering" replace />} />
              <Route path="/solutions/general-store" element={<Navigate to="/solutions/retail-shop-management-software" replace />} />
              <Route path="/solutions/real-estate" element={<Navigate to="/solutions/real-estate-management-software" replace />} />
              <Route path="/solutions/home-services" element={<Navigate to="/solutions/services-marketplace-pakistan" replace />} />
              <Route path="/solutions/:slug" element={<SeoSolutionDetailPage />} />
              <Route path="/cities" element={<SeoCitiesHubPage />} />
              <Route path="/cities/:citySlug" element={<SeoCityDetailPage />} />
              <Route path="/business-software" element={<BusinessSoftwareHubPage />} />
              <Route path="/business-software/:provinceSlug" element={<BusinessSoftwareProvincePage />} />
              <Route path="/business-software/:provinceSlug/:locationSlug" element={<BusinessSoftwareLocationPage />} />
              <Route path="/business-software/:provinceSlug/:locationSlug/:categorySlug" element={<BusinessSoftwareCategoryLocationPage />} />
              <Route path="/guides" element={<SeoGuidesHubPage />} />
              <Route path="/guides/:slug" element={<SeoGuideDetailPage />} />
              <Route path="/en" element={<MultilingualSeoPage localeSlug="en" subPageKey="home" />} />
              <Route path="/en/features" element={<MultilingualSeoPage localeSlug="en" subPageKey="features" />} />
              <Route path="/en/pricing" element={<MultilingualSeoPage localeSlug="en" subPageKey="pricing" />} />
              <Route path="/en/about" element={<MultilingualSeoPage localeSlug="en" subPageKey="about" />} />
              <Route path="/en/contact" element={<MultilingualSeoPage localeSlug="en" subPageKey="contact" />} />
              <Route path="/en/faq" element={<MultilingualSeoPage localeSlug="en" subPageKey="faq" />} />
              <Route path="/ur" element={<MultilingualSeoPage localeSlug="ur" subPageKey="home" />} />
              <Route path="/ur/features" element={<MultilingualSeoPage localeSlug="ur" subPageKey="features" />} />
              <Route path="/ur/pricing" element={<MultilingualSeoPage localeSlug="ur" subPageKey="pricing" />} />
              <Route path="/ur/about" element={<MultilingualSeoPage localeSlug="ur" subPageKey="about" />} />
              <Route path="/ur/contact" element={<MultilingualSeoPage localeSlug="ur" subPageKey="contact" />} />
              <Route path="/ur/faq" element={<MultilingualSeoPage localeSlug="ur" subPageKey="faq" />} />
              <Route path="/roman-urdu" element={<MultilingualSeoPage localeSlug="roman-urdu" subPageKey="home" />} />
              <Route path="/roman-urdu/features" element={<MultilingualSeoPage localeSlug="roman-urdu" subPageKey="features" />} />
              <Route path="/roman-urdu/pricing" element={<MultilingualSeoPage localeSlug="roman-urdu" subPageKey="pricing" />} />
              <Route path="/roman-urdu/about" element={<MultilingualSeoPage localeSlug="roman-urdu" subPageKey="about" />} />
              <Route path="/roman-urdu/contact" element={<MultilingualSeoPage localeSlug="roman-urdu" subPageKey="contact" />} />
              <Route path="/roman-urdu/faq" element={<MultilingualSeoPage localeSlug="roman-urdu" subPageKey="faq" />} />
              <Route path="/register" element={<RegisterShopPage />} />
              <Route path="/merchant/register" element={<RegisterShopPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/merchant/login" element={<LoginPage />} />
              <Route path="/select-shop" element={<SelectShopPage />} />
              <Route path="/activate-shop" element={<ActivateShopPage />} />
              <Route path="/restricted" element={<RestrictedAccessPage />} />
              <Route path="/privacy-policy" element={<PlatformLegalPage type="privacy" />} />
              <Route path="/terms-and-conditions" element={<PlatformLegalPage type="terms" />} />
              <Route path="/r/:refCode" element={<ReferralRedirectPage />} />
              <Route path="/r/:restaurantSlug/menu" element={<RestaurantPublicStorefrontPage />} />
              <Route path="/r/:restaurantSlug/t/:tableSlug" element={<RestaurantPublicStorefrontPage />} />
              <Route path="/r/:restaurantSlug/t/:tableSlug/order/:orderId" element={<RestaurantPublicStorefrontPage />} />
              {/* Pakistan-Wide Unified Business Directory (Public) */}
              <Route path="/services" element={<UnifiedBusinessDirectoryPage />} />
              <Route path="/services/register" element={<ServiceRegisterRedirect />} />
              <Route path="/services/:categorySlug" element={<UnifiedBusinessDirectoryPage />} />
              <Route path="/service-provider/:providerSlug" element={<ServiceProviderStorefrontPage mode="profile" />} />
              <Route path="/service-provider/:providerSlug/book" element={<ServiceProviderStorefrontPage mode="book" />} />
              <Route path="/service-provider/:providerSlug/service/:serviceId" element={<ServiceProviderStorefrontPage mode="service" />} />
              <Route path="/service-provider/:providerSlug/track" element={<ServiceProviderStorefrontPage mode="track" />} />
              {/* Real Estate & Property Marketplace (Feature-Flagged Until Verified) */}
              <Route
                path="/properties"
                element={
                  FEATURE_FLAGS.REAL_ESTATE_ENABLED ? (
                    <RealEstateMarketplacePage />
                  ) : (
                    <RealEstateUnavailablePage />
                  )
                }
              />
              <Route
                path="/property/:propertyId"
                element={
                  FEATURE_FLAGS.REAL_ESTATE_ENABLED ? (
                    <RealEstateDetailPage />
                  ) : (
                    <RealEstateUnavailablePage />
                  )
                }
              />
              <Route
                path="/agency/:agencySlug"
                element={
                  FEATURE_FLAGS.REAL_ESTATE_ENABLED ? (
                    <RealEstateAgencyStorefrontPage />
                  ) : (
                    <RealEstateUnavailablePage />
                  )
                }
              />

              {/* Layer 2B: Individual Salesman Portal (Strict Role Guard) */}
              <Route path="/salesman/login" element={<SalesmanLoginPage />} />
              <Route path="/salesman" element={<SalesmanLayout />}>
                <Route index element={<SalesmanDashboardPage />} />
                <Route path="leads" element={<SalesmanDashboardPage />} />
                <Route path="referrals" element={<SalesmanDashboardPage />} />
                <Route path="targets" element={<SalesmanDashboardPage />} />
                <Route path="commissions" element={<SalesmanDashboardPage />} />
                <Route path="payouts" element={<SalesmanDashboardPage />} />
                <Route path="expenses" element={<SalesmanDashboardPage />} />
                <Route path="materials" element={<SalesmanDashboardPage />} />
                <Route path="activities" element={<SalesmanDashboardPage />} />
                <Route path="qr" element={<SalesmanDashboardPage />} />
                <Route path="notifications" element={<SalesmanDashboardPage />} />
              </Route>

              {/* Layer 2C: Sales Manager Portal (Strict Team-Scoped Role Guard) */}
              <Route path="/sales-manager/login" element={<SalesManagerLoginPage />} />
              <Route path="/sales-manager" element={<SalesManagerLayout />}>
                <Route index element={<SalesManagerDashboardPage />} />
                <Route path="team" element={<SalesManagerDashboardPage />} />
                <Route path="leads" element={<SalesManagerDashboardPage />} />
                <Route path="activities" element={<SalesManagerDashboardPage />} />
                <Route path="targets" element={<SalesManagerDashboardPage />} />
                <Route path="reports" element={<SalesManagerDashboardPage />} />
                <Route path="bonuses" element={<SalesManagerDashboardPage />} />
              </Route>

              {/* Layer 2D: Referral Agent Portal (Referral & Approved Rewards Only) */}
              <Route path="/referral/login" element={<ReferralLoginPage />} />
              <Route path="/referral/register" element={<ReferralRegisterPage />} />
              <Route path="/referral" element={<ReferralLayout />}>
                <Route index element={<ReferralDashboardPage />} />
                <Route path="qr" element={<ReferralDashboardPage />} />
                <Route path="referrals" element={<ReferralDashboardPage />} />
                <Route path="rewards" element={<ReferralDashboardPage />} />
              </Route>

              {/* Layer 2: Super Admin Portal (/super-admin/* and /admin/* strictly Super Admin only) */}
              {['/super-admin', '/admin'].map((adminPrefix) => (
                <Route key={adminPrefix} path={adminPrefix} element={<SuperAdminLayout />}>
                  <Route index element={<SuperAdminDashboardPage />} />
                  <Route path="shops" element={<SuperAdminShopsPage />} />
                  <Route path="shops/:shopId" element={<SuperAdminShopDetailPage />} />
                  <Route path="plans" element={<SuperAdminPlansPage />} />
                  <Route path="payments" element={<SuperAdminPaymentsPage />} />
                  <Route path="analytics" element={<SuperAdminAnalyticsPage />} />
                  <Route path="support" element={<SuperAdminSupportPage />} />
                  <Route path="audit-logs" element={<SuperAdminAuditLogsPage />} />
                  <Route path="seo-locations" element={<SuperAdminSeoLocationsPage />} />
                  <Route path="directory" element={<SuperAdminDirectoryPage />} />
                  <Route path="restaurants" element={<SuperAdminRestaurantsPage />} />
                  <Route path="home-services" element={<SuperAdminHomeServicesPage />} />
                  <Route path="real-estate" element={<SuperAdminRealEstatePage />} />
                  <Route path="settings" element={<SuperAdminSettingsPage />} />
                  <Route path="sales" element={<SalesOverviewPage />} />
                  <Route path="sales/portal" element={<SalesPortalAccessPage />} />
                  <Route path="sales/members" element={<SalesMembersPage />} />
                  <Route path="sales/members/new" element={<SalesMembersPage defaultCreateOpen />} />
                  <Route path="sales/members/:memberId" element={<SalesMemberDetailPage />} />
                  <Route path="sales/teams" element={<SalesTeamsPage />} />
                  <Route path="sales/leads" element={<SalesLeadsPage />} />
                  <Route path="sales/registrations" element={<SalesRegistrationsPage />} />
                  <Route path="sales/referrals" element={<SalesReferralsPage />} />
                  <Route path="sales/targets" element={<SalesTargetsPage />} />
                  <Route path="sales/commissions" element={<SalesCommissionsPage />} />
                  <Route path="sales/payouts" element={<SalesPayoutsPage />} />
                  <Route path="sales/qr-codes" element={<SalesQrCodesPage />} />
                  <Route path="sales/reports" element={<SalesReportsPage />} />
                  <Route path="sales/activity-logs" element={<SalesActivityLogsPage />} />
                  <Route path="sales/settings" element={<SalesSettingsPage />} />
                </Route>
              ))}

              {/* Layer 3: Shop Admin Management Portal */}
              <Route path="/dashboard" element={<ShopDashboardLayout />}>
                <Route index element={<ShopOverviewPage />} />
                <Route path="pos" element={<ShopPosPage />} />
                <Route path="products" element={<ShopProductsPage />} />
                <Route path="categories" element={<ShopCategoriesPage />} />
                <Route path="orders" element={<ShopOrdersPage />} />
                <Route path="customers" element={<ShopCustomersPage />} />
                <Route path="khata" element={<ShopKhataPage />} />
                <Route path="inventory" element={<ShopInventoryPage />} />
                <Route path="purchases" element={<ShopPurchasesPage />} />
                <Route path="suppliers" element={<ShopSuppliersPage />} />
                <Route path="coupons" element={<ShopCouponsPage />} />
                <Route path="banners" element={<ShopBannersPage />} />
                <Route path="appearance" element={<ShopAppearancePage />} />
                <Route path="settings" element={<ShopSettingsPage />} />
                <Route path="staff" element={<ShopStaffPage />} />
                <Route path="reports" element={<ShopReportsPage />} />
                <Route path="subscription" element={<ShopSubscriptionPage />} />
                <Route path="profile" element={<ShopProfilePage />} />
                <Route path="marketing" element={<ShopMarketingPage />} />
                <Route path="gym/members" element={<GymMembersPage />} />
                <Route path="gym/attendance" element={<GymAttendancePage />} />
                <Route path="gym/trainers" element={<GymTrainersPage />} />
                <Route path="clinic/appointments" element={<ClinicAppointmentsPage />} />
                <Route path="clinic/patients" element={<ClinicPatientsPage />} />
                <Route path="clinic/doctors" element={<ClinicDoctorsPage />} />
                <Route path="carwash/queue" element={<CarWashQueuePage />} />
                <Route path="carwash/vehicles" element={<CarWashVehiclesPage />} />
                <Route path="carwash/packages" element={<CarWashPackagesPage />} />
                <Route path="dealer/inventory" element={<DealerInventoryPage />} />
                <Route path="dealer/leads-deals" element={<DealerLeadsDealsPage />} />
                <Route path="barber/appointments" element={<BarberAppointmentsPage />} />
                <Route path="barber/services" element={<BarberServicesPage />} />
                <Route path="barber/staff" element={<BarberStaffPage />} />
                <Route path="barber/customers" element={<BarberCustomersPage />} />
                <Route path="dairy/deliveries" element={<MilkDeliveriesPage />} />
                <Route path="dairy/subscriptions" element={<MilkSubscriptionsPage />} />
                <Route path="dairy/ledger" element={<MilkLedgerPage />} />
                <Route path="wholesale/pricing" element={<WholesalePricingPage />} />
                <Route path="wholesale/quotations" element={<WholesaleQuotationsPage />} />
                <Route path="wholesale/orders" element={<WholesaleOrdersPage />} />
                <Route path="quick-vendor" element={<MicroVendorQuickPage />} />
                <Route path="home-seller/catalog" element={<HomeSellerCatalogPage />} />
                <Route path="service/jobs" element={<ServiceJobsPage />} />
                <Route path="service/quotations" element={<ServiceQuotationsPage />} />
                <Route path="service/catalog" element={<ServiceCatalogPage />} />
                <Route path="payments" element={<IndustryPaymentsPage />} />
                <Route path="industry-reports" element={<IndustryReportsPage />} />
                <Route path="restaurant" element={<RestaurantOverviewPage />} />
                <Route path="restaurant/overview" element={<RestaurantOverviewPage />} />
                <Route path="restaurant/pos" element={<RestaurantPosPage />} />
                <Route path="restaurant/tables" element={<RestaurantTablesPage />} />
                <Route path="restaurant/qr-codes" element={<RestaurantQrCodesPage />} />
                <Route path="restaurant/menu" element={<RestaurantDigitalMenuPage />} />
                <Route path="restaurant/categories" element={<RestaurantCategoriesPage />} />
                <Route path="restaurant/products" element={<RestaurantFoodProductsPage />} />
                <Route path="restaurant/modifiers" element={<RestaurantModifiersPage />} />
                <Route path="restaurant/orders" element={<RestaurantLiveOrdersPage />} />
                <Route path="restaurant/kitchen" element={<RestaurantKitchenDisplayPage />} />
                <Route path="restaurant/payments" element={<RestaurantPaymentsPage />} />
                <Route path="restaurant/whatsapp" element={<RestaurantWhatsappPage />} />
                <Route path="restaurant/reports" element={<RestaurantReportsPage />} />
                <Route path="restaurant/settings" element={<RestaurantSettingsPage />} />
                <Route path="home-services/services" element={<HomeServicesCatalogPage />} />
                <Route path="home-services/bookings" element={<HomeServicesBookingsPage />} />
                <Route path="home-services/calendar" element={<HomeServicesCalendarPage />} />
                <Route path="home-services/customers" element={<HomeServicesCustomersPage />} />
                <Route path="home-services/quotations" element={<HomeServicesQuotationsPage />} />
                <Route path="home-services/technicians" element={<HomeServicesTechniciansPage />} />
                <Route path="home-services/areas" element={<HomeServicesAreasPage />} />
                <Route path="home-services/reviews" element={<HomeServicesReviewsPage />} />
                <Route path="home-services/payments" element={<HomeServicesPaymentsPage />} />
                <Route path="home-services/reports" element={<HomeServicesReportsPage />} />
                <Route path="home-services/profile" element={<HomeServicesProfilePage />} />
                <Route path="home-services/settings" element={<HomeServicesSettingsPage />} />
                <Route
                  path="real-estate/properties"
                  element={
                    FEATURE_FLAGS.REAL_ESTATE_ENABLED ? (
                      <RealEstatePropertiesPage />
                    ) : (
                      <RealEstateUnavailablePage compact />
                    )
                  }
                />
                <Route
                  path="real-estate/leads"
                  element={
                    FEATURE_FLAGS.REAL_ESTATE_ENABLED ? (
                      <RealEstateLeadsPage />
                    ) : (
                      <RealEstateUnavailablePage compact />
                    )
                  }
                />
                <Route
                  path="real-estate/deals"
                  element={
                    FEATURE_FLAGS.REAL_ESTATE_ENABLED ? (
                      <RealEstateDealsPage />
                    ) : (
                      <RealEstateUnavailablePage compact />
                    )
                  }
                />
                <Route
                  path="real-estate/settings"
                  element={
                    FEATURE_FLAGS.REAL_ESTATE_ENABLED ? (
                      <RealEstateSettingsPage />
                    ) : (
                      <RealEstateUnavailablePage compact />
                    )
                  }
                />
              </Route>

              {/* Layer 4: Multi-Tenant Public Storefronts (/s/:shopSlug, /shop/:shopSlug, /dairy/:shopSlug) */}
              {[
                { path: '/s/:shopSlug', prefix: '/s' as const },
                { path: '/shop/:shopSlug', prefix: '/shop' as const },
                { path: '/dairy/:shopSlug', prefix: '/dairy' as const },
              ].map((mount) => (
                <Route
                  key={mount.path}
                  path={mount.path}
                  element={<TenantRouteWrapper basePrefix={mount.prefix} />}
                >
                  <Route index element={<StorefrontIndexPage />} />
                  <Route path="shop" element={<ShopPage />} />
                  <Route path="product/:id" element={<ProductDetailPage />} />
                  <Route path="cart" element={<CartPage />} />
                  <Route path="checkout" element={<CheckoutPage />} />
                  <Route path="order-success/:id" element={<OrderSuccessPage />} />
                  <Route path="account" element={<AccountPage />} />
                  <Route path="tracking" element={<OrderTrackingPage />} />
                  <Route path="contact" element={<ContactPage />} />
                  <Route path="about" element={<AboutPage />} />
                  <Route path="faq" element={<FAQPage />} />
                  <Route path="return-policy" element={<ReturnPolicyPage />} />
                  <Route path="terms" element={<TermsPage />} />
                  <Route path="terms-and-conditions" element={<TermsPage />} />
                  <Route path="privacy" element={<PrivacyPage />} />
                  <Route path="privacy-policy" element={<PrivacyPage />} />
                  <Route path="*" element={<StoreNotFoundPage />} />
                </Route>
              ))}

              {/* Layer 4B: Industry Vertical Public Portals (/gym, /clinic, /carwash, /dealer, /barber, /service) */}
              {[
                { path: '/gym/:shopSlug', prefix: '/gym' as const },
                { path: '/clinic/:shopSlug', prefix: '/clinic' as const },
                { path: '/carwash/:shopSlug', prefix: '/carwash' as const },
                { path: '/dealer/:shopSlug', prefix: '/dealer' as const },
                { path: '/barber/:shopSlug', prefix: '/barber' as const },
                { path: '/service/:shopSlug', prefix: '/service' as const },
              ].map((mount) => (
                <Route
                  key={mount.path}
                  path={mount.path}
                  element={<TenantRouteWrapper basePrefix={mount.prefix} />}
                >
                  <Route index element={<IndustryPublicPage />} />
                  <Route path="contact" element={<ContactPage />} />
                  <Route path="about" element={<AboutPage />} />
                  <Route path="terms" element={<TermsPage />} />
                  <Route path="terms-and-conditions" element={<TermsPage />} />
                  <Route path="privacy" element={<PrivacyPage />} />
                  <Route path="privacy-policy" element={<PrivacyPage />} />
                  <Route path="*" element={<StoreNotFoundPage />} />
                </Route>
              ))}

              {/* Legacy Flagship Store & Legal Route Redirects */}
              <Route path="/shop" element={<Navigate to={`/s/${DEFAULT_SHOP_ID}/shop`} replace />} />
              <Route path="/product/:id" element={<LegacyProductRedirect />} />
              <Route path="/cart" element={<Navigate to={`/s/${DEFAULT_SHOP_ID}/cart`} replace />} />
              <Route path="/checkout" element={<Navigate to={`/s/${DEFAULT_SHOP_ID}/checkout`} replace />} />
              <Route path="/order-success/:id" element={<LegacyOrderSuccessRedirect />} />
              <Route path="/account" element={<Navigate to={`/s/${DEFAULT_SHOP_ID}/account`} replace />} />
              <Route path="/tracking" element={<Navigate to={`/s/${DEFAULT_SHOP_ID}/tracking`} replace />} />
              <Route path="/return-policy" element={<Navigate to={`/s/${DEFAULT_SHOP_ID}/return-policy`} replace />} />
              <Route path="/terms" element={<Navigate to="/terms-and-conditions" replace />} />
              <Route path="/privacy" element={<Navigate to="/privacy-policy" replace />} />

              {/* Platform-wide 404 Fallback */}
              <Route path="*" element={<PlatformNotFoundPage />} />
            </Routes>
            </React.Suspense>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
      </LanguageProvider>
    </AppErrorBoundary>
  );
}
