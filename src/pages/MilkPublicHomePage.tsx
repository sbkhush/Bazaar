import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarRange,
  CheckCircle2,
  Clock,
  Droplets,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { useTenant } from '../context/TenantContext';
import { getStorefrontTheme, resolveThemeColors } from '../config/storefrontThemes';
import { getDefaultCategoryImage, resolveCategoryImage } from '../config/categoryImages';
import { getAccessibleContrastText } from '../utils/storefrontHero';
import { getShopCategories, getShopProducts } from '../services/tenantService';
import {
  formatWhatsAppReminderUrl,
  getPublicOfferings,
} from '../services/industryCommonService';
import { DAIRY_UNITS, submitPublicMilkSubscription } from '../services/milkShopService';
import {
  Category,
  MilkCustomerSubscription,
  MilkFrequency,
  MilkShift,
  Product,
  PublicOfferingItem,
} from '../types';
import { formatPKR } from '../data/seedData';
import { ProductCard } from '../components/common/ProductCard';
import { QuickViewModal } from '../components/common/QuickViewModal';

export const MilkPublicHomePage: React.FC = () => {
  const { shopId, shop, settings, storeBasePath } = useTenant();
  const theme = getStorefrontTheme('milk_shop');
  const { primaryColor: brandColor } = resolveThemeColors(theme, settings);
  const brandContrast = getAccessibleContrastText(brandColor);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [plans, setPlans] = useState<PublicOfferingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  // Public Milk Subscription Request state
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [planName, setPlanName] = useState('Daily Fresh Milk Delivery');
  const [productName, setProductName] = useState('Pure Buffalo Milk');
  const [unit, setUnit] = useState<MilkCustomerSubscription['unit']>('Litre');
  const [quantityPerDelivery, setQuantityPerDelivery] = useState('1');
  const [unitPrice, setUnitPrice] = useState('240');
  const [frequency, setFrequency] = useState<MilkFrequency>('daily');
  const [shift, setShift] = useState<MilkShift>('morning');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryArea, setDeliveryArea] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!shopId) return;
    let active = true;
    setLoading(true);
    Promise.all([
      getShopProducts(shopId).catch(() => []),
      getShopCategories(shopId).catch(() => []),
      getPublicOfferings(shopId).catch(() => []),
    ])
      .then(([prods, cats, offs]) => {
        if (!active) return;
        setProducts(prods);
        setCategories(cats);
        const dairyPlans = offs.filter((o) => o.isActive && o.category === 'milk_plan');
        setPlans(dairyPlans);
        if (dairyPlans.length > 0) {
          applyPlan(dairyPlans[0]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shopId]);

  const applyPlan = (p: PublicOfferingItem) => {
    setSelectedPlanId(p.id);
    setPlanName(p.title);
    setProductName(p.title);
    setUnitPrice(String(p.price || 240));
    if (p.durationLabel === 'weekly' || p.durationLabel === 'monthly' || p.durationLabel === 'daily') {
      setFrequency(p.durationLabel);
    }
    if (p.scheduleLabel?.toLowerCase().includes('morning & evening')) {
      setShift('both');
    } else if (p.scheduleLabel?.toLowerCase().includes('evening')) {
      setShift('evening');
    } else {
      setShift('morning');
    }
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId) return;
    setSubmitting(true);
    setSubmittedNotice(null);
    setSubmitError(null);
    try {
      const subId = await submitPublicMilkSubscription(shopId, {
        planId: selectedPlanId || undefined,
        planName: planName.trim() || productName.trim(),
        customerName,
        customerPhone,
        deliveryArea,
        deliveryAddress,
        productName,
        unit,
        quantityPerDelivery: Math.max(0.5, Number(quantityPerDelivery || 1)),
        unitPrice: Math.max(0, Number(unitPrice || 0)),
        frequency,
        shift,
        startDate,
        notes,
      });
      setSubmittedNotice(
        `Milk subscription request (${subId}) submitted! Our dairy desk will confirm your delivery route on ${customerPhone}.`
      );
      setCustomerName('');
      setCustomerPhone('');
      setDeliveryArea('');
      setDeliveryAddress('');
      setNotes('');
    } catch (err: any) {
      setSubmitError(err?.message || 'Could not submit subscription request. Try WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  const contactPhone = shop?.publicContactPhone || settings.contactPhone || '';
  const address = shop?.storefrontAddress || settings.address || '';
  const hours = shop?.businessHours || settings.businessHours || 'Morning 6–9 AM · Evening 5–8 PM';
  const waHref = formatWhatsAppReminderUrl(
    settings.whatsappNumber || contactPhone,
    `Assalam-o-Alaikum ${shop?.name || settings.siteName}, I would like to inquire about fresh milk & dairy delivery.`
  );

  if (loading) {
    return (
      <div className="py-24 flex justify-center items-center gap-2 text-xs text-slate-600">
        <Loader2 className="w-5 h-5 animate-spin" style={{ color: brandColor }} /> Loading Dairy
        Storefront...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10 text-xs">
      {/* Dairy Storefront Hero */}
      <section className="rounded-3xl bg-gradient-to-r from-[#064E3B] via-[#047857] to-[#065F46] text-white p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-lg">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white/15 border border-white/25 text-[11px] font-bold uppercase tracking-wider">
            <Droplets className="w-3.5 h-3.5" /> {theme.heroEyebrow}
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-balance">
            {shop?.name || settings.siteName}
          </h1>
          <p className="text-xs sm:text-sm text-emerald-50/90 leading-relaxed">
            {shop?.seoDescription ||
              settings.seoDescription ||
              'Pure farm-fresh buffalo & cow milk, fresh matka dahi, makkhan, and desi ghee delivered morning and evening across your neighborhood.'}
          </p>
          <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-emerald-100 font-medium">
            {address && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-300" />
                {address}
                {shop?.city ? `, ${shop.city}` : ''}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-300" />
              {hours}
            </span>
            {contactPhone && (
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-amber-300" />
                {contactPhone}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <a
            href="#milk-plans"
            className="px-5 py-3 rounded-xl font-bold inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 transition shadow-md"
          >
            <CalendarRange className="w-4 h-4" /> Start Milk Plan
          </a>
          <Link
            to={`${storeBasePath}/shop`}
            className="px-5 py-3 rounded-xl font-bold inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 border border-white/25 text-white transition"
          >
            <ShoppingBag className="w-4 h-4" /> Shop Dairy Items
          </Link>
        </div>
      </section>

      {/* Dairy Trust Bar */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-2xl border border-emerald-200/80 bg-white">
        {theme.trustItems.map((item) => (
          <div key={item.title} className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" style={{ color: brandColor }} />
            <div>
              <p className="font-bold text-slate-900 text-xs">{item.title}</p>
              <p className="text-[11px] text-slate-600">{item.subtitle}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Fresh Dairy Retail Catalog */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: brandColor }}>
              {theme.trendingEyebrow}
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950 mt-0.5">
              Fresh Milk &amp; Dairy Store ({products.length})
            </h2>
          </div>
          <Link
            to={`${storeBasePath}/shop`}
            className="text-xs font-bold inline-flex items-center gap-1"
            style={{ color: brandColor }}
          >
            Full Dairy Catalog <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`${storeBasePath}/shop?category=${cat.slug}`}
                className="px-3 py-1.5 rounded-lg bg-white border border-emerald-200/80 hover:border-emerald-500 text-slate-800 font-semibold inline-flex items-center gap-2"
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
                  className="w-6 h-6 rounded-sm object-cover shrink-0 bg-emerald-50"
                />
                <span>{cat.name}</span>
              </Link>
            ))}
          </div>
        )}

        {products.length === 0 ? (
          <div className="bg-white border border-emerald-200/80 rounded-2xl p-8 text-center text-slate-500">
            Retail dairy products are being updated. Use the recurring milk subscription desk below
            or message us on WhatsApp.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {products.slice(0, 8).map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                onQuickView={(p) => setQuickViewProduct(p)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recurring Milk Plans + Online Subscription Form */}
      <section id="milk-plans" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-emerald-200/80 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span
                className="text-[10px] font-bold uppercase tracking-wider"
                style={{ color: brandColor }}
              >
                Recurring Doorstep Delivery
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-950 mt-0.5">
                Daily &amp; Weekly Milk Subscription Plans
              </h2>
            </div>
            {contactPhone && (
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-900 font-bold inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Route Desk
              </a>
            )}
          </div>

          {plans.length === 0 ? (
            <p className="py-8 text-center text-slate-500">
              Fill out the custom milk delivery request form on the right to start daily morning or
              evening delivery.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {plans.map((p) => {
                const isSelected = selectedPlanId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPlan(p)}
                    className="text-left border rounded-xl p-4 space-y-2 transition bg-emerald-50/30 border-slate-200 hover:border-emerald-400"
                    style={
                      isSelected
                        ? { borderColor: brandColor, boxShadow: `0 0 0 1px ${brandColor}` }
                        : undefined
                    }
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-slate-900">{p.title}</h3>
                      <span
                        className="font-extrabold tabular-nums shrink-0"
                        style={{ color: brandColor }}
                      >
                        {formatPKR(p.price)}
                      </span>
                    </div>
                    {p.subtitle && (
                      <p className="text-[11px] font-semibold text-slate-600">{p.subtitle}</p>
                    )}
                    {p.description && (
                      <p className="text-[11px] text-slate-500 leading-relaxed">{p.description}</p>
                    )}
                    <p
                      className="text-[10px] font-bold uppercase tracking-wider pt-1"
                      style={{ color: brandColor }}
                    >
                      {isSelected ? 'Selected in Form' : 'Click to Select Plan'}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Milk Subscription Request Form */}
        <div className="lg:col-span-5 bg-white border border-emerald-200/80 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-950 flex items-center gap-2">
            <Droplets className="w-4 h-4" style={{ color: brandColor }} />
            Request Daily Milk Delivery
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

          <form onSubmit={handleSubscribe} className="space-y-3">
            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Your Full Name *"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
            />
            <input
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Mobile / WhatsApp (03XX-XXXXXXX) *"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                value={deliveryArea}
                onChange={(e) => setDeliveryArea(e.target.value)}
                placeholder="Sector / Area / Colony"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
              />
              <input
                required
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="House / Street Address *"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Milk / Item *"
                className="col-span-2 px-3 py-2.5 bg-white border border-slate-200 rounded-xl"
              />
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as MilkCustomerSubscription['unit'])}
                className="px-2.5 py-2.5 bg-white border border-slate-200 rounded-xl"
              >
                {DAIRY_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={quantityPerDelivery}
                onChange={(e) => setQuantityPerDelivery(e.target.value)}
                placeholder="Qty"
                className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl tabular-nums"
              />
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as MilkFrequency)}
                className="px-2.5 py-2.5 bg-white border border-slate-200 rounded-xl"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value as MilkShift)}
                className="px-2.5 py-2.5 bg-white border border-slate-200 rounded-xl"
              >
                <option value="morning">Morning</option>
                <option value="evening">Evening</option>
                <option value="both">Both Shifts</option>
              </select>
            </div>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
            />
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Gate instructions or delivery notes..."
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl font-bold transition hover:brightness-110 disabled:opacity-60 shadow-md"
              style={{ backgroundColor: brandColor, color: brandContrast }}
            >
              {submitting ? 'Submitting Request...' : 'Request Milk Subscription'}
            </button>
          </form>
        </div>
      </section>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};
