const express = require('express');
const validate = require('../middleware/validate');
const { authenticateUser } = require('../middleware/auth');
const { resolveTenant, requireTenantMembership } = require('../middleware/tenantIsolation');
const tenantAdminController = require('../controllers/tenantAdminController');
const {
  addStaffSchema,
  updateStaffSchema,
  updateMembershipStatusSchema,
} = require('../validators/tenantAdminValidator');

const router = express.Router({ mergeParams: true });

router.use(resolveTenant({ requireActive: true }));
router.use(authenticateUser);

router.get(
  '/dashboard',
  requireTenantMembership('owner', 'admin', 'staff'),
  tenantAdminController.getBusinessDashboard
);

router.get(
  '/reports',
  requireTenantMembership('owner', 'admin'),
  tenantAdminController.getBusinessReports
);

router.get(
  '/customers',
  requireTenantMembership('owner', 'admin', 'staff'),
  tenantAdminController.listCustomers
);

router.patch(
  '/customers/:membershipId/status',
  requireTenantMembership('owner', 'admin'),
  validate({ body: updateMembershipStatusSchema }),
  tenantAdminController.updateCustomerStatus
);

router.get(
  '/staff',
  requireTenantMembership('owner', 'admin'),
  tenantAdminController.listStaff
);

router.post(
  '/staff',
  requireTenantMembership('owner', 'admin'),
  validate({ body: addStaffSchema }),
  tenantAdminController.addStaff
);

router.patch(
  '/staff/:membershipId',
  requireTenantMembership('owner', 'admin'),
  validate({ body: updateStaffSchema }),
  tenantAdminController.updateStaff
);

router.get(
  '/subscription',
  requireTenantMembership('owner', 'admin'),
  tenantAdminController.getTenantSubscriptionDetails
);

router.get(
  '/audit-logs',
  requireTenantMembership('owner', 'admin'),
  tenantAdminController.listTenantAuditLogs
);

module.exports = router;
