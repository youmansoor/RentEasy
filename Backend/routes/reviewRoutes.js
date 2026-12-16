const express = require('express');
const validate = require('../middleware/validate');
const { authenticateUser } = require('../middleware/auth');
const { resolveTenant, requireTenantMembership } = require('../middleware/tenantIsolation');
const reviewController = require('../controllers/reviewController');
const {
  createReviewSchema,
  updateReviewSchema,
  moderateReviewSchema,
} = require('../validators/reviewValidator');

const router = express.Router({ mergeParams: true });

router.use(resolveTenant({ requireActive: true }));

router.get('/', reviewController.listReviews);

router.post(
  '/',
  authenticateUser,
  requireTenantMembership('customer', 'owner', 'admin', 'staff'),
  validate({ body: createReviewSchema }),
  reviewController.submitReview
);

router.patch(
  '/:reviewId',
  authenticateUser,
  requireTenantMembership('customer', 'owner', 'admin', 'staff'),
  validate({ body: updateReviewSchema }),
  reviewController.updateReview
);

router.delete(
  '/:reviewId',
  authenticateUser,
  requireTenantMembership('customer', 'owner', 'admin', 'staff'),
  reviewController.deleteReview
);

router.patch(
  '/:reviewId/moderate',
  authenticateUser,
  requireTenantMembership('owner', 'admin'),
  validate({ body: moderateReviewSchema }),
  reviewController.moderateReview
);

module.exports = router;
