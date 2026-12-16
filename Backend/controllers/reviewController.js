const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { Review, Booking, Vehicle } = require('../models');
const { recordAuditLog } = require('../services/auditService');

const recalculateVehicleRating = async (tenantId, vehicleId) => {
  const stats = await Review.aggregate([
    { $match: { tenantId, vehicleId, status: 'Published' } },
    {
      $group: {
        _id: '$vehicleId',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const averageRating = stats.length > 0 ? Number(stats[0].avgRating.toFixed(2)) : 0;
  const reviewCount = stats.length > 0 ? stats[0].count : 0;

  await Vehicle.updateOne(
    { _id: vehicleId, tenantId },
    { $set: { averageRating, reviewCount } }
  );
};

const submitReview = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.body.bookingId, tenantId: req.tenantId });
  if (!booking) {
    throw new AppError('Booking not found in this tenant', 404, 'BOOKING_NOT_FOUND');
  }

  if (booking.customerId.toString() !== req.user._id.toString()) {
    throw new AppError('You can only review your own completed bookings', 403, 'INSUFFICIENT_PERMISSIONS');
  }

  if (booking.status !== 'Completed') {
    throw new AppError('Only Completed bookings are eligible for a review', 400, 'BOOKING_NOT_ELIGIBLE');
  }

  const existing = await Review.findOne({ tenantId: req.tenantId, bookingId: booking._id });
  if (existing) {
    throw new AppError('A review has already been submitted for this booking', 409, 'DUPLICATE_REVIEW');
  }

  const review = await Review.create({
    tenantId: req.tenantId,
    vehicleId: booking.vehicleId,
    bookingId: booking._id,
    customerId: req.user._id,
    rating: req.body.rating,
    comment: req.body.comment,
  });

  await recalculateVehicleRating(req.tenantId, booking.vehicleId);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Review submitted',
    data: { review },
  });
});

const listReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { tenantId: req.tenantId };

  if (req.params.vehicleId) {
    filter.vehicleId = req.params.vehicleId;
  } else if (req.query.vehicleId) {
    filter.vehicleId = req.query.vehicleId;
  }

  if (req.query.status) {
    filter.status = req.query.status;
  } else {
    filter.status = 'Published';
  }

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .populate('customerId', 'fullName avatarUrl')
      .populate('vehicleId', 'name brand model')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Reviews retrieved',
    data: { reviews },
    meta: buildPaginationMeta({ page, limit, total }),
  });
});

const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findOne({ _id: req.params.reviewId, tenantId: req.tenantId });
  if (!review) {
    throw new AppError('Review not found', 404, 'REVIEW_NOT_FOUND');
  }

  if (review.customerId.toString() !== req.user._id.toString()) {
    throw new AppError('You can only edit your own reviews', 403, 'INSUFFICIENT_PERMISSIONS');
  }

  if (req.body.rating !== undefined) review.rating = req.body.rating;
  if (req.body.comment !== undefined) review.comment = req.body.comment;
  await review.save();

  await recalculateVehicleRating(req.tenantId, review.vehicleId);

  return sendSuccess(res, {
    message: 'Review updated',
    data: { review },
  });
});

const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findOne({ _id: req.params.reviewId, tenantId: req.tenantId });
  if (!review) {
    throw new AppError('Review not found', 404, 'REVIEW_NOT_FOUND');
  }

  const isPrivileged = ['owner', 'admin'].includes(req.membership.role);
  if (!isPrivileged && review.customerId.toString() !== req.user._id.toString()) {
    throw new AppError('You do not have permission to delete this review', 403, 'INSUFFICIENT_PERMISSIONS');
  }

  const vehicleId = review.vehicleId;
  await review.deleteOne();
  await recalculateVehicleRating(req.tenantId, vehicleId);

  return sendSuccess(res, {
    message: 'Review deleted',
  });
});

const moderateReview = asyncHandler(async (req, res) => {
  const review = await Review.findOne({ _id: req.params.reviewId, tenantId: req.tenantId });
  if (!review) {
    throw new AppError('Review not found', 404, 'REVIEW_NOT_FOUND');
  }

  review.status = req.body.status;
  review.moderationNotes = req.body.moderationNotes || '';
  review.moderatedBy = req.user._id;
  review.moderatedAt = new Date();
  await review.save();

  await recalculateVehicleRating(req.tenantId, review.vehicleId);

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'REVIEW_MODERATED',
    resourceType: 'Review',
    resourceId: review._id,
    metadata: { status: review.status },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Review moderated',
    data: { review },
  });
});

module.exports = {
  submitReview,
  listReviews,
  updateReview,
  deleteReview,
  moderateReview,
};
