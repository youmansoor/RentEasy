import { apiClient, unwrap } from './api';

export const reviewService = {
  async listReviews(tenantSlug, params = {}) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/reviews`, { params });
    return unwrap(res);
  },

  async listVehicleReviews(tenantSlug, vehicleId, params = {}) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/vehicles/${vehicleId}/reviews`, { params });
    return unwrap(res);
  },

  async submitReview(tenantSlug, payload) {
    const res = await apiClient.post(`/tenants/${tenantSlug}/reviews`, payload);
    return unwrap(res);
  },

  async updateReview(tenantSlug, reviewId, payload) {
    const res = await apiClient.patch(`/tenants/${tenantSlug}/reviews/${reviewId}`, payload);
    return unwrap(res);
  },

  async deleteReview(tenantSlug, reviewId) {
    const res = await apiClient.delete(`/tenants/${tenantSlug}/reviews/${reviewId}`);
    return unwrap(res);
  },

  async moderateReview(tenantSlug, reviewId, payload) {
    const res = await apiClient.patch(`/tenants/${tenantSlug}/reviews/${reviewId}/moderate`, payload);
    return unwrap(res);
  },
};
