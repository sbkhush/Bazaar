import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, Layers, MapPin, ShieldCheck } from 'lucide-react';
import { BRAND } from '../config/brand';
import { DEFAULT_PLATFORM_SETTINGS } from '../data/seedData';
import {
  getSeoSolutionBySlug,
  SEO_SOLUTIONS,
  SolutionCategory,
} from '../data/seoSolutionsData';
import { buildLocationPath, findLocationNodeBySlug } from '../data/pakistanHierarchy';
import { getSeoGuideBySlug } from '../data/seoGuidesData';
import { getPlatformSettings } from '../services/platformService';
import { PlatformSettings } from '../types';
import { DynamicSeoHead } from '../components/common/DynamicSeoHead';
import { PublicNavbar } from '../platform/components/PublicNavbar';
import { PlatformFooter } from '../platform/components/ShowcaseAndPricingSection';
import { trackSeoLandingCta } from '../utils/analytics';
import { usePublicWebMcpTools } from '../utils/webmcp';
import { PlatformNotFoundPage } from './PlatformSeoPages';

const CATEGORY_ORDER: SolutionCategory[] = [
  'Ecommerce & Storefront',
  'POS, Inventory & Operations',
  'Service & Specialized Industries',
  'Small & Local Business',
];

export const SeoSolutionsHubPage: React.FC = () => {
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  usePublicWebMcpTools({ enabled: true });

  useEffect(() => {
    let active = true;
    getPlatformSettings()
      .then((res) => {
        if (active && res) setPlatformSettings(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const brandName = (platformSettings.platformName || BRAND.name).trim();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        pageTitle={`All ${SEO_SOLUTIONS.length} Business, Ecommerce & POS Solutions | ${brandName}`}
        pageDescription="Explore SB Khush solutions for Pakistani retail shops, online stores, digital dukaan, POS billing, restaurants, services marketplace, gyms, clinics, car washes, showrooms, salons, pharmacies, wholesale & dairy."
        breadcrumbs={[
          { name: 'Home', url: 'https://sbkhush.com/' },
          { name: 'Solutions', url: 'https://sbkhush.com/solutions' },
        ]}
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <nav aria-label="Breadcrumb" className="text-xs text-[#475569] flex items-center gap-2">
            <Link to="/" className="hover:text-[#065F46] font-medium">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#0F172A]">Solutions</span>
          </nav>

          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
              Har Karobar Ka Digital Saathi · {SEO_SOLUTIONS.length} Dedicated Workflows
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A]">
              Ecommerce, POS &amp; Industry Solutions Across Pakistan
            </h1>
            <p className="text-base text-[#475569] leading-relaxed">
              Pick the workflow tailored to your business category. Every solution includes isolated
              cloud tenant security, PKR subscription pricing with zero sales commission, and full
              English, Urdu, and Roman Urdu language switching.
            </p>
          </div>

          <div className="space-y-12">
            {CATEGORY_ORDER.map((category) => {
              const items = SEO_SOLUTIONS.filter((s) => s.category === category);
              return (
                <section key={category} className="space-y-5">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                      {category}
                    </h2>
                    <span className="text-xs font-semibold text-[#475569]">
                      {items.length} Solutions
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {items.map((item) => (
                      <article
                        key={item.slug}
                        className="bg-white border border-[#E2E8F0] hover:border-[#065F46]/50 rounded-xl p-6 flex flex-col justify-between gap-4 transition-colors"
                      >
                        <div className="space-y-2.5">
                          <p className="text-[11px] font-mono font-semibold text-[#065F46]">
                            {item.storeRoutePattern}
                          </p>
                          <h3 className="font-display text-lg font-bold text-[#0F172A]">
                            <Link
                              to={`/solutions/${item.slug}`}
                              className="hover:text-[#065F46] transition-colors"
                            >
                              {item.navLabel}
                            </Link>
                          </h3>
                          <p className="text-sm text-[#475569] leading-relaxed">
                            {item.heroSummary}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0] text-xs font-semibold">
                          <Link
                            to={`/solutions/${item.slug}`}
                            className="text-[#065F46] hover:underline inline-flex items-center gap-1"
                          >
                            Read Workflow <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                          <Link
                            to={`/register?type=${item.businessType}`}
                            onClick={() =>
                              trackSeoLandingCta({
                                sourceType: 'solution',
                                sourceSlug: item.slug,
                                ctaLabel: 'hub_launch',
                                targetPath: `/register?type=${item.businessType}`,
                                businessType: item.businessType,
                              })
                            }
                            className="text-[#0F172A] hover:text-[#065F46]"
                          >
                            Start Free Trial
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};

export const SeoSolutionDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const solution = getSeoSolutionBySlug(slug);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  usePublicWebMcpTools({ enabled: Boolean(solution) });

  useEffect(() => {
    let active = true;
    getPlatformSettings()
      .then((res) => {
        if (active && res) setPlatformSettings(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!solution) {
    return <PlatformNotFoundPage />;
  }

  const brandName = (platformSettings.platformName || BRAND.name).trim();
  const pageUrl = `https://sbkhush.com/solutions/${solution.slug}`;
  const relatedSolutions = solution.relatedSolutionSlugs
    .map((s) => getSeoSolutionBySlug(s))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const relatedLocations = solution.relatedCitySlugs
    .map((c) => findLocationNodeBySlug(c))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const relatedGuides = solution.relatedGuideSlugs
    .map((g) => getSeoGuideBySlug(g))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        pageTitle={solution.metaTitle}
        pageDescription={solution.metaDescription}
        faqs={solution.faqs}
        breadcrumbs={[
          { name: 'Home', url: 'https://sbkhush.com/' },
          { name: 'Solutions', url: 'https://sbkhush.com/solutions' },
          { name: solution.navLabel, url: pageUrl },
        ]}
        service={{
          name: `${brandName} ${solution.navLabel}`,
          serviceType: solution.navLabel,
          description: solution.heroSummary,
          areaServed: ['Pakistan', ...relatedLocations.map((c) => c.nameEn)],
        }}
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <nav aria-label="Breadcrumb" className="text-xs text-[#475569] flex flex-wrap items-center gap-2">
            <Link to="/" className="hover:text-[#065F46] font-medium">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/solutions" className="hover:text-[#065F46] font-medium">
              Solutions
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#0F172A]">{solution.navLabel}</span>
          </nav>

          {/* Hero */}
          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-10 space-y-6">
            <div className="space-y-3 max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
                {solution.eyebrow}
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A]">
                {solution.h1}
              </h1>
              <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
                {solution.heroSummary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to={`/register?type=${solution.businessType}`}
                onClick={() =>
                  trackSeoLandingCta({
                    sourceType: 'solution',
                    sourceSlug: solution.slug,
                    ctaLabel: 'hero_start_trial',
                    targetPath: `/register?type=${solution.businessType}`,
                    businessType: solution.businessType,
                  })
                }
                className="px-6 py-3 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2"
              >
                Get Started Free <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/pricing"
                className="px-5 py-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#065F46] text-sm font-semibold text-[#0F172A] transition-colors"
              >
                Compare PKR Plans
              </Link>
              <span className="text-xs font-mono text-[#475569]">
                Public URL format: {solution.storeRoutePattern}
              </span>
            </div>
          </section>

          {/* Ideal Businesses + Included Capabilities */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <section className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-2 text-[#065F46]">
                <Layers className="w-4 h-4" />
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Designed Specifically For
                </h2>
              </div>
              <ul className="space-y-3 text-sm text-[#475569]">
                {solution.idealFor.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-1" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-2 text-[#065F46]">
                <ShieldCheck className="w-4 h-4" />
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Included Platform Capabilities
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#475569]">
                {solution.includedCapabilities.map((cap) => (
                  <div
                    key={cap}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]"
                  >
                    <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                    <span className="text-xs sm:text-sm leading-snug">{cap}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Operational Challenges & Resolutions */}
          <section className="space-y-5">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
              How {brandName} Solves Everyday Operational Bottlenecks
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {solution.painPoints.map((pair) => (
                <article
                  key={pair.problem}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3"
                >
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    {pair.problem}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">{pair.resolution}</p>
                </article>
              ))}
            </div>
          </section>

          {/* 4-Step Workflow */}
          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-7 sm:p-9 space-y-6">
            <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
              4-Step Launch Workflow
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {solution.workflowSteps.map((step, idx) => (
                <div
                  key={step.title}
                  className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5 space-y-2"
                >
                  <p className="font-mono text-xs font-bold text-[#065F46]">
                    STEP 0{idx + 1}
                  </p>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">{step.title}</h3>
                  <p className="text-xs text-[#475569] leading-relaxed">{step.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* FAQs */}
          <section className="space-y-5">
            <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
              Frequently Asked Questions
            </h2>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl divide-y divide-[#E2E8F0] px-6">
              {solution.faqs.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={faq.q} className="py-4">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full text-left flex items-center justify-between gap-4 cursor-pointer"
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

          {/* Contextual Internal Links */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#0F172A]">
                Related Solutions
              </h2>
              <ul className="space-y-2 text-sm">
                {relatedSolutions.map((rel) => (
                  <li key={rel.slug}>
                    <Link
                      to={`/solutions/${rel.slug}`}
                      className="text-[#065F46] hover:underline font-medium"
                    >
                      {rel.navLabel}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#065F46]" /> Regional Hubs Across Pakistan
              </h2>
              <ul className="space-y-2 text-sm">
                {relatedLocations.map((loc) => (
                  <li key={loc.slug}>
                    <Link
                      to={buildLocationPath(loc.provinceSlug, loc.slug)}
                      className="text-[#065F46] hover:underline font-medium"
                    >
                      {loc.nameEn}, {loc.provinceName}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    to="/business-software"
                    className="text-[#0F172A] hover:text-[#065F46] hover:underline text-xs font-semibold"
                  >
                    Explore All Pakistan Locations →
                  </Link>
                </li>
              </ul>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#0F172A]">
                Practical Guides
              </h2>
              <ul className="space-y-2 text-sm">
                {relatedGuides.map((guide) => (
                  <li key={guide.slug}>
                    <Link
                      to={`/guides/${guide.slug}`}
                      className="text-[#065F46] hover:underline font-medium"
                    >
                      {guide.h1}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};
