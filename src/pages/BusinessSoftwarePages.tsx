import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  Globe2,
  Layers,
  MapPin,
  Search,
} from 'lucide-react';
import { BRAND } from '../config/brand';
import { DEFAULT_PLATFORM_SETTINGS } from '../data/seedData';
import {
  ALL_PAKISTAN_LOCATION_NODES,
  ALL_PAKISTAN_PROVINCES,
  buildCategoryLocationPath,
  buildLocationPath,
  buildProvincePath,
  getLocationNodeBySlugs,
  getLocationsByProvince,
  getProvinceBySlug,
  PakistanLocationNode,
} from '../data/pakistanHierarchy';
import {
  FEATURED_CATEGORY_LOCATION_COMBOS,
  getSeoBusinessCategoryBySlug,
  resolveCategoryLocationPageData,
  SEO_BUSINESS_CATEGORIES,
} from '../data/seoCategoryLocationData';
import { getSeoGuideBySlug } from '../data/seoGuidesData';
import { getPlatformSettings } from '../services/platformService';
import {
  fetchPublishedSeoLocationPages,
  fetchPublishedSeoLocations,
} from '../services/seoLocationsService';
import {
  PlatformSettings,
  SeoLocationDoc,
  SeoLocationPageDoc,
} from '../types';
import { DynamicSeoHead } from '../components/common/DynamicSeoHead';
import { PublicNavbar } from '../platform/components/PublicNavbar';
import { PlatformFooter } from '../platform/components/ShowcaseAndPricingSection';
import { trackSeoLandingCta } from '../utils/analytics';
import { usePublicWebMcpTools } from '../utils/webmcp';
import { PlatformNotFoundPage } from './PlatformSeoPages';

function mergeLocationsWithFirestore(
  baseNodes: PakistanLocationNode[],
  dynamicDocs: SeoLocationDoc[]
): PakistanLocationNode[] {
  const byKey = new Map<string, PakistanLocationNode>();
  for (const node of baseNodes) {
    byKey.set(`${node.provinceSlug}__${node.slug}`, node);
  }
  for (const dyn of dynamicDocs) {
    if (dyn.status !== 'published') continue;
    const key = `${dyn.provinceSlug}__${dyn.slug}`;
    const existing = byKey.get(key);
    byKey.set(key, {
      id: dyn.id,
      slug: dyn.slug,
      level: dyn.level === 'province' ? 'city' : dyn.level,
      nameEn: dyn.nameEn,
      nameUr: dyn.nameUr || existing?.nameUr || dyn.nameEn,
      nameRomanUrdu: dyn.nameRomanUrdu || existing?.nameRomanUrdu || dyn.nameEn,
      provinceSlug: dyn.provinceSlug,
      provinceName: dyn.provinceName,
      divisionName: dyn.divisionName || existing?.divisionName || dyn.provinceName,
      districtName: dyn.districtName || existing?.districtName || dyn.nameEn,
      tehsilName: dyn.tehsilName || existing?.tehsilName,
      parentId: dyn.parentId || dyn.provinceSlug,
      isMajorCommercialHub: Boolean(dyn.indexEligible || existing?.isMajorCommercialHub),
      indexEligible: Boolean(dyn.indexEligible),
      heroSummary: dyn.heroSummary || existing?.heroSummary || '',
      commercialProfile: dyn.commercialProfile || existing?.commercialProfile,
      tradeHubs:
        dyn.tradeHubs && dyn.tradeHubs.length > 0 ? dyn.tradeHubs : existing?.tradeHubs,
      localWorkflows:
        dyn.localWorkflows && dyn.localWorkflows.length > 0
          ? dyn.localWorkflows
          : existing?.localWorkflows,
      recommendedIndustries: existing?.recommendedIndustries,
      faqs: dyn.faqs && dyn.faqs.length > 0 ? dyn.faqs : existing?.faqs,
      relatedLocationSlugs: existing?.relatedLocationSlugs,
      relatedGuideSlugs: existing?.relatedGuideSlugs,
    });
  }
  return Array.from(byKey.values());
}

