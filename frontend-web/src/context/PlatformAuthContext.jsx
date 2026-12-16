import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { storage } from '../utils/storage';

const PlatformAuthContext = createContext(null);

const PLATFORM_USER_STORAGE_KEY = 'renteasy_platform_user';

export const PlatformAuthProvider = ({ children }) => {
  const [platformUser, setPlatformUser] = useState(() => {
    try {
      const raw = localStorage.getItem(PLATFORM_USER_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading] = useState(false);

  const clearPlatformSession = useCallback(() => {
    storage.clearPlatformToken();
    localStorage.removeItem(PLATFORM_USER_STORAGE_KEY);
    setPlatformUser(null);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => clearPlatformSession();
    window.addEventListener('renteasy:platform-unauthorized', onUnauthorized);
    return () => window.removeEventListener('renteasy:platform-unauthorized', onUnauthorized);
  }, [clearPlatformSession]);

  const platformLogin = useCallback(async (credentials) => {
    const { data } = await authService.platformLogin(credentials);
    storage.setPlatformToken(data.token);
    localStorage.setItem(PLATFORM_USER_STORAGE_KEY, JSON.stringify(data.platformUser));
    setPlatformUser(data.platformUser);
    return data;
  }, []);

  const platformLogout = useCallback(() => {
    clearPlatformSession();
  }, [clearPlatformSession]);

  const value = useMemo(
    () => ({
      platformUser,
      isPlatformAuthenticated: Boolean(platformUser && storage.getPlatformToken()),
      loading,
      platformLogin,
      platformLogout,
    }),
    [platformUser, loading, platformLogin, platformLogout]
  );

  return <PlatformAuthContext.Provider value={value}>{children}</PlatformAuthContext.Provider>;
};

export const usePlatformAuth = () => {
  const ctx = useContext(PlatformAuthContext);
  if (!ctx) throw new Error('usePlatformAuth must be used within PlatformAuthProvider');
  return ctx;
};
