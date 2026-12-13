import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import heroCommerceImg from '../../assets/images/hero_editorial_commerce_1797010115997.webp';
import { SafeImage } from '../../components/common/SafeImage';

export const Hero3DShowcase: React.FC<{ announcement?: string }> = ({ announcement }) => {
  const prefersReducedMotion = useReducedMotion();

  const scrollToCatalog = () => {
    const el = document.getElementById('catalog');
    if (el) {
      el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="top"
      className="bg-[#F8FAFC] text-[#0F172A] pt-12 pb-16 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {announcement && announcement.trim() && (
          <div className="mb-8 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-center text-xs font-medium text-[#0F172A]">
            {announcement.trim()}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Copy Column */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 flex flex-col justify-center space-y-6"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#065F46]">
              Ecommerce Software Pakistan · Storefront + POS + Inventory
            </p>

            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-[#0F172A] text-balance">
              Ecommerce Management Software for Online Stores &amp; POS Counters.
            </h1>

            <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-xl">
              Run your online store management software, counter POS billing, stock inventory, and
              customer Khata ledger from one unified ecommerce admin dashboard. Built for Pakistani
              and international merchants with native PKR pricing, EasyPaisa, JazzCash, COD, and
              timed self-pickup.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to="/register"
                className="px-6 py-3 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                Start Free Trial
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={scrollToCatalog}
                className="px-6 py-3 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#065F46] text-[#0F172A] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore 12 Storefronts
              </button>
            </div>

            <p className="text-xs text-[#475569] pt-1">
              14-day free trial included · Zero setup complexity · Dedicated store URL in 60 seconds
            </p>
          </motion.div>

          {/* Right Editorial Visual Column */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 flex items-center"
          >
            <div className="w-full aspect-[16/10] rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-xs">
              <SafeImage
                src={heroCommerceImg}
                alt="SB Khush ecommerce management software and POS counter billing workspace on desktop and storefront"
                width={1376}
                height={768}
                fetchPriority="high"
                referrerPolicy="no-referrer"
                loading="eager"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
