import React, { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  CalendarCheck,
  Car,
  CheckCircle2,
  Clock,
  Dumbbell,
  Fuel,
  Gauge,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Scissors,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Wrench,
} from 'lucide-react';
import { useTenant } from '../context/TenantContext';
import { getIndustryGroup, getIndustryMeta } from '../config/industryConfig';
import { getServiceProfileTitle } from '../config/directoryCategories';
import { getStorefrontTheme, resolveThemeColors } from '../config/storefrontThemes';
import { getAccessibleContrastText } from '../utils/storefrontHero';
import {
  formatWhatsAppReminderUrl,
  getPublicOfferings,
} from '../services/industryCommonService';
import {
  filterPublicVehicles,
  getPublicDealerVehicles,
  submitPublicDealerInquiry,
} from '../services/carDealerService';
import {
  CLINIC_ADMIN_DISCLAIMER,
  submitPublicClinicAppointment,
} from '../services/clinicService';
import { submitPublicCarWashBooking } from '../services/carwashService';
import { submitPublicGymInquiry } from '../services/gymService';
import { submitPublicBarberAppointment } from '../services/barberService';
import { submitPublicServiceBooking } from '../services/serviceRepairService';
import {
  CarWashJobCard,
  DealerInquiry,
  DealerPublicVehicle,
  PublicOfferingItem,
} from '../types';
import { formatPKR } from '../data/seedData';
import { SafeImage } from '../components/common/SafeImage';

