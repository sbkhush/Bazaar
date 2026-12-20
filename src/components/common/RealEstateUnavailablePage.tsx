import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Building2, MessageCircle, Wrench } from 'lucide-react';
import { PublicNavbar } from '../../platform/components/PublicNavbar';
import { PlatformFooter } from '../../platform/components/ShowcaseAndPricingSection';
import { DynamicSeoHead } from './DynamicSeoHead';

interface RealEstateUnavailablePageProps {
  compact?: boolean;
}

export const RealEstateUnavailablePage: React.FC<RealEstateUnavailablePageProps> = ({
  compact = false,
}) => {
  const body = (
    <div className="max-w-xl mx-auto rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#FFFDFA] dark:bg-[#12161C] p-8 sm:p-10 text-center space-y-5">
      <div className="w-12 h-12 rounded-xl border border-[#DFD7C8] dark:border-[#252C36] bg-[#F7F3EC] dark:bg-[#191F27] text-[#9A793E] dark:text-[#C9A76A] flex items-center justify-center mx-auto">
        <Building2 className="w-6 h-6" strokeWidth={1.6} />
      </div>
      <div className="space-y-2">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#9A793E] dark:text-[#C9A76A]">
          Module Temporarily Unavailable
        </p>
        <h1 className="font-display text-2xl font-bold text-[#111317] dark:text-[#F4EFE6]">
          Real Estate Portal Under Verification
        </h1>
        <p className="text-sm text-[#545861] dark:text-[#A3A8B2] leading-relaxed">
          We are completing end-to-end verification for property listings, agency pages, and lead
          workflows before opening this module publicly. All existing agency records remain safely
          preserved.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          to={compact ? '/dashboard' : '/'}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B6B54] hover:bg-[#085442] dark:bg-[#149B78] dark:hover:bg-[#18B88C] text-white text-sm font-semibold transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          {compact ? 'Back to Dashboard' : 'Back to Home'}
        </Link>
        {!compact && (
          <Link
            to="/services"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#DFD7C8] dark:border-[#252C36] bg-[#F7F3EC] dark:bg-[#191F27] text-[#111317] dark:text-[#F4EFE6] text-sm font-semibold hover:border-[#B89452] transition-colors whitespace-nowrap"
          >
            <Wrench className="w-4 h-4" />
            Services Marketplace
          </Link>
        )}
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#DFD7C8] dark:border-[#252C36] text-[#545861] dark:text-[#A3A8B2] hover:text-[#111317] dark:hover:text-[#F4EFE6] text-sm font-medium transition-colors whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4" />
          Contact Support
        </Link>
      </div>
    </div>
  );

  if (compact) {
    return <div className="py-12 px-4">{body}</div>;
  }

  return (
    <div className="min-h-screen bg-[#F7F3EC] dark:bg-[#0B0D10] text-[#111317] dark:text-[#F4EFE6] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        noindex
        pageTitle="Real Estate Portal Temporarily Unavailable | SB Khush"
        pageDescription="The SB Khush real estate module is temporarily hidden while undergoing end-to-end verification."
      />
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-16">{body}</main>
      <PlatformFooter />
    </div>
  );
};
