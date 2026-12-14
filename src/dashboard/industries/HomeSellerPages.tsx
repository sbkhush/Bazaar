import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  MessageCircle,
  Package,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import {
  getAllShopOrdersAdmin,
  getShopProductsAdmin,
  saveShopProduct,
} from '../../services/tenantService';
import { Order, Product } from '../../types';
import { formatPKR } from '../../data/seedData';
import { formatWhatsAppReminderUrl } from '../../services/industryCommonService';
import { useLanguage } from '../../i18n';
import { useToast } from '../../components/common/Toast';

export const HomeSellerOverviewPage: React.FC = () => {
  const { shopId, shop, settings, publicStorePath, isReadOnly } = useDashboard();
  const { t } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!shopId) return;
    setLoading(true);
    Promise.all([
      getAllShopOrdersAdmin(shopId).catch(() => []),
      getShopProductsAdmin(shopId).catch(() => []),
    ])
      .then(([ords, prods]) => {
        setOrders(ords);
        setProducts(prods);
      })
      .finally(() => setLoading(false));
  }, [shopId]);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://sbkhush.com';
  const catalogUrl = `${origin}${publicStorePath}`;
  const activeProducts = products.filter((p) => p.status !== 'archived' && p.isPublished !== false);
  const pendingOrders = orders.filter((o) => o.orderStatus === 'Pending').length;
  const totalRevenue = orders
    .filter((o) => o.orderStatus !== 'Cancelled')
    .reduce((sum, o) => sum + Number(o.total || 0), 0);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(catalogUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center text-xs text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" /> {t('common.loading')}
      </div>
    );
  }

  const shareText = `Assalam-o-Alaikum! Browse ${shop?.name || settings.siteName} catalog and order directly: ${catalogUrl}`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A]">
            {t('homeSeller.title')}
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">{t('homeSeller.subtitle')}</p>
        </div>

        {!isReadOnly && (
          <Link
            to="/dashboard/home-seller/catalog"
            className="px-4 py-2 bg-[#065F46] hover:bg-[#047857] text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> {t('homeSeller.addItemSimple')}
          </Link>
        )}
      </div>

      {/* WhatsApp Share Hero Card */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-extrabold text-[#0F172A]">{t('homeSeller.quickCatalogTitle')}</p>
          <p className="text-xs text-[#475569] font-mono break-all ltr-isolate">{catalogUrl}</p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="px-3.5 py-2 bg-white border border-emerald-300 text-[#065F46] rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? t('homeSeller.copiedLink') : t('homeSeller.copyCatalogLink')}
          </button>
          <a
            href={whatsappShareUrl}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 bg-[#065F46] hover:bg-[#047857] text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5" /> {t('homeSeller.whatsappCatalogOrder')}
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-[#475569]">
            <span className="text-[11px] font-semibold uppercase">{t('orders.title')}</span>
            <ShoppingBag className="w-4 h-4 text-[#065F46]" />
          </div>
          <p className="text-2xl font-extrabold text-[#0F172A] tabular-nums">{orders.length}</p>
          <p className="text-[11px] text-[#475569]">{pendingOrders} {t('orders.pending')}</p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-[#475569]">
            <span className="text-[11px] font-semibold uppercase">{t('reports.revenue')}</span>
            <ShoppingBag className="w-4 h-4 text-[#065F46]" />
          </div>
          <p className="text-2xl font-extrabold text-[#065F46] tabular-nums">{formatPKR(totalRevenue)}</p>
          <p className="text-[11px] text-[#475569]">COD &amp; Wallet</p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-[#475569]">
            <span className="text-[11px] font-semibold uppercase">{t('nav.products')}</span>
            <Package className="w-4 h-4 text-[#065F46]" />
          </div>
          <p className="text-2xl font-extrabold text-[#0F172A] tabular-nums">{activeProducts.length}</p>
          <p className="text-[11px] text-[#475569]">Ready to share</p>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-[#0F172A]">{t('orders.title')}</h3>
          <Link to="/dashboard/orders" className="text-xs font-semibold text-[#065F46] hover:underline">
            {t('common.all')}
          </Link>
        </div>
        {orders.length === 0 ? (
          <p className="text-xs text-[#475569] py-6 text-center">{t('common.noRecords')}</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {orders.slice(0, 6).map((o) => (
              <div key={o.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-[#0F172A]">{o.orderNumber} · {o.customer.name}</p>
                  <p className="text-[11px] text-[#475569]">{o.customer.city} · {o.orderStatus}</p>
                </div>
                <span className="font-bold text-[#065F46] tabular-nums">{formatPKR(o.total)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const HomeSellerCatalogPage: React.FC = () => {
  const { shopId, settings, publicStorePath, isReadOnly } = useDashboard();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Homemade');
  const [saving, setSaving] = useState(false);

  const loadProducts = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      setProducts(await getShopProductsAdmin(shopId));
    } finally {
      setLoading(false);
    }
  }, [shopId]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || isReadOnly) return;
    setSaving(true);
    try {
      await saveShopProduct(shopId, {
        title: title.trim(),
        category: category.trim() || 'General',
        regularPrice: Math.max(0, Number(price) || 0),
        stock: 25,
        status: 'active',
        isPublished: true,
        images: [],
        description: `${title.trim()} — available for WhatsApp & COD order.`,
      });
      setTitle('');
      setPrice('');
      showToast('Item added to WhatsApp Catalog.', 'success');
      await loadProducts();
    } catch (err: any) {
      showToast(err?.message || 'Unable to add item.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://sbkhush.com';
  const waNumber = settings.whatsappNumber || settings.contactPhone || '';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#0F172A]">
            {t('homeSeller.quickCatalogTitle')}
          </h2>
          <p className="text-xs text-[#475569]">{t('homeSeller.whatsappOnlyHint')}</p>
        </div>
        <Link
          to={publicStorePath}
          target="_blank"
          className="px-3.5 py-2 border border-[#E2E8F0] bg-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
        >
          {t('common.viewStorefront')} <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {!isReadOnly && (
        <form onSubmit={handleQuickAdd} className="bg-white border border-[#E2E8F0] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Item Name *" className="sm:col-span-2 px-3 py-2 border border-[#E2E8F0] rounded-lg" />
          <input required type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Price (PKR) *" className="px-3 py-2 border border-[#E2E8F0] rounded-lg tabular-nums" />
          <button type="submit" disabled={saving} className="px-4 py-2 bg-[#065F46] text-white rounded-lg font-bold disabled:opacity-50">
            {saving ? t('common.saving') : t('homeSeller.addItemSimple')}
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <p className="text-xs text-[#475569]">{t('common.loading')}</p>
        ) : products.length === 0 ? (
          <p className="text-xs text-[#475569]">{t('common.noRecords')}</p>
        ) : (
          products.map((p) => {
            const productUrl = `${origin}${publicStorePath}/product/${p.id}`;
            const waOrderLink = formatWhatsAppReminderUrl(
              waNumber,
              `Assalam-o-Alaikum, I want to order "${p.title}" (${formatPKR(p.salePrice ?? p.regularPrice)}) — ${productUrl}`
            );
            return (
              <div key={p.id} className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-[#0F172A] text-sm">{p.title}</p>
                  <span className="font-extrabold text-[#065F46] tabular-nums shrink-0">
                    {formatPKR(p.salePrice ?? p.regularPrice)}
                  </span>
                </div>
                <p className="text-[11px] text-[#475569]">{p.category}</p>
                <div className="flex gap-2 pt-2 border-t border-[#E2E8F0]">
                  <a
                    href={waOrderLink}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2 bg-[#065F46] text-white rounded-lg font-semibold flex items-center justify-center gap-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> {t('storefront.orderViaWhatsapp')}
                  </a>
                  <Link
                    to={`${publicStorePath}/product/${p.id}`}
                    target="_blank"
                    className="px-3 py-2 border border-[#E2E8F0] rounded-lg font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