export const IndustryPublicPage: React.FC = () => {
  const { shopId, shop, settings } = useTenant();
  const businessType = shop?.businessType || 'general_store';
  const industryGroup = getIndustryGroup(businessType);
  const meta = getIndustryMeta(businessType);
  const theme = getStorefrontTheme(businessType);
  const { primaryColor: brandColor, accentColor } = resolveThemeColors(theme, settings);
  const brandContrast = getAccessibleContrastText(brandColor);

  const [offerings, setOfferings] = useState<PublicOfferingItem[]>([]);
  const [vehicles, setVehicles] = useState<DealerPublicVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Car Dealer public catalog filters
  const [search, setSearch] = useState('');
  const [makeFilter, setMakeFilter] = useState('all');
  const [maxPrice, setMaxPrice] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState<DealerPublicVehicle | null>(null);

  // Shared public request fields
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');

  // Clinic fields
  const [selectedDoctorOfferingId, setSelectedDoctorOfferingId] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [timeSlot, setTimeSlot] = useState('6:00 PM');

  // Car Wash fields
  const [selectedPackageId, setSelectedPackageId] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleType, setVehicleType] = useState<CarWashJobCard['vehicleType']>('Sedan');

  // Gym fields
  const [selectedPlanName, setSelectedPlanName] = useState('');

  // Barber fields
  const [selectedBarberServiceId, setSelectedBarberServiceId] = useState('');
  const [selectedBarberStaffId, setSelectedBarberStaffId] = useState('');

  // Service & Repair fields
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [serviceDeviceName, setServiceDeviceName] = useState('');

  // Dealer inquiry type
  const [inquiryType, setInquiryType] =
    useState<DealerInquiry['inquiryType']>('test_drive');
  const [preferredDate, setPreferredDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  useEffect(() => {
    if (!shopId) return;
    setLoading(true);
    const loadPublic = async () => {
      try {
        if (industryGroup === 'car_dealer') {
          const list = await getPublicDealerVehicles(shopId);
          setVehicles(list);
          if (list.length > 0) setSelectedVehicle(list[0]);
        } else {
          const list = await getPublicOfferings(shopId);
          const active = list.filter((o) => o.isActive);
          setOfferings(active);
          if (active.length > 0) {
            setSelectedDoctorOfferingId(active[0].id);
            setSelectedPackageId(active[0].id);
            setSelectedPlanName(active[0].title);
            setSelectedServiceId(active[0].id);
            const firstSvc = active.find((o) => o.category === 'barber_service') || active[0];
            setSelectedBarberServiceId(firstSvc.id);
          }
        }
      } finally {
        setLoading(false);
      }
    };
    loadPublic();
  }, [shopId, industryGroup]);

  const makes = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.make).filter(Boolean))).sort(),
    [vehicles]
  );

  const filteredVehicles = useMemo(
    () =>
      filterPublicVehicles(vehicles, {
        search,
        make: makeFilter,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
      }),
    [vehicles, search, makeFilter, maxPrice]
  );

  const handlePublicSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId) return;
    setSubmitting(true);
    setSubmittedNotice(null);
    setSubmitError(null);
    try {
      if (industryGroup === 'clinic') {
        const docItem = offerings.find((o) => o.id === selectedDoctorOfferingId);
        const apptId = await submitPublicClinicAppointment(shopId, {
          patientName: customerName,
          patientPhone: customerPhone,
          doctorId: docItem?.id,
          doctorName: docItem?.title || 'Duty Doctor',
          appointmentDate,
          timeSlot,
          consultationFee: docItem?.price || 0,
          visitReason: notes,
        });
        setSubmittedNotice(
          `Appointment request (${apptId}) submitted. Clinic reception will confirm your slot on ${customerPhone}.`
        );
      } else if (industryGroup === 'carwash') {
        const pkg = offerings.find((o) => o.id === selectedPackageId);
        const jobId = await submitPublicCarWashBooking(shopId, {
          customerName,
          customerPhone,
          plateNumber,
          vehicleModel: vehicleModel || 'Vehicle',
          vehicleType,
          packageId: pkg?.id || 'standard',
          packageName: pkg?.title || 'Car Wash Service',
          price: pkg?.price || 0,
          scheduledDate: preferredDate,
          scheduledTime: timeSlot,
          notes,
        });
        setSubmittedNotice(
          `Car wash slot booked (${jobId}). Bring ${plateNumber.toUpperCase()} at ${timeSlot} on ${preferredDate}.`
        );
      } else if (industryGroup === 'car_dealer') {
        const targetVeh = selectedVehicle || filteredVehicles[0];
        const inqId = await submitPublicDealerInquiry(shopId, {
          vehicleId: targetVeh?.id || 'general',
          vehicleTitle: targetVeh?.title || 'Showroom Vehicle Inquiry',
          customerName,
          customerPhone,
          inquiryType,
          preferredDate,
          message: notes,
        });
        setSubmittedNotice(
          `Showroom inquiry (${inqId}) sent! A representative will call you on ${customerPhone}.`
        );
      } else if (industryGroup === 'gym') {
        await submitPublicGymInquiry(shopId, {
          customerName,
          customerPhone,
          planName: selectedPlanName || 'Membership Trial',
          message: notes,
        });
        setSubmittedNotice(
          `Membership inquiry received! Our gym desk will contact you on ${customerPhone}.`
        );
      } else if (industryGroup === 'barber') {
        const svcItem = barberServiceOfferings.find((o) => o.id === selectedBarberServiceId);
        const barberItem = barberStaffOfferings.find((o) => o.id === selectedBarberStaffId);
        const apptId = await submitPublicBarberAppointment(shopId, {
          customerName,
          customerPhone,
          serviceId: svcItem?.id,
          serviceName: svcItem?.title || 'Haircut & Grooming',
          serviceFee: svcItem?.price || 0,
          barberId: barberItem?.id,
          barberName: barberItem?.title,
          appointmentDate,
          timeSlot,
          notes,
        });
        setSubmittedNotice(
          `Chair appointment (${apptId}) booked for ${appointmentDate} at ${timeSlot}! Salon desk will confirm on ${customerPhone}.`
        );
      } else if (industryGroup === 'service_provider') {
        const svcItem = offerings.find((o) => o.id === selectedServiceId);
        const bookingId = await submitPublicServiceBooking(shopId, {
          customerName,
          customerPhone,
          serviceId: svcItem?.id,
          serviceName: svcItem?.title || 'Service / Repair Request',
          itemOrDevice: serviceDeviceName,
          preferredDate,
          preferredTime: timeSlot,
          notes,
        });
        setSubmittedNotice(
          `Service request (${bookingId}) submitted! Our technician desk will contact you on ${customerPhone}.`
        );
      }
      setCustomerName('');
      setCustomerPhone('');
      setNotes('');
      setPlateNumber('');
      setVehicleModel('');
      setServiceDeviceName('');
    } catch (err: any) {
      setSubmitError(err?.message || 'Could not submit request. Please try WhatsApp instead.');
    } finally {
      setSubmitting(false);
    }
  };

  const contactPhone = shop?.publicContactPhone || settings.contactPhone || '';
  const address = shop?.storefrontAddress || settings.address || '';
  const hours = shop?.businessHours || settings.businessHours || 'Mon–Sat · 9:00 AM – 10:00 PM';
  const waHref = formatWhatsAppReminderUrl(
    settings.whatsappNumber || contactPhone,
    `Assalam-o-Alaikum ${shop?.name || settings.siteName}, I would like more information.`
  );

  const isGym = industryGroup === 'gym';
  const isClinic = industryGroup === 'clinic';
  const isCarWash = industryGroup === 'carwash';
  const isDealer = industryGroup === 'car_dealer';
  const isBarber = industryGroup === 'barber';
  const isService = industryGroup === 'service_provider';
  const isDarkHero = isGym || isDealer || isCarWash || isBarber;
  const isLightHero = !isDarkHero;

  const barberServiceOfferings = offerings.filter((o) => o.category !== 'barber_staff');
  const barberStaffOfferings = offerings.filter((o) => o.category === 'barber_staff');
  const displayOfferings = isBarber ? barberServiceOfferings : offerings;

  const HeroIcon =
    isGym
      ? Dumbbell
      : isClinic
      ? Stethoscope
      : isCarWash
      ? Sparkles
      : isBarber
      ? Scissors
      : isService
      ? Wrench
      : Car;

  const inputClass =
    isGym || isBarber
      ? 'w-full px-3.5 py-2.5 bg-[#141210] border border-stone-700 rounded-xl text-white placeholder-stone-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500'
      : 'w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-slate-400';

  if (industryGroup === 'home_services' && (shop?.slug || shopId)) {
    return <Navigate to={`/service-provider/${shop?.slug || shopId}`} replace />;
  }

  if (loading) {
    return (
      <div className={`py-24 flex justify-center items-center gap-2 text-xs ${theme.mutedTextClass}`}>
        <Loader2 className="w-5 h-5 animate-spin" style={{ color: brandColor }} /> Loading{' '}
        {shop?.name || meta.shortLabel}...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8 text-xs">
      {/* Industry Hero Header Card */}
      <section
        className={`rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 border shadow-sm ${
          isDealer
            ? 'bg-gradient-to-r from-[#111827] via-[#1C1917] to-[#292524] border-stone-800 text-white'
            : isGym
            ? 'bg-gradient-to-br from-[#131A2A] via-[#0F172A] to-[#0B0F19] border-slate-800 text-white'
            : isCarWash
            ? 'bg-gradient-to-r from-[#0F172A] via-[#0C4A6E] to-[#0284C7] border-sky-900 text-white'
            : isBarber
            ? 'bg-gradient-to-br from-[#292524] via-[#1F1C18] to-[#141210] border-stone-800 text-stone-100'
            : `${theme.surfaceClass} ${theme.borderClass}`
        }`}
      >
        <div className="space-y-3 max-w-2xl">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-md font-bold text-[11px] uppercase tracking-wider border"
            style={
              isLightHero
                ? {
                    backgroundColor: `${brandColor}14`,
                    borderColor: `${brandColor}35`,
                    color: brandColor,
                  }
                  : {
                    backgroundColor: `${accentColor}26`,
                    borderColor: `${accentColor}50`,
                    color: isDarkHero ? '#FDE68A' : '#E0F2FE',
                  }
            }
          >
            <HeroIcon className="w-3.5 h-3.5" />{' '}
            {isService ? getServiceProfileTitle(shop?.subcategoryId, businessType) : meta.label}
          </div>

          <h1
            className={`text-2xl sm:text-4xl leading-tight text-balance ${theme.headingFontClass} ${
              isLightHero ? theme.headingTextClass : 'text-white'
            }`}
          >
            {shop?.name || settings.siteName}
          </h1>

          <p
            className={`text-xs sm:text-sm leading-relaxed ${
              isLightHero ? theme.mutedTextClass : 'text-slate-200'
            }`}
          >
            {shop?.seoDescription || settings.seoDescription || meta.description}
          </p>

          <div
            className={`flex flex-wrap gap-4 pt-1 text-[11px] font-medium ${
              isLightHero ? 'text-slate-600' : 'text-slate-300'
            }`}
          >
            {address && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: isLightHero ? brandColor : accentColor }}
                />
                {address}
                {shop?.city ? `, ${shop.city}` : ''}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Clock
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: isLightHero ? brandColor : accentColor }}
              />
              {hours}
            </span>
            {contactPhone && (
              <span className="inline-flex items-center gap-1.5">
                <Phone
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: isLightHero ? brandColor : accentColor }}
                />
                {contactPhone}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          {contactPhone && (
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="px-5 py-3 rounded-xl font-bold inline-flex items-center gap-2 shadow-lg transition hover:brightness-110"
              style={{
                backgroundColor: isBarber ? accentColor : brandColor,
                color: isBarber ? '#141210' : brandContrast,
              }}
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp Desk
            </a>
          )}
        </div>
      </section>

      {/* 4-Item Industry Trust Strip */}
      <section
        className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 p-4 rounded-2xl border ${theme.surfaceClass} ${theme.borderClass}`}
      >
        {theme.trustItems.map((item) => (
          <div key={item.title} className="flex items-start gap-2.5">
            <ShieldCheck
              className="w-4 h-4 shrink-0 mt-0.5"
              style={{ color: isGym || isBarber ? accentColor : brandColor }}
            />
            <div>
              <p className={`font-bold text-xs ${theme.headingTextClass}`}>{item.title}</p>
              <p className={`text-[11px] ${theme.mutedTextClass}`}>{item.subtitle}</p>
            </div>
          </div>
        ))}
      </section>

      {isClinic && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="text-[11px] font-medium">
            {CLINIC_ADMIN_DISCLAIMER} Patient profiles and private visit records are never exposed publicly.
          </p>
        </div>
      )}

      {/* Main Two-Column Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Service Catalog / Dealer Showroom Vehicles */}
        <div className="lg:col-span-7 space-y-4">
          {isDealer ? (
            <div className="space-y-4">
              <div className={`${theme.surfaceClass} border ${theme.borderClass} rounded-2xl p-4 space-y-3`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: brandColor }}
                    >
                      {theme.categoriesEyebrow}
                    </span>
                    <h2 className={`text-base sm:text-lg ${theme.headingFontClass} ${theme.headingTextClass}`}>
                      {theme.categoriesTitle} ({filteredVehicles.length})
                    </h2>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search make, model, city..."
                      className="w-full pl-8 pr-3 py-2 border border-stone-200 rounded-lg bg-white"
                    />
                  </div>
                  <select
                    value={makeFilter}
                    onChange={(e) => setMakeFilter(e.target.value)}
                    className="px-3 py-2 border border-stone-200 rounded-lg bg-white"
                  >
                    <option value="all">All Makes</option>
                    {makes.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="Max Price (PKR)"
                    className="px-3 py-2 border border-stone-200 rounded-lg tabular-nums bg-white"
                  />
                </div>
              </div>

              {filteredVehicles.length === 0 ? (
                <div className={`${theme.surfaceClass} border ${theme.borderClass} rounded-2xl p-10 text-center text-slate-400`}>
                  No showroom vehicles match your filters right now.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredVehicles.map((v) => {
                    const isSelected = selectedVehicle?.id === v.id;
                    return (
                      <div
                        key={v.id}
                        className={`${theme.surfaceClass} border rounded-2xl overflow-hidden transition shadow-xs`}
                        style={
                          isSelected
                            ? { borderColor: brandColor, boxShadow: `0 0 0 1px ${brandColor}` }
                            : undefined
                        }
                      >
                        <div className="h-44 bg-stone-100 border-b border-stone-200 flex items-center justify-center overflow-hidden relative">
                          {v.images && v.images[0] ? (
                            <SafeImage
                              src={v.images[0]}
                              alt={v.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Car className="w-8 h-8 text-stone-400" />
                          )}
                          <span
                            className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-md font-bold text-[10px] uppercase tracking-wider shadow-xs"
                            style={{ backgroundColor: brandColor, color: brandContrast }}
                          >
                            {v.status}
                          </span>
                        </div>
                        <div className="p-4 space-y-2.5">
                          <h3 className={`text-sm font-extrabold ${theme.headingTextClass}`}>{v.title}</h3>
                          <div className="grid grid-cols-2 gap-1.5 text-[11px] text-stone-600 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Gauge className="w-3.5 h-3.5 text-stone-400" />
                              {v.mileageKm.toLocaleString()} km
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Fuel className="w-3.5 h-3.5 text-stone-400" />
                              {v.fuelType} · {v.engineCapacity}
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-500">
                            {v.registrationCity} · {v.transmission}
                          </p>
                          {v.exteriorDetails && (
                            <p className="text-[11px] text-stone-600 line-clamp-2">
                              {v.exteriorDetails}
                            </p>
                          )}
                          <div className="flex items-center justify-between pt-2.5 border-t border-stone-100">
                            <span className="text-sm font-extrabold tabular-nums" style={{ color: brandColor }}>
                              {formatPKR(v.askingPrice)}
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedVehicle(v)}
                              className="px-3 py-1.5 rounded-lg font-bold text-[11px] transition"
                              style={
                                isSelected
                                  ? { backgroundColor: brandColor, color: brandContrast }
                                  : { backgroundColor: '#1C1917', color: '#FFFFFF' }
                              }
                            >
                              {isSelected ? 'Selected' : 'Inquire / Test Drive'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className={`${theme.surfaceClass} border ${theme.borderClass} rounded-2xl p-5 space-y-4`}>
              <div>
                <span
                  className="text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: isGym || isBarber ? accentColor : brandColor }}
                >
                  {theme.categoriesEyebrow}
                </span>
                <h2 className={`text-base sm:text-lg mt-0.5 ${theme.headingFontClass} ${theme.headingTextClass}`}>
                  {theme.categoriesTitle}
                </h2>
              </div>

              {displayOfferings.length === 0 ? (
                <p className={`py-10 text-center ${theme.mutedTextClass}`}>
                  Service catalog is being updated. Contact us on WhatsApp or use the request form.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {displayOfferings.map((o) => {
                    const isSelected =
                      (isGym && selectedPlanName === o.title) ||
                      (isClinic && selectedDoctorOfferingId === o.id) ||
                      (isCarWash && selectedPackageId === o.id) ||
                      (isBarber && selectedBarberServiceId === o.id) ||
                      (isService && selectedServiceId === o.id);

                    return (
                      <button
                        type="button"
                        key={o.id}
                        onClick={() => {
                          if (isGym) setSelectedPlanName(o.title);
                          if (isClinic) setSelectedDoctorOfferingId(o.id);
                          if (isCarWash) setSelectedPackageId(o.id);
                          if (isBarber) setSelectedBarberServiceId(o.id);
                          if (isService) setSelectedServiceId(o.id);
                        }}
                        className={`text-left border rounded-xl p-4 space-y-2 transition ${
                          isGym
                            ? 'bg-[#0B0F19] border-slate-800 hover:border-slate-600'
                            : isBarber
                            ? 'bg-[#141210] border-stone-800 hover:border-stone-600'
                            : 'bg-slate-50/60 border-slate-200 hover:border-slate-300'
                        }`}
                        style={
                          isSelected
                            ? {
                                borderColor: isGym || isBarber ? accentColor : brandColor,
                                boxShadow: `0 0 0 1px ${isGym || isBarber ? accentColor : brandColor}`,
                              }
                            : undefined
                        }
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3
                            className={`text-sm ${
                              isGym || isBarber
                                ? `${theme.headingFontClass} text-white`
                                : `font-extrabold ${theme.headingTextClass}`
                            }`}
                          >
                            {o.title}
                          </h3>
                          <span
                            className="font-extrabold tabular-nums shrink-0"
                            style={{ color: isGym || isBarber ? accentColor : brandColor }}
                          >
                            {formatPKR(o.price)}
                          </span>
                        </div>
                        {o.subtitle && (
                          <p
                            className={`text-[11px] font-semibold ${
                              isGym || isBarber ? 'text-stone-300' : 'text-slate-600'
                            }`}
                          >
                            {o.subtitle}
                            {o.durationLabel ? ` · ${o.durationLabel}` : ''}
                          </p>
                        )}
                        {o.description && (
                          <p className={`text-[11px] leading-relaxed ${theme.mutedTextClass}`}>
                            {o.description}
                          </p>
                        )}
                        <div className="pt-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                          <span style={{ color: isGym || isBarber ? accentColor : brandColor }}>
                            {isSelected ? 'Selected in Form' : 'Click to Select'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {isBarber && barberStaffOfferings.length > 0 && (
                <div className="pt-4 border-t border-stone-800 space-y-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    Master Barbers &amp; Stylists
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {barberStaffOfferings.map((b) => {
                      const picked = selectedBarberStaffId === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSelectedBarberStaffId(picked ? '' : b.id)}
                          className="text-left rounded-xl p-3.5 border bg-[#141210] border-stone-800 hover:border-stone-600 transition"
                          style={
                            picked
                              ? { borderColor: accentColor, boxShadow: `0 0 0 1px ${accentColor}` }
                              : undefined
                          }
                        >
                          <p className="font-bold text-stone-100 text-sm">{b.title}</p>
                          {b.subtitle && (
                            <p className="text-[11px] text-amber-400 font-semibold">{b.subtitle}</p>
                          )}
                          {b.scheduleLabel && (
                            <p className="text-[11px] text-stone-400 mt-1">{b.scheduleLabel}</p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Public Booking / Inquiry Form */}
        <div className={`lg:col-span-5 ${theme.surfaceClass} border ${theme.borderClass} rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm`}>
          <h2 className={`text-base sm:text-lg flex items-center gap-2 ${theme.headingFontClass} ${theme.headingTextClass}`}>
            <CalendarCheck
              className="w-4 h-4 shrink-0"
              style={{ color: isGym || isBarber ? accentColor : brandColor }}
            />
            {isClinic
              ? 'Book Clinic Appointment'
              : isCarWash
              ? 'Book Car Wash Slot'
              : isDealer
              ? 'Vehicle Inquiry & Test Drive'
              : isBarber
              ? 'Book Salon Chair Appointment'
              : isService
              ? 'Book Repair / Service Visit'
              : 'Request Gym Trial / Membership'}
          </h2>

          {submittedNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
              <span>{submittedNotice}</span>
            </div>
          )}

          {submitError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-medium">
              {submitError}
            </div>
          )}

          <form onSubmit={handlePublicSubmit} className="space-y-3">
            {isDealer && selectedVehicle && (
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                <p className="text-[11px] text-stone-500">Selected Vehicle</p>
                <p className="font-extrabold text-stone-900">
                  {selectedVehicle.title} · {formatPKR(selectedVehicle.askingPrice)}
                </p>
              </div>
            )}

            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Your Full Name *"
              className={inputClass}
            />
            <input
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Mobile / WhatsApp Number (03XX-XXXXXXX) *"
              className={inputClass}
            />

            {isClinic && (
              <>
                {offerings.length > 0 && (
                  <select
                    value={selectedDoctorOfferingId}
                    onChange={(e) => setSelectedDoctorOfferingId(e.target.value)}
                    className={inputClass}
                  >
                    {offerings.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.title} — {formatPKR(o.price)}
                      </option>
                    ))}
                  </select>
                )}
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    required
                    type="date"
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className={inputClass}
                  />
                  <input
                    required
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    placeholder="Preferred Time"
                    className={inputClass}
                  />
                </div>
              </>
            )}

            {isCarWash && (
              <>
                {offerings.length > 0 && (
                  <select
                    value={selectedPackageId}
                    onChange={(e) => setSelectedPackageId(e.target.value)}
                    className={inputClass}
                  >
                    {offerings.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.title} — {formatPKR(o.price)}
                      </option>
                    ))}
                  </select>
                )}
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    required
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                    placeholder="Number Plate *"
                    className={`${inputClass} font-mono uppercase`}
                  />
                  <input
                    required
                    value={vehicleModel}
                    onChange={(e) => setVehicleModel(e.target.value)}
                    placeholder="Car Model (e.g. Alto) *"
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={vehicleType}
                    onChange={(e) =>
                      setVehicleType(e.target.value as CarWashJobCard['vehicleType'])
                    }
                    className={inputClass}
                  >
                    <option value="Sedan">Sedan</option>
                    <option value="Hatchback">Hatchback</option>
                    <option value="SUV">SUV</option>
                    <option value="4x4">4x4</option>
                    <option value="Bike">Bike</option>
                  </select>
                  <input
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className={inputClass}
                  />
                  <input
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    placeholder="Time"
                    className={inputClass}
                  />
                </div>
              </>
            )}

            {isDealer && (
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={inquiryType}
                  onChange={(e) =>
                    setInquiryType(e.target.value as DealerInquiry['inquiryType'])
                  }
                  className={inputClass}
                >
                  <option value="test_drive">Book Test Drive</option>
                  <option value="price_offer">Price / Token Inquiry</option>
                  <option value="general_inquiry">Inspection Request</option>
                </select>
                <input
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            )}

            {isGym && offerings.length > 0 && (
              <select
                value={selectedPlanName}
                onChange={(e) => setSelectedPlanName(e.target.value)}
                className={inputClass}
              >
                {offerings.map((o) => (
                  <option key={o.id} value={o.title}>
                    {o.title} — {formatPKR(o.price)}
                  </option>
                ))}
              </select>
            )}

            {isBarber && (
              <>
                {barberServiceOfferings.length > 0 && (
                  <select
                    value={selectedBarberServiceId}
                    onChange={(e) => setSelectedBarberServiceId(e.target.value)}
                    className={inputClass}
                  >
                    {barberServiceOfferings.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.title} — {formatPKR(o.price)}
                      </option>
                    ))}
                  </select>
                )}
                {barberStaffOfferings.length > 0 && (
                  <select
                    value={selectedBarberStaffId}
                    onChange={(e) => setSelectedBarberStaffId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Any Available Barber</option>
                    {barberStaffOfferings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title} ({b.subtitle || 'Stylist'})
                      </option>
                    ))}
                  </select>
                )}
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    required
                    type="date"
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className={inputClass}
                  />
                  <input
                    required
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    placeholder="Preferred Time"
                    className={inputClass}
                  />
                </div>
              </>
            )}

            {isService && (
              <>
                {offerings.length > 0 && (
                  <select
                    value={selectedServiceId}
                    onChange={(e) => setSelectedServiceId(e.target.value)}
                    className={inputClass}
                  >
                    {offerings.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.title} — {formatPKR(o.price)}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  value={serviceDeviceName}
                  onChange={(e) => setServiceDeviceName(e.target.value)}
                  placeholder="Device / Appliance / Service Item (e.g. iPhone 13 / Inverter AC)"
                  className={inputClass}
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    required
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className={inputClass}
                  />
                  <input
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    placeholder="Preferred Time"
                    className={inputClass}
                  />
                </div>
              </>
            )}

            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes or questions..."
              className={inputClass}
            />

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl font-bold transition hover:brightness-110 disabled:opacity-60 shadow-md"
              style={{
                backgroundColor: isBarber ? accentColor : brandColor,
                color: isBarber ? '#141210' : brandContrast,
              }}
            >
              {submitting
                ? 'Submitting...'
                : isClinic
                ? 'Request Appointment'
                : isCarWash
                ? 'Book Car Wash Slot'
                : isDealer
                ? 'Send Showroom Inquiry'
                : isBarber
                ? 'Book Chair Appointment'
                : isService
                ? 'Book Service / Repair'
                : 'Request Membership Callback'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
