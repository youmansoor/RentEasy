const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { TenantSettings } = require('../models');
const tenantService = require('../services/tenantService');
const { recordAuditLog } = require('../services/auditService');

const registerTenant = asyncHandler(async (req, res) => {
  const result = await tenantService.registerTenant(req.body, req.ip);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Tenant registered and pending platform approval',
    data: result,
  });
});

const getPublicTenantInfo = asyncHandler(async (req, res) => {
  const settings = await TenantSettings.findOne({ tenantId: req.tenantId }).lean();
  return sendSuccess(res, {
    message: 'Tenant details retrieved',
    data: {
      tenant: {
        id: req.tenant._id,
        name: req.tenant.name,
        slug: req.tenant.slug,
        businessCode: req.tenant.businessCode,
        email: req.tenant.email,
        phone: req.tenant.phone,
        address: req.tenant.address,
        city: req.tenant.city,
        country: req.tenant.country,
        description: req.tenant.description,
        logoUrl: req.tenant.logoUrl,
        status: req.tenant.status,
      },
      settings: settings
        ? {
            currency: settings.currency,
            timezone: settings.timezone,
            minRentalDays: settings.minRentalDays,
            maxRentalDays: settings.maxRentalDays,
            bookingTerms: settings.bookingTerms,
          }
        : null,
    },
  });
});

const joinTenant = asyncHandler(async (req, res) => {
  const membership = await tenantService.joinTenantAsCustomer({
    tenant: req.tenant,
    user: req.user,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Joined tenant successfully',
    data: { membership },
  });
});

const getTenantProfile = asyncHandler(async (req, res) => {
  const settings = await TenantSettings.findOne({ tenantId: req.tenantId });
  return sendSuccess(res, {
    message: 'Tenant profile retrieved',
    data: {
      tenant: req.tenant,
      settings,
    },
  });
});

const updateTenantProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'email', 'phone', 'address', 'city', 'country', 'description', 'logoUrl', 'customDomain'];
  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      req.tenant[field] = req.body[field];
    }
  }
  await req.tenant.save();

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'TENANT_PROFILE_UPDATED',
    resourceType: 'Tenant',
    resourceId: req.tenantId,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Tenant profile updated',
    data: { tenant: req.tenant },
  });
});

const updateTenantSettings = asyncHandler(async (req, res) => {
  const settings = await TenantSettings.findOneAndUpdate(
    { tenantId: req.tenantId },
    { $set: req.body },
    { new: true, upsert: true, runValidators: true }
  );

  if (settings.minRentalDays > settings.maxRentalDays) {
    throw new AppError('minRentalDays cannot exceed maxRentalDays', 400, 'VALIDATION_ERROR');
  }

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'TENANT_SETTINGS_UPDATED',
    resourceType: 'TenantSettings',
    resourceId: settings._id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Tenant settings updated',
    data: { settings },
  });
});

const closeTenant = asyncHandler(async (req, res) => {
  req.tenant.status = 'Closed';
  req.tenant.closedAt = new Date();
  await req.tenant.save();

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'TENANT_CLOSED',
    resourceType: 'Tenant',
    resourceId: req.tenantId,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Tenant business closed',
    data: { tenant: req.tenant },
  });
});

module.exports = {
  registerTenant,
  getPublicTenantInfo,
  joinTenant,
  getTenantProfile,
  updateTenantProfile,
  updateTenantSettings,
  closeTenant,
};
