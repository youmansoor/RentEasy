const AppError = require('../utils/AppError');
const { Subscription, Vehicle, Branch, TenantMembership } = require('../models');

const ACTIVE_SUBSCRIPTION_STATUSES = ['Trial', 'Active'];

const getTenantSubscription = async (tenantId) => {
  return Subscription.findOne({ tenantId }).populate('planId');
};

const assertActiveSubscription = async (tenantId) => {
  const subscription = await getTenantSubscription(tenantId);
  if (!subscription || !subscription.planId) {
    throw new AppError('An active subscription plan is required for this operation', 403, 'SUBSCRIPTION_REQUIRED');
  }

  if (!ACTIVE_SUBSCRIPTION_STATUSES.includes(subscription.status)) {
    throw new AppError(
      `Subscription is ${subscription.status}. Please renew or upgrade to continue.`,
      403,
      'SUBSCRIPTION_INACTIVE'
    );
  }

  if (subscription.currentPeriodEnd && new Date() > new Date(subscription.currentPeriodEnd)) {
    throw new AppError('Subscription period has expired', 403, 'SUBSCRIPTION_EXPIRED');
  }

  return subscription;
};

const assertSubscriptionLimit = async (tenantId, resourceType) => {
  const subscription = await assertActiveSubscription(tenantId);
  const plan = subscription.planId;

  if (resourceType === 'vehicle') {
    const currentCount = await Vehicle.countDocuments({ tenantId, isActive: true });
    if (currentCount >= plan.limits.maxVehicles) {
      throw new AppError(
        `Vehicle limit reached (${plan.limits.maxVehicles}) for your ${plan.name} plan`,
        403,
        'SUBSCRIPTION_LIMIT_REACHED'
      );
    }
  } else if (resourceType === 'branch') {
    const currentCount = await Branch.countDocuments({ tenantId, status: 'Active' });
    if (currentCount >= plan.limits.maxBranches) {
      throw new AppError(
        `Branch limit reached (${plan.limits.maxBranches}) for your ${plan.name} plan`,
        403,
        'SUBSCRIPTION_LIMIT_REACHED'
      );
    }
  } else if (resourceType === 'staff') {
    const currentCount = await TenantMembership.countDocuments({
      tenantId,
      role: { $in: ['admin', 'staff'] },
      status: 'Active',
    });
    if (currentCount >= plan.limits.maxStaff) {
      throw new AppError(
        `Staff limit reached (${plan.limits.maxStaff}) for your ${plan.name} plan`,
        403,
        'SUBSCRIPTION_LIMIT_REACHED'
      );
    }
  }

  return subscription;
};

module.exports = {
  getTenantSubscription,
  assertActiveSubscription,
  assertSubscriptionLimit,
};
