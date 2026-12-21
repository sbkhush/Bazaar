import React, { useState } from 'react';
import { NavLink, Outlet, Link, Navigate, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  CreditCard,
  Receipt,
  BarChart3,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Loader2,
  LifeBuoy,
  History,
  Settings,
  TrendingUp,
  UserCheck,
  Users,
  UserPlus,
  UsersRound,
  Target,
  Building2,
  Share2,
  Award,
  Coins,
  Wallet,
  QrCode,
  FileBarChart2,
  ClipboardList,
  Sliders,
  ChevronDown,
  ChevronRight,
  Globe2,
  UtensilsCrossed,
  Wrench,
  FolderKanban,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/common/BrandLogo';
import { BRAND } from '../config/brand';
import { FEATURE_FLAGS } from '../config/featureFlags';
import { useLanguage } from '../i18n';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { ThemeToggle } from '../components/common/ThemeToggle';

export const SuperAdminLayout: React.FC = () => {
  const { currentUser, isSuperAdmin, authorizedHomePath, loading, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [salesOpen, setSalesOpen] = useState(true);
  const navigate = useNavigate();
  const { t, isRtl } = useLanguage();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F3EC] dark:bg-[#0B0D10]">
        <Loader2 className="w-7 h-7 animate-spin text-[#0B6B54] dark:text-[#149B78]" />
      </div>
    );
  }

  // Strict route guard: unauthenticated -> /login
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // Strict route guard: any non-Super Admin (salesman, sales_manager, referral_agent, shop_owner, customer) -> redirect away immediately
  if (!isSuperAdmin) {
    return <Navigate to={authorizedHomePath} replace />;
  }

  const navItems = [
    { to: '/super-admin', label: t('superAdmin.nationalOverview'), icon: LayoutDashboard, end: true },
    { to: '/super-admin/shops', label: t('superAdmin.allShops'), icon: Store },
    { to: '/super-admin/directory', label: 'Business Directory', icon: FolderKanban },
    { to: '/super-admin/restaurants', label: 'Restaurants', icon: UtensilsCrossed },
    { to: '/super-admin/home-services', label: 'Home Services', icon: Wrench },
    ...(FEATURE_FLAGS.REAL_ESTATE_ENABLED
      ? [{ to: '/super-admin/real-estate', label: 'Real Estate', icon: Building2 }]
      : []),
    { to: '/super-admin/plans', label: t('superAdmin.plans'), icon: CreditCard },
    { to: '/super-admin/payments', label: t('superAdmin.payments'), icon: Receipt },
    { to: '/super-admin/analytics', label: t('superAdmin.analytics'), icon: BarChart3 },
    { to: '/super-admin/support', label: t('superAdmin.supportTickets'), icon: LifeBuoy },
    { to: '/super-admin/audit-logs', label: 'Audit Logs', icon: History },
    { to: '/super-admin/seo-locations', label: 'All-Pakistan SEO', icon: Globe2 },
    { to: '/super-admin/settings', label: t('superAdmin.settings'), icon: Settings },
  ];

  const salesNavItems = [
    { to: '/super-admin/sales', label: 'Sales Overview', icon: TrendingUp, end: true },
    { to: '/super-admin/sales/portal', label: 'Salesman Portal', icon: UserCheck },
    { to: '/super-admin/sales/members', label: 'All Salesmen', icon: Users, end: true },
    { to: '/super-admin/sales/members/new', label: 'Add New Salesman', icon: UserPlus },
    { to: '/super-admin/sales/teams', label: 'Sales Teams', icon: UsersRound },
    { to: '/super-admin/sales/leads', label: 'Sales Leads', icon: Target },
    { to: '/super-admin/sales/registrations', label: 'Shop Registrations', icon: Building2 },
    { to: '/super-admin/sales/referrals', label: 'Referrals', icon: Share2 },
    { to: '/super-admin/sales/targets', label: 'Sales Targets', icon: Award },
    { to: '/super-admin/sales/commissions', label: 'Commission Management', icon: Coins },
    { to: '/super-admin/sales/payouts', label: 'Payout Management', icon: Wallet },
    { to: '/super-admin/sales/qr-codes', label: 'QR Code Management', icon: QrCode },
    { to: '/super-admin/sales/reports', label: 'Sales Reports', icon: FileBarChart2 },
    { to: '/super-admin/sales/activity-logs', label: 'Activity Logs', icon: ClipboardList },
    { to: '/super-admin/sales/settings', label: 'Sales Settings', icon: Sliders },
  ];

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  const sidebarTranslate = isRtl
    ? sidebarOpen
      ? 'translate-x-0'
      : 'translate-x-full lg:translate-x-0'
    : sidebarOpen
    ? 'translate-x-0'
    : '-translate-x-full lg:translate-x-0';

  return (
    <div className="min-h-screen bg-[#F7F3EC] dark:bg-[#0B0D10] text-[#111317] dark:text-[#F4EFE6] flex transition-colors duration-200">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#0B0D10]/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Deep Obsidian Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 start-0 z-50 w-64 bg-[#0B0D10] text-[#D4CEC2] border-e border-[#252C36] flex flex-col transform transition-transform duration-200 ${sidebarTranslate}`}
      >
        <div className="h-16 px-5 border-b border-[#252C36] flex items-center justify-between">
          <Link to="/super-admin" className="flex items-center gap-2.5">
            <BrandLogo variant="icon" tone="light" size="sm" />
            <div>
              <p className="font-display text-sm font-extrabold text-[#F4EFE6] leading-none">{BRAND.name}</p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] mt-1 text-[#C9A76A]">
                Super Admin
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden text-[#A3A8B2] hover:text-[#F4EFE6] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#0B6B54] text-[#F4EFE6] shadow-xs'
                    : 'text-[#A3A8B2] hover:text-[#F4EFE6] hover:bg-[#191F27]'
                }`
              }
            >
              <item.icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>{item.label}</span>
            </NavLink>
          ))}

          {/* Sales Management Group */}
          <div className="pt-4 mt-4 border-t border-[#252C36]">
            <button
              type="button"
              onClick={() => setSalesOpen((prev) => !prev)}
              className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#C9A76A] hover:text-[#DFC48F] cursor-pointer"
            >
              <span>Sales Management</span>
              {salesOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>

            {salesOpen && (
              <div className="mt-1 space-y-0.5">
                {salesNavItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-[#0B6B54] text-[#F4EFE6]'
                          : 'text-[#A3A8B2] hover:text-[#F4EFE6] hover:bg-[#191F27]'
                      }`
                    }
                  >
                    <item.icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="p-4 border-t border-[#252C36] space-y-2">
          <div className="px-2 py-1">
            <p className="text-[11px] font-semibold text-[#F4EFE6] truncate ltr-isolate">{currentUser.email}</p>
            <p className="text-[10px] text-[#C9A76A]">Platform Owner</p>
          </div>
          <Link
            to="/"
            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#D4CEC2] hover:bg-[#191F27] transition-colors"
          >
            <span>{t('common.home')}</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#A3A8B2]" />
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-rose-400 hover:bg-rose-950/40 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('common.signOut')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-[#FFFDFA] dark:bg-[#12161C] border-b border-[#DFD7C8] dark:border-[#252C36] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-[#DFD7C8] dark:border-[#252C36] text-[#111317] dark:text-[#F4EFE6] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-display text-sm sm:text-base font-bold text-[#111317] dark:text-[#F4EFE6]">
              {t('superAdmin.controlCenter')}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <LanguageSwitcher compact />
            <Link
              to="/dashboard"
              className="px-3 py-1.5 rounded-lg border border-[#DFD7C8] dark:border-[#252C36] text-xs font-semibold text-[#111317] dark:text-[#F4EFE6] hover:border-[#9A793E] dark:hover:border-[#C9A76A] transition-colors"
            >
              {t('nav.overview')}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
