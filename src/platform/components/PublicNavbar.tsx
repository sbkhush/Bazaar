import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PlatformSettings } from '../../types';
import { BRAND } from '../../config/brand';
import { FEATURE_FLAGS } from '../../config/featureFlags';
import { DEFAULT_DIRECTORY_CATEGORIES } from '../../config/directoryCategories';
import { BrandLogo } from '../../components/common/BrandLogo';
import { SafeImage } from '../../components/common/SafeImage';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { useLanguage } from '../../i18n';

interface NavLinkItem {
  to: string;
  labelKey?: string;
  fallbackLabel: string;
}

const PRIMARY_NAV_LINKS: NavLinkItem[] = [
  { to: '/services', fallbackLabel: 'Explore Businesses' },
  { to: '/solutions', fallbackLabel: 'Solutions' },
  ...(FEATURE_FLAGS.REAL_ESTATE_ENABLED
    ? [{ to: '/properties', fallbackLabel: 'Properties' }]
    : []),
  { to: '/pricing', labelKey: 'nav.pricing', fallbackLabel: 'Pricing' },
  { to: '/contact', labelKey: 'nav.contact', fallbackLabel: 'Contact' },
];

const CATEGORY_DROPDOWN_LINKS: NavLinkItem[] = DEFAULT_DIRECTORY_CATEGORIES.filter(
  (c) => c.isActive && (c.id !== 'property_real_estate' || FEATURE_FLAGS.REAL_ESTATE_ENABLED)
).map((c) => ({
  to: `/services/${c.slug}`,
  fallbackLabel: c.name,
}));

const RESOURCES_DROPDOWN_LINKS: NavLinkItem[] = [
  { to: '/features', labelKey: 'nav.features', fallbackLabel: 'Features' },
  { to: '/business-software', fallbackLabel: 'All Pakistan Directory' },
  { to: '/guides', fallbackLabel: 'Merchant Guides' },
  { to: '/about', labelKey: 'nav.about', fallbackLabel: 'About SB Khush' },
  { to: '/faq', labelKey: 'nav.faq', fallbackLabel: 'FAQ' },
];

const MOBILE_NAV_LINKS: NavLinkItem[] = [
  { to: '/services', fallbackLabel: 'Explore Businesses' },
  ...CATEGORY_DROPDOWN_LINKS,
  ...(FEATURE_FLAGS.REAL_ESTATE_ENABLED
    ? [{ to: '/properties', fallbackLabel: 'Properties Marketplace' }]
    : []),
  { to: '/solutions', fallbackLabel: 'Solutions' },
  { to: '/features', labelKey: 'nav.features', fallbackLabel: 'Features' },
  { to: '/pricing', labelKey: 'nav.pricing', fallbackLabel: 'Pricing' },
  { to: '/business-software', fallbackLabel: 'All Pakistan' },
  { to: '/guides', fallbackLabel: 'Guides' },
  { to: '/about', labelKey: 'nav.about', fallbackLabel: 'About' },
  { to: '/faq', labelKey: 'nav.faq', fallbackLabel: 'FAQ' },
  { to: '/contact', labelKey: 'nav.contact', fallbackLabel: 'Contact' },
  { to: '/ur', fallbackLabel: 'اردو' },
  { to: '/roman-urdu', fallbackLabel: 'Roman Urdu' },
];

