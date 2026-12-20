import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import {
  REAL_ESTATE_AMENITIES,
  REAL_ESTATE_AREA_UNITS,
  REAL_ESTATE_CATEGORIES,
  RealEstateAreaUnit,
  RealEstateCategory,
  RealEstateProperty,
  RealEstatePurpose,
} from '../../types';
import {
  deleteShopProperty,
  listShopProperties,
  saveShopProperty,
} from '../../services/realEstateService';
import { ImageUploader } from '../../components/common/ImageUploader';
import { formatPKR } from '../../data/seedData';
import { CitySelect } from '../../components/common/CitySelect';
import { buildIndustryPublicPath } from '../../config/industryConfig';

interface FormState {
  id?: string;
  title: string;
  description: string;
  category: RealEstateCategory;
  purpose: RealEstatePurpose;
  price: string;
  priceNegotiable: boolean;
  city: string;
  area: string;
  society: string;
  address: string;
  areaValue: string;
  areaUnit: RealEstateAreaUnit;
  bedrooms: string;
  bathrooms: string;
  parkingSpaces: string;
  images: string[];
  amenities: string[];
  contactPhone: string;
  whatsappPhone: string;
  assignedAgentName: string;
  privateOwnerName: string;
  privateOwnerPhone: string;
  privateCommissionPercent: string;
  privateInternalNotes: string;
  submitForApproval: boolean;
  existingStatus?: RealEstateProperty['status'];
  existingModerationStatus?: RealEstateProperty['moderationStatus'];
}

const emptyForm = (defaultCity: string, defaultPhone: string): FormState => ({
  title: '',
  description: '',
  category: 'house',
  purpose: 'sale',
  price: '',
  priceNegotiable: true,
  city: defaultCity || 'Lahore',
  area: '',
  society: '',
  address: '',
  areaValue: '5',
  areaUnit: 'marla',
  bedrooms: '3',
  bathrooms: '3',
  parkingSpaces: '1',
  images: [],
  amenities: ['Electricity', 'Water Supply'],
  contactPhone: defaultPhone || '',
  whatsappPhone: defaultPhone || '',
  assignedAgentName: '',
  privateOwnerName: '',
  privateOwnerPhone: '',
  privateCommissionPercent: '2',
  privateInternalNotes: '',
  submitForApproval: true,
});

