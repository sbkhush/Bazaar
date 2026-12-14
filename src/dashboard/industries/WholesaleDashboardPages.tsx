import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  Loader2,
  Lock,
  Plus,
  ShoppingCart,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import {
  computeWholesaleUnitPrice,
  convertQuotationToOrder,
  deleteWholesalePriceList,
  getWholesaleOrders,
  getWholesalePriceLists,
  getWholesaleQuotations,
  getWholesaleSupplierCosts,
  recordWholesaleOrderPayment,
  saveWholesaleOrder,
  saveWholesalePriceList,
  saveWholesaleQuotation,
  saveWholesaleSupplierCost,
  updateWholesaleOrderStatus,
} from '../../services/wholesaleService';
import {
  ManualPaymentMethod,
  WholesaleBulkOrder,
  WholesaleLineItem,
  WholesaleOrderStatus,
  WholesalePriceList,
  WholesalePriceTier,
  WholesaleQuotation,
  WholesaleSupplierCostRecord,
} from '../../types';
import { formatPKR } from '../../data/seedData';
import { useLanguage } from '../../i18n';
import { useToast } from '../../components/common/Toast';

export const WholesaleOverviewPage: React.FC = () => {
  const { shopId, isReadOnly, hasPermission } = useDashboard();
  const { t } = useLanguage();
  const [priceLists, setPriceLists] = useState<WholesalePriceList[]>([]);
  const [quotations, setQuotations] = useState<WholesaleQuotation[]>([]);
  const [orders, setOrders] = useState<WholesaleBulkOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shopId) return;
    setLoading(true);
    Promise.all([
      getWholesalePriceLists(shopId).catch(() => []),
      getWholesaleQuotations(shopId).catch(() => []),
      getWholesaleOrders(shopId).catch(() => []),
    ])
      .then(([pl, qts, ords]) => {
        setPriceLists(pl);
        setQuotations(qts);
        setOrders(ords);
      })
      .finally(() => setLoading(false));
  }, [shopId]);

  if (loading) {
    return (
      <div className="py-20 flex justify-center text-xs text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" /> {t('common.loading')}
      </div>
    );
  }

  const totalBulkRevenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const totalCreditDue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + Number(o.creditBalance || 0), 0);
  const activeQuotes = quotations.filter((q) => q.status === 'Draft' || q.status === 'Sent').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A]">
            {t('wholesale.title')}
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            {hasPermission('wholesale_private_costs')
              ? 'Manage MOQ price tiers, B2B quotations, bulk orders, credit terms, and supplier costs.'
              : t('wholesale.supplierCostProtected')}
          </p>
        </div>

        {!isReadOnly && (
          <div className="flex flex-wrap gap-2">
            <Link
              to="/dashboard/wholesale/pricing"
              className="px-3.5 py-2 border border-[#E2E8F0] bg-white hover:border-[#065F46] text-[#0F172A] rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5 text-[#065F46]" /> {t('wholesale.priceLists')}
            </Link>
            <Link
              to="/dashboard/wholesale/quotations"
              className="px-3.5 py-2 border border-[#E2E8F0] bg-white hover:border-[#065F46] text-[#0F172A] rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#065F46]" /> {t('wholesale.quotations')}
            </Link>
            <Link
              to="/dashboard/wholesale/orders"
              className="px-4 py-2 bg-[#065F46] hover:bg-[#047857] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> {t('wholesale.createBulkOrder')}
            </Link>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t('wholesale.bulkOrders'), value: formatPKR(totalBulkRevenue), sub: `${orders.length} orders`, icon: ShoppingCart },
          { label: t('khata.balanceDue'), value: formatPKR(totalCreditDue), sub: 'Pending buyer credit', icon: Wallet },
          { label: t('wholesale.quotations'), value: activeQuotes, sub: `${quotations.length} total quotes`, icon: FileSpreadsheet },
          { label: t('wholesale.priceLists'), value: priceLists.length, sub: 'MOQ & quantity tiers', icon: Layers },
        ].map((kpi, idx) => (
          <div key={idx} className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between text-[#475569]">
              <span className="text-[11px] font-semibold uppercase tracking-wider">{kpi.label}</span>
              <kpi.icon className="w-4 h-4 text-[#065F46]" />
            </div>
            <p className="font-display text-2xl font-extrabold text-[#0F172A] tabular-nums">{kpi.value}</p>
            <p className="text-[11px] text-[#475569]">{kpi.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#0F172A]">{t('wholesale.bulkOrders')}</h3>
            <Link to="/dashboard/wholesale/orders" className="text-xs font-semibold text-[#065F46] hover:underline">
              {t('common.all')}
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="text-xs text-[#475569] py-6 text-center">{t('common.noRecords')}</p>
          ) : (
            <div className="divide-y divide-[#E2E8F0] text-xs">
              {orders.slice(0, 5).map((o) => (
                <div key={o.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F172A] truncate">
                      {o.orderNumber} · {o.buyerBusinessName || o.buyerName}
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      {o.status} · {o.city || 'Pakistan'}
                    </p>
                  </div>
                  <div className="text-end shrink-0 tabular-nums">
                    <p className="font-bold text-[#0F172A]">{formatPKR(o.totalAmount)}</p>
                    {o.creditBalance > 0 && (
                      <p className="text-[11px] text-rose-700 font-semibold">
                        Due {formatPKR(o.creditBalance)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#0F172A]">{t('wholesale.quotations')}</h3>
            <Link to="/dashboard/wholesale/quotations" className="text-xs font-semibold text-[#065F46] hover:underline">
              {t('common.all')}
            </Link>
          </div>
          {quotations.length === 0 ? (
            <p className="text-xs text-[#475569] py-6 text-center">{t('common.noRecords')}</p>
          ) : (
            <div className="divide-y divide-[#E2E8F0] text-xs">
              {quotations.slice(0, 5).map((q) => (
                <div key={q.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F172A] truncate">
                      {q.quoteNumber} · {q.buyerBusinessName || q.buyerName}
                    </p>
                    <p className="text-[11px] text-[#475569]">{q.status}</p>
                  </div>
                  <span className="font-bold text-[#065F46] tabular-nums shrink-0">
                    {formatPKR(q.total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const WholesalePricingPage: React.FC = () => {
  const { shopId, isReadOnly, hasPermission } = useDashboard();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const canViewCosts = hasPermission('wholesale_private_costs');

  const [lists, setLists] = useState<WholesalePriceList[]>([]);
  const [costs, setCosts] = useState<Record<string, WholesaleSupplierCostRecord>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form
  const [productTitle, setProductTitle] = useState('');
  const [sku, setSku] = useState('');
  const [unit, setUnit] = useState('Carton');
  const [moq, setMoq] = useState('10');
  const [basePrice, setBasePrice] = useState('');
  const [tierMinQty, setTierMinQty] = useState('50');
  const [tierUnitPrice, setTierUnitPrice] = useState('');
  const [tiers, setTiers] = useState<WholesalePriceTier[]>([]);
  const [supplierName, setSupplierName] = useState('');
  const [landedCost, setLandedCost] = useState('');
  const [testQty, setTestQty] = useState(25);

  const loadData = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      const [priceRes, costRes] = await Promise.all([
        getWholesalePriceLists(shopId),
        canViewCosts ? getWholesaleSupplierCosts(shopId).catch(() => ({})) : Promise.resolve({}),
      ]);
      setLists(priceRes);
      setCosts(costRes as Record<string, WholesaleSupplierCostRecord>);
    } finally {
      setLoading(false);
    }
  }, [shopId, canViewCosts]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddTier = () => {
    const qty = Number(tierMinQty);
    const price = Number(tierUnitPrice);
    if (qty <= 0 || price < 0 || !tierUnitPrice) return;
    setTiers((prev) => [...prev, { minQty: qty, unitPrice: price }].sort((a, b) => a.minQty - b.minQty));
    setTierMinQty('');
    setTierUnitPrice('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || isReadOnly) return;
    setSaving(true);
    try {
      const saved = await saveWholesalePriceList(shopId, {
        productTitle,
        sku: sku || undefined,
        unit,
        moq: Number(moq) || 1,
        baseWholesalePrice: Number(basePrice) || 0,
        tiers,
        isActive: true,
      });
      if (canViewCosts && landedCost.trim() !== '') {
        await saveWholesaleSupplierCost(shopId, {
          id: saved.id,
          productId: saved.id,
          productTitle: saved.productTitle,
          supplierName: supplierName.trim() || undefined,
          landedCostPerUnit: Number(landedCost) || 0,
        });
      }
      setProductTitle('');
      setSku('');
      setBasePrice('');
      setTiers([]);
      setSupplierName('');
      setLandedCost('');
      showToast('Wholesale price tier saved.', 'success');
      await loadData();
    } catch (err: any) {
      showToast(err?.message || 'Unable to save price tier.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#0F172A]">
            {t('wholesale.priceLists')}
          </h2>
          <p className="text-xs text-[#475569]">
            Configure Minimum Order Quantities (MOQ) and bulk volume price tiers.
          </p>
        </div>
        {!canViewCosts && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-900">
            <Lock className="w-3.5 h-3.5" /> {t('wholesale.supplierCostProtected')}
          </div>
        )}
      </div>

      {!isReadOnly && (
        <form onSubmit={handleSave} className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <input
              required
              value={productTitle}
              onChange={(e) => setProductTitle(e.target.value)}
              placeholder="Product / Carton Name *"
              className="px-3 py-2 border border-[#E2E8F0] rounded-lg"
            />
            <input
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="SKU (Optional)"
              className="px-3 py-2 border border-[#E2E8F0] rounded-lg"
            />
            <input
              required
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="Unit (Carton / Dozen / KG)"
              className="px-3 py-2 border border-[#E2E8F0] rounded-lg"
            />
            <input
              required
              type="number"
              min="1"
              value={moq}
              onChange={(e) => setMoq(e.target.value)}
              placeholder={`${t('wholesale.moqLabel')} *`}
              className="px-3 py-2 border border-[#E2E8F0] rounded-lg tabular-nums"
            />
            <input
              required
              type="number"
              min="0"
              value={basePrice}
              onChange={(e) => setBasePrice(e.target.value)}
              placeholder="Base Unit Rate (PKR) *"
              className="px-3 py-2 border border-[#E2E8F0] rounded-lg tabular-nums"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="number"
              min="1"
              value={tierMinQty}
              onChange={(e) => setTierMinQty(e.target.value)}
              placeholder="Tier Min Qty (e.g. 50)"
              className="w-40 px-3 py-1.5 border border-[#E2E8F0] rounded-lg tabular-nums"
            />
            <input
              type="number"
              min="0"
              value={tierUnitPrice}
              onChange={(e) => setTierUnitPrice(e.target.value)}
              placeholder="Tier Unit Rate (PKR)"
              className="w-44 px-3 py-1.5 border border-[#E2E8F0] rounded-lg tabular-nums"
            />
            <button
              type="button"
              onClick={handleAddTier}
              className="px-3 py-1.5 border border-[#065F46] text-[#065F46] rounded-lg font-semibold hover:bg-emerald-50"
            >
              + {t('wholesale.addPriceTier')}
            </button>
            {tiers.map((tr, i) => (
              <span key={i} className="px-2.5 py-1 rounded-md bg-slate-100 text-[11px] font-semibold">
                {tr.minQty}+ → {formatPKR(tr.unitPrice)}
              </span>
            ))}
          </div>

          {canViewCosts && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0] text-xs">
              <input
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="Private Supplier Name (Owner/Admin only)"
                className="px-3 py-2 border border-[#E2E8F0] rounded-lg bg-slate-50"
              />
              <input
                type="number"
                min="0"
                value={landedCost}
                onChange={(e) => setLandedCost(e.target.value)}
                placeholder="Private Landed Cost / Unit (PKR)"
                className="px-3 py-2 border border-[#E2E8F0] rounded-lg bg-slate-50 tabular-nums"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-[#065F46] hover:bg-[#047857] text-white rounded-lg text-xs font-bold disabled:opacity-50"
          >
            {saving ? t('common.saving') : t('common.save')}
          </button>
        </form>
      )}

      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <h3 className="font-display text-sm font-bold text-[#0F172A]">Active Wholesale Rate Sheet</h3>
          <div className="flex items-center gap-2">
            <span className="text-[#475569]">Simulate Qty:</span>
            <input
              type="number"
              min="1"
              value={testQty}
              onChange={(e) => setTestQty(Math.max(1, Number(e.target.value) || 1))}
              className="w-20 px-2.5 py-1 border border-[#E2E8F0] rounded-lg tabular-nums"
            />
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-[#475569] py-6 text-center">{t('common.loading')}</p>
        ) : lists.length === 0 ? (
          <p className="text-xs text-[#475569] py-6 text-center">{t('common.noRecords')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#475569]">
                  <th className="py-2.5 pe-3 text-start">Product / Unit</th>
                  <th className="py-2.5 px-3 text-start">{t('wholesale.moqLabel')}</th>
                  <th className="py-2.5 px-3 text-start">Base Rate</th>
                  <th className="py-2.5 px-3 text-start">Volume Tiers</th>
                  <th className="py-2.5 px-3 text-start">Rate @ {testQty}</th>
                  {canViewCosts && <th className="py-2.5 px-3 text-start">Supplier Cost</th>}
                  {!isReadOnly && <th className="py-2.5 ps-3 text-end">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                {lists.map((item) => {
                  const effectiveUnit = computeWholesaleUnitPrice(item, testQty);
                  const costRec = canViewCosts ? costs[item.id] : undefined;
                  return (
                    <tr key={item.id}>
                      <td className="py-3 pe-3">
                        <p className="font-bold text-[#0F172A]">{item.productTitle}</p>
                        <p className="text-[11px] text-[#475569]">
                          {item.unit} {item.sku ? `· ${item.sku}` : ''}
                        </p>
                      </td>
                      <td className="py-3 px-3 font-semibold">{item.moq}</td>
                      <td className="py-3 px-3">{formatPKR(item.baseWholesalePrice)}</td>
                      <td className="py-3 px-3">
                        {item.tiers.length === 0 ? (
                          <span className="text-slate-400">—</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {item.tiers.map((tr, i) => (
                              <span key={i} className="px-2 py-0.5 rounded-sm bg-slate-100 text-[10px] font-semibold">
                                {tr.minQty}+ @ {formatPKR(tr.unitPrice)}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 font-bold text-[#065F46]">{formatPKR(effectiveUnit)}</td>
                      {canViewCosts && (
                        <td className="py-3 px-3">
                          {costRec ? (
                            <span className="font-semibold text-slate-700">
                              {formatPKR(costRec.landedCostPerUnit)}
                            </span>
                          ) : (
                            <span className="text-slate-400">Not set</span>
                          )}
                        </td>
                      )}
                      {!isReadOnly && (
                        <td className="py-3 ps-3 text-end">
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteWholesalePriceList(shopId, item.id);
                              await loadData();
                            }}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                            aria-label="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export const WholesaleQuotationsPage: React.FC = () => {
  const { shopId, isReadOnly } = useDashboard();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [quotations, setQuotations] = useState<WholesaleQuotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [buyerName, setBuyerName] = useState('');
  const [buyerBusinessName, setBuyerBusinessName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [city, setCity] = useState('');
  const [itemTitle, setItemTitle] = useState('');
  const [itemQty, setItemQty] = useState('20');
  const [itemRate, setItemRate] = useState('');
  const [discount, setDiscount] = useState('0');
  const [saving, setSaving] = useState(false);

  const loadQuotes = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      setQuotations(await getWholesaleQuotations(shopId));
    } finally {
      setLoading(false);
    }
  }, [shopId]);

  useEffect(() => {
    loadQuotes();
  }, [loadQuotes]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || isReadOnly) return;
    setSaving(true);
    try {
      const qty = Math.max(1, Number(itemQty) || 1);
      const rate = Math.max(0, Number(itemRate) || 0);
      const items: WholesaleLineItem[] = [
        { title: itemTitle.trim(), unit: 'Unit', quantity: qty, unitPrice: rate, lineTotal: qty * rate },
      ];
      await saveWholesaleQuotation(shopId, {
        buyerName,
        buyerBusinessName: buyerBusinessName || undefined,
        buyerPhone,
        city: city || undefined,
        items,
        discount: Number(discount) || 0,
        status: 'Sent',
      });
      setBuyerName('');
      setBuyerBusinessName('');
      setBuyerPhone('');
      setCity('');
      setItemTitle('');
      setItemRate('');
      showToast('Quotation created.', 'success');
      await loadQuotes();
    } catch (err: any) {
      showToast(err?.message || 'Unable to create quotation.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#0F172A]">{t('wholesale.quotations')}</h2>
        <p className="text-xs text-[#475569]">Create B2B wholesale quotes and convert them into bulk orders in one click.</p>
      </div>

      {!isReadOnly && (
        <form onSubmit={handleCreate} className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input required value={buyerName} onChange={(e) => setBuyerName(e.target.value)} placeholder="Buyer Name *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
            <input value={buyerBusinessName} onChange={(e) => setBuyerBusinessName(e.target.value)} placeholder="Shop / Business Name" className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
            <input required value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} placeholder="Phone (03XX-XXXXXXX) *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input required value={itemTitle} onChange={(e) => setItemTitle(e.target.value)} placeholder="Item Description *" className="sm:col-span-2 px-3 py-2 border border-[#E2E8F0] rounded-lg" />
            <input required type="number" min="1" value={itemQty} onChange={(e) => setItemQty(e.target.value)} placeholder="Quantity *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg tabular-nums" />
            <input required type="number" min="0" value={itemRate} onChange={(e) => setItemRate(e.target.value)} placeholder="Rate / Unit (PKR) *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg tabular-nums" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="Discount (PKR)" className="w-40 px-3 py-2 border border-[#E2E8F0] rounded-lg tabular-nums" />
            <button type="submit" disabled={saving} className="px-4 py-2 bg-[#065F46] hover:bg-[#047857] text-white rounded-lg font-bold disabled:opacity-50">
              {saving ? t('common.saving') : t('wholesale.createQuotation')}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
        {loading ? (
          <p className="text-xs text-[#475569] py-6 text-center">{t('common.loading')}</p>
        ) : quotations.length === 0 ? (
          <p className="text-xs text-[#475569] py-6 text-center">{t('common.noRecords')}</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {quotations.map((q) => (
              <div key={q.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-[#0F172A]">
                    {q.quoteNumber} · {q.buyerBusinessName || q.buyerName}
                  </p>
                  <p className="text-[11px] text-[#475569]">
                    {q.buyerPhone} {q.city ? `· ${q.city}` : ''} · {q.items.length} item(s) · Status: <strong>{q.status}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-[#065F46] tabular-nums">{formatPKR(q.total)}</span>
                  {!isReadOnly && q.status !== 'Converted' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await convertQuotationToOrder(shopId, q.id);
                        showToast('Converted to Bulk Order.', 'success');
                        await loadQuotes();
                      }}
                      className="px-3 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg font-semibold flex items-center gap-1"
                    >
                      {t('wholesale.convertToOrder')} <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {q.status === 'Converted' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#065F46]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Converted
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const WholesaleOrdersPage: React.FC = () => {
  const { shopId, isReadOnly } = useDashboard();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [orders, setOrders] = useState<WholesaleBulkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [itemTitle, setItemTitle] = useState('');
  const [qty, setQty] = useState('25');
  const [unitPrice, setUnitPrice] = useState('');
  const [paidAmount, setPaidAmount] = useState('0');
  const [saving, setSaving] = useState(false);

  const loadOrders = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      setOrders(await getWholesaleOrders(shopId));
    } finally {
      setLoading(false);
    }
  }, [shopId]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || isReadOnly) return;
    setSaving(true);
    try {
      const q = Math.max(1, Number(qty) || 1);
      const r = Math.max(0, Number(unitPrice) || 0);
      await saveWholesaleOrder(shopId, {
        buyerName,
        buyerPhone,
        items: [{ title: itemTitle, unit: 'Unit', quantity: q, unitPrice: r, lineTotal: q * r }],
        discount: 0,
        paidAmount: Number(paidAmount) || 0,
        paymentMethod: 'credit_terms',
        status: 'Confirmed',
      });
      setBuyerName('');
      setBuyerPhone('');
      setItemTitle('');
      setUnitPrice('');
      setPaidAmount('0');
      showToast('Bulk order recorded.', 'success');
      await loadOrders();
    } catch (err: any) {
      showToast(err?.message || 'Unable to create order.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#0F172A]">{t('wholesale.bulkOrders')}</h2>
        <p className="text-xs text-[#475569]">Manage wholesale dispatch, trade credit balances, and installment receipts.</p>
      </div>

      {!isReadOnly && (
        <form onSubmit={handleCreateOrder} className="bg-white border border-[#E2E8F0] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
          <input required value={buyerName} onChange={(e) => setBuyerName(e.target.value)} placeholder="Buyer / Store *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
          <input required value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} placeholder="Phone *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
          <input required value={itemTitle} onChange={(e) => setItemTitle(e.target.value)} placeholder="Product / Lot *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg" />
          <input required type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Qty *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg tabular-nums" />
          <input required type="number" min="0" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} placeholder="Unit Rate *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg tabular-nums" />
          <button type="submit" disabled={saving} className="px-4 py-2 bg-[#065F46] hover:bg-[#047857] text-white rounded-lg font-bold disabled:opacity-50">
            {saving ? t('common.saving') : t('wholesale.createBulkOrder')}
          </button>
        </form>
      )}

      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
        {loading ? (
          <p className="text-xs text-[#475569] py-6 text-center">{t('common.loading')}</p>
        ) : orders.length === 0 ? (
          <p className="text-xs text-[#475569] py-6 text-center">{t('common.noRecords')}</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {orders.map((order) => (
              <div key={order.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-[#0F172A]">
                    {order.orderNumber} · {order.buyerBusinessName || order.buyerName}
                  </p>
                  <p className="text-[11px] text-[#475569] tabular-nums">
                    Total {formatPKR(order.totalAmount)} · Paid {formatPKR(order.paidAmount)} · Credit Due:{' '}
                    <span className={order.creditBalance > 0 ? 'text-rose-700 font-bold' : 'text-[#065F46] font-semibold'}>
                      {formatPKR(order.creditBalance)}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    disabled={isReadOnly}
                    value={order.status}
                    onChange={async (e) => {
                      await updateWholesaleOrderStatus(shopId, order.id, e.target.value as WholesaleOrderStatus);
                      await loadOrders();
                    }}
                    className="px-2.5 py-1.5 border border-[#E2E8F0] rounded-lg bg-[#F8FAFC] font-semibold"
                  >
                    {(['Draft', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'] as WholesaleOrderStatus[]).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  {!isReadOnly && order.creditBalance > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        await recordWholesaleOrderPayment(shopId, order.id, order.creditBalance, 'cash' as ManualPaymentMethod);
                        showToast('Full balance settled.', 'success');
                        await loadOrders();
                      }}
                      className="px-3 py-1.5 bg-[#065F46] text-white rounded-lg font-semibold"
                    >
                      {t('orders.markPaid')}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
