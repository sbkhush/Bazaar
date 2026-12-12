import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Facebook,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  MessageCircle,
  Music2,
  Phone,
  Store,
  Youtube,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PlatformSettings, ShopPublic, SubscriptionPlan } from '../../types';
import { formatPKR } from '../../data/seedData';
import { BRAND } from '../../config/brand';
import { BrandLogo } from '../../components/common/BrandLogo';
import { SafeImage } from '../../components/common/SafeImage';
import { getConfiguredSocialLinks, SocialPlatformKey } from '../../utils/socialLinks';
import { buildIndustryPublicPath, getIndustryMeta } from '../../config/industryConfig';

function renderPlatformSocialIcon(platform: SocialPlatformKey) {
  switch (platform) {
    case 'facebook':
      return <Facebook className="w-4 h-4" />;
    case 'instagram':
      return <Instagram className="w-4 h-4" />;
    case 'tiktok':
      return <Music2 className="w-4 h-4" />;
    case 'youtube':
      return <Youtube className="w-4 h-4" />;
    case 'linkedin':
      return <Linkedin className="w-4 h-4" />;
    case 'whatsapp':
      return <MessageCircle className="w-4 h-4" />;
    default:
      return <Globe className="w-4 h-4" />;
  }
}

interface ShowcaseAndPricingSectionProps {
  plans: SubscriptionPlan[];
  shops: ShopPublic[];
  platformSettings?: PlatformSettings | null;
}

const FAQ_ITEMS = [
  {
    q: 'What is included in the 14-day Free Trial?',
    a: 'New merchants automatically receive a 14-day Free Trial with PKR 0 upfront cost, covering product listings, category management, counter POS billing, customer records, and your dedicated public storefront.',
  },
  {
    q: 'What happens to my store data when the trial expires?',
    a: 'Your products, categories, customer Khata ledger, and order records remain safely preserved. Premium editing features pause while full access to billing and plan upgrades stays available.',
  },
  {
    q: 'How do Pakistani customers pay on my online storefront?',
    a: 'Shoppers can choose Cash on Delivery, Store Self-Pickup with timed slots, or upload payment confirmation screenshots for EasyPaisa, JazzCash, and direct IBFT bank transfers.',
  },
  {
    q: 'Can I assign staff accounts with limited permissions?',
    a: 'Yes. Paid plans include team member seats with role-based permissions so cashiers and managers can process POS bills or dispatch orders without accessing owner subscription controls.',
  },
  {
    q: 'Is every business workspace isolated from other stores?',
    a: 'Yes. Each tenant operates inside strict Firebase Authentication and Firestore isolation boundaries so your catalog, orders, receipts, and customer records stay strictly private.',
  },
];

