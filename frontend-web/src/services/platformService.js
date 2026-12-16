import { platformApiClient, unwrap } from './api';

export const platformService = {
  async getDashboard() {
    const res = await platformApiClient.get('/platform/dashboard');
    return unwrap(res);
  },

  async listTenants(params = {}) {
    const res = await platformApiClient.get('/platform/tenants', { params });
    return unwrap(res);
  },

  async getTenantDetails(tenantId) {
    const res = await platformApiClient.get(`/platform/tenants/${tenantId}`);
    return unwrap(res);
  },

  async approveTenant(tenantId, payload = {}) {
    const res = await platformApiClient.post(`/platform/tenants/${tenantId}/approve`, payload);
    return unwrap(res);
  },

  async rejectTenant(tenantId, reason = '') {
    const res = await platformApiClient.post(`/platform/tenants/${tenantId}/reject`, { reason });
    return unwrap(res);
  },

  async suspendTenant(tenantId, reason = '') {
    const res = await platformApiClient.post(`/platform/tenants/${tenantId}/suspend`, { reason });
    return unwrap(res);
  },

  async activateTenant(tenantId) {
    const res = await platformApiClient.post(`/platform/tenants/${tenantId}/activate`);
    return unwrap(res);
  },

  async listPlans() {
    const res = await platformApiClient.get('/platform/plans');
    return unwrap(res);
  },

  async createPlan(payload) {
    const res = await platformApiClient.post('/platform/plans', payload);
    return unwrap(res);
  },

  async updatePlan(planId, payload) {
    const res = await platformApiClient.patch(`/platform/plans/${planId}`, payload);
    return unwrap(res);
  },

  async listSubscriptions(params = {}) {
    const res = await platformApiClient.get('/platform/subscriptions', { params });
    return unwrap(res);
  },

  async upsertSubscription(payload) {
    const res = await platformApiClient.post('/platform/subscriptions', payload);
    return unwrap(res);
  },

  async updateSubscription(subscriptionId, payload) {
    const res = await platformApiClient.patch(`/platform/subscriptions/${subscriptionId}`, payload);
    return unwrap(res);
  },

  async listInvoices(params = {}) {
    const res = await platformApiClient.get('/platform/invoices', { params });
    return unwrap(res);
  },

  async createInvoice(payload) {
    const res = await platformApiClient.post('/platform/invoices', payload);
    return unwrap(res);
  },

  async updateInvoiceStatus(invoiceId, payload) {
    const res = await platformApiClient.patch(`/platform/invoices/${invoiceId}/status`, payload);
    return unwrap(res);
  },
};