export const PublicNavbar: React.FC<{ platformSettings?: Partial<PlatformSettings> | null }> = ({
  platformSettings,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();
  const { t, isRtl } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const categoriesRef = useRef<HTMLDivElement>(null);
  const brandName = (platformSettings?.platformName || BRAND.name).trim();
  const brandLogoUrl = platformSettings?.logoUrl || '';

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setResourcesOpen(false);
    setCategoriesOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!resourcesOpen && !categoriesOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setResourcesOpen(false);
      }
      if (categoriesRef.current && !categoriesRef.current.contains(e.target as Node)) {
        setCategoriesOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setResourcesOpen(false);
        setCategoriesOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [resourcesOpen, categoriesOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const isCategoryActive = CATEGORY_DROPDOWN_LINKS.some((item) => location.pathname === item.to);
  const isResourceActive = RESOURCES_DROPDOWN_LINKS.some(
    (item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
  );

  return (
    <>
      <header
        className={`sticky top-0 inset-x-0 z-50 h-16 transition-colors duration-200 border-b ${
          scrolled
            ? 'bg-[#FFFDFA]/95 dark:bg-[#0B0D10]/95 backdrop-blur-md border-[#DFD7C8] dark:border-[#252C36]'
            : 'bg-[#F7F3EC]/90 dark:bg-[#0B0D10]/88 backdrop-blur-md border-[#DFD7C8]/70 dark:border-[#252C36]/70'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            onClick={() => {
              if (location.pathname === '/') {
                window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
              }
            }}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            {brandLogoUrl ? (
              <SafeImage
                src={brandLogoUrl}
                alt={`${brandName} logo`}
                width={32}
                height={32}
                className="w-8 h-8 rounded-lg object-cover border border-[#DFD7C8] dark:border-[#252C36] shrink-0"
              />
            ) : (
              <BrandLogo variant="icon" tone="dark" size="sm" />
            )}
            <span className="font-display font-bold text-lg tracking-[-0.02em] text-[#111317] dark:text-[#F4EFE6] whitespace-nowrap">
              {brandName}
            </span>
          </Link>

          {/* Zone 2: Concise Single-Line Navigation */}
          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-6 xl:gap-7">
            {PRIMARY_NAV_LINKS.map((item) => {
              const isActive =
                location.pathname === item.to ||
                (item.to !== '/' && location.pathname.startsWith(`${item.to}/`));
              const label = item.labelKey ? t(item.labelKey, undefined, item.fallbackLabel) : item.fallbackLabel;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative text-sm font-medium transition-colors py-2 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#0B6B54] dark:text-[#18B88C] font-semibold'
                      : 'text-[#545861] dark:text-[#A3A8B2] hover:text-[#111317] dark:hover:text-[#F4EFE6]'
                  }`}
                >
                  {label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#B89452] dark:bg-[#C9A76A] rounded-full"
                    />
                  )}
                </Link>
              );
            })}

            <div className="relative" ref={categoriesRef}>
              <button
                type="button"
                onClick={() => {
                  setCategoriesOpen((v) => !v);
                  setResourcesOpen(false);
                }}
                aria-expanded={categoriesOpen}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 text-sm font-medium transition-colors py-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  isCategoryActive || categoriesOpen
                    ? 'text-[#0B6B54] dark:text-[#18B88C] font-semibold'
                    : 'text-[#545861] dark:text-[#A3A8B2] hover:text-[#111317] dark:hover:text-[#F4EFE6]'
                }`}
              >
                Categories
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    categoriesOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <AnimatePresence>
                {categoriesOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.14 }}
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-1.5 shadow-xl z-50"
                  >
                    {CATEGORY_DROPDOWN_LINKS.map((item) => {
                      const active = location.pathname === item.to;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          role="menuitem"
                          onClick={() => setCategoriesOpen(false)}
                          className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
                            active
                              ? 'bg-[#0B6B54]/10 dark:bg-[#149B78]/15 text-[#0B6B54] dark:text-[#18B88C] font-semibold'
                              : 'text-[#545861] dark:text-[#A3A8B2] hover:bg-[#F7F3EC] dark:hover:bg-[#191F27] hover:text-[#111317] dark:hover:text-[#F4EFE6]'
                          }`}
                        >
                          {item.fallbackLabel}
                        </Link>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => {
                  setResourcesOpen((v) => !v);
                  setCategoriesOpen(false);
                }}
                aria-expanded={resourcesOpen}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 text-sm font-medium transition-colors py-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  isResourceActive || resourcesOpen
                    ? 'text-[#0B6B54] dark:text-[#18B88C] font-semibold'
                    : 'text-[#545861] dark:text-[#A3A8B2] hover:text-[#111317] dark:hover:text-[#F4EFE6]'
                }`}
              >
                Resources
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    resourcesOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <AnimatePresence>
                {resourcesOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.14 }}
                    role="menu"
                    className="absolute right-0 mt-2 w-56 rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-1.5 shadow-xl z-50"
                  >
                    {RESOURCES_DROPDOWN_LINKS.map((item) => {
                      const active =
                        location.pathname === item.to ||
                        (item.to !== '/' && location.pathname.startsWith(`${item.to}/`));
                      const label = item.labelKey
                        ? t(item.labelKey, undefined, item.fallbackLabel)
                        : item.fallbackLabel;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          role="menuitem"
                          onClick={() => setResourcesOpen(false)}
                          className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
                            active
                              ? 'bg-[#0B6B54]/10 dark:bg-[#149B78]/15 text-[#0B6B54] dark:text-[#18B88C] font-semibold'
                              : 'text-[#545861] dark:text-[#A3A8B2] hover:bg-[#F7F3EC] dark:hover:bg-[#191F27] hover:text-[#111317] dark:hover:text-[#F4EFE6]'
                          }`}
                        >
                          {label}
                        </Link>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          {/* Zone 3: Theme + Language + Primary Action */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <ThemeToggle />
            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>

            <Link
              to="/register"
              className="px-4 py-2 rounded-lg bg-[#0B6B54] hover:bg-[#085442] dark:bg-[#149B78] dark:hover:bg-[#18B88C] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {t('common.getStarted')}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="lg:hidden w-10 h-10 rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] hover:border-[#B89452] text-[#111317] dark:text-[#F4EFE6] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#0B0D10]/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={prefersReducedMotion ? { opacity: 0 } : { x: isRtl ? '-100%' : '100%' }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: isRtl ? '-100%' : '100%' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Mobile Navigation"
              className="fixed end-0 top-0 bottom-0 w-full max-w-xs bg-[#FFFDFA] dark:bg-[#12161C] border-s border-[#DFD7C8] dark:border-[#252C36] p-6 flex flex-col justify-between shadow-2xl overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[#DFD7C8] dark:border-[#252C36]">
                  <span className="font-display font-bold text-lg text-[#111317] dark:text-[#F4EFE6] tracking-tight">
                    {brandName}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation menu"
                    className="w-10 h-10 rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-[#F7F3EC] dark:bg-[#191F27] text-[#111317] dark:text-[#F4EFE6] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="mt-4 pb-4 border-b border-[#DFD7C8] dark:border-[#252C36] flex items-center justify-between gap-2">
                  <LanguageSwitcher />
                  <ThemeToggle compact={false} />
                </div>

                <div className="mt-4 flex flex-col gap-0.5">
                  <Link
                    to="/"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium text-[#545861] dark:text-[#A3A8B2] hover:text-[#111317] dark:hover:text-[#F4EFE6] hover:bg-[#F7F3EC] dark:hover:bg-[#191F27] transition-colors"
                  >
                    {t('common.home')}
                  </Link>
                  {MOBILE_NAV_LINKS.map((item) => {
                    const label = item.labelKey ? t(item.labelKey, undefined, item.fallbackLabel) : item.fallbackLabel;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className="w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium text-[#545861] dark:text-[#A3A8B2] hover:text-[#111317] dark:hover:text-[#F4EFE6] hover:bg-[#F7F3EC] dark:hover:bg-[#191F27] transition-colors"
                      >
                        {label}
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="pt-5 border-t border-[#DFD7C8] dark:border-[#252C36]">
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="w-full py-3 px-4 rounded-lg bg-[#0B6B54] hover:bg-[#085442] dark:bg-[#149B78] dark:hover:bg-[#18B88C] text-white text-sm font-semibold flex items-center justify-center transition-colors"
                >
                  {t('common.getStarted')}
                </Link>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
