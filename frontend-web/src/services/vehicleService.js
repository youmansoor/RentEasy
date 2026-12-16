import { apiClient, unwrap } from './api';

export const vehicleService = {
  async listVehicles(tenantSlug, params = {}) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/vehicles`, { params });
    return unwrap(res);
  },

  async getVehicle(tenantSlug, vehicleId) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/vehicles/${vehicleId}`);
    return unwrap(res);
  },

  async createVehicle(tenantSlug, payload) {
    const res = await apiClient.post(`/tenants/${tenantSlug}/vehicles`, payload);
    return unwrap(res);
  },

  async updateVehicle(tenantSlug, vehicleId, payload) {
    const res = await apiClient.patch(`/tenants/${tenantSlug}/vehicles/${vehicleId}`, payload);
    return unwrap(res);
  },

  async toggleAvailability(tenantSlug, vehicleId, isAvailable) {
    const res = await apiClient.patch(`/tenants/${tenantSlug}/vehicles/${vehicleId}/availability`, { isAvailable });
    return unwrap(res);
  },

  async uploadImages(tenantSlug, vehicleId, files) {
    const formData = new FormData();
    Array.from(files).forEach((file) => {
      formData.append('images', file);
    });
    const res = await apiClient.post(`/tenants/${tenantSlug}/vehicles/${vehicleId}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrap(res);
  },

  async deleteImage(tenantSlug, vehicleId, imageId) {
    const res = await apiClient.delete(`/tenants/${tenantSlug}/vehicles/${vehicleId}/images/${imageId}`);
    return unwrap(res);
  },

  async deactivateVehicle(tenantSlug, vehicleId) {
    const res = await apiClient.delete(`/tenants/${tenantSlug}/vehicles/${vehicleId}`);
    return unwrap(res);
  },

  // Categories
  async listCategories(tenantSlug, params = {}) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/categories`, { params });
    return unwrap(res);
  },

  async createCategory(tenantSlug, payload) {
    const res = await apiClient.post(`/tenants/${tenantSlug}/categories`, payload);
    return unwrap(res);
  },

  async updateCategory(tenantSlug, categoryId, payload) {
    const res = await apiClient.patch(`/tenants/${tenantSlug}/categories/${categoryId}`, payload);
    return unwrap(res);
  },

  async deleteCategory(tenantSlug, categoryId) {
    const res = await apiClient.delete(`/tenants/${tenantSlug}/categories/${categoryId}`);
    return unwrap(res);
  },
};
