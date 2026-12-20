import React, { useEffect, useState } from 'react';
import { Building2, CheckCircle2, Star, XCircle } from 'lucide-react';
import { RealEstateProperty } from '../types';
import {
  listAllRealEstatePropertiesForAdmin,
  moderateRealEstateProperty,
  toggleFeaturedPublicProperty,
} from '../services/realEstateService';
import { formatPKR } from '../data/seedData';

export const SuperAdminRealEstatePage: React.FC = () => {
  const [items, setItems] = useState<RealEstateProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await listAllRealEstatePropertiesForAdmin());
    } catch (err: any) {
      setError(err?.message || 'Unable to load property submissions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDecision = async (prop: RealEstateProperty, decision: 'approved' | 'rejected' | 'suspended') => {
    setBusyId(prop.id);
    setError(null);
    setNotice(null);
    try {
      await moderateRealEstateProperty(prop, decision);
      setNotice(`Listing "${prop.title}" marked as ${decision}.`);
      await load();
    } catch (err: any) {
      setError(err?.message || `Failed to update "${prop.title}".`);
    } finally {
      setBusyId(null);
    }
  };

  const handleFeatured = async (prop: RealEstateProperty) => {
    setBusyId(prop.id);
    setError(null);
    setNotice(null);
    try {
      await toggleFeaturedPublicProperty(prop, !prop.isFeatured);
      setNotice(`Listing "${prop.title}" ${!prop.isFeatured ? 'featured' : 'unfeatured'}.`);
      await load();
    } catch (err: any) {
      setError(err?.message || `Failed to update featured status for "${prop.title}".`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
          <Building2 className="w-6 h-6 text-[#065F46]" />
          Real Estate Moderation &amp; Approvals
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Approve, reject, suspend, or feature agency property listings. Only approved items sync to the public marketplace.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-medium">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500 bg-white border border-slate-200 rounded-2xl">
          Loading property submissions...
        </div>
      ) : items.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-500 bg-white border border-dashed border-slate-300 rounded-2xl">
          No real estate listings submitted yet.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="p-3 font-bold">Property</th>
                <th className="p-3 font-bold">Agency</th>
                <th className="p-3 font-bold">Price</th>
                <th className="p-3 font-bold">Status</th>
                <th className="p-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((prop) => (
                <tr key={prop.id}>
                  <td className="p-3">
                    <p className="font-bold text-slate-900">{prop.title}</p>
                    <p className="text-[11px] text-slate-500">{prop.area}, {prop.city} · {prop.purpose}</p>
                  </td>
                  <td className="p-3 text-slate-700">{prop.agencyName}</td>
                  <td className="p-3 font-bold tabular-nums">{formatPKR(prop.price)}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded-md border text-[11px] font-bold capitalize">
                      {prop.moderationStatus}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === prop.id}
                        onClick={() => handleDecision(prop, 'approved')}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === prop.id}
                        onClick={() => handleDecision(prop, 'rejected')}
                        className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                      <button
                        type="button"
                        disabled={busyId === prop.id || prop.moderationStatus !== 'approved'}
                        onClick={() => handleFeatured(prop)}
                        className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 disabled:opacity-40 ${
                          prop.isFeatured
                            ? 'bg-amber-50 border-amber-300 text-amber-800'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" /> {prop.isFeatured ? 'Featured' : 'Feature'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
