import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Boxes,
  Check,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Globe,
  HelpCircle,
  Lock,
  Mail,
  Phone,
  Send,
  ShieldCheck,
  Store,
  Truck,
  Users,
} from 'lucide-react';
import { BRAND } from '../config/brand';
import { DEFAULT_PLATFORM_SETTINGS, DEFAULT_SUBSCRIPTION_PLANS, formatPKR } from '../data/seedData';
import { formatPublicPlanPriceLabel, sanitizePublicPlanDescription } from '../utils/pricingDisplay';
import { PRICING_COMPARISON_ROWS } from '../config/pricing';
import {
  getCachedActiveSubscriptionPlans,
  getPlatformSettings,
  getSubscriptionPlans,
} from '../services/platformService';
import { PlatformSettings, SubscriptionPlan } from '../types';
import { DynamicSeoHead } from '../components/common/DynamicSeoHead';
import { getHreflangAlternatesForSubPage } from '../data/seoMultilingualData';
import { PublicNavbar } from '../platform/components/PublicNavbar';
import { PLATFORM_FAQ_ITEMS, PlatformFooter } from '../platform/components/ShowcaseAndPricingSection';
import { trackContactSubmission, trackSubscriptionSelection } from '../utils/analytics';
import { usePublicWebMcpTools } from '../utils/webmcp';

const PLACEHOLDER_PHONES = new Set(['+92 300 0000000', '+923000000000', '03000000000', '0300 0000000']);

const BreadcrumbNav: React.FC<{ currentLabel: string }> = ({ currentLabel }) => (
  <nav aria-label="Breadcrumb" className="text-xs text-[#475569] mb-6 flex items-center gap-2">
    <Link to="/" className="hover:text-[#065F46] font-medium transition-colors">
      Home
    </Link>
    <span aria-hidden="true">/</span>
    <span className="font-semibold text-[#0F172A]">{currentLabel}</span>
  </nav>
);

