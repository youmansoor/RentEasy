const bcrypt = require('bcryptjs');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const {
  Vehicle,
  Branch,
  Booking,
  RentalPayment,
  TenantMembership,
  User,
  PlatformInvoice,
  AuditLog,
} = require('../models');
const { assertSubscriptionLimit, getTenantSubscription } = require('../services/subscriptionService');
const { recordAuditLog } = require('../services/auditService');

const getBusinessDashboard = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;

  const [
    totalVehicles,
    availableVehicles,
    activeBranches,
    customerCount,
    staffCount,
    bookingStats,
    revenueAgg,
    recentBookings,
    subscription,
  ] = await Promise.all([
    Vehicle.countDocuments({ tenantId, isActive: true }),
    Vehicle.countDocuments({ tenantId, isActive: true, isAvailable: true }),
    Branch.countDocuments({ tenantId, status: 'Active' }),
    TenantMembership.countDocuments({ tenantId, role: 'customer', status: 'Active' }),
    TenantMembership.countDocuments({ tenantId, role: { $in: ['admin', 'staff'] }, status: 'Active' }),
    Booking.aggregate([
      { $match: { tenantId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    RentalPayment.aggregate([
      { $match: { tenantId, status: 'Paid' } },
      { $group: { _id: null, totalRevenue: { $sum: '$amount' } } },
    ]),
    Booking.find({ tenantId })
      .populate('customerId', 'fullName email')
      .populate('vehicleId', 'name brand model registrationNumber')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    getTenantSubscription(tenantId),
  ]);

  const bookingsByStatus = bookingStats.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  return sendSuccess(res, {
    message: 'Business dashboard retrieved',
    data: {
      summary: {
        totalVehicles,
        availableVehicles,
        activeBranches,
        customerCount,
        staffCount,
        bookingsByStatus,
        totalRentalRevenue: revenueAgg[0]?.totalRevenue || 0,
      },
      subscription,
      recentBookings,
    },
  });
});

const getBusinessReports = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;

  const [bookingsByStatus, paymentsByStatus, topVehicles] = await Promise.all([
    Booking.aggregate([
      { $match: { tenantId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalBookingValue: { $sum: '$totalAmount' },
        },
      },
    ]),
    RentalPayment.aggregate([
      { $match: { tenantId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
        },
      },
    ]),
    Booking.aggregate([
      { $match: { tenantId, status: { $in: ['Confirmed', 'Completed'] } } },
      {
        $group: {
          _id: '$vehicleId',
          bookingCount: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'vehicles',
          localField: '_id',
          foreignField: '_id',
          as: 'vehicle',
        },
      },
      { $unwind: '$vehicle' },
      {
        $project: {
          vehicleId: '$_id',
          name: '$vehicle.name',
          registrationNumber: '$vehicle.registrationNumber',
          bookingCount: 1,
          revenue: 1,
        },
      },
    ]),
  ]);

  return sendSuccess(res, {
    message: 'Business reports retrieved',
    data: {
      bookingsByStatus,
      paymentsByStatus,
      topVehicles,
    },
  });
});

const listCustomers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { tenantId: req.tenantId, role: 'customer' };
  if (req.query.status) filter.status = req.query.status;

  const [customers, total] = await Promise.all([
    TenantMembership.find(filter)
      .populate('userId', 'fullName email phone avatarUrl isActive lastLoginAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    TenantMembership.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Tenant customers retrieved',
    data: { customers },
    meta: buildPaginationMeta({ page, limit, total }),
  });
});

const updateCustomerStatus = asyncHandler(async (req, res) => {
  const membership = await TenantMembership.findOne({
    _id: req.params.membershipId,
    tenantId: req.tenantId,
    role: 'customer',
  });

  if (!membership) {
    throw new AppError('Customer membership not found in this tenant', 404, 'MEMBERSHIP_NOT_FOUND');
  }

  membership.status = req.body.status;
  await membership.save();

  return sendSuccess(res, {
    message: 'Customer status updated',
    data: { membership },
  });
});

