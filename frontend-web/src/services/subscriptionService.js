import { apiClient, unwrap } from './api';

export const subscriptionService = {
  async listPublicPlans() {
    const res = await apiClient.get('/plans');
    return unwrap(res);
  },

  async getTenantSubscription(tenantSlug) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/subscription`);
    return unwrap(res);
  },
};
