const bcrypt = require('bcryptjs');
const AppError = require('../utils/AppError');
const { slugify, generateBusinessCode } = require('../utils/slugify');
const { signAccessToken } = require('../utils/jwt');
const {
  Tenant,
  User,
  TenantMembership,
  TenantSettings,
} = require('../models');
const { sanitizeUser } = require('./authService');
const { recordAuditLog } = require('./auditService');

const generateUniqueSlug = async (baseName, preferredSlug) => {
  const base = slugify(preferredSlug || baseName) || 'tenant';
  let candidate = base;
  let counter = 1;

  while (await Tenant.exists({ slug: candidate })) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
};

const generateUniqueBusinessCode = async () => {
  let code = generateBusinessCode('RENT');
  while (await Tenant.exists({ businessCode: code })) {
    code = generateBusinessCode('RENT');
  }
  return code;
};

const registerTenant = async (payload, ipAddress = '') => {
  const {
    businessName,
    slug: preferredSlug,
    businessEmail,
    phone,
    address,
    city,
    country,
    description,
    owner,
  } = payload;

  let ownerUser = await User.findOne({ email: owner.email }).select('+passwordHash');
  if (ownerUser) {
    const passwordMatches = await ownerUser.comparePassword(owner.password);
    if (!passwordMatches) {
      throw new AppError(
        'Owner email already exists; provide matching password to associate this account',
        409,
        'OWNER_ACCOUNT_CONFLICT'
      );
    }
  } else {
    const passwordHash = await bcrypt.hash(owner.password, 12);
    ownerUser = await User.create({
      fullName: owner.fullName,
      email: owner.email,
      phone: owner.phone || '',
      passwordHash,
    });
  }

  const slug = await generateUniqueSlug(businessName, preferredSlug);
  const businessCode = await generateUniqueBusinessCode();

  const tenant = await Tenant.create({
    name: businessName,
    slug,
    businessCode,
    ownerUserId: ownerUser._id,
    email: businessEmail,
    phone: phone || '',
    address: address || '',
    city: city || '',
    country: country || '',
    description: description || '',
    status: 'Pending',
  });

  await TenantMembership.create({
    tenantId: tenant._id,
    userId: ownerUser._id,
    role: 'owner',
    status: 'Active',
  });

  const settings = await TenantSettings.create({
    tenantId: tenant._id,
  });

  await recordAuditLog({
    tenantId: tenant._id,
    actorType: 'user',
    actorId: ownerUser._id,
    action: 'TENANT_REGISTERED',
    resourceType: 'Tenant',
    resourceId: tenant._id,
    metadata: { slug: tenant.slug, businessCode: tenant.businessCode },
    ipAddress,
  });

  const token = signAccessToken({
    sub: ownerUser._id.toString(),
    actorType: 'user',
    email: ownerUser.email,
  });

  return {
    tenant,
    settings,
    owner: sanitizeUser(ownerUser),
    token,
  };
};

const joinTenantAsCustomer = async ({ tenant, user, ipAddress = '' }) => {
  const existing = await TenantMembership.findOne({
    tenantId: tenant._id,
    userId: user._id,
  });

  if (existing) {
    if (existing.status === 'Suspended') {
      throw new AppError('Your membership in this tenant is suspended', 403, 'MEMBERSHIP_SUSPENDED');
    }
    return existing;
  }

  const membership = await TenantMembership.create({
    tenantId: tenant._id,
    userId: user._id,
    role: 'customer',
    status: 'Active',
  });

  await recordAuditLog({
    tenantId: tenant._id,
    actorType: 'user',
    actorId: user._id,
    action: 'CUSTOMER_JOINED_TENANT',
    resourceType: 'TenantMembership',
    resourceId: membership._id,
    ipAddress,
  });

  return membership;
};

module.exports = {
  registerTenant,
  joinTenantAsCustomer,
};
