import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, QrCode, ShieldCheck, Store, UtensilsCrossed, Wrench } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import heroCommerceImg from '../../assets/images/hero_editorial_commerce_1797010115997.webp';
import { SafeImage } from '../../components/common/SafeImage';

type PreviewKey = 'retail' | 'restaurant' | 'services';

interface PreviewModule {
  id: PreviewKey;
  label: string;
  accentHex: string;
  icon: React.FC<{ className?: string }>;
  eyebrow: string;
  headline: string;
  routeExample: string;
  ctaTo: string;
  ctaLabel: string;
  capabilities: Array<{ title: string; detail: string }>;
}

const PREVIEW_MODULES: PreviewModule[] = [
  {
    id: 'retail',
    label: 'Retail & POS',
    accentHex: '#18B88C',
    icon: Store,
    eyebrow: 'Warm Champagne · Jade',
    headline: 'Counter POS, Stock Ledger & Online Storefront',
    routeExample: 'sbkhush.com/s/your-store',
    ctaTo: '/register?type=general_store',
    ctaLabel: 'Launch Retail Store',
    capabilities: [
      { title: 'Barcode Counter POS', detail: 'Instant billing across piece, KG, litre & carton units.' },
      { title: 'Customer Udhaar Khata', detail: 'Running credit balances, supplier bills & recovery logs.' },
      { title: 'COD & Local Wallets', detail: 'EasyPaisa, JazzCash, IBFT proof & timed self-pickup.' },
    ],
  },
  {
    id: 'restaurant',
    label: 'Restaurant QR',
    accentHex: '#D17A4A',
    icon: UtensilsCrossed,
    eyebrow: 'Deep Espresso · Copper',
    headline: 'Dedicated Counter POS, Table QR & Kitchen Display',
    routeExample: 'sbkhush.com/r/your-kitchen/menu',
    ctaTo: '/register?accountType=restaurant_owner',
    ctaLabel: 'Register Restaurant',
    capabilities: [
      { title: 'Dine-In & Takeaway POS', detail: 'Modifiers, hold/resume drafts, table transfers & receipts.' },
      { title: 'Per-Table QR Ordering', detail: 'Guests scan and browse live PKR menus without an app.' },
      { title: 'Kitchen Status Board', detail: 'Preparation queue synced with manual payment verification.' },
    ],
  },
  {
    id: 'services',
    label: 'Home Services',
    accentHex: '#22B3C8',
    icon: Wrench,
    eyebrow: 'Graphite · Teal',
    headline: 'Verified Service Profiles, Quotes & Bookings',
    routeExample: 'sbkhush.com/service-provider/your-name',
    ctaTo: '/register?accountType=service_provider',
    ctaLabel: 'Join Services Marketplace',
    capabilities: [
      { title: 'Public Service Catalog', detail: 'List electricians, plumbers, AC repair, cleaning & more.' },
      { title: 'Job & Booking Queue', detail: 'Schedule visits, send estimates & track status updates.' },
      { title: 'Admin-Reviewed Profiles', detail: 'Stable shareable links published cleanly after verification.' },
    ],
  },
];

