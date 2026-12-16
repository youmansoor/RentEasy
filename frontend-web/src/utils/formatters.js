const ASSET_BASE_URL = import.meta.env.VITE_ASSET_BASE_URL || 'http://localhost:5000';

export const resolveAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const cleanBase = ASSET_BASE_URL.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
};

export const formatCurrency = (amount, currency = 'USD') => {
  const numeric = Number(amount || 0);
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  } catch {
    return `${currency || 'USD'} ${numeric.toFixed(2)}`;
  }
};

export const formatDate = (value, options = {}) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
  });
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Mirrors backend rentalDays calculation for UI estimate only.
 * Backend remains the final authority for pricing and validation.
 */
export const estimateRentalDays = (pickupDateStr, returnDateStr) => {
  if (!pickupDateStr || !returnDateStr) return 0;
  const start = new Date(pickupDateStr);
  const end = new Date(returnDateStr);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diff = end.getTime() - start.getTime();
  if (diff <= 0) return 0;
  return Math.max(1, Math.ceil(diff / 86400000));
};

export const extractApiError = (error, fallback = 'Something went wrong. Please try again.') => {
  if (!error) return fallback;
  if (error.response?.data?.error?.message) {
    const details = error.response.data.error.details;
    if (Array.isArray(details) && details.length > 0) {
      const first = details[0];
      const fieldMsg = typeof first === 'string' ? first : first?.message || '';
      if (fieldMsg) return `${error.response.data.error.message}: ${fieldMsg}`;
    }
    return error.response.data.error.message;
  }
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
    return 'Unable to reach the RentEasy server. Please verify the backend API is running.';
  }
  return error.message || fallback;
};

export const extractApiErrorCode = (error) => error?.response?.data?.error?.code || null;
