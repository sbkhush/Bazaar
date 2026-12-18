import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Save, ShieldCheck, AlertTriangle, Palette, Check } from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import { useToast } from '../../components/common/Toast';
import { ImageUploader } from '../../components/common/ImageUploader';
import { formatPKR } from '../../data/seedData';
import { getRestaurantSettings, saveRestaurantSettings } from '../../services/restaurantService';
import {
  buildDefaultRestaurantSettings,
  computeRestaurantSummaryTotals,
  getEffectiveRestaurantAdminConfig,
} from '../../utils/restaurantDomain';
import {
  RESTAURANT_THEMES,
  RESTAURANT_THEME_ORDER,
  resolveRestaurantTheme,
} from '../../config/restaurantThemes';
import { RESTAURANT_THEME_DEFAULT_BANNERS } from '../../config/restaurantThemeBanners';
import type {
  RestaurantDiscountType,
  RestaurantSettings,
  RestaurantThemeId,
  RestaurantThemeLayout,
} from '../../types/restaurant';

export const RestaurantSettingsPage: React.FC = () => {
  const { shopId, shop, isReadOnly, hasPermission } = useDashboard();
  const { showToast } = useToast();

  const canManage = hasPermission('restaurant_settings') && !isReadOnly;
  const adminConfig = useMemo(
    () => getEffectiveRestaurantAdminConfig(shop?.restaurantConfig),
    [shop?.restaurantConfig]
  );

  const [form, setForm] = useState<RestaurantSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!shopId) return;
    let active = true;
    (async () => {
      try {
        const loaded = await getRestaurantSettings(shopId);
        if (!active) return;
        setForm(
          loaded ||
            buildDefaultRestaurantSettings({
              shopId,
              name: shop?.name || 'Restaurant',
              contactPhone: shop?.ownerPhone || '',
              contactEmail: shop?.ownerEmail || '',
              address: shop?.address || '',
              city: shop?.city || '',
              logoUrl: shop?.logoUrl || '',
            })
        );
      } catch (err: any) {
        if (active) showToast(err?.message || 'Failed to load restaurant settings.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [shopId]);

  const sampleTotals = useMemo(() => {
    if (!form) return null;
    return computeRestaurantSummaryTotals({
      items: [],
      subtotal: 1000,
      discountType: form.discountType,
      discountValue: form.discountValue,
      discountLabel: form.discountLabel,
      taxRatePercent: form.taxRatePercent,
      serviceChargePercent: form.serviceChargePercent,
    });
  }, [form]);

  const previewTheme = useMemo(() => resolveRestaurantTheme(form), [form]);
  const previewBanner =
    form?.bannerUrl || RESTAURANT_THEME_DEFAULT_BANNERS[previewTheme.id] || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || !form || !canManage) return;
    if (!form.name.trim()) {
      showToast('Restaurant name is required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const saved = await saveRestaurantSettings(shopId, {
        ...form,
        name: form.name.trim(),
      });
      setForm(saved);
      showToast('Restaurant settings saved.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save restaurant settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2 text-[#065F46]" />
        Loading restaurant settings...
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Restaurant Settings</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage your public dining profile, taxes, service charges, discounts, and checkout rules.
          </p>
        </div>
        <button
          type="submit"
          disabled={!canManage || saving}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054E3A] disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Settings
        </button>
      </div>

      {!hasPermission('restaurant_settings') && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>You have read-only access to restaurant settings.</span>
        </div>
      )}

      {/* Brand & Profile */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <h2 className="text-base font-semibold text-slate-900">Brand &amp; Dining Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Restaurant Name <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={120}
              disabled={!canManage}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Opening Hours</label>
            <input
              type="text"
              maxLength={120}
              disabled={!canManage}
              value={form.openingHours || ''}
              onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
              placeholder="Mon – Sun: 12:00 PM – 12:00 AM"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Short Description</label>
          <textarea
            rows={2}
            maxLength={300}
            disabled={!canManage}
            value={form.description || ''}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Cuisine style, specialty dishes, or welcome message for guests..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <ImageUploader
            shopId={shopId}
            folder="logo"
            images={form.logoUrl ? [form.logoUrl] : []}
            onChange={(imgs) => setForm({ ...form, logoUrl: imgs[0] || '' })}
            multiple={false}
            maxImages={1}
            label="Restaurant Logo"
            helperText="Square logo shown on the QR menu header and printed receipts."
          />
          <ImageUploader
            shopId={shopId}
            folder="banners"
            images={form.bannerUrl ? [form.bannerUrl] : []}
            onChange={(imgs) => setForm({ ...form, bannerUrl: imgs[0] || '' })}
            multiple={false}
            maxImages={1}
            label="Menu Header Banner"
            helperText="Wide cover image shown behind your restaurant title on mobile & desktop."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Estimated Prep Time (minutes)
            </label>
            <input
              type="number"
              min={5}
              max={180}
              disabled={!canManage}
              value={form.estimatedPrepMinutes ?? 20}
              onChange={(e) =>
                setForm({ ...form, estimatedPrepMinutes: Math.max(5, Number(e.target.value || 20)) })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Receipt Footer Note</label>
            <input
              type="text"
              maxLength={180}
              disabled={!canManage}
              value={form.receiptFooterNote || ''}
              onChange={(e) => setForm({ ...form, receiptFooterNote: e.target.value })}
              placeholder="Thank you for dining with us!"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46]"
            />
          </div>
        </div>
      </section>

      {/* Storefront Theme & Appearance */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#065F46]" />
              Public Storefront Theme
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Applies only to your customer QR menu &amp; storefront. Your merchant dashboard stays unchanged.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1">
            Active: {previewTheme.name}
          </span>
        </div>

        {/* 8 Theme Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {RESTAURANT_THEME_ORDER.map((id) => {
            const themeDef = RESTAURANT_THEMES[id];
            const selected = (form.themeId || 'pakistani') === id;
            const thumb = RESTAURANT_THEME_DEFAULT_BANNERS[id];
            return (
              <button
                key={id}
                type="button"
                disabled={!canManage}
                onClick={() =>
                  setForm({
                    ...form,
                    themeId: id as RestaurantThemeId,
                    themeLayout: form.themeLayout || themeDef.defaultLayout,
                    primaryColor:
                      id === 'custom' ? form.primaryColor || '#065F46' : themeDef.primaryColor,
                    themeAccentColor:
                      id === 'custom'
                        ? form.themeAccentColor || '#0F766E'
                        : themeDef.accentColor,
                  })
                }
                className={`group text-left rounded-xl border transition overflow-hidden flex flex-col disabled:opacity-60 ${
                  selected
                    ? 'border-[#065F46] ring-2 ring-[#065F46]/25 bg-emerald-50/30'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div
                  className="h-16 w-full relative overflow-hidden"
                  style={{ backgroundColor: themeDef.headerBg }}
                >
                  {thumb && (
                    <img
                      src={thumb}
                      alt={themeDef.name}
                      className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
                    />
                  )}
                  <div
                    className="absolute inset-0"
                    style={{ background: themeDef.headerOverlayGradient }}
                  />
                  {selected && (
                    <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-white text-[#065F46] flex items-center justify-center shadow">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <div className="absolute bottom-1.5 left-2.5 flex items-center gap-1">
                    {themeDef.previewSwatches.map((hex, i) => (
                      <span
                        key={i}
                        className="w-3 h-3 rounded-full border border-white/60"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
                <div className="p-2.5 space-y-0.5 flex-1">
                  <p className="text-xs font-bold text-slate-900">{themeDef.name}</p>
                  <p className="text-[11px] text-slate-500 leading-snug">{themeDef.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Layout, Tagline & Custom Brand Colors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Menu Layout Style</label>
            <select
              disabled={!canManage}
              value={form.themeLayout || previewTheme.defaultLayout}
              onChange={(e) =>
                setForm({ ...form, themeLayout: e.target.value as RestaurantThemeLayout })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-50"
            >
              <option value="grid">Modern Cards Grid</option>
              <option value="editorial">Editorial Menu List</option>
              <option value="compact">Compact Fast Browse</option>
            </select>
          </div>
          <div className="sm:col-span-1 lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Storefront Tagline (optional)
            </label>
            <input
              type="text"
              maxLength={120}
              disabled={!canManage}
              value={form.themeTagline || ''}
              onChange={(e) => setForm({ ...form, themeTagline: e.target.value })}
              placeholder={previewTheme.defaultTagline}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
        </div>

        {(form.themeId || 'pakistani') === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Primary Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  disabled={!canManage}
                  value={form.primaryColor || '#065F46'}
                  onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                  className="w-10 h-9 rounded border border-slate-300 cursor-pointer bg-white"
                />
                <input
                  type="text"
                  maxLength={7}
                  disabled={!canManage}
                  value={form.primaryColor || '#065F46'}
                  onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono bg-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Accent Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  disabled={!canManage}
                  value={form.themeAccentColor || '#0F766E'}
                  onChange={(e) => setForm({ ...form, themeAccentColor: e.target.value })}
                  className="w-10 h-9 rounded border border-slate-300 cursor-pointer bg-white"
                />
                <input
                  type="text"
                  maxLength={7}
                  disabled={!canManage}
                  value={form.themeAccentColor || '#0F766E'}
                  onChange={(e) => setForm({ ...form, themeAccentColor: e.target.value })}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono bg-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* Live Storefront Mini Preview */}
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-600">Live Preview (before saving)</p>
          <div
            className="rounded-xl overflow-hidden border"
            style={{
              backgroundColor: previewTheme.pageBg,
              borderColor: previewTheme.borderColor,
              fontFamily: previewTheme.bodyFont,
            }}
          >
            <div
              className="relative h-28 px-4 pb-3 flex items-end overflow-hidden"
              style={{ backgroundColor: previewTheme.headerBg }}
            >
              {previewBanner && (
                <img
                  src={previewBanner}
                  alt="Theme preview cover"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              <div
                className="absolute inset-0"
                style={{ background: previewTheme.headerOverlayGradient }}
              />
              <div className="relative flex items-center gap-3 min-w-0">
                {form.logoUrl && (
                  <img
                    src={form.logoUrl}
                    alt={form.name}
                    className="w-10 h-10 rounded-lg object-cover bg-white border border-white/30 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p
                    className="text-[11px] font-semibold"
                    style={{ color: previewTheme.headerSubtextColor }}
                  >
                    Dining at Table 01
                  </p>
                  <p
                    className="text-lg font-bold leading-tight truncate"
                    style={{
                      color: previewTheme.headerTextColor,
                      fontFamily: previewTheme.displayFont,
                    }}
                  >
                    {form.name || 'Your Restaurant Name'}
                  </p>
                  <p className="text-[11px] text-white/85 truncate">{previewTheme.tagline}</p>
                </div>
              </div>
            </div>
            <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { title: 'Signature House Special', price: 'Rs. 1,450' },
                { title: 'Chef Tasting Platter', price: 'Rs. 2,200' },
              ].map((dish) => (
                <div
                  key={dish.title}
                  className="p-3 border flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: previewTheme.surfaceBg,
                    borderColor: previewTheme.borderColor,
                    borderRadius: previewTheme.cardRadius,
                  }}
                >
                  <div className="min-w-0">
                    <p
                      className="text-xs font-bold truncate"
                      style={{ color: previewTheme.textPrimary }}
                    >
                      {dish.title}
                    </p>
                    <p
                      className="text-xs font-bold mt-1 tabular-nums"
                      style={{ color: previewTheme.priceColor }}
                    >
                      {dish.price}
                    </p>
                  </div>
                  <span
                    className="px-2.5 py-1 text-[11px] font-semibold shrink-0"
                    style={{
                      backgroundColor: previewTheme.primaryColor,
                      color: previewTheme.primaryTextColor,
                      borderRadius: previewTheme.buttonRadius,
                    }}
                  >
                    Add
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Contact & Location */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Contact &amp; Location</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Contact Phone</label>
            <input
              type="tel"
              maxLength={30}
              disabled={!canManage}
              value={form.contactPhone || ''}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Contact Email</label>
            <input
              type="email"
              maxLength={120}
              disabled={!canManage}
              value={form.contactEmail || ''}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
            <input
              type="text"
              maxLength={80}
              disabled={!canManage}
              value={form.city || ''}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Street Address</label>
            <input
              type="text"
              maxLength={240}
              disabled={!canManage}
              value={form.address || ''}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
        </div>
      </section>

      {/* Pricing, Tax & Discounts */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Tax, Service Charge &amp; Discount</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">GST / Tax (%)</label>
            <input
              type="number"
              min={0}
              max={50}
              step="0.5"
              disabled={!canManage}
              value={form.taxRatePercent}
              onChange={(e) => setForm({ ...form, taxRatePercent: Number(e.target.value || 0) })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Service Charge (%)
            </label>
            <input
              type="number"
              min={0}
              max={30}
              step="0.5"
              disabled={!canManage}
              value={form.serviceChargePercent ?? 0}
              onChange={(e) =>
                setForm({ ...form, serviceChargePercent: Number(e.target.value || 0) })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Discount Type</label>
            <select
              disabled={!canManage}
              value={form.discountType}
              onChange={(e) =>
                setForm({ ...form, discountType: e.target.value as RestaurantDiscountType })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-50"
            >
              <option value="none">No Discount</option>
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed Amount (PKR)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Discount Value {form.discountType === 'percentage' ? '(%)' : '(PKR)'}
            </label>
            <input
              type="number"
              min={0}
              max={form.discountType === 'percentage' ? 100 : 100000}
              step="1"
              disabled={!canManage || form.discountType === 'none'}
              value={form.discountValue}
              onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value || 0) })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums disabled:bg-slate-50"
            />
          </div>
        </div>

        {form.discountType !== 'none' && (
          <div className="max-w-sm">
            <label className="block text-xs font-medium text-slate-700 mb-1">Discount Label</label>
            <input
              type="text"
              maxLength={80}
              disabled={!canManage}
              value={form.discountLabel || ''}
              onChange={(e) => setForm({ ...form, discountLabel: e.target.value })}
              placeholder="e.g., Soft Launch Offer"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
        )}

        {sampleTotals && (
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 flex flex-wrap gap-x-6 gap-y-1.5 tabular-nums">
            <span className="font-semibold text-slate-900">Sample Rs. 1,000 bill:</span>
            {sampleTotals.discountAmount > 0 && (
              <span>Discount: −{formatPKR(sampleTotals.discountAmount)}</span>
            )}
            <span>Tax: {formatPKR(sampleTotals.taxAmount)}</span>
            {sampleTotals.serviceChargeAmount > 0 && (
              <span>Service: {formatPKR(sampleTotals.serviceChargeAmount)}</span>
            )}
            <span className="font-bold text-[#065F46]">Total: {formatPKR(sampleTotals.total)}</span>
          </div>
        )}
      </section>

      {/* Ordering & Checkout Rules */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5">
        <h2 className="text-base font-semibold text-slate-900">Ordering &amp; Checkout Rules</h2>
        {(
          [
            {
              key: 'isAcceptingOrders',
              label: 'Accepting Dine-In QR Orders',
              desc: 'Turn off temporarily during kitchen rush or closed hours. Guests can still browse your menu.',
            },
            {
              key: 'cashEnabled',
              label: 'Allow Cash (Pay at Table)',
              desc: 'Keep enabled unless you have activated a verified online payment gateway.',
            },
            {
              key: 'requireCustomerPhone',
              label: 'Require Guest Phone Number at Checkout',
              desc: 'Useful when sending WhatsApp status updates or resolving order questions.',
            },
            {
              key: 'whatsappFallbackEnabled',
              label: 'Show WhatsApp Summary Link After Order',
              desc: 'Configure your restaurant WhatsApp number on the WhatsApp Notifications page.',
            },
          ] as const
        ).map((opt) => (
          <label key={opt.key} className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              disabled={!canManage}
              checked={Boolean(form[opt.key])}
              onChange={(e) => setForm({ ...form, [opt.key]: e.target.checked })}
              className="mt-1 rounded border-slate-300 text-[#065F46] focus:ring-[#065F46]"
            />
            <div>
              <p className="text-sm font-medium text-slate-900">{opt.label}</p>
              <p className="text-xs text-slate-500">{opt.desc}</p>
            </div>
          </label>
        ))}
      </section>

      {/* Read-Only Super Admin Limits */}
      <section className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-slate-900">
          <ShieldCheck className="w-4 h-4 text-[#065F46]" />
          <h2 className="text-sm font-semibold">Platform Allocation (Managed by Super Admin)</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <p className="text-slate-500">Module Status</p>
            <p className="font-semibold text-slate-900 mt-1">
              {adminConfig.enabled ? 'Enabled' : 'Disabled'}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <p className="text-slate-500">Max Tables</p>
            <p className="font-semibold text-slate-900 mt-1 tabular-nums">{adminConfig.maxTables}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <p className="text-slate-500">Online Payments</p>
            <p className="font-semibold text-slate-900 mt-1">
              {adminConfig.onlinePaymentsEnabled ? 'Allowed' : 'Disabled'}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <p className="text-slate-500">WhatsApp Alerts</p>
            <p className="font-semibold text-slate-900 mt-1">
              {adminConfig.whatsappEnabled ? 'Allowed' : 'Disabled'}
            </p>
          </div>
        </div>
      </section>
    </form>
  );
};
