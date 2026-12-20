import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { UpgradeRequiredBanner } from '../components/common/UpgradeRequiredBanner';
import { OnboardingChecklist } from '../components/dashboard/OnboardingChecklist';
import {
  LayoutDashboard,
  Package,
  Grid,
  ShoppingCart,
  Users,
  Boxes,
  Ticket,
  Image as ImageIcon,
  Palette,
  Settings,
  UserCog,
  BarChart3,
  CreditCard,
  UserCircle,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Eye,
  AlertTriangle,
  Store,
  Loader2,
  Bell,
  Calculator,
  Truck,
  BookOpen,
  Receipt,
  Lock,
  QrCode,
  Dumbbell,
  CalendarCheck,
  Stethoscope,
  Car,
  Sparkles,
  Handshake,
  Wallet,
  ClipboardList,
  Scissors,
  Droplets,
  CalendarRange,
  Clock,
  MessageCircle,
  RefreshCw,
  Wrench,
  FileSpreadsheet,
  Zap,
  Layers,
  UtensilsCrossed,
  ChefHat,
  SlidersHorizontal,
  LayoutGrid,
  Calendar,
  MapPin,
  Star,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DashboardProvider, useDashboard } from './DashboardContext';
import { NotificationItem } from '../types';
import {
  subscribeShopNotifications,
  markNotificationRead,
  markAllShopNotificationsRead,
} from '../services/tenantService';
import {
  buildIndustryPublicPath,
  getIndustryMeta,
  getSidebarNavForIndustry,
  NavIconKey,
} from '../config/industryConfig';
import { useLanguage } from '../i18n';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { ThemeToggle } from '../components/common/ThemeToggle';

type IndustryAccentKey = 'retail' | 'restaurant' | 'services' | 'health' | 'automotive';

function getIndustryAccentKey(industryGroup: string, businessType: string): IndustryAccentKey {
  if (industryGroup === 'restaurant' || industryGroup === 'milk_shop') return 'restaurant';
  if (industryGroup === 'home_services' || industryGroup === 'service_provider' || industryGroup === 'barber') {
    return 'services';
  }
  if (industryGroup === 'clinic' || industryGroup === 'gym' || businessType === 'pharmacy') {
    return 'health';
  }
  if (industryGroup === 'carwash' || industryGroup === 'car_dealer') return 'automotive';
  return 'retail';
}

const NAV_ICONS: Record<NavIconKey, any> = {
  overview: LayoutDashboard,
  pos: Calculator,
  products: Package,
  categories: Grid,
  orders: ShoppingCart,
  purchases: Receipt,
  suppliers: Truck,
  customers: Users,
  khata: BookOpen,
  inventory: Boxes,
  coupons: Ticket,
  banners: ImageIcon,
  marketing: QrCode,
  appearance: Palette,
  settings: Settings,
  staff: UserCog,
  reports: BarChart3,
  subscription: CreditCard,
  profile: UserCircle,
  members: Users,
  attendance: QrCode,
  trainers: Dumbbell,
  appointments: CalendarCheck,
  patients: ClipboardList,
  doctors: Stethoscope,
  queue: Sparkles,
  vehicles: Car,
  packages: Package,
  deals: Handshake,
  payments: Wallet,
  barber_services: Scissors,
  milk_deliveries: Droplets,
  milk_plans: CalendarRange,
  wholesale: Layers,
  quotations: FileSpreadsheet,
  quick_sale: Zap,
  service_jobs: Wrench,
  restaurant_tables: LayoutGrid,
  restaurant_qr: QrCode,
  restaurant_menu: UtensilsCrossed,
  restaurant_modifiers: SlidersHorizontal,
  restaurant_kitchen: ChefHat,
  restaurant_whatsapp: MessageCircle,
  hs_calendar: Calendar,
  hs_areas: MapPin,
  hs_reviews: Star,
};

