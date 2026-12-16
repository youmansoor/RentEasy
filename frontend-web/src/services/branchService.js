import { apiClient, unwrap } from './api';

export const branchService = {
  async listBranches(tenantSlug, params = {}) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/branches`, { params });
    return unwrap(res);
  },

  async getBranch(tenantSlug, branchId) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/branches/${branchId}`);
    return unwrap(res);
  },

  async createBranch(tenantSlug, payload) {
    const res = await apiClient.post(`/tenants/${tenantSlug}/branches`, payload);
    return unwrap(res);
  },

  async updateBranch(tenantSlug, branchId, payload) {
    const res = await apiClient.patch(`/tenants/${tenantSlug}/branches/${branchId}`, payload);
    return unwrap(res);
  },

  async deleteBranch(tenantSlug, branchId) {
    const res = await apiClient.delete(`/tenants/${tenantSlug}/branches/${branchId}`);
    return unwrap(res);
  },

  async assignVehicleToBranch(tenantSlug, branchId, vehicleId) {
    const res = await apiClient.post(`/tenants/${tenantSlug}/branches/${branchId}/vehicles/${vehicleId}`);
    return unwrap(res);
  },
};
