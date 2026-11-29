import React, { useEffect, useState } from 'react';
import { Edit2, Loader2, Plus, Trash2, UserCheck, X } from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import {
  deleteBarberStaffProfile,
  getBarberStaff,
  saveBarberStaffProfile,
} from '../../services/barberService';
import { BarberStaffProfile } from '../../types';
import { useToast } from '../../components/common/Toast';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const BarberStaffPage: React.FC = () => {
  const { shopId, isReadOnly, isExpired, isSuspended } = useDashboard();
  const { showToast } = useToast();
  const canEdit = !isReadOnly && !isExpired && !isSuspended;

  const [staff, setStaff] = useState<BarberStaffProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<BarberStaffProfile> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      setStaff(await getBarberStaff(shopId));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [shopId]);

  const toggleDay = (day: string) => {
    if (!editing) return;
    const current = editing.availableDays || [];
    const next = current.includes(day) ? current.filter((d) => d !== day) : [...current, day];
    setEditing({ ...editing, availableDays: next });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !canEdit || !editing.name?.trim() || !editing.specialty?.trim()) return;
    setSaving(true);
    try {
      await saveBarberStaffProfile(shopId, {
        ...editing,
        name: editing.name.trim(),
        specialty: editing.specialty.trim(),
      });
      setEditing(null);
      showToast('Barber profile saved.', 'success');
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save barber profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (b: BarberStaffProfile) => {
    if (!canEdit) return;
    try {
      await deleteBarberStaffProfile(shopId, b.id);
      showToast(`Removed ${b.name}.`, 'success');
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Could not remove barber.', 'error');
    }
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Barber Profiles &amp; Shifts</h2>
          <p className="text-slate-500 mt-0.5">
            Showcase your senior stylists and shift timings on your public booking page.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() =>
              setEditing({
                name: '',
                specialty: 'Master Fade & Beard Artist',
                experienceYears: 3,
                phone: '',
                shiftTimings: '10:00 AM – 10:00 PM',
                availableDays: [...DAYS],
                bio: '',
                isActive: true,
              })
            }
            className="px-4 py-2 bg-[#065F46] text-white rounded-xl font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Barber
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-16 flex justify-center items-center gap-2 text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading barber roster...
        </div>
      ) : staff.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <UserCheck className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-900">No Barbers Added Yet</p>
          <p className="text-slate-500">
            Add barbers so customers can pick their preferred stylist during booking.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {staff.map((b) => (
            <div
              key={b.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">{b.name}</h3>
                    <p className="text-[11px] font-semibold text-[#065F46]">{b.specialty}</p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                      b.isActive
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  >
                    {b.isActive ? 'Active' : 'Off'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  {b.shiftTimings || '10:00 AM – 10:00 PM'}
                  {b.experienceYears ? ` · ${b.experienceYears}+ yrs exp` : ''}
                </p>
                {b.bio && <p className="text-[11px] text-slate-600">{b.bio}</p>}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <span className="text-[10px] text-slate-400">
                  {(b.availableDays || DAYS).join(', ')}
                </span>
                {canEdit && (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditing({ ...b })}
                      className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(b)}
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
                {editing.id ? 'Edit Barber Profile' : 'Add Barber Profile'}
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
                placeholder="Barber Name *"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
              <input
                required
                value={editing.specialty || ''}
                onChange={(e) => setEditing({ ...editing, specialty: e.target.value })}
                placeholder="Specialty (e.g. Skin Fade & Beard Craft) *"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min="0"
                  value={editing.experienceYears ?? 3}
                  onChange={(e) =>
                    setEditing({ ...editing, experienceYears: Number(e.target.value) })
                  }
                  placeholder="Experience (yrs)"
                  className="px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
                />
                <input
                  value={editing.phone || ''}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                  placeholder="Phone (03XX...)"
                  className="px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <input
                value={editing.shiftTimings || ''}
                onChange={(e) => setEditing({ ...editing, shiftTimings: e.target.value })}
                placeholder="Shift Timings (e.g. 11:00 AM – 10:00 PM)"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
              <div>
                <p className="text-[11px] font-semibold text-slate-600 mb-1.5">Available Days</p>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map((day) => {
                    const active = (editing.availableDays || []).includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>
              <textarea
                rows={2}
                value={editing.bio || ''}
                onChange={(e) => setEditing({ ...editing, bio: e.target.value })}
                placeholder="Short bio..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={editing.isActive !== false}
                  onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                />
                Show on Public Booking Page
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
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
