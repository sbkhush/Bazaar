import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Globe2,
  Loader2,
  MapPin,
  Plus,
  Settings2,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  ALL_PAKISTAN_PROVINCES,
  evaluateLocationQualityScore,
} from '../data/pakistanHierarchy';
import { SEO_BUSINESS_CATEGORIES } from '../data/seoCategoryLocationData';
import {
  deleteOffpageCampaignAdmin,
  deleteSeoLocationAdmin,
  deleteSeoLocationPageAdmin,
  fetchAllSeoLocationPagesAdmin,
  fetchAllSeoLocationsAdmin,
  fetchOffpageCampaignsAdmin,
  upsertOffpageCampaignAdmin,
  upsertSeoLocationAdmin,
  upsertSeoLocationPageAdmin,
} from '../services/seoLocationsService';
import {
  getPlatformSettings,
  updatePlatformSettings,
} from '../services/platformService';
import {
  PlatformSettings,
  SeoLocationDoc,
  SeoLocationPageDoc,
  SeoOffpageCampaignDoc,
} from '../types';
import { getGtmContainerId, getMeasurementId } from '../utils/analytics';
import { SEO_SOLUTIONS } from '../data/seoSolutionsData';
import { DEFAULT_HOME_SERVICE_CATEGORIES } from '../utils/homeServicesDomain';
import { useToast } from '../components/common/Toast';

type TabKey = 'global' | 'locations' | 'pages' | 'offpage';

function slugifySafe(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 75);
}