function usePlatformShellData(loadPlans = false, enableWebMcp = true) {
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(() =>
    loadPlans ? getCachedActiveSubscriptionPlans() : []
  );
  const [plansLoading, setPlansLoading] = useState<boolean>(() =>
    loadPlans ? getCachedActiveSubscriptionPlans().length === 0 : false
  );

  usePublicWebMcpTools({ plans: loadPlans ? plans : undefined, enabled: enableWebMcp });

  useEffect(() => {
    let active = true;
    getPlatformSettings()
      .then((res) => {
        if (active && res) setPlatformSettings(res);
      })
      .catch(() => {});

    if (loadPlans) {
      getSubscriptionPlans(true)
        .then((loaded) => {
          if (!active) return;
          setPlans(loaded);
          setPlansLoading(false);
        })
        .catch(() => {
          if (!active) return;
          setPlans((prev) =>
            prev.length > 0 ? prev : DEFAULT_SUBSCRIPTION_PLANS.filter((p) => p.isActive)
          );
          setPlansLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [loadPlans]);

  return { platformSettings, plans, plansLoading };
}

/* ========================================================================== */
/* /features                                                                  */
/* ========================================================================== */
const FEATURE_MODULES = [
  {
    icon: Store,
    title: 'Online Store Management Software',
    desc: 'Launch an SEO-ready storefront under your own slug with customizable branding, banners, category navigation, wishlists, and mobile-first checkout.',
    bullets: [
      'Dedicated storefront URLs (/s/your-store)',
      'Structured Product & Store JSON-LD metadata',
      'Guest and customer-account checkout',
    ],
  },
  {
    icon: CreditCard,
    title: 'POS Software Pakistan & Counter Billing',
    desc: 'Process walk-in customer bills quickly using barcode/SKU search, automatic tax or discount calculation, and thermal receipt printing.',
    bullets: [
      'Cash, EasyPaisa, JazzCash & Khata split settlements',
      'Instant receipt generation and cashier audit logs',
      'Shared stock sync between web and counter POS',
    ],
  },
  {
    icon: Boxes,
    title: 'Inventory Management Software',
    desc: 'Control stock across Piece, KG, Gram, Litre, Half-Litre, Packet, and Carton units with batch alerts and automated deductions.',
    bullets: [
      'Variant inventory by size, shade, or weight',
      'Low-stock indicators and inventory adjustment history',
      'Supplier purchase bills & restock tracking',
    ],
  },
  {
    icon: BarChart3,
    title: 'Ecommerce Admin Dashboard & Profit Ledger',
    desc: 'Monitor daily revenue, COGS, operating expenses, customer Khata (Udhaar) balances, and net PKR profitability in one clear view.',
    bullets: [
      'Customer Udhaar & payment recovery ledger',
      'CSV order export & automated reporting',
      'COGS vs. revenue profit analytics',
    ],
  },
  {
    icon: Truck,
    title: 'COD, Wallets & Timed Self-Pickup',
    desc: 'Support Cash on Delivery nationwide alongside manual payment proof verification and timed counter pickup slots with 6-digit OTP verification.',
    bullets: [
      'EasyPaisa, JazzCash & bank IBFT slip upload',
      'Self-pickup time slot capacity controls',
      'Public order status tracking tokens',
    ],
  },
  {
    icon: Users,
    title: 'Multi-Vendor & Role-Based Staff Access',
    desc: 'Scale from solo store owner to multi-cashier retail operations or multi-vertical businesses without sharing owner billing credentials.',
    bullets: [
      '12 vertical templates (Retail, Dairy, Pharmacy, Gym, Clinic, Salon)',
      'Granular cashier & manager permissions',
      'Strict Firebase tenant isolation per shop',
    ],
  },
];

export const PlatformFeaturesPage: React.FC = () => {
  const { platformSettings } = usePlatformShellData(false);
  const brandName = (platformSettings.platformName || BRAND.name).trim();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        hreflangAlternates={getHreflangAlternatesForSubPage('features')}
        pageTitle={`Features – Ecommerce Admin Dashboard, POS & Inventory Software | ${brandName}`}
        pageDescription="Explore SB Khush ecommerce management software features: POS software Pakistan, inventory management, customer Khata, EasyPaisa/JazzCash/COD checkout, and 22 industry modules."
        breadcrumbs={[
          { name: 'Home', url: 'https://sbkhush.com/' },
          { name: 'Features', url: 'https://sbkhush.com/features' },
        ]}
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <BreadcrumbNav currentLabel="Features" />

          <div className="max-w-3xl space-y-4 mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
              Platform Capabilities
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A]">
              Ecommerce Management Software Built for Retail &amp; Service Growth
            </h1>
            <p className="text-base text-[#475569] leading-relaxed">
              Every module inside {brandName} connects your online storefront, counter POS billing,
              inventory ledger, and customer Khata into one reliable business management software
              suite.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURE_MODULES.map((mod) => (
              <section
                key={mod.title}
                className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#065F46] flex items-center justify-center">
                    <mod.icon className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">{mod.title}</h2>
                  <p className="text-sm text-[#475569] leading-relaxed">{mod.desc}</p>
                </div>
                <ul className="space-y-2 pt-3 border-t border-[#E2E8F0] text-xs text-[#475569]">
                  {mod.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <div className="mt-14 bg-white border border-[#E2E8F0] rounded-2xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
                Ready to Launch Your Storefront &amp; POS Workspace?
              </h2>
              <p className="text-sm text-[#475569]">
                Compare plan capabilities and contact us for finalized subscription pricing.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/pricing"
                className="px-5 py-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#065F46] text-sm font-semibold text-[#0F172A] transition-colors"
              >
                View Plans
              </Link>
              <Link
                to="/register"
                className="px-5 py-2.5 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2"
              >
                Get Started <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};

/* ========================================================================== */
/* /pricing                                                                   */
/* ========================================================================== */
export const PlatformPricingPage: React.FC = () => {
  const { platformSettings, plans, plansLoading } = usePlatformShellData(true);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const brandName = (platformSettings.platformName || BRAND.name).trim();

  const planGridClass =
    plans.length === 1
      ? 'grid-cols-1 max-w-md mx-auto'
      : plans.length === 2
        ? 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto'
        : plans.length === 3
          ? 'grid-cols-1 md:grid-cols-3'
          : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        plans={plans}
        hreflangAlternates={getHreflangAlternatesForSubPage('pricing')}
        pageTitle={`Pricing – PKR Ecommerce & POS Subscription Plans | ${brandName}`}
        pageDescription="Explore SB Khush business management software plans in PKR. Contact us for finalized pricing and onboarding options for Starter, Business, and Professional tiers."
        breadcrumbs={[
          { name: 'Home', url: 'https://sbkhush.com/' },
          { name: 'Pricing', url: 'https://sbkhush.com/pricing' },
        ]}
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <BreadcrumbNav currentLabel="Pricing" />

          <div className="flex flex-col items-center text-center gap-5 max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
              Transparent PKR Pricing
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A] text-balance">
              Ecommerce &amp; POS Plans That Grow With Your Business
            </h1>
            <p className="text-base text-[#475569]">
              Every tier includes isolated tenant storage, Pakistani payment workflows, and zero
              commission fees on your sales.
            </p>

            <div
              role="group"
              aria-label="Billing interval"
              className="inline-flex items-center p-1 bg-white border border-[#E2E8F0] rounded-lg"
            >
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  billingCycle === 'monthly'
                    ? 'bg-[#065F46] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  billingCycle === 'yearly'
                    ? 'bg-[#065F46] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Annual · Save 2 Months
              </button>
            </div>
          </div>

          <div
            className={`grid gap-6 items-stretch ${
              plansLoading && plans.length === 0 ? 'grid-cols-1 md:grid-cols-3' : planGridClass
            }`}
          >
            {plansLoading && plans.length === 0 ? (
              [0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  aria-hidden="true"
                  className="rounded-xl p-6 sm:p-7 bg-white border border-[#E2E8F0] flex flex-col justify-between min-h-[420px]"
                >
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="h-5 w-32 rounded bg-slate-100" />
                      <div className="h-3 w-full rounded bg-slate-100" />
                      <div className="h-3 w-3/4 rounded bg-slate-100" />
                    </div>
                    <div className="pt-2 pb-4 border-b border-[#E2E8F0]">
                      <div className="h-8 w-28 rounded bg-slate-100" />
                    </div>
                    <div className="space-y-2.5 pt-1">
                      <div className="h-3.5 w-4/5 rounded bg-slate-100" />
                      <div className="h-3.5 w-3/4 rounded bg-slate-100" />
                      <div className="h-3.5 w-5/6 rounded bg-slate-100" />
                      <div className="h-3.5 w-2/3 rounded bg-slate-100" />
                    </div>
                  </div>
                  <div className="mt-7 h-10 w-full rounded-lg bg-slate-100" />
                </div>
              ))
            ) : (
              plans.map((plan) => {
              const price = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
              const isHighlighted = Boolean(plan.isPopular);
              return (
                <section
                  key={plan.id}
                  className={`rounded-xl p-6 sm:p-7 bg-white flex flex-col justify-between transition-colors ${
                    isHighlighted
                      ? 'border-2 border-[#065F46] shadow-sm'
                      : 'border border-[#E2E8F0]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-display text-lg font-bold text-[#0F172A] tracking-tight">
                          {plan.name}
                        </h2>
                        {isHighlighted && (
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#065F46] shrink-0">
                            Recommended
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#475569] leading-relaxed min-h-[36px]">
                        {sanitizePublicPlanDescription(plan.description)}
                      </p>
                    </div>

                    <div className="pt-2 pb-4 border-b border-[#E2E8F0]">
                      {(() => {
                        const display = formatPublicPlanPriceLabel(plan, billingCycle);
                        return (
                          <>
                            <span className={`font-display ${display.isApproved ? 'text-3xl' : 'text-xl'} font-extrabold text-[#0F172A] tabular-nums block`}>
                              {display.main}
                            </span>
                            <span className="text-xs text-[#475569]">
                              {display.sub}
                            </span>
                          </>
                        );
                      })()}
                    </div>

                    <ul className="space-y-2.5 text-xs text-[#475569]">
                      <li className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                        <span>
                          {plan.maxProducts === -1 ? (
                            <strong className="text-[#0F172A]">Unlimited Active Products</strong>
                          ) : (
                            <>
                              Up to{' '}
                              <strong className="text-[#0F172A] tabular-nums">
                                {plan.maxProducts}
                              </strong>{' '}
                              Active {plan.maxProducts === 1 ? 'Product' : 'Products'}
                            </>
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-[#0F172A] tabular-nums">
                            {plan.maxStorageMB} MB
                          </strong>{' '}
                          Media Storage
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                        <span>
                          Up to{' '}
                          <strong className="text-[#0F172A] tabular-nums">{plan.maxStaff}</strong>{' '}
                          Team {plan.maxStaff === 1 ? 'Member' : 'Members'}
                        </span>
                      </li>
                      {plan.features?.pos && (
                        <li className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                          <span>Counter POS Billing &amp; Barcode Scan</span>
                        </li>
                      )}
                      {plan.features?.khata && (
                        <li className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                          <span>Suppliers, Purchases &amp; Customer Khata</span>
                        </li>
                      )}
                      {plan.features?.advancedReports && (
                        <li className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                          <span>COGS, Expenses &amp; Net Profit Reports</span>
                        </li>
                      )}
                    </ul>
                  </div>

                  <Link
                    to={`/register?plan=${plan.id}&cycle=${billingCycle}`}
                    onClick={() =>
                      trackSubscriptionSelection({
                        planId: plan.id,
                        planName: plan.name,
                        billingCycle,
                        pricePkr: price,
                        source: 'pricing_page',
                      })
                    }
                    className={`mt-7 w-full py-2.5 px-4 rounded-lg text-xs font-semibold text-center transition-colors ${
                      isHighlighted
                        ? 'bg-[#065F46] hover:bg-[#047857] text-white'
                        : 'bg-[#0F172A] hover:bg-[#065F46] text-white'
                    }`}
                  >
                    {plan.id === 'free-trial' || plan.slug === 'free-trial'
                      ? 'Start Free Trial'
                      : price === 0
                        ? 'Get Started Free'
                        : 'Upgrade Plan'}
                  </Link>
                </section>
              );
              })
            )}
          </div>

          {plans.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                  <tr>
                    <th className="py-3.5 px-5 font-bold text-[#0F172A]">Feature Comparison (PKR)</th>
                    {plans.map((p) => (
                      <th key={p.id} className="py-3.5 px-4 font-bold text-[#0F172A]">
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {PRICING_COMPARISON_ROWS.map((row) => (
                    <tr key={row.key}>
                      <td className="py-3 px-5 font-medium text-[#475569]">{row.label}</td>
                      {plans.map((p) => {
                        const val = row.getValue(p);
                        return (
                          <td key={`${row.key}-${p.id}`} className="py-3 px-4 font-semibold text-[#0F172A] tabular-nums">
                            {typeof val === 'boolean' ? (
                              val ? (
                                <Check className="w-4 h-4 text-[#065F46]" aria-label="Included" />
                              ) : (
                                <span className="text-[#94A3B8]">—</span>
                              )
                            ) : (
                              val
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};

/* ========================================================================== */
/* /about                                                                     */
/* ========================================================================== */
export const PlatformAboutPage: React.FC = () => {
  const { platformSettings } = usePlatformShellData(false);
  const brandName = (platformSettings.platformName || BRAND.name).trim();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        hreflangAlternates={getHreflangAlternatesForSubPage('about')}
        pageTitle={`About ${brandName} – Business Management & Ecommerce Platform`}
        pageDescription="Learn how SB Khush helps retail stores, pharmacies, clinics, gyms, and service centers run isolated storefronts, POS billing, and inventory management software."
        breadcrumbs={[
          { name: 'Home', url: 'https://sbkhush.com/' },
          { name: 'About', url: 'https://sbkhush.com/about' },
        ]}
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <BreadcrumbNav currentLabel="About" />

          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
              About {brandName}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A]">
              Unified Commerce Infrastructure Built for Local Reality
            </h1>
            <p className="text-base text-[#475569] leading-relaxed">
              {brandName} is a multi-tenant ecommerce management software and POS platform designed
              so independent merchants can operate an online storefront, physical counter billing,
              stock ledger, and customer Khata from one clean workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-2.5">
              <ShieldCheck className="w-5 h-5 text-[#065F46]" />
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Strict Tenant Security
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                Every business workspace lives under strict Firestore security rules, role-based
                staff permissions, and protected private payment proof storage.
              </p>
            </section>
            <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-2.5">
              <Lock className="w-5 h-5 text-[#065F46]" />
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Zero Commission on Orders
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                Predictable PKR monthly or yearly subscriptions replace percentage order commissions,
                helping merchants keep full margin on Cash on Delivery and wallet orders.
              </p>
            </section>
            <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-2.5">
              <Globe className="w-5 h-5 text-[#065F46]" />
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Multi-Industry Blueprints
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                Tailored dashboards and public storefronts support retail, wholesale, restaurants,
                home &amp; professional services, real estate agencies, dairy delivery, gyms,
                clinics, car washes, showrooms, and salons.
              </p>
            </section>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Explore Further
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              Review all platform modules, compare subscription tiers, or contact our team directly
              for onboarding assistance.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/features"
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#065F46] text-xs font-semibold text-[#0F172A]"
              >
                Explore Features
              </Link>
              <Link
                to="/pricing"
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#065F46] text-xs font-semibold text-[#0F172A]"
              >
                Compare Plans
              </Link>
              <Link
                to="/contact"
                className="px-4 py-2 rounded-lg bg-[#065F46] hover:bg-[#047857] text-xs font-semibold text-white inline-flex items-center gap-1.5"
              >
                Contact Onboarding Team <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};

/* ========================================================================== */
/* /contact                                                                   */
/* ========================================================================== */
export const PlatformContactPage: React.FC = () => {
  const { platformSettings } = usePlatformShellData(false);
  const brandName = (platformSettings.platformName || BRAND.name).trim();
  const supportEmail = (platformSettings.supportEmail || BRAND.supportEmail).trim();
  const rawPhone = (platformSettings.supportPhone || '').trim();
  const validPhone = rawPhone && !PLACEHOLDER_PHONES.has(rawPhone) ? rawPhone : '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [businessType, setBusinessType] = useState('Retail Store');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;

    trackContactSubmission({ scope: 'platform' });
    const subject = encodeURIComponent(`[${brandName} Inquiry] ${businessType} — ${name.trim()}`);
    const body = encodeURIComponent(
      `Name: ${name.trim()}\nEmail: ${email.trim()}\nBusiness Type: ${businessType}\n\nMessage:\n${message.trim()}`
    );
    window.location.href = `mailto:${supportEmail}?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        hreflangAlternates={getHreflangAlternatesForSubPage('contact')}
        pageTitle={`Contact ${brandName} – Onboarding, Sales & Merchant Support`}
        pageDescription="Contact SB Khush onboarding and support team for assistance launching your online store, counter POS setup, or PKR subscription upgrades."
        breadcrumbs={[
          { name: 'Home', url: 'https://sbkhush.com/' },
          { name: 'Contact', url: 'https://sbkhush.com/contact' },
        ]}
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <BreadcrumbNav currentLabel="Contact" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
                  Contact &amp; Support
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
                  Talk With the {brandName} Onboarding Team
                </h1>
                <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                  Need guidance migrating your catalog, configuring EasyPaisa/JazzCash, or setting up
                  POS permissions for multiple branches? Reach out directly.
                </p>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4 text-sm">
                <a
                  href={`mailto:${supportEmail}`}
                  className="flex items-center gap-3 text-[#0F172A] hover:text-[#065F46] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#065F46] shrink-0" />
                  <span className="font-medium break-all">{supportEmail}</span>
                </a>
                {validPhone && (
                  <a
                    href={`tel:${validPhone.replace(/\s+/g, '')}`}
                    className="flex items-center gap-3 text-[#0F172A] hover:text-[#065F46] transition-colors tabular-nums"
                  >
                    <Phone className="w-4 h-4 text-[#065F46] shrink-0" />
                    <span className="font-medium">{validPhone}</span>
                  </a>
                )}
                <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap gap-3 text-xs">
                  <Link to="/faq" className="text-[#065F46] font-semibold hover:underline">
                    Read FAQs
                  </Link>
                  <span aria-hidden="true">·</span>
                  <Link to="/pricing" className="text-[#065F46] font-semibold hover:underline">
                    View PKR Plans
                  </Link>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F172A]">
                  Send an Onboarding or Support Message
                </h2>
                <p className="text-xs text-[#475569] mt-1">
                  Prepare your inquiry below to launch a pre-filled email to {supportEmail}.
                </p>
              </div>

              {submitted && (
                <div
                  role="status"
                  className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5" />
                  <span>
                    Your email client has been prepared for{' '}
                    <strong className="font-semibold">{supportEmail}</strong>. You can also message
                    directly using the email link on the left.
                  </span>
                </div>
              )}

              <form onSubmit={handleInquirySubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Your Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Usman Tariq"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#065F46]"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@business.pk"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#065F46]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-business" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Business Category
                  </label>
                  <select
                    id="contact-business"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-sm bg-white focus:outline-hidden focus:ring-2 focus:ring-[#065F46]"
                  >
                    <option value="Retail Store">Retail / General Store</option>
                    <option value="Clothing & Fashion">Clothing &amp; Garments</option>
                    <option value="Cosmetics & Pharmacy">Cosmetics or Pharmacy</option>
                    <option value="Electronics">Electronics &amp; Accessories</option>
                    <option value="Dairy & Food">Dairy / Milk Shop</option>
                    <option value="Service Business">Gym / Clinic / Salon / Car Wash / Showroom</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    How Can We Help? *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your store catalog, POS needs, or subscription question..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#065F46]"
                  />
                </div>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" /> Compose Support Email
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};

/* ========================================================================== */
/* /faq                                                                       */
/* ========================================================================== */
const EXTENDED_FAQ_ITEMS = [
  ...PLATFORM_FAQ_ITEMS,
  {
    q: 'Does POS billing automatically deduct from online store inventory?',
    a: 'Yes. Every walk-in POS sale and online storefront order shares the same product inventory ledger inside your store dashboard, preventing overselling across channels.',
  },
  {
    q: 'Does SB Khush support EasyPaisa, JazzCash, and Cash on Delivery?',
    a: 'Yes. Merchants can configure Cash on Delivery (COD), EasyPaisa, JazzCash, bank transfer (IBFT), and free timed Store Self-Pickup directly from Payment Settings.',
  },
  {
    q: 'What types of businesses can use SB Khush?',
    a: 'SB Khush includes tailored setups for general stores, clothing boutiques, cosmetics shops, electronics stores, pharmacies, dairy delivery stores, gyms, medical clinics, car washes, car showrooms, and barber salons.',
  },
];

export const PlatformFaqPage: React.FC = () => {
  const { platformSettings } = usePlatformShellData(false);
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const brandName = (platformSettings.platformName || BRAND.name).trim();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        faqs={EXTENDED_FAQ_ITEMS}
        hreflangAlternates={getHreflangAlternatesForSubPage('faq')}
        pageTitle={`FAQ – Ecommerce Software, POS & Billing Questions | ${brandName}`}
        pageDescription="Answers to common questions about SB Khush onboarding, POS billing, EasyPaisa/JazzCash/COD payments, staff permissions, and multi-tenant data isolation."
        breadcrumbs={[
          { name: 'Home', url: 'https://sbkhush.com/' },
          { name: 'FAQ', url: 'https://sbkhush.com/faq' },
        ]}
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <BreadcrumbNav currentLabel="FAQ" />

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
              Frequently Asked Questions
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A]">
              Common Questions About {brandName}
            </h1>
            <p className="text-base text-[#475569]">
              Everything merchants ask about onboarding, POS stock sync, Pakistani payment
              workflows, and tenant security.
            </p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl divide-y divide-[#E2E8F0] px-6">
            {EXTENDED_FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q} className="py-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="w-full text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A]">
                      {item.q}
                    </h2>
                    <ChevronDown
                      className={`w-4 h-4 text-[#475569] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-[#065F46]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm text-[#475569] leading-relaxed">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#E2E8F0] rounded-xl p-6">
            <div className="flex items-center gap-3">
              <HelpCircle className="w-5 h-5 text-[#065F46] shrink-0" />
              <p className="text-sm font-medium text-[#0F172A]">
                Still need help? Contact our onboarding support team directly.
              </p>
            </div>
            <Link
              to="/contact"
              className="px-4 py-2 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white text-xs font-semibold transition-colors"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};

/* ========================================================================== */
/* 404 Not Found Page (with noindex meta)                                     */
/* ========================================================================== */
export const PlatformNotFoundPage: React.FC = () => {
  const { platformSettings } = usePlatformShellData(false, false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        noindex
        pageTitle="404 Page Not Found | SB Khush"
        pageDescription="The requested page could not be found on SB Khush."
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center space-y-5">
          <p className="font-mono text-sm font-bold text-[#065F46] tracking-widest">ERROR 404</p>
          <h1 className="font-display text-3xl font-extrabold text-[#0F172A]">Page Not Found</h1>
          <p className="text-sm text-[#475569] leading-relaxed">
            The URL you requested does not exist or may have been moved. Explore our public pages
            below to continue.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/"
              className="px-5 py-2.5 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white text-xs font-semibold transition-colors"
            >
              Platform Home
            </Link>
            <Link
              to="/features"
              className="px-4 py-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#065F46] text-xs font-semibold text-[#0F172A]"
            >
              Features
            </Link>
            <Link
              to="/pricing"
              className="px-4 py-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#065F46] text-xs font-semibold text-[#0F172A]"
            >
              Pricing
            </Link>
            <Link
              to="/contact"
              className="px-4 py-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#065F46] text-xs font-semibold text-[#0F172A]"
            >
              Contact
            </Link>
          </div>
        </div>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};