export const BusinessSoftwareHubPage: React.FC = () => {
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [dynamicLocations, setDynamicLocations] = useState<SeoLocationDoc[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProvince, setSelectedProvince] = useState<string>('all');
  usePublicWebMcpTools({ enabled: true });

  useEffect(() => {
    let active = true;
    Promise.all([
      getPlatformSettings().catch(() => null),
      fetchPublishedSeoLocations().catch(() => []),
    ]).then(([settings, dynLocs]) => {
      if (!active) return;
      if (settings) setPlatformSettings(settings);
      if (Array.isArray(dynLocs)) setDynamicLocations(dynLocs);
    });
    return () => {
      active = false;
    };
  }, []);

  const allNodes = useMemo(
    () => mergeLocationsWithFirestore(ALL_PAKISTAN_LOCATION_NODES, dynamicLocations),
    [dynamicLocations]
  );

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allNodes.filter((loc) => {
      if (selectedProvince !== 'all' && loc.provinceSlug !== selectedProvince) return false;
      if (!q) return true;
      return (
        loc.nameEn.toLowerCase().includes(q) ||
        loc.nameUr.includes(q) ||
        loc.districtName.toLowerCase().includes(q) ||
        loc.divisionName.toLowerCase().includes(q) ||
        loc.provinceName.toLowerCase().includes(q)
      );
    });
  }, [allNodes, searchQuery, selectedProvince]);

  const brandName = (platformSettings.platformName || BRAND.name).trim();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        pageTitle={`Business, Ecommerce & POS Software Across All Pakistan | ${brandName}`}
        pageDescription="Nationwide business management, online stores, POS billing, Khata ledger & industry software covering Punjab, Sindh, Khyber Pakhtunkhwa, Balochistan, Islamabad, Gilgit-Baltistan & Azad Kashmir."
        breadcrumbs={[
          { name: 'Home', url: 'https://sbkhush.com/' },
          { name: 'Business Software Pakistan', url: 'https://sbkhush.com/business-software' },
        ]}
        service={{
          name: `${brandName} Nationwide Pakistan Business Software`,
          serviceType: 'Ecommerce, POS & Multi-Industry SaaS Across Pakistan',
          description:
            'Serving businesses across every province, division, district, tehsil, and town in Pakistan.',
          areaServed: ['Pakistan'],
        }}
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <nav aria-label="Breadcrumb" className="text-xs text-[#475569] flex items-center gap-2">
            <Link to="/" className="hover:text-[#065F46] font-medium">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#0F172A]">All Pakistan Business Directory</span>
          </nav>

          {/* Hero */}
          <section className="max-w-4xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
              Nationwide Coverage · Har Province, District &amp; Tehsil
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A]">
              Business, Storefront &amp; POS Software Across All Pakistan
            </h1>
            <p className="text-base text-[#475569] leading-relaxed">
              {brandName} serves merchants, wholesalers, clinics, gyms, salons, dairies, and
              workshops across all 7 provinces and administrative territories of Pakistan—in English,
              Urdu (اردو), and Roman Urdu.
            </p>
          </section>

          {/* 7 Provinces & Territories */}
          <section className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-extrabold text-[#0F172A] flex items-center gap-2">
                <Globe2 className="w-5 h-5 text-[#065F46]" /> Explore by Province &amp; Territory
              </h2>
              <span className="text-xs font-semibold text-[#475569]">
                7 Regions · {allNodes.length}+ Districts, Cities &amp; Tehsils
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {ALL_PAKISTAN_PROVINCES.map((prov) => {
                const count = allNodes.filter((n) => n.provinceSlug === prov.slug).length;
                return (
                  <article
                    key={prov.slug}
                    className="bg-white border border-[#E2E8F0] hover:border-[#065F46]/50 rounded-xl p-6 flex flex-col justify-between gap-4 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#065F46]">{prov.nameUr}</span>
                        <span className="text-[#475569]">{count} locations</span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#0F172A]">
                        <Link to={buildProvincePath(prov.slug)} className="hover:text-[#065F46]">
                          {prov.nameEn}
                        </Link>
                      </h3>
                      <p className="text-sm text-[#475569] leading-relaxed">{prov.heroSummary}</p>
                    </div>
                    <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs font-semibold">
                      <Link
                        to={buildProvincePath(prov.slug)}
                        className="text-[#065F46] hover:underline inline-flex items-center gap-1"
                      >
                        Explore {prov.shortProvinceCode} <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <span className="text-[#475569]">Capital: {prov.capitalName}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Interactive All-Pakistan Location Finder */}
          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
                  Search Divisions, Districts, Tehsils &amp; Cities
                </h2>
                <p className="text-sm text-[#475569]">
                  Find tailored software workflows across Pakistan without regional limits.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-[#475569] absolute left-3 top-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search city, tehsil, district..."
                    aria-label="Search Pakistani locations"
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#065F46]"
                  />
                </div>
                <select
                  value={selectedProvince}
                  onChange={(e) => setSelectedProvince(e.target.value)}
                  aria-label="Filter by province or territory"
                  className="px-3 py-2.5 rounded-lg border border-[#E2E8F0] text-sm bg-white focus:outline-none focus:border-[#065F46]"
                >
                  <option value="all">All 7 Provinces / Territories</option>
                  {ALL_PAKISTAN_PROVINCES.map((prov) => (
                    <option key={prov.slug} value={prov.slug}>
                      {prov.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 max-h-[540px] overflow-y-auto pr-1">
              {filteredLocations.map((loc) => (
                <Link
                  key={`${loc.provinceSlug}-${loc.slug}`}
                  to={buildLocationPath(loc.provinceSlug, loc.slug)}
                  className="p-3.5 rounded-xl border border-[#E2E8F0] hover:border-[#065F46] bg-[#F8FAFC] hover:bg-white transition-colors flex flex-col justify-between gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#0F172A] truncate">{loc.nameEn}</span>
                    <span className="text-[11px] text-[#065F46] font-semibold shrink-0">
                      {loc.nameUr}
                    </span>
                  </div>
                  <div className="text-xs text-[#475569] flex items-center justify-between gap-2">
                    <span className="truncate">
                      {loc.districtName} · {loc.provinceName}
                    </span>
                    <span className="uppercase text-[10px] tracking-wider text-slate-400">
                      {loc.level}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Featured Category + Location Playbooks */}
          <section className="space-y-5">
            <h2 className="font-display text-2xl font-extrabold text-[#0F172A] flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#065F46]" /> Industry + Location Playbooks
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {FEATURED_CATEGORY_LOCATION_COMBOS.slice(0, 12).map((combo) => {
                const cat = getSeoBusinessCategoryBySlug(combo.categorySlug);
                const loc = getLocationNodeBySlugs(combo.provinceSlug, combo.locationSlug);
                if (!cat || !loc) return null;
                return (
                  <Link
                    key={`${combo.locationSlug}-${combo.categorySlug}`}
                    to={buildCategoryLocationPath(
                      combo.provinceSlug,
                      combo.locationSlug,
                      combo.categorySlug
                    )}
                    className="bg-white border border-[#E2E8F0] hover:border-[#065F46] rounded-xl p-5 space-y-2 transition-colors"
                  >
                    <p className="text-xs font-semibold text-[#065F46]">
                      {loc.nameEn} · {loc.provinceName}
                    </p>
                    <h3 className="font-display text-base font-bold text-[#0F172A]">
                      {cat.keywordPrefix} in {loc.nameEn}
                    </h3>
                    <p className="text-xs text-[#475569] leading-relaxed">{combo.customInsight}</p>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};

export const BusinessSoftwareProvincePage: React.FC = () => {
  const { provinceSlug } = useParams<{ provinceSlug: string }>();
  const province = getProvinceBySlug(provinceSlug);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [dynamicLocations, setDynamicLocations] = useState<SeoLocationDoc[]>([]);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  usePublicWebMcpTools({ enabled: Boolean(province) });

  useEffect(() => {
    let active = true;
    Promise.all([
      getPlatformSettings().catch(() => null),
      fetchPublishedSeoLocations().catch(() => []),
    ]).then(([settings, dynLocs]) => {
      if (!active) return;
      if (settings) setPlatformSettings(settings);
      if (Array.isArray(dynLocs)) setDynamicLocations(dynLocs);
    });
    return () => {
      active = false;
    };
  }, []);

  const provinceLocations = useMemo(() => {
    if (!province) return [];
    const merged = mergeLocationsWithFirestore(
      getLocationsByProvince(province.slug),
      dynamicLocations.filter((d) => d.provinceSlug === province.slug)
    );
    return merged;
  }, [province, dynamicLocations]);

  if (!province) {
    return <PlatformNotFoundPage />;
  }

  const brandName = (platformSettings.platformName || BRAND.name).trim();
  const pageUrl = `https://sbkhush.com${buildProvincePath(province.slug)}`;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        pageTitle={province.metaTitle}
        pageDescription={province.metaDescription}
        faqs={province.faqs}
        breadcrumbs={[
          { name: 'Home', url: 'https://sbkhush.com/' },
          { name: 'All Pakistan', url: 'https://sbkhush.com/business-software' },
          { name: province.nameEn, url: pageUrl },
        ]}
        service={{
          name: `${brandName} Business Software in ${province.nameEn}`,
          serviceType: `Ecommerce, POS & Industry Management SaaS in ${province.nameEn}`,
          description: province.heroSummary,
          areaServed: [province.nameEn, 'Pakistan'],
        }}
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <nav
            aria-label="Breadcrumb"
            className="text-xs text-[#475569] flex flex-wrap items-center gap-2"
          >
            <Link to="/" className="hover:text-[#065F46] font-medium">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/business-software" className="hover:text-[#065F46] font-medium">
              All Pakistan
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#0F172A]">{province.nameEn}</span>
          </nav>

          {/* Hero */}
          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-10 space-y-6">
            <div className="space-y-3 max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
                {province.eyebrow} · {province.nameUr}
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A]">
                {province.h1}
              </h1>
              <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
                {province.heroSummary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                to="/register"
                onClick={() =>
                  trackSeoLandingCta({
                    sourceType: 'city',
                    sourceSlug: province.slug,
                    ctaLabel: 'province_hero_trial',
                    targetPath: '/register',
                  })
                }
                className="px-6 py-3 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                Start Free Trial in {province.shortProvinceCode} <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/solutions"
                className="px-5 py-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#065F46] text-sm font-semibold text-[#0F172A]"
              >
                Browse All 20 Solutions
              </Link>
            </div>
          </section>

          {/* Divisions & Regional Profile */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <section className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#0F172A] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#065F46]" /> Commerce Across {province.nameEn}
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                {province.commercialProfile}
              </p>
              <ul className="space-y-2 text-sm text-[#475569] pt-2">
                {province.localWorkflows.map((wf) => (
                  <li key={wf} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-1" />
                    <span>{wf}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                Administrative Divisions Covered
              </h2>
              <div className="flex flex-wrap gap-2">
                {province.divisions.map((divName) => (
                  <span
                    key={divName}
                    className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold text-[#0F172A]"
                  >
                    {divName} Division
                  </span>
                ))}
              </div>
              <h3 className="font-display text-sm font-bold text-[#0F172A] pt-2">
                Leading Sectors in {province.shortProvinceCode}
              </h3>
              <ul className="space-y-1.5 text-xs text-[#475569]">
                {province.keyIndustries.map((ind) => (
                  <li key={ind} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#065F46]" />
                    <span>{ind}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Cities, Districts & Tehsils in Province */}
          <section className="space-y-5">
            <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
              Districts, Cities &amp; Tehsils in {province.nameEn}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {provinceLocations.map((loc) => (
                <Link
                  key={loc.slug}
                  to={buildLocationPath(province.slug, loc.slug)}
                  className="bg-white border border-[#E2E8F0] hover:border-[#065F46] rounded-xl p-5 space-y-2 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#065F46]">
                      <MapPin className="w-3.5 h-3.5" /> {loc.divisionName} Division
                    </span>
                    <span className="text-[#475569]">{loc.nameUr}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0F172A]">{loc.nameEn}</h3>
                  <p className="text-xs text-[#475569] line-clamp-2">{loc.heroSummary}</p>
                </Link>
              ))}
            </div>
          </section>

          {/* FAQs */}
          <section className="space-y-5">
            <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
              {province.nameEn} Merchant FAQs
            </h2>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl divide-y divide-[#E2E8F0] px-6">
              {province.faqs.map((faq, idx) => {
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
        </div>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};

export const BusinessSoftwareLocationPage: React.FC = () => {
  const { provinceSlug, locationSlug } = useParams<{
    provinceSlug: string;
    locationSlug: string;
  }>();
  const province = getProvinceBySlug(provinceSlug);
  const staticNode = getLocationNodeBySlugs(provinceSlug, locationSlug);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [dynamicLocation, setDynamicLocation] = useState<SeoLocationDoc | null>(null);
  const [loadedDynamic, setLoadedDynamic] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      getPlatformSettings().catch(() => null),
      fetchPublishedSeoLocations().catch(() => []),
    ]).then(([settings, locs]) => {
      if (!active) return;
      if (settings) setPlatformSettings(settings);
      const match = (locs || []).find(
        (d) =>
          d.provinceSlug === String(provinceSlug || '').toLowerCase() &&
          d.slug === String(locationSlug || '').toLowerCase()
      );
      setDynamicLocation(match || null);
      setLoadedDynamic(true);
    });
    return () => {
      active = false;
    };
  }, [provinceSlug, locationSlug]);

  const resolvedNode = useMemo(() => {
    if (!province) return null;
    if (dynamicLocation) {
      return mergeLocationsWithFirestore(staticNode ? [staticNode] : [], [dynamicLocation])[0];
    }
    return staticNode || null;
  }, [province, staticNode, dynamicLocation]);

  usePublicWebMcpTools({ enabled: Boolean(resolvedNode) });

  if (!province || (!resolvedNode && loadedDynamic)) {
    return <PlatformNotFoundPage />;
  }

  if (!resolvedNode) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-sm text-[#475569]">
        Loading location guide...
      </div>
    );
  }

  const brandName = (platformSettings.platformName || BRAND.name).trim();
  const pageUrl = `https://sbkhush.com${buildLocationPath(province.slug, resolvedNode.slug)}`;
  const h1 = `Ecommerce, POS & Business Management Software in ${resolvedNode.nameEn}, ${province.shortProvinceCode}`;
  const faqs =
    resolvedNode.faqs && resolvedNode.faqs.length > 0
      ? resolvedNode.faqs
      : [
          {
            q: `Can shops and service businesses in ${resolvedNode.nameEn} register on ${brandName}?`,
            a: `Yes. Merchants in ${resolvedNode.nameEn} (${resolvedNode.districtName}, ${province.nameEn}) start with a 14-day Free Trial at Rs. 0 and plans from Rs. 799/month.`,
          },
        ];

  const relatedLocations = (resolvedNode.relatedLocationSlugs || [])
    .map((slug) => ALL_PAKISTAN_LOCATION_NODES.find((n) => n.slug === slug))
    .filter((n): n is NonNullable<typeof n> => Boolean(n));

  const relatedGuides = (resolvedNode.relatedGuideSlugs || [])
    .map((g) => getSeoGuideBySlug(g))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        noindex={!resolvedNode.indexEligible}
        pageTitle={`Ecommerce, POS & Shop Software in ${resolvedNode.nameEn} | ${brandName}`}
        pageDescription={resolvedNode.heroSummary}
        faqs={faqs}
        breadcrumbs={[
          { name: 'Home', url: 'https://sbkhush.com/' },
          { name: 'All Pakistan', url: 'https://sbkhush.com/business-software' },
          { name: province.nameEn, url: `https://sbkhush.com${buildProvincePath(province.slug)}` },
          { name: resolvedNode.nameEn, url: pageUrl },
        ]}
        service={{
          name: `${brandName} Business & Ecommerce Software – ${resolvedNode.nameEn}`,
          serviceType: `Business, Storefront & POS Software in ${resolvedNode.nameEn}`,
          description: resolvedNode.heroSummary,
          areaServed: [resolvedNode.nameEn, resolvedNode.districtName, province.nameEn, 'Pakistan'],
        }}
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <nav
            aria-label="Breadcrumb"
            className="text-xs text-[#475569] flex flex-wrap items-center gap-2"
          >
            <Link to="/" className="hover:text-[#065F46] font-medium">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/business-software" className="hover:text-[#065F46] font-medium">
              All Pakistan
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              to={buildProvincePath(province.slug)}
              className="hover:text-[#065F46] font-medium"
            >
              {province.nameEn}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#0F172A]">{resolvedNode.nameEn}</span>
          </nav>

          {/* Hero */}
          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-10 space-y-6">
            <div className="space-y-3 max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
                {resolvedNode.divisionName} Division · District {resolvedNode.districtName} ·{' '}
                {resolvedNode.nameUr}
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A]">
                {h1}
              </h1>
              <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
                {resolvedNode.heroSummary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/register"
                onClick={() =>
                  trackSeoLandingCta({
                    sourceType: 'city',
                    sourceSlug: resolvedNode.slug,
                    ctaLabel: 'location_hero_trial',
                    targetPath: '/register',
                  })
                }
                className="px-6 py-3 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                Launch Your {resolvedNode.nameEn} Business <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/pricing"
                className="px-5 py-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#065F46] text-sm font-semibold text-[#0F172A]"
              >
                View PKR Plans
              </Link>
            </div>
          </section>

          {/* Commercial Context & Corridors */}
          {(resolvedNode.commercialProfile ||
            (resolvedNode.tradeHubs && resolvedNode.tradeHubs.length > 0)) && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <section className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#0F172A] flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#065F46]" /> Digital Commerce in{' '}
                  {resolvedNode.nameEn}
                </h2>
                <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                  {resolvedNode.commercialProfile}
                </p>
                {resolvedNode.localWorkflows && resolvedNode.localWorkflows.length > 0 && (
                  <ul className="space-y-2 text-sm text-[#475569] pt-2">
                    {resolvedNode.localWorkflows.map((wf) => (
                      <li key={wf} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-1" />
                        <span>{wf}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {resolvedNode.tradeHubs && resolvedNode.tradeHubs.length > 0 && (
                <section className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 space-y-4">
                  <h2 className="font-display text-xl font-bold text-[#0F172A]">
                    Key {resolvedNode.nameEn} Commercial Areas
                  </h2>
                  <ul className="space-y-2.5">
                    {resolvedNode.tradeHubs.map((hub) => (
                      <li
                        key={hub}
                        className="px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm font-medium text-[#0F172A] flex items-center gap-2"
                      >
                        <MapPin className="w-4 h-4 text-[#065F46] shrink-0" />
                        <span>{hub}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}

          {/* All 19 Business Categories Available in Location */}
          <section className="space-y-5">
            <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
              Industry Software Modules Available in {resolvedNode.nameEn}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {SEO_BUSINESS_CATEGORIES.slice(0, 12).map((cat) => (
                <Link
                  key={cat.slug}
                  to={buildCategoryLocationPath(province.slug, resolvedNode.slug, cat.slug)}
                  className="bg-white border border-[#E2E8F0] hover:border-[#065F46] rounded-xl p-5 space-y-2 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#065F46]">{cat.shortLabel}</span>
                    <span className="text-[#475569]">{cat.urduLabel}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    {cat.keywordPrefix} in {resolvedNode.nameEn}
                  </h3>
                  <p className="text-xs text-[#475569] leading-relaxed">{cat.coreCapability}</p>
                </Link>
              ))}
            </div>
          </section>

          {/* FAQs */}
          <section className="space-y-5">
            <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
              {resolvedNode.nameEn} Merchant Questions
            </h2>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl divide-y divide-[#E2E8F0] px-6">
              {faqs.map((faq, idx) => {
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

          {/* Nearby Hubs & Guides */}
          {(relatedLocations.length > 0 || relatedGuides.length > 0) && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {relatedLocations.length > 0 && (
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#0F172A]">
                    Nearby Commercial Regions
                  </h2>
                  <div className="flex flex-wrap gap-2.5 text-sm">
                    {relatedLocations.map((rl) => (
                      <Link
                        key={rl.slug}
                        to={buildLocationPath(rl.provinceSlug, rl.slug)}
                        className="px-3.5 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#065F46] text-[#065F46] font-semibold"
                      >
                        {rl.nameEn}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {relatedGuides.length > 0 && (
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#0F172A]">
                    Helpful Guides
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
              )}
            </section>
          )}
        </div>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};

export const BusinessSoftwareCategoryLocationPage: React.FC = () => {
  const { provinceSlug, locationSlug, categorySlug } = useParams<{
    provinceSlug: string;
    locationSlug: string;
    categorySlug: string;
  }>();
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [dynamicPage, setDynamicPage] = useState<SeoLocationPageDoc | null>(null);
  const [dynamicLocations, setDynamicLocations] = useState<SeoLocationDoc[]>([]);
  const [loadedDynamic, setLoadedDynamic] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      getPlatformSettings().catch(() => null),
      fetchPublishedSeoLocations().catch(() => []),
      fetchPublishedSeoLocationPages().catch(() => []),
    ]).then(([settings, dynLocs, dynPages]) => {
      if (!active) return;
      if (settings) setPlatformSettings(settings);
      if (Array.isArray(dynLocs)) setDynamicLocations(dynLocs);
      const match = (dynPages || []).find(
        (p) =>
          p.provinceSlug === String(provinceSlug || '').toLowerCase() &&
          p.locationSlug === String(locationSlug || '').toLowerCase() &&
          p.categorySlug === String(categorySlug || '').toLowerCase()
      );
      setDynamicPage(match || null);
      setLoadedDynamic(true);
    });
    return () => {
      active = false;
    };
  }, [provinceSlug, locationSlug, categorySlug]);

  const staticResolved = resolveCategoryLocationPageData(
    provinceSlug,
    locationSlug,
    categorySlug
  );
  const province = getProvinceBySlug(provinceSlug);
  const category = getSeoBusinessCategoryBySlug(categorySlug);
  const dynLocation = dynamicLocations.find(
    (d) =>
      d.provinceSlug === String(provinceSlug || '').toLowerCase() &&
      d.slug === String(locationSlug || '').toLowerCase()
  );

  const pageData = useMemo(() => {
    if (dynamicPage && province && category) {
      return {
        provinceSlug: province.slug,
        provinceName: province.nameEn,
        locationName: dynLocation?.nameEn || staticResolved?.location.nameEn || dynamicPage.locationSlug,
        locationUr: dynLocation?.nameUr || staticResolved?.location.nameUr || '',
        districtName:
          dynLocation?.districtName || staticResolved?.location.districtName || province.nameEn,
        locationSlug: dynamicPage.locationSlug,
        category,
        h1: dynamicPage.h1,
        metaTitle: dynamicPage.metaTitle,
        metaDescription: dynamicPage.metaDescription,
        heroSummary: dynamicPage.heroSummary,
        regionalContext: dynamicPage.regionalContext,
        workflows:
          dynamicPage.workflows && dynamicPage.workflows.length > 0
            ? dynamicPage.workflows
            : category.workflows,
        faqs:
          dynamicPage.faqs && dynamicPage.faqs.length > 0
            ? dynamicPage.faqs
            : staticResolved?.faqs || [],
        indexEligible: Boolean(dynamicPage.indexEligible),
        canonicalPath: `/business-software/${province.slug}/${dynamicPage.locationSlug}/${category.slug}`,
      };
    }
    if (staticResolved) {
      return {
        provinceSlug: staticResolved.provinceSlug,
        provinceName: staticResolved.provinceName,
        locationName: staticResolved.location.nameEn,
        locationUr: staticResolved.location.nameUr,
        districtName: staticResolved.location.districtName,
        locationSlug: staticResolved.location.slug,
        category: staticResolved.category,
        h1: staticResolved.h1,
        metaTitle: staticResolved.metaTitle,
        metaDescription: staticResolved.metaDescription,
        heroSummary: staticResolved.heroSummary,
        regionalContext: staticResolved.regionalContext,
        workflows: staticResolved.workflows,
        faqs: staticResolved.faqs,
        indexEligible: staticResolved.indexEligible,
        canonicalPath: staticResolved.canonicalPath,
      };
    }
    return null;
  }, [dynamicPage, province, category, dynLocation, staticResolved]);

  usePublicWebMcpTools({ enabled: Boolean(pageData) });

  if (!pageData && loadedDynamic) {
    return <PlatformNotFoundPage />;
  }

  if (!pageData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-sm text-[#475569]">
        Loading category playbook...
      </div>
    );
  }

  const brandName = (platformSettings.platformName || BRAND.name).trim();
  const pageUrl = `https://sbkhush.com${pageData.canonicalPath}`;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        noindex={!pageData.indexEligible}
        pageTitle={pageData.metaTitle}
        pageDescription={pageData.metaDescription}
        faqs={pageData.faqs}
        breadcrumbs={[
          { name: 'Home', url: 'https://sbkhush.com/' },
          { name: 'All Pakistan', url: 'https://sbkhush.com/business-software' },
          {
            name: pageData.provinceName,
            url: `https://sbkhush.com${buildProvincePath(pageData.provinceSlug)}`,
          },
          {
            name: pageData.locationName,
            url: `https://sbkhush.com${buildLocationPath(pageData.provinceSlug, pageData.locationSlug)}`,
          },
          { name: pageData.category.shortLabel, url: pageUrl },
        ]}
        service={{
          name: pageData.h1,
          serviceType: pageData.category.label,
          description: pageData.heroSummary,
          areaServed: [pageData.locationName, pageData.districtName, pageData.provinceName, 'Pakistan'],
        }}
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <nav
            aria-label="Breadcrumb"
            className="text-xs text-[#475569] flex flex-wrap items-center gap-2"
          >
            <Link to="/" className="hover:text-[#065F46] font-medium">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/business-software" className="hover:text-[#065F46] font-medium">
              All Pakistan
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              to={buildProvincePath(pageData.provinceSlug)}
              className="hover:text-[#065F46] font-medium"
            >
              {pageData.provinceName}
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              to={buildLocationPath(pageData.provinceSlug, pageData.locationSlug)}
              className="hover:text-[#065F46] font-medium"
            >
              {pageData.locationName}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#0F172A]">{pageData.category.shortLabel}</span>
          </nav>

          {/* Hero */}
          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-10 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
                {pageData.category.urduLabel} · {pageData.locationName}, {pageData.provinceName}
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A]">
                {pageData.h1}
              </h1>
              <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
                {pageData.heroSummary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to={`/register?type=${pageData.category.businessType}`}
                onClick={() =>
                  trackSeoLandingCta({
                    sourceType: 'city',
                    sourceSlug: `${pageData.locationSlug}_${pageData.category.slug}`,
                    ctaLabel: 'category_location_trial',
                    targetPath: `/register?type=${pageData.category.businessType}`,
                    businessType: pageData.category.businessType,
                  })
                }
                className="px-6 py-3 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                Launch {pageData.category.shortLabel} in {pageData.locationName}{' '}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={`/solutions/${pageData.category.solutionSlug}`}
                className="px-5 py-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#065F46] text-sm font-semibold text-[#0F172A]"
              >
                Full Industry Solution
              </Link>
            </div>
          </section>

          {/* Regional Context & Workflows */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                Built for {pageData.locationName} Operations
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">{pageData.regionalContext}</p>
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                <p className="text-xs font-bold text-[#065F46]">Key Challenge Solved</p>
                <p className="text-xs text-[#475569]">{pageData.category.painPoint}</p>
              </div>
            </section>

            <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                Included Workflows ({brandName})
              </h2>
              <ul className="space-y-2.5 text-sm text-[#475569]">
                {pageData.workflows.map((wf) => (
                  <li key={wf} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-1" />
                    <span>{wf}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* FAQs */}
          <section className="space-y-5">
            <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
              Frequently Asked Questions
            </h2>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl divide-y divide-[#E2E8F0] px-6">
              {pageData.faqs.map((faq, idx) => {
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
        </div>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};
