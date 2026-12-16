const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { generateCode } = require('../utils/slugify');
const {
  Tenant,
  User,
  Vehicle,
  Booking,
  Plan,
  Subscription,
  PlatformInvoice,
} = require('../models');
const { recordAuditLog } = require('../services/auditService');

const getPlatformDashboard = asyncHandler(async (req, res) => {
  const [
    tenantStats,
    totalUsers,
    totalVehicles,
    totalBookings,
    activeSubscriptions,
    revenueAgg,
    pendingTenants,
  ] = await Promise.all([
    Tenant.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    User.countDocuments(),
    Vehicle.countDocuments({ isActive: true }),
    Booking.countDocuments(),
    Subscription.countDocuments({ status: { $in: ['Trial', 'Active'] } }),
    PlatformInvoice.aggregate([
      { $match: { status: 'Paid' } },
      { $group: { _id: null, totalRevenue: { $sum: '$amount' } } },
    ]),
    Tenant.find({ status: 'Pending' })
      .populate('ownerUserId', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const tenantsByStatus = tenantStats.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  return sendSuccess(res, {
    message: 'Platform dashboard retrieved',
    data: {
      stats: {
        tenantsByStatus,
        totalTenants: Object.values(tenantsByStatus).reduce((a, b) => a + b, 0),
        totalUsers,
        totalVehicles,
        totalBookings,
        activeSubscriptions,
        platformRevenue: revenueAgg[0]?.totalRevenue || 0,
      },
      pendingTenants,
    },
  });
});

const listTenants = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { slug: regex }, { businessCode: regex }, { email: regex }];
  }

  const [tenants, total] = await Promise.all([
    Tenant.find(filter)
      .populate('ownerUserId', 'fullName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Tenant.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Tenants retrieved',
    data: { tenants },
    meta: buildPaginationMeta({ page, limit, total }),
  });
});

const getTenantDetails = asyncHandler(async (req, res) => {
  const tenant = await Tenant.findById(req.params.tenantId)
    .populate('ownerUserId', 'fullName email phone')
    .lean();

  if (!tenant) {
    throw new AppError('Tenant not found', 404, 'TENANT_NOT_FOUND');
  }

  const [subscription, vehicleCount, bookingCount] = await Promise.all([
    Subscription.findOne({ tenantId: tenant._id }).populate('planId').lean(),
    Vehicle.countDocuments({ tenantId: tenant._id, isActive: true }),
    Booking.countDocuments({ tenantId: tenant._id }),
  ]);

  return sendSuccess(res, {
    message: 'Tenant details retrieved',
    data: {
      tenant,
      subscription,
      usage: { vehicleCount, bookingCount },
    },
  });
});

const approveTenant = asyncHandler(async (req, res) => {
  const tenant = await Tenant.findById(req.params.tenantId);
  if (!tenant) {
    throw new AppError('Tenant not found', 404, 'TENANT_NOT_FOUND');
  }

  if (tenant.status !== 'Pending') {
    throw new AppError(`Only Pending tenants can be approved (current: ${tenant.status})`, 400, 'INVALID_STATUS_TRANSITION');
  }

  tenant.status = 'Active';
  tenant.approvedBy = req.platformUser._id;
  tenant.approvedAt = new Date();
  tenant.rejectionReason = '';
  await tenant.save();

  // Assign trial subscription if not already subscribed and a plan is specified or available
  const existingSub = await Subscription.findOne({ tenantId: tenant._id });
  if (!existingSub) {
    const plan = req.body.planId
      ? await Plan.findById(req.body.planId)
      : await Plan.findOne({ isActive: true }).sort({ sortOrder: 1, monthlyPrice: 1 });

    if (plan) {
      const now = new Date();
      const trialDays = req.body.trialDays ?? 14;
      const periodEnd = new Date(now.getTime() + Math.max(1, trialDays) * 86400000);
      await Subscription.create({
        tenantId: tenant._id,
        planId: plan._id,
        status: trialDays > 0 ? 'Trial' : 'Active',
        billingCycle: req.body.billingCycle || 'monthly',
        startDate: now,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        trialEndsAt: trialDays > 0 ? periodEnd : undefined,
      });
    }
  }

  await recordAuditLog({
    tenantId: tenant._id,
    actorType: 'platform_user',
    actorId: req.platformUser._id,
    action: 'TENANT_APPROVED',
    resourceType: 'Tenant',
    resourceId: tenant._id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Tenant approved and activated',
    data: { tenant },
  });
});

