import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Flag,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  QrCode,
  ShieldCheck,
  Star,
  Upload,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import QRCode from 'qrcode';
import type {
  HomeServiceBookingTrackingPublic,
  HomeServiceItem,
  HomeServiceManualPaymentAccount,
  HomeServiceProviderPublic,
  HomeServiceReview,
  ServicePaymentMethod,
} from '../types/homeServices';
import {
  SERVICE_BOOKING_STATUS_LABELS,
  SERVICE_PAYMENT_METHOD_LABELS,
  SERVICE_PAYMENT_STATUS_LABELS,
  SERVICE_QUOTATION_STATUS_LABELS,
  buildProviderWhatsAppUrl,
  buildServiceProviderPublicUrl,
  buildServiceTrackingUrl,
  formatServicePriceDisplay,
  isValidPakistanMobile,
} from '../utils/homeServicesDomain';
import {
  getPublicBookingTrackingByToken,
  getPublicProviderPaymentOptions,
  getServiceProviderBySlug,
  listProviderReviews,
  listProviderServices,
  respondToQuotationByCustomer,
  resubmitCustomerManualPaymentProof,
  submitMarketplaceReport,
  submitPublicQuotationRequest,
  submitPublicServiceBooking,
  submitVerifiedServiceReview,
} from '../services/homeServicesService';
import { BrandLogo } from '../components/common/BrandLogo';
import { applySeoTagsToDocument } from '../components/common/DynamicSeoHead';
import { buildServiceProviderSeoTags } from '../utils/seo';

interface ServiceProviderStorefrontPageProps {
  mode?: 'profile' | 'book' | 'service' | 'track';
}

