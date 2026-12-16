import { apiClient, platformApiClient, unwrap } from './api';

export const authService = {
  async register(payload) {
    const res = await apiClient.post('/auth/register', payload);
    return unwrap(res);
  },

  async login(payload) {
    const res = await apiClient.post('/auth/login', payload);
    return unwrap(res);
  },

  async getMe() {
    const res = await apiClient.get('/auth/me');
    return unwrap(res);
  },

  async updateMe(payload) {
    const res = await apiClient.patch('/auth/me', payload);
    return unwrap(res);
  },

  async changePassword(payload) {
    const res = await apiClient.post('/auth/change-password', payload);
    return unwrap(res);
  },

  async platformLogin(payload) {
    const res = await platformApiClient.post('/auth/platform/login', payload);
    return unwrap(res);
  },
};
