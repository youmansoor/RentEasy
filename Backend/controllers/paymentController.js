const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { RentalPayment, Booking } = require('../models');
const { recordAuditLog } = require('../services/auditService');

const createPayment = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.body.bookingId, tenantId: req.tenantId });
  if (!booking) {
    throw new AppError('Booking not found in this tenant', 404, 'BOOKING_NOT_FOUND');
  }

  const isPrivileged = ['owner', 'admin', 'staff'].includes(req.membership.role);
  if (!isPrivileged && booking.customerId.toString() !== req.user._id.toString()) {
    throw new AppError('You can only record payments for your own bookings', 403, 'INSUFFICIENT_PERMISSIONS');
  }

  // Customers cannot mark a manual payment as Paid or Refunded directly
  const requestedStatus = req.body.status || 'Pending';
  const finalStatus = isPrivileged ? requestedStatus : 'Pending';

  const payment = await RentalPayment.create({
    tenantId: req.tenantId,
    bookingId: booking._id,
    customerId: booking.customerId,
    amount: req.body.amount,
    currency: req.body.currency,
    paymentMethod: req.body.paymentMethod,
    status: finalStatus,
    transactionReference: req.body.transactionReference || '',
    paidAt: finalStatus === 'Paid' ? new Date() : undefined,
    recordedBy: req.user._id,
    notes: req.body.notes || '',
  });

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'RENTAL_PAYMENT_CREATED',
    resourceType: 'RentalPayment',
    resourceId: payment._id,
    metadata: { bookingId: booking._id, amount: payment.amount, status: payment.status },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Payment record created',
    data: { payment },
  });
});

const listMyPayments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { tenantId: req.tenantId, customerId: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const [payments, total] = await Promise.all([
    RentalPayment.find(filter)
      .populate('bookingId', 'bookingCode pickupDate returnDate totalAmount status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    RentalPayment.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Customer payment history retrieved',
    data: { payments },
    meta: buildPaginationMeta({ page, limit, total }),
  });
});

const listTenantPayments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { tenantId: req.tenantId };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.bookingId) filter.bookingId = req.query.bookingId;
  if (req.query.customerId) filter.customerId = req.query.customerId;

  const [payments, total] = await Promise.all([
    RentalPayment.find(filter)
      .populate('bookingId', 'bookingCode totalAmount status')
      .populate('customerId', 'fullName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    RentalPayment.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Tenant payments retrieved',
    data: { payments },
    meta: buildPaginationMeta({ page, limit, total }),
  });
});

const getPaymentDetails = asyncHandler(async (req, res) => {
  const payment = await RentalPayment.findOne({ _id: req.params.paymentId, tenantId: req.tenantId })
    .populate('bookingId', 'bookingCode pickupDate returnDate totalAmount status')
    .populate('customerId', 'fullName email');

  if (!payment) {
    throw new AppError('Payment record not found', 404, 'PAYMENT_NOT_FOUND');
  }

  const isPrivileged = ['owner', 'admin', 'staff'].includes(req.membership.role);
  if (!isPrivileged && payment.customerId._id.toString() !== req.user._id.toString()) {
    throw new AppError('You do not have permission to view this payment', 403, 'INSUFFICIENT_PERMISSIONS');
  }

  return sendSuccess(res, {
    message: 'Payment details retrieved',
    data: { payment },
  });
});

const updatePaymentStatus = asyncHandler(async (req, res) => {
  const payment = await RentalPayment.findOne({ _id: req.params.paymentId, tenantId: req.tenantId });
  if (!payment) {
    throw new AppError('Payment record not found', 404, 'PAYMENT_NOT_FOUND');
  }

  payment.status = req.body.status;
  if (req.body.transactionReference !== undefined) {
    payment.transactionReference = req.body.transactionReference;
  }
  if (req.body.notes !== undefined) {
    payment.notes = req.body.notes;
  }
  if (req.body.status === 'Paid' && !payment.paidAt) {
    payment.paidAt = new Date();
  }
  if (req.body.status === 'Refunded' && !payment.refundedAt) {
    payment.refundedAt = new Date();
  }

  await payment.save();

  await recordAuditLog({
    tenantId: req.tenantId,
    actorType: 'user',
    actorId: req.user._id,
    action: 'RENTAL_PAYMENT_STATUS_UPDATED',
    resourceType: 'RentalPayment',
    resourceId: payment._id,
    metadata: { status: payment.status },
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Payment status updated',
    data: { payment },
  });
});

module.exports = {
  createPayment,
  listMyPayments,
  listTenantPayments,
  getPaymentDetails,
  updatePaymentStatus,
};
