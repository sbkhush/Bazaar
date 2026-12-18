import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Edit2,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import type {
  HomeServiceCategory,
  HomeServiceItem,
  ServicePricingType,
} from '../../types/homeServices';
import {
  DEFAULT_HOME_SERVICE_CATEGORIES,
  HOME_SERVICE_WEEKDAYS,
  SERVICE_PRICING_TYPE_LABELS,
  formatServicePriceDisplay,
  resolveProviderTierLimits,
} from '../../utils/homeServicesDomain';
import {
  deleteProviderService,
  getHomeServiceMarketplaceSettings,
  listHomeServiceCategories,
  listProviderServices,
  saveProviderService,
} from '../../services/homeServicesService';
import { uploadShopImage } from '../../services/storageService';

export const HomeServicesCatalogPage: React.FC = () => {
  const { shopId, shop, plan } = useDashboard();

  const [services, setServices] = useState<HomeServiceItem[]>([]);
  const [categories, setCategories] = useState<HomeServiceCategory[]>(
    DEFAULT_HOME_SERVICE_CATEGORIES
  );
  const [maxServices, setMaxServices] = useState<number>(-1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<HomeServiceItem | null>(null);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('plumber');
  const [description, setDescription] = useState('');
  const [pricingType, setPricingType] = useState<ServicePricingType>('starting');
  const [price, setPrice] = useState('1500');
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [availableDays, setAvailableDays] = useState<string[]>([
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
  ]);
  const [serviceAreasText, setServiceAreasText] = useState('');
  const [emergencyAvailable, setEmergencyAvailable] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      const [svcs, cats, market] = await Promise.all([
        listProviderServices(shopId, true),
        listHomeServiceCategories(false),
        getHomeServiceMarketplaceSettings(),
      ]);
      setServices(svcs);
      setCategories(cats);
      const limits = resolveProviderTierLimits({
        planSlug: plan?.slug || plan?.id,
        adminConfig: shop?.homeServicesConfig,
        marketplaceSettings: market,
      });
      setMaxServices(limits.maxServices);
    } catch (err: any) {
      setError(err?.message || 'Could not load services catalog.');
    } finally {
      setLoading(false);
    }
  }, [shopId, plan?.slug, plan?.id, shop?.homeServicesConfig]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setCategoryId(categories[0]?.id || 'plumber');
    setDescription('');
    setPricingType('starting');
    setPrice('1500');
    setDurationMinutes('60');
    setAvailableDays(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    setServiceAreasText(shop?.city || '');
    setEmergencyAvailable(false);
    setIsActive(true);
    setImages([]);
    setError(null);
    setShowModal(true);
  };

  const openEdit = (svc: HomeServiceItem) => {
    setEditing(svc);
    setTitle(svc.title);
    setCategoryId(svc.categoryId);
    setDescription(svc.description);
    setPricingType(svc.pricingType);
    setPrice(String(svc.price || 0));
    setDurationMinutes(String(svc.durationMinutes || 60));
    setAvailableDays(svc.availableDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    setServiceAreasText((svc.serviceAreas || []).join(', '));
    setEmergencyAvailable(Boolean(svc.emergencyAvailable));
    setIsActive(svc.isActive !== false);
    setImages(svc.images || []);
    setError(null);
    setShowModal(true);
  };

  const handleImageUpload = async (file: File) => {
    if (!shopId) return;
    setUploading(true);
    setError(null);
    try {
      const res = await uploadShopImage(file, {
        shopId,
        folder: 'service_provider',
        subPath: 'services',
        maxDimension: 1200,
      });
      setImages((prev) => [...prev, res.url].slice(0, 5));
    } catch (err: any) {
      setError(err?.message || 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId) return;
    setSaving(true);
    setError(null);
    try {
      const cat = categories.find((c) => c.id === categoryId) || categories[0];
      await saveProviderService(
        shopId,
        {
          id: editing?.id,
          createdAt: editing?.createdAt,
          bookingsCount: editing?.bookingsCount,
          providerSlug: shop?.slug,
          title: title.trim(),
          categoryId: cat.id,
          categoryName: cat.name,
          description: description.trim(),
          images,
          pricingType,
          price: pricingType === 'quotation' ? 0 : Number(price) || 0,
          durationMinutes: Number(durationMinutes) || 60,
          availableDays,
          serviceAreas: serviceAreasText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          emergencyAvailable,
          isActive,
        },
        editing ? -1 : maxServices
      );
      setShowModal(false);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Could not save service.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (svc: HomeServiceItem) => {
    if (!shopId) return;
    await deleteProviderService(shopId, svc.id);
    await load();
  };

  const handleToggleActive = async (svc: HomeServiceItem) => {
    if (!shopId) return;
    await saveProviderService(shopId, { ...svc, isActive: !svc.isActive }, -1);
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Services Catalog</h1>
          <p className="text-xs text-slate-600">
            Create priced packages or quote-based services shown on your public storefront and marketplace.
            {maxServices >= 0 && (
              <span className="ml-2 font-semibold text-teal-700">
                ({services.length} / {maxServices} used)
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" /> Add Service
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[200px] items-center justify-center text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
        </div>
      ) : services.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">No services added yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Add your first service (e.g. AC Servicing, Pipe Leak Repair, House Wiring) to start receiving bookings.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white"
          >
            + Add First Service
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((svc) => (
            <div
              key={svc.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              {svc.images?.[0] && (
                <img src={svc.images[0]} alt={svc.title} className="h-32 w-full object-cover" />
              )}
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{svc.title}</h3>
                    <p className="text-[11px] font-medium text-teal-700">{svc.categoryName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(svc)}
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      svc.isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {svc.isActive ? 'Active' : 'Paused'}
                  </button>
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-slate-600">{svc.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <span>{svc.durationMinutes} min</span>
                  {svc.emergencyAvailable && (
                    <span className="inline-flex items-center gap-0.5 font-semibold text-rose-600">
                      <Zap className="h-3 w-3" /> Urgent
                    </span>
                  )}
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-sm font-bold text-slate-900">
                    {formatServicePriceDisplay(svc.pricingType, svc.price)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(svc)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-teal-700"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(svc)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? 'Edit Service' : 'Add New Service'}
              </h2>
              <button type="button" onClick={() => setShowModal(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Service Title *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Split AC General Service"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Category *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Duration (mins)
                  </label>
                  <input
                    type="number"
                    min={15}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Pricing Type</label>
                  <select
                    value={pricingType}
                    onChange={(e) => setPricingType(e.target.value as ServicePricingType)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {(Object.keys(SERVICE_PRICING_TYPE_LABELS) as ServicePricingType[]).map((k) => (
                      <option key={k} value={k}>
                        {SERVICE_PRICING_TYPE_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
                {pricingType !== 'quotation' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Price (PKR)</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Description *</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Service Areas (comma-separated)
                </label>
                <input
                  value={serviceAreasText}
                  onChange={(e) => setServiceAreasText(e.target.value)}
                  placeholder="DHA, Gulberg, Bahria Town"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Available Days</label>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {HOME_SERVICE_WEEKDAYS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() =>
                        setAvailableDays((prev) =>
                          prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
                        )
                      }
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        availableDays.includes(d)
                          ? 'bg-teal-700 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Photos (up to 5)</label>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {images.map((url) => (
                    <div key={url} className="relative h-14 w-14 overflow-hidden rounded-lg border">
                      <img src={url} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((u) => u !== url))}
                        className="absolute right-0.5 top-0.5 rounded bg-slate-900/70 p-0.5 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  {images.length < 5 && (
                    <label className="flex h-14 w-14 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 text-[10px] text-slate-500 hover:border-teal-500">
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleImageUpload(f);
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-xs">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={emergencyAvailable}
                    onChange={(e) => setEmergencyAvailable(e.target.checked)}
                  />
                  Emergency / urgent service
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  Active on storefront
                </label>
              </div>
              <button
                type="submit"
                disabled={saving || uploading}
                className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Service'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default HomeServicesCatalogPage;
