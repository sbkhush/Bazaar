import React, { useEffect, useState } from 'react';
import { PlatformSettings, SubscriptionPlan, ShopPublic } from '../types';
import { DEFAULT_PLATFORM_SETTINGS, DEFAULT_SUBSCRIPTION_PLANS } from '../data/seedData';
import {
  getCachedActiveSubscriptionPlans,
  getSubscriptionPlans,
  getActiveDirectoryShopsPublic,
  getPlatformSettings,
} from '../services/platformService';
import { DynamicSeoHead } from '../components/common/DynamicSeoHead';
import { getHreflangAlternatesForSubPage } from '../data/seoMultilingualData';
import { usePublicWebMcpTools } from '../utils/webmcp';
import { PublicNavbar } from './components/PublicNavbar';
import { Hero3DShowcase } from './components/Hero3DShowcase';
import { FeaturesAndSolutionsSection } from './components/FeaturesAndSolutionsSection';
import { PLATFORM_FAQ_ITEMS, ShowcaseAndPricingSection } from './components/ShowcaseAndPricingSection';

export const PlatformLandingPage: React.FC = () => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>(() => getCachedActiveSubscriptionPlans());
  const [plansLoading, setPlansLoading] = useState<boolean>(
    () => getCachedActiveSubscriptionPlans().length === 0
  );
  const [shops, setShops] = useState<ShopPublic[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);

  usePublicWebMcpTools({ plans, enabled: true });

  useEffect(() => {
    let active = true;
    getSubscriptionPlans(true)
      .then((loaded) => {
        if (!active) return;
        setPlans(loaded);
        setPlansLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setPlans((prev) => (prev.length > 0 ? prev : DEFAULT_SUBSCRIPTION_PLANS.filter((p) => p.isActive)));
        setPlansLoading(false);
      });

    getActiveDirectoryShopsPublic()
      .then((loadedShops) => {
        if (active) setShops(loadedShops);
      })
      .catch(() => {});

    getPlatformSettings()
      .then((stg) => {
        if (active) setPlatformSettings(stg);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F3EC] dark:bg-[#0B0D10] text-[#111317] dark:text-[#F4EFE6] flex flex-col transition-colors">
      <DynamicSeoHead
        mode="platform"
        platformSettings={platformSettings}
        plans={plans}
        faqs={PLATFORM_FAQ_ITEMS}
        hreflangAlternates={getHreflangAlternatesForSubPage('home')}
      />
      <PublicNavbar platformSettings={platformSettings} />
      <main className="flex-1">
        <Hero3DShowcase announcement={platformSettings.announcement} />
        <FeaturesAndSolutionsSection />
        <ShowcaseAndPricingSection
          plans={plans}
          plansLoading={plansLoading}
          shops={shops}
          platformSettings={platformSettings}
        />
      </main>
    </div>
  );
};
