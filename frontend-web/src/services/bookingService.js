import { apiClient, unwrap } from './api';

export const bookingService = {
  async createBooking(tenantSlug, payload) {
    const res = await apiClient.post(`/tenants/${tenantSlug}/bookings`, payload);
    return unwrap(res);
  },

  async listMyBookings(tenantSlug, params = {}) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/bookings/my`, { params });
    return unwrap(res);
  },

  async listAdminBookings(tenantSlug, params = {}) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/bookings`, { params });
    return unwrap(res);
  },

  async getBookingDetails(tenantSlug, bookingId) {
    const res = await apiClient.get(`/tenants/${tenantSlug}/bookings/${bookingId}`);
    return unwrap(res);
  },

  async approveBooking(tenantSlug, bookingId) {
    const res = await apiClient.post(`/tenants/${tenantSlug}/bookings/${bookingId}/approve`);
    return unwrap(res);
  },

  async rejectBooking(tenantSlug, bookingId, rejectionReason = '') {
    const res = await apiClient.post(`/tenants/${tenantSlug}/bookings/${bookingId}/reject`, { rejectionReason });
    return unwrap(res);
  },

  async cancelBooking(tenantSlug, bookingId, cancellationReason = '') {
    const res = await apiClient.post(`/tenants/${tenantSlug}/bookings/${bookingId}/cancel`, { cancellationReason });
    return unwrap(res);
  },

  async completeBooking(tenantSlug, bookingId) {
    const res = await apiClient.post(`/tenants/${tenantSlug}/bookings/${bookingId}/complete`);
    return unwrap(res);
  },
};
