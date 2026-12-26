import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  Car,
  Cpu,
  Flag,
  HeartPulse,
  Loader2,
  MapPin,
  MessageCircle,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  UtensilsCrossed,
  Wrench,
  X,
} from 'lucide-react';
import { ALL_PAKISTAN_LOCATION_NODES } from '../data/pakistanHierarchy';
import { DEFAULT_PLATFORM_SETTINGS } from '../data/seedData';
import {
  DEFAULT_DIRECTORY_CATEGORIES,
  isFeaturedListingActive,
} from '../config/directoryCategories';
import { FEATURE_FLAGS } from '../config/featureFlags';
import type {
  DirectoryCategoryConfig,
  DirectoryQueryFilters,
  UnifiedDirectoryListing,
} from '../types/directory';
import {
  fetchUnifiedPublicDirectoryPage,
  filterAndSortDirectoryListings,
  listDirectoryCategories,
  submitDirectoryReport,
} from '../services/unifiedDirectoryService';
import { PublicNavbar } from '../platform/components/PublicNavbar';
import { PlatformFooter } from '../platform/components/ShowcaseAndPricingSection';
import { applySeoTagsToDocument } from '../components/common/DynamicSeoHead';

const CATEGORY_ICONS: Record<string, React.FC<{ className?: string }>> = {
  shopping_bag: ShoppingBag,
  utensils: UtensilsCrossed,
  wrench: Wrench,
  car: Car,
  building: Building2,
  heart_pulse: HeartPulse,
  cpu: Cpu,
  briefcase: Briefcase,
};

interface BusinessCardProps {
  listing: UnifiedDirectoryListing;
  onReport: (listing: UnifiedDirectoryListing) => void;
}

