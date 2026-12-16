import { apiClient, unwrap } from './api';

export const paymentService = {
  async createPayment(tenantSlug, payload) {
    const res = await apiClient.post(`/tenants/${tenantSlug}/payments`, payload);
    return unwrap(res);
  },

  async listMyPayments(tenantSlug, params = {}) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/payments/my`, { params });
    return unwrap(res);
  },

  async listTenantPayments(tenantSlug, params = {}) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/payments`, { params });
    return unwrap(res);
  },

  async getPaymentDetails(tenantSlug, paymentId) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/payments/${paymentId}`);
    return unwrap(res);
  },

  async updatePaymentStatus(tenantSlug, paymentId, payload) {
    const res = await apiClient.patch(`/tenants/${tenantSlug}/payments/${paymentId}/status`, payload);
    return unwrap(res);
  },
};
