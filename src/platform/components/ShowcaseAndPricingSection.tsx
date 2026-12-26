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
  Lock,
  Mail,
  MessageCircle,
  Music2,
  Phone,
  ShieldCheck,
  Store,
  Wallet,
  Youtube,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PlatformSettings, ShopPublic, SubscriptionPlan } from '../../types';
import { BRAND } from '../../config/brand';
import { FEATURE_FLAGS } from '../../config/featureFlags';
import { BrandLogo } from '../../components/common/BrandLogo';
import { SafeImage } from '../../components/common/SafeImage';
import { getConfiguredSocialLinks, SocialPlatformKey } from '../../utils/socialLinks';
import { buildIndustryPublicPath, getIndustryMeta } from '../../config/industryConfig';
import { SEO_SOLUTIONS } from '../../data/seoSolutionsData';
import { trackSubscriptionSelection } from '../../utils/analytics';
import { formatPublicPlanPriceLabel, sanitizePublicPlanDescription } from '../../utils/pricingDisplay';
import { PRICING_COMPARISON_ROWS } from '../../config/pricing';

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
  plansLoading?: boolean;
  shops: ShopPublic[];
  platformSettings?: PlatformSettings | null;
}

export const PLATFORM_FAQ_ITEMS = [
  {
    q: 'How do I get started with SB Khush?',
    a: 'Start with our 90-day Free Trial (100 products, 1 team member, 1000 MB storage). When your business grows, upgrade monthly to Growth Business (Rs. 1,000/month) or Enterprise Pro (Rs. 2,500/month) in PKR.',
  },
  {
    q: 'What happens to my store data if my plan changes?',
    a: 'Your products, categories, customer Khata ledger, and order records remain safely preserved inside your workspace.',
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

const BENEFIT_ITEMS = [
  {
    icon: ShieldCheck,
    title: 'Strict Multi-Tenant Isolation',
    desc: 'Every shop runs inside isolated Firestore collections and verified role permissions.',
  },
  {
    icon: Wallet,
    title: 'Built for PKR & Local Wallets',
    desc: 'Accept COD, EasyPaisa, JazzCash, bank IBFT receipts, and counter self-pickup with zero gateway lock-in.',
  },
  {
    icon: Zap,
    title: 'Live Stock Sync (POS + Web)',
    desc: 'Every counter POS bill and online order deducts from one shared inventory ledger in real time.',
  },
  {
    icon: Lock,
    title: 'Rapid Storefront Launch',
    desc: 'Publish a responsive storefront with SEO schema, order tracking, and mobile installability without coding.',
  },
];

const PLACEHOLDER_PHONES = new Set(['+92 300 0000000', '+923000000000', '03000000000', '0300 0000000']);

export const PlatformFooter: React.FC<{ platformSettings?: Partial<PlatformSettings> | null }> = ({
  platformSettings,
}) => {
  const platformName = (platformSettings?.platformName || BRAND.name).trim();

  return (
    <footer className="bg-[#0B0D10] text-[#A3A8B2] py-14 sm:py-16 border-t border-[#252C36]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#252C36]">
          <div className="md:col-span-4 space-y-3.5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              {platformSettings?.logoUrl ? (
                <SafeImage
                  src={platformSettings.logoUrl}
                  alt={platformName}
                  width={32}
                  height={32}
                  className="w-8 h-8 rounded-lg object-cover border border-[#C9A76A]/40 shrink-0"
                />
              ) : (
                <BrandLogo variant="icon" tone="light" size="sm" />
              )}
              <span className="font-display font-bold text-base text-[#F4EFE6] tracking-tight">
                {platformName}
              </span>
            </Link>
            <p className="text-xs sm:text-sm text-[#A3A8B2] leading-relaxed max-w-sm">
              {platformSettings?.tagline ||
                'Multi-tenant business management software, POS billing, QR restaurant ordering, and online storefront cloud engineered for Pakistani merchants.'}
            </p>
            <p className="text-xs text-[#A3A8B2]">
              Support:{' '}
              <a
                href={`mailto:${platformSettings?.supportEmail || BRAND.supportEmail}`}
                className="font-semibold text-[#C9A76A] hover:underline"
              >
                {platformSettings?.supportEmail || BRAND.supportEmail}
              </a>
            </p>
            <div className="flex flex-wrap gap-3 text-xs pt-1">
              <Link to="/en" className="text-[#C9A76A] font-semibold hover:underline">
                English
              </Link>
              <span aria-hidden="true">·</span>
              <Link to="/ur" dir="rtl" lang="ur" className="text-[#C9A76A] font-semibold hover:underline">
                اردو
              </Link>
              <span aria-hidden="true">·</span>
              <Link to="/roman-urdu" className="text-[#C9A76A] font-semibold hover:underline">
                Roman Urdu
              </Link>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#F4EFE6]">
              Discover
            </p>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link to="/services" className="hover:text-[#DEC18A] transition-colors font-semibold text-[#C9A76A]">
                  All Businesses
                </Link>
              </li>
              <li>
                <Link to="/services/retail-shopping" className="hover:text-[#F4EFE6] transition-colors">
                  Shops &amp; Retail
                </Link>
              </li>
              <li>
                <Link to="/services/food-restaurants" className="hover:text-[#F4EFE6] transition-colors">
                  Restaurants &amp; Food
                </Link>
              </li>
              <li>
                <Link to="/services/home-professional-services" className="hover:text-[#F4EFE6] transition-colors">
                  Professional Services
                </Link>
              </li>
              <li>
                <Link to="/services/automotive" className="hover:text-[#F4EFE6] transition-colors">
                  Automotive
                </Link>
              </li>
              {FEATURE_FLAGS.REAL_ESTATE_ENABLED && (
                <li>
                  <Link to="/properties" className="hover:text-[#F4EFE6] transition-colors">
                    Property &amp; Real Estate
                  </Link>
                </li>
              )}
              <li>
                <Link to="/services/health-beauty" className="hover:text-[#F4EFE6] transition-colors">
                  Health &amp; Beauty
                </Link>
              </li>
              <li>
                <Link to="/services/technology-repair" className="hover:text-[#F4EFE6] transition-colors">
                  Technology &amp; Repair
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#F4EFE6]">
              For Businesses
            </p>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link to="/register" className="hover:text-[#F4EFE6] transition-colors">
                  Register Business
                </Link>
              </li>
              <li>
                <Link to="/register?accountType=service_provider" className="hover:text-[#F4EFE6] transition-colors">
                  Become a Service Provider
                </Link>
              </li>
              <li>
                <Link to="/features" className="hover:text-[#F4EFE6] transition-colors">
                  Features
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-[#F4EFE6] transition-colors">
                  PKR Pricing Plans
                </Link>
              </li>
              <li>
                <Link to="/solutions" className="hover:text-[#DEC18A] transition-colors font-semibold text-[#C9A76A]">
                  All {SEO_SOLUTIONS.length} Solutions
                </Link>
              </li>
              <li>
                <Link to="/guides" className="hover:text-[#F4EFE6] transition-colors">
                  Help &amp; Guides
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#F4EFE6]">
              All Pakistan
            </p>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link to="/business-software" className="hover:text-[#DEC18A] transition-colors font-semibold text-[#C9A76A]">
                  All Pakistan Directory
                </Link>
              </li>
              <li>
                <Link to="/business-software/punjab" className="hover:text-[#F4EFE6] transition-colors">
                  Punjab
                </Link>
              </li>
              <li>
                <Link to="/business-software/sindh" className="hover:text-[#F4EFE6] transition-colors">
                  Sindh
                </Link>
              </li>
              <li>
                <Link to="/business-software/khyber-pakhtunkhwa" className="hover:text-[#F4EFE6] transition-colors">
                  Khyber Pakhtunkhwa
                </Link>
              </li>
              <li>
                <Link to="/business-software/balochistan" className="hover:text-[#F4EFE6] transition-colors">
                  Balochistan &amp; North
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#F4EFE6]">
              Company &amp; Legal
            </p>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link to="/about" className="hover:text-[#F4EFE6] transition-colors">
                  About SB Khush
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#F4EFE6] transition-colors">
                  Contact Sales &amp; Support
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-[#F4EFE6] transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-[#F4EFE6] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-and-conditions" className="hover:text-[#F4EFE6] transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A3A8B2]">
          <p>
            © {new Date().getFullYear()} {platformName}. Har Karobar Ka Digital Saathi — Business &amp; POS Cloud.
          </p>
          <p>COD · EasyPaisa · JazzCash · Self-Pickup</p>
        </div>
      </div>
    </footer>
  );
};

export const ShowcaseAndPricingSection: React.FC<ShowcaseAndPricingSectionProps> = ({
  plans,
  plansLoading = false,
  shops,
  platformSettings,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const platformName = (platformSettings?.platformName || BRAND.name).trim();
  const platformSocials = getConfiguredSocialLinks(platformSettings?.socialLinks);
  const rawPhone = (platformSettings?.supportPhone || '').trim();
  const validPhone = rawPhone && !PLACEHOLDER_PHONES.has(rawPhone) ? rawPhone : '';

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
        className="bg-[#FFFDFA] dark:bg-[#12161C] text-[#111317] dark:text-[#F4EFE6] py-14 sm:py-16 border-b border-[#DFD7C8] dark:border-[#252C36]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A793E] dark:text-[#C9A76A]">
                Verified Merchant Network
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111317] dark:text-[#F4EFE6]">
                Live Storefronts on {platformName}
              </h2>
            </div>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B6B54] dark:text-[#18B88C] hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              Launch Your Store
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {shops.length === 0 ? (
              <Link
                to="/register"
                className="md:col-span-2 lg:col-span-3 p-6 rounded-xl border border-dashed border-[#C9BEA9] dark:border-[#353F4D] bg-[#F7F3EC] dark:bg-[#0B0D10] hover:border-[#B89452] transition-colors flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#FFFDFA] dark:bg-[#12161C] border border-[#DFD7C8] dark:border-[#252C36] text-[#9A793E] dark:text-[#C9A76A] flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#111317] dark:text-[#F4EFE6] truncate">
                      No public stores listed yet
                    </p>
                    <p className="text-xs text-[#545861] dark:text-[#A3A8B2] truncate">
                      Create your merchant storefront on {platformName} to publish here.
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#0B6B54] dark:text-[#18B88C] shrink-0" />
              </Link>
            ) : (
              shops.slice(0, 6).map((s) => {
                const publicPath = buildIndustryPublicPath(s.slug, s.businessType);
                const meta = getIndustryMeta(s.businessType);
                return (
                  <Link
                    key={s.id}
                    to={publicPath}
                    className="group p-5 rounded-xl border border-[#DFD7C8] dark:border-[#252C36] hover:border-[#B89452] dark:hover:border-[#C9A76A]/65 bg-[#F7F3EC] dark:bg-[#0B0D10] transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {s.logoUrl ? (
                        <SafeImage
                          src={s.logoUrl}
                          alt={`${s.name} storefront logo`}
                          width={44}
                          height={44}
                          loading="lazy"
                          className="w-11 h-11 rounded-lg object-cover border border-[#DFD7C8] dark:border-[#252C36] shrink-0 bg-white"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-[#0E1116] text-[#C9A76A] border border-[#C9A76A]/40 flex items-center justify-center font-bold text-sm shrink-0">
                          {s.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#111317] dark:text-[#F4EFE6] truncate group-hover:text-[#0B6B54] dark:group-hover:text-[#18B88C] transition-colors">
                          {s.name}
                        </p>
                        <p className="text-xs text-[#545861] dark:text-[#A3A8B2] truncate mt-0.5">
                          {meta.shortLabel} · {s.city || 'Pakistan'}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#9A793E] dark:text-[#C9A76A] shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Benefits / Architecture Trust Band */}
      <section
        id="benefits"
        className="bg-[#F7F3EC] dark:bg-[#0B0D10] text-[#111317] dark:text-[#F4EFE6] py-14 sm:py-16 border-b border-[#DFD7C8] dark:border-[#252C36]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {BENEFIT_ITEMS.map((item) => (
              <div
                key={item.title}
                className="bg-[#FFFDFA] dark:bg-[#12161C] border border-[#DFD7C8] dark:border-[#252C36] rounded-xl p-5 space-y-2.5"
              >
                <div className="w-9 h-9 rounded-lg bg-[#EFE8DC] dark:bg-[#191F27] text-[#9A793E] dark:text-[#C9A76A] flex items-center justify-center">
                  <item.icon className="w-4 h-4" />
                </div>
                <h3 className="font-display text-sm font-bold text-[#111317] dark:text-[#F4EFE6]">
                  {item.title}
                </h3>
                <p className="text-xs text-[#545861] dark:text-[#A3A8B2] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing / Plans Comparison Section */}
      <section
        id="pricing"
        className="bg-[#F7F3EC] dark:bg-[#0B0D10] text-[#111317] dark:text-[#F4EFE6] py-16 sm:py-24 border-b border-[#DFD7C8] dark:border-[#252C36]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center text-center gap-5 max-w-2xl mx-auto mb-12">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A793E] dark:text-[#C9A76A]">
                Transparent PKR Plans
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111317] dark:text-[#F4EFE6] text-balance">
                Simple plans that scale with your business
              </h2>
              <p className="text-sm sm:text-base text-[#545861] dark:text-[#A3A8B2]">
                Compare capacities and modules, and contact our team for finalized pricing as your
                catalog and team expand.{' '}
                <Link
                  to="/pricing"
                  className="text-[#0B6B54] dark:text-[#18B88C] font-semibold hover:underline"
                >
                  Compare full plan details
                </Link>
                .
              </p>
            </div>

            {/* Segmented Monthly / Annual Toggle */}
            <div
              role="group"
              aria-label="Billing interval"
              className="inline-flex items-center p-1 bg-[#EFE8DC] dark:bg-[#12161C] border border-[#DFD7C8] dark:border-[#252C36] rounded-lg"
            >
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  billingCycle === 'monthly'
                    ? 'bg-[#0E1116] dark:bg-[#F4EFE6] text-[#F4EFE6] dark:text-[#0B0D10]'
                    : 'text-[#545861] dark:text-[#A3A8B2] hover:text-[#111317] dark:hover:text-[#F4EFE6]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  billingCycle === 'yearly'
                    ? 'bg-[#0E1116] dark:bg-[#F4EFE6] text-[#F4EFE6] dark:text-[#0B0D10]'
                    : 'text-[#545861] dark:text-[#A3A8B2] hover:text-[#111317] dark:hover:text-[#F4EFE6]'
                }`}
              >
                Annual · Save 2 Months
              </button>
            </div>
          </div>

          <div
            className={`grid gap-6 items-stretch ${
              plansLoading && plans.length === 0 ? 'grid-cols-1 md:grid-cols-3' : planGridClass
            }`}
          >
            {plansLoading && plans.length === 0 ? (
              [0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  aria-hidden="true"
                  className="rounded-xl p-6 sm:p-7 bg-[#FFFDFA] dark:bg-[#12161C] border border-[#DFD7C8] dark:border-[#252C36] flex flex-col justify-between min-h-[420px]"
                >
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="h-5 w-32 rounded ol-skeleton" />
                      <div className="h-3 w-full rounded ol-skeleton" />
                      <div className="h-3 w-3/4 rounded ol-skeleton" />
                    </div>
                    <div className="pt-2 pb-4 border-b border-[#DFD7C8] dark:border-[#252C36]">
                      <div className="h-8 w-28 rounded ol-skeleton" />
                    </div>
                    <div className="space-y-2.5 pt-1">
                      <div className="h-3.5 w-4/5 rounded ol-skeleton" />
                      <div className="h-3.5 w-3/4 rounded ol-skeleton" />
                      <div className="h-3.5 w-5/6 rounded ol-skeleton" />
                    </div>
                  </div>
                  <div className="mt-7 h-10 w-full rounded-lg ol-skeleton" />
                </div>
              ))
            ) : (
              plans.map((plan) => {
                const price = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
                const isHighlighted = Boolean(plan.isPopular);
                const display = formatPublicPlanPriceLabel(plan, billingCycle);
                return (
                  <div
                    key={plan.id}
                    className={`rounded-xl p-6 sm:p-7 flex flex-col justify-between transition-colors ${
                      isHighlighted
                        ? 'bg-[#0E1116] text-[#F4EFE6] border border-[#C9A76A] shadow-xl'
                        : 'bg-[#FFFDFA] dark:bg-[#12161C] text-[#111317] dark:text-[#F4EFE6] border border-[#DFD7C8] dark:border-[#252C36]'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-lg font-bold tracking-tight">
                            {plan.name}
                          </h3>
                          {isHighlighted && (
                            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C9A76A] shrink-0">
                              Recommended
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-xs leading-relaxed min-h-[36px] ${
                            isHighlighted ? 'text-[#A3A8B2]' : 'text-[#545861] dark:text-[#A3A8B2]'
                          }`}
                        >
                          {sanitizePublicPlanDescription(plan.description)}
                        </p>
                      </div>

                      <div
                        className={`pt-2 pb-4 border-b ${
                          isHighlighted
                            ? 'border-white/12'
                            : 'border-[#DFD7C8] dark:border-[#252C36]'
                        }`}
                      >
                        <span
                          className={`font-display ${
                            display.isApproved ? 'text-3xl' : 'text-xl'
                          } font-extrabold tabular-nums block`}
                        >
                          {display.main}
                        </span>
                        <span
                          className={`text-xs ${
                            isHighlighted ? 'text-[#A3A8B2]' : 'text-[#545861] dark:text-[#A3A8B2]'
                          }`}
                        >
                          {display.sub}
                        </span>
                      </div>

                      <ul
                        className={`space-y-2.5 text-xs ${
                          isHighlighted ? 'text-[#D4CEC2]' : 'text-[#545861] dark:text-[#D4CEC2]'
                        }`}
                      >
                        <li className="flex items-start gap-2">
                          <Check
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              isHighlighted ? 'text-[#C9A76A]' : 'text-[#0B6B54] dark:text-[#18B88C]'
                            }`}
                          />
                          <span>
                            {plan.maxProducts === -1 ? (
                              <strong className={isHighlighted ? 'text-[#F4EFE6]' : 'text-[#111317] dark:text-[#F4EFE6]'}>
                                Unlimited Active Products
                              </strong>
                            ) : (
                              <>
                                Up to{' '}
                                <strong className={`tabular-nums ${isHighlighted ? 'text-[#F4EFE6]' : 'text-[#111317] dark:text-[#F4EFE6]'}`}>
                                  {plan.maxProducts}
                                </strong>{' '}
                                Active {plan.maxProducts === 1 ? 'Product' : 'Products'}
                              </>
                            )}
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <Check
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              isHighlighted ? 'text-[#C9A76A]' : 'text-[#0B6B54] dark:text-[#18B88C]'
                            }`}
                          />
                          <span>
                            <strong className={`tabular-nums ${isHighlighted ? 'text-[#F4EFE6]' : 'text-[#111317] dark:text-[#F4EFE6]'}`}>
                              {plan.maxStorageMB} MB
                            </strong>{' '}
                            Media Storage
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <Check
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              isHighlighted ? 'text-[#C9A76A]' : 'text-[#0B6B54] dark:text-[#18B88C]'
                            }`}
                          />
                          <span>
                            Up to{' '}
                            <strong className={`tabular-nums ${isHighlighted ? 'text-[#F4EFE6]' : 'text-[#111317] dark:text-[#F4EFE6]'}`}>
                              {plan.maxStaff}
                            </strong>{' '}
                            Team {plan.maxStaff === 1 ? 'Member' : 'Members'}
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <Check
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              isHighlighted ? 'text-[#C9A76A]' : 'text-[#0B6B54] dark:text-[#18B88C]'
                            }`}
                          />
                          <span>COD, EasyPaisa, JazzCash &amp; Self-Pickup</span>
                        </li>
                        {plan.features?.pos && (
                          <li className="flex items-start gap-2">
                            <Check
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                isHighlighted ? 'text-[#C9A76A]' : 'text-[#0B6B54] dark:text-[#18B88C]'
                              }`}
                            />
                            <span>Counter POS Billing &amp; Barcode Scan</span>
                          </li>
                        )}
                        {plan.features?.khata && (
                          <li className="flex items-start gap-2">
                            <Check
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                isHighlighted ? 'text-[#C9A76A]' : 'text-[#0B6B54] dark:text-[#18B88C]'
                              }`}
                            />
                            <span>Suppliers, Purchases &amp; Customer Khata</span>
                          </li>
                        )}
                        {plan.features?.advancedReports && (
                          <li className="flex items-start gap-2">
                            <Check
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                isHighlighted ? 'text-[#C9A76A]' : 'text-[#0B6B54] dark:text-[#18B88C]'
                              }`}
                            />
                            <span>COGS, Expenses &amp; Net Profit Reports</span>
                          </li>
                        )}
                        {plan.features?.prioritySupport && (
                          <li className="flex items-start gap-2">
                            <Check
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                isHighlighted ? 'text-[#C9A76A]' : 'text-[#0B6B54] dark:text-[#18B88C]'
                              }`}
                            />
                            <span>Priority Merchant Support</span>
                          </li>
                        )}
                      </ul>
                    </div>

                    <Link
                      to={`/register?plan=${plan.id}&cycle=${billingCycle}`}
                      onClick={() =>
                        trackSubscriptionSelection({
                          planId: plan.id,
                          planName: plan.name,
                          billingCycle,
                          pricePkr: price,
                          source: 'landing_pricing',
                        })
                      }
                      className={`mt-7 w-full py-2.5 px-4 rounded-lg text-xs font-semibold text-center transition-colors ${
                        isHighlighted
                          ? 'bg-[#C9A76A] hover:bg-[#DEC18A] text-[#0B0D10]'
                          : 'bg-[#0E1116] dark:bg-[#149B78] hover:bg-[#0B6B54] dark:hover:bg-[#18B88C] text-white'
                      }`}
                    >
                      {price === 0
                        ? plan.id === 'free-trial' || plan.slug === 'free-trial'
                          ? 'Start Free Trial'
                          : 'Get Started Free'
                        : 'Upgrade Plan'}
                    </Link>
                  </div>
                );
              })
            )}
          </div>

          {plans.length > 0 && (
            <div className="mt-12 overflow-x-auto rounded-2xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C]">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="border-b border-[#DFD7C8] dark:border-[#252C36] bg-[#F7F3EC] dark:bg-[#0B0D10]">
                  <tr>
                    <th className="py-3.5 px-5 font-bold text-[#111317] dark:text-[#F4EFE6]">
                      Feature Comparison
                    </th>
                    {plans.map((p) => (
                      <th key={p.id} className="py-3.5 px-4 font-bold text-[#111317] dark:text-[#F4EFE6]">
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFD7C8]/60 dark:divide-[#252C36]">
                  {PRICING_COMPARISON_ROWS.map((row) => (
                    <tr key={row.key}>
                      <td className="py-3 px-5 font-medium text-[#545861] dark:text-[#A3A8B2]">
                        {row.label}
                      </td>
                      {plans.map((p) => {
                        const val = row.getValue(p);
                        return (
                          <td key={`${row.key}-${p.id}`} className="py-3 px-4 font-semibold text-[#111317] dark:text-[#F4EFE6] tabular-nums">
                            {typeof val === 'boolean' ? (
                              val ? (
                                <Check className="w-4 h-4 text-[#0B6B54] dark:text-[#18B88C]" aria-label="Included" />
                              ) : (
                                <span className="text-[#94A3B8]">—</span>
                              )
                            ) : (
                              val
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Contact & FAQ Section */}
      <section
        id="contact"
        className="bg-[#FFFDFA] dark:bg-[#12161C] text-[#111317] dark:text-[#F4EFE6] py-16 sm:py-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A793E] dark:text-[#C9A76A]">
                  Onboarding &amp; Support
                </p>
                <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#111317] dark:text-[#F4EFE6] text-balance">
                  Questions before launching?
                </h2>
                <p className="text-sm text-[#545861] dark:text-[#A3A8B2] leading-relaxed">
                  Reach our onboarding desk for guidance on migrating your catalog, configuring
                  payment wallets, or choosing the right industry workspace.
                </p>
              </div>

              <div className="space-y-3 text-sm pt-2 border-t border-[#DFD7C8] dark:border-[#252C36]">
                {(platformSettings?.supportEmail || BRAND.supportEmail) && (
                  <a
                    href={`mailto:${platformSettings?.supportEmail || BRAND.supportEmail}`}
                    className="flex items-center gap-2.5 text-[#111317] dark:text-[#F4EFE6] hover:text-[#0B6B54] dark:hover:text-[#18B88C] transition-colors"
                  >
                    <Mail className="w-4 h-4 text-[#9A793E] dark:text-[#C9A76A] shrink-0" />
                    <span>{platformSettings?.supportEmail || BRAND.supportEmail}</span>
                  </a>
                )}
                {validPhone && (
                  <a
                    href={`tel:${validPhone.replace(/\s+/g, '')}`}
                    className="flex items-center gap-2.5 text-[#111317] dark:text-[#F4EFE6] hover:text-[#0B6B54] dark:hover:text-[#18B88C] transition-colors tabular-nums"
                  >
                    <Phone className="w-4 h-4 text-[#9A793E] dark:text-[#C9A76A] shrink-0" />
                    <span>{validPhone}</span>
                  </a>
                )}
                {platformSettings?.websiteUrl && (
                  <a
                    href={platformSettings.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 text-[#111317] dark:text-[#F4EFE6] hover:text-[#0B6B54] dark:hover:text-[#18B88C] transition-colors"
                  >
                    <Globe className="w-4 h-4 text-[#9A793E] dark:text-[#C9A76A] shrink-0" />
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
                      className="w-9 h-9 rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-[#F7F3EC] dark:bg-[#0B0D10] hover:border-[#B89452] text-[#545861] dark:text-[#A3A8B2] hover:text-[#111317] dark:hover:text-[#F4EFE6] flex items-center justify-center transition-colors"
                    >
                      {renderPlatformSocialIcon(entry.platform)}
                    </a>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B6B54] hover:bg-[#085442] dark:bg-[#149B78] dark:hover:bg-[#18B88C] text-white text-sm font-semibold transition-colors"
                >
                  Create Your Storefront
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-[#F7F3EC] dark:bg-[#0B0D10] hover:border-[#B89452] text-[#111317] dark:text-[#F4EFE6] text-sm font-semibold transition-colors"
                >
                  Contact Support
                </Link>
              </div>
            </div>

            <div id="faq" className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold text-[#111317] dark:text-[#F4EFE6]">
                  Frequently Asked Questions
                </h2>
                <Link
                  to="/faq"
                  className="text-xs font-semibold text-[#0B6B54] dark:text-[#18B88C] hover:underline whitespace-nowrap"
                >
                  View all FAQs
                </Link>
              </div>
              <div className="divide-y divide-[#DFD7C8] dark:divide-[#252C36] border-y border-[#DFD7C8] dark:border-[#252C36]">
                {PLATFORM_FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                      >
                        <span className="font-display text-sm sm:text-base font-bold text-[#111317] dark:text-[#F4EFE6]">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#545861] dark:text-[#A3A8B2] shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-[#9A793E] dark:text-[#C9A76A]' : ''
                          }`}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden"
                          >
                            <p className="pb-4 text-sm text-[#545861] dark:text-[#A3A8B2] leading-relaxed">
                              {item.a}
                            </p>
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

      <PlatformFooter platformSettings={platformSettings} />
    </>
  );
};
