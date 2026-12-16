const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { Booking } = require('../models');
const bookingService = require('../services/bookingService');
const { recordAuditLog } = require('../services/auditService');

const createBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.createBooking({
    tenantId: req.tenantId,
    customerId: req.user._id,
    vehicleId: req.body.vehicleId,
    pickupDate: req.body.pickupDate,
    returnDate: req.body.returnDate,
    notes: req.body.notes,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Booking created and pending approval',
    data: { booking },
  });
});

const listMyBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { tenantId: req.tenantId, customerId: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('vehicleId', 'name brand model registrationNumber dailyPrice images')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Customer bookings retrieved',
    data: { bookings },
    meta: buildPaginationMeta({ page, limit, total }),
  });
});

const listAdminBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { tenantId: req.tenantId };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.vehicleId) filter.vehicleId = req.query.vehicleId;
  if (req.query.customerId) filter.customerId = req.query.customerId;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('customerId', 'fullName email phone')
      .populate('vehicleId', 'name brand model registrationNumber dailyPrice')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Tenant bookings retrieved',
    data: { bookings },
    meta: buildPaginationMeta({ page, limit, total }),
  });
});

const getBookingDetails = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.bookingId, tenantId: req.tenantId })
    .populate('customerId', 'fullName email phone')
    .populate('vehicleId', 'name brand model registrationNumber dailyPrice images')
    .populate('branchId', 'name code address');

  if (!booking) {
    throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
  }

  const isPrivileged = ['owner', 'admin', 'staff'].includes(req.membership.role);
  if (!isPrivileged && booking.customerId._id.toString() !== req.user._id.toString()) {
    throw new AppError('You do not have permission to view this booking', 403, 'INSUFFICIENT_PERMISSIONS');
  }

  return sendSuccess(res, {
    message: 'Booking details retrieved',
    data: { booking },
  });
});

const approveBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.approveBooking({
    tenantId: req.tenantId,
    bookingId: req.params.bookingId,
    actorId: req.user._id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Booking confirmed',
    data: { booking },
  });
});

const rejectBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.bookingId, tenantId: req.tenantId });
  if (!booking) {
    throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
  }

  if (booking.status !== 'Pending') {
    throw new AppError('Only Pending bookings can be rejected', 400, 'INVALID_STATUS_TRANSITION');
  }

  booking.status = 'Rejected';
  booking.rejectionReason = req.body.rejectionReason || '';
  await booking.save();

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'BOOKING_REJECTED',
    resourceType: 'Booking',
    resourceId: booking._id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Booking rejected',
    data: { booking },
  });
});

const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.bookingId, tenantId: req.tenantId });
  if (!booking) {
    throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
  }

  const isPrivileged = ['owner', 'admin', 'staff'].includes(req.membership.role);
  if (!isPrivileged && booking.customerId.toString() !== req.user._id.toString()) {
    throw new AppError('You can only cancel your own bookings', 403, 'INSUFFICIENT_PERMISSIONS');
  }

  if (!['Pending', 'Confirmed'].includes(booking.status)) {
    throw new AppError(
      `Cannot cancel booking in ${booking.status} status`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  booking.status = 'Cancelled';
  booking.cancellationReason = req.body.cancellationReason || '';
  booking.cancelledAt = new Date();
  await booking.save();

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'BOOKING_CANCELLED',
    resourceType: 'Booking',
    resourceId: booking._id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Booking cancelled',
    data: { booking },
  });
});

const completeBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.bookingId, tenantId: req.tenantId });
  if (!booking) {
    throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
  }

  if (booking.status !== 'Confirmed') {
    throw new AppError('Only Confirmed bookings can be marked Completed', 400, 'INVALID_STATUS_TRANSITION');
  }

  booking.status = 'Completed';
  booking.completedAt = new Date();
  await booking.save();

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'BOOKING_COMPLETED',
    resourceType: 'Booking',
    resourceId: booking._id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Booking completed',
    data: { booking },
  });
});

module.exports = {
  createBooking,
  listMyBookings,
  listAdminBookings,
  getBookingDetails,
  approveBooking,
  rejectBooking,
  cancelBooking,
  completeBooking,
};