export const Hero3DShowcase: React.FC<{ announcement?: string }> = ({ announcement }) => {
  const prefersReducedMotion = useReducedMotion();
  const [activePreview, setActivePreview] = useState<PreviewKey>('retail');
  const current = PREVIEW_MODULES.find((m) => m.id === activePreview) || PREVIEW_MODULES[0];

  const scrollToCatalog = () => {
    const el = document.getElementById('catalog');
    if (el) {
      el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="top"
      className="relative bg-[#F7F3EC] dark:bg-[#0B0D10] text-[#111317] dark:text-[#F4EFE6] pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-18 lg:pb-24 overflow-hidden hero-grid-surface"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {announcement && announcement.trim() && (
          <div className="mb-8 rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] px-4 py-2.5 text-center text-xs font-medium text-[#111317] dark:text-[#F4EFE6]">
            {announcement.trim()}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Editorial Column */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-center space-y-6"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A793E] dark:text-[#C9A76A]">
              Pakistan Commerce Operating System · Multi-Industry
            </p>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-[#111317] dark:text-[#F4EFE6] text-balance">
              SB Khush – Smart Business &amp; Shop Management Platform
            </h1>

            <p className="font-display-serif italic text-xl sm:text-2xl text-[#0B6B54] dark:text-[#C9A76A] leading-snug -mt-2">
              Command your store, kitchen, or service desk from one disciplined cloud.
            </p>

            <p className="text-base sm:text-[17px] text-[#545861] dark:text-[#A3A8B2] leading-relaxed max-w-xl">
              SB Khush unifies independent online storefronts, counter POS billing, QR restaurant
              ordering, service bookings, stock inventory, and customer Khata ledgers—engineered
              for Pakistani merchants with native PKR pricing, EasyPaisa, JazzCash, and COD.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to="/register"
                className="px-6 py-3 rounded-lg bg-[#0B6B54] hover:bg-[#085442] dark:bg-[#149B78] dark:hover:bg-[#18B88C] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                Start Free Setup
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={scrollToCatalog}
                className="px-6 py-3 rounded-lg border border-[#C9BEA9] dark:border-[#353F4D] bg-[#FFFDFA] dark:bg-[#12161C] hover:border-[#B89452] dark:hover:border-[#C9A76A] text-[#111317] dark:text-[#F4EFE6] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore Industries
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-[#DFD7C8] dark:border-[#252C36] text-xs text-[#545861] dark:text-[#A3A8B2]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0B6B54] dark:text-[#18B88C]" />
                Isolated Tenant Security
              </span>
              <span className="inline-flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5 text-[#9A793E] dark:text-[#C9A76A]" />
                Dedicated Store &amp; QR URL
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5 text-[#0B6B54] dark:text-[#18B88C]" />
                English · اردو · Roman Urdu
              </span>
            </div>
          </motion.div>

          {/* Right Signature Editorial Composition */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-center"
          >
            <div className="rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#0E1116] text-[#F4EFE6] overflow-hidden shadow-xl">
              {/* Photographic Header Frame */}
              <div className="relative aspect-[16/9] overflow-hidden border-b border-white/10">
                <SafeImage
                  src={heroCommerceImg}
                  alt="SB Khush multi-industry business management, POS billing, and storefront cloud interface"
                  width={1376}
                  height={768}
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  loading="eager"
                  decoding="async"
                  className="w-full h-full object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0E1116] via-[#0E1116]/35 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-medium tracking-[0.1em] uppercase text-[#C9A76A]">
                      Interactive Workspace Preview
                    </p>
                    <p className="font-mono text-xs text-[#F4EFE6]/90 ltr-isolate">
                      {current.routeExample}
                    </p>
                  </div>
                </div>
              </div>

              {/* Interactive Industry Switcher */}
              <div className="p-4 sm:p-5 space-y-4">
                <div
                  role="tablist"
                  aria-label="Preview SB Khush industry modules"
                  className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-white/5 border border-white/10"
                >
                  {PREVIEW_MODULES.map((mod) => {
                    const isActive = mod.id === activePreview;
                    const Icon = mod.icon;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActivePreview(mod.id)}
                        className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-[#F4EFE6] text-[#0E1116]'
                            : 'text-[#A3A8B2] hover:text-[#F4EFE6]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{mod.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-sm sm:text-base font-bold text-[#F4EFE6]">
                      {current.headline}
                    </h2>
                    <span
                      className="text-[11px] font-medium tracking-wide"
                      style={{ color: current.accentHex }}
                    >
                      {current.eyebrow}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    {current.capabilities.map((cap) => (
                      <div
                        key={cap.title}
                        className="rounded-lg bg-white/[0.04] border border-white/10 p-3 space-y-1"
                      >
                        <p className="text-xs font-semibold text-[#F4EFE6]">{cap.title}</p>
                        <p className="text-[11px] text-[#A3A8B2] leading-relaxed">{cap.detail}</p>
                      </div>
                    ))}
                  </div>

                  <div className="pt-1 flex items-center justify-between border-t border-white/10">
                    <span className="text-[11px] text-[#A3A8B2]">
                      Real platform modules · Configured at signup
                    </span>
                    <Link
                      to={current.ctaTo}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C9A76A] hover:text-[#DEC18A] transition-colors whitespace-nowrap py-1.5"
                    >
                      {current.ctaLabel}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