const rejectTenant = asyncHandler(async (req, res) => {
  const tenant = await Tenant.findById(req.params.tenantId);
  if (!tenant) {
    throw new AppError('Tenant not found', 404, 'TENANT_NOT_FOUND');
  }

  if (tenant.status !== 'Pending') {
    throw new AppError('Only Pending tenants can be rejected', 400, 'INVALID_STATUS_TRANSITION');
  }

  tenant.status = 'Rejected';
  tenant.rejectionReason = req.body.reason || '';
  await tenant.save();

  await recordAuditLog({
    tenantId: tenant._id,
    actorType: 'platform_user',
    actorId: req.platformUser._id,
    action: 'TENANT_REJECTED',
    resourceType: 'Tenant',
    resourceId: tenant._id,
    metadata: { reason: tenant.rejectionReason },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Tenant rejected',
    data: { tenant },
  });
});

const suspendTenant = asyncHandler(async (req, res) => {
  const tenant = await Tenant.findById(req.params.tenantId);
  if (!tenant) {
    throw new AppError('Tenant not found', 404, 'TENANT_NOT_FOUND');
  }

  if (tenant.status === 'Closed') {
    throw new AppError('Closed tenants cannot be suspended', 400, 'INVALID_STATUS_TRANSITION');
  }

  tenant.status = 'Suspended';
  tenant.suspendedAt = new Date();
  tenant.suspensionReason = req.body.reason || '';
  await tenant.save();

  await recordAuditLog({
    tenantId: tenant._id,
    actorType: 'platform_user',
    actorId: req.platformUser._id,
    action: 'TENANT_SUSPENDED',
    resourceType: 'Tenant',
    resourceId: tenant._id,
    metadata: { reason: tenant.suspensionReason },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Tenant suspended',
    data: { tenant },
  });
});

const activateTenant = asyncHandler(async (req, res) => {
  const tenant = await Tenant.findById(req.params.tenantId);
  if (!tenant) {
    throw new AppError('Tenant not found', 404, 'TENANT_NOT_FOUND');
  }

  if (tenant.status === 'Closed') {
    throw new AppError('Closed tenants cannot be reactivated', 400, 'INVALID_STATUS_TRANSITION');
  }

  tenant.status = 'Active';
  tenant.suspensionReason = '';
  await tenant.save();

  await recordAuditLog({
    tenantId: tenant._id,
    actorType: 'platform_user',
    actorId: req.platformUser._id,
    action: 'TENANT_ACTIVATED',
    resourceType: 'Tenant',
    resourceId: tenant._id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Tenant activated',
    data: { tenant },
  });
});

const listPlans = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.activeOnly === 'true') {
    filter.isActive = true;
  }
  const plans = await Plan.find(filter).sort({ sortOrder: 1, monthlyPrice: 1 }).lean();
  return sendSuccess(res, {
    message: 'Plans retrieved',
    data: { plans },
  });
});

const createPlan = asyncHandler(async (req, res) => {
  const plan = await Plan.create(req.body);

  await recordAuditLog({
    actorType: 'platform_user',
    actorId: req.platformUser._id,
    action: 'PLAN_CREATED',
    resourceType: 'Plan',
    resourceId: plan._id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Plan created',
    data: { plan },
  });
});

const updatePlan = asyncHandler(async (req, res) => {
  const plan = await Plan.findByIdAndUpdate(
    req.params.planId,
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!plan) {
    throw new AppError('Plan not found', 404, 'PLAN_NOT_FOUND');
  }

  return sendSuccess(res, {
    message: 'Plan updated',
    data: { plan },
  });
});

const listSubscriptions = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.planId) filter.planId = req.query.planId;

  const [subscriptions, total] = await Promise.all([
    Subscription.find(filter)
      .populate('tenantId', 'name slug businessCode status')
      .populate('planId', 'name code monthlyPrice annualPrice limits')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Subscription.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Subscriptions retrieved',
    data: { subscriptions },
    meta: buildPaginationMeta({ page, limit, total }),
  });
});