const BusinessDirectoryCard: React.FC<BusinessCardProps> = ({ listing, onReport }) => {
  const [logoError, setLogoError] = useState(false);
  const [coverError, setCoverError] = useState(false);
  const isFeaturedNow = isFeaturedListingActive(listing);
  const showCover = Boolean(listing.coverImageUrl && !coverError);
  const showLogo = Boolean(listing.logoUrl && !logoError);

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#DFD7C8] dark:border-[#22302C] bg-[#FFFDFA] dark:bg-[#111D1A] transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#C9A24D]">
      {/* Media frame with Obsidian Luxe fallback */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0B1412]">
        {showCover ? (
          <img
            src={listing.coverImageUrl}
            alt={`${listing.name} in ${listing.city}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setCoverError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0B1412] via-[#132622] to-[#0B1412]">
            <Store className="h-9 w-9 text-[#C9A24D]/55" aria-hidden="true" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1412]/70 via-transparent to-transparent" />

        {/* Logo inset */}
        <div className="absolute bottom-3 left-3 flex items-center gap-2.5">
          {showLogo ? (
            <img
              src={listing.logoUrl}
              alt={`${listing.name} logo`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="h-11 w-11 rounded-lg border border-[#F3E9D7]/30 bg-[#0B1412] object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#C9A24D]/45 bg-[#0B1412] text-sm font-bold text-[#F3E9D7]">
              {listing.name.trim().slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        {/* Report trigger */}
        <button
          type="button"
          onClick={() => onReport(listing)}
          title="Report listing"
          aria-label={`Report ${listing.name}`}
          className="absolute right-2.5 top-2.5 rounded-lg bg-[#0B1412]/75 p-1.5 text-[#F3E9D7]/75 transition hover:text-[#C9A24D] cursor-pointer"
        >
          <Flag className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-[11px] font-medium text-[#525E5B] dark:text-[#A4B3AE]">
          <span>{listing.subcategoryName}</span>
          <span aria-hidden="true">·</span>
          <span>{listing.area ? `${listing.area}, ${listing.city}` : listing.city}</span>
          {listing.isVerified && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 font-semibold text-[#007B64] dark:text-[#00A889]">
                <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                Verified
              </span>
            </>
          )}
          {isFeaturedNow && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 font-semibold text-[#9A782D] dark:text-[#C9A24D]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Featured
              </span>
            </>
          )}
        </div>

        <h3 className="mt-1.5 font-display text-base font-bold text-[#0B1412] dark:text-[#F3E9D7] line-clamp-1">
          {listing.name}
        </h3>

        {listing.shortDescription ? (
          <p className="mt-1 text-xs leading-relaxed text-[#4E5A56] dark:text-[#B5C1BD] line-clamp-2">
            {listing.shortDescription}
          </p>
        ) : (
          <p className="mt-1 text-xs text-[#6E7B77] dark:text-[#8E9D98]">
            {listing.mainCategoryName} in {listing.city}
          </p>
        )}

        <div className="mt-auto pt-4 flex items-center gap-2 border-t border-[#EAE2D3] dark:border-[#1E2B27]">
          <Link
            to={listing.publicUrl}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B1412] dark:bg-[#00A889] px-3 py-2 text-xs font-semibold text-[#F3E9D7] dark:text-[#0B1412] transition hover:opacity-90 whitespace-nowrap"
          >
            <span>View Business</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          {listing.actionUrl !== listing.publicUrl && (
            <Link
              to={listing.actionUrl}
              className="inline-flex items-center justify-center rounded-lg border border-[#D4C8B4] dark:border-[#2C3D38] px-3 py-2 text-xs font-semibold text-[#0B1412] dark:text-[#F3E9D7] transition hover:border-[#C9A24D] whitespace-nowrap"
            >
              {listing.actionLabel}
            </Link>
          )}
          {listing.publicWhatsApp && (
            <a
              href={listing.publicWhatsApp}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Contact ${listing.name} on WhatsApp`}
              className="inline-flex items-center justify-center rounded-lg border border-[#D4C8B4] dark:border-[#2C3D38] p-2 text-[#007B64] dark:text-[#00A889] transition hover:border-[#00A889]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
};

interface DirectorySectionProps {
  id: string;
  title: string;
  items: UnifiedDirectoryListing[];
  viewAllUrl?: string;
  onReport: (listing: UnifiedDirectoryListing) => void;
}

const DirectorySectionBlock: React.FC<DirectorySectionProps> = ({
  id,
  title,
  items,
  viewAllUrl,
  onReport,
}) => {
  if (items.length === 0) return null;
  return (
    <section id={id} className="space-y-4">
      <div className="flex items-end justify-between gap-4 border-b border-[#DFD7C8] dark:border-[#22302C] pb-3">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1412] dark:text-[#F3E9D7] tracking-tight">
          {title}
        </h2>
        {viewAllUrl && (
          <Link
            to={viewAllUrl}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A782D] dark:text-[#C9A24D] hover:underline whitespace-nowrap shrink-0"
          >
            <span>View All</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((item) => (
          <BusinessDirectoryCard key={item.shopId} listing={item} onReport={onReport} />
        ))}
      </div>
    </section>
  );
};

export const UnifiedBusinessDirectoryPage: React.FC = () => {
  const { categorySlug } = useParams<{ categorySlug?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<DirectoryCategoryConfig[]>(
    DEFAULT_DIRECTORY_CATEGORIES
  );
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [allListings, setAllListings] = useState<UnifiedDirectoryListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [partialError, setPartialError] = useState<string | null>(null);
  const [shopsCursor, setShopsCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [servicesCursor, setServicesCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);

  // Filter controls
  const [searchDraft, setSearchDraft] = useState(searchParams.get('q') || '');
  const [appliedSearch, setAppliedSearch] = useState(searchParams.get('q') || '');
  const [selectedMainCategory, setSelectedMainCategory] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [selectedCity, setSelectedCity] = useState(searchParams.get('city') || '');
  const [areaFilter, setAreaFilter] = useState(searchParams.get('area') || '');
  const [featuredOnly, setFeaturedOnly] = useState(searchParams.get('featured') === '1');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'name'>('featured');

  // Report modal state
  const [reportTarget, setReportTarget] = useState<UnifiedDirectoryListing | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportName, setReportName] = useState('');
  const [reportContact, setReportContact] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [reportFeedback, setReportFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Load dynamic categories from Firestore (with centralized fallback)
  useEffect(() => {
    let active = true;
    listDirectoryCategories(false)
      .then((rows) => {
        if (!active) return;
        const visible = FEATURE_FLAGS.REAL_ESTATE_ENABLED
          ? rows
          : rows.filter((c) => c.id !== 'property_real_estate');
        setCategories(visible);
        setCategoriesLoaded(true);
      })
      .catch(() => {
        if (active) setCategoriesLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Resolve URL :categorySlug against parent or subcategory
  useEffect(() => {
    if (!categorySlug) {
      setSelectedMainCategory(searchParams.get('category') || '');
      setSelectedSubcategory(searchParams.get('subcategory') || '');
      return;
    }
    const clean = categorySlug.trim().toLowerCase();
    const matchedParent = categories.find((c) => c.slug === clean || c.id === clean);
    if (matchedParent) {
      setSelectedMainCategory(matchedParent.id);
      setSelectedSubcategory('');
      return;
    }
    for (const parent of categories) {
      const matchedSub = parent.subcategories.find(
        (s) =>
          s.slug === clean ||
          s.id === clean ||
          s.legacyAliases?.includes(clean)
      );
      if (matchedSub) {
        setSelectedMainCategory(parent.id);
        setSelectedSubcategory(matchedSub.id);
        return;
      }
    }
  }, [categorySlug, categories, searchParams]);

  const loadDirectory = useCallback(
    async (reset = true) => {
      if (reset) {
        setLoading(true);
        setError(null);
        setPartialError(null);
      } else {
        setLoadingMore(true);
      }
      try {
        const res = await fetchUnifiedPublicDirectoryPage({
          pageSize: 36,
          shopsCursor: reset ? null : shopsCursor,
          servicesCursor: reset ? null : servicesCursor,
          categories,
        });
        if (reset) {
          setAllListings(res.listings);
        } else {
          setAllListings((prev) => {
            const seen = new Set(prev.map((x) => x.shopId));
            return [...prev, ...res.listings.filter((x) => !seen.has(x.shopId))];
          });
        }
        setPartialError(res.partialError || null);
        setShopsCursor(res.shopsCursor);
        setServicesCursor(res.servicesCursor);
        setHasMore(res.hasMore);
      } catch (err: any) {
        setError(err?.message || 'Unable to load businesses right now. Please try again.');
        if (reset) setAllListings([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [categories, shopsCursor, servicesCursor]
  );

  useEffect(() => {
    if (!categoriesLoaded) return;
    loadDirectory(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoriesLoaded]);

  const cityOptions = useMemo(() => {
    const set = new Set<string>();
    for (const node of ALL_PAKISTAN_LOCATION_NODES) {
      if (node.level === 'city' || node.level === 'district' || node.level === 'town') {
        set.add(node.nameEn);
      }
    }
    for (const item of allListings) {
      if (item.city) set.add(item.city);
    }
    return Array.from(set).sort();
  }, [allListings]);

  const activeParent = useMemo(
    () => categories.find((c) => c.id === selectedMainCategory),
    [categories, selectedMainCategory]
  );

  const activeFilters: DirectoryQueryFilters = useMemo(
    () => ({
      search: appliedSearch,
      mainCategoryId: selectedMainCategory || undefined,
      subcategoryId: selectedSubcategory || undefined,
      city: selectedCity || undefined,
      area: areaFilter || undefined,
      featuredOnly,
      verifiedOnly,
      sortBy,
    }),
    [appliedSearch, selectedMainCategory, selectedSubcategory, selectedCity, areaFilter, featuredOnly, verifiedOnly, sortBy]
  );

  const isFilteredView = Boolean(
    appliedSearch ||
      selectedMainCategory ||
      selectedSubcategory ||
      selectedCity ||
      areaFilter ||
      featuredOnly ||
      verifiedOnly
  );

  const filteredListings = useMemo(
    () => filterAndSortDirectoryListings(allListings, activeFilters),
    [allListings, activeFilters]
  );

  // Dynamic curated sections (only rendered when non-empty)
  const featuredSection = useMemo(
    () =>
      allListings
        .filter((l) => isFeaturedListingActive(l))
        .sort((a, b) => b.featuredPriority - a.featuredPriority)
        .slice(0, 6),
    [allListings]
  );
  const nearYouSection = useMemo(() => {
    if (!selectedCity) return [];
    return allListings
      .filter((l) => l.city.toLowerCase() === selectedCity.toLowerCase())
      .slice(0, 6);
  }, [allListings, selectedCity]);
  const shopsSection = useMemo(
    () => allListings.filter((l) => l.mainCategoryId === 'retail_shopping').slice(0, 6),
    [allListings]
  );
  const foodSection = useMemo(
    () => allListings.filter((l) => l.mainCategoryId === 'food_restaurants').slice(0, 6),
    [allListings]
  );
  const servicesSection = useMemo(
    () =>
      allListings
        .filter(
          (l) =>
            l.mainCategoryId === 'home_professional_services' ||
            l.mainCategoryId === 'technology_repair'
        )
        .slice(0, 6),
    [allListings]
  );
  const propertySection = useMemo(
    () =>
      FEATURE_FLAGS.REAL_ESTATE_ENABLED
        ? allListings.filter((l) => l.mainCategoryId === 'property_real_estate').slice(0, 6)
        : [],
    [allListings]
  );
  const autoSection = useMemo(
    () => allListings.filter((l) => l.mainCategoryId === 'automotive').slice(0, 6),
    [allListings]
  );
  const healthBeautySection = useMemo(
    () => allListings.filter((l) => l.mainCategoryId === 'health_beauty').slice(0, 6),
    [allListings]
  );
  const techSection = useMemo(
    () => allListings.filter((l) => l.mainCategoryId === 'technology_repair').slice(0, 6),
    [allListings]
  );
  const recentSection = useMemo(
    () =>
      [...allListings]
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
        .slice(0, 6),
    [allListings]
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of allListings) {
      map.set(item.mainCategoryId, (map.get(item.mainCategoryId) || 0) + 1);
    }
    return map;
  }, [allListings]);

  // SEO + Breadcrumb JSON-LD (zero fake reviews/ratings)
  useEffect(() => {
    const heading = activeParent
      ? `${activeParent.name} in Pakistan | SB Khush Directory`
      : 'Discover Businesses Across Pakistan | SB Khush Directory';
    const desc = activeParent
      ? activeParent.shortDescription
      : 'Find trusted shops, restaurants, professionals and services across Pakistan on SB Khush.';
    const canonical = activeParent
      ? `https://sbkhush.com/services/${activeParent.slug}`
      : 'https://sbkhush.com/services';

    applySeoTagsToDocument(
      {
        title: heading,
        description: desc,
        canonicalUrl: canonical,
        siteName: 'SB Khush',
        ogType: 'website',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              name: heading,
              description: desc,
              url: canonical,
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://sbkhush.com/' },
                { '@type': 'ListItem', position: 2, name: 'Business Directory', item: 'https://sbkhush.com/services' },
                ...(activeParent
                  ? [{ '@type': 'ListItem', position: 3, name: activeParent.name, item: canonical }]
                  : []),
              ],
            },
          ],
        },
      },
      false
    );
  }, [activeParent]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedSearch(searchDraft.trim());
  };

  const resetFilters = () => {
    setSearchDraft('');
    setAppliedSearch('');
    setSelectedMainCategory('');
    setSelectedSubcategory('');
    setSelectedCity('');
    setAreaFilter('');
    setFeaturedOnly(false);
    setVerifiedOnly(false);
    setSortBy('featured');
    navigate('/services');
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    setReportBusy(true);
    setReportFeedback(null);
    try {
      await submitDirectoryReport({
        shopId: reportTarget.shopId,
        businessName: reportTarget.name,
        businessSlug: reportTarget.slug,
        reason: reportReason,
        reporterName: reportName,
        reporterContact: reportContact,
      });
      setReportFeedback({ ok: true, msg: 'Report submitted for admin review. Thank you.' });
      setReportReason('');
    } catch (err: any) {
      setReportFeedback({ ok: false, msg: err?.message || 'Could not submit report.' });
    } finally {
      setReportBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3E9D7]/35 dark:bg-[#0B1412] text-[#0B1412] dark:text-[#F3E9D7] transition-colors">
      <PublicNavbar platformSettings={DEFAULT_PLATFORM_SETTINGS} />

      {/* Top Hero & Search */}
      <section className="relative border-b border-[#C9A24D]/25 bg-[#0B1412] text-[#F3E9D7]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 sm:py-16">
          <div className="max-w-3xl">
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-balance">
              {activeParent
                ? `${activeParent.name} Across Pakistan`
                : 'Discover Businesses Across Pakistan'}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#F3E9D7]/80 max-w-2xl leading-relaxed">
              Find trusted shops, restaurants, professionals and services near you.
            </p>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="mt-7 grid grid-cols-1 gap-3 rounded-xl border border-[#C9A24D]/35 bg-[#121F1C] p-3 sm:p-4 md:grid-cols-12"
          >
            <div className="relative md:col-span-5">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C9A24D]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder="Search business name, category, product or service..."
                aria-label="Search businesses"
                className="w-full rounded-lg border border-[#2A3C37] bg-[#0B1412] py-2.5 pl-9 pr-3 text-sm text-[#F3E9D7] placeholder:text-[#8E9D98] focus:border-[#C9A24D] focus:outline-none"
              />
            </div>

            <div className="relative md:col-span-3">
              <MapPin
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#00A889]"
                aria-hidden="true"
              />
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                aria-label="Select city"
                className="w-full rounded-lg border border-[#2A3C37] bg-[#0B1412] py-2.5 pl-9 pr-3 text-sm text-[#F3E9D7] focus:border-[#C9A24D] focus:outline-none"
              >
                <option value="">All Pakistan Cities</option>
                {cityOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={selectedMainCategory}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedMainCategory(val);
                  setSelectedSubcategory('');
                  const matched = categories.find((c) => c.id === val);
                  navigate(matched ? `/services/${matched.slug}` : '/services');
                }}
                aria-label="Select main category"
                className="w-full rounded-lg border border-[#2A3C37] bg-[#0B1412] px-3 py-2.5 text-sm text-[#F3E9D7] focus:border-[#C9A24D] focus:outline-none"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="md:col-span-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#00A889] px-4 py-2.5 text-sm font-bold text-[#0B1412] transition hover:bg-[#00BD9A] cursor-pointer whitespace-nowrap"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Search</span>
            </button>
          </form>

          {/* Quick secondary filters & Register CTA */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                placeholder="Filter by area (optional)"
                aria-label="Filter by area"
                className="w-44 rounded-lg border border-[#2A3C37] bg-[#0B1412] px-3 py-1.5 text-xs text-[#F3E9D7] placeholder:text-[#8E9D98] focus:border-[#C9A24D] focus:outline-none"
              />
              {activeParent && activeParent.subcategories.length > 0 && (
                <select
                  value={selectedSubcategory}
                  onChange={(e) => setSelectedSubcategory(e.target.value)}
                  aria-label="Select subcategory"
                  className="rounded-lg border border-[#2A3C37] bg-[#0B1412] px-3 py-1.5 text-xs text-[#F3E9D7] focus:border-[#C9A24D] focus:outline-none"
                >
                  <option value="">All {activeParent.name}</option>
                  {activeParent.subcategories
                    .filter((s) => s.isActive)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => setFeaturedOnly((p) => !p)}
                className={`rounded-lg border px-3 py-1.5 font-semibold transition cursor-pointer ${
                  featuredOnly
                    ? 'border-[#C9A24D] bg-[#C9A24D] text-[#0B1412]'
                    : 'border-[#2A3C37] text-[#F3E9D7]/80 hover:border-[#C9A24D]'
                }`}
              >
                Featured Only
              </button>
              <button
                type="button"
                onClick={() => setVerifiedOnly((p) => !p)}
                className={`rounded-lg border px-3 py-1.5 font-semibold transition cursor-pointer ${
                  verifiedOnly
                    ? 'border-[#00A889] bg-[#00A889] text-[#0B1412]'
                    : 'border-[#2A3C37] text-[#F3E9D7]/80 hover:border-[#00A889]'
                }`}
              >
                Verified Only
              </button>
              {isFilteredView && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-[#C9A24D] hover:underline cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear filters
                </button>
              )}
            </div>

            <Link
              to="/register?accountType=merchant"
              className="inline-flex items-center gap-1.5 font-semibold text-[#C9A24D] hover:underline whitespace-nowrap"
            >
              <span>List Your Business</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8 space-y-12">
        {/* Explore Categories */}
        <section id="explore-categories" className="space-y-4">
          <div className="flex items-end justify-between gap-4 border-b border-[#DFD7C8] dark:border-[#22302C] pb-3">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1412] dark:text-[#F3E9D7]">
              Explore Categories
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {categories.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.iconKey] || Briefcase;
              const isSelected = selectedMainCategory === cat.id;
              const count = categoryCounts.get(cat.id) || 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    if (isSelected) {
                      setSelectedMainCategory('');
                      setSelectedSubcategory('');
                      navigate('/services');
                    } else {
                      setSelectedMainCategory(cat.id);
                      setSelectedSubcategory('');
                      navigate(`/services/${cat.slug}`);
                    }
                  }}
                  className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition cursor-pointer ${
                    isSelected
                      ? 'border-[#C9A24D] bg-[#0B1412] text-[#F3E9D7]'
                      : 'border-[#DFD7C8] dark:border-[#22302C] bg-[#FFFDFA] dark:bg-[#111D1A] text-[#0B1412] dark:text-[#F3E9D7] hover:border-[#C9A24D]'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 ${isSelected ? 'text-[#00A889]' : 'text-[#C9A24D]'}`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-bold leading-snug">{cat.name}</p>
                    <p
                      className={`mt-0.5 text-[11px] tabular-nums ${
                        isSelected ? 'text-[#F3E9D7]/70' : 'text-[#525E5B] dark:text-[#8E9D98]'
                      }`}
                    >
                      {count > 0 ? `${count} active` : cat.subcategories.length + ' subcategories'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Loading / Error / Empty states */}
        {loading && (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#00A889]" />
            <p className="text-sm text-[#525E5B] dark:text-[#A4B3AE]">
              Loading approved businesses across Pakistan...
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl border border-rose-300 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-6 text-center space-y-3">
            <AlertTriangle className="mx-auto h-6 w-6 text-rose-600 dark:text-rose-400" />
            <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">{error}</p>
            <button
              type="button"
              onClick={() => loadDirectory(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1412] px-4 py-2 text-xs font-bold text-[#F3E9D7] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}

        {!loading && !error && partialError && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{partialError}</span>
            </div>
            <button
              type="button"
              onClick={() => loadDirectory(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-400 px-3 py-1 text-xs font-bold text-amber-900 dark:text-amber-100 cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}

        {!loading && !error && isFilteredView && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFD7C8] dark:border-[#22302C] pb-3">
              <h2 className="font-display text-xl font-bold text-[#0B1412] dark:text-[#F3E9D7]">
                Search Results{' '}
                <span className="text-sm font-normal text-[#525E5B] dark:text-[#A4B3AE] tabular-nums">
                  ({filteredListings.length})
                </span>
              </h2>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'featured' | 'newest' | 'name')}
                aria-label="Sort businesses"
                className="rounded-lg border border-[#DFD7C8] dark:border-[#22302C] bg-[#FFFDFA] dark:bg-[#111D1A] px-3 py-1.5 text-xs font-semibold text-[#0B1412] dark:text-[#F3E9D7]"
              >
                <option value="featured">Sort: Featured &amp; Verified</option>
                <option value="newest">Sort: Recently Added</option>
                <option value="name">Sort: Name (A–Z)</option>
              </select>
            </div>

            {filteredListings.length === 0 ? (
              <div className="rounded-xl border border-[#DFD7C8] dark:border-[#22302C] bg-[#FFFDFA] dark:bg-[#111D1A] p-10 text-center space-y-3">
                <Store className="mx-auto h-8 w-8 text-[#C9A24D]" aria-hidden="true" />
                <p className="font-display text-base font-bold text-[#0B1412] dark:text-[#F3E9D7]">
                  No businesses match these filters
                </p>
                <p className="text-xs text-[#525E5B] dark:text-[#A4B3AE] max-w-md mx-auto">
                  Try clearing a filter, choosing a different city, or register your business to appear in this category.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="rounded-lg border border-[#D4C8B4] dark:border-[#2C3D38] px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Clear Filters
                  </button>
                  <Link
                    to="/register?accountType=merchant"
                    className="rounded-lg bg-[#0B1412] dark:bg-[#00A889] px-4 py-2 text-xs font-bold text-[#F3E9D7] dark:text-[#0B1412]"
                  >
                    Register Your Business
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredListings.map((item) => (
                  <BusinessDirectoryCard key={item.shopId} listing={item} onReport={setReportTarget} />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Default Curated Sections (Empty sections automatically omitted) */}
        {!loading && !error && !isFilteredView && (
          <>
            {allListings.length === 0 ? (
              <div className="rounded-xl border border-[#DFD7C8] dark:border-[#22302C] bg-[#FFFDFA] dark:bg-[#111D1A] p-12 text-center space-y-3">
                <Store className="mx-auto h-9 w-9 text-[#C9A24D]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[#0B1412] dark:text-[#F3E9D7]">
                  Directory Listings Will Appear Here Once Approved
                </h2>
                <p className="text-xs text-[#525E5B] dark:text-[#A4B3AE] max-w-md mx-auto">
                  Only verified and published Pakistani shops, restaurants, property agencies, and service providers are displayed publicly.
                </p>
                <Link
                  to="/register?accountType=merchant"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1412] dark:bg-[#00A889] px-5 py-2.5 text-xs font-bold text-[#F3E9D7] dark:text-[#0B1412]"
                >
                  <span>Register Your Business</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="space-y-12">
                <DirectorySectionBlock
                  id="featured-businesses"
                  title="Featured Businesses"
                  items={featuredSection}
                  viewAllUrl="/services?featured=1"
                  onReport={setReportTarget}
                />
                <DirectorySectionBlock
                  id="popular-near-you"
                  title={selectedCity ? `Popular Businesses in ${selectedCity}` : 'Popular Businesses Near You'}
                  items={nearYouSection}
                  onReport={setReportTarget}
                />
                <DirectorySectionBlock
                  id="shops-retailers"
                  title="Shops & Retailers"
                  items={shopsSection}
                  viewAllUrl="/services/retail-shopping"
                  onReport={setReportTarget}
                />
                <DirectorySectionBlock
                  id="restaurants-food"
                  title="Restaurants & Food"
                  items={foodSection}
                  viewAllUrl="/services/food-restaurants"
                  onReport={setReportTarget}
                />
                <DirectorySectionBlock
                  id="professional-services"
                  title="Professional Services"
                  items={servicesSection}
                  viewAllUrl="/services/home-professional-services"
                  onReport={setReportTarget}
                />
                <DirectorySectionBlock
                  id="property-real-estate"
                  title="Property & Real Estate"
                  items={propertySection}
                  viewAllUrl="/services/property-real-estate"
                  onReport={setReportTarget}
                />
                <DirectorySectionBlock
                  id="automotive-workshops"
                  title="Automotive & Workshops"
                  items={autoSection}
                  viewAllUrl="/services/automotive"
                  onReport={setReportTarget}
                />
                <DirectorySectionBlock
                  id="health-beauty-fitness"
                  title="Health, Beauty & Fitness"
                  items={healthBeautySection}
                  viewAllUrl="/services/health-beauty"
                  onReport={setReportTarget}
                />
                <DirectorySectionBlock
                  id="technology-repair"
                  title="Technology & Repair"
                  items={techSection}
                  viewAllUrl="/services/technology-repair"
                  onReport={setReportTarget}
                />
                <DirectorySectionBlock
                  id="recently-added"
                  title="Recently Added Businesses"
                  items={recentSection}
                  onReport={setReportTarget}
                />
              </div>
            )}
          </>
        )}

        {/* Pagination Load More */}
        {!loading && !error && hasMore && (
          <div className="flex justify-center pt-4">
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => loadDirectory(false)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#C9A24D] bg-[#0B1412] px-6 py-2.5 text-xs font-bold text-[#F3E9D7] transition hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{loadingMore ? 'Loading More...' : 'Load More Businesses'}</span>
            </button>
          </div>
        )}
      </main>

      {/* Report Modal */}
      {reportTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Report ${reportTarget.name}`}
        >
          <div className="w-full max-w-md rounded-xl border border-[#DFD7C8] dark:border-[#22302C] bg-[#FFFDFA] dark:bg-[#111D1A] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#0B1412] dark:text-[#F3E9D7]">
                  Report Listing
                </h2>
                <p className="text-xs text-[#525E5B] dark:text-[#A4B3AE] mt-0.5">
                  {reportTarget.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReportTarget(null);
                  setReportFeedback(null);
                }}
                aria-label="Close modal"
                className="text-[#525E5B] hover:text-[#0B1412] dark:hover:text-[#F3E9D7] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleReportSubmit} className="space-y-3">
              <textarea
                required
                minLength={5}
                maxLength={1000}
                rows={3}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Describe why this listing should be reviewed (e.g., fake business, duplicate, incorrect contact)."
                className="w-full rounded-lg border border-[#D4C8B4] dark:border-[#2C3D38] bg-white dark:bg-[#0B1412] px-3 py-2 text-xs text-[#0B1412] dark:text-[#F3E9D7]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={reportName}
                  onChange={(e) => setReportName(e.target.value)}
                  placeholder="Your name (optional)"
                  className="rounded-lg border border-[#D4C8B4] dark:border-[#2C3D38] bg-white dark:bg-[#0B1412] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={reportContact}
                  onChange={(e) => setReportContact(e.target.value)}
                  placeholder="Phone or email (optional)"
                  className="rounded-lg border border-[#D4C8B4] dark:border-[#2C3D38] bg-white dark:bg-[#0B1412] px-3 py-2 text-xs"
                />
              </div>
              {reportFeedback && (
                <p
                  className={`text-xs font-semibold ${
                    reportFeedback.ok ? 'text-[#007B64] dark:text-[#00A889]' : 'text-rose-600'
                  }`}
                >
                  {reportFeedback.msg}
                </p>
              )}
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setReportTarget(null);
                    setReportFeedback(null);
                  }}
                  className="rounded-lg border border-[#D4C8B4] dark:border-[#2C3D38] px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={reportBusy}
                  className="rounded-lg bg-[#0B1412] dark:bg-[#00A889] px-4 py-2 text-xs font-bold text-[#F3E9D7] dark:text-[#0B1412] disabled:opacity-60 cursor-pointer"
                >
                  {reportBusy ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PlatformFooter platformSettings={DEFAULT_PLATFORM_SETTINGS} />
    </div>
  );
};
