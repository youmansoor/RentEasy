const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { slugify } = require('../utils/slugify');
const { Category, Vehicle } = require('../models');
const { recordAuditLog } = require('../services/auditService');

const listCategories = asyncHandler(async (req, res) => {
  const filter = { tenantId: req.tenantId };
  if (req.query.includeInactive !== 'true') {
    filter.isActive = true;
  }

  const categories = await Category.find(filter).sort({ name: 1 }).lean();
  return sendSuccess(res, {
    message: 'Categories retrieved',
    data: { categories },
  });
});

const createCategory = asyncHandler(async (req, res) => {
  const slug = slugify(req.body.name);
  if (!slug) {
    throw new AppError('Invalid category name', 400, 'VALIDATION_ERROR');
  }

  const existing = await Category.findOne({ tenantId: req.tenantId, slug });
  if (existing) {
    throw new AppError('Category with this name already exists in this tenant', 409, 'DUPLICATE_CATEGORY');
  }

  const category = await Category.create({
    tenantId: req.tenantId,
    name: req.body.name,
    slug,
    description: req.body.description,
    isActive: req.body.isActive,
  });

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'CATEGORY_CREATED',
    resourceType: 'Category',
    resourceId: category._id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Category created',
    data: { category },
  });
});

const getCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ _id: req.params.categoryId, tenantId: req.tenantId });
  if (!category) {
    throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  }

  return sendSuccess(res, {
    message: 'Category retrieved',
    data: { category },
  });
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ _id: req.params.categoryId, tenantId: req.tenantId });
  if (!category) {
    throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  }

  if (req.body.name !== undefined) {
    const newSlug = slugify(req.body.name);
    const duplicate = await Category.findOne({
      tenantId: req.tenantId,
      slug: newSlug,
      _id: { $ne: category._id },
    });
    if (duplicate) {
      throw new AppError('Another category with this name already exists', 409, 'DUPLICATE_CATEGORY');
    }
    category.name = req.body.name;
    category.slug = newSlug;
  }

  if (req.body.description !== undefined) category.description = req.body.description;
  if (req.body.isActive !== undefined) category.isActive = req.body.isActive;

  await category.save();

  return sendSuccess(res, {
    message: 'Category updated',
    data: { category },
  });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ _id: req.params.categoryId, tenantId: req.tenantId });
  if (!category) {
    throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  }

  const vehicleCount = await Vehicle.countDocuments({
    tenantId: req.tenantId,
    categoryId: category._id,
    isActive: true,
  });

  if (vehicleCount > 0) {
    category.isActive = false;
    await category.save();
    return sendSuccess(res, {
      message: 'Category deactivated because active vehicles reference it',
      data: { category },
    });
  }

  await category.deleteOne();
  return sendSuccess(res, {
    message: 'Category deleted',
  });
});

module.exports = {
  listCategories,
  createCategory,
  getCategory,
  updateCategory,
  deleteCategory,
};
