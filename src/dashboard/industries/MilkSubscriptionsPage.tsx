import React, { useEffect, useState } from 'react';
import {
  CalendarRange,
  CheckCircle2,
  Edit2,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import {
  DAIRY_UNITS,
  MILK_PRESET_PLANS,
  deleteMilkSubscriptionPlan,
  estimateMonthlyDairyCost,
  getMilkSubscriptionPlans,
  getMilkSubscriptions,
  saveMilkCustomerSubscription,
  saveMilkSubscriptionPlan,
  updateMilkSubscriptionStatus,
} from '../../services/milkShopService';
import {
  MilkCustomerSubscription,
  MilkFrequency,
  MilkShift,
  MilkSubscriptionPlan,
  MilkSubscriptionStatus,
} from '../../types';
import { formatPKR } from '../../data/seedData';
import { useToast } from '../../components/common/Toast';

export const MilkSubscriptionsPage: React.FC = () => {
  const { shopId, isReadOnly, isExpired, isSuspended } = useDashboard();
  const { showToast } = useToast();
  const canEdit = !isReadOnly && !isExpired && !isSuspended;

  const [tab, setTab] = useState<'subscribers' | 'plans'>('subscribers');
  const [plans, setPlans] = useState<MilkSubscriptionPlan[]>([]);
  const [subscriptions, setSubscriptions] = useState<MilkCustomerSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingPlan, setEditingPlan] = useState<Partial<MilkSubscriptionPlan> | null>(null);
  const [editingSub, setEditingSub] = useState<Partial<MilkCustomerSubscription> | null>(null);

  const load = async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      const [p, s] = await Promise.all([
        getMilkSubscriptionPlans(shopId).catch(() => []),
        getMilkSubscriptions(shopId).catch(() => []),
      ]);
      setPlans(p);
      setSubscriptions(s);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [shopId]);

  const handleSeedPresetPlans = async () => {
    if (!canEdit) return;
    setSaving(true);
    try {
      const existing = new Set(plans.map((p) => p.name.toLowerCase()));
      for (const preset of MILK_PRESET_PLANS) {
        if (!existing.has(preset.name.toLowerCase())) {
          await saveMilkSubscriptionPlan(shopId, { ...preset, isActive: true });
        }
      }
      showToast('Standard dairy subscription plans added.', 'success');
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Could not load preset plans.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan || !canEdit || !editingPlan.name?.trim() || !editingPlan.productName?.trim()) {
      return;
    }
    setSaving(true);
    try {
      await saveMilkSubscriptionPlan(shopId, {
        ...editingPlan,
        name: editingPlan.name.trim(),
        productName: editingPlan.productName.trim(),
        pricePerDelivery: Number(editingPlan.pricePerDelivery || 0),
      });
      setEditingPlan(null);
      showToast('Milk subscription plan saved & synced publicly.', 'success');
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save plan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePlan = async (plan: MilkSubscriptionPlan) => {
    if (!canEdit) return;
    try {
      await deleteMilkSubscriptionPlan(shopId, plan.id);
      showToast(`Deleted "${plan.name}".`, 'success');
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete plan.', 'error');
    }
  };

  const handleSaveSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !editingSub ||
      !canEdit ||
      !editingSub.customerName?.trim() ||
      !editingSub.customerPhone?.trim() ||
      !editingSub.deliveryAddress?.trim()
    ) {
      return;
    }
    setSaving(true);
    try {
      await saveMilkCustomerSubscription(shopId, {
        ...editingSub,
        customerName: editingSub.customerName.trim(),
        customerPhone: editingSub.customerPhone.trim(),
        deliveryAddress: editingSub.deliveryAddress.trim(),
        productName: editingSub.productName?.trim() || 'Pure Buffalo Milk',
        unitPrice: Number(editingSub.unitPrice || 0),
      });
      setEditingSub(null);
      showToast('Customer milk subscription saved.', 'success');
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save subscription.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (
    sub: MilkCustomerSubscription,
    nextStatus: MilkSubscriptionStatus
  ) => {
    if (!canEdit) return;
    try {
      await updateMilkSubscriptionStatus(shopId, sub.id, nextStatus);
      showToast(`${sub.customerName} subscription is now ${nextStatus}.`, 'success');
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Could not update status.', 'error');
    }
  };

  const applyPlanToSub = (planId: string) => {
    const matched = plans.find((p) => p.id === planId);
    if (!matched || !editingSub) return;
    const perUnit =
      matched.quantityPerDelivery > 0
        ? Math.round(matched.pricePerDelivery / matched.quantityPerDelivery)
        : matched.pricePerDelivery;
    setEditingSub({
      ...editingSub,
      planId: matched.id,
      planName: matched.name,
      productName: matched.productName,
      unit: matched.unit,
      quantityPerDelivery: matched.quantityPerDelivery,
      unitPrice: perUnit,
      frequency: matched.frequency,
      shift: matched.shift,
    });
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            Milk Subscriptions &amp; Delivery Plans
          </h2>
          <p className="text-slate-500 mt-0.5">
            Publish recurring dairy plans publicly and manage active household milk deliveries.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setTab('subscribers')}
              className={`px-3.5 py-2 font-bold ${
                tab === 'subscribers' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              Subscribers ({subscriptions.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('plans')}
              className={`px-3.5 py-2 font-bold ${
                tab === 'plans' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              Public Plans ({plans.length})
            </button>
          </div>
          {canEdit && tab === 'subscribers' && (
            <button
              type="button"
              onClick={() =>
                setEditingSub({
                  customerName: '',
                  customerPhone: '',
                  deliveryAddress: '',
                  deliveryArea: '',
                  productName: plans[0]?.productName || 'Pure Buffalo Milk',
                  planId: plans[0]?.id,
                  planName: plans[0]?.name || 'Daily Fresh Milk',
                  unit: plans[0]?.unit || 'Litre',
                  quantityPerDelivery: plans[0]?.quantityPerDelivery || 1,
                  unitPrice: plans[0]
                    ? Math.round(plans[0].pricePerDelivery / (plans[0].quantityPerDelivery || 1))
                    : 240,
                  frequency: plans[0]?.frequency || 'daily',
                  shift: plans[0]?.shift || 'morning',
                  startDate: new Date().toISOString().slice(0, 10),
                  status: 'Active',
                })
              }
              className="px-4 py-2 bg-[#065F46] text-white rounded-xl font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Subscriber
            </button>
          )}
          {canEdit && tab === 'plans' && (
            <button
              type="button"
              onClick={() =>
                setEditingPlan({
                  name: '',
                  productName: 'Pure Buffalo Milk',
                  frequency: 'daily',
                  unit: 'Litre',
                  quantityPerDelivery: 1,
                  pricePerDelivery: 240,
                  shift: 'morning',
                  description: '',
                  isActive: true,
                })
              }
              className="px-4 py-2 bg-[#065F46] text-white rounded-xl font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Milk Plan
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center items-center gap-2 text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading dairy subscriptions...
        </div>
      ) : tab === 'subscribers' ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {subscriptions.length === 0 ? (
            <div className="py-16 text-center text-slate-500 space-y-2">
              <CalendarRange className="w-7 h-7 mx-auto text-slate-300" />
              <p>No milk subscribers yet. Add a subscriber or share your public dairy storefront.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Customer &amp; Area</th>
                    <th className="px-4 py-3">Daily / Recurring Plan</th>
                    <th className="px-4 py-3 text-right">Rate</th>
                    <th className="px-4 py-3 text-right">Due Balance</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subscriptions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">
                          {sub.customerName}{' '}
                          <span className="font-mono text-[11px] text-slate-400">
                            · {sub.subscriptionCode}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {sub.customerPhone} ·{' '}
                          {sub.deliveryArea ? `${sub.deliveryArea}, ` : ''}
                          {sub.deliveryAddress}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {sub.quantityPerDelivery} {sub.unit} {sub.productName}
                        </p>
                        <p className="text-[11px] text-slate-500 capitalize">
                          {sub.frequency} · {sub.shift} shift
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums">
                        {formatPKR(sub.unitPrice)}/{sub.unit}
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-red-700 tabular-nums">
                        {formatPKR(sub.outstandingBalance || 0)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${
                            sub.status === 'Active'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : sub.status === 'Pending'
                              ? 'bg-amber-50 border-amber-200 text-amber-800'
                              : 'bg-slate-100 border-slate-200 text-slate-600'
                          }`}
                        >
                          {sub.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {canEdit && (
                          <div className="inline-flex items-center gap-1.5">
                            {sub.status === 'Pending' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(sub, 'Active')}
                                className="px-2.5 py-1 bg-[#065F46] text-white rounded-md text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3 h-3" /> Approve
                              </button>
                            )}
                            {sub.status === 'Active' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(sub, 'Paused')}
                                className="px-2 py-1 border border-slate-200 text-slate-700 rounded-md text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <PauseCircle className="w-3 h-3" /> Pause
                              </button>
                            )}
                            {sub.status === 'Paused' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(sub, 'Active')}
                                className="px-2 py-1 border border-emerald-200 text-emerald-800 rounded-md text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <PlayCircle className="w-3 h-3" /> Resume
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setEditingSub({ ...sub })}
                              className="p-1 border border-slate-200 rounded-md hover:bg-slate-50"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {canEdit && plans.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
              <p className="text-sm font-bold text-slate-900">No Milk Subscription Plans Yet</p>
              <p className="text-slate-500 max-w-md mx-auto">
                Publish daily buffalo milk, cow milk, and weekend dahi/butter packs to your public
                storefront.
              </p>
              <button
                type="button"
                disabled={saving}
                onClick={handleSeedPresetPlans}
                className="px-4 py-2 bg-[#065F46] text-white rounded-xl font-bold inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> Load Preset Dairy Plans
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {plans.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#065F46]">
                        {p.frequency} · {p.shift === 'both' ? 'Morning & Evening' : `${p.shift} shift`}
                      </span>
                      <h3 className="text-sm font-extrabold text-slate-900">{p.name}</h3>
                    </div>
                    <span className="font-extrabold text-slate-900 tabular-nums shrink-0">
                      {formatPKR(p.pricePerDelivery)}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-slate-600">
                    {p.quantityPerDelivery} {p.unit} {p.productName} · Est.{' '}
                    <span className="tabular-nums">
                      {formatPKR(
                        p.monthlyEstimate ??
                          estimateMonthlyDairyCost(p.pricePerDelivery, p.frequency, p.shift)
                      )}
                      /mo
                    </span>
                  </p>
                  {p.description && <p className="text-[11px] text-slate-500">{p.description}</p>}
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="text-[11px] text-slate-400">
                    {p.isActive ? 'Published' : 'Hidden'}
                  </span>
                  {canEdit && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingPlan({ ...p })}
                        className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePlan(p)}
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
        </div>
      )}

      {/* Edit/Create Plan Modal */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePlan}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingPlan.id ? 'Edit Milk Plan' : 'New Milk Plan'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                required
                value={editingPlan.name || ''}
                onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                placeholder="Plan Title (e.g. Daily Morning 1L Buffalo Milk) *"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
              <input
                required
                value={editingPlan.productName || ''}
                onChange={(e) => setEditingPlan({ ...editingPlan, productName: e.target.value })}
                placeholder="Product Name (e.g. Pure Buffalo Milk) *"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={editingPlan.quantityPerDelivery ?? 1}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      quantityPerDelivery: Number(e.target.value),
                    })
                  }
                  placeholder="Qty"
                  className="px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
                />
                <select
                  value={editingPlan.unit || 'Litre'}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      unit: e.target.value as MilkSubscriptionPlan['unit'],
                    })
                  }
                  className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {DAIRY_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  required
                  value={editingPlan.pricePerDelivery ?? 240}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      pricePerDelivery: Number(e.target.value),
                    })
                  }
                  placeholder="PKR / Drop"
                  className="px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={editingPlan.frequency || 'daily'}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      frequency: e.target.value as MilkFrequency,
                    })
                  }
                  className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
                <select
                  value={editingPlan.shift || 'morning'}
                  onChange={(e) =>
                    setEditingPlan({ ...editingPlan, shift: e.target.value as MilkShift })
                  }
                  className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="morning">Morning</option>
                  <option value="evening">Evening</option>
                  <option value="both">Morning &amp; Evening</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={editingPlan.description || ''}
                onChange={(e) => setEditingPlan({ ...editingPlan, description: e.target.value })}
                placeholder="Delivery window or purity note..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={editingPlan.isActive !== false}
                  onChange={(e) => setEditingPlan({ ...editingPlan, isActive: e.target.checked })}
                />
                Publish Plan on Storefront
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-[#065F46] text-white rounded-lg font-bold"
              >
                {saving ? 'Saving...' : 'Save Plan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit/Create Subscriber Modal */}
      {editingSub && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSub}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingSub.id ? 'Edit Customer Subscription' : 'Add Milk Subscriber'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingSub(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              {plans.length > 0 && (
                <select
                  value={editingSub.planId || ''}
                  onChange={(e) => applyPlanToSub(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">Custom Plan</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatPKR(p.pricePerDelivery)}
                    </option>
                  ))}
                </select>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={editingSub.customerName || ''}
                  onChange={(e) => setEditingSub({ ...editingSub, customerName: e.target.value })}
                  placeholder="Customer Name *"
                  className="px-3 py-2 border border-slate-200 rounded-lg"
                />
                <input
                  required
                  value={editingSub.customerPhone || ''}
                  onChange={(e) => setEditingSub({ ...editingSub, customerPhone: e.target.value })}
                  placeholder="Mobile (03XX-XXXXXXX) *"
                  className="px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={editingSub.deliveryArea || ''}
                  onChange={(e) => setEditingSub({ ...editingSub, deliveryArea: e.target.value })}
                  placeholder="Sector / Mohalla / Block"
                  className="px-3 py-2 border border-slate-200 rounded-lg"
                />
                <input
                  required
                  value={editingSub.deliveryAddress || ''}
                  onChange={(e) =>
                    setEditingSub({ ...editingSub, deliveryAddress: e.target.value })
                  }
                  placeholder="House / Street Address *"
                  className="px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  required
                  value={editingSub.productName || ''}
                  onChange={(e) => setEditingSub({ ...editingSub, productName: e.target.value })}
                  placeholder="Milk / Dairy Item *"
                  className="px-3 py-2 border border-slate-200 rounded-lg"
                />
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={editingSub.quantityPerDelivery ?? 1}
                  onChange={(e) =>
                    setEditingSub({
                      ...editingSub,
                      quantityPerDelivery: Number(e.target.value),
                    })
                  }
                  className="px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
                />
                <input
                  type="number"
                  min="0"
                  required
                  value={editingSub.unitPrice ?? 240}
                  onChange={(e) =>
                    setEditingSub({ ...editingSub, unitPrice: Number(e.target.value) })
                  }
                  placeholder="Rate / Unit"
                  className="px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={editingSub.frequency || 'daily'}
                  onChange={(e) =>
                    setEditingSub({ ...editingSub, frequency: e.target.value as MilkFrequency })
                  }
                  className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
                <select
                  value={editingSub.shift || 'morning'}
                  onChange={(e) =>
                    setEditingSub({ ...editingSub, shift: e.target.value as MilkShift })
                  }
                  className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="morning">Morning</option>
                  <option value="evening">Evening</option>
                  <option value="both">Both</option>
                </select>
                <input
                  type="date"
                  value={editingSub.startDate || new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setEditingSub({ ...editingSub, startDate: e.target.value })}
                  className="px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingSub(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-[#065F46] text-white rounded-lg font-bold"
              >
                {saving ? 'Saving...' : 'Save Subscriber'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