export const SuperAdminSeoLocationsPage: React.FC = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<TabKey>('locations');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [locations, setLocations] = useState<SeoLocationDoc[]>([]);
  const [pages, setPages] = useState<SeoLocationPageDoc[]>([]);
  const [campaigns, setCampaigns] = useState<SeoOffpageCampaignDoc[]>([]);

  // Global SEO Settings Form
  const [globalSettings, setGlobalSettings] = useState<Partial<PlatformSettings>>({});
  const [globalTitle, setGlobalTitle] = useState('');
  const [globalDesc, setGlobalDesc] = useState('');
  const [globalOgImage, setGlobalOgImage] = useState('');
  const [globalCanonical, setGlobalCanonical] = useState('https://sbkhush.com');
  const [globalGscToken, setGlobalGscToken] = useState('');
  const [globalIndexEnabled, setGlobalIndexEnabled] = useState(true);

  // Location Form
  const [locProvince, setLocProvince] = useState(ALL_PAKISTAN_PROVINCES[0].slug);
  const [locLevel, setLocLevel] = useState<SeoLocationDoc['level']>('tehsil');
  const [locNameEn, setLocNameEn] = useState('');
  const [locNameUr, setLocNameUr] = useState('');
  const [locDivision, setLocDivision] = useState('');
  const [locDistrict, setLocDistrict] = useState('');
  const [locSummary, setLocSummary] = useState('');
  const [locCommercialProfile, setLocCommercialProfile] = useState('');
  const [locStatus, setLocStatus] = useState<SeoLocationDoc['status']>('published');

  // Category+Location Page Form
  const [pageProvince, setPageProvince] = useState(ALL_PAKISTAN_PROVINCES[0].slug);
  const [pageLocationSlug, setPageLocationSlug] = useState('');
  const [pageCategorySlug, setPageCategorySlug] = useState(SEO_BUSINESS_CATEGORIES[0].slug);
  const [pageLocale, setPageLocale] = useState<SeoLocationPageDoc['locale']>('en');
  const [pageH1, setPageH1] = useState('');
  const [pageTitle, setPageTitle] = useState('');
  const [pageDesc, setPageDesc] = useState('');
  const [pageContext, setPageContext] = useState('');
  const [pageStatus, setPageStatus] = useState<SeoLocationPageDoc['status']>('published');

  // Off-Page Outreach Form
  const [campTitle, setCampTitle] = useState('');
  const [campChannel, setCampChannel] = useState<SeoOffpageCampaignDoc['channelType']>('chamber');
  const [campProvince, setCampProvince] = useState('All Pakistan');
  const [campRegion, setCampRegion] = useState('');
  const [campUrl, setCampUrl] = useState('');
  const [campStatus, setCampStatus] = useState<SeoOffpageCampaignDoc['status']>('planned');
  const [campNotes, setCampNotes] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [l, p, c, stg] = await Promise.all([
        fetchAllSeoLocationsAdmin(),
        fetchAllSeoLocationPagesAdmin(),
        fetchOffpageCampaignsAdmin(),
        getPlatformSettings().catch(() => null),
      ]);
      setLocations(l);
      setPages(p);
      setCampaigns(c);
      if (stg) {
        setGlobalSettings(stg);
        setGlobalTitle(stg.seoTitle || '');
        setGlobalDesc(stg.seoDescription || '');
        setGlobalOgImage(stg.ogImageUrl || '');
        setGlobalCanonical(stg.canonicalDomain || 'https://sbkhush.com');
        setGlobalGscToken(stg.gscVerificationToken || '');
        setGlobalIndexEnabled(stg.robotsIndexEnabled !== false);
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to load SEO CMS records.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveGlobalSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updatePlatformSettings({
        seoTitle: globalTitle.trim(),
        seoDescription: globalDesc.trim(),
        ogImageUrl: globalOgImage.trim(),
        canonicalDomain: globalCanonical.trim() || 'https://sbkhush.com',
        gscVerificationToken: globalGscToken.trim(),
        robotsIndexEnabled: globalIndexEnabled,
      });
      setGlobalSettings(updated);
      showToast('Global SEO settings saved successfully.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save global SEO settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const prov = ALL_PAKISTAN_PROVINCES.find((p) => p.slug === locProvince);
    const slug = slugifySafe(locNameEn);
    if (!prov || slug.length < 2 || locSummary.trim().length < 15) {
      showToast('Enter a valid location name and at least 15 characters for summary.', 'error');
      return;
    }
    setSaving(true);
    try {
      const quality = evaluateLocationQualityScore({
        heroSummary: locSummary,
        commercialProfile: locCommercialProfile,
        tradeHubs: locDistrict ? [locDistrict, locNameEn] : [locNameEn],
        localWorkflows: ['Online storefront + POS inventory sync', 'English, Urdu & Roman Urdu support'],
        faqs: [
          {
            q: `Does SB Khush support merchants in ${locNameEn}?`,
            a: `Yes. Businesses in ${locNameEn} (${prov.nameEn}) can register on SB Khush with guided onboarding. Contact us for pricing.`,
          },
        ],
      });
      const now = new Date().toISOString();
      const docId = `${prov.slug}__${slug}`;
      const payload: SeoLocationDoc = {
        id: docId,
        slug,
        level: locLevel,
        nameEn: locNameEn.trim(),
        nameUr: locNameUr.trim() || locNameEn.trim(),
        nameRomanUrdu: locNameEn.trim(),
        provinceSlug: prov.slug,
        provinceName: prov.nameEn,
        divisionName: locDivision.trim() || prov.capitalName,
        districtName: locDistrict.trim() || locNameEn.trim(),
        tehsilName: locLevel === 'tehsil' ? locNameEn.trim() : undefined,
        parentId: prov.slug,
        status: locStatus,
        indexEligible: quality.eligible,
        qualityScore: quality.score,
        heroSummary: locSummary.trim(),
        commercialProfile: locCommercialProfile.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      };
      await upsertSeoLocationAdmin(payload);
      showToast(
        `Saved ${payload.nameEn} (Quality: ${quality.score}/100, Index Eligible: ${
          quality.eligible ? 'Yes' : 'No (Needs deeper profile)'
        }).`,
        'success'
      );
      setLocNameEn('');
      setLocNameUr('');
      setLocSummary('');
      setLocCommercialProfile('');
      await loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save SEO location.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    const locSlug = slugifySafe(pageLocationSlug);
    if (!locSlug || pageH1.trim().length < 10 || pageContext.trim().length < 25) {
      showToast('Enter valid location slug, H1, and localized commercial context.', 'error');
      return;
    }
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const id = `${pageProvince}__${locSlug}__${pageCategorySlug}__${pageLocale}`;
      const score =
        (pageH1.trim().length >= 15 ? 25 : 10) +
        (pageTitle.trim().length >= 15 ? 20 : 10) +
        (pageDesc.trim().length >= 50 ? 25 : 10) +
        (pageContext.trim().length >= 120 ? 30 : 15);
      const payload: SeoLocationPageDoc = {
        id,
        provinceSlug: pageProvince,
        locationSlug: locSlug,
        categorySlug: pageCategorySlug,
        locale: pageLocale,
        h1: pageH1.trim(),
        metaTitle: pageTitle.trim() || `${pageH1.trim()} | SB Khush`.slice(0, 110),
        metaDescription: pageDesc.trim() || pageContext.trim().slice(0, 160),
        heroSummary: pageDesc.trim() || pageContext.trim().slice(0, 220),
        regionalContext: pageContext.trim(),
        status: pageStatus,
        qualityScore: score,
        indexEligible: score >= 80,
        createdAt: now,
        updatedAt: now,
      };
      await upsertSeoLocationPageAdmin(payload);
      showToast(
        `Saved Category+Location page (Quality: ${score}/100, Index: ${
          payload.indexEligible ? 'Yes' : 'Noindex until 80+'
        }).`,
        'success'
      );
      setPageH1('');
      setPageTitle('');
      setPageDesc('');
      setPageContext('');
      await loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save page.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (campTitle.trim().length < 3 || campUrl.trim().length < 6) {
      showToast('Enter campaign title and target URL.', 'error');
      return;
    }
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const id = `camp_${slugifySafe(campTitle).slice(0, 32)}_${Date.now()}`;
      const payload: SeoOffpageCampaignDoc = {
        id,
        title: campTitle.trim(),
        channelType: campChannel,
        provinceScope: campProvince,
        cityOrRegion: campRegion.trim() || undefined,
        targetUrl: campUrl.trim(),
        status: campStatus,
        notes: campNotes.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      };
      await upsertOffpageCampaignAdmin(payload);
      showToast('Saved off-page outreach entry.', 'success');
      setCampTitle('');
      setCampUrl('');
      setCampNotes('');
      await loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save campaign.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            All-Pakistan Dynamic SEO CMS
          </p>
          <h1 className="text-2xl font-black text-slate-900">
            Nationwide Locations &amp; Off-Page Manager
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Publish provinces, divisions, districts, tehsils, and category pages without code
            changes. Pages below quality score 80 remain browseable with automatic noindex to
            prevent duplicate or doorway spam.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { key: 'global' as const, label: 'Global SEO Settings', icon: Settings2 },
            { key: 'locations' as const, label: `Locations (${locations.length})`, icon: MapPin },
            { key: 'pages' as const, label: `Category Pages (${pages.length})`, icon: Globe2 },
            { key: 'offpage' as const, label: `Off-Page Outreach (${campaigns.length})`, icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                  active
                    ? 'bg-emerald-800 border-emerald-800 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-700" />
        </div>
      ) : (
        <>
          {activeTab === 'global' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSaveGlobalSeo}
                className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-bold text-slate-900 flex items-center gap-2">
                  <Settings2 className="w-4 h-4 text-emerald-700" /> Global Homepage &amp; Verification Settings
                </h2>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Global SEO Title (max 70 chars recommended)
                  </label>
                  <input
                    type="text"
                    value={globalTitle}
                    onChange={(e) => setGlobalTitle(e.target.value)}
                    placeholder="SB Khush – Business Management & POS Software in Pakistan"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">{globalTitle.length} characters</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Global Meta Description (120–160 chars recommended)
                  </label>
                  <textarea
                    rows={3}
                    value={globalDesc}
                    onChange={(e) => setGlobalDesc(e.target.value)}
                    placeholder="Manage your business with SB Khush..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">{globalDesc.length} characters</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Canonical Domain
                    </label>
                    <input
                      type="url"
                      value={globalCanonical}
                      onChange={(e) => setGlobalCanonical(e.target.value)}
                      placeholder="https://sbkhush.com"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Default Social OG Image URL
                    </label>
                    <input
                      type="url"
                      value={globalOgImage}
                      onChange={(e) => setGlobalOgImage(e.target.value)}
                      placeholder="https://sbkhush.com/pwa-512x512.png"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Google Search Console Verification Token (optional)
                  </label>
                  <input
                    type="text"
                    value={globalGscToken}
                    onChange={(e) => setGlobalGscToken(e.target.value)}
                    placeholder="Paste content value from GSC HTML meta tag (not secrets)"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Also supported at build time via <code>VITE_GSC_VERIFICATION</code>.
                  </p>
                </div>
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={globalIndexEnabled}
                    onChange={(e) => setGlobalIndexEnabled(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700"
                  />
                  <div className="text-xs">
                    <div className="font-bold text-slate-900">Allow search engine indexing on public platform pages</div>
                    <p className="text-[11px] text-slate-500">
                      Private dashboards, logins, registration, checkout, order tracking, and thin pages always remain noindex.
                    </p>
                  </div>
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Global SEO Settings'}
                </button>
              </form>

              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-bold text-slate-900">Sitemap &amp; Tracking Status</h2>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-slate-600">GA4 Measurement ID</span>
                    <span className="font-mono font-bold text-slate-900">
                      {getMeasurementId() || 'Disabled'}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-slate-600">GTM Container ID</span>
                    <span className="font-mono font-bold text-slate-900">
                      {getGtmContainerId() || 'Not configured'}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-slate-600">Search Console Meta Token</span>
                    <span className={`font-semibold ${
                      globalSettings.gscVerificationToken || String((import.meta as any).env?.VITE_GSC_VERIFICATION || '').trim()
                        ? 'text-emerald-800'
                        : 'text-amber-700'
                    }`}>
                      {globalSettings.gscVerificationToken
                        ? 'Configured (Admin)'
                        : String((import.meta as any).env?.VITE_GSC_VERIFICATION || '').trim()
                        ? 'Configured (Env)'
                        : 'Not Configured'}
                    </span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-slate-600">Industry Solution Pages</span>
                    <span className="font-bold text-emerald-800">{SEO_SOLUTIONS.length}</span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-slate-600">Service Marketplace Categories</span>
                    <span className="font-bold text-emerald-800">{DEFAULT_HOME_SERVICE_CATEGORIES.length}</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200 space-y-1.5 text-xs">
                  <p className="font-bold text-slate-700">Published XML Sitemaps &amp; Crawler Files</p>
                  {[
                    { label: 'Sitemap Index', url: 'https://sbkhush.com/sitemap.xml' },
                    { label: 'Core Pages Sitemap', url: 'https://sbkhush.com/sitemap-core.xml' },
                    { label: 'Industries Sitemap', url: 'https://sbkhush.com/sitemap-industries.xml' },
                    { label: 'Services Marketplace Sitemap', url: 'https://sbkhush.com/sitemap-services.xml' },
                    { label: 'Pakistan Locations Sitemap', url: 'https://sbkhush.com/sitemap-locations.xml' },
                    { label: 'Guides Sitemap', url: 'https://sbkhush.com/sitemap-guides.xml' },
                    { label: 'Multilingual Sitemap', url: 'https://sbkhush.com/sitemap-multilingual.xml' },
                    { label: 'Robots.txt', url: 'https://sbkhush.com/robots.txt' },
                  ].map((item) => (
                    <a
                      key={item.url}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-emerald-800 hover:underline"
                    >
                      <span>{item.label}</span>
                      <span className="text-[10px] font-mono text-slate-500">↗</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'locations' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSaveLocation}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-bold text-slate-900 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-emerald-700" /> Add / Update Pakistan Location
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Province / Territory
                    </label>
                    <select
                      value={locProvince}
                      onChange={(e) => setLocProvince(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                    >
                      {ALL_PAKISTAN_PROVINCES.map((p) => (
                        <option key={p.slug} value={p.slug}>
                          {p.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Admin Level
                    </label>
                    <select
                      value={locLevel}
                      onChange={(e) => setLocLevel(e.target.value as SeoLocationDoc['level'])}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                    >
                      <option value="division">Division</option>
                      <option value="district">District</option>
                      <option value="tehsil">Tehsil / Taluka</option>
                      <option value="city">City</option>
                      <option value="town">Town / Area</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Name (English)
                    </label>
                    <input
                      type="text"
                      value={locNameEn}
                      onChange={(e) => setLocNameEn(e.target.value)}
                      placeholder="e.g. Vehari"
                      required
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Urdu Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={locNameUr}
                      onChange={(e) => setLocNameUr(e.target.value)}
                      placeholder="وہاڑی"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Division
                    </label>
                    <input
                      type="text"
                      value={locDivision}
                      onChange={(e) => setLocDivision(e.target.value)}
                      placeholder="Multan Division"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      District
                    </label>
                    <input
                      type="text"
                      value={locDistrict}
                      onChange={(e) => setLocDistrict(e.target.value)}
                      placeholder="Vehari"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Unique Hero Summary (80+ chars for SEO indexing)
                  </label>
                  <textarea
                    rows={3}
                    value={locSummary}
                    onChange={(e) => setLocSummary(e.target.value)}
                    required
                    placeholder="Specific commercial workflows for local shops, mandis, clinics & service providers..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Regional Commercial Profile (120+ chars for index eligibility)
                  </label>
                  <textarea
                    rows={3}
                    value={locCommercialProfile}
                    onChange={(e) => setLocCommercialProfile(e.target.value)}
                    placeholder="Unique local bazaar, wholesale, dairy, or retail trade profile..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Status</label>
                  <select
                    value={locStatus}
                    onChange={(e) => setLocStatus(e.target.value as SeoLocationDoc['status'])}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Location to Firestore'}
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-bold text-slate-900">Firestore Dynamic Locations</h2>
                {locations.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">
                    No custom Firestore locations published yet. Built-in 100+ verified locations
                    across all 7 territories are already active; use the form on the left to add or
                    enrich any new tehsil, town, or district without deploying code.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {locations.map((loc) => (
                      <div
                        key={loc.id}
                        className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900">{loc.nameEn}</span>
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold uppercase text-slate-600">
                              {loc.level}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                loc.indexEligible
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {loc.indexEligible ? `Index (${loc.qualityScore})` : `Noindex (${loc.qualityScore})`}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate">
                            /business-software/{loc.provinceSlug}/{loc.slug} · {loc.status}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteSeoLocationAdmin(loc.id);
                            await loadAll();
                          }}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"
                          aria-label="Delete location"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'pages' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSavePage}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-bold text-slate-900">
                  Publish Category + Location Landing Page
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Province
                    </label>
                    <select
                      value={pageProvince}
                      onChange={(e) => setPageProvince(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                    >
                      {ALL_PAKISTAN_PROVINCES.map((p) => (
                        <option key={p.slug} value={p.slug}>
                          {p.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Location Slug
                    </label>
                    <input
                      type="text"
                      value={pageLocationSlug}
                      onChange={(e) => setPageLocationSlug(e.target.value)}
                      placeholder="e.g. rawalpindi or vehari"
                      required
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Business Category
                    </label>
                    <select
                      value={pageCategorySlug}
                      onChange={(e) => setPageCategorySlug(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                    >
                      {SEO_BUSINESS_CATEGORIES.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Locale</label>
                    <select
                      value={pageLocale}
                      onChange={(e) => setPageLocale(e.target.value as SeoLocationPageDoc['locale'])}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                    >
                      <option value="en">English</option>
                      <option value="ur">Urdu (اردو)</option>
                      <option value="ur-Latn">Roman Urdu</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">H1 Title</label>
                  <input
                    type="text"
                    value={pageH1}
                    onChange={(e) => setPageH1(e.target.value)}
                    placeholder="Gym Management Software in Rawalpindi, Punjab"
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    SEO Meta Title
                  </label>
                  <input
                    type="text"
                    value={pageTitle}
                    onChange={(e) => setPageTitle(e.target.value)}
                    placeholder="Gym Management Software in Rawalpindi | SB Khush"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Meta Description (50–160 chars)
                  </label>
                  <textarea
                    rows={2}
                    value={pageDesc}
                    onChange={(e) => setPageDesc(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Unique Regional + Industry Insight (120+ chars for index eligibility)
                  </label>
                  <textarea
                    rows={3}
                    value={pageContext}
                    onChange={(e) => setPageContext(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Status</label>
                  <select
                    value={pageStatus}
                    onChange={(e) => setPageStatus(e.target.value as SeoLocationPageDoc['status'])}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold"
                >
                  {saving ? 'Saving...' : 'Publish Dynamic Landing Page'}
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-bold text-slate-900">Published Dynamic Category Pages</h2>
                {pages.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">
                    No dynamic CMS overrides created yet. Built-in curated category+location pages
                    are active across all 7 regions.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {pages.map((pg) => (
                      <div
                        key={pg.id}
                        className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-slate-900 truncate">{pg.h1}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            /business-software/{pg.provinceSlug}/{pg.locationSlug}/{pg.categorySlug}{' '}
                            · Score: {pg.qualityScore} ·{' '}
                            {pg.indexEligible ? 'Index Eligible' : 'Noindex'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteSeoLocationPageAdmin(pg.id);
                            await loadAll();
                          }}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'offpage' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSaveCampaign}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-bold text-slate-900">Track Nationwide Off-Page Outreach</h2>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Listing / Partner / Chamber Name
                  </label>
                  <input
                    type="text"
                    value={campTitle}
                    onChange={(e) => setCampTitle(e.target.value)}
                    placeholder="e.g. LCCI / KCCI / RCCI Member Directory"
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Channel Type
                    </label>
                    <select
                      value={campChannel}
                      onChange={(e) =>
                        setCampChannel(e.target.value as SeoOffpageCampaignDoc['channelType'])
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                    >
                      <option value="chamber">Chamber of Commerce</option>
                      <option value="directory">Business / SaaS Directory</option>
                      <option value="association">Trade Association</option>
                      <option value="media">Tech / Business Media</option>
                      <option value="university_incubator">University / NIC Incubator</option>
                      <option value="partner">Merchant Case Study</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Province Scope
                    </label>
                    <select
                      value={campProvince}
                      onChange={(e) => setCampProvince(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                    >
                      <option value="All Pakistan">All Pakistan (National)</option>
                      {ALL_PAKISTAN_PROVINCES.map((p) => (
                        <option key={p.slug} value={p.nameEn}>
                          {p.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Target URL
                    </label>
                    <input
                      type="url"
                      value={campUrl}
                      onChange={(e) => setCampUrl(e.target.value)}
                      placeholder="https://..."
                      required
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Status</label>
                    <select
                      value={campStatus}
                      onChange={(e) =>
                        setCampStatus(e.target.value as SeoOffpageCampaignDoc['status'])
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                    >
                      <option value="planned">Planned</option>
                      <option value="submitted">Submitted</option>
                      <option value="verified">Verified</option>
                      <option value="paused">Paused</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    City / Region &amp; Notes
                  </label>
                  <input
                    type="text"
                    value={campRegion}
                    onChange={(e) => setCampRegion(e.target.value)}
                    placeholder="City / Division (Optional)"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs mb-2"
                  />
                  <textarea
                    rows={2}
                    value={campNotes}
                    onChange={(e) => setCampNotes(e.target.value)}
                    placeholder="Verified contact notes (never fabricate links or addresses)..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold"
                >
                  Save Outreach Record
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-bold text-slate-900">Nationwide Authority &amp; Outreach Log</h2>
                {campaigns.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">
                    Track real Pakistani SaaS directories, regional Chambers of Commerce (Lahore,
                    Karachi, Islamabad, Rawalpindi, Faisalabad, Peshawar, Quetta, Gilgit, Mirpur),
                    NIC incubators, and verified partner citations here.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {campaigns.map((camp) => (
                      <div
                        key={camp.id}
                        className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                            <span className="font-bold text-sm text-slate-900 truncate">
                              {camp.title}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold uppercase text-slate-600">
                              {camp.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate">
                            {camp.provinceScope}
                            {camp.cityOrRegion ? ` (${camp.cityOrRegion})` : ''} · {camp.targetUrl}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteOffpageCampaignAdmin(camp.id);
                            await loadAll();
                          }}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
