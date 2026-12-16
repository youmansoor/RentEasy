export const FUEL_TYPES = ['Petrol', 'Diesel', 'Electric', 'Hybrid', 'CNG', 'Other'];
export const TRANSMISSIONS = ['Automatic', 'Manual'];

export const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Rejected', 'Cancelled', 'Completed'];
export const PAYMENT_STATUSES = ['Unpaid', 'Pending', 'Paid', 'Refunded'];
export const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Card Terminal', 'Mobile Wallet', 'Other'];
export const REVIEW_STATUSES = ['Published', 'Hidden', 'Flagged'];

export const TENANT_STATUSES = ['Pending', 'Active', 'Suspended', 'Rejected', 'Closed'];
export const SUBSCRIPTION_STATUSES = ['Trial', 'Active', 'Past Due', 'Suspended', 'Cancelled', 'Expired'];
export const BILLING_CYCLES = ['monthly', 'annual'];
export const INVOICE_STATUSES = ['Pending', 'Paid', 'Overdue', 'Void'];

export const TENANT_ROLES = {
  OWNER: 'owner',
  ADMIN: 'admin',
  STAFF: 'staff',
  CUSTOMER: 'customer',
};

export const PRIVILEGED_TENANT_ROLES = ['owner', 'admin', 'staff'];
export const ADMIN_TENANT_ROLES = ['owner', 'admin'];

export const PLATFORM_ROLES = {
  SUPER_ADMIN: 'super_admin',
  SUPPORT: 'platform_support',
};

export const STATUS_BADGE_MAP = {
  Active: 'success',
  Confirmed: 'success',
  Paid: 'success',
  Published: 'success',
  Completed: 'info',
  Trial: 'info',
  Pending: 'warning',
  Unpaid: 'warning',
  'Past Due': 'warning',
  Flagged: 'warning',
  Invited: 'warning',
  Suspended: 'danger',
  Rejected: 'danger',
  Cancelled: 'neutral',
  Closed: 'neutral',
  Inactive: 'neutral',
  Expired: 'danger',
  Overdue: 'danger',
  Void: 'neutral',
  Hidden: 'neutral',
  Refunded: 'info',
};
