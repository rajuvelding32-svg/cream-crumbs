import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const StoreSettingsContext = createContext(null);

export function StoreSettingsProvider({ children }) {
  const [store, setStore] = useState({
    business: { bakery_name: 'Cream & Crumbs', currency_code: 'INR', currency_symbol: '₹' },
    operating_hours: [],
    delivery: { is_enabled: true },
    pickup: { is_enabled: true },
    categories: [],
    banners: [],
    content: {},
    default_tax: null,
  });
  const [loading, setLoading] = useState(true);

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await apiRequest('/store/bootstrap');
      if (res.data) setStore(res.data);
    } catch {
      // Keep graceful defaults if backend is momentarily unreachable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  return (
    <StoreSettingsContext.Provider value={{ ...store, loading, refreshStore: loadBootstrap }}>
      {children}
    </StoreSettingsContext.Provider>
  );
}

export function useStoreSettings() {
  const ctx = useContext(StoreSettingsContext);
  if (!ctx) throw new Error('useStoreSettings must be used inside StoreSettingsProvider');
  return ctx;
}
