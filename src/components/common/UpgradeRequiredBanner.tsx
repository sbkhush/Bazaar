import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, ArrowUpRight } from 'lucide-react';

interface UpgradeRequiredBannerProps {
  title?: string;
  description?: string;
  requiredPlan?: string;
  ctaLabel?: string;
}

export const UpgradeRequiredBanner: React.FC<UpgradeRequiredBannerProps> = ({
  title = 'Upgrade Required for This Module',
  description = 'Your existing store data remains safely preserved. Upgrade or renew your subscription plan to unlock this capability.',
  requiredPlan,
  ctaLabel = 'View Plans & Upgrade',
}) => {
  return (
    <div className="bg-white border border-amber-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">{description}</p>
          {requiredPlan && (
            <p className="text-[11px] font-semibold text-amber-900">
              Recommended Tier: {requiredPlan}
            </p>
          )}
        </div>
      </div>
      <Link
        to="/dashboard/subscription"
        className="px-4 py-2.5 bg-[#065F46] hover:bg-emerald-900 text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
      >
        <span>{ctaLabel}</span>
        <ArrowUpRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
};
