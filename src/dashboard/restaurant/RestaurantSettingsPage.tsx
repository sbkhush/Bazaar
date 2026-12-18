import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Save, ShieldCheck, AlertTriangle } from 'lucide-react';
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
import type { RestaurantDiscountType, RestaurantSettings } from '../../types/restaurant';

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
