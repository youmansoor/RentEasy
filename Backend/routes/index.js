const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { Plan } = require('../models');

const authRoutes = require('./authRoutes');
const platformRoutes = require('./platformRoutes');
const tenantRoutes = require('./tenantRoutes');
const categoryRoutes = require('./categoryRoutes');
const branchRoutes = require('./branchRoutes');
const vehicleRoutes = require('./vehicleRoutes');
const bookingRoutes = require('./bookingRoutes');
const paymentRoutes = require('./paymentRoutes');
const reviewRoutes = require('./reviewRoutes');
const tenantAdminRoutes = require('./tenantAdminRoutes');

const router = express.Router();

router.get(
  '/plans',
  asyncHandler(async (_req, res) => {
    const plans = await Plan.find({ isActive: true }).sort({ sortOrder: 1, monthlyPrice: 1 }).lean();
    return sendSuccess(res, {
      message: 'Active subscription plans retrieved',
      data: { plans },
    });
  })
);

router.use('/auth', authRoutes);
router.use('/platform', platformRoutes);

router.use('/tenants', tenantRoutes);
router.use('/tenants/:tenantSlug/categories', categoryRoutes);
router.use('/tenants/:tenantSlug/branches', branchRoutes);
router.use('/tenants/:tenantSlug/vehicles/:vehicleId/reviews', reviewRoutes);
router.use('/tenants/:tenantSlug/vehicles', vehicleRoutes);
router.use('/tenants/:tenantSlug/bookings', bookingRoutes);
router.use('/tenants/:tenantSlug/payments', paymentRoutes);
router.use('/tenants/:tenantSlug/reviews', reviewRoutes);
router.use('/tenants/:tenantSlug', tenantAdminRoutes);

module.exports = router;
