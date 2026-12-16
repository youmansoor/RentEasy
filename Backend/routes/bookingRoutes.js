const express = require('express');
const validate = require('../middleware/validate');
const { authenticateUser } = require('../middleware/auth');
const { resolveTenant, requireTenantMembership } = require('../middleware/tenantIsolation');
const bookingController = require('../controllers/bookingController');
const {
  createBookingSchema,
  rejectBookingSchema,
  cancelBookingSchema,
} = require('../validators/bookingValidator');

const router = express.Router({ mergeParams: true });

router.use(resolveTenant({ requireActive: true }));
router.use(authenticateUser);

router.post(
  '/',
  requireTenantMembership('customer', 'owner', 'admin', 'staff'),
  validate({ body: createBookingSchema }),
  bookingController.createBooking
);

router.get(
  '/my',
  requireTenantMembership('customer', 'owner', 'admin', 'staff'),
  bookingController.listMyBookings
);

router.get(
  '/',
  requireTenantMembership('owner', 'admin', 'staff'),
  bookingController.listAdminBookings
);

router.get(
  '/:bookingId',
  requireTenantMembership('customer', 'owner', 'admin', 'staff'),
  bookingController.getBookingDetails
);

router.post(
  '/:bookingId/approve',
  requireTenantMembership('owner', 'admin', 'staff'),
  bookingController.approveBooking
);

router.post(
  '/:bookingId/reject',
  requireTenantMembership('owner', 'admin', 'staff'),
  validate({ body: rejectBookingSchema }),
  bookingController.rejectBooking
);

router.post(
  '/:bookingId/cancel',
  requireTenantMembership('customer', 'owner', 'admin', 'staff'),
  validate({ body: cancelBookingSchema }),
  bookingController.cancelBooking
);

router.post(
  '/:bookingId/complete',
  requireTenantMembership('owner', 'admin', 'staff'),
  bookingController.completeBooking
);

module.exports = router;