export const RealEstatePropertiesPage: React.FC = () => {
  const { shop } = useDashboard();
  const [properties, setProperties] = useState<RealEstateProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [purposeFilter, setPurposeFilter] = useState<'' | RealEstatePurpose>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() =>
    emptyForm(shop?.city || '', shop?.ownerPhone || '')
  );

  const load = async () => {
    if (!shop?.id) return;
    setLoading(true);
    try {
      const list = await listShopProperties(shop.id);
      setProperties(list);
    } catch (err: any) {
      setError(err?.message || 'Could not load property listings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop?.id]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return properties.filter((p) => {
      if (purposeFilter && p.purpose !== purposeFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q) ||
        (p.society || '').toLowerCase().includes(q)
      );
    });
  }, [properties, search, purposeFilter]);

  if (!shop) return null;

  const openEdit = (p: RealEstateProperty) => {
    setForm({
      id: p.id,
      title: p.title,
      description: p.description,
      category: p.category,
      purpose: p.purpose,
      price: String(p.price),
      priceNegotiable: Boolean(p.priceNegotiable),
      city: p.city,
      area: p.area,
      society: p.society || '',
      address: p.address,
      areaValue: String(p.areaValue),
      areaUnit: p.areaUnit,
      bedrooms: p.bedrooms !== undefined ? String(p.bedrooms) : '',
      bathrooms: p.bathrooms !== undefined ? String(p.bathrooms) : '',
      parkingSpaces: p.parkingSpaces !== undefined ? String(p.parkingSpaces) : '',
      images: p.images || [],
      amenities: p.amenities || [],
      contactPhone: p.contactPhone || shop.ownerPhone || '',
      whatsappPhone: p.whatsappPhone || shop.ownerPhone || '',
      assignedAgentName: p.assignedAgentName || '',
      privateOwnerName: p.privateOwnerName || '',
      privateOwnerPhone: p.privateOwnerPhone || '',
      privateCommissionPercent:
        p.privateCommissionPercent !== undefined ? String(p.privateCommissionPercent) : '2',
      privateInternalNotes: p.privateInternalNotes || '',
      submitForApproval: p.status !== 'draft',
      existingStatus: p.status,
      existingModerationStatus: p.moderationStatus,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.city.trim() || !form.area.trim() || !Number(form.price)) {
      setError('Title, city, area, and a valid price in PKR are required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveShopProperty(
        shop.id,
        {
          id: form.id,
          agencySlug: shop.slug,
          agencyName: shop.name,
          title: form.title.trim(),
          description: form.description.trim(),
          category: form.category,
          purpose: form.purpose,
          price: Number(form.price),
          currency: 'PKR',
          priceNegotiable: form.priceNegotiable,
          city: form.city.trim(),
          area: form.area.trim(),
          society: form.society.trim() || undefined,
          address: form.address.trim() || `${form.area.trim()}, ${form.city.trim()}`,
          areaValue: Number(form.areaValue) || 0,
          areaUnit: form.areaUnit,
          bedrooms: form.bedrooms ? Number(form.bedrooms) : undefined,
          bathrooms: form.bathrooms ? Number(form.bathrooms) : undefined,
          parkingSpaces: form.parkingSpaces ? Number(form.parkingSpaces) : undefined,
          images: form.images,
          amenities: form.amenities,
          status:
            form.submitForApproval
              ? form.existingModerationStatus === 'approved' &&
                form.existingStatus &&
                ['published', 'under_offer', 'sold', 'rented'].includes(form.existingStatus)
                ? form.existingStatus
                : 'pending_approval'
              : 'draft',
          assignedAgentName: form.assignedAgentName.trim() || undefined,
          contactPhone: form.contactPhone.trim() || undefined,
          whatsappPhone: form.whatsappPhone.trim() || undefined,
          privateOwnerName: form.privateOwnerName.trim() || undefined,
          privateOwnerPhone: form.privateOwnerPhone.trim() || undefined,
          privateCommissionPercent: Number(form.privateCommissionPercent) || 0,
          privateInternalNotes: form.privateInternalNotes.trim() || undefined,
        },
        { agencyVerified: Boolean(shop.realEstateConfig?.agencyVerified) }
      );
      setModalOpen(false);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Failed to save property.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteShopProperty(shop.id, id);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete property.');
    }
  };

  const toggleAmenity = (item: string) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(item)
        ? prev.amenities.filter((a) => a !== item)
        : [...prev.amenities, item],
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Building2 className="w-6 h-6 text-[#065F46]" />
            Property Listings
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Only approved listings appear on the public marketplace. Owner phone and commission fields remain private.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <Link
            to={buildIndustryPublicPath(shop.slug, 'real_estate')}
            className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" /> View Agency Page
          </Link>
          <button
            type="button"
            onClick={() => {
              setForm(emptyForm(shop.city, shop.ownerPhone));
              setError(null);
              setModalOpen(true);
            }}
            className="px-4 py-2.5 bg-[#065F46] hover:bg-emerald-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Property
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, city, area or society..."
            className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs"
          />
        </div>
        <select
          value={purposeFilter}
          onChange={(e) => setPurposeFilter(e.target.value as any)}
          className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold"
        >
          <option value="">All Purposes</option>
          <option value="sale">For Sale</option>
          <option value="rent">For Rent</option>
        </select>
      </div>

      {loading ? (
        <div className="p-10 text-center text-xs text-slate-500 bg-white border border-slate-200 rounded-2xl">
          Loading property listings...
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-10 text-center bg-white border border-dashed border-slate-300 rounded-2xl space-y-2">
          <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-800">No properties yet</p>
          <p className="text-xs text-slate-500">
            Add your first house, plot, flat, commercial shop, or rental property to start collecting leads.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((prop) => {
            const approved = prop.moderationStatus === 'approved' && prop.status === 'published';
            return (
              <div
                key={prop.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/10] bg-slate-100 relative overflow-hidden">
                    {prop.images?.[0] ? (
                      <img
                        src={prop.images[0]}
                        alt={prop.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300">
                        <Building2 className="w-10 h-10" />
                      </div>
                    )}
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-slate-900/80 text-white text-[10px] font-bold uppercase">
                      For {prop.purpose}
                    </span>
                    <span
                      className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-md text-[10px] font-bold inline-flex items-center gap-1 ${
                        approved
                          ? 'bg-emerald-600 text-white'
                          : prop.moderationStatus === 'rejected'
                          ? 'bg-red-600 text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      {approved ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      {approved ? 'Published' : prop.moderationStatus === 'rejected' ? 'Rejected' : 'Pending Approval'}
                    </span>
                  </div>

                  <div className="p-4 space-y-2">
                    <h3 className="text-sm font-extrabold text-slate-900 line-clamp-1">{prop.title}</h3>
                    <p className="text-base font-extrabold text-[#065F46] tabular-nums">
                      {formatPKR(prop.price)}
                      {prop.purpose === 'rent' ? <span className="text-xs font-medium text-slate-500"> / mo</span> : null}
                    </p>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      {[prop.society, prop.area, prop.city].filter(Boolean).join(', ')}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      {prop.areaValue} {prop.areaUnit.replace('_', ' ')}
                      {prop.bedrooms ? ` · ${prop.bedrooms} Bed` : ''}
                      {prop.bathrooms ? ` · ${prop.bathrooms} Bath` : ''}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between gap-2 bg-slate-50/50">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(prop)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(prop.id)}
                      className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
                      aria-label="Delete property"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {approved && (
                    <Link
                      to={`/property/${prop.id}`}
                      className="text-xs font-semibold text-[#065F46] hover:underline inline-flex items-center gap-1"
                    >
                      View <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-extrabold text-slate-900">
                {form.id ? 'Edit Property Listing' : 'Add Property Listing'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Listing Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. 10 Marla Brand New House in DHA Phase 6"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Property Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as RealEstateCategory })}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white"
                >
                  {REAL_ESTATE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Purpose *</label>
                <select
                  value={form.purpose}
                  onChange={(e) => setForm({ ...form, purpose: e.target.value as RealEstatePurpose })}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="sale">For Sale</option>
                  <option value="rent">For Rent</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Price (PKR) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl tabular-nums"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Size *</label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    required
                    value={form.areaValue}
                    onChange={(e) => setForm({ ...form, areaValue: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit</label>
                  <select
                    value={form.areaUnit}
                    onChange={(e) => setForm({ ...form, areaUnit: e.target.value as RealEstateAreaUnit })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white"
                  >
                    {REAL_ESTATE_AREA_UNITS.map((u) => (
                      <option key={u.id} value={u.id}>{u.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">City *</label>
                <CitySelect value={form.city} onChange={(val) => setForm({ ...form, city: val })} required />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Area / Sector *</label>
                <input
                  required
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  placeholder="e.g. Gulberg III, Clifton Block 4"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Society / Project</label>
                <input
                  value={form.society}
                  onChange={(e) => setForm({ ...form, society: e.target.value })}
                  placeholder="e.g. DHA, Bahria Town"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Beds</label>
                  <input type="number" min="0" value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: e.target.value })} className="w-full px-2.5 py-2.5 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Baths</label>
                  <input type="number" min="0" value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: e.target.value })} className="w-full px-2.5 py-2.5 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Parking</label>
                  <input type="number" min="0" value={form.parkingSpaces} onChange={(e) => setForm({ ...form, parkingSpaces: e.target.value })} className="w-full px-2.5 py-2.5 border border-slate-200 rounded-xl" />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="sm:col-span-2">
                <ImageUploader
                  shopId={shop.id}
                  folder="products"
                  images={form.images}
                  onChange={(imgs) => setForm({ ...form, images: imgs })}
                  label="Property Photos"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1.5">Amenities</label>
                <div className="flex flex-wrap gap-2">
                  {REAL_ESTATE_AMENITIES.map((item) => {
                    const active = form.amenities.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleAmenity(item)}
                        className={`px-3 py-1.5 rounded-lg border text-[11px] font-semibold transition ${
                          active ? 'border-[#065F46] bg-emerald-50 text-[#065F46]' : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-2 p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
                <p className="font-bold text-amber-950">Private Agency Fields (Never Shown Publicly)</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    value={form.privateOwnerName}
                    onChange={(e) => setForm({ ...form, privateOwnerName: e.target.value })}
                    placeholder="Property Owner Name"
                    className="px-3 py-2 bg-white border border-amber-200 rounded-lg"
                  />
                  <input
                    value={form.privateOwnerPhone}
                    onChange={(e) => setForm({ ...form, privateOwnerPhone: e.target.value })}
                    placeholder="Owner Phone (Private)"
                    className="px-3 py-2 bg-white border border-amber-200 rounded-lg"
                  />
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={form.privateCommissionPercent}
                    onChange={(e) => setForm({ ...form, privateCommissionPercent: e.target.value })}
                    placeholder="Commission %"
                    className="px-3 py-2 bg-white border border-amber-200 rounded-lg"
                  />
                </div>
              </div>

              <label className="sm:col-span-2 flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.submitForApproval}
                  onChange={(e) => setForm({ ...form, submitForApproval: e.target.checked })}
                />
                Submit for Super Admin approval to publish on the public marketplace
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-[#065F46] hover:bg-emerald-900 disabled:opacity-50 text-white rounded-xl text-xs font-bold"
              >
                {saving ? 'Saving...' : 'Save Property'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