const DashboardShell: React.FC = () => {
  const {
    currentUser,
    loading: authLoading,
    shopMemberships,
    assignedShops,
    pendingMerchantInvites,
    workspaceResolutionState,
    workspaceError,
    retryWorkspaceResolution,
    activeShopId,
    setActiveShopId,
    isSuperAdmin,
    isBlocked,
    authorizedRole,
    authorizedHomePath,
    logout,
  } = useAuth();
  const {
    shopId,
    shop,
    businessType,
    rawBusinessType,
    businessTypeInvalid,
    industryGroup,
    dashboardLayout,
    publicStorePath,
    trialInfo,
    platformWhatsapp,
    loading: dashLoading,
    loadError,
    isReadOnly,
    isSuspended,
    isExpired,
    hasPermission,
    canUseFeature,
    checkEntitlement,
    refreshDashboard,
  } = useDashboard();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const navigate = useNavigate();
  const location = useLocation();
  const { t, isRtl } = useLanguage();

  useEffect(() => {
    if (!shopId || shop?.id !== shopId) {
      setNotifications([]);
      return;
    }
    const unsubscribe = subscribeShopNotifications(shopId, setNotifications);
    return () => {
      unsubscribe();
    };
  }, [shopId, shop?.id]);

  if (authLoading || dashLoading || (Boolean(currentUser) && workspaceResolutionState === 'loading')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F3EC] dark:bg-[#0B0D10] gap-2 text-xs text-[#545861] dark:text-[#A3A8B2]">
        <Loader2 className="w-6 h-6 animate-spin text-[#0B6B54] dark:text-[#149B78]" />
        Loading Shop Workspace...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#F7F3EC] dark:bg-[#0B0D10] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FFFDFA] dark:bg-[#12161C] border border-[#DFD7C8] dark:border-[#252C36] rounded-2xl p-8 text-center space-y-4">
          <Store className="w-10 h-10 text-[#9A793E] dark:text-[#C9A76A] mx-auto" />
          <h1 className="font-display text-xl font-extrabold text-[#111317] dark:text-[#F4EFE6]">Sign In to Manage Your Store</h1>
          <p className="text-xs text-[#545861] dark:text-[#A3A8B2]">
            Log in with your merchant owner or staff account to access your store dashboard.
          </p>
          <div className="flex gap-2.5 pt-2">
            <Link to="/login" className="flex-1 py-2.5 bg-[#0B6B54] hover:bg-[#085341] dark:bg-[#149B78] text-white rounded-xl text-xs font-bold">
              Merchant Login
            </Link>
            <Link to="/register" className="flex-1 py-2.5 border border-[#DFD7C8] dark:border-[#252C36] text-[#111317] dark:text-[#F4EFE6] rounded-xl text-xs font-semibold">
              Open New Store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (
    isBlocked ||
    (!isSuperAdmin &&
      assignedShops.length > 0 &&
      assignedShops.every((s) => (s.shopStatus || s.status) === 'suspended'))
  ) {
    return <Navigate to="/restricted" replace />;
  }

  if (workspaceResolutionState === 'error' || (loadError && !shop)) {
    return (
      <div className="min-h-screen bg-[#F7F3EC] dark:bg-[#0B0D10] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FFFDFA] dark:bg-[#12161C] border border-rose-300 dark:border-rose-900/60 rounded-2xl p-8 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-rose-600 mx-auto" />
          <h1 className="font-display text-xl font-extrabold text-[#111317] dark:text-[#F4EFE6]">Unable to Verify Store Workspace</h1>
          <p className="text-xs text-[#545861] dark:text-[#A3A8B2] leading-relaxed">
            {workspaceError || loadError || 'Database connection could not be verified. Your store records remain safe.'}
          </p>
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => retryWorkspaceResolution().then(() => refreshDashboard())}
              className="flex-1 py-2.5 bg-[#0B6B54] hover:bg-[#085341] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry Connection
            </button>
            <button
              type="button"
              onClick={() => logout().then(() => navigate('/login'))}
              className="px-4 py-2.5 border border-[#DFD7C8] dark:border-[#252C36] rounded-xl text-xs font-semibold text-[#111317] dark:text-[#F4EFE6]"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isSuperAdmin && shopMemberships.length === 0 && pendingMerchantInvites.length > 0) {
    return <Navigate to="/activate-shop" replace />;
  }

  if (!isSuperAdmin && !activeShopId && shopMemberships.length > 1 && !isReadOnly) {
    return <Navigate to="/select-shop" replace />;
  }

  if (shop && businessTypeInvalid) {
    return (
      <div className="min-h-screen bg-[#F7F3EC] dark:bg-[#0B0D10] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FFFDFA] dark:bg-[#12161C] border border-amber-300 dark:border-amber-900/60 rounded-2xl p-8 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-[#9A793E] dark:text-[#C9A76A] mx-auto" />
          <h1 className="font-display text-xl font-extrabold text-[#111317] dark:text-[#F4EFE6]">Business Type Needs Configuration</h1>
          <p className="text-xs text-[#545861] dark:text-[#A3A8B2] leading-relaxed">
            Your workspace (<span className="font-semibold text-[#111317] dark:text-[#F4EFE6]">{shop.name}</span>) has an unrecognized business category:{' '}
            <code className="px-1.5 py-0.5 bg-[#EFE8DC] dark:bg-[#191F27] rounded text-[#111317] dark:text-[#F4EFE6]">{rawBusinessType}</code>. To avoid loading the wrong modules, dashboard initialization was paused.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => refreshDashboard()}
              className="flex-1 py-2.5 bg-[#0B6B54] hover:bg-[#085341] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry Check
            </button>
            <Link
              to="/contact"
              className="flex-1 py-2.5 border border-[#DFD7C8] dark:border-[#252C36] rounded-xl text-xs font-semibold text-[#111317] dark:text-[#F4EFE6] flex items-center justify-center"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!shop && shopMemberships.length === 0 && !isSuperAdmin) {
    if (['sales_manager', 'salesman', 'referral_agent'].includes(authorizedRole)) {
      return <Navigate to={authorizedHomePath} replace />;
    }
    return (
      <div className="min-h-screen bg-[#F7F3EC] dark:bg-[#0B0D10] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FFFDFA] dark:bg-[#12161C] border border-[#DFD7C8] dark:border-[#252C36] rounded-2xl p-8 text-center space-y-4">
          <Store className="w-10 h-10 text-[#9A793E] dark:text-[#C9A76A] mx-auto" />
          <h1 className="font-display text-xl font-extrabold text-[#111317] dark:text-[#F4EFE6]">No Store Associated Yet</h1>
          <p className="text-xs text-[#545861] dark:text-[#A3A8B2]">
            Signed in as <strong>{currentUser.email}</strong>. Launch your own online general store in 60 seconds.
          </p>
          <div className="flex gap-2.5 pt-2">
            <Link to="/register" className="flex-1 py-2.5 bg-[#0B6B54] text-white rounded-xl text-xs font-bold">
              Create Your Store
            </Link>
            <Link to="/" className="flex-1 py-2.5 border border-[#DFD7C8] dark:border-[#252C36] text-[#111317] dark:text-[#F4EFE6] rounded-xl text-xs font-semibold">
              Platform Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="min-h-screen bg-[#F7F3EC] dark:bg-[#0B0D10] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FFFDFA] dark:bg-[#12161C] border border-[#DFD7C8] dark:border-[#252C36] rounded-2xl p-8 text-center space-y-4">
          <Store className="w-10 h-10 text-[#9A793E] dark:text-[#C9A76A] mx-auto" />
          <h1 className="font-display text-xl font-extrabold text-[#111317] dark:text-[#F4EFE6]">Store Workspace Unavailable</h1>
          <p className="text-xs text-[#545861] dark:text-[#A3A8B2]">
            The selected store could not be loaded or your access has been removed.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => retryWorkspaceResolution().then(() => refreshDashboard())}
              className="flex-1 py-2.5 bg-[#0B6B54] hover:bg-[#085341] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
            {isSuperAdmin ? (
              <Link to="/super-admin/shops" className="flex-1 py-2.5 border border-[#DFD7C8] dark:border-[#252C36] rounded-xl text-xs font-bold text-[#111317] dark:text-[#F4EFE6]">
                Super Admin Shops
              </Link>
            ) : (
              <Link to="/register" className="flex-1 py-2.5 border border-[#DFD7C8] dark:border-[#252C36] rounded-xl text-xs font-bold text-[#111317] dark:text-[#F4EFE6]">
                Create New Store
              </Link>
            )}
            <Link to="/" className="w-full py-2 text-xs font-semibold text-[#545861] dark:text-[#A3A8B2] hover:text-[#111317] dark:hover:text-[#F4EFE6]">
              Platform Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems = getSidebarNavForIndustry(businessType);
  const industryMeta = getIndustryMeta(businessType);
  const visibleNav = navItems.filter((item) => hasPermission(item.perm));
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const querySuffix = isReadOnly && shopId ? `?inspectShopId=${encodeURIComponent(shopId)}` : '';
  const activeNavItem = visibleNav.find((item) =>
    item.end
      ? location.pathname === item.to
      : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
  );
  const activeEntitlement = activeNavItem?.feature ? checkEntitlement(activeNavItem.feature) : null;
  const isUltraSimple = dashboardLayout === 'ultra_simple';
  const translatedIndustry = t(`industries.${businessType}`);
  const businessBadgeLabel =
    shop?.configurableBusinessLabel?.trim() ||
    (translatedIndustry !== `industries.${businessType}` ? translatedIndustry : industryMeta.shortLabel);
  const industryAccent = getIndustryAccentKey(industryGroup, businessType);
  const sidebarTranslateClass = isRtl
    ? sidebarOpen
      ? 'translate-x-0'
      : 'translate-x-full lg:translate-x-0'
    : sidebarOpen
    ? 'translate-x-0'
    : '-translate-x-full lg:translate-x-0';

  return (
    <div
      data-industry-accent={industryAccent}
      className="min-h-screen bg-[#F7F3EC] dark:bg-[#0B0D10] text-[#111317] dark:text-[#F4EFE6] flex transition-colors duration-200"
    >
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#0B0D10]/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Fixed 240px Deep Obsidian Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 start-0 z-50 w-60 bg-[#0E1116] text-[#D4CEC2] border-e border-[#252C36] flex flex-col transform transition-transform duration-200 no-print shrink-0 ${sidebarTranslateClass}`}
      >
        <div className="h-16 px-4 border-b border-[#252C36] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {shop?.logoUrl ? (
              <img src={shop.logoUrl} alt={shop.name} className="w-8 h-8 rounded-lg object-cover border border-[#252C36] shrink-0" />
            ) : (
              <div
                className="w-8 h-8 rounded-lg text-[#F4EFE6] border border-[#C9A76A]/45 flex items-center justify-center font-display font-bold text-sm shrink-0"
                style={{ backgroundColor: 'var(--cat-accent, #0B6B54)' }}
              >
                {(shop?.name || 'S').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-display text-xs font-bold text-[#F4EFE6] truncate">{shop?.name || 'Shop Admin'}</p>
              <p className="text-[11px] font-mono text-[#C9A76A] truncate ltr-isolate">
                {buildIndustryPublicPath(shop?.slug || shopId, businessType)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label={t('common.close')}
            className="lg:hidden p-1.5 text-[#A3A8B2] hover:text-[#F4EFE6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Dashboard Navigation" className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {visibleNav.map((item) => {
            const locked = item.feature ? !canUseFeature(item.feature) : false;
            const IconComp = NAV_ICONS[item.iconKey] || LayoutDashboard;
            const itemLabel = item.labelKey ? t(item.labelKey, undefined, item.label) : item.label;
            return (
              <NavLink
                key={item.to}
                to={`${item.to}${querySuffix}`}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 px-3 ${
                    isUltraSimple ? 'py-2.5 text-sm' : 'py-2 text-xs'
                  } rounded-lg font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--cat-accent,#0B6B54)] text-white font-semibold'
                      : 'text-[#A3A8B2] hover:bg-[#191F27] hover:text-[#F4EFE6]'
                  }`
                }
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <IconComp className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span className="truncate">{itemLabel}</span>
                </span>
                {locked && <Lock className="w-3 h-3 shrink-0 opacity-60" />}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#252C36] space-y-1.5 text-xs">
          {shop && (
            <Link
              to={publicStorePath}
              target="_blank"
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#191F27] border border-[#252C36] hover:border-[#C9A76A]/60 font-medium text-[#F4EFE6] transition-colors"
            >
              <span>{industryMeta.isServiceIndustry ? t('common.viewPublicPage') : t('common.viewStorefront')}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#C9A76A]" />
            </Link>
          )}
          {isSuperAdmin && (
            <Link
              to="/super-admin"
              className="flex items-center justify-between px-3 py-2 rounded-lg border border-[#252C36] hover:bg-[#191F27] font-medium text-[#D4CEC2] hover:text-[#F4EFE6] transition-colors"
            >
              <span>{t('nav.superAdminPortal')}</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => logout().then(() => navigate('/login'))}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-rose-400 hover:bg-rose-950/40 font-medium transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('common.signOut')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {isReadOnly && (
          <div className="bg-[#0B0D10] text-[#F4EFE6] border-b border-[#252C36] px-4 py-2 text-xs flex items-center justify-between gap-2 no-print">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#C9A76A] shrink-0" />
              <span>
                <strong>Super Admin Inspection Mode (Read-Only)</strong> — Inspecting{' '}
                <code className="font-mono text-[#C9A76A]">{shop?.name}</code>
              </span>
            </div>
            <Link to={`/super-admin/shops/${shopId}`} className="underline font-semibold text-[#C9A76A]">
              Return to Shop Dossier
            </Link>
          </div>
        )}

        {(isSuspended || isExpired) && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 px-4 py-2.5 text-xs text-amber-950 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2 no-print">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
              <span>
                {isSuspended
                  ? 'Your storefront is currently suspended or inactive. Public shoppers see a maintenance notice.'
                  : trialInfo.isTrialExpired
                  ? 'Your Free Trial has expired. All products, orders, categories, and customer records remain safely preserved in read-only mode—upgrade to resume publishing.'
                  : 'Your subscription has expired. All existing store data is preserved—renew your plan to keep publishing seamlessly.'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {platformWhatsapp && (
                <a
                  href={`https://wa.me/${platformWhatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Assalam-o-Alaikum, I want to upgrade my SB Khush store "${shop?.name || ''}" (${shop?.slug || ''}).`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 border border-amber-300 dark:border-amber-800 bg-white dark:bg-[#12161C] text-amber-900 dark:text-amber-200 rounded-lg font-semibold flex items-center gap-1 whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> {t('common.whatsappSupport')}
                </a>
              )}
              <Link to="/dashboard/subscription" className="px-3 py-1.5 bg-amber-900 text-white rounded-lg font-semibold whitespace-nowrap">
                {t('common.upgradePlan')}
              </Link>
            </div>
          </div>
        )}

        {!isSuspended && !isExpired && trialInfo.isTrial && (
          <div
            className={`border-b px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2 no-print ${
              trialInfo.reminderStage === 1
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60 text-rose-950 dark:text-rose-200'
                : trialInfo.reminderStage === 3 || trialInfo.reminderStage === 7
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60 text-amber-950 dark:text-amber-200'
                : 'bg-[#FFFDFA] dark:bg-[#12161C] border-[#DFD7C8] dark:border-[#252C36] text-[#111317] dark:text-[#F4EFE6]'
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              <Clock className="w-4 h-4 text-[#9A793E] dark:text-[#C9A76A] shrink-0" />
              <span className="tabular-nums">
                <strong>
                  {t('dashboard.trialRemaining', { days: trialInfo.daysRemaining })}
                </strong>
                {trialInfo.trialEndDate ? ` · ${new Date(trialInfo.trialEndDate).toLocaleDateString('en-PK')}` : ''}
              </span>
            </div>
            <Link
              to="/dashboard/subscription"
              className="px-3 py-1.5 bg-[#0B6B54] hover:bg-[#085341] dark:bg-[#149B78] text-white rounded-lg font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              {t('common.upgradePlan')}
            </Link>
          </div>
        )}

        {/* Sticky Top Bar (h-16) with Theme, Workspace Switcher, Language & Notifications */}
        <header className="h-16 bg-[#FFFDFA] dark:bg-[#12161C] border-b border-[#DFD7C8] dark:border-[#252C36] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-[#DFD7C8] dark:border-[#252C36] text-[#111317] dark:text-[#F4EFE6] hover:bg-[#EFE8DC] dark:hover:bg-[#191F27] shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold text-[#111317] dark:text-[#F4EFE6] truncate">
                {shop?.name || t('dashboard.welcomeWorkspace')}
              </h1>
              <p className="text-[11px] text-[#545861] dark:text-[#A3A8B2] hidden sm:block truncate">
                {businessBadgeLabel} · {shop?.subscription?.planName || 'Starter'} ·{' '}
                <span className="capitalize font-medium text-[#0B6B54] dark:text-[#18B88C]">
                  {shop?.subscription?.status || 'active'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 relative shrink-0">
            <ThemeToggle compact />
            <LanguageSwitcher compact />

            {/* Workspace Switcher in Top Bar */}
            {shopMemberships.length > 1 && !isReadOnly && (
              <div className="flex items-center gap-2">
                <label htmlFor="workspace-switcher" className="sr-only">
                  Switch active store workspace
                </label>
                <select
                  id="workspace-switcher"
                  value={shopId}
                  onChange={(e) => {
                    setActiveShopId(e.target.value);
                    navigate('/dashboard');
                  }}
                  className="max-w-[140px] sm:max-w-[220px] px-2.5 py-1.5 border border-[#DFD7C8] dark:border-[#252C36] rounded-lg text-xs font-medium bg-[#F7F3EC] dark:bg-[#191F27] text-[#111317] dark:text-[#F4EFE6] focus:outline-hidden focus:border-[#0B6B54]"
                >
                  {shopMemberships.map((m) => (
                    <option key={m.shopId} value={m.shopId}>
                      {m.shopName} ({m.role})
                    </option>
                  ))}
                </select>
                <Link
                  to="/select-shop"
                  className="hidden md:inline-block text-xs font-semibold text-[#0B6B54] dark:text-[#18B88C] hover:underline whitespace-nowrap"
                >
                  {t('common.all')} ({shopMemberships.length})
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative p-2 rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] hover:border-[#9A793E] dark:hover:border-[#C9A76A] text-[#111317] dark:text-[#F4EFE6] transition-colors cursor-pointer"
              title={t('common.notifications')}
              aria-label={t('common.notifications')}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -end-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0B6B54] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute end-0 top-12 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-[#FFFDFA] dark:bg-[#12161C] border border-[#DFD7C8] dark:border-[#252C36] rounded-xl shadow-lg p-3 z-50 space-y-2">
                <div className="flex items-center justify-between gap-2 px-1 pb-2 border-b border-[#DFD7C8] dark:border-[#252C36]">
                  <span className="font-display text-xs font-bold text-[#111317] dark:text-[#F4EFE6]">
                    {t('common.notifications')} {unreadCount > 0 ? `(${unreadCount})` : ''}
                  </span>
                  <div className="flex items-center gap-2.5">
                    {unreadCount > 0 && !isReadOnly && (
                      <button
                        type="button"
                        onClick={() => {
                          const unreadIds = notifications.filter((x) => !x.isRead).map((x) => x.id);
                          setNotifications((prev) => prev.map((x) => ({ ...x, isRead: true })));
                          markAllShopNotificationsRead(shopId, unreadIds);
                        }}
                        className="text-[11px] font-semibold text-[#0B6B54] dark:text-[#18B88C] hover:underline cursor-pointer"
                      >
                        {t('common.markAllRead', undefined, 'Mark all read')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] font-medium text-[#545861] dark:text-[#A3A8B2] hover:text-[#111317] dark:hover:text-[#F4EFE6] cursor-pointer"
                    >
                      {t('common.close')}
                    </button>
                  </div>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-[#545861] dark:text-[#A3A8B2] py-4 text-center">{t('common.noRecords')}</p>
                ) : (
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#DFD7C8] dark:divide-[#252C36]">
                    {notifications.slice(0, 15).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          if (!isReadOnly && !n.isRead) {
                            markNotificationRead(shopId, n.id);
                            setNotifications((prev) =>
                              prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x))
                            );
                          }
                          if (n.link) {
                            const [pathPart, hashPart] = n.link.split('#');
                            const target = `${pathPart}${querySuffix}${hashPart ? `#${hashPart}` : ''}`;
                            navigate(target);
                          } else if (n.type === 'message') {
                            navigate(`/dashboard/profile${querySuffix}#inquiries`);
                          }
                          setNotifOpen(false);
                        }}
                        className={`w-full text-start p-2.5 cursor-pointer text-xs hover:bg-[#EFE8DC]/60 dark:hover:bg-[#191F27] transition-colors ${
                          n.isRead ? 'opacity-70' : 'bg-[#0B6B54]/5 dark:bg-[#149B78]/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-[#111317] dark:text-[#F4EFE6] break-words min-w-0 flex-1">
                            {!n.isRead && (
                              <span
                                aria-hidden="true"
                                className="inline-block w-1.5 h-1.5 rounded-full bg-[#0B6B54] dark:bg-[#18B88C] me-1.5 align-middle"
                              />
                            )}
                            {n.title}
                          </p>
                          <span className="text-[10px] text-[#78756C] dark:text-[#A3A8B2] shrink-0 tabular-nums">
                            {new Date(n.createdAt).toLocaleDateString('en-PK')}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#545861] dark:text-[#A3A8B2] mt-0.5 break-words [overflow-wrap:anywhere]">
                          {n.message}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Scrollable Horizontal Tab Strip on Mobile */}
        <nav
          aria-label="Mobile Workspace Tabs"
          className="lg:hidden bg-[#FFFDFA] dark:bg-[#12161C] border-b border-[#DFD7C8] dark:border-[#252C36] px-4 py-2 overflow-x-auto flex items-center gap-1.5 no-print"
        >
          {visibleNav.map((item) => {
            const IconComp = NAV_ICONS[item.iconKey] || LayoutDashboard;
            const itemLabel = item.labelKey ? t(item.labelKey, undefined, item.label) : item.label;
            return (
              <NavLink
                key={item.to}
                to={`${item.to}${querySuffix}`}
                end={item.end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[var(--cat-accent,#0B6B54)] text-white font-semibold'
                      : 'bg-[#F7F3EC] dark:bg-[#191F27] border border-[#DFD7C8] dark:border-[#252C36] text-[#545861] dark:text-[#D4CEC2] hover:text-[#111317] dark:hover:text-[#F4EFE6]'
                  }`
                }
              >
                <IconComp className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span>{itemLabel}</span>
              </NavLink>
            );
          })}
        </nav>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-5">
          {activeEntitlement && !activeEntitlement.allowed && (
            <UpgradeRequiredBanner
              title={`${activeNavItem?.labelKey ? t(activeNavItem.labelKey) : activeNavItem?.label || 'Module'} — ${t('dashboard.upgradeRequiredTitle')}`}
              description={activeEntitlement.message}
              requiredPlan={activeEntitlement.requiredPlanHint}
            />
          )}
          {location.pathname === '/dashboard' && <OnboardingChecklist />}
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export const ShopDashboardLayout: React.FC = () => (
  <DashboardProvider>
    <DashboardShell />
  </DashboardProvider>
);