export const ServiceProviderStorefrontPage: React.FC<ServiceProviderStorefrontPageProps> = ({
  mode: modeProp,
}) => {
  const { providerSlug = '', serviceId } = useParams<{
    providerSlug: string;
    serviceId?: string;
  }>();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const resolvedMode = useMemo(() => {
    if (modeProp) return modeProp;
    if (location.pathname.endsWith('/track')) return 'track';
    if (location.pathname.endsWith('/book')) return 'book';
    if (serviceId) return 'service';
    return 'profile';
  }, [modeProp, location.pathname, serviceId]);

  const [provider, setProvider] = useState<HomeServiceProviderPublic | null>(null);
  const [services, setServices] = useState<HomeServiceItem[]>([]);
  const [reviews, setReviews] = useState<HomeServiceReview[]>([]);
  const [paymentOptions, setPaymentOptions] = useState<{
    cashEnabled: boolean;
    accounts: HomeServiceManualPaymentAccount[];
  }>({ cashEnabled: true, accounts: [] });
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState<string | null>(null);

  // Modals
  const [bookingService, setBookingService] = useState<HomeServiceItem | null>(null);
  const [showBookingModal, setShowBookingModal] = useState(resolvedMode === 'book');
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportTarget, setReportTarget] = useState<{
    type: 'provider' | 'service' | 'review';
    id: string;
    name: string;
  } | null>(null);

  // Booking form state
  const [bName, setBName] = useState('');
  const [bPhone, setBPhone] = useState('');
  const [bArea, setBArea] = useState('');
  const [bAddress, setBAddress] = useState('');
  const [bDate, setBDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bTime, setBTime] = useState('10:00');
  const [bDesc, setBDesc] = useState('');
  const [bHomeVisit, setBHomeVisit] = useState(true);
  const [bCoords, setBCoords] = useState<{ lat: number; lng: number } | undefined>(undefined);
  const [bMethod, setBMethod] = useState<ServicePaymentMethod>('cash');
  const [bTxRef, setBTxRef] = useState('');
  const [bProofFile, setBProofFile] = useState<File | null>(null);
  const [bProblemFile, setBProblemFile] = useState<File | null>(null);
  const [bUploadProgress, setBUploadProgress] = useState(0);
  const [bSubmitting, setBSubmitting] = useState(false);
  const [bError, setBError] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<{
    bookingId: string;
    bookingNumber: string;
    trackingToken: string;
  } | null>(null);

  // Quotation form state
  const [qName, setQName] = useState('');
  const [qPhone, setQPhone] = useState('');
  const [qArea, setQArea] = useState('');
  const [qAddress, setQAddress] = useState('');
  const [qTitle, setQTitle] = useState('');
  const [qDesc, setQDesc] = useState('');
  const [qSubmitting, setQSubmitting] = useState(false);
  const [qSuccess, setQSuccess] = useState<string | null>(null);
  const [qError, setQError] = useState<string | null>(null);

  // Tracking mode state
  const [trackTokenInput, setTrackTokenInput] = useState(searchParams.get('token') || '');
  const [tracking, setTracking] = useState<HomeServiceBookingTrackingPublic | null>(null);
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [resubmitMethod, setResubmitMethod] =
    useState<Exclude<ServicePaymentMethod, 'cash'>>('jazzcash');
  const [resubmitRef, setResubmitRef] = useState('');
  const [resubmitFile, setResubmitFile] = useState<File | null>(null);
  const [resubmitBusy, setResubmitBusy] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewName, setReviewName] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  // Report state
  const [repReason, setRepReason] = useState('');
  const [repName, setRepName] = useState('');
  const [repContact, setRepContact] = useState('');
  const [repBusy, setRepBusy] = useState(false);
  const [repDone, setRepDone] = useState(false);

  const [copiedKey, setCopiedKey] = useState('');

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setNotFoundError(null);
      try {
        const prov = await getServiceProviderBySlug(providerSlug);
        if (!active) return;
        if (!prov) {
          setNotFoundError(
            'This service provider profile is unavailable or awaiting verification.'
          );
          setLoading(false);
          return;
        }
        setProvider(prov);
        setBArea(prov.area || prov.city || '');
        const [svcs, revs, payOpts] = await Promise.all([
          listProviderServices(prov.shopId, false).catch(() => []),
          listProviderReviews(prov.shopId, false).catch(() => []),
          getPublicProviderPaymentOptions(prov.shopId),
        ]);
        if (!active) return;
        setServices(svcs);
        setReviews(revs);
        setPaymentOptions(payOpts);
        if (serviceId) {
          const matched = svcs.find((s) => s.id === serviceId);
          if (matched) setBookingService(matched);
        } else if (resolvedMode === 'book' && svcs.length > 0) {
          setBookingService(svcs[0]);
        }
        if (!payOpts.cashEnabled && payOpts.accounts.length > 0) {
          setBMethod(payOpts.accounts[0].method);
        }
        if (payOpts.accounts.length > 0) {
          setResubmitMethod(payOpts.accounts[0].method);
        }
      } catch (err: any) {
        if (!active) return;
        setNotFoundError(err?.message || 'Could not load provider profile.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [providerSlug, serviceId, resolvedMode]);

  useEffect(() => {
    if (resolvedMode === 'track' || resolvedMode === 'book') {
      applySeoTagsToDocument(
        {
          title:
            resolvedMode === 'track'
              ? `Track Booking | ${provider?.businessName || 'SB Khush Services'}`
              : `Book Service | ${provider?.businessName || 'SB Khush Services'}`,
          description: 'Private service booking and status tracking on SB Khush.',
          canonicalUrl: `https://sbkhush.com/service-provider/${encodeURIComponent(providerSlug)}`,
          siteName: 'SB Khush',
          ogType: 'website',
          noindex: true,
          jsonLd: {},
        },
        false
      );
      return;
    }
    if (!provider) return;
    const matchedService = serviceId ? services.find((s) => s.id === serviceId) : undefined;
    const tags = buildServiceProviderSeoTags({
      provider,
      highlightedService: matchedService,
    });
    applySeoTagsToDocument(tags, false);
  }, [resolvedMode, provider, services, serviceId, providerSlug]);

  useEffect(() => {
    if (resolvedMode === 'track' && provider && trackTokenInput.length >= 48) {
      handleLookupTracking(trackTokenInput);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedMode, provider]);

  useEffect(() => {
    if (!showQrModal || !provider) return;
    const url = buildServiceProviderPublicUrl(provider.slug);
    QRCode.toDataURL(url, { width: 320, margin: 2 })
      .then((u) => setQrDataUrl(u))
      .catch(() => {});
  }, [showQrModal, provider]);

  const handleLookupTracking = async (tokenOverride?: string) => {
    if (!provider) return;
    const token = (tokenOverride ?? trackTokenInput).trim();
    if (token.length < 40) {
      setTrackError('Please paste the full tracking token from your booking confirmation.');
      return;
    }
    setTrackLoading(true);
    setTrackError(null);
    setActionMsg(null);
    try {
      const res = await getPublicBookingTrackingByToken(provider.shopId, token);
      if (!res) {
        setTracking(null);
        setTrackError('No booking matched this tracking token. Double-check the link and retry.');
      } else {
        setTracking(res);
      }
    } catch (err: any) {
      setTrackError(err?.message || 'Could not retrieve booking tracking status.');
    } finally {
      setTrackLoading(false);
    }
  };

  const openBookModal = (svc?: HomeServiceItem | null) => {
    setBookingService(svc || null);
    setBookingSuccess(null);
    setBError(null);
    setShowBookingModal(true);
  };

  const openQuoteModal = (svc?: HomeServiceItem | null) => {
    setQTitle(svc?.title || '');
    setQSuccess(null);
    setQError(null);
    setShowQuoteModal(true);
  };

  const openReport = (type: 'provider' | 'service' | 'review', id: string, name: string) => {
    setReportTarget({ type, id, name });
    setRepReason('');
    setRepDone(false);
    setShowReportModal(true);
  };

  const handleGeoPin = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      () => {},
      { timeout: 6000 }
    );
  };

  const selectedManualAccount = useMemo(
    () => paymentOptions.accounts.find((a) => a.method === bMethod),
    [paymentOptions.accounts, bMethod]
  );

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provider) return;
    setBError(null);
    if (!bName.trim() || bName.trim().length < 2) {
      setBError('Please enter your full name.');
      return;
    }
    if (!isValidPakistanMobile(bPhone)) {
      setBError('Please enter a valid Pakistani mobile number (e.g. 03001234567).');
      return;
    }
    if (!bAddress.trim()) {
      setBError('Please enter your full service address.');
      return;
    }
    if (!bDesc.trim()) {
      setBError('Please briefly describe the issue or work needed.');
      return;
    }
    if (bMethod !== 'cash' && bProofFile && bTxRef.trim().length < 4) {
      setBError('Please enter the Transaction / Reference ID for your uploaded receipt.');
      return;
    }

    setBSubmitting(true);
    setBUploadProgress(0);
    try {
      const res = await submitPublicServiceBooking({
        shopId: provider.shopId,
        providerName: provider.businessName,
        providerSlug: provider.slug,
        source: 'provider_storefront',
        serviceId: bookingService?.id,
        serviceTitle: bookingService?.title || `${provider.primaryCategoryName} Service`,
        categoryId: bookingService?.categoryId || provider.primaryCategoryId,
        categoryName: bookingService?.categoryName || provider.primaryCategoryName,
        customerName: bName.trim(),
        customerPhone: bPhone.trim(),
        customerWhatsapp: bPhone.trim(),
        province: provider.province,
        city: provider.city,
        area: bArea.trim() || provider.city,
        address: bAddress.trim(),
        coordinates: bCoords,
        preferredDate: bDate,
        preferredTime: bTime,
        durationMinutes: bookingService?.durationMinutes || 60,
        problemDescription: bDesc.trim(),
        homeVisitRequired: bHomeVisit,
        estimatedPrice: bookingService?.price || 0,
        paymentMethod: bMethod,
        transactionRef: bMethod !== 'cash' ? bTxRef.trim() : undefined,
        manualProofFile: bMethod !== 'cash' ? bProofFile : null,
        problemPhotoFile: bProblemFile,
        onUploadProgress: setBUploadProgress,
      });
      setBookingSuccess({
        bookingId: res.bookingId,
        bookingNumber: res.bookingNumber,
        trackingToken: res.trackingToken,
      });
    } catch (err: any) {
      setBError(err?.message || 'Could not submit booking. Please try again.');
    } finally {
      setBSubmitting(false);
    }
  };

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provider) return;
    setQError(null);
    if (!qName.trim() || !isValidPakistanMobile(qPhone) || !qTitle.trim() || !qDesc.trim()) {
      setQError('Please fill name, valid Pakistani mobile number, service needed, and details.');
      return;
    }
    setQSubmitting(true);
    try {
      const res = await submitPublicQuotationRequest({
        shopId: provider.shopId,
        customerName: qName.trim(),
        customerPhone: qPhone.trim(),
        customerWhatsapp: qPhone.trim(),
        serviceTitle: qTitle.trim(),
        city: provider.city,
        area: qArea.trim() || provider.area || provider.city,
        address: qAddress.trim() || undefined,
        problemDescription: qDesc.trim(),
      });
      setQSuccess(res.quotationNumber);
    } catch (err: any) {
      setQError(err?.message || 'Could not submit quotation request.');
    } finally {
      setQSubmitting(false);
    }
  };

  const handleQuoteDecision = async (decision: 'accepted' | 'rejected') => {
    if (!provider || !trackTokenInput) return;
    setTrackError(null);
    setActionMsg(null);
    try {
      await respondToQuotationByCustomer({
        shopId: provider.shopId,
        trackingToken: trackTokenInput,
        decision,
      });
      setActionMsg(
        decision === 'accepted'
          ? 'Quotation accepted! The provider has been notified.'
          : 'Quotation rejected. The provider has been notified.'
      );
      await handleLookupTracking(trackTokenInput);
    } catch (err: any) {
      setTrackError(err?.message || 'Could not update quotation response.');
    }
  };

  const handleResubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provider || !resubmitFile || !trackTokenInput) return;
    setResubmitBusy(true);
    setTrackError(null);
    setActionMsg(null);
    try {
      await resubmitCustomerManualPaymentProof({
        shopId: provider.shopId,
        trackingToken: trackTokenInput,
        method: resubmitMethod,
        transactionRef: resubmitRef,
        file: resubmitFile,
      });
      setResubmitFile(null);
      setResubmitRef('');
      setActionMsg('Replacement payment proof uploaded and queued for verification.');
      await handleLookupTracking(trackTokenInput);
    } catch (err: any) {
      setTrackError(err?.message || 'Could not upload replacement payment proof.');
    } finally {
      setResubmitBusy(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provider || !trackTokenInput) return;
    setReviewBusy(true);
    setTrackError(null);
    setActionMsg(null);
    try {
      await submitVerifiedServiceReview({
        shopId: provider.shopId,
        trackingToken: trackTokenInput,
        customerName: reviewName.trim() || 'Verified Customer',
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviewComment('');
      setActionMsg('Thank you! Your verified review has been published.');
      await handleLookupTracking(trackTokenInput);
      const latestRevs = await listProviderReviews(provider.shopId, false).catch(() => []);
      setReviews(latestRevs);
    } catch (err: any) {
      setTrackError(err?.message || 'Could not submit verified review.');
    } finally {
      setReviewBusy(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provider || !reportTarget) return;
    setRepBusy(true);
    try {
      await submitMarketplaceReport({
        targetType: reportTarget.type,
        targetId: reportTarget.id,
        shopId: provider.shopId,
        targetName: reportTarget.name,
        reason: repReason,
        reporterName: repName || undefined,
        reporterContact: repContact || undefined,
      });
      setRepDone(true);
    } catch (err: any) {
      setTrackError(err?.message || 'Could not submit report.');
    } finally {
      setRepBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 text-slate-600">
        <Loader2 className="h-7 w-7 animate-spin text-teal-700" />
        <p className="mt-3 text-sm">Loading provider profile...</p>
      </div>
    );
  }

  if (notFoundError || !provider) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <Wrench className="mx-auto h-10 w-10 text-slate-400" />
          <h1 className="mt-4 text-lg font-bold text-slate-900">Provider Not Available</h1>
          <p className="mt-2 text-sm text-slate-600">{notFoundError}</p>
          <Link
            to="/services"
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            <ArrowLeft className="h-4 w-4" /> Browse All Services
          </Link>
        </div>
      </div>
    );
  }

  const primaryColor = provider.branding?.primaryColor || '#0f766e';
  const waUrl = buildProviderWhatsAppUrl(
    provider.whatsappNumber || provider.publicPhone,
    `Assalam-o-Alaikum ${provider.businessName}, I found your profile on SB Khush Services and would like to inquire about your services.`
  );
  const highlightedService = serviceId ? services.find((s) => s.id === serviceId) : undefined;
  const trackingUrl =
    bookingSuccess && bookingSuccess.trackingToken
      ? buildServiceTrackingUrl(provider.slug, bookingSuccess.bookingId, bookingSuccess.trackingToken)
      : '';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/services"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-teal-700"
            >
              <ArrowLeft className="h-4 w-4" /> Marketplace
            </Link>
            <span className="h-4 w-px bg-slate-200" />
            <BrandLogo className="h-6 w-auto" />
          </div>
          <div className="flex items-center gap-2">
            <Link
              to={`/service-provider/${encodeURIComponent(provider.slug)}/track`}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Track Booking
            </Link>
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100"
              title="Share QR Code"
            >
              <QrCode className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Cover */}
      <section className="border-b border-slate-200 bg-white">
        <div
          className="relative h-44 w-full overflow-hidden sm:h-56"
          style={{
            background: `linear-gradient(135deg, ${primaryColor} 0%, #0f172a 100%)`,
          }}
        >
          {provider.coverUrl && (
            <img
              src={provider.coverUrl}
              alt={provider.businessName}
              className="h-full w-full object-cover opacity-80"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 to-transparent" />
        </div>

        <div className="mx-auto max-w-6xl px-4 pb-6 sm:px-6">
          <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-lg">
                {provider.logoUrl ? (
                  <img
                    src={provider.logoUrl}
                    alt={`${provider.businessName} logo`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div
                    className="flex h-full w-full items-center justify-center text-3xl font-bold text-white"
                    style={{ backgroundColor: primaryColor }}
                  >
                    {provider.businessName.slice(0, 1).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                    {provider.businessName}
                  </h1>
                  {provider.verificationStatus === 'approved' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
                      <BadgeCheck className="h-3.5 w-3.5 text-teal-600" /> Verified
                    </span>
                  )}
                  {provider.emergencyAvailable && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                      <Zap className="h-3.5 w-3.5" /> Urgent Service
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-sm font-semibold text-teal-700">
                  {provider.primaryCategoryName}
                  {provider.categoryNames?.length > 1 &&
                    ` · +${provider.categoryNames.length - 1} more`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => openBookModal(highlightedService || services[0] || null)}
                style={{ backgroundColor: primaryColor }}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95"
              >
                <Calendar className="h-4 w-4" />
                Book Service
              </button>
              <button
                type="button"
                onClick={() => openQuoteModal(highlightedService || null)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <FileText className="h-4 w-4" />
                Request Quote
              </button>
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 font-medium text-amber-800">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {provider.ratingCount > 0
                ? `${provider.ratingAvg.toFixed(1)} (${provider.ratingCount} verified review${provider.ratingCount === 1 ? '' : 's'})`
                : 'No reviews yet'}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4 text-slate-400" />
              {provider.area ? `${provider.area}, ` : ''}
              {provider.city}, {provider.province}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4 text-slate-400" />
              {provider.workingHours} ({provider.workingDays?.join(', ')})
            </span>
            <span className="inline-flex items-center gap-1 capitalize">
              <Building2 className="h-4 w-4 text-slate-400" />
              {provider.businessEntityType}
              {provider.yearsExperience > 0 ? ` · ${provider.yearsExperience} yrs exp` : ''}
            </span>
            {provider.publicPhone && (
              <a
                href={`tel:${provider.publicPhone}`}
                className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline"
              >
                <Phone className="h-4 w-4" />
                {provider.publicPhone}
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {resolvedMode === 'track' ? (
          <div className="mx-auto max-w-2xl space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Track Your Service Booking</h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Enter your private tracking token to view live job progress, approve quotations, resubmit payment proof, or leave a verified review.
                  </p>
                </div>
                <Link
                  to={`/service-provider/${encodeURIComponent(provider.slug)}`}
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  Back to Profile
                </Link>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleLookupTracking();
                }}
                className="mt-4 flex gap-2"
              >
                <input
                  type="text"
                  value={trackTokenInput}
                  onChange={(e) => setTrackTokenInput(e.target.value)}
                  placeholder="Paste private booking tracking token..."
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
                />
                <button
                  type="submit"
                  disabled={trackLoading}
                  className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {trackLoading ? 'Checking...' : 'Track'}
                </button>
              </form>
              {trackError && (
                <div className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {trackError}
                </div>
              )}
              {actionMsg && (
                <div className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                  {actionMsg}
                </div>
              )}
            </div>

            {tracking && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium text-slate-500">
                        Booking Reference
                      </div>
                      <div className="text-xl font-bold text-slate-900">
                        {tracking.bookingNumber}
                      </div>
                      <p className="mt-1 text-sm text-slate-700">{tracking.serviceTitle}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 ring-1 ring-teal-200">
                        {SERVICE_BOOKING_STATUS_LABELS[tracking.status]}
                      </span>
                      <span className="rounded-full bg-slate-100 px-3 py-0.5 text-[11px] font-semibold text-slate-700">
                        Payment: {SERVICE_PAYMENT_STATUS_LABELS[tracking.paymentStatus]}
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-4">
                    <div>
                      <div className="text-slate-500">Preferred Slot</div>
                      <div className="mt-0.5 font-semibold">
                        {tracking.preferredDate} · {tracking.preferredTime}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Area</div>
                      <div className="mt-0.5 font-semibold">
                        {tracking.area}, {tracking.city}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Amount</div>
                      <div className="mt-0.5 font-semibold">
                        Rs. {(tracking.finalAmount || tracking.estimatedPrice).toLocaleString('en-PK')}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Technician</div>
                      <div className="mt-0.5 font-semibold">
                        {tracking.assignedTechnicianName || 'Pending assignment'}
                      </div>
                    </div>
                  </div>
                  {tracking.cancellationReason && (
                    <div className="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
                      Reason: {tracking.cancellationReason}
                    </div>
                  )}
                </div>

                {/* Quotation Card */}
                {tracking.quotation && (
                  <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900">
                        Quotation {tracking.quotation.quotationNumber}
                      </h3>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-sky-800 ring-1 ring-sky-200">
                        {SERVICE_QUOTATION_STATUS_LABELS[tracking.quotation.status]}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      <div>Base: Rs. {tracking.quotation.estimatedPrice.toLocaleString('en-PK')}</div>
                      <div>Labor: Rs. {tracking.quotation.laborCharges.toLocaleString('en-PK')}</div>
                      <div>Material: Rs. {tracking.quotation.materialCharges.toLocaleString('en-PK')}</div>
                      <div>Extra: Rs. {tracking.quotation.additionalCharges.toLocaleString('en-PK')}</div>
                    </div>
                    <div className="mt-2 text-base font-bold text-slate-900">
                      Total: Rs. {tracking.quotation.totalAmount.toLocaleString('en-PK')}
                    </div>
                    {tracking.quotation.notes && (
                      <p className="mt-1 text-xs text-slate-600">{tracking.quotation.notes}</p>
                    )}
                    {tracking.quotation.status === 'sent' && (
                      <div className="mt-4 flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleQuoteDecision('accepted')}
                          className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
                        >
                          Accept Quotation
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuoteDecision('rejected')}
                          className="rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Rejected manual payment resubmission */}
                {tracking.paymentStatus === 'rejected' && (
                  <form
                    onSubmit={handleResubmitProof}
                    className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5"
                  >
                    <h3 className="text-sm font-bold text-amber-900">
                      Payment Proof Rejected — Upload Replacement
                    </h3>
                    {tracking.paymentRejectionReason && (
                      <p className="mt-1 text-xs text-amber-800">
                        Reason: {tracking.paymentRejectionReason}
                      </p>
                    )}
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <select
                        value={resubmitMethod}
                        onChange={(e) =>
                          setResubmitMethod(e.target.value as Exclude<ServicePaymentMethod, 'cash'>)
                        }
                        className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs"
                      >
                        {(paymentOptions.accounts.length > 0
                          ? paymentOptions.accounts
                          : [{ method: 'jazzcash' as const, label: 'JazzCash' }]
                        ).map((a) => (
                          <option key={a.method} value={a.method}>
                            {a.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        value={resubmitRef}
                        onChange={(e) => setResubmitRef(e.target.value)}
                        placeholder="New Transaction ID"
                        className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf"
                      required
                      onChange={(e) => setResubmitFile(e.target.files?.[0] || null)}
                      className="mt-3 block w-full text-xs text-slate-700"
                    />
                    <button
                      type="submit"
                      disabled={resubmitBusy}
                      className="mt-3 rounded-lg bg-amber-700 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-60"
                    >
                      {resubmitBusy ? 'Uploading...' : 'Submit Replacement Proof'}
                    </button>
                  </form>
                )}

                {/* Post-completion Verified Review */}
                {tracking.status === 'completed' && !tracking.reviewSubmitted && (
                  <form
                    onSubmit={handleSubmitReview}
                    className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm"
                  >
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      Leave a Verified Review
                    </h3>
                    <div className="mt-3 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setReviewRating(n)}
                          className="p-0.5"
                        >
                          <Star
                            className={`h-6 w-6 ${
                              n <= reviewRating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={reviewName}
                      onChange={(e) => setReviewName(e.target.value)}
                      placeholder="Your name (shown publicly)"
                      className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                    <textarea
                      rows={3}
                      required
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share how the work quality, punctuality, and pricing went..."
                      className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={reviewBusy}
                      className="mt-3 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
                    >
                      {reviewBusy ? 'Submitting...' : 'Publish Verified Review'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Services & Reviews */}
            <div className="space-y-8 lg:col-span-8">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900">About {provider.businessName}</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {provider.description}
                </p>
                {provider.categoryNames?.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {provider.categoryNames.map((name) => (
                      <span
                        key={name}
                        className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Services Offered ({services.length})
                </h2>
                {services.length === 0 ? (
                  <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
                    This provider has not listed individual packages yet. You can still send a direct booking or quotation request.
                  </div>
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {services.map((svc) => (
                      <div
                        key={svc.id}
                        className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm ${
                          highlightedService?.id === svc.id
                            ? 'border-teal-600 ring-2 ring-teal-600/20'
                            : 'border-slate-200'
                        }`}
                      >
                        {svc.images?.[0] && (
                          <img
                            src={svc.images[0]}
                            alt={svc.title}
                            loading="lazy"
                            decoding="async"
                            className="h-36 w-full object-cover"
                          />
                        )}
                        <div className="flex flex-1 flex-col p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-bold text-slate-900">{svc.title}</h3>
                              <p className="text-[11px] font-medium text-teal-700">
                                {svc.categoryName}
                              </p>
                            </div>
                            {svc.emergencyAvailable && (
                              <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                                Urgent
                              </span>
                            )}
                          </div>
                          <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                            {svc.description}
                          </p>
                          <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" /> ~{svc.durationMinutes} min
                            </span>
                            <span>{svc.availableDays?.slice(0, 3).join(', ')}</span>
                          </div>
                          <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3">
                            <span className="text-sm font-bold text-slate-900">
                              {formatServicePriceDisplay(svc.pricingType, svc.price)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                svc.pricingType === 'quotation'
                                  ? openQuoteModal(svc)
                                  : openBookModal(svc)
                              }
                              style={{ backgroundColor: primaryColor }}
                              className="rounded-lg px-3 py-1.5 text-xs font-bold text-white hover:opacity-90"
                            >
                              {svc.pricingType === 'quotation' ? 'Get Quote' : 'Book'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Verified Reviews */}
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Verified Customer Reviews ({reviews.length})
                </h2>
                {reviews.length === 0 ? (
                  <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                    No verified reviews yet. Reviews can only be submitted after a completed booking.
                  </div>
                ) : (
                  <div className="mt-3 space-y-3">
                    {reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900">
                                {rev.customerName}
                              </span>
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                <ShieldCheck className="h-3 w-3" /> Verified Job
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              {rev.serviceTitle} · {rev.createdAt.slice(0, 10)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-700">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              {rev.rating}.0
                            </span>
                            <button
                              type="button"
                              onClick={() => openReport('review', rev.id, rev.customerName)}
                              className="ml-1 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                              title="Report review"
                            >
                              <Flag className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="mt-2.5 text-sm text-slate-700">{rev.comment}</p>
                        {rev.providerResponse && (
                          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                            <span className="font-bold text-slate-800">Provider reply:</span>{' '}
                            <span className="text-slate-700">{rev.providerResponse}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Sidebar */}
            <aside className="space-y-4 lg:col-span-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900">Service Coverage Areas</h3>
                {provider.coverageAreas?.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {provider.coverageAreas.map((a) => (
                      <span
                        key={a.id}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-slate-700"
                      >
                        <MapPin className="h-3 w-3 text-teal-600" />
                        {a.label || `${a.area || ''} ${a.city}`.trim()}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-600">
                    {provider.area ? `${provider.area}, ` : ''}
                    {provider.city}, {provider.province}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900">Accepted Payment Methods</h3>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                  {paymentOptions.cashEnabled && (
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Cash on completion
                    </li>
                  )}
                  {paymentOptions.accounts.map((acc) => (
                    <li key={acc.method} className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> {acc.label} (Manual Transfer)
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => openReport('provider', provider.id, provider.businessName)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-rose-600"
              >
                <Flag className="h-3.5 w-3.5" /> Report Provider
              </button>
            </aside>
          </div>
        )}
      </main>

      {/* Booking Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {bookingSuccess ? 'Booking Confirmed!' : 'Book Service'}
                </h2>
                <p className="text-xs text-slate-600">
                  {bookingService?.title || `${provider.primaryCategoryName} Service`} ·{' '}
                  {provider.businessName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBookingModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {bookingSuccess ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    Request submitted — Ref: {bookingSuccess.bookingNumber}
                  </div>
                  <p className="mt-1 text-xs text-emerald-800">
                    Save your private tracking link to check status updates, approve quotations, or leave a verified review once completed.
                  </p>
                </div>
                {trackingUrl && (
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Private Tracking Link
                    </div>
                    <div className="break-all rounded bg-white p-2 text-xs text-slate-800 ring-1 ring-slate-200">
                      {trackingUrl}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => copyText(trackingUrl, 'track')}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {copiedKey === 'track' ? 'Copied!' : 'Copy Link'}
                      </button>
                      <Link
                        to={`/service-provider/${encodeURIComponent(provider.slug)}/track?bookingId=${encodeURIComponent(bookingSuccess.bookingId)}&token=${encodeURIComponent(bookingSuccess.trackingToken)}`}
                        onClick={() => setShowBookingModal(false)}
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Open Tracking Page
                      </Link>
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setShowBookingModal(false)}
                  className="w-full rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-800"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitBooking} className="mt-4 space-y-3.5">
                {bError && (
                  <div className="flex items-start gap-2 rounded-lg bg-rose-50 p-3 text-xs font-medium text-rose-700">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    {bError}
                  </div>
                )}

                {services.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Service</label>
                    <select
                      value={bookingService?.id || ''}
                      onChange={(e) =>
                        setBookingService(services.find((s) => s.id === e.target.value) || null)
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title} ({formatServicePriceDisplay(s.pricingType, s.price)})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={bName}
                      onChange={(e) => setBName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Mobile / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="03001234567"
                      value={bPhone}
                      onChange={(e) => setBPhone(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Area / Sector *</label>
                    <input
                      type="text"
                      required
                      value={bArea}
                      onChange={(e) => setBArea(e.target.value)}
                      placeholder="e.g. DHA Phase 5"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Preferred Date &amp; Time *
                    </label>
                    <div className="mt-1 flex gap-2">
                      <input
                        type="date"
                        required
                        value={bDate}
                        onChange={(e) => setBDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs"
                      />
                      <input
                        type="time"
                        required
                        value={bTime}
                        onChange={(e) => setBTime(e.target.value)}
                        className="w-28 rounded-lg border border-slate-300 px-2 py-2 text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      Full Address *
                    </label>
                    <button
                      type="button"
                      onClick={handleGeoPin}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
                    >
                      <Navigation className="h-3 w-3" />
                      {bCoords ? 'Location Pinned' : 'Pin GPS (optional)'}
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={bAddress}
                    onChange={(e) => setBAddress(e.target.value)}
                    placeholder="House / Flat #, Street, Block..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Problem Description *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={bDesc}
                    onChange={(e) => setBDesc(e.target.value)}
                    placeholder="Describe what needs repair, installation, or inspection..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <label className="flex items-center gap-2 font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={bHomeVisit}
                      onChange={(e) => setBHomeVisit(e.target.checked)}
                    />
                    Home / on-site visit required
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-teal-700 hover:underline">
                    <Upload className="h-3.5 w-3.5" />
                    {bProblemFile ? bProblemFile.name.slice(0, 22) : 'Add Problem Photo (optional)'}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png"
                      className="hidden"
                      onChange={(e) => setBProblemFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>

                {/* Payment Method */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <label className="block text-xs font-bold text-slate-800">Payment Method</label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {paymentOptions.cashEnabled && (
                      <button
                        type="button"
                        onClick={() => setBMethod('cash')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          bMethod === 'cash'
                            ? 'bg-teal-700 text-white'
                            : 'bg-white text-slate-700 ring-1 ring-slate-200'
                        }`}
                      >
                        Cash on Completion
                      </button>
                    )}
                    {paymentOptions.accounts.map((acc) => (
                      <button
                        key={acc.method}
                        type="button"
                        onClick={() => setBMethod(acc.method)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          bMethod === acc.method
                            ? 'bg-teal-700 text-white'
                            : 'bg-white text-slate-700 ring-1 ring-slate-200'
                        }`}
                      >
                        {acc.label}
                      </button>
                    ))}
                  </div>

                  {bMethod !== 'cash' && selectedManualAccount && (
                    <div className="mt-3 space-y-2 rounded-lg border border-teal-200 bg-white p-3 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-slate-900">
                            {SERVICE_PAYMENT_METHOD_LABELS[selectedManualAccount.method]}
                            {selectedManualAccount.bankName
                              ? ` · ${selectedManualAccount.bankName}`
                              : ''}
                          </div>
                          <div>Title: {selectedManualAccount.accountTitle}</div>
                          <div>Account: {selectedManualAccount.accountNumber}</div>
                          {selectedManualAccount.iban && <div>IBAN: {selectedManualAccount.iban}</div>}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              `${selectedManualAccount.accountTitle} | ${selectedManualAccount.accountNumber}${selectedManualAccount.iban ? ` | ${selectedManualAccount.iban}` : ''}`,
                              'acc'
                            )
                          }
                          className="shrink-0 rounded bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          {copiedKey === 'acc' ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                      {selectedManualAccount.instructions && (
                        <p className="text-[11px] text-slate-600">
                          {selectedManualAccount.instructions}
                        </p>
                      )}
                      <p className="text-[11px] font-medium text-amber-800">
                        Manual transfers remain &quot;Pending Verification&quot; until the provider verifies your receipt.
                      </p>
                      <input
                        type="text"
                        value={bTxRef}
                        onChange={(e) => setBTxRef(e.target.value)}
                        placeholder="Transaction / Reference ID (optional now, required with receipt)"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                      <label className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-teal-300 bg-teal-50/40 px-3 py-2 text-xs text-teal-800">
                        <span>
                          {bProofFile
                            ? `Receipt: ${bProofFile.name}`
                            : 'Upload Transfer Screenshot / PDF (JPG, PNG, PDF)'}
                        </span>
                        <Upload className="h-4 w-4" />
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.pdf"
                          className="hidden"
                          onChange={(e) => setBProofFile(e.target.files?.[0] || null)}
                        />
                      </label>
                      {bUploadProgress > 0 && bUploadProgress < 100 && (
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full bg-teal-600 transition-all"
                            style={{ width: `${bUploadProgress}%` }}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={bSubmitting}
                  style={{ backgroundColor: primaryColor }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
                >
                  {bSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {bSubmitting ? 'Submitting Booking...' : 'Confirm Booking Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Quotation Modal */}
      {showQuoteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <h2 className="text-lg font-bold text-slate-900">Request a Quotation</h2>
              <button
                type="button"
                onClick={() => setShowQuoteModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {qSuccess ? (
              <div className="mt-4 space-y-4">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <p className="font-bold">Quotation Request Sent ({qSuccess})</p>
                  <p className="mt-1 text-xs">
                    {provider.businessName} will review your request and contact you with an itemized estimate.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQuoteModal(false)}
                  className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitQuote} className="mt-4 space-y-3">
                {qError && (
                  <div className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{qError}</div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    value={qName}
                    onChange={(e) => setQName(e.target.value)}
                    placeholder="Your Name *"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    value={qPhone}
                    onChange={(e) => setQPhone(e.target.value)}
                    placeholder="03001234567 *"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <input
                  required
                  value={qTitle}
                  onChange={(e) => setQTitle(e.target.value)}
                  placeholder="Service needed (e.g. 5KW Solar Setup) *"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    value={qArea}
                    onChange={(e) => setQArea(e.target.value)}
                    placeholder="Area / Sector"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    value={qAddress}
                    onChange={(e) => setQAddress(e.target.value)}
                    placeholder="Address (optional)"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <textarea
                  required
                  rows={3}
                  value={qDesc}
                  onChange={(e) => setQDesc(e.target.value)}
                  placeholder="Share job size, room count, material requirements, or timeline *"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={qSubmitting}
                  className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {qSubmitting ? 'Sending...' : 'Send Quotation Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* QR Share Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-xs rounded-2xl bg-white p-6 text-center shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Share Profile QR</h3>
              <button type="button" onClick={() => setShowQrModal(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            {qrDataUrl && (
              <img
                src={qrDataUrl}
                alt="Provider QR Code"
                className="mx-auto mt-4 h-48 w-48 rounded-xl border border-slate-200 p-2"
              />
            )}
            <p className="mt-2 break-all text-[11px] text-slate-500">
              {buildServiceProviderPublicUrl(provider.slug)}
            </p>
            <button
              type="button"
              onClick={() => copyText(buildServiceProviderPublicUrl(provider.slug), 'prof')}
              className="mt-3 w-full rounded-lg bg-teal-700 py-2 text-xs font-bold text-white"
            >
              {copiedKey === 'prof' ? 'Link Copied!' : 'Copy Profile Link'}
            </button>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Report {reportTarget.type}: {reportTarget.name}
              </h3>
              <button type="button" onClick={() => setShowReportModal(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            {repDone ? (
              <div className="mt-4 space-y-3 text-sm text-emerald-800">
                <p>Report submitted to SB Khush moderation team. Thank you.</p>
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="w-full rounded-lg bg-slate-900 py-2 text-xs font-bold text-white"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitReport} className="mt-4 space-y-3">
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={repReason}
                  onChange={(e) => setRepReason(e.target.value)}
                  placeholder="Please describe the issue (spam, misleading pricing, fraud, abusive content)..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={repName}
                    onChange={(e) => setRepName(e.target.value)}
                    placeholder="Your name (optional)"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    value={repContact}
                    onChange={(e) => setRepContact(e.target.value)}
                    placeholder="Phone / Email (optional)"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={repBusy}
                  className="w-full rounded-lg bg-rose-600 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {repBusy ? 'Submitting...' : 'Submit Report'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ServiceProviderStorefrontPage;
