import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, Globe } from 'lucide-react';
import { BRAND } from '../config/brand';
import { DEFAULT_PLATFORM_SETTINGS, DEFAULT_SUBSCRIPTION_PLANS } from '../data/seedData';
import {
  getHreflangAlternatesForSubPage,
  getMultilingualSeoPage,
  MULTILINGUAL_LOCALE_META,
  SeoLocaleSlug,
  SeoSubPageKey,
} from '../data/seoMultilingualData';
import { getPlatformSettings, getSubscriptionPlans } from '../services/platformService';
import { PlatformSettings, SubscriptionPlan } from '../types';
import { DynamicSeoHead } from '../components/common/DynamicSeoHead';
import { PublicNavbar } from '../platform/components/PublicNavbar';
import { PlatformFooter } from '../platform/components/ShowcaseAndPricingSection';
import { trackSeoLandingCta } from '../utils/analytics';
import { usePublicWebMcpTools } from '../utils/webmcp';
import {
  formatPublicPlanPriceLabel,
  sanitizePublicPlanDescription,
} from '../utils/pricingDisplay';

interface MultilingualSeoPageProps {
  localeSlug: SeoLocaleSlug;
  subPageKey?: SeoSubPageKey;
}

export const MultilingualSeoPage: React.FC<MultilingualSeoPageProps> = ({
  localeSlug,
  subPageKey = 'home',
}) => {
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(() =>
    DEFAULT_SUBSCRIPTION_PLANS.filter((p) => p.isActive)
  );
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  usePublicWebMcpTools({ plans, enabled: true });

  useEffect(() => {
    let active = true;
    getPlatformSettings()
      .then((res) => {
        if (active && res) setPlatformSettings(res);
      })
      .catch(() => {});
    if (subPageKey === 'pricing' || subPageKey === 'home') {
      getSubscriptionPlans(true)
        .then((loaded) => {
          if (active && loaded.length > 0) setPlans(loaded);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [subPageKey]);

  const page = getMultilingualSeoPage(localeSlug, subPageKey);
  const localeMeta = MULTILINGUAL_LOCALE_META[localeSlug];
  const brandName = (platformSettings.platformName || BRAND.name).trim();
  const alternates = getHreflangAlternatesForSubPage(subPageKey);

  if (!page) return null;

  const subSuffix = subPageKey === 'home' ? '' : `/${subPageKey}`;
  const isUrdu = localeSlug === 'ur';

  return (
    <div
      dir={page.dir}
      lang={page.langAttr}
      className={`min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col ${
        isUrdu ? 'font-urdu' : ''
      }`}
    >
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        plans={plans}
        locale={page.langAttr}
        hreflangAlternates={alternates}
        pageTitle={page.metaTitle}
        pageDescription={page.metaDescription}
        faqs={page.faqs}
        breadcrumbs={[
          { name: 'Home', url: 'https://sbkhush.com/' },
          {
            name: localeMeta.nativeLabel,
            url: `https://sbkhush.com/${localeSlug}`,
          },
          ...(subPageKey !== 'home'
            ? [
                {
                  name: page.h1,
                  url: `https://sbkhush.com${page.path}`,
                },
              ]
            : []),
        ]}
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 py-10 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Language & Section Sub-Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#E2E8F0] rounded-xl px-4 py-3">
            <nav aria-label="Localized section links" className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              {(
                [
                  { key: 'home', label: localeMeta.homeLabel, path: `/${localeSlug}` },
                  { key: 'features', label: localeMeta.featuresLabel, path: `/${localeSlug}/features` },
                  { key: 'pricing', label: localeMeta.pricingLabel, path: `/${localeSlug}/pricing` },
                  { key: 'about', label: localeMeta.aboutLabel, path: `/${localeSlug}/about` },
                  { key: 'contact', label: localeMeta.contactLabel, path: `/${localeSlug}/contact` },
                  { key: 'faq', label: localeMeta.faqLabel, path: `/${localeSlug}/faq` },
                ] as const
              ).map((nav) => (
                <Link
                  key={nav.key}
                  to={nav.path}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    subPageKey === nav.key
                      ? 'bg-[#065F46] text-white'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {nav.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-2 text-xs">
              <Globe className="w-3.5 h-3.5 text-[#065F46]" />
              <Link
                to={`/en${subSuffix}`}
                hrefLang="en"
                className={`px-2.5 py-1 rounded-md border ${
                  localeSlug === 'en'
                    ? 'border-[#065F46] text-[#065F46] font-bold'
                    : 'border-[#E2E8F0] text-[#475569]'
                }`}
              >
                English
              </Link>
              <Link
                to={`/ur${subSuffix}`}
                hrefLang="ur"
                className={`px-2.5 py-1 rounded-md border ${
                  localeSlug === 'ur'
                    ? 'border-[#065F46] text-[#065F46] font-bold'
                    : 'border-[#E2E8F0] text-[#475569]'
                }`}
              >
                اردو
              </Link>
              <Link
                to={`/roman-urdu${subSuffix}`}
                hrefLang="ur-Latn"
                className={`px-2.5 py-1 rounded-md border ${
                  localeSlug === 'roman-urdu'
                    ? 'border-[#065F46] text-[#065F46] font-bold'
                    : 'border-[#E2E8F0] text-[#475569]'
                }`}
              >
                Roman Urdu
              </Link>
            </div>
          </div>

          {/* Hero */}
          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-10 space-y-6">
            <div className="space-y-3 max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#065F46]">
                {page.eyebrow}
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A] leading-tight">
                {page.h1}
              </h1>
              <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
                {page.heroSummary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/register"
                onClick={() =>
                  trackSeoLandingCta({
                    sourceType: 'multilingual',
                    sourceSlug: page.path,
                    ctaLabel: page.ctaPrimary,
                    targetPath: '/register',
                  })
                }
                className="px-6 py-3 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2"
              >
                <span>{page.ctaPrimary}</span>
                <ArrowRight className={`w-4 h-4 ${isUrdu ? 'rotate-180' : ''}`} />
              </Link>
              <Link
                to={subPageKey === 'pricing' ? '/pricing' : '/solutions'}
                className="px-5 py-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#065F46] text-sm font-semibold text-[#0F172A]"
              >
                {page.ctaSecondary}
              </Link>
            </div>
          </section>

          {/* Key Highlights */}
          <section className="space-y-5">
            <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
              {page.highlightsTitle}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {page.highlights.map((item) => (
                <article
                  key={item.title}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-2.5"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#065F46] flex items-center justify-center">
                    <Check className="w-4 h-4" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0F172A]">{item.title}</h3>
                  <p className="text-sm text-[#475569] leading-relaxed">{item.desc}</p>
                </article>
              ))}
            </div>
          </section>

          {/* Pricing summary strip when on home or pricing */}
          {(subPageKey === 'home' || subPageKey === 'pricing') && (
            <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                  {isUrdu
                    ? 'پاکستانی روپے (PKR) پلانز'
                    : localeSlug === 'roman-urdu'
                      ? 'Dastiyab PKR Subscription Plans'
                      : 'Active PKR Subscription Plans'}
                </h2>
                <Link to="/pricing" className="text-xs font-semibold text-[#065F46] hover:underline">
                  {brandName} Pricing
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {plans.map((p) => {
                  const priceLabel = formatPublicPlanPriceLabel(p, 'monthly');
                  return (
                    <div
                      key={p.id}
                      className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2"
                    >
                      <h3 className="font-display text-base font-bold text-[#0F172A]">{p.name}</h3>
                      <p className="text-lg font-extrabold text-[#065F46] tabular-nums">
                        {priceLabel.main}
                        {priceLabel.isApproved && priceLabel.sub.startsWith('/') ? (
                          <span className="text-xs font-medium text-[#475569]"> {priceLabel.sub}</span>
                        ) : null}
                      </p>
                      <p className="text-xs text-[#475569] leading-relaxed">
                        {sanitizePublicPlanDescription(p.description)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* FAQs */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
              {localeMeta.faqLabel}
            </h2>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl divide-y divide-[#E2E8F0] px-6">
              {page.faqs.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={faq.q} className="py-4">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full text-start flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <h3 className="font-display text-base font-bold text-[#0F172A]">{faq.q}</h3>
                      <ChevronDown
                        className={`w-4 h-4 text-[#475569] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180 text-[#065F46]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-sm text-[#475569] leading-relaxed">{faq.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Resource Links Footer Strip */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#475569]">
            <span>{brandName} — Har Karobar Ka Digital Saathi</span>
            <div className="flex flex-wrap gap-4 font-semibold text-[#065F46]">
              <Link to="/solutions" className="hover:underline">
                20 Solutions
              </Link>
              <Link to="/business-software" className="hover:underline">
                All Pakistan
              </Link>
              <Link to="/guides" className="hover:underline">
                Guides
              </Link>
              <Link to="/privacy-policy" className="hover:underline">
                Privacy Policy
              </Link>
              <Link to="/terms-and-conditions" className="hover:underline">
                Terms
              </Link>
            </div>
          </div>
        </div>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};
