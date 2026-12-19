import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, Calendar, CheckCircle2, MapPin, Phone, Share2, ShieldCheck } from 'lucide-react';
import { PublicRealEstateProperty } from '../types';
import { getPublicPropertyById, submitPublicPropertyInquiry } from '../services/realEstateService';
import { DEFAULT_PLATFORM_SETTINGS, formatPKR } from '../data/seedData';
import { DynamicSeoHead } from '../components/common/DynamicSeoHead';
import { PublicNavbar } from '../platform/components/PublicNavbar';
import { PlatformFooter } from '../platform/components/ShowcaseAndPricingSection';

export const RealEstateDetailPage: React.FC = () => {
  const { propertyId = '' } = useParams();
  const [prop, setProp] = useState<PublicRealEstateProperty | null>(null);
  const [loading, setLoading] = useState(true);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [message, setMessage] = useState('');
  const [requestSiteVisit, setRequestSiteVisit] = useState(false);
  const [siteVisitDate, setSiteVisitDate] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    getPublicPropertyById(propertyId)
      .then(setProp)
      .catch(() => setProp(null))
      .finally(() => setLoading(false));
  }, [propertyId]);

  const handleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prop || !customerName.trim() || !customerPhone.trim()) return;
    setSending(true);
    try {
      await submitPublicPropertyInquiry({
        shopId: prop.shopId,
        propertyId: prop.id,
        propertyTitle: prop.title,
        customerName,
        customerPhone,
        message,
        requestSiteVisit,
        siteVisitDate,
      });
      setSent(true);
    } finally {
      setSending(false);
    }
  };

  const handleShare = () => {
    try {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={DEFAULT_PLATFORM_SETTINGS}
        pageTitle={prop ? `${prop.title} – ${prop.city} | SB Khush Properties` : 'Property Details | SB Khush'}
        pageDescription={
          prop
            ? `${prop.title} in ${prop.area}, ${prop.city}. Listed by ${prop.agencyName} on SB Khush.`
            : 'View approved property listings across Pakistan on SB Khush.'
        }
      />
      <PublicNavbar platformSettings={DEFAULT_PLATFORM_SETTINGS} />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <Link to="/properties" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#065F46]">
          <ArrowLeft className="w-4 h-4" /> Back to Properties
        </Link>

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500 bg-white border border-slate-200 rounded-2xl">
            Loading property...
          </div>
        ) : !prop ? (
          <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl space-y-2">
            <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
            <h1 className="text-lg font-extrabold text-slate-900">Property not found or not yet approved</h1>
            <p className="text-xs text-slate-500">Only approved, active property listings are publicly accessible.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="aspect-[16/9] bg-slate-100">
                  {prop.images?.[0] ? (
                    <img src={prop.images[0]} alt={prop.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                      <Building2 className="w-12 h-12" />
                    </div>
                  )}
                </div>
                <div className="p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#065F46]">
                        For {prop.purpose} · {prop.category.replace('_', ' ')}
                      </span>
                      <h1 className="text-2xl font-extrabold text-slate-900 mt-1">{prop.title}</h1>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {[prop.society, prop.area, prop.city, prop.province].filter(Boolean).join(', ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleShare}
                      className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                    >
                      <Share2 className="w-3.5 h-3.5" /> {copied ? 'Link Copied' : 'Share'}
                    </button>
                  </div>

                  <p className="text-2xl font-extrabold text-[#065F46] tabular-nums">
                    {formatPKR(prop.price)}
                    {prop.purpose === 'rent' ? <span className="text-sm font-medium text-slate-500"> / month</span> : null}
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-500 block">Area Size</span>
                      <strong className="text-slate-900">{prop.areaValue} {prop.areaUnit.replace('_', ' ')}</strong>
                    </div>
                    {prop.bedrooms !== undefined && (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-500 block">Bedrooms</span>
                        <strong className="text-slate-900">{prop.bedrooms}</strong>
                      </div>
                    )}
                    {prop.bathrooms !== undefined && (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-500 block">Bathrooms</span>
                        <strong className="text-slate-900">{prop.bathrooms}</strong>
                      </div>
                    )}
                    {prop.parkingSpaces !== undefined && (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-500 block">Parking</span>
                        <strong className="text-slate-900">{prop.parkingSpaces}</strong>
                      </div>
                    )}
                  </div>

                  {prop.description && (
                    <div className="space-y-1.5 pt-2">
                      <h2 className="text-sm font-extrabold text-slate-900">Description</h2>
                      <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{prop.description}</p>
                    </div>
                  )}

                  {prop.amenities?.length > 0 && (
                    <div className="space-y-2 pt-2">
                      <h2 className="text-sm font-extrabold text-slate-900">Amenities</h2>
                      <div className="flex flex-wrap gap-2">
                        {prop.amenities.map((a) => (
                          <span key={a} className="px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#065F46]">
                            {a}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <aside className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Listed By</p>
                  <Link to={`/agency/${prop.agencySlug}`} className="text-base font-extrabold text-slate-900 hover:text-[#065F46] flex items-center gap-1.5 mt-0.5">
                    {prop.agencyVerified && <ShieldCheck className="w-4 h-4 text-[#065F46]" />}
                    {prop.agencyName}
                  </Link>
                  {prop.contactPhone && (
                    <a href={`tel:${prop.contactPhone}`} className="text-xs font-semibold text-[#065F46] inline-flex items-center gap-1.5 mt-2">
                      <Phone className="w-3.5 h-3.5" /> {prop.contactPhone}
                    </a>
                  )}
                </div>

                <hr className="border-slate-100" />

                {sent ? (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Inquiry Sent
                    </p>
                    <p>The agency has received your inquiry and will contact you shortly.</p>
                  </div>
                ) : (
                  <form onSubmit={handleInquiry} className="space-y-3 text-xs">
                    <h2 className="text-sm font-extrabold text-slate-900">Send Inquiry / Request Visit</h2>
                    <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Your Name *" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl" />
                    <input required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Mobile Number *" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl" />
                    <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="I am interested in this property..." className="w-full px-3 py-2.5 border border-slate-200 rounded-xl" />
                    <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                      <input type="checkbox" checked={requestSiteVisit} onChange={(e) => setRequestSiteVisit(e.target.checked)} />
                      <Calendar className="w-3.5 h-3.5 text-[#065F46]" /> Request a site visit
                    </label>
                    {requestSiteVisit && (
                      <input type="date" value={siteVisitDate} onChange={(e) => setSiteVisitDate(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                    )}
                    <button type="submit" disabled={sending} className="w-full py-2.5 bg-[#065F46] hover:bg-emerald-900 disabled:opacity-50 text-white rounded-xl font-bold">
                      {sending ? 'Sending...' : requestSiteVisit ? 'Request Site Visit' : 'Send Inquiry'}
                    </button>
                  </form>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>

      <PlatformFooter platformSettings={DEFAULT_PLATFORM_SETTINGS} />
    </div>
  );
};
