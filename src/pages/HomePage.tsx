import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  Truck,
  ShieldCheck,
  RotateCcw,
  Star,
  ChevronLeft,
  ChevronRight,
  Flame,
  Clock,
  Award,
  Package,
  HeartPulse,
  Cpu,
  ShoppingBag,
} from 'lucide-react';
import {
  getShopProducts,
  getShopCategories,
  getShopBanners,
  getShopRecentReviews,
} from '../services/tenantService';
import { Product, Category, Banner, Review } from '../types';
import { ProductCard } from '../components/common/ProductCard';
import { QuickViewModal } from '../components/common/QuickViewModal';
import { useTenant } from '../context/TenantContext';
import defaultStoreBanner from '../assets/images/storefront_banner_default_1795028612348.webp';
import {
  getAccessibleContrastText,
  resolveHeroButtonLabel,
  resolveHeroStoreLink,
} from '../utils/storefrontHero';
import { getStorefrontTheme, resolveThemeColors } from '../config/storefrontThemes';
import { getDefaultCategoryImage, resolveCategoryImage } from '../config/categoryImages';

export const HomePage: React.FC = () => {
  const { shopId, shop, settings, storeBasePath } = useTenant();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [recentReviews, setRecentReviews] = useState<Review[]>([]);
  const [currentBanner, setCurrentBanner] = useState(0);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  const theme = getStorefrontTheme(shop?.businessType);
  const { primaryColor: brandColor, accentColor } = resolveThemeColors(theme, settings);
  const brandCtaText = getAccessibleContrastText(brandColor);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      getShopProducts(shopId),
      getShopCategories(shopId),
      getShopBanners(shopId),
      getShopRecentReviews(shopId, 6),
    ])
      .then(([prods, cats, bans, revs]) => {
        if (!active) return;
        setProducts(prods);
        setCategories(cats);
        setRecentReviews(revs);

        if (bans.length > 0) {
          setBanners(bans);
        } else {
          setBanners([
            {
              id: 'default-store-hero',
              title: `Welcome to ${settings.siteName}`,
              subtitle: `Quality everyday essentials, verified brands, and express courier or self-pickup service in ${settings.city || 'Pakistan'}.`,
              link: '/shop',
              imageUrl: defaultStoreBanner,
              buttonText: 'Shop Now',
              isActive: true,
              order: 1,
            },
          ]);
        }
        setCurrentBanner(0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shopId, settings.siteName, settings.city]);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentBanner((prev) => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [banners.length]);

  const trendingProducts = products.slice(0, 8);
  const bestSellers = [...products].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 4);

  const TrustIcons =
    theme.id === 'pharmacy'
      ? [ShieldCheck, Truck, HeartPulse, Package]
      : theme.id === 'electronics'
      ? [Award, ShieldCheck, Cpu, Truck]
      : theme.id === 'clothing'
      ? [RotateCcw, Award, ShieldCheck, Truck]
      : theme.id === 'cosmetics'
      ? [Sparkles, Package, ShieldCheck, Award]
      : [Truck, ShieldCheck, RotateCcw, Award];

  const isSplitLookbookHero =
    theme.heroLayout === 'editorial_lookbook' ||
    theme.heroLayout === 'clinical_clean' ||
    theme.heroLayout === 'tech_grid' ||
    theme.heroLayout === 'atelier_warm';

  const isLuminousCenterHero = theme.heroLayout === 'luminous_center';

  const activeBanner = banners[currentBanner] || banners[0];
  const activeCtaLabel = activeBanner ? resolveHeroButtonLabel(activeBanner.buttonText) : 'Shop Now';
  const activeResolvedLink = activeBanner
    ? resolveHeroStoreLink(activeBanner.link, storeBasePath)
    : { href: `${storeBasePath}/shop`, isExternal: false };

  return (
    <div className="space-y-10 sm:space-y-16 pb-16">
      {/* 1. Industry-Tailored Hero Experience */}
      {isSplitLookbookHero && activeBanner ? (
        <section
          className={`relative border-b overflow-hidden ${
            theme.heroLayout === 'tech_grid'
              ? 'bg-[#0B1120] text-white border-slate-800'
              : theme.heroLayout === 'clinical_clean'
              ? 'bg-gradient-to-br from-[#F0F9FA] via-white to-[#E6F4F5] text-slate-900 border-teal-200/70'
              : theme.heroLayout === 'atelier_warm'
              ? 'bg-[#F5F0E8] text-stone-900 border-stone-200'
              : 'bg-[#F9F5EE] text-stone-950 border-[#E7E2D8]'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="lg:col-span-6 space-y-4 sm:space-y-5">
                <div
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border"
                  style={
                    theme.heroLayout === 'tech_grid'
                      ? {
                          backgroundColor: `${accentColor}20`,
                          borderColor: `${accentColor}50`,
                          color: '#7DD3FC',
                        }
                      : {
                          backgroundColor: `${brandColor}12`,
                          borderColor: `${brandColor}30`,
                          color: brandColor,
                        }
                  }
                >
                  {theme.heroLayout === 'tech_grid' ? (
                    <Cpu className="w-3.5 h-3.5 shrink-0" />
                  ) : theme.heroLayout === 'clinical_clean' ? (
                    <HeartPulse className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{theme.heroEyebrow}</span>
                </div>

                <h1
                  className={`text-3xl sm:text-4xl lg:text-5xl leading-[1.12] text-balance ${theme.headingFontClass} ${
                    theme.heroLayout === 'tech_grid' ? 'text-white' : theme.headingTextClass
                  }`}
                >
                  {activeBanner.title}
                </h1>

                {activeBanner.subtitle && (
                  <p
                    className={`text-sm sm:text-base leading-relaxed max-w-xl ${
                      theme.heroLayout === 'tech_grid' ? 'text-slate-300' : theme.mutedTextClass
                    }`}
                  >
                    {activeBanner.subtitle}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {activeResolvedLink.isExternal ? (
                    <a
                      href={activeResolvedLink.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="hero-primary-cta"
                      className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[46px] rounded-xl font-bold text-xs sm:text-sm shadow-lg transition hover:brightness-110"
                      style={{ backgroundColor: brandColor, color: brandCtaText }}
                    >
                      <span>{activeCtaLabel}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </a>
                  ) : (
                    <Link
                      to={activeResolvedLink.href}
                      data-testid="hero-primary-cta"
                      className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[46px] rounded-xl font-bold text-xs sm:text-sm shadow-lg transition hover:brightness-110"
                      style={{ backgroundColor: brandColor, color: brandCtaText }}
                    >
                      <span>{activeCtaLabel}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </Link>
                  )}

                  <Link
                    to={`${storeBasePath}/shop`}
                    className={`inline-flex items-center justify-center px-5 py-3.5 min-h-[46px] rounded-xl font-semibold text-xs sm:text-sm border transition ${
                      theme.heroLayout === 'tech_grid'
                        ? 'border-slate-700 bg-slate-900/70 text-slate-100 hover:bg-slate-800'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    Explore All Products
                  </Link>
                </div>

                {banners.length > 1 && (
                  <div className="flex items-center gap-2 pt-2">
                    {banners.map((b, i) => (
                      <button
                        type="button"
                        key={b.id}
                        onClick={() => setCurrentBanner(i)}
                        aria-label={`Slide ${i + 1}`}
                        className="h-2 rounded-full transition-all duration-300"
                        style={{
                          width: i === currentBanner ? '28px' : '8px',
                          backgroundColor:
                            i === currentBanner
                              ? brandColor
                              : theme.heroLayout === 'tech_grid'
                              ? 'rgba(255,255,255,0.28)'
                              : 'rgba(15,23,42,0.18)',
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-6">
                <div
                  className={`relative overflow-hidden shadow-xl border ${
                    theme.heroLayout === 'editorial_lookbook'
                      ? 'aspect-[4/3] sm:aspect-[5/4] rounded-2xl border-[#DED6C8]'
                      : theme.heroLayout === 'tech_grid'
                      ? 'aspect-[16/10] rounded-2xl border-slate-700/80 bg-slate-900'
                      : 'aspect-[16/10] rounded-2xl border-slate-200/80'
                  }`}
                >
                  <img
                    src={activeBanner.imageUrl || defaultStoreBanner}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = defaultStoreBanner;
                    }}
                    alt={activeBanner.title}
                    decoding="async"
                    loading="eager"
                    fetchPriority="high"
                    className="w-full h-full object-cover object-center"
                  />
                  {theme.heroLayout === 'tech_grid' && (
                    <div className="absolute inset-0 bg-gradient-to-tr from-[#0B1120]/50 via-transparent to-transparent pointer-events-none" />
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        /* Carousel Full-Bleed Hero (Bazaar Split for General Store & Luminous Center for Cosmetics) */
        <section
          className={`relative overflow-hidden ${
            isLuminousCenterHero ? 'bg-[#2B0917] text-white' : 'bg-slate-900 text-white'
          }`}
        >
          <div className="relative grid min-h-[420px] sm:min-h-[500px] lg:min-h-[540px]">
            {banners.map((banner, index) => {
              const isCurrent = index === currentBanner;
              const ctaLabel = resolveHeroButtonLabel(banner.buttonText);
              const resolvedLink = resolveHeroStoreLink(banner.link, storeBasePath);

              return (
                <div
                  key={banner.id}
                  aria-hidden={!isCurrent}
                  className={`[grid-area:1/1] relative flex items-center transition-opacity duration-700 ${
                    isCurrent ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  <img
                    src={banner.imageUrl || defaultStoreBanner}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = defaultStoreBanner;
                    }}
                    alt={banner.title}
                    decoding="async"
                    loading={index === 0 ? 'eager' : 'lazy'}
                    fetchPriority={isCurrent ? 'high' : 'low'}
                    className="absolute inset-0 w-full h-full object-cover object-center"
                  />
                  <div
                    className={`absolute inset-0 ${
                      isLuminousCenterHero
                        ? 'bg-gradient-to-t from-[#240713]/95 via-[#3B0D22]/75 to-[#240713]/45'
                        : 'bg-gradient-to-t from-slate-950/90 via-slate-950/75 to-slate-950/35 sm:bg-gradient-to-r sm:from-slate-950/95 sm:via-slate-950/75 sm:to-slate-950/25'
                    }`}
                  />

                  <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-14 py-14 pb-16 sm:py-20">
                    <div
                      className={`max-w-xl space-y-3 sm:space-y-4 ${
                        isLuminousCenterHero ? 'mx-auto text-center items-center flex flex-col' : ''
                      }`}
                    >
                      <div
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-md text-[10px] sm:text-xs font-semibold uppercase tracking-wider backdrop-blur-xs border"
                        style={{
                          backgroundColor: `${brandColor}33`,
                          borderColor: 'rgba(255,255,255,0.28)',
                          color: '#ffffff',
                        }}
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        {isLuminousCenterHero
                          ? `${theme.heroEyebrow} · ${settings.city || 'Pakistan'}`
                          : `${settings.siteName} · ${settings.city || 'Pakistan'}`}
                      </div>

                      <h1
                        className={`text-3xl sm:text-4xl lg:text-5xl text-white leading-tight text-balance ${theme.headingFontClass}`}
                      >
                        {banner.title}
                      </h1>

                      {banner.subtitle && (
                        <p className="text-xs sm:text-base text-slate-200 leading-relaxed max-w-lg">
                          {banner.subtitle}
                        </p>
                      )}

                      <div
                        className={`flex flex-wrap items-center gap-2.5 sm:gap-3 pt-2 ${
                          isLuminousCenterHero ? 'justify-center' : ''
                        }`}
                      >
                        {resolvedLink.isExternal ? (
                          <a
                            href={resolvedLink.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            tabIndex={isCurrent ? 0 : -1}
                            data-testid="hero-primary-cta"
                            className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 min-h-[44px] rounded-xl font-bold text-xs sm:text-sm shadow-xl border border-white/15 transition hover:brightness-110"
                            style={{ backgroundColor: brandColor, color: brandCtaText }}
                          >
                            <span>{ctaLabel}</span>
                            <ArrowRight className="w-4 h-4 shrink-0" />
                          </a>
                        ) : (
                          <Link
                            to={resolvedLink.href}
                            tabIndex={isCurrent ? 0 : -1}
                            data-testid="hero-primary-cta"
                            className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 min-h-[44px] rounded-xl font-bold text-xs sm:text-sm shadow-xl border border-white/15 transition hover:brightness-110"
                            style={{ backgroundColor: brandColor, color: brandCtaText }}
                          >
                            <span>{ctaLabel}</span>
                            <ArrowRight className="w-4 h-4 shrink-0" />
                          </Link>
                        )}
                        <Link
                          to={`${storeBasePath}/shop`}
                          tabIndex={isCurrent ? 0 : -1}
                          className="inline-flex items-center justify-center px-5 sm:px-6 py-3 sm:py-3.5 min-h-[44px] bg-slate-950/60 hover:bg-slate-900/80 border border-white/30 text-white rounded-xl font-semibold text-xs sm:text-sm backdrop-blur-xs transition"
                        >
                          Explore All Products
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {banners.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setCurrentBanner((prev) => (prev - 1 + banners.length) % banners.length)}
                  className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-black/45 hover:bg-black/75 text-white backdrop-blur-xs transition"
                  aria-label="Previous Slide"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentBanner((prev) => (prev + 1) % banners.length)}
                  className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-black/45 hover:bg-black/75 text-white backdrop-blur-xs transition"
                  aria-label="Next Slide"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                <div className="absolute bottom-4 sm:bottom-5 inset-x-0 z-20 flex justify-center gap-2">
                  {banners.map((_, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => setCurrentBanner(i)}
                      aria-label={`Slide ${i + 1}`}
                      className="h-2 rounded-full transition-all duration-300"
                      style={{
                        width: i === currentBanner ? '32px' : '8px',
                        backgroundColor: i === currentBanner ? brandColor : 'rgba(255,255,255,0.4)',
                      }}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* 2. Industry Trust Bar */}
      <section className="max-w-7xl mx-auto px-4">
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 p-4 sm:p-5 rounded-2xl border shadow-xs ${theme.surfaceClass} ${theme.borderClass}`}
        >
          {theme.trustItems.map((item, idx) => {
            const IconComp = TrustIcons[idx % TrustIcons.length];
            return (
              <div key={item.title} className="flex items-center gap-3">
                <div
                  className="p-2.5 sm:p-3 rounded-xl shrink-0"
                  style={{ backgroundColor: `${brandColor}14`, color: brandColor }}
                >
                  <IconComp className="w-5 h-5" />
                </div>
                <div>
                  <h4 className={`text-xs font-bold ${theme.headingTextClass}`}>{item.title}</h4>
                  <p className={`text-[11px] ${theme.mutedTextClass}`}>{item.subtitle}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Categories */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4">
          <div className="flex items-end justify-between mb-6 gap-2">
            <div>
              <span
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: brandColor }}
              >
                {theme.categoriesEyebrow}
              </span>
              <h2 className={`text-xl sm:text-3xl mt-1 ${theme.headingFontClass} ${theme.headingTextClass}`}>
                {theme.categoriesTitle}
              </h2>
            </div>
            <Link
              to={`${storeBasePath}/shop`}
              className="text-xs sm:text-sm font-semibold flex items-center gap-1 group shrink-0"
              style={{ color: brandColor }}
            >
              All Categories <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
            </Link>
          </div>

          <div
            className={`grid gap-3 sm:gap-4 ${
              theme.categoryTileShape === 'portrait'
                ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
                : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
            }`}
          >
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`${storeBasePath}/shop?category=${cat.slug}`}
                className={`group relative overflow-hidden border transition flex flex-col items-center text-center ${
                  theme.surfaceClass
                } ${theme.borderClass} hover:shadow-lg ${
                  theme.categoryTileShape === 'portrait'
                    ? 'rounded-xl p-2.5 sm:p-3'
                    : 'rounded-2xl p-3.5 sm:p-4'
                }`}
              >
                <div
                  className={
                    theme.categoryTileShape === 'portrait'
                      ? 'w-full aspect-[4/5] rounded-lg overflow-hidden mb-3 bg-stone-100'
                      : theme.categoryTileShape === 'square'
                      ? 'w-full aspect-square rounded-xl overflow-hidden mb-3 bg-slate-100 border border-slate-100'
                      : 'w-16 h-16 sm:w-24 sm:h-24 rounded-full overflow-hidden mb-3 border-2 border-white shadow-md group-hover:scale-105 transition duration-300'
                  }
                >
                  <img
                    src={resolveCategoryImage(cat, shop?.businessType)}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = getDefaultCategoryImage(
                        cat,
                        shop?.businessType
                      );
                    }}
                    alt={cat.name}
                    width={160}
                    height={160}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                </div>
                <h3 className={`font-bold text-xs sm:text-sm transition ${theme.headingTextClass}`}>
                  {cat.name}
                </h3>
                {cat.description && (
                  <p className={`text-[10px] mt-0.5 line-clamp-1 ${theme.mutedTextClass}`}>
                    {cat.description}
                  </p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 4. Trending Products */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="flex items-end justify-between mb-6 gap-2">
          <div>
            <div
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
              style={{ color: accentColor }}
            >
              <Flame className="w-4 h-4" />
              <span>{theme.trendingEyebrow}</span>
            </div>
            <h2 className={`text-xl sm:text-3xl mt-1 ${theme.headingFontClass} ${theme.headingTextClass}`}>
              {theme.trendingTitle}
            </h2>
          </div>
          <Link
            to={`${storeBasePath}/shop`}
            className="text-xs sm:text-sm font-semibold flex items-center gap-1 group shrink-0"
            style={{ color: brandColor }}
          >
            View More <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6 animate-pulse">
            {[...Array(4)].map((_, i) => (
              <div key={i} className={`${theme.cardAspectClass} bg-slate-200/70 ${theme.cardRadiusClass}`} />
            ))}
          </div>
        ) : trendingProducts.length === 0 ? (
          <div className={`p-10 text-center rounded-3xl border space-y-3 ${theme.surfaceClass} ${theme.borderClass}`}>
            <Package className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className={`text-base font-bold ${theme.headingTextClass}`}>Catalog Updating Soon</h3>
            <p className={`text-xs max-w-sm mx-auto ${theme.mutedTextClass}`}>
              {settings.siteName} is preparing fresh products. Check back shortly or message us on WhatsApp!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {trendingProducts.map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                onQuickView={(p) => setQuickViewProduct(p)}
              />
            ))}
          </div>
        )}
      </section>

      {/* 5. Industry Promotional Banner */}
      <section className="max-w-7xl mx-auto px-4">
        <div className={`relative rounded-3xl overflow-hidden p-6 sm:p-12 shadow-2xl ${theme.promoBgClass}`}>
          <div className="relative z-10 max-w-xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white/10 text-white/90 text-xs font-bold uppercase tracking-wider border border-white/20">
              <Clock className="w-3.5 h-3.5" /> {theme.promoEyebrow}
            </div>
            <h3 className={`text-2xl sm:text-4xl leading-tight text-balance ${theme.headingFontClass}`}>
              {theme.promoHeadline(settings.siteName)}
            </h3>
            <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
              {theme.promoDescription(settings.city || 'Pakistan', settings.freeShippingThreshold)}
            </p>
            <div className="pt-2">
              <Link
                to={`${storeBasePath}/shop?featured=true`}
                className={`inline-flex items-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 font-black rounded-xl text-xs sm:text-sm transition shadow-lg ${theme.promoButtonClass}`}
              >
                {theme.promoButtonText} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div
            className="absolute -right-12 -bottom-12 w-96 h-96 rounded-full blur-3xl pointer-events-none opacity-20"
            style={{ backgroundColor: accentColor }}
          />
        </div>
      </section>

      {/* 6. Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4">
          <div className="flex items-end justify-between mb-6 gap-2">
            <div>
              <span
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: brandColor }}
              >
                {theme.bestSellersEyebrow}
              </span>
              <h2 className={`text-xl sm:text-3xl mt-1 ${theme.headingFontClass} ${theme.headingTextClass}`}>
                {theme.bestSellersTitle}
              </h2>
            </div>
            <Link
              to={`${storeBasePath}/shop`}
              className="text-xs sm:text-sm font-semibold flex items-center gap-1 group shrink-0"
              style={{ color: brandColor }}
            >
              Browse All <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
            {bestSellers.map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                onQuickView={(p) => setQuickViewProduct(p)}
              />
            ))}
          </div>
        </section>
      )}

      {/* 7. Customer Reviews (Rendered only when real reviews exist in Firestore) */}
      {recentReviews.length > 0 && (
        <section className={`py-12 sm:py-14 border-y ${theme.surfaceMutedClass} ${theme.borderClass}`}>
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center max-w-xl mx-auto mb-8 sm:mb-10">
              <span
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: brandColor }}
              >
                Customer Feedback
              </span>
              <h2 className={`text-2xl sm:text-3xl mt-1 ${theme.headingFontClass} ${theme.headingTextClass}`}>
                Recent Shopper Reviews
              </h2>
              <p className={`text-xs mt-2 ${theme.mutedTextClass}`}>
                Verified reviews submitted by shoppers on {settings.siteName}.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
              {recentReviews.slice(0, 6).map((rev) => {
                const initials =
                  (rev.userName || 'C')
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() || '')
                    .join('') || 'C';
                return (
                  <div
                    key={rev.id}
                    className={`p-6 rounded-2xl border shadow-xs flex flex-col justify-between ${theme.surfaceClass} ${theme.borderClass}`}
                  >
                    <div>
                      <div className="flex text-amber-400 mb-3">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < Math.round(rev.rating || 5) ? 'fill-amber-400' : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <p className={`text-xs leading-relaxed mb-4 line-clamp-4 ${theme.mutedTextClass}`}>
                        "{rev.comment}"
                      </p>
                    </div>
                    <div className={`flex items-center gap-3 pt-3 border-t ${theme.borderClass}`}>
                      <div
                        className="w-9 h-9 rounded-full font-bold text-xs flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${brandColor}18`, color: brandColor }}
                      >
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <h4 className={`text-xs font-bold truncate ${theme.headingTextClass}`}>
                          {rev.userName}
                        </h4>
                        <p className="text-[10px] text-slate-400">
                          {new Date(rev.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Quick View Modal */}
      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};
