import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  ChevronDown,
  Clock,
  Filter,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  ALL_PAKISTAN_LOCATION_NODES,
  ALL_PAKISTAN_PROVINCES,
} from '../data/pakistanHierarchy';
import type {
  HomeServiceCategory,
  HomeServiceCustomLocation,
  HomeServiceProviderPublic,
  ServiceProviderEntityType,
} from '../types/homeServices';
import {
  DEFAULT_HOME_SERVICE_CATEGORIES,
  formatServicePriceDisplay,
} from '../utils/homeServicesDomain';
import {
  listCustomServiceLocations,
  listHomeServiceCategories,
  queryPublicServiceProviders,
} from '../services/homeServicesService';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { BrandLogo } from '../components/common/BrandLogo';
import { applySeoTagsToDocument } from '../components/common/DynamicSeoHead';
import { buildHomeServicesMarketplaceSeoTags } from '../utils/seo';

export const HomeServicesMarketplacePage: React.FC = () => {
  const { categorySlug } = useParams<{ categorySlug?: string }>();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<HomeServiceCategory[]>(
    DEFAULT_HOME_SERVICE_CATEGORIES
  );
  const [customLocations, setCustomLocations] = useState<HomeServiceCustomLocation[]>([]);
  const [providers, setProviders] = useState<HomeServiceProviderPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(categorySlug || '');
  const [selectedProvince, setSelectedProvince] = useState<string>('');
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [areaFilter, setAreaFilter] = useState<string>('');
  const [entityType, setEntityType] = useState<ServiceProviderEntityType | ''>('');
  const [minRating, setMinRating] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [emergencyOnly, setEmergencyOnly] = useState(false);
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  useEffect(() => {
    setSelectedCategoryId(categorySlug || '');
  }, [categorySlug]);

  useEffect(() => {
    let active = true;
    Promise.all([listHomeServiceCategories(false), listCustomServiceLocations(false)])
      .then(([cats, locs]) => {
        if (!active) return;
        setCategories(cats);
        setCustomLocations(locs);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const provinceOptions = useMemo(() => {
    const names = new Set<string>(ALL_PAKISTAN_PROVINCES.map((p) => p.nameEn));
    customLocations.forEach((l) => {
      if (l.province) names.add(l.province);
    });
    return Array.from(names).sort();
  }, [customLocations]);

  const cityOptions = useMemo(() => {
    const names = new Set<string>();
    for (const node of ALL_PAKISTAN_LOCATION_NODES) {
      if (!selectedProvince || node.provinceName === selectedProvince) {
        if (node.level === 'city' || node.level === 'district' || node.level === 'town') {
          names.add(node.nameEn);
        }
      }
    }
    for (const loc of customLocations) {
      if (!selectedProvince || loc.province === selectedProvince) {
        if (loc.city) names.add(loc.city);
      }
    }
    return Array.from(names).sort();
  }, [selectedProvince, customLocations]);

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId || c.slug === selectedCategoryId),
    [categories, selectedCategoryId]
  );

  useEffect(() => {
    const tags = buildHomeServicesMarketplaceSeoTags({
      categoryName: activeCategory?.name,
      categorySlug: activeCategory?.slug || categorySlug,
      categoryDescription: activeCategory?.description,
    });
    applySeoTagsToDocument(tags, false);
  }, [activeCategory?.name, activeCategory?.slug, activeCategory?.description, categorySlug]);

  const loadProviders = async (reset = true) => {
    if (reset) {
      setLoading(true);
      setError(null);
    } else {
      setLoadingMore(true);
    }
    try {
      const res = await queryPublicServiceProviders({
        categoryId: activeCategory?.id || selectedCategoryId || undefined,
        province: selectedProvince || undefined,
        city: selectedCity || undefined,
        area: areaFilter || undefined,
        emergencyOnly,
        entityType: entityType || undefined,
        minRating: minRating || undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        search: searchTerm.trim() || undefined,
        pageSize: 24,
        cursor: reset ? null : cursor,
      });
      if (reset) {
        setProviders(res.providers);
      } else {
        setProviders((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...res.providers.filter((p) => !seen.has(p.id))];
        });
      }
      setCursor(res.nextCursor);
      setHasMore(res.hasMore);
    } catch (err: any) {
      setError(err?.message || 'Unable to load service providers right now.');
      if (reset) setProviders([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProviders(true);
    }, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedCategoryId,
    selectedProvince,
    selectedCity,
    areaFilter,
    entityType,
    minRating,
    maxPrice,
    emergencyOnly,
    searchTerm,
  ]);

  const handleCategoryClick = (slug: string) => {
    if (slug === selectedCategoryId) {
      setSelectedCategoryId('');
      navigate('/services');
    } else {
      setSelectedCategoryId(slug);
      navigate(`/services/${encodeURIComponent(slug)}`);
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCategoryId('');
    setSelectedProvince('');
    setSelectedCity('');
    setAreaFilter('');
    setEntityType('');
    setMinRating(0);
    setMaxPrice('');
    setEmergencyOnly(false);
    navigate('/services');
  };

  const activeFilterCount = [
    selectedCategoryId,
    selectedProvince,
    selectedCity,
    areaFilter,
    entityType,
    minRating > 0 ? 'r' : '',
    maxPrice,
    emergencyOnly ? 'e' : '',
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <BrandLogo className="h-8 w-auto" />
            </Link>
            <span className="hidden h-5 w-px bg-slate-200 sm:inline-block" />
            <Link
              to="/services"
              className="hidden items-center gap-1.5 text-sm font-semibold text-teal-700 sm:flex"
            >
              <Wrench className="h-4 w-4" />
              Services Marketplace
            </Link>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/login"
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Provider Login
            </Link>
            <Link
              to="/register?accountType=service_provider"
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
            >
              List Your Service
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-teal-900/10 bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(20,184,166,0.22),_transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Nationwide Verified Home &amp; Professional Services Across Pakistan
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
              {activeCategory
                ? `${activeCategory.name} Across Pakistan`
                : 'Book Trusted Local Professionals Near You'}
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">
              {activeCategory?.description ||
                'Find plumbers, electricians, AC technicians, carpenters, cleaners, solar installers, CCTV experts, mechanics, tutors, and more across all provinces, cities, and towns of Pakistan.'}
            </p>
          </div>

          {/* Primary Search Bar */}
          <div className="mt-7 rounded-2xl bg-white p-2.5 text-slate-900 shadow-xl ring-1 ring-slate-200/80 sm:p-3">
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
              <div className="relative md:col-span-5">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search plumber, AC gas refill, wiring, CCTV..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/15"
                />
              </div>
              <div className="relative md:col-span-3">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  value={selectedProvince}
                  onChange={(e) => {
                    setSelectedProvince(e.target.value);
                    setSelectedCity('');
                  }}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-8 text-sm outline-none transition focus:border-teal-600 focus:bg-white"
                >
                  <option value="">All Provinces</option>
                  {provinceOptions.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
              <div className="relative md:col-span-3">
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3 pr-8 text-sm outline-none transition focus:border-teal-600 focus:bg-white"
                >
                  <option value="">All Cities &amp; Towns</option>
                  {cityOptions.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
              <div className="md:col-span-1">
                <button
                  type="button"
                  onClick={() => loadProviders(true)}
                  className="flex h-full w-full items-center justify-center rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
                >
                  Go
                </button>
              </div>
            </div>
          </div>

          {/* Trust bar */}
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <BadgeCheck className="h-4 w-4 text-teal-400" /> Verified Provider Profiles Only
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-teal-400" /> Verified Post-Job Customer Reviews
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-amber-400" /> Cash &amp; Manual Payment Proof Support
            </span>
          </div>
        </div>
      </section>

      {/* Dynamic Category Strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryId('');
                navigate('/services');
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                !selectedCategoryId
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Categories ({categories.length})
            </button>
            {categories.map((cat) => {
              const active =
                selectedCategoryId === cat.id || selectedCategoryId === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryClick(cat.slug)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between gap-4 pb-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {loading
                ? 'Searching verified providers...'
                : `${providers.length} Verified Provider${providers.length === 1 ? '' : 's'} Found`}
            </h2>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
              >
                <X className="h-3.5 w-3.5" /> Clear {activeFilterCount} active filter
                {activeFilterCount === 1 ? '' : 's'}
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowFiltersMobile((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm lg:hidden"
          >
            <Filter className="h-4 w-4" />
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sidebar Filters */}
          <aside
            className={`lg:col-span-3 ${showFiltersMobile ? 'block' : 'hidden lg:block'}`}
          >
            <div className="sticky top-20 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Filter className="h-4 w-4 text-teal-700" />
                  Filter Results
                </h3>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-medium text-teal-700 hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Area / Locality / Society
                </label>
                <input
                  type="text"
                  value={areaFilter}
                  onChange={(e) => setAreaFilter(e.target.value)}
                  placeholder="e.g. DHA, Gulberg, Bahria..."
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Provider Type
                </label>
                <select
                  value={entityType}
                  onChange={(e) => setEntityType(e.target.value as any)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
                >
                  <option value="">Any Provider Type</option>
                  <option value="individual">Individual / Freelancer</option>
                  <option value="team">Small Team</option>
                  <option value="company">Company</option>
                  <option value="agency">Agency</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Minimum Rating
                </label>
                <select
                  value={minRating}
                  onChange={(e) => setMinRating(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
                >
                  <option value={0}>Any Rating</option>
                  <option value={4.5}>4.5+ Stars</option>
                  <option value={4}>4.0+ Stars</option>
                  <option value={3}>3.0+ Stars</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Max Starting Price (PKR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="e.g. 5000"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                <input
                  type="checkbox"
                  checked={emergencyOnly}
                  onChange={(e) => setEmergencyOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
                />
                <div>
                  <div className="flex items-center gap-1 text-xs font-bold text-amber-900">
                    <Zap className="h-3.5 w-3.5 text-amber-600" />
                    Emergency / Urgent Only
                  </div>
                  <div className="text-[11px] text-amber-800/80">
                    Show providers accepting urgent calls
                  </div>
                </div>
              </label>

              {/* Provider CTA Card */}
              <div className="rounded-xl bg-gradient-to-br from-teal-900 to-slate-900 p-4 text-white">
                <Sparkles className="h-5 w-5 text-teal-300" />
                <h4 className="mt-2 text-sm font-bold">Are you a service provider?</h4>
                <p className="mt-1 text-xs text-slate-300">
                  Create your branded booking page, accept jobs, manage technicians, and verify payments with SB Khush.
                </p>
                <Link
                  to="/register?accountType=service_provider"
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-teal-400"
                >
                  Register Free
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </aside>

          {/* Provider Results */}
          <section className="lg:col-span-9">
            {error && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Could not load providers</p>
                  <p className="mt-0.5 text-xs">{error}</p>
                </div>
              </div>
            )}

            {loading ? (
              <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-slate-500">
                <Loader2 className="h-7 w-7 animate-spin text-teal-700" />
                <p className="mt-3 text-sm font-medium">Loading verified providers...</p>
              </div>
            ) : providers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                  <Wrench className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  No verified providers match your filters yet
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                  {activeFilterCount > 0
                    ? 'Try widening your city, category, or price filter — or check back as new verified professionals join across Pakistan.'
                    : 'Be one of the first verified service professionals on SB Khush in your city and start receiving online bookings.'}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Clear Filters
                    </button>
                  )}
                  <Link
                    to="/register?accountType=service_provider"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                  >
                    Register as a Service Provider
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {providers.map((provider) => (
                    <Link
                      key={provider.id}
                      to={`/service-provider/${encodeURIComponent(provider.slug)}`}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
                    >
                      {/* Cover */}
                      <div className="relative h-28 w-full overflow-hidden bg-gradient-to-br from-teal-800 to-slate-900">
                        {provider.coverUrl ? (
                          <img
                            src={provider.coverUrl}
                            alt={provider.businessName}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover opacity-90 transition group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-end p-4 opacity-25">
                            <Wrench className="h-14 w-14 text-teal-200" />
                          </div>
                        )}
                        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                          {provider.isFeatured && (
                            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-950">
                              Featured
                            </span>
                          )}
                          {provider.emergencyAvailable && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              <Zap className="h-3 w-3" /> Urgent
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col p-4 pt-0">
                        <div className="-mt-7 flex items-end justify-between gap-2">
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 border-white bg-white shadow">
                            {provider.logoUrl ? (
                              <img
                                src={provider.logoUrl}
                                alt={`${provider.businessName} logo`}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-teal-50 text-lg font-bold text-teal-700">
                                {provider.businessName.slice(0, 1).toUpperCase()}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {provider.ratingCount > 0
                              ? `${provider.ratingAvg.toFixed(1)} (${provider.ratingCount})`
                              : 'New'}
                          </div>
                        </div>

                        <div className="mt-3">
                          <div className="flex items-center gap-1.5">
                            <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-teal-700">
                              {provider.businessName}
                            </h3>
                            {provider.verificationStatus === 'approved' && (
                              <BadgeCheck
                                className="h-4 w-4 shrink-0 text-teal-600"
                                aria-label="Verified Provider"
                              />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs font-semibold text-teal-700">
                            {provider.primaryCategoryName}
                          </p>
                          <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">
                            {provider.description}
                          </p>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {provider.area ? `${provider.area}, ` : ''}
                            {provider.city}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            {provider.businessEntityType === 'company' ||
                            provider.businessEntityType === 'agency' ? (
                              <Building2 className="h-3.5 w-3.5 text-slate-400" />
                            ) : (
                              <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                            )}
                            <span className="capitalize">{provider.businessEntityType}</span>
                          </span>
                          {provider.yearsExperience > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                              {provider.yearsExperience}y exp
                            </span>
                          )}
                        </div>

                        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                          <div>
                            <div className="text-[10px] uppercase tracking-wide text-slate-400">
                              Services from
                            </div>
                            <div className="font-bold text-slate-900">
                              {provider.minPrice && provider.minPrice > 0
                                ? formatServicePriceDisplay('starting', provider.minPrice)
                                : 'Quote on request'}
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1.5 font-semibold text-teal-700 group-hover:bg-teal-700 group-hover:text-white">
                            View &amp; Book
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>

                {hasMore && (
                  <div className="mt-8 text-center">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() => loadProviders(false)}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 disabled:opacity-60"
                    >
                      {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                      Load More Providers
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        {/* Popular Categories Directory */}
        <section className="mt-14 border-t border-slate-200 pt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Browse Service Categories</h2>
              <p className="mt-1 text-sm text-slate-600">
                Home maintenance, repairs, installations, and professional services across Pakistan.
              </p>
            </div>
            <Link
              to="/register?accountType=service_provider"
              className="text-sm font-semibold text-teal-700 hover:underline"
            >
              Offer a service in your area &rarr;
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat.slug)}
                className="rounded-xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-teal-400 hover:shadow-sm"
              >
                <div className="text-sm font-bold text-slate-900">{cat.name}</div>
                {cat.nameUr && (
                  <div className="mt-0.5 text-xs text-slate-500" dir="rtl">
                    {cat.nameUr}
                  </div>
                )}
                {cat.suggestedServices?.[0] && (
                  <div className="mt-1.5 line-clamp-1 text-[11px] text-teal-700">
                    {cat.suggestedServices.slice(0, 2).join(' · ')}
                  </div>
                )}
              </button>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5" />
            SB Khush Services Marketplace — Pakistan&apos;s multi-tenant business cloud
          </div>
          <div className="flex items-center gap-4">
            <Link to="/" className="hover:text-teal-700">
              SB Khush Home
            </Link>
            <Link to="/register?accountType=service_provider" className="font-semibold text-teal-700 hover:underline">
              Become a Provider
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomeServicesMarketplacePage;
