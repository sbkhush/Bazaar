import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, Loader2, ShieldCheck } from 'lucide-react';
import {
  BRAND,
  DEFAULT_PLATFORM_PRIVACY_POLICY,
  DEFAULT_PLATFORM_TERMS,
} from '../config/brand';
import { DEFAULT_PLATFORM_SETTINGS } from '../data/seedData';
import { getPlatformSettings } from '../services/platformService';
import { PlatformSettings } from '../types';
import { DynamicSeoHead } from '../components/common/DynamicSeoHead';
import { PublicNavbar } from '../platform/components/PublicNavbar';
import { PlatformFooter } from '../platform/components/ShowcaseAndPricingSection';
import { BrandLogo } from '../components/common/BrandLogo';
import { usePublicWebMcpTools } from '../utils/webmcp';

interface PlatformLegalPageProps {
  type: 'privacy' | 'terms';
}

export const PlatformLegalPage: React.FC<PlatformLegalPageProps> = ({ type }) => {
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [loading, setLoading] = useState(true);

  usePublicWebMcpTools({ enabled: true });

  useEffect(() => {
    let active = true;
    getPlatformSettings()
      .then((res) => {
        if (active && res) setPlatformSettings(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const isPrivacy = type === 'privacy';
  const brandName = (platformSettings.platformName || BRAND.name).trim();
  const title = isPrivacy ? `${brandName} Privacy Policy` : `${brandName} Terms & Conditions`;
  const customBody = isPrivacy
    ? platformSettings.privacyPolicyContent
    : platformSettings.termsContent;
  const body =
    customBody && customBody.trim()
      ? customBody.trim()
      : isPrivacy
        ? DEFAULT_PLATFORM_PRIVACY_POLICY
        : DEFAULT_PLATFORM_TERMS;

  const updatedLabel = platformSettings.legalUpdatedAt
    ? new Date(platformSettings.legalUpdatedAt).toLocaleDateString('en-PK', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Production Release';

  const pageUrl = isPrivacy
    ? 'https://sbkhush.com/privacy-policy'
    : 'https://sbkhush.com/terms-and-conditions';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        pageTitle={`${title} | ${brandName}`}
        pageDescription={body.replace(/\s+/g, ' ').slice(0, 155)}
        breadcrumbs={[
          { name: 'Home', url: 'https://sbkhush.com/' },
          { name: title, url: pageUrl },
        ]}
      />
      <PublicNavbar platformSettings={platformSettings} />

      <main className="flex-1 py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#475569] hover:text-[#0F172A] transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to {brandName} Home
            </Link>
            <div className="flex items-center gap-2 text-xs">
              <Link
                to={isPrivacy ? '/terms-and-conditions' : '/privacy-policy'}
                className="px-3.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#065F46] text-[#0F172A] font-semibold transition"
              >
                {isPrivacy ? 'Read Terms & Conditions' : 'Read Privacy Policy'}
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white font-semibold transition"
              >
                Start Free Trial
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-10 shadow-xs space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#065F46]">
                  {isPrivacy ? (
                    <ShieldCheck className="w-4 h-4" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                  <span>Platform Legal Governance · {BRAND.domain}</span>
                </div>
                <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
                  {title}
                </h1>
                <p className="text-xs text-[#475569]">
                  Last Updated: <span className="text-[#0F172A] font-semibold">{updatedLabel}</span>{' '}
                  · Support:{' '}
                  <a
                    href={`mailto:${platformSettings.supportEmail || BRAND.supportEmail}`}
                    className="text-[#065F46] font-semibold hover:underline"
                  >
                    {platformSettings.supportEmail || BRAND.supportEmail}
                  </a>
                </p>
              </div>
              <BrandLogo variant="compact" tone="dark" size="sm" />
            </div>

            {loading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#475569]">
                <Loader2 className="w-4 h-4 animate-spin text-[#065F46]" />
                Loading platform legal policy...
              </div>
            ) : (
              <div className="text-xs sm:text-sm text-[#475569] leading-7 whitespace-pre-line font-normal">
                {body}
              </div>
            )}

            <div className="pt-6 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-[#475569]">
              <p>
                Looking for an individual store&apos;s customer policy? Open the Privacy Policy or
                Terms link inside that store&apos;s footer (
                <span className="font-mono text-[#0F172A]">/s/shop-slug/privacy-policy</span>).
              </p>
              <span className="shrink-0">
                © {new Date().getFullYear()} {brandName}
              </span>
            </div>
          </div>
        </div>
      </main>

      <PlatformFooter platformSettings={platformSettings} />
    </div>
  );
};
