const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { Branch, Vehicle } = require('../models');
const { assertSubscriptionLimit } = require('../services/subscriptionService');
const { recordAuditLog } = require('../services/auditService');

const listBranches = asyncHandler(async (req, res) => {
  const filter = { tenantId: req.tenantId };
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const branches = await Branch.find(filter).sort({ name: 1 }).lean();
  return sendSuccess(res, {
    message: 'Branches retrieved',
    data: { branches },
  });
});

const createBranch = asyncHandler(async (req, res) => {
  await assertSubscriptionLimit(req.tenantId, 'branch');

  const existing = await Branch.findOne({ tenantId: req.tenantId, name: req.body.name });
  if (existing) {
    throw new AppError('A branch with this name already exists in this tenant', 409, 'DUPLICATE_BRANCH');
  }

  const branch = await Branch.create({
    tenantId: req.tenantId,
    ...req.body,
  });

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'BRANCH_CREATED',
    resourceType: 'Branch',
    resourceId: branch._id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Branch created',
    data: { branch },
  });
});

const getBranch = asyncHandler(async (req, res) => {
  const branch = await Branch.findOne({ _id: req.params.branchId, tenantId: req.tenantId }).lean();
  if (!branch) {
    throw new AppError('Branch not found', 404, 'BRANCH_NOT_FOUND');
  }

  const vehicleCount = await Vehicle.countDocuments({
    tenantId: req.tenantId,
    branchId: branch._id,
    isActive: true,
  });

  return sendSuccess(res, {
    message: 'Branch retrieved',
    data: { branch, vehicleCount },
  });
});

const updateBranch = asyncHandler(async (req, res) => {
  const branch = await Branch.findOne({ _id: req.params.branchId, tenantId: req.tenantId });
  if (!branch) {
    throw new AppError('Branch not found', 404, 'BRANCH_NOT_FOUND');
  }

  Object.assign(branch, req.body);
  await branch.save();

  return sendSuccess(res, {
    message: 'Branch updated',
    data: { branch },
  });
});

const deleteBranch = asyncHandler(async (req, res) => {
  const branch = await Branch.findOne({ _id: req.params.branchId, tenantId: req.tenantId });
  if (!branch) {
    throw new AppError('Branch not found', 404, 'BRANCH_NOT_FOUND');
  }

  const assignedVehicles = await Vehicle.countDocuments({
    tenantId: req.tenantId,
    branchId: branch._id,
    isActive: true,
  });

  if (assignedVehicles > 0) {
    branch.status = 'Inactive';
    await branch.save();
    return sendSuccess(res, {
      message: 'Branch deactivated because active vehicles are assigned to it',
      data: { branch },
    });
  }

  await branch.deleteOne();
  return sendSuccess(res, {
    message: 'Branch deleted',
  });
});

const assignVehicleToBranch = asyncHandler(async (req, res) => {
  const branch = await Branch.findOne({ _id: req.params.branchId, tenantId: req.tenantId });
  if (!branch) {
    throw new AppError('Branch not found in this tenant', 404, 'BRANCH_NOT_FOUND');
  }

  const vehicle = await Vehicle.findOne({ _id: req.params.vehicleId, tenantId: req.tenantId });
  if (!vehicle) {
    throw new AppError('Vehicle not found in this tenant', 404, 'VEHICLE_NOT_FOUND');
  }

  vehicle.branchId = branch._id;
  await vehicle.save();

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'VEHICLE_ASSIGNED_TO_BRANCH',
    resourceType: 'Vehicle',
    resourceId: vehicle._id,
    metadata: { branchId: branch._id },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Vehicle assigned to branch',
    data: { vehicle },
  });
});

module.exports = {
  listBranches,
  createBranch,
  getBranch,
  updateBranch,
  deleteBranch,
  assignVehicleToBranch,
};
