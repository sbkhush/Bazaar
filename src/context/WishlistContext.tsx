import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { useTenant } from './TenantContext';
import { saveShopUserWishlist, loadShopUserWishlist } from '../services/tenantService';

interface WishlistContextType {
  wishlistIds: string[];
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const { shopId } = useTenant();
  const storageKey = `sbkhush_wishlist_${shopId}`;
  const legacyStorageKey = `bazaarpk_wishlist_${shopId}`;

  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [hydratedLocalShop, setHydratedLocalShop] = useState<string | null>(null);
  const [hydratedRemoteKey, setHydratedRemoteKey] = useState<string | null>(null);

  useEffect(() => {
    try {
      let saved = localStorage.getItem(storageKey);
      if (!saved) {
        const legacy = localStorage.getItem(legacyStorageKey);
        if (legacy) {
          localStorage.setItem(storageKey, legacy);
          localStorage.removeItem(legacyStorageKey);
          saved = legacy;
        }
      }
      setWishlistIds(saved ? JSON.parse(saved) : []);
    } catch {
      setWishlistIds([]);
    } finally {
      setHydratedLocalShop(shopId);
      setHydratedRemoteKey(null);
    }
  }, [shopId, storageKey, legacyStorageKey]);

  useEffect(() => {
    if (!currentUser?.uid || !shopId || hydratedLocalShop !== shopId) return;
    let active = true;
    const targetRemoteKey = `${shopId}::${currentUser.uid}`;

    loadShopUserWishlist(shopId, currentUser.uid)
      .then((ids) => {
        if (!active) return;
        if (ids && ids.length > 0) {
          setWishlistIds((prev) => Array.from(new Set([...prev, ...ids])));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) {
          setHydratedRemoteKey(targetRemoteKey);
        }
      });

    return () => {
      active = false;
    };
  }, [currentUser?.uid, shopId, hydratedLocalShop]);

  useEffect(() => {
    if (hydratedLocalShop !== shopId) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(wishlistIds));
    } catch {}

    const targetRemoteKey = currentUser?.uid && shopId ? `${shopId}::${currentUser.uid}` : null;
    if (currentUser?.uid && shopId && hydratedRemoteKey === targetRemoteKey) {
      saveShopUserWishlist(shopId, currentUser.uid, wishlistIds);
    }
  }, [wishlistIds, currentUser?.uid, shopId, storageKey, hydratedLocalShop, hydratedRemoteKey]);

  const toggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const isInWishlist = (productId: string) => wishlistIds.includes(productId);

  return (
    <WishlistContext.Provider value={{ wishlistIds, toggleWishlist, isInWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) throw new Error('useWishlist must be used within a WishlistProvider');
  return context;
};
