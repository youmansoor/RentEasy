const USER_TOKEN_KEY = 'renteasy_user_token';
const PLATFORM_TOKEN_KEY = 'renteasy_platform_token';
const ACTIVE_TENANT_SLUG_KEY = 'renteasy_active_tenant_slug';

export const storage = {
  getUserToken: () => localStorage.getItem(USER_TOKEN_KEY),
  setUserToken: (token) => {
    if (token) localStorage.setItem(USER_TOKEN_KEY, token);
    else localStorage.removeItem(USER_TOKEN_KEY);
  },
  clearUserToken: () => localStorage.removeItem(USER_TOKEN_KEY),

  getPlatformToken: () => localStorage.getItem(PLATFORM_TOKEN_KEY),
  setPlatformToken: (token) => {
    if (token) localStorage.setItem(PLATFORM_TOKEN_KEY, token);
    else localStorage.removeItem(PLATFORM_TOKEN_KEY);
  },
  clearPlatformToken: () => localStorage.removeItem(PLATFORM_TOKEN_KEY),

  getActiveTenantSlug: () => localStorage.getItem(ACTIVE_TENANT_SLUG_KEY),
  setActiveTenantSlug: (slug) => {
    if (slug) localStorage.setItem(ACTIVE_TENANT_SLUG_KEY, slug);
    else localStorage.removeItem(ACTIVE_TENANT_SLUG_KEY);
  },
  clearActiveTenantSlug: () => localStorage.removeItem(ACTIVE_TENANT_SLUG_KEY),
};
