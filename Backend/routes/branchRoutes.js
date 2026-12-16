const express = require('express');
const validate = require('../middleware/validate');
const { authenticateUser } = require('../middleware/auth');
const { resolveTenant, requireTenantMembership } = require('../middleware/tenantIsolation');
const branchController = require('../controllers/branchController');
const { createBranchSchema, updateBranchSchema } = require('../validators/fleetValidator');

const router = express.Router({ mergeParams: true });

router.use(resolveTenant({ requireActive: true }));

router.get('/', branchController.listBranches);
router.get('/:branchId', branchController.getBranch);

router.post(
  '/',
  authenticateUser,
  requireTenantMembership('owner', 'admin'),
  validate({ body: createBranchSchema }),
  branchController.createBranch
);

router.patch(
  '/:branchId',
  authenticateUser,
  requireTenantMembership('owner', 'admin'),
  validate({ body: updateBranchSchema }),
  branchController.updateBranch
);

router.delete(
  '/:branchId',
  authenticateUser,
  requireTenantMembership('owner', 'admin'),
  branchController.deleteBranch
);

router.post(
  '/:branchId/vehicles/:vehicleId',
  authenticateUser,
  requireTenantMembership('owner', 'admin', 'staff'),
  branchController.assignVehicleToBranch
);

module.exports = router;
