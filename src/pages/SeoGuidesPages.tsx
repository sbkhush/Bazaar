import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Calendar, Check, ChevronDown, Clock } from 'lucide-react';
import { BRAND } from '../config/brand';
import { DEFAULT_PLATFORM_SETTINGS } from '../data/seedData';
import { getSeoGuideBySlug, SEO_GUIDES } from '../data/seoGuidesData';
import { getSeoSolutionBySlug } from '../data/seoSolutionsData';
import { buildLocationPath, findLocationNodeBySlug } from '../data/pakistanHierarchy';
import { getPlatformSettings } from '../services/platformService';
import { PlatformSettings } from '../types';
import { DynamicSeoHead } from '../components/common/DynamicSeoHead';
import { PublicNavbar } from '../platform/components/PublicNavbar';
import { PlatformFooter } from '../platform/components/ShowcaseAndPricingSection';
import { trackSeoLandingCta } from '../utils/analytics';
import { usePublicWebMcpTools } from '../utils/webmcp';
import { PlatformNotFoundPage } from './PlatformSeoPages';

export const SeoGuidesHubPage: React.FC = () => {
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
        pageTitle={`Merchant Playbooks & Business Guides Pakistan | ${brandName}`}
        pageDescription="Practical how-to guides for Pakistani businesses covering online stores, EasyPaisa/JazzCash/COD checkouts, POS inventory sync, Khata ledgers, dairy routes, clinics, gyms & B2B trade."
        breadcrumbs={[
          { name: 'Home', url: 'https://sbkhush.com/' },
          { name: 'Guides', url: 'https://sbkhush.com/guides' },
        ]}
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <nav aria-label="Breadcrumb" className="text-xs text-[#475569] flex items-center gap-2">
            <Link to="/" className="hover:text-[#065F46] font-medium">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#0F172A]">Guides &amp; Playbooks</span>
          </nav>

          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
              Merchant Knowledge Hub
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A]">
              Practical Business Guides for Pakistani Store Owners
            </h1>
            <p className="text-base text-[#475569] leading-relaxed">
              Operational playbooks written for retail shopkeepers, D2C brands, dairy routes,
              clinics, gyms, wholesalers, and home-based sellers across Pakistan.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SEO_GUIDES.map((guide) => (
              <article
                key={guide.slug}
                className="bg-white border border-[#E2E8F0] hover:border-[#065F46]/50 rounded-xl p-6 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#475569]">
                    <span className="font-semibold text-[#065F46]">{guide.category}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {guide.readTimeMinutes} min read
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#0F172A] leading-snug">
                    <Link
                      to={`/guides/${guide.slug}`}
                      className="hover:text-[#065F46] transition-colors"
                    >
                      {guide.h1}
                    </Link>
                  </h2>
                  <p className="text-sm text-[#475569] leading-relaxed">{guide.summary}</p>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs font-semibold">
                  <Link
                    to={`/guides/${guide.slug}`}
                    className="text-[#065F46] hover:underline inline-flex items-center gap-1"
                  >
                    Read Guide <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <span className="text-[#475569] font-normal">{guide.datePublished}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};

export const SeoGuideDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const guide = getSeoGuideBySlug(slug);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  usePublicWebMcpTools({ enabled: Boolean(guide) });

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

  if (!guide) {
    return <PlatformNotFoundPage />;
  }

  const brandName = (platformSettings.platformName || BRAND.name).trim();
  const pageUrl = `https://sbkhush.com/guides/${guide.slug}`;
  const recommendedSolution = getSeoSolutionBySlug(guide.recommendedSolutionSlug);
  const relatedLocations = guide.relatedCitySlugs
    .map((c) => findLocationNodeBySlug(c))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        pageTitle={guide.metaTitle}
        pageDescription={guide.metaDescription}
        faqs={guide.faqs}
        breadcrumbs={[
          { name: 'Home', url: 'https://sbkhush.com/' },
          { name: 'Guides', url: 'https://sbkhush.com/guides' },
          { name: guide.h1, url: pageUrl },
        ]}
        article={{
          headline: guide.h1,
          description: guide.metaDescription,
          datePublished: guide.datePublished,
          dateModified: guide.dateModified,
          section: guide.category,
          keywords: guide.keywords,
          authorName: `${brandName} Editorial Team`,
        }}
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 py-12 sm:py-16">
        <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <nav aria-label="Breadcrumb" className="text-xs text-[#475569] flex flex-wrap items-center gap-2">
            <Link to="/" className="hover:text-[#065F46] font-medium">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/guides" className="hover:text-[#065F46] font-medium">
              Guides
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#0F172A] truncate">{guide.category}</span>
          </nav>

          <header className="bg-white border border-[#E2E8F0] rounded-2xl p-7 sm:p-10 space-y-5">
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#475569]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#065F46]">
                <BookOpen className="w-3.5 h-3.5" /> {guide.category}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Updated {guide.dateModified}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> {guide.readTimeMinutes} min read
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
              {guide.h1}
            </h1>
            <p className="text-base sm:text-lg text-[#475569] leading-relaxed">{guide.summary}</p>
          </header>

          <div className="space-y-8">
            {guide.sections.map((section) => (
              <section
                key={section.heading}
                className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-4"
              >
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                  {section.heading}
                </h2>
                <div className="space-y-3 text-sm sm:text-base text-[#475569] leading-relaxed">
                  {section.paragraphs.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
                {section.checklist && section.checklist.length > 0 && (
                  <ul className="pt-3 border-t border-[#E2E8F0] space-y-2.5 text-sm text-[#0F172A]">
                    {section.checklist.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-1" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {guide.faqs.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
                Quick Questions
              </h2>
              <div className="bg-white border border-[#E2E8F0] rounded-2xl divide-y divide-[#E2E8F0] px-6">
                {guide.faqs.map((faq, idx) => {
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
          )}

          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                Put This Workflow Into Action With {brandName}
              </h2>
              <p className="text-sm text-[#475569]">
                Start your guided onboarding (contact us for pricing) or review{' '}
                {recommendedSolution ? (
                  <Link
                    to={`/solutions/${recommendedSolution.slug}`}
                    className="text-[#065F46] font-semibold hover:underline"
                  >
                    {recommendedSolution.navLabel}
                  </Link>
                ) : (
                  'our platform solutions'
                )}
                .
              </p>
              {relatedLocations.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1 text-xs">
                  {relatedLocations.map((loc) => (
                    <Link
                      key={loc.slug}
                      to={buildLocationPath(loc.provinceSlug, loc.slug)}
                      className="text-[#065F46] hover:underline font-medium"
                    >
                      {loc.nameEn} Guide
                    </Link>
                  ))}
                  <Link to="/business-software" className="text-[#475569] hover:text-[#065F46] hover:underline">
                    All Pakistan
                  </Link>
                </div>
              )}
            </div>

            <Link
              to={
                recommendedSolution
                  ? `/register?type=${recommendedSolution.businessType}`
                  : '/register'
              }
              onClick={() =>
                trackSeoLandingCta({
                  sourceType: 'guide',
                  sourceSlug: guide.slug,
                  ctaLabel: 'guide_bottom_cta',
                  targetPath: '/register',
                  businessType: recommendedSolution?.businessType,
                })
              }
              className="px-5 py-3 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0"
            >
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
          </section>
        </article>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};
