const express = require('express');
const validate = require('../middleware/validate');
const { authenticateUser } = require('../middleware/auth');
const { resolveTenant, requireTenantMembership } = require('../middleware/tenantIsolation');
const tenantController = require('../controllers/tenantController');
const {
  registerTenantSchema,
  updateTenantProfileSchema,
  updateTenantSettingsSchema,
} = require('../validators/tenantValidator');

const router = express.Router();

// Public tenant onboarding
router.post('/register', validate({ body: registerTenantSchema }), tenantController.registerTenant);

// Public tenant info (active tenants only)
router.get('/:tenantSlug/public', resolveTenant({ requireActive: true }), tenantController.getPublicTenantInfo);

// Customer joins an active tenant
router.post(
  '/:tenantSlug/join',
  resolveTenant({ requireActive: true }),
  authenticateUser,
  tenantController.joinTenant
);

// Tenant profile & settings (owner/admin/staff)
router.get(
  '/:tenantSlug/profile',
  resolveTenant({ requireActive: false }),
  authenticateUser,
  requireTenantMembership('owner', 'admin', 'staff'),
  tenantController.getTenantProfile
);

router.patch(
  '/:tenantSlug/profile',
  resolveTenant({ requireActive: true }),
  authenticateUser,
  requireTenantMembership('owner', 'admin'),
  validate({ body: updateTenantProfileSchema }),
  tenantController.updateTenantProfile
);

router.patch(
  '/:tenantSlug/settings',
  resolveTenant({ requireActive: true }),
  authenticateUser,
  requireTenantMembership('owner', 'admin'),
  validate({ body: updateTenantSettingsSchema }),
  tenantController.updateTenantSettings
);

router.post(
  '/:tenantSlug/close',
  resolveTenant({ requireActive: true }),
  authenticateUser,
  requireTenantMembership('owner'),
  tenantController.closeTenant
);

module.exports = router;
