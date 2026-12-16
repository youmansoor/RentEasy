const express = require('express');
const validate = require('../middleware/validate');
const { authenticateUser } = require('../middleware/auth');
const { resolveTenant, requireTenantMembership } = require('../middleware/tenantIsolation');
const paymentController = require('../controllers/paymentController');
const { createPaymentSchema, updatePaymentStatusSchema } = require('../validators/paymentValidator');

const router = express.Router({ mergeParams: true });

router.use(resolveTenant({ requireActive: true }));
router.use(authenticateUser);

router.post(
  '/',
  requireTenantMembership('customer', 'owner', 'admin', 'staff'),
  validate({ body: createPaymentSchema }),
  paymentController.createPayment
);

router.get(
  '/my',
  requireTenantMembership('customer', 'owner', 'admin', 'staff'),
  paymentController.listMyPayments
);

router.get(
  '/',
  requireTenantMembership('owner', 'admin', 'staff'),
  paymentController.listTenantPayments
);

router.get(
  '/:paymentId',
  requireTenantMembership('customer', 'owner', 'admin', 'staff'),
  paymentController.getPaymentDetails
);

router.patch(
  '/:paymentId/status',
  requireTenantMembership('owner', 'admin', 'staff'),
  validate({ body: updatePaymentStatusSchema }),
  paymentController.updatePaymentStatus
);

module.exports = router;
