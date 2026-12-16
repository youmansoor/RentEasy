import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { storage } from '../utils/storage';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [loading, setLoading] = useState(() => Boolean(storage.getUserToken()));

  const clearSession = useCallback(() => {
    storage.clearUserToken();
    storage.clearActiveTenantSlug();
    setUser(null);
    setMemberships([]);
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = storage.getUserToken();
    if (!token) {
      setLoading(false);
      return null;
    }
    try {
      const { data } = await authService.getMe();
      setUser(data.user || null);
      setMemberships(data.memberships || []);
      return data;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const onUnauthorized = () => clearSession();
    window.addEventListener('renteasy:user-unauthorized', onUnauthorized);
    return () => window.removeEventListener('renteasy:user-unauthorized', onUnauthorized);
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const { data } = await authService.login(credentials);
    storage.setUserToken(data.token);
    setUser(data.user);
    setMemberships(data.memberships || []);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await authService.register(payload);
    storage.setUserToken(data.token);
    setUser(data.user);
    setMemberships(data.memberships || []);
    return data;
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const getMembershipForSlug = useCallback(
    (slug) => {
      if (!slug) return null;
      return (
        memberships.find(
          (m) => m.tenantId?.slug?.toLowerCase() === slug.toLowerCase() && m.status === 'Active'
        ) || null
      );
    },
    [memberships]
  );

  const adminMemberships = useMemo(
    () => memberships.filter((m) => ['owner', 'admin', 'staff'].includes(m.role) && m.status === 'Active'),
    [memberships]
  );

  const customerMemberships = useMemo(
    () => memberships.filter((m) => m.status === 'Active'),
    [memberships]
  );

  const value = useMemo(
    () => ({
      user,
      memberships,
      adminMemberships,
      customerMemberships,
      isAuthenticated: Boolean(user),
      loading,
      login,
      register,
      logout,
      refreshProfile,
      getMembershipForSlug,
      setUser,
    }),
    [
      user,
      memberships,
      adminMemberships,
      customerMemberships,
      loading,
      login,
      register,
      logout,
      refreshProfile,
      getMembershipForSlug,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