const upsertSubscription = asyncHandler(async (req, res) => {
  const [tenant, plan] = await Promise.all([
    Tenant.findById(req.body.tenantId),
    Plan.findById(req.body.planId),
  ]);

  if (!tenant) throw new AppError('Tenant not found', 404, 'TENANT_NOT_FOUND');
  if (!plan) throw new AppError('Plan not found', 404, 'PLAN_NOT_FOUND');

  const now = new Date();
  const periodEnd = new Date(now.getTime() + req.body.periodDays * 86400000);

  const subscription = await Subscription.findOneAndUpdate(
    { tenantId: tenant._id },
    {
      $set: {
        planId: plan._id,
        status: req.body.status,
        billingCycle: req.body.billingCycle,
        startDate: now,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        autoRenew: req.body.autoRenew,
      },
    },
    { new: true, upsert: true, runValidators: true }
  ).populate('planId');

  await recordAuditLog({
    tenantId: tenant._id,
    actorType: 'platform_user',
    actorId: req.platformUser._id,
    action: 'SUBSCRIPTION_ASSIGNED',
    resourceType: 'Subscription',
    resourceId: subscription._id,
    metadata: { planId: plan._id, status: subscription.status },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Subscription saved',
    data: { subscription },
  });
});

const updateSubscription = asyncHandler(async (req, res) => {
  const subscription = await Subscription.findById(req.params.subscriptionId);
  if (!subscription) {
    throw new AppError('Subscription not found', 404, 'SUBSCRIPTION_NOT_FOUND');
  }

  if (req.body.planId) {
    const plan = await Plan.findById(req.body.planId);
    if (!plan) throw new AppError('Plan not found', 404, 'PLAN_NOT_FOUND');
    subscription.planId = plan._id;
  }

  if (req.body.status !== undefined) {
    subscription.status = req.body.status;
    if (req.body.status === 'Cancelled' && !subscription.cancelledAt) {
      subscription.cancelledAt = new Date();
    }
  }
  if (req.body.billingCycle !== undefined) subscription.billingCycle = req.body.billingCycle;
  if (req.body.currentPeriodEnd !== undefined) subscription.currentPeriodEnd = new Date(req.body.currentPeriodEnd);
  if (req.body.autoRenew !== undefined) subscription.autoRenew = req.body.autoRenew;

  await subscription.save();

  return sendSuccess(res, {
    message: 'Subscription updated',
    data: { subscription },
  });
});

const listPlatformInvoices = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.tenantId) filter.tenantId = req.query.tenantId;
  if (req.query.status) filter.status = req.query.status;

  const [invoices, total] = await Promise.all([
    PlatformInvoice.find(filter)
      .populate('tenantId', 'name slug businessCode')
      .populate('planId', 'name code')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PlatformInvoice.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Platform invoices retrieved',
    data: { invoices },
    meta: buildPaginationMeta({ page, limit, total }),
  });
});

const createPlatformInvoice = asyncHandler(async (req, res) => {
  const subscription = await Subscription.findOne({
    _id: req.body.subscriptionId,
    tenantId: req.body.tenantId,
  });
  if (!subscription) {
    throw new AppError('Subscription not found for this tenant', 404, 'SUBSCRIPTION_NOT_FOUND');
  }

  const invoice = await PlatformInvoice.create({
    invoiceNumber: generateCode('INV'),
    tenantId: req.body.tenantId,
    subscriptionId: subscription._id,
    planId: subscription.planId,
    amount: req.body.amount,
    currency: req.body.currency,
    billingPeriodStart: subscription.currentPeriodStart,
    billingPeriodEnd: subscription.currentPeriodEnd,
    dueDate: new Date(req.body.dueDate),
    notes: req.body.notes,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Platform invoice created',
    data: { invoice },
  });
});

const updatePlatformInvoiceStatus = asyncHandler(async (req, res) => {
  const invoice = await PlatformInvoice.findById(req.params.invoiceId);
  if (!invoice) {
    throw new AppError('Platform invoice not found', 404, 'INVOICE_NOT_FOUND');
  }

  invoice.status = req.body.status;
  if (req.body.notes !== undefined) invoice.notes = req.body.notes;
  if (req.body.status === 'Paid' && !invoice.paidAt) {
    invoice.paidAt = new Date();
  }
  await invoice.save();

  return sendSuccess(res, {
    message: 'Platform invoice status updated',
    data: { invoice },
  });
});

module.exports = {
  getPlatformDashboard,
  listTenants,
  getTenantDetails,
  approveTenant,
  rejectTenant,
  suspendTenant,
  activateTenant,
  listPlans,
  createPlan,
  updatePlan,
  listSubscriptions,
  upsertSubscription,
  updateSubscription,
  listPlatformInvoices,
  createPlatformInvoice,
  updatePlatformInvoiceStatus,
};