const listStaff = asyncHandler(async (req, res) => {
  const filter = {
    tenantId: req.tenantId,
    role: { $in: ['owner', 'admin', 'staff'] },
  };

  const staff = await TenantMembership.find(filter)
    .populate('userId', 'fullName email phone avatarUrl isActive lastLoginAt')
    .sort({ createdAt: 1 })
    .lean();

  return sendSuccess(res, {
    message: 'Tenant staff retrieved',
    data: { staff },
  });
});

const addStaff = asyncHandler(async (req, res) => {
  await assertSubscriptionLimit(req.tenantId, 'staff');

  let user = await User.findOne({ email: req.body.email });
  if (!user) {
    if (!req.body.password) {
      throw new AppError('Password is required when creating a new staff user account', 400, 'PASSWORD_REQUIRED');
    }
    const passwordHash = await bcrypt.hash(req.body.password, 12);
    user = await User.create({
      fullName: req.body.fullName,
      email: req.body.email,
      phone: req.body.phone || '',
      passwordHash,
    });
  }

  const existingMembership = await TenantMembership.findOne({
    tenantId: req.tenantId,
    userId: user._id,
  });

  if (existingMembership) {
    if (['owner', 'admin', 'staff'].includes(existingMembership.role)) {
      throw new AppError('User is already a staff member in this tenant', 409, 'DUPLICATE_STAFF');
    }
    existingMembership.role = req.body.role;
    existingMembership.permissions = req.body.permissions || [];
    existingMembership.status = 'Active';
    await existingMembership.save();

    return sendSuccess(res, {
      statusCode: 201,
      message: 'User promoted to tenant staff',
      data: { membership: existingMembership },
    });
  }

  const membership = await TenantMembership.create({
    tenantId: req.tenantId,
    userId: user._id,
    role: req.body.role,
    permissions: req.body.permissions || [],
    status: 'Active',
  });

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'STAFF_ADDED',
    resourceType: 'TenantMembership',
    resourceId: membership._id,
    metadata: { role: membership.role, staffUserId: user._id },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Staff member added',
    data: { membership },
  });
});

const updateStaff = asyncHandler(async (req, res) => {
  const membership = await TenantMembership.findOne({
    _id: req.params.membershipId,
    tenantId: req.tenantId,
    role: { $in: ['admin', 'staff'] },
  });

  if (!membership) {
    throw new AppError('Staff membership not found in this tenant', 404, 'MEMBERSHIP_NOT_FOUND');
  }

  if (req.body.role !== undefined) membership.role = req.body.role;
  if (req.body.status !== undefined) membership.status = req.body.status;
  if (req.body.permissions !== undefined) membership.permissions = req.body.permissions;
  await membership.save();

  return sendSuccess(res, {
    message: 'Staff member updated',
    data: { membership },
  });
});

const getTenantSubscriptionDetails = asyncHandler(async (req, res) => {
  const [subscription, vehiclesUsed, branchesUsed, staffUsed, invoices] = await Promise.all([
    getTenantSubscription(req.tenantId),
    Vehicle.countDocuments({ tenantId: req.tenantId, isActive: true }),
    Branch.countDocuments({ tenantId: req.tenantId, status: 'Active' }),
    TenantMembership.countDocuments({
      tenantId: req.tenantId,
      role: { $in: ['admin', 'staff'] },
      status: 'Active',
    }),
    PlatformInvoice.find({ tenantId: req.tenantId }).sort({ createdAt: -1 }).limit(20).lean(),
  ]);

  return sendSuccess(res, {
    message: 'Tenant subscription details retrieved',
    data: {
      subscription,
      usage: {
        vehiclesUsed,
        branchesUsed,
        staffUsed,
      },
      invoices,
    },
  });
});

const listTenantAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { tenantId: req.tenantId };

  const [logs, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Audit logs retrieved',
    data: { logs },
    meta: buildPaginationMeta({ page, limit, total }),
  });
});

module.exports = {
  getBusinessDashboard,
  getBusinessReports,
  listCustomers,
  updateCustomerStatus,
  listStaff,
  addStaff,
  updateStaff,
  getTenantSubscriptionDetails,
  listTenantAuditLogs,
};
