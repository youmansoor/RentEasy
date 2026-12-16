const bcrypt = require('bcryptjs');
const AppError = require('../utils/AppError');
const { signAccessToken } = require('../utils/jwt');
const { User, PlatformUser, Tenant, TenantMembership } = require('../models');
const { recordAuditLog } = require('./auditService');

const sanitizeUser = (user) => ({
  id: user._id,
  fullName: user.fullName,
  email: user.email,
  phone: user.phone,
  avatarUrl: user.avatarUrl,
  isActive: user.isActive,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
});

const getUserMemberships = async (userId) => {
  return TenantMembership.find({ userId, status: 'Active' })
    .populate('tenantId', 'name slug businessCode status logoUrl')
    .lean();
};

const registerCustomer = async ({ fullName, email, password, phone, tenantSlug, ipAddress }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_ALREADY_EXISTS');
  }

  let targetTenant = null;
  if (tenantSlug) {
    targetTenant = await Tenant.findOne({ slug: tenantSlug, status: 'Active' });
    if (!targetTenant) {
      throw new AppError('Active tenant not found for the provided slug', 404, 'TENANT_NOT_FOUND');
    }
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    fullName,
    email,
    phone: phone || '',
    passwordHash,
  });

  if (targetTenant) {
    await TenantMembership.create({
      tenantId: targetTenant._id,
      userId: user._id,
      role: 'customer',
      status: 'Active',
    });
  }

  await recordAuditLog({
    tenantId: targetTenant ? targetTenant._id : null,
    actorType: 'user',
    actorId: user._id,
    action: 'USER_REGISTERED',
    resourceType: 'User',
    resourceId: user._id,
    metadata: { tenantSlug: tenantSlug || null },
    ipAddress,
  });

  const token = signAccessToken({
    sub: user._id.toString(),
    actorType: 'user',
    email: user.email,
  });

  const memberships = await getUserMemberships(user._id);

  return {
    token,
    user: sanitizeUser(user),
    memberships,
  };
};

const loginUser = async ({ email, password, ipAddress }) => {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new AppError('User account is deactivated', 403, 'ACCOUNT_INACTIVE');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signAccessToken({
    sub: user._id.toString(),
    actorType: 'user',
    email: user.email,
  });

  const memberships = await getUserMemberships(user._id);

  await recordAuditLog({
    actorType: 'user',
    actorId: user._id,
    action: 'USER_LOGIN',
    resourceType: 'User',
    resourceId: user._id,
    ipAddress,
  });

  return {
    token,
    user: sanitizeUser(user),
    memberships,
  };
};

const loginPlatformUser = async ({ email, password, ipAddress }) => {
  const platformUser = await PlatformUser.findOne({ email }).select('+passwordHash');
  if (!platformUser || !(await platformUser.comparePassword(password))) {
    throw new AppError('Invalid platform credentials', 401, 'INVALID_CREDENTIALS');
  }

  if (!platformUser.isActive) {
    throw new AppError('Platform account is deactivated', 403, 'ACCOUNT_INACTIVE');
  }

  platformUser.lastLoginAt = new Date();
  await platformUser.save();

  const token = signAccessToken({
    sub: platformUser._id.toString(),
    actorType: 'platform_user',
    email: platformUser.email,
    role: platformUser.role,
  });

  await recordAuditLog({
    actorType: 'platform_user',
    actorId: platformUser._id,
    action: 'PLATFORM_USER_LOGIN',
    resourceType: 'PlatformUser',
    resourceId: platformUser._id,
    ipAddress,
  });

  return {
    token,
    platformUser: {
      id: platformUser._id,
      fullName: platformUser.fullName,
      email: platformUser.email,
      role: platformUser.role,
      isActive: platformUser.isActive,
      lastLoginAt: platformUser.lastLoginAt,
    },
  };
};

module.exports = {
  sanitizeUser,
  getUserMemberships,
  registerCustomer,
  loginUser,
  loginPlatformUser,
};
