import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export const PWAStatusBanner: React.FC = () => {
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const iconUrl = `${import.meta.env.BASE_URL || '/'}favicon.svg`;

  if (!isOffline) return null;

  return (
    <div
      role="status"
      className="fixed top-2 left-1/2 -translate-x-1/2 z-[120] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-950 text-amber-100 text-xs font-semibold shadow-lg border border-amber-700/60"
    >
      <img src={iconUrl} alt="" className="w-3.5 h-3.5 rounded-xs shrink-0" />
      <WifiOff className="w-3.5 h-3.5 text-amber-400" />
      <span>You are offline — showing cached storefront content</span>
    </div>
  );
};
