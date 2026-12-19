import React, { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { CheckCircle2, ExternalLink, Settings } from 'lucide-react';
import { db } from '../../firebase/config';
import { useDashboard } from '../DashboardContext';

export const RealEstateSettingsPage: React.FC = () => {
  const { shop, refreshDashboard } = useDashboard();
  const [licenseNumber, setLicenseNumber] = useState(shop?.realEstateConfig?.licenseNumber || '');
  const [tagline, setTagline] = useState(shop?.realEstateConfig?.tagline || '');
  const [defaultCommissionPercent, setDefaultCommissionPercent] = useState(
    String(shop?.realEstateConfig?.defaultCommissionPercent ?? 2)
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  if (!shop) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await updateDoc(doc(db, 'shops', shop.id), {
        realEstateConfig: {
          ...(shop.realEstateConfig || {}),
          licenseNumber: licenseNumber.trim(),
          tagline: tagline.trim(),
          defaultCommissionPercent: Math.max(0, Number(defaultCommissionPercent) || 2),
        },
        updatedAt: new Date().toISOString(),
      });
      await refreshDashboard();
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Settings className="w-6 h-6 text-[#065F46]" />
          Agency Settings
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Configure brokerage defaults and view your public agency URL.
        </p>
      </div>

      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          <p className="font-bold text-emerald-950">Public Agency Portal</p>
          <p className="font-mono text-emerald-800 mt-0.5">https://sbkhush.com/agency/{shop.slug}</p>
        </div>
        <a
          href={`/agency/${shop.slug}`}
          target="_blank"
          rel="noreferrer"
          className="px-4 py-2 bg-[#065F46] text-white rounded-xl font-bold inline-flex items-center gap-1.5"
        >
          Open Portal <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 text-xs">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Agency Tagline</label>
          <input
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Trusted residential & commercial property advisors"
            className="w-full px-3 py-2.5 border border-slate-200 rounded-xl"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">License / Registration Number</label>
          <input
            value={licenseNumber}
            onChange={(e) => setLicenseNumber(e.target.value)}
            placeholder="Optional association or registration ID"
            className="w-full px-3 py-2.5 border border-slate-200 rounded-xl"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Default Commission Rate (%)</label>
          <input
            type="number"
            min="0"
            max="100"
            step="0.5"
            value={defaultCommissionPercent}
            onChange={(e) => setDefaultCommissionPercent(e.target.value)}
            className="w-full px-3 py-2.5 border border-slate-200 rounded-xl tabular-nums"
          />
        </div>
        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> Saved
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-[#065F46] hover:bg-emerald-900 disabled:opacity-50 text-white rounded-xl font-bold"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};
