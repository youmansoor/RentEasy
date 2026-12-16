import { apiClient, unwrap } from './api';

export const tenantService = {
  async registerTenant(payload) {
    const res = await apiClient.post('/tenants/register', payload);
    return unwrap(res);
  },

  async getPublicTenant(tenantSlug) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/public`);
    return unwrap(res);
  },

  async joinTenant(tenantSlug) {
    const res = await apiClient.post(`/tenants/${tenantSlug}/join`);
    return unwrap(res);
  },

  async getTenantProfile(tenantSlug) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/profile`);
    return unwrap(res);
  },

  async updateTenantProfile(tenantSlug, payload) {
    const res = await apiClient.patch(`/tenants/${tenantSlug}/profile`, payload);
    return unwrap(res);
  },

  async updateTenantSettings(tenantSlug, payload) {
    const res = await apiClient.patch(`/tenants/${tenantSlug}/settings`, payload);
    return unwrap(res);
  },

  async closeTenant(tenantSlug) {
    const res = await apiClient.post(`/tenants/${tenantSlug}/close`);
    return unwrap(res);
  },

  async getDashboard(tenantSlug) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/dashboard`);
    return unwrap(res);
  },

  async getReports(tenantSlug) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/reports`);
    return unwrap(res);
  },

  async listCustomers(tenantSlug, params = {}) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/customers`, { params });
    return unwrap(res);
  },

  async updateCustomerStatus(tenantSlug, membershipId, status) {
    const res = await apiClient.patch(`/tenants/${tenantSlug}/customers/${membershipId}/status`, { status });
    return unwrap(res);
  },

  async listStaff(tenantSlug) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/staff`);
    return unwrap(res);
  },

  async addStaff(tenantSlug, payload) {
    const res = await apiClient.post(`/tenants/${tenantSlug}/staff`, payload);
    return unwrap(res);
  },

  async updateStaff(tenantSlug, membershipId, payload) {
    const res = await apiClient.patch(`/tenants/${tenantSlug}/staff/${membershipId}`, payload);
    return unwrap(res);
  },

  async getAuditLogs(tenantSlug, params = {}) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/audit-logs`, { params });
    return unwrap(res);
  },
};
