import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PlatformSettings } from '../../types';
import { BRAND } from '../../config/brand';
import { BrandLogo } from '../../components/common/BrandLogo';
import { SafeImage } from '../../components/common/SafeImage';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import { useLanguage } from '../../i18n';

interface NavLinkItem {
  to: string;
  labelKey?: string;
  fallbackLabel: string;
}

const PRIMARY_NAV_LINKS: NavLinkItem[] = [
  { to: '/solutions', fallbackLabel: 'Solutions' },
  { to: '/services', fallbackLabel: 'Services' },
  { to: '/properties', fallbackLabel: 'Properties' },
  { to: '/pricing', labelKey: 'nav.pricing', fallbackLabel: 'Pricing' },
  { to: '/contact', labelKey: 'nav.contact', fallbackLabel: 'Contact' },
];

const RESOURCES_DROPDOWN_LINKS: NavLinkItem[] = [
  { to: '/features', labelKey: 'nav.features', fallbackLabel: 'Features' },
  { to: '/business-software', fallbackLabel: 'All Pakistan Directory' },
  { to: '/guides', fallbackLabel: 'Merchant Guides' },
  { to: '/about', labelKey: 'nav.about', fallbackLabel: 'About SB Khush' },
  { to: '/faq', labelKey: 'nav.faq', fallbackLabel: 'FAQ' },
];

const MOBILE_NAV_LINKS: NavLinkItem[] = [
  { to: '/services', fallbackLabel: 'Services Marketplace' },
  { to: '/properties', fallbackLabel: 'Properties Marketplace' },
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
  const dropdownRef = useRef<HTMLDivElement>(null);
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
  }, [location.pathname]);

  useEffect(() => {
    if (!resourcesOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setResourcesOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setResourcesOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [resourcesOpen]);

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

  const isResourceActive = RESOURCES_DROPDOWN_LINKS.some(
    (item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
  );

  return (
    <>
      <header
        className={`sticky top-0 inset-x-0 z-50 h-16 transition-colors duration-200 border-b ${
          scrolled
            ? 'bg-white/95 backdrop-blur-md border-[#E2E8F0]'
            : 'bg-[#F8FAFC]/90 backdrop-blur-md border-[#E2E8F0]/70'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-6">
          {/* Left Zone: Brand Wordmark */}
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
                className="w-8 h-8 rounded-lg object-cover border border-[#E2E8F0] shrink-0"
              />
            ) : (
              <BrandLogo variant="icon" tone="dark" size="sm" />
            )}
            <span className="font-display font-bold text-lg tracking-tight text-[#0F172A] whitespace-nowrap">
              {brandName}
            </span>
          </Link>

          {/* Center Zone: Crawlable Single-Line SEO Navigation Links */}
          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-5 xl:gap-6">
            {PRIMARY_NAV_LINKS.map((item) => {
              const isActive =
                location.pathname === item.to ||
                (item.to !== '/' && location.pathname.startsWith(`${item.to}/`));
              const label = item.labelKey ? t(item.labelKey, undefined, item.fallbackLabel) : item.fallbackLabel;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`text-sm font-medium transition-colors py-2 whitespace-nowrap shrink-0 ${
                    isActive ? 'text-[#065F46] font-semibold' : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {label}
                </Link>
              );
            })}

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setResourcesOpen((v) => !v)}
                aria-expanded={resourcesOpen}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 text-sm font-medium transition-colors py-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  isResourceActive || resourcesOpen
                    ? 'text-[#065F46] font-semibold'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Resources
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${resourcesOpen ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {resourcesOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.14 }}
                    role="menu"
                    className="absolute right-0 mt-1.5 w-56 rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-lg z-50"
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
                              ? 'bg-emerald-50 text-[#065F46] font-semibold'
                              : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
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

          {/* Right Zone: Language Switcher + Primary Action + Mobile Trigger */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>

            <Link
              to="/register"
              className="px-4 py-2 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {t('common.getStarted')}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="lg:hidden w-11 h-11 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-[#0F172A] flex items-center justify-center transition-colors cursor-pointer shrink-0"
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
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            />
            <motion.aside
              initial={prefersReducedMotion ? { opacity: 0 } : { x: isRtl ? '-100%' : '100%' }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: isRtl ? '-100%' : '100%' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Mobile Navigation"
              className="fixed end-0 top-0 bottom-0 w-full max-w-xs bg-white border-s border-[#E2E8F0] p-6 flex flex-col justify-between shadow-xl overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[#E2E8F0]">
                  <span className="font-display font-bold text-lg text-[#0F172A] tracking-tight">
                    {brandName}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation menu"
                    className="w-11 h-11 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-slate-100 text-[#0F172A] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="mt-4 pb-4 border-b border-[#E2E8F0]">
                  <LanguageSwitcher />
                </div>

                <div className="mt-4 flex flex-col gap-1">
                  <Link
                    to="/"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-start px-3 py-3 rounded-lg text-sm font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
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
                        className="w-full text-start px-3 py-3 rounded-lg text-sm font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                      >
                        {label}
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="pt-5 border-t border-[#E2E8F0]">
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="w-full py-3 px-4 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white text-sm font-semibold flex items-center justify-center transition-colors"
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
