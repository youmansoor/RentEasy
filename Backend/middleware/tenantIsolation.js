const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { Tenant, TenantMembership } = require('../models');

/**
 * Resolves tenant from :tenantSlug route param, X-Tenant-Slug header, or verified customDomain.
 * Never trusts req.body.tenantId.
 */
const resolveTenant = ({ requireActive = true } = {}) =>
  asyncHandler(async (req, res, next) => {
    const slugParam = req.params.tenantSlug ? req.params.tenantSlug.toLowerCase().trim() : null;
    const headerSlug = !slugParam && req.headers['x-tenant-slug']
      ? String(req.headers['x-tenant-slug']).toLowerCase().trim()
      : null;

    let tenant = null;

    if (slugParam || headerSlug) {
      tenant = await Tenant.findOne({ slug: slugParam || headerSlug });
    } else if (req.hostname && req.hostname !== 'localhost' && req.hostname !== '127.0.0.1') {
      tenant = await Tenant.findOne({ customDomain: req.hostname.toLowerCase() });
    }

    if (!tenant) {
      throw new AppError('Tenant not found', 404, 'TENANT_NOT_FOUND');
    }

    if (requireActive && tenant.status !== 'Active') {
      throw new AppError(
        `Tenant is currently ${tenant.status} and cannot perform this operation`,
        403,
        'TENANT_NOT_ACTIVE'
      );
    }

    req.tenant = tenant;
    req.tenantId = tenant._id;
    next();
  });

/**
 * Verifies that req.user has an Active TenantMembership for req.tenant._id
 * and holds one of the allowed roles (if specified).
 */
const requireTenantMembership = (...allowedRoles) =>
  asyncHandler(async (req, res, next) => {
    if (!req.tenant || !req.tenantId) {
      throw new AppError('Tenant context is missing', 500, 'TENANT_CONTEXT_MISSING');
    }

    if (!req.user) {
      throw new AppError('Authentication required', 401, 'AUTHENTICATION_REQUIRED');
    }

    const membership = await TenantMembership.findOne({
      tenantId: req.tenantId,
      userId: req.user._id,
      status: 'Active',
    });

    if (!membership) {
      throw new AppError(
        'You do not have an active membership for this tenant',
        403,
        'TENANT_MEMBERSHIP_REQUIRED'
      );
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(membership.role)) {
      throw new AppError(
        'You do not have permission to perform this action in this tenant',
        403,
        'INSUFFICIENT_PERMISSIONS'
      );
    }

    req.membership = membership;
    next();
  });

module.exports = {
  resolveTenant,
  requireTenantMembership,
};
