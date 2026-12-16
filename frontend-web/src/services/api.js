import axios from 'axios';
import { storage } from '../utils/storage';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = storage.getUserToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const activeSlug = storage.getActiveTenantSlug();
    if (activeSlug && !config.headers['X-Tenant-Slug']) {
      config.headers['X-Tenant-Slug'] = activeSlug;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      window.dispatchEvent(new CustomEvent('renteasy:user-unauthorized'));
    }
    return Promise.reject(error);
  }
);

export const platformApiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

platformApiClient.interceptors.request.use(
  (config) => {
    const token = storage.getPlatformToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

platformApiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      window.dispatchEvent(new CustomEvent('renteasy:platform-unauthorized'));
    }
    return Promise.reject(error);
  }
);

export const unwrap = (response) => ({
  data: response.data?.data ?? {},
  meta: response.data?.meta ?? null,
  message: response.data?.message ?? '',
});
