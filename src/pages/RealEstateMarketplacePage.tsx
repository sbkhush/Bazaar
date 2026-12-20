import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, MapPin, Search, ShieldCheck } from 'lucide-react';
import {
  PublicRealEstateProperty,
  REAL_ESTATE_CATEGORIES,
  RealEstateCategory,
  RealEstatePurpose,
} from '../types';
import { listPublicProperties } from '../services/realEstateService';
import { formatPKR } from '../data/seedData';
import { DynamicSeoHead } from '../components/common/DynamicSeoHead';
import { PublicNavbar } from '../platform/components/PublicNavbar';
import { PlatformFooter } from '../platform/components/ShowcaseAndPricingSection';
import { DEFAULT_PLATFORM_SETTINGS } from '../data/seedData';

export const RealEstateMarketplacePage: React.FC = () => {
  const [items, setItems] = useState<PublicRealEstateProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [city, setCity] = useState('');
  const [purpose, setPurpose] = useState<'' | RealEstatePurpose>('');
  const [category, setCategory] = useState<'' | RealEstateCategory>('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const load = async (overrides?: {
    city?: string;
    purpose?: '' | RealEstatePurpose;
    category?: '' | RealEstateCategory;
    minPrice?: string;
    maxPrice?: string;
  }) => {
    setLoading(true);
    setError(null);
    const activeCity = overrides?.city ?? city;
    const activePurpose = overrides?.purpose ?? purpose;
    const activeCategory = overrides?.category ?? category;
    const activeMin = overrides?.minPrice ?? minPrice;
    const activeMax = overrides?.maxPrice ?? maxPrice;
    try {
      const list = await listPublicProperties({
        city: activeCity,
        purpose: activePurpose,
        category: activeCategory,
        minPrice: activeMin ? Number(activeMin) : undefined,
        maxPrice: activeMax ? Number(activeMax) : undefined,
      });
      setItems(list);
    } catch (err: any) {
      setItems([]);
      setError(
        err?.code === 'permission-denied'
          ? 'Unable to load public listings right now due to marketplace permissions. Please try again shortly.'
          : err?.message || 'Unable to load property listings right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setCity('');
    setPurpose('');
    setCategory('');
    setMinPrice('');
    setMaxPrice('');
    load({ city: '', purpose: '', category: '', minPrice: '', maxPrice: '' });
  };

  useEffect(() => {
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purpose, category]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={DEFAULT_PLATFORM_SETTINGS}
        pageTitle="Pakistan Property & Real Estate Marketplace | SB Khush"
        pageDescription="Browse approved houses, residential plots, commercial plots, flats, shops, offices, farmhouses, warehouses, and rentals across Pakistan on SB Khush."
      />
      <PublicNavbar platformSettings={DEFAULT_PLATFORM_SETTINGS} />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#065F46]">
              SB Khush Properties
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900">
              Verified Real Estate &amp; Property Listings
            </h1>
            <p className="text-sm text-slate-600">
              Only admin-approved listings from registered agencies appear here. Filter by city, category, sale or rent, and budget.
            </p>
          </div>
          <Link
            to="/register?type=real_estate"
            className="px-5 py-2.5 bg-[#065F46] hover:bg-emerald-900 text-white rounded-xl text-xs font-bold self-start whitespace-nowrap"
          >
            List Your Agency
          </Link>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs"
        >
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City, area, or society (e.g. Lahore, DHA)"
              className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl"
            />
          </div>
          <select
            value={purpose}
            onChange={(e) => setPurpose(e.target.value as any)}
            className="px-3 py-2.5 border border-slate-200 rounded-xl bg-white"
          >
            <option value="">Buy or Rent</option>
            <option value="sale">Buy (Sale)</option>
            <option value="rent">Rent</option>
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
            className="px-3 py-2.5 border border-slate-200 rounded-xl bg-white"
          >
            <option value="">All Categories</option>
            {REAL_ESTATE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min PKR"
            className="w-full px-3 py-2.5 border border-slate-200 rounded-xl tabular-nums"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max PKR"
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl tabular-nums"
            />
            <button
              type="submit"
              className="px-4 py-2.5 bg-[#065F46] text-white rounded-xl font-bold shrink-0"
            >
              Filter
            </button>
          </div>
          {(city || purpose || category || minPrice || maxPrice) && (
            <div className="sm:col-span-2 lg:col-span-6 flex justify-end">
              <button
                type="button"
                onClick={handleReset}
                className="text-[11px] font-semibold text-slate-600 hover:text-[#065F46] underline"
              >
                Reset filters
              </button>
            </div>
          )}
        </form>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-700">
            <span className="font-medium">{error}</span>
            <button
              type="button"
              onClick={() => load()}
              className="px-3.5 py-1.5 bg-white border border-red-200 rounded-lg font-bold text-red-700 hover:bg-red-100 self-start sm:self-auto"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500 bg-white border border-slate-200 rounded-2xl">
            Loading approved properties...
          </div>
        ) : error ? null : items.length === 0 ? (
          <div className="p-12 text-center bg-white border border-dashed border-slate-300 rounded-2xl space-y-3">
            <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
            <h2 className="text-base font-extrabold text-slate-900">
              No published listings match your search yet
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Real estate agencies publish listings here once reviewed and approved. Register your agency to start listing properties nationwide.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((prop) => (
              <Link
                key={prop.id}
                to={`/property/${prop.id}`}
                className="bg-white border border-slate-200 hover:border-[#065F46] rounded-2xl overflow-hidden transition flex flex-col"
              >
                <div className="aspect-[16/10] bg-slate-100 relative overflow-hidden">
                  {prop.images?.[0] ? (
                    <img src={prop.images[0]} alt={prop.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                      <Building2 className="w-10 h-10" />
                    </div>
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-900/80 text-white text-[10px] font-bold uppercase">
                    For {prop.purpose}
                  </span>
                  {prop.isFeatured && (
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-amber-500 text-white text-[10px] font-bold">
                      Featured
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <p className="text-lg font-extrabold text-[#065F46] tabular-nums">
                      {formatPKR(prop.price)}
                      {prop.purpose === 'rent' ? <span className="text-xs font-medium text-slate-500"> / mo</span> : null}
                    </p>
                    <h2 className="text-sm font-extrabold text-slate-900 line-clamp-1">{prop.title}</h2>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      {[prop.society, prop.area, prop.city].filter(Boolean).join(', ')}
                    </p>
                  </div>
                  <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                    <span>
                      {prop.areaValue} {prop.areaUnit.replace('_', ' ')}
                      {prop.bedrooms ? ` · ${prop.bedrooms} Bed` : ''}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                      {prop.agencyVerified && <ShieldCheck className="w-3.5 h-3.5 text-[#065F46]" />}
                      {prop.agencyName}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <PlatformFooter platformSettings={DEFAULT_PLATFORM_SETTINGS} />
    </div>
  );
};
