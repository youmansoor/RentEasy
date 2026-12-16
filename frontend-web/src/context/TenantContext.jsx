import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { tenantService } from '../services/tenantService';
import { storage } from '../utils/storage';
import { extractApiError, extractApiErrorCode } from '../utils/formatters';
import { useAuth } from './AuthContext';

const TenantContext = createContext(null);

export const TenantProvider = ({ tenantSlug, mode = 'public', children }) => {
  const { getMembershipForSlug } = useAuth();
  const [tenant, setTenant] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(Boolean(tenantSlug));
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState(null);

  const membership = useMemo(() => getMembershipForSlug(tenantSlug), [getMembershipForSlug, tenantSlug]);

  const loadTenant = useCallback(async () => {
    if (!tenantSlug) {
      setTenant(null);
      setSettings(null);
      setError('');
      setErrorCode(null);
      setLoading(false);
      storage.clearActiveTenantSlug();
      return;
    }

    // Clear stale tenant data immediately on slug switch
    setTenant(null);
    setSettings(null);
    setError('');
    setErrorCode(null);
    setLoading(true);
    storage.setActiveTenantSlug(tenantSlug);

    try {
      const res =
        mode === 'admin'
          ? await tenantService.getTenantProfile(tenantSlug)
          : await tenantService.getPublicTenant(tenantSlug);

      setTenant(res.data.tenant || null);
      setSettings(res.data.settings || null);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load business information.'));
      setErrorCode(extractApiErrorCode(err));
    } finally {
      setLoading(false);
    }
  }, [tenantSlug, mode]);

  useEffect(() => {
    loadTenant();
  }, [loadTenant]);

  const value = useMemo(
    () => ({
      tenant,
      settings,
      tenantSlug: tenantSlug || null,
      membership,
      userRole: membership?.role || null,
      tenantStatus: tenant?.status || membership?.tenantId?.status || null,
      loading,
      error,
      errorCode,
      reloadTenant: loadTenant,
    }),
    [tenant, settings, tenantSlug, membership, loading, error, errorCode, loadTenant]
  );

  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>;
};

export const useTenant = () => {
  const ctx = useContext(TenantContext);
  if (!ctx) throw new Error('useTenant must be used within TenantProvider');
  return ctx;
};
