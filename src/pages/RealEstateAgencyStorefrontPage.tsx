import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Building2, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { PublicRealEstateProperty, ShopPublic } from '../types';
import { getPublicAgencyProfile, listPublicProperties } from '../services/realEstateService';
import { DEFAULT_PLATFORM_SETTINGS, formatPKR } from '../data/seedData';
import { DynamicSeoHead } from '../components/common/DynamicSeoHead';
import { PublicNavbar } from '../platform/components/PublicNavbar';
import { PlatformFooter } from '../platform/components/ShowcaseAndPricingSection';

export const RealEstateAgencyStorefrontPage: React.FC = () => {
  const { agencySlug = '' } = useParams();
  const [agency, setAgency] = useState<ShopPublic | null>(null);
  const [items, setItems] = useState<PublicRealEstateProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAgency = async () => {
    setLoading(true);
    setError(null);
    const [profileRes, listingsRes] = await Promise.allSettled([
      getPublicAgencyProfile(agencySlug),
      listPublicProperties({ agencySlug }),
    ]);

    if (profileRes.status === 'fulfilled') {
      setAgency(profileRes.value);
    } else {
      setAgency(null);
    }

    if (listingsRes.status === 'fulfilled') {
      setItems(listingsRes.value);
    } else {
      setItems([]);
      const reason = listingsRes.reason as any;
      setError(
        reason?.code === 'permission-denied'
          ? 'Could not load approved listings right now. Please try again shortly.'
          : reason?.message || 'Unable to load agency listings right now.'
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAgency();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agencySlug]);

  const agencyName =
    agency?.name || items[0]?.agencyName || agencySlug.replace(/-/g, ' ');
  const isVerified = Boolean(items[0]?.agencyVerified);
  const agencyCity = agency?.city;
  const agencyPhone = agency?.publicContactPhone;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={DEFAULT_PLATFORM_SETTINGS}
        pageTitle={`${agencyName} – Property Listings | SB Khush`}
        pageDescription={`Browse approved houses, plots, flats, and commercial property listings by ${agencyName} on SB Khush.`}
      />
      <PublicNavbar platformSettings={DEFAULT_PLATFORM_SETTINGS} />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            {agency?.logoUrl ? (
              <img
                src={agency.logoUrl}
                alt={agencyName}
                className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-[#065F46] shrink-0">
                <Building2 className="w-7 h-7" />
              </div>
            )}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#065F46]">
                Property Agency Portal
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2 mt-1 capitalize">
                {isVerified && <ShieldCheck className="w-6 h-6 text-[#065F46]" />}
                {agencyName}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-1.5">
                {agencyCity && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {agencyCity}
                  </span>
                )}
                {agencyPhone && (
                  <a
                    href={`tel:${agencyPhone}`}
                    className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-[#065F46]"
                  >
                    <Phone className="w-3.5 h-3.5" /> {agencyPhone}
                  </a>
                )}
                <span>
                  {items.length} approved public {items.length === 1 ? 'listing' : 'listings'}
                </span>
              </div>
            </div>
          </div>
          <Link
            to="/properties"
            className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 self-start whitespace-nowrap"
          >
            Browse All Properties
          </Link>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-700">
            <span className="font-medium">{error}</span>
            <button
              type="button"
              onClick={loadAgency}
              className="px-3.5 py-1.5 bg-white border border-red-200 rounded-lg font-bold text-red-700 hover:bg-red-100 self-start sm:self-auto"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500 bg-white border border-slate-200 rounded-2xl">
            Loading agency listings...
          </div>
        ) : error ? null : items.length === 0 ? (
          <div className="p-12 text-center bg-white border border-dashed border-slate-300 rounded-2xl space-y-2">
            <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-800">
              {agency ? `${agency.name} has no approved listings yet` : 'No approved listings published yet'}
            </p>
            <p className="text-xs text-slate-500">
              Approved properties from this agency will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((prop) => (
              <Link
                key={prop.id}
                to={`/property/${prop.id}`}
                className="bg-white border border-slate-200 hover:border-[#065F46] rounded-2xl overflow-hidden transition"
              >
                <div className="aspect-[16/10] bg-slate-100">
                  {prop.images?.[0] ? (
                    <img src={prop.images[0]} alt={prop.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                      <Building2 className="w-10 h-10" />
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-1.5">
                  <p className="text-base font-extrabold text-[#065F46] tabular-nums">{formatPKR(prop.price)}</p>
                  <h2 className="text-sm font-extrabold text-slate-900 line-clamp-1">{prop.title}</h2>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {[prop.area, prop.city].filter(Boolean).join(', ')}
                  </p>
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
