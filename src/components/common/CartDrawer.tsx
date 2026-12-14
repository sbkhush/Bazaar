import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, ShoppingBag, Plus, Minus, Trash2, ArrowRight, Tag, Truck, Check } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useTenant } from '../../context/TenantContext';
import { formatPKR, FALLBACK_PRODUCT_IMAGE } from '../../data/seedData';
import { useToast } from './Toast';
import { useLanguage } from '../../i18n';

export const CartDrawer: React.FC = () => {
  const {
    items,
    cartDrawerOpen,
    setCartDrawerOpen,
    removeFromCart,
    updateQuantity,
    subtotal,
    shippingFee,
    discount,
    total,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    settings,
    fulfillmentMethod,
  } = useCart();
  const { storeBasePath } = useTenant();
  const { t, isRtl } = useLanguage();

  const [couponCode, setCouponCode] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (!cartDrawerOpen) return null;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    const res = await applyCoupon(couponCode);
    setCouponLoading(false);
    if (res.success) {
      showToast(res.message, 'success');
      setCouponCode('');
    } else {
      showToast(res.message, 'error');
    }
  };

  const threshold = settings.freeShippingThreshold || 3500;
  const remainingForFreeShipping = Math.max(0, threshold - subtotal);
  const freeShippingProgress = Math.min(100, Math.round((subtotal / threshold) * 100));

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-fade-in">
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
        onClick={() => setCartDrawerOpen(false)}
      />

      <div className="fixed inset-y-0 end-0 max-w-full flex ps-4 sm:ps-10">
        <div className="w-screen max-w-md bg-white border-s border-[#E2E8F0] shadow-xl flex flex-col">
          {/* Header */}
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between bg-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShoppingBag className="w-5 h-5 text-[#065F46] shrink-0" strokeWidth={1.75} />
              <h2 className="font-display text-base font-bold text-[#0F172A] truncate">
                {t('storefront.cart')}
              </h2>
              <span className="text-xs font-medium text-[#475569] shrink-0 tabular-nums">
                · {items.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCartDrawerOpen(false)}
              className="p-2 rounded-lg hover:bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A] transition-colors shrink-0 cursor-pointer"
              aria-label={t('common.close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Progress Strip */}
          <div className="px-5 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0]">
            <div className="flex items-center justify-between text-xs font-medium text-[#0F172A] mb-1.5 gap-2">
              <span className="flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-[#065F46] shrink-0" />
                {remainingForFreeShipping > 0
                  ? `${t('storefront.freeDeliveryAbove')} (${formatPKR(remainingForFreeShipping)})`
                  : t('storefront.freeDeliveryAbove')}
              </span>
              <span className="shrink-0 font-semibold text-[#065F46] tabular-nums">
                {freeShippingProgress}%
              </span>
            </div>
            <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-[#065F46] h-full rounded-full transition-all duration-300"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto px-5 divide-y divide-[#E2E8F0]">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4 text-[#475569]">
                <div className="w-14 h-14 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center mb-3 text-[#475569]">
                  <ShoppingBag className="w-7 h-7" strokeWidth={1.75} />
                </div>
                <h3 className="font-display font-bold text-[#0F172A] text-base mb-1">
                  {t('pos.cartEmpty')}
                </h3>
                <p className="text-xs text-[#475569] max-w-xs mb-5 leading-relaxed">
                  {settings.siteName}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCartDrawerOpen(false);
                    navigate(`${storeBasePath}/shop`);
                  }}
                  className="px-5 py-2.5 bg-[#065F46] hover:bg-[#047857] text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  {t('storefront.browseCatalog')}
                </button>
              </div>
            ) : (
              items.map((item) => {
                const price = item.product.salePrice ?? item.product.regularPrice;
                return (
                  <div key={item.itemKey} className="py-4 flex gap-3.5">
                    <img
                      src={item.product.images[0] || FALLBACK_PRODUCT_IMAGE}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                      }}
                      alt={item.product.title}
                      className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-lg shrink-0 bg-[#F8FAFC] border border-[#E2E8F0]"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <h4 className="text-xs sm:text-sm font-semibold text-[#0F172A] line-clamp-1">
                            {item.product.title}
                          </h4>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.itemKey)}
                            className="text-slate-400 hover:text-rose-600 transition-colors p-0.5 shrink-0 cursor-pointer"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {item.selectedVariants && Object.keys(item.selectedVariants).length > 0 && (
                          <p className="text-[11px] text-[#475569] mt-0.5 truncate">
                            {Object.entries(item.selectedVariants)
                              .map(([k, v]) => `${k}: ${v}`)
                              .join(' · ')}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between mt-2.5">
                        <span className="text-xs sm:text-sm font-bold text-[#0F172A] tabular-nums">
                          {formatPKR(price * item.quantity)}
                        </span>
                        <div className="flex items-center border border-[#E2E8F0] rounded-lg overflow-hidden bg-[#F8FAFC]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.itemKey, item.quantity - 1)}
                            className="p-1.5 hover:bg-slate-200 text-[#475569] transition-colors cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold text-[#0F172A] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.itemKey, item.quantity + 1)}
                            className="p-1.5 hover:bg-slate-200 text-[#475569] transition-colors cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer & Checkout Summary */}
          {items.length > 0 && (
            <div className="p-5 border-t border-[#E2E8F0] bg-[#F8FAFC] space-y-3.5">
              {appliedCoupon ? (
                <div className="flex items-center justify-between p-2.5 bg-white border border-[#E2E8F0] rounded-lg text-xs text-[#0F172A]">
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#065F46]" />
                    <span className="tabular-nums">
                      <strong className="font-mono">{appliedCoupon.code}</strong> · -
                      {formatPKR(discount)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Promo code"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      className="w-full ps-8 pe-3 py-1.5 text-xs rounded-lg border border-[#E2E8F0] bg-white uppercase font-medium text-[#0F172A] focus:outline-hidden focus:border-[#065F46]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={couponLoading}
                    className="px-3.5 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {t('common.submit')}
                  </button>
                </form>
              )}

              <div className="space-y-1.5 text-xs text-[#475569] border-t border-[#E2E8F0] pt-3 tabular-nums">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-medium text-[#0F172A]">{formatPKR(subtotal)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>
                    {fulfillmentMethod === 'self_pickup' ? t('storefront.selfPickup') : 'Shipping'}
                  </span>
                  <span className="font-medium text-[#0F172A]">
                    {shippingFee === 0 ? (
                      <span className="text-[#065F46] font-semibold">Free</span>
                    ) : (
                      formatPKR(shippingFee)
                    )}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#065F46] font-medium">
                    <span>{t('pos.discount')}</span>
                    <span>-{formatPKR(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-[#0F172A] pt-2 border-t border-[#E2E8F0]">
                  <span>{t('pos.grandTotal')}</span>
                  <span className="text-[#065F46]">{formatPKR(total)}</span>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setCartDrawerOpen(false);
                    navigate(`${storeBasePath}/checkout`);
                  }}
                  className="w-full py-3 px-4 bg-[#065F46] hover:bg-[#047857] text-white rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {t('storefront.checkout')} <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCartDrawerOpen(false);
                    navigate(`${storeBasePath}/cart`);
                  }}
                  className="w-full py-2 px-4 border border-[#E2E8F0] bg-white hover:border-[#065F46] text-[#0F172A] rounded-lg font-medium text-xs transition-colors text-center cursor-pointer"
                >
                  {t('storefront.cart')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
