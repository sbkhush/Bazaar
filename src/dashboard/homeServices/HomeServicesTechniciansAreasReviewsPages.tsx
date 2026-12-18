import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Edit2,
  Loader2,
  MapPin,
  Plus,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import { ALL_PAKISTAN_PROVINCES } from '../../data/pakistanHierarchy';
import type {
  HomeServiceAreaEntry,
  HomeServiceCustomLocation,
  HomeServiceReview,
  HomeServiceTechnician,
} from '../../types/homeServices';
import {
  resolveProviderTierLimits,
  slugifyServiceValue,
} from '../../utils/homeServicesDomain';
import {
  deleteProviderTechnician,
  getHomeServiceMarketplaceSettings,
  getHomeServiceSettings,
  listCustomServiceLocations,
  listProviderReviews,
  listProviderTechnicians,
  replyToServiceReview,
  saveHomeServiceSettings,
  saveProviderTechnician,
  submitMarketplaceReport,
} from '../../services/homeServicesService';

export const HomeServicesTechniciansPage: React.FC = () => {
  const { shopId, shop, plan } = useDashboard();
  const [techs, setTechs] = useState<HomeServiceTechnician[]>([]);
  const [maxTechs, setMaxTechs] = useState(-1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<HomeServiceTechnician | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'manager' | 'technician'>('technician');
  const [skillsText, setSkillsText] = useState('');
  const [areasText, setAreasText] = useState('');
  const [workingHours, setWorkingHours] = useState('09:00 AM - 08:00 PM');
  const [availabilityStatus, setAvailabilityStatus] = useState<'available' | 'busy' | 'on_leave'>('available');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      const [list, market] = await Promise.all([
        listProviderTechnicians(shopId),
        getHomeServiceMarketplaceSettings(),
      ]);
      setTechs(list);
      const limits = resolveProviderTierLimits({
        planSlug: plan?.slug || plan?.id,
        adminConfig: shop?.homeServicesConfig,
        marketplaceSettings: market,
      });
      setMaxTechs(limits.maxTechnicians);
    } catch (err: any) {
      setError(err?.message || 'Could not load technicians.');
    } finally {
      setLoading(false);
    }
  }, [shopId, plan?.slug, plan?.id, shop?.homeServicesConfig]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setEmail('');
    setRole('technician');
    setSkillsText('');
    setAreasText(shop?.city || '');
    setWorkingHours('09:00 AM - 08:00 PM');
    setAvailabilityStatus('available');
    setIsActive(true);
    setError(null);
    setShowModal(true);
  };

  const openEdit = (t: HomeServiceTechnician) => {
    setEditing(t);
    setName(t.name);
    setPhone(t.phone);
    setEmail(t.email || '');
    setRole(t.role);
    setSkillsText((t.skills || []).join(', '));
    setAreasText((t.serviceAreas || []).join(', '));
    setWorkingHours(t.workingHours || '09:00 AM - 08:00 PM');
    setAvailabilityStatus(t.availabilityStatus);
    setIsActive(t.isActive);
    setError(null);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId) return;
    setSaving(true);
    setError(null);
    try {
      await saveProviderTechnician(
        shopId,
        {
          id: editing?.id,
          createdAt: editing?.createdAt,
          completedJobsCount: editing?.completedJobsCount,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          role,
          skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
          assignedServiceIds: editing?.assignedServiceIds || [],
          serviceAreas: areasText.split(',').map((s) => s.trim()).filter(Boolean),
          workingHours: workingHours.trim(),
          availabilityStatus,
          isActive,
        },
        editing ? -1 : maxTechs
      );
      setShowModal(false);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Could not save technician.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900">
            <Users className="h-5 w-5 text-teal-700" />
            Technicians &amp; Field Staff
          </h1>
          <p className="text-xs text-slate-600">
            Manage workers, skills, availability, and completed job counts.
            {maxTechs >= 0 && (
              <span className="ml-2 font-semibold text-teal-700">
                ({techs.length} / {maxTechs} used)
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white"
        >
          <Plus className="h-4 w-4" /> Add Technician
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
          <AlertTriangle className="h-4 w-4" />
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[180px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
        </div>
      ) : techs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          No technicians added yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {techs.map((t) => (
            <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{t.name}</h3>
                  <p className="text-[11px] text-slate-500">
                    {t.phone} · <span className="capitalize">{t.role}</span>
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold capitalize text-emerald-700">
                  {t.availabilityStatus.replace('_', ' ')}
                </span>
              </div>
              {t.skills?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {t.skills.map((s) => (
                    <span key={s} className="rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-700">
                      {s}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                <span className="text-slate-500">{t.completedJobsCount || 0} completed jobs</span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => openEdit(t)} className="rounded p-1 hover:bg-slate-100">
                    <Edit2 className="h-3.5 w-3.5 text-slate-600" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteProviderTechnician(shopId, t.id);
                      await load();
                    }}
                    className="rounded p-1 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? 'Edit Technician' : 'Add Technician'}
              </h2>
              <button type="button" onClick={() => setShowModal(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-3">
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name *" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile *" className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (optional)" className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={role} onChange={(e) => setRole(e.target.value as any)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
                  <option value="technician">Technician</option>
                  <option value="manager">Manager</option>
                </select>
                <select value={availabilityStatus} onChange={(e) => setAvailabilityStatus(e.target.value as any)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
                  <option value="available">Available</option>
                  <option value="busy">Busy</option>
                  <option value="on_leave">On Leave</option>
                </select>
              </div>
              <input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} placeholder="Skills (comma-separated: AC, Wiring, Gas)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
              <input value={areasText} onChange={(e) => setAreasText(e.target.value)} placeholder="Areas (comma-separated: DHA, Gulberg)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
              <input value={workingHours} onChange={(e) => setWorkingHours(e.target.value)} placeholder="Working Hours" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                Active staff member
              </label>
              <button type="submit" disabled={saving} className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white">
                {saving ? 'Saving...' : 'Save Technician'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const HomeServicesAreasPage: React.FC = () => {
  const { shopId, shop } = useDashboard();
  const [areas, setAreas] = useState<HomeServiceAreaEntry[]>([]);
  const [customLocations, setCustomLocations] = useState<HomeServiceCustomLocation[]>([]);
  const [province, setProvince] = useState(shop?.province || 'Punjab');
  const [city, setCity] = useState(shop?.city || 'Lahore');
  const [area, setArea] = useState('');
  const [society, setSociety] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!shopId) return;
    Promise.all([getHomeServiceSettings(shopId), listCustomServiceLocations(false)])
      .then(([s, locs]) => {
        setAreas(s.coverageAreas || []);
        setCustomLocations(locs);
      })
      .catch(() => {});
  }, [shopId]);

  const persist = async (next: HomeServiceAreaEntry[]) => {
    if (!shopId) return;
    setSaving(true);
    setNotice(null);
    try {
      await saveHomeServiceSettings(shopId, { coverageAreas: next });
      setAreas(next);
      setNotice('Service coverage areas saved.');
    } finally {
      setSaving(false);
    }
  };

  const addArea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!city.trim()) return;
    const label = [society.trim(), area.trim(), city.trim()].filter(Boolean).join(', ');
    const entry: HomeServiceAreaEntry = {
      id: `ar_${Date.now()}_${slugifyServiceValue(label).slice(0, 16)}`,
      province,
      city: city.trim(),
      area: area.trim() || undefined,
      housingSociety: society.trim() || undefined,
      label,
      isActive: true,
    };
    setArea('');
    setSociety('');
    await persist([...areas, entry]);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <MapPin className="h-5 w-5 text-teal-700" />
          Service Coverage Areas
        </h1>
        <p className="text-xs text-slate-600">
          Define provinces, cities, localities, and housing societies where you provide on-site visits.
        </p>
      </div>

      {notice && <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</div>}

      <form onSubmit={addArea} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-5">
        <select value={province} onChange={(e) => setProvince(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
          {ALL_PAKISTAN_PROVINCES.map((p) => (
            <option key={p.slug} value={p.nameEn}>{p.nameEn}</option>
          ))}
        </select>
        <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City / Town *" className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
        <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Area / Tehsil" className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
        <input value={society} onChange={(e) => setSociety(e.target.value)} placeholder="Housing Society" className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
        <button type="submit" disabled={saving} className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-bold text-white">
          + Add Area
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {areas.map((a) => (
          <div key={a.id} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-sm">
            <MapPin className="h-3.5 w-3.5 text-teal-600" />
            <span>{a.label} ({a.province})</span>
            <button
              type="button"
              onClick={() => persist(areas.filter((x) => x.id !== a.id))}
              className="text-slate-400 hover:text-rose-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {areas.length === 0 && <p className="text-xs text-slate-500">No coverage areas configured yet.</p>}
      </div>

      {customLocations.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-xs font-bold text-slate-800">Quick Add Platform Locations</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {customLocations.slice(0, 20).map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() =>
                  persist([
                    ...areas,
                    {
                      id: `ar_${loc.id}`,
                      province: loc.province,
                      city: loc.city,
                      area: loc.area,
                      housingSociety: loc.housingSociety,
                      label: [loc.housingSociety, loc.area, loc.city].filter(Boolean).join(', '),
                      isActive: true,
                    },
                  ])
                }
                className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] text-slate-700 hover:bg-teal-50 hover:text-teal-700"
              >
                + {loc.area || loc.city}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const HomeServicesReviewsPage: React.FC = () => {
  const { shopId } = useDashboard();
  const [reviews, setReviews] = useState<HomeServiceReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      setReviews(await listProviderReviews(shopId, true));
    } finally {
      setLoading(false);
    }
  }, [shopId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <Star className="h-5 w-5 text-amber-500" />
          Verified Reviews
        </h1>
        <p className="text-xs text-slate-600">
          Reviews are tied to completed bookings. Respond professionally or flag abusive content for Super Admin moderation.
        </p>
      </div>

      {notice && <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</div>}

      {loading ? (
        <div className="flex min-h-[160px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          No verified customer reviews yet.
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {r.customerName}{' '}
                    <span className="ml-1 text-xs font-normal text-slate-500">
                      ({r.bookingNumber} · {r.serviceTitle})
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-amber-600">
                    {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)} ({r.rating}.0)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await submitMarketplaceReport({
                      targetType: 'review',
                      targetId: r.id,
                      shopId,
                      targetName: `${r.customerName} review`,
                      reason: 'Flagged by service provider for moderation review',
                    });
                    setNotice('Review reported to Super Admin for moderation.');
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-rose-600"
                >
                  Report
                </button>
              </div>
              <p className="mt-2 text-sm text-slate-700">{r.comment}</p>
              {r.providerResponse ? (
                <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                  <strong>Your Reply:</strong> {r.providerResponse}
                </div>
              ) : (
                <div className="mt-3 flex gap-2">
                  <input
                    value={replyDrafts[r.id] || ''}
                    onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))}
                    placeholder="Write a polite reply..."
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const text = (replyDrafts[r.id] || '').trim();
                      if (!text) return;
                      await replyToServiceReview(shopId, r.id, text);
                      setNotice('Reply published.');
                      await load();
                    }}
                    className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Reply
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