export const ShowcaseAndPricingSection: React.FC<ShowcaseAndPricingSectionProps> = ({
  plans,
  shops,
  platformSettings,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const platformName = (platformSettings?.platformName || BRAND.name).trim();
  const platformSocials = getConfiguredSocialLinks(platformSettings?.socialLinks);

  const planGridClass =
    plans.length === 1
      ? 'grid-cols-1 max-w-md mx-auto'
      : plans.length === 2
        ? 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto'
        : plans.length === 3
          ? 'grid-cols-1 md:grid-cols-3'
          : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4';

  return (
    <>
      {/* Live Published Storefronts Directory */}
      <section
        id="stores"
        className="bg-white text-[#0F172A] py-14 sm:py-16 border-b border-[#E2E8F0]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
                Published Directory
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
                Live Storefronts on {platformName}
              </h2>
            </div>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#065F46] hover:text-[#047857] transition-colors whitespace-nowrap shrink-0"
            >
              Launch Your Store
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {shops.length === 0 ? (
              <Link
                to="/register"
                className="md:col-span-2 lg:col-span-3 p-6 rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] hover:border-[#065F46] transition-colors flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-white border border-[#E2E8F0] text-[#065F46] flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0F172A] truncate">
                      No public stores listed yet
                    </p>
                    <p className="text-xs text-[#475569] truncate">
                      Create your merchant storefront on {platformName} to publish here.
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#065F46] shrink-0" />
              </Link>
            ) : (
              shops.slice(0, 6).map((s) => {
                const publicPath = buildIndustryPublicPath(s.slug, s.businessType);
                const meta = getIndustryMeta(s.businessType);
                return (
                  <Link
                    key={s.id}
                    to={publicPath}
                    className="group p-5 rounded-xl border border-[#E2E8F0] hover:border-[#065F46] bg-[#F8FAFC] hover:bg-white transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {s.logoUrl ? (
                        <SafeImage
                          src={s.logoUrl}
                          alt={s.name}
                          className="w-11 h-11 rounded-lg object-cover border border-[#E2E8F0] shrink-0 bg-white"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-[#065F46] text-white flex items-center justify-center font-bold text-sm shrink-0">
                          {s.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0F172A] truncate group-hover:text-[#065F46] transition-colors">
                          {s.name}
                        </p>
                        <p className="text-xs text-[#475569] truncate mt-0.5">
                          {meta.shortLabel} · {s.city || 'Pakistan'}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#065F46] shrink-0 transition-colors" />
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Pricing / Plans Comparison Section */}
      <section
        id="pricing"
        className="bg-[#F8FAFC] text-[#0F172A] py-16 sm:py-24 border-b border-[#E2E8F0]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center text-center gap-5 max-w-2xl mx-auto mb-12">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
                Transparent PKR Pricing
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] text-balance">
                Simple Plans That Scale With Your Store
              </h2>
              <p className="text-sm sm:text-base text-[#475569]">
                Begin with a 14-day free trial or free starter tier, and upgrade only as your
                catalog and team grow.
              </p>
            </div>

            {/* Centered Monthly / Annual Toggle */}
            <div
              role="group"
              aria-label="Billing interval"
              className="inline-flex items-center p-1 bg-white border border-[#E2E8F0] rounded-lg"
            >
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  billingCycle === 'monthly'
                    ? 'bg-[#065F46] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  billingCycle === 'yearly'
                    ? 'bg-[#065F46] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Annual · Save 2 Months
              </button>
            </div>
          </div>

          <div className={`grid gap-6 items-stretch ${planGridClass}`}>
            {plans.map((plan) => {
              const price = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
              const isHighlighted = Boolean(plan.isPopular);
              return (
                <div
                  key={plan.id}
                  className={`rounded-xl p-6 sm:p-7 bg-white flex flex-col justify-between transition-colors ${
                    isHighlighted
                      ? 'border-2 border-[#065F46] shadow-sm'
                      : 'border border-[#E2E8F0]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-[#0F172A] tracking-tight">
                          {plan.name}
                        </h3>
                        {isHighlighted && (
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#065F46] shrink-0">
                            Recommended
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#475569] leading-relaxed min-h-[36px]">
                        {plan.description}
                      </p>
                    </div>

                    <div className="pt-2 pb-4 border-b border-[#E2E8F0]">
                      <span className="font-display text-3xl font-extrabold text-[#0F172A] tabular-nums">
                        {price === 0 ? 'Rs. 0' : formatPKR(price)}
                      </span>
                      <span className="text-xs text-[#475569] ml-1.5">
                        {price === 0
                          ? plan.id === 'free-trial' || plan.slug === 'free-trial'
                            ? `/ ${plan.durationDays || 14}-day free trial`
                            : '/ forever'
                          : `/${billingCycle === 'yearly' ? 'year' : 'month'}`}
                      </span>
                    </div>

                    <ul className="space-y-2.5 text-xs text-[#475569]">
                      <li className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                        <span>
                          {plan.maxProducts === -1 ? (
                            <strong className="text-[#0F172A]">Unlimited Active Products</strong>
                          ) : (
                            <>
                              Up to{' '}
                              <strong className="text-[#0F172A] tabular-nums">
                                {plan.maxProducts}
                              </strong>{' '}
                              Active {plan.maxProducts === 1 ? 'Product' : 'Products'}
                            </>
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-[#0F172A] tabular-nums">
                            {plan.maxStorageMB} MB
                          </strong>{' '}
                          Media Storage
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                        <span>
                          Up to{' '}
                          <strong className="text-[#0F172A] tabular-nums">{plan.maxStaff}</strong>{' '}
                          Team {plan.maxStaff === 1 ? 'Member' : 'Members'}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                        <span>COD, EasyPaisa, JazzCash &amp; Self-Pickup</span>
                      </li>
                      {plan.features?.pos && (
                        <li className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                          <span>Counter POS Billing &amp; Barcode Scan</span>
                        </li>
                      )}
                      {plan.features?.khata && (
                        <li className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                          <span>Suppliers, Purchases &amp; Customer Khata</span>
                        </li>
                      )}
                      {plan.features?.advancedReports && (
                        <li className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                          <span>COGS, Expenses &amp; Net Profit Reports</span>
                        </li>
                      )}
                      {plan.features?.prioritySupport && (
                        <li className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                          <span>Priority Merchant Support</span>
                        </li>
                      )}
                    </ul>
                  </div>

                  <Link
                    to={`/register?plan=${plan.id}&cycle=${billingCycle}`}
                    className={`mt-7 w-full py-2.5 px-4 rounded-lg text-xs font-semibold text-center transition-colors ${
                      isHighlighted
                        ? 'bg-[#065F46] hover:bg-[#047857] text-white'
                        : 'bg-[#0F172A] hover:bg-[#065F46] text-white'
                    }`}
                  >
                    {price === 0
                      ? plan.id === 'free-trial' || plan.slug === 'free-trial'
                        ? 'Start Free Trial'
                        : 'Get Started Free'
                      : `Choose ${plan.name}`}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact & FAQ Section */}
      <section
        id="contact"
        className="bg-white text-[#0F172A] py-16 sm:py-24 border-b border-[#E2E8F0]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left Contact Column */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
                  Contact &amp; Support
                </p>
                <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#0F172A] text-balance">
                  Questions Before Launching?
                </h2>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Reach our onboarding team for guidance on migrating your product catalog,
                  configuring payment wallets, or selecting the right store category.
                </p>
              </div>

              <div className="space-y-3 text-sm text-[#475569] pt-2 border-t border-[#E2E8F0]">
                {platformSettings?.supportEmail && (
                  <a
                    href={`mailto:${platformSettings.supportEmail}`}
                    className="flex items-center gap-2.5 text-[#0F172A] hover:text-[#065F46] transition-colors"
                  >
                    <Mail className="w-4 h-4 text-[#065F46] shrink-0" />
                    <span>{platformSettings.supportEmail}</span>
                  </a>
                )}
                {platformSettings?.supportPhone && (
                  <div className="flex items-center gap-2.5 text-[#0F172A] tabular-nums">
                    <Phone className="w-4 h-4 text-[#065F46] shrink-0" />
                    <span>{platformSettings.supportPhone}</span>
                  </div>
                )}
                {platformSettings?.websiteUrl && (
                  <a
                    href={platformSettings.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 text-[#0F172A] hover:text-[#065F46] transition-colors"
                  >
                    <Globe className="w-4 h-4 text-[#065F46] shrink-0" />
                    <span>{platformSettings.websiteUrl.replace(/^https?:\/\//i, '')}</span>
                  </a>
                )}
              </div>

              {platformSocials.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {platformSocials.map((entry) => (
                    <a
                      key={entry.platform}
                      href={entry.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${platformName} on ${entry.label}`}
                      title={entry.label}
                      className="w-9 h-9 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#065F46] text-[#475569] hover:text-[#065F46] flex items-center justify-center transition-colors"
                    >
                      {renderPlatformSocialIcon(entry.platform)}
                    </a>
                  ))}
                </div>
              )}

              <div className="pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white text-sm font-semibold transition-colors"
                >
                  Create Your Storefront
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Right Clean Hairline FAQ Accordion */}
            <div className="lg:col-span-7">
              <div className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                      >
                        <span className="font-display text-sm sm:text-base font-bold text-[#0F172A]">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#475569] shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-[#065F46]' : ''
                          }`}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <p className="pb-4 text-sm text-[#475569] leading-relaxed">{item.a}</p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Minimal Multi-Column Light Footer */}
      <footer className="bg-[#F8FAFC] text-[#475569] py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#E2E8F0]">
            <div className="md:col-span-6 space-y-3">
              <div className="inline-flex items-center gap-2.5">
                {platformSettings?.logoUrl ? (
                  <SafeImage
                    src={platformSettings.logoUrl}
                    alt={platformName}
                    className="w-8 h-8 rounded-lg object-cover border border-[#E2E8F0] shrink-0"
                  />
                ) : (
                  <BrandLogo variant="icon" tone="dark" size="sm" />
                )}
                <span className="font-display font-bold text-base text-[#0F172A] tracking-tight">
                  {platformName}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed max-w-sm">
                {platformSettings?.tagline ||
                  'Multi-tenant retail commerce, POS, and service operations platform engineered for Pakistani businesses.'}
              </p>
            </div>

            <div className="md:col-span-3 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                Platform
              </p>
              <ul className="space-y-2 text-xs sm:text-sm">
                <li>
                  <a href="#capabilities" className="hover:text-[#0F172A] transition-colors">
                    Capabilities
                  </a>
                </li>
                <li>
                  <a href="#catalog" className="hover:text-[#0F172A] transition-colors">
                    Catalog
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="hover:text-[#0F172A] transition-colors">
                    Pricing
                  </a>
                </li>
                <li>
                  <a href="#contact" className="hover:text-[#0F172A] transition-colors">
                    Contact
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                Resources &amp; Legal
              </p>
              <ul className="space-y-2 text-xs sm:text-sm">
                <li>
                  <Link to="/register" className="hover:text-[#0F172A] transition-colors">
                    Create Free Store
                  </Link>
                </li>
                <li>
                  <Link to="/privacy-policy" className="hover:text-[#0F172A] transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms-and-conditions" className="hover:text-[#0F172A] transition-colors">
                    Terms &amp; Conditions
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#475569]">
            <p>
              © {new Date().getFullYear()} {platformName}. Built for Pakistani Commerce.
            </p>
            <p>COD · EasyPaisa · JazzCash · Self-Pickup</p>
          </div>
        </div>
      </footer>
    </>
  );
};
