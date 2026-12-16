const express = require('express');
const validate = require('../middleware/validate');
const { authenticatePlatformUser, requirePlatformRoles } = require('../middleware/auth');
const platformController = require('../controllers/platformController');
const {
  approveTenantSchema,
  reasonSchema,
  createPlanSchema,
  updatePlanSchema,
  createSubscriptionSchema,
  updateSubscriptionSchema,
  createInvoiceSchema,
  updateInvoiceStatusSchema,
} = require('../validators/platformValidator');

const router = express.Router();

router.use(authenticatePlatformUser);

router.get('/dashboard', platformController.getPlatformDashboard);

// Tenant lifecycle management
router.get('/tenants', platformController.listTenants);
router.get('/tenants/:tenantId', platformController.getTenantDetails);
router.post(
  '/tenants/:tenantId/approve',
  requirePlatformRoles('super_admin'),
  validate({ body: approveTenantSchema }),
  platformController.approveTenant
);
router.post(
  '/tenants/:tenantId/reject',
  requirePlatformRoles('super_admin'),
  validate({ body: reasonSchema }),
  platformController.rejectTenant
);
router.post(
  '/tenants/:tenantId/suspend',
  requirePlatformRoles('super_admin'),
  validate({ body: reasonSchema }),
  platformController.suspendTenant
);
router.post(
  '/tenants/:tenantId/activate',
  requirePlatformRoles('super_admin'),
  platformController.activateTenant
);

// Plans
router.get('/plans', platformController.listPlans);
router.post(
  '/plans',
  requirePlatformRoles('super_admin'),
  validate({ body: createPlanSchema }),
  platformController.createPlan
);
router.patch(
  '/plans/:planId',
  requirePlatformRoles('super_admin'),
  validate({ body: updatePlanSchema }),
  platformController.updatePlan
);

// Subscriptions
router.get('/subscriptions', platformController.listSubscriptions);
router.post(
  '/subscriptions',
  requirePlatformRoles('super_admin'),
  validate({ body: createSubscriptionSchema }),
  platformController.upsertSubscription
);
router.patch(
  '/subscriptions/:subscriptionId',
  requirePlatformRoles('super_admin'),
  validate({ body: updateSubscriptionSchema }),
  platformController.updateSubscription
);

// Platform invoices
router.get('/invoices', platformController.listPlatformInvoices);
router.post(
  '/invoices',
  requirePlatformRoles('super_admin'),
  validate({ body: createInvoiceSchema }),
  platformController.createPlatformInvoice
);
router.patch(
  '/invoices/:invoiceId/status',
  requirePlatformRoles('super_admin'),
  validate({ body: updateInvoiceStatusSchema }),
  platformController.updatePlatformInvoiceStatus
);

module.exports = router;
