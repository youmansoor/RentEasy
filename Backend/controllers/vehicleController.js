const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { Vehicle, Category, Branch } = require('../models');
const { assertSubscriptionLimit } = require('../services/subscriptionService');
const { recordAuditLog } = require('../services/auditService');

const verifyCategoryAndBranchOwnership = async (tenantId, { categoryId, branchId }) => {
  if (categoryId) {
    const category = await Category.findOne({ _id: categoryId, tenantId });
    if (!category) {
      throw new AppError('Category does not exist in this tenant', 404, 'CATEGORY_NOT_FOUND');
    }
  }
  if (branchId) {
    const branch = await Branch.findOne({ _id: branchId, tenantId });
    if (!branch) {
      throw new AppError('Branch does not exist in this tenant', 404, 'BRANCH_NOT_FOUND');
    }
  }
};

const listVehicles = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { tenantId: req.tenantId };

  if (req.query.includeInactive !== 'true') {
    filter.isActive = true;
  }
  if (req.query.availableOnly === 'true') {
    filter.isAvailable = true;
  }
  if (req.query.categoryId) {
    filter.categoryId = req.query.categoryId;
  }
  if (req.query.branchId) {
    filter.branchId = req.query.branchId;
  }
  if (req.query.fuelType) {
    filter.fuelType = req.query.fuelType;
  }
  if (req.query.transmission) {
    filter.transmission = req.query.transmission;
  }
  if (req.query.minSeats) {
    filter.seatingCapacity = { $gte: Number(req.query.minSeats) };
  }
  if (req.query.minPrice || req.query.maxPrice) {
    filter.dailyPrice = {};
    if (req.query.minPrice) filter.dailyPrice.$gte = Number(req.query.minPrice);
    if (req.query.maxPrice) filter.dailyPrice.$lte = Number(req.query.maxPrice);
  }
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { brand: regex }, { model: regex }, { registrationNumber: regex }];
  }

  const allowedSort = new Set(['dailyPrice', 'createdAt', 'averageRating', 'name']);
  const sortField = allowedSort.has(req.query.sortBy) ? req.query.sortBy : 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

  const [vehicles, total] = await Promise.all([
    Vehicle.find(filter)
      .populate('categoryId', 'name slug')
      .populate('branchId', 'name code address.city')
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean(),
    Vehicle.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Vehicles retrieved',
    data: { vehicles },
    meta: buildPaginationMeta({ page, limit, total }),
  });
});

const createVehicle = asyncHandler(async (req, res) => {
  await assertSubscriptionLimit(req.tenantId, 'vehicle');
  await verifyCategoryAndBranchOwnership(req.tenantId, {
    categoryId: req.body.categoryId,
    branchId: req.body.branchId,
  });

  const existingReg = await Vehicle.findOne({
    tenantId: req.tenantId,
    registrationNumber: req.body.registrationNumber,
  });
  if (existingReg) {
    throw new AppError(
      'A vehicle with this registration number already exists in this tenant',
      409,
      'DUPLICATE_REGISTRATION_NUMBER'
    );
  }

  const vehicle = await Vehicle.create({
    ...req.body,
    tenantId: req.tenantId,
  });

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'VEHICLE_CREATED',
    resourceType: 'Vehicle',
    resourceId: vehicle._id,
    metadata: { registrationNumber: vehicle.registrationNumber },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Vehicle created',
    data: { vehicle },
  });
});

const getVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findOne({ _id: req.params.vehicleId, tenantId: req.tenantId })
    .populate('categoryId', 'name slug')
    .populate('branchId', 'name code address contact');

  if (!vehicle) {
    throw new AppError('Vehicle not found', 404, 'VEHICLE_NOT_FOUND');
  }

  return sendSuccess(res, {
    message: 'Vehicle retrieved',
    data: { vehicle },
  });
});

const updateVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findOne({ _id: req.params.vehicleId, tenantId: req.tenantId });
  if (!vehicle) {
    throw new AppError('Vehicle not found', 404, 'VEHICLE_NOT_FOUND');
  }

  await verifyCategoryAndBranchOwnership(req.tenantId, {
    categoryId: req.body.categoryId,
    branchId: req.body.branchId,
  });

  if (req.body.registrationNumber && req.body.registrationNumber !== vehicle.registrationNumber) {
    const duplicate = await Vehicle.findOne({
      tenantId: req.tenantId,
      registrationNumber: req.body.registrationNumber,
      _id: { $ne: vehicle._id },
    });
    if (duplicate) {
      throw new AppError('Registration number already in use in this tenant', 409, 'DUPLICATE_REGISTRATION_NUMBER');
    }
  }

  Object.assign(vehicle, req.body);
  await vehicle.save();

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'VEHICLE_UPDATED',
    resourceType: 'Vehicle',
    resourceId: vehicle._id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Vehicle updated',
    data: { vehicle },
  });
});

const updateVehicleAvailability = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findOneAndUpdate(
    { _id: req.params.vehicleId, tenantId: req.tenantId },
    { $set: { isAvailable: req.body.isAvailable } },
    { new: true }
  );

  if (!vehicle) {
    throw new AppError('Vehicle not found', 404, 'VEHICLE_NOT_FOUND');
  }

  return sendSuccess(res, {
    message: 'Vehicle availability updated',
    data: { vehicle },
  });
});

const uploadImages = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findOne({ _id: req.params.vehicleId, tenantId: req.tenantId });
  if (!vehicle) {
    throw new AppError('Vehicle not found', 404, 'VEHICLE_NOT_FOUND');
  }

  if (!req.files || req.files.length === 0) {
    throw new AppError('At least one image file is required', 400, 'NO_FILES_UPLOADED');
  }

  const newImages = req.files.map((file) => ({
    url: `/uploads/vehicles/${req.tenantId}/${file.filename}`,
    filename: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
  }));

  vehicle.images.push(...newImages);
  await vehicle.save();

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Vehicle images uploaded',
    data: { images: vehicle.images },
  });
});

const deleteImage = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findOne({ _id: req.params.vehicleId, tenantId: req.tenantId });
  if (!vehicle) {
    throw new AppError('Vehicle not found', 404, 'VEHICLE_NOT_FOUND');
  }

  const imageDoc = vehicle.images.id(req.params.imageId);
  if (!imageDoc) {
    throw new AppError('Image not found', 404, 'IMAGE_NOT_FOUND');
  }

  imageDoc.deleteOne();
  await vehicle.save();

  return sendSuccess(res, {
    message: 'Vehicle image removed',
    data: { images: vehicle.images },
  });
});

const deactivateVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findOneAndUpdate(
    { _id: req.params.vehicleId, tenantId: req.tenantId },
    { $set: { isActive: false, isAvailable: false } },
    { new: true }
  );

  if (!vehicle) {
    throw new AppError('Vehicle not found', 404, 'VEHICLE_NOT_FOUND');
  }

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'VEHICLE_DEACTIVATED',
    resourceType: 'Vehicle',
    resourceId: vehicle._id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Vehicle deactivated',
    data: { vehicle },
  });
});

module.exports = {
  listVehicles,
  createVehicle,
  getVehicle,
  updateVehicle,
  updateVehicleAvailability,
  uploadImages,
  deleteImage,
  deactivateVehicle,
};
