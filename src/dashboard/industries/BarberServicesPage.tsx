import React, { useEffect, useState } from 'react';
import { Edit2, Loader2, Plus, Scissors, Sparkles, Trash2, X } from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import {
  BARBER_PRESET_SERVICES,
  deleteBarberService,
  getBarberServices,
  saveBarberService,
} from '../../services/barberService';
import { BarberService } from '../../types';
import { formatPKR } from '../../data/seedData';
import { useToast } from '../../components/common/Toast';

const SERVICE_CATEGORIES: BarberService['category'][] = [
  'Haircut',
  'Beard & Shave',
  'Facial & Skincare',
  'Hair Color & Styling',
  'Grooming Package',
  'Other',
];

export const BarberServicesPage: React.FC = () => {
  const { shopId, isReadOnly, isExpired, isSuspended } = useDashboard();
  const { showToast } = useToast();
  const canEdit = !isReadOnly && !isExpired && !isSuspended;

  const [services, setServices] = useState<BarberService[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<BarberService> | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const load = async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      setServices(await getBarberServices(shopId));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [shopId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !canEdit || !editing.name?.trim()) return;
    setSaving(true);
    try {
      await saveBarberService(shopId, {
        ...editing,
        name: editing.name.trim(),
        price: Number(editing.price || 0),
        durationMinutes: Number(editing.durationMinutes || 30),
      });
      setEditing(null);
      showToast('Salon service saved & synced to public menu.', 'success');
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save service.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (svc: BarberService) => {
    if (!canEdit) return;
    try {
      await deleteBarberService(shopId, svc.id);
      showToast(`Removed "${svc.name}".`, 'success');
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Could not remove service.', 'error');
    }
  };

  const handleSeedPresets = async () => {
    if (!canEdit) return;
    setSeeding(true);
    try {
      const existing = new Set(services.map((s) => s.name.toLowerCase()));
      for (let i = 0; i < BARBER_PRESET_SERVICES.length; i++) {
        const preset = BARBER_PRESET_SERVICES[i];
        if (!existing.has(preset.name.toLowerCase())) {
          await saveBarberService(shopId, { ...preset, isActive: true, order: i + 1 });
        }
      }
      showToast('Standard Pakistani salon services added.', 'success');
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Could not import preset services.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Grooming Services &amp; Rates</h2>
          <p className="text-slate-500 mt-0.5">
            Active services automatically publish to your public salon booking page.
          </p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            {services.length === 0 && (
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedPresets}
                className="px-3.5 py-2 border border-slate-200 bg-white rounded-xl font-bold inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#065F46]" />
                {seeding ? 'Adding...' : 'Load Preset Salon Menu'}
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                setEditing({
                  name: '',
                  category: 'Haircut',
                  price: 700,
                  durationMinutes: 30,
                  description: '',
                  isActive: true,
                })
              }
              className="px-4 py-2 bg-[#065F46] text-white rounded-xl font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Service
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-16 flex justify-center items-center gap-2 text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading services...
        </div>
      ) : services.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <Scissors className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-900">No Grooming Services Configured</p>
          <p className="text-slate-500 max-w-md mx-auto">
            Add haircuts, beard trims, facials, and groom packages or load preset Pakistani salon rates.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((svc) => (
            <div
              key={svc.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#065F46]">
                      {svc.category}
                    </span>
                    <h3 className="text-sm font-extrabold text-slate-900">{svc.name}</h3>
                  </div>
                  <span className="text-sm font-extrabold text-slate-900 tabular-nums shrink-0">
                    {formatPKR(svc.price)}
                  </span>
                </div>
                {svc.description && (
                  <p className="text-[11px] text-slate-500 leading-relaxed">{svc.description}</p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {svc.durationMinutes} mins · {svc.isActive ? 'Public' : 'Hidden'}
                </span>
                {canEdit && (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditing({ ...svc })}
                      className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(svc)}
                      className="p-1.5 border border-red-200 text-red-600 rounded-lg hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editing.id ? 'Edit Service' : 'Add Salon Service'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <input
                required
                value={editing.name || ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="Service Name *"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
              <select
                value={editing.category || 'Haircut'}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    category: e.target.value as BarberService['category'],
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Price (PKR) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editing.price ?? 0}
                    onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min="5"
                    value={editing.durationMinutes ?? 30}
                    onChange={(e) =>
                      setEditing({ ...editing, durationMinutes: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>
              </div>
              <textarea
                rows={2}
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="Description shown on public menu..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={editing.isActive !== false}
                  onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                />
                Publish on Public Booking Menu
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-[#065F46] text-white rounded-lg font-bold"
              >
                {saving ? 'Saving...' : 'Save Service'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
