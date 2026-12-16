const AppError = require('../utils/AppError');
const { generateCode } = require('../utils/slugify');
const { Booking, Vehicle, TenantSettings } = require('../models');
const { recordAuditLog } = require('./auditService');

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const calculateRentalDays = (pickupDate, returnDate) => {
  const pickup = new Date(pickupDate);
  const ret = new Date(returnDate);

  if (Number.isNaN(pickup.getTime()) || Number.isNaN(ret.getTime())) {
    throw new AppError('Invalid pickupDate or returnDate', 400, 'INVALID_DATES');
  }

  if (ret <= pickup) {
    throw new AppError('Return date must be strictly after pickup date', 400, 'INVALID_DATE_RANGE');
  }

  return Math.max(1, Math.ceil((ret.getTime() - pickup.getTime()) / MS_PER_DAY));
};

const findOverlappingConfirmedBookings = async ({
  tenantId,
  vehicleId,
  pickupDate,
  returnDate,
  excludeBookingId = null,
}) => {
  const query = {
    tenantId,
    vehicleId,
    status: 'Confirmed',
    pickupDate: { $lt: returnDate },
    returnDate: { $gt: pickupDate },
  };

  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  return Booking.find(query).sort({ approvedAt: 1, _id: 1 }).lean();
};

const createBooking = async ({ tenantId, customerId, vehicleId, pickupDate, returnDate, notes, ipAddress }) => {
  const pickup = new Date(pickupDate);
  const ret = new Date(returnDate);
  const rentalDays = calculateRentalDays(pickup, ret);

  const settings = await TenantSettings.findOne({ tenantId }).lean();
  const minDays = settings?.minRentalDays || 1;
  const maxDays = settings?.maxRentalDays || 90;

  if (rentalDays < minDays || rentalDays > maxDays) {
    throw new AppError(
      `Rental duration must be between ${minDays} and ${maxDays} days`,
      400,
      'INVALID_RENTAL_DURATION'
    );
  }

  const vehicle = await Vehicle.findOne({ _id: vehicleId, tenantId, isActive: true });
  if (!vehicle) {
    throw new AppError('Vehicle not found in this tenant', 404, 'VEHICLE_NOT_FOUND');
  }

  if (!vehicle.isAvailable) {
    throw new AppError('Vehicle is currently unavailable for booking', 409, 'VEHICLE_UNAVAILABLE');
  }

  const conflicts = await findOverlappingConfirmedBookings({
    tenantId,
    vehicleId: vehicle._id,
    pickupDate: pickup,
    returnDate: ret,
  });

  if (conflicts.length > 0) {
    throw new AppError(
      'Vehicle is already booked for the selected date range',
      409,
      'BOOKING_CONFLICT'
    );
  }

  const dailyRate = vehicle.dailyPrice;
  const totalAmount = Number((rentalDays * dailyRate).toFixed(2));
  const bookingCode = generateCode('BK');

  const booking = await Booking.create({
    tenantId,
    bookingCode,
    customerId,
    vehicleId: vehicle._id,
    branchId: vehicle.branchId || null,
    pickupDate: pickup,
    returnDate: ret,
    rentalDays,
    dailyRate,
    totalAmount,
    status: 'Pending',
    notes: notes || '',
  });

  await recordAuditLog({
    tenantId,
    actorType: 'user',
    actorId: customerId,
    action: 'BOOKING_CREATED',
    resourceType: 'Booking',
    resourceId: booking._id,
    metadata: { bookingCode, vehicleId: vehicle._id, rentalDays, totalAmount },
    ipAddress,
  });

  return booking;
};

/**
 * Atomically approves a Pending booking using optimistic compare-and-set
 * followed by post-commit overlap verification to prevent race conditions.
 */
const approveBooking = async ({ tenantId, bookingId, actorId, ipAddress }) => {
  const existing = await Booking.findOne({ _id: bookingId, tenantId });
  if (!existing) {
    throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
  }

  if (existing.status !== 'Pending') {
    throw new AppError(
      `Only Pending bookings can be approved (current status: ${existing.status})`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const vehicle = await Vehicle.findOne({ _id: existing.vehicleId, tenantId, isActive: true });
  if (!vehicle || !vehicle.isAvailable) {
    throw new AppError('Vehicle is no longer available for approval', 409, 'VEHICLE_UNAVAILABLE');
  }

  const preConflicts = await findOverlappingConfirmedBookings({
    tenantId,
    vehicleId: existing.vehicleId,
    pickupDate: existing.pickupDate,
    returnDate: existing.returnDate,
    excludeBookingId: existing._id,
  });

  if (preConflicts.length > 0) {
    throw new AppError(
      'Cannot approve: overlapping confirmed booking exists for this vehicle',
      409,
      'BOOKING_CONFLICT'
    );
  }

  const approvedAt = new Date();
  const updated = await Booking.findOneAndUpdate(
    { _id: existing._id, tenantId, status: 'Pending' },
    {
      $set: {
        status: 'Confirmed',
        approvedBy: actorId,
        approvedAt,
      },
    },
    { new: true }
  );

  if (!updated) {
    throw new AppError('Booking status changed concurrently', 409, 'BOOKING_CONFLICT');
  }

  // Post-commit race check: if another concurrent approval slipped in, roll back the later one
  const postConflicts = await findOverlappingConfirmedBookings({
    tenantId,
    vehicleId: updated.vehicleId,
    pickupDate: updated.pickupDate,
    returnDate: updated.returnDate,
    excludeBookingId: updated._id,
  });

  if (postConflicts.length > 0) {
    const earliestWinner = postConflicts[0];
    if (earliestWinner._id.toString() < updated._id.toString()) {
      await Booking.updateOne(
        { _id: updated._id, tenantId },
        { $set: { status: 'Pending' }, $unset: { approvedBy: 1, approvedAt: 1 } }
      );
      throw new AppError(
        'Cannot approve: concurrent booking conflict detected',
        409,
        'BOOKING_CONFLICT'
      );
    }
  }

  await recordAuditLog({
    tenantId,
    actorType: 'user',
    actorId,
    action: 'BOOKING_CONFIRMED',
    resourceType: 'Booking',
    resourceId: updated._id,
    ipAddress,
  });

  return updated;
};

module.exports = {
  calculateRentalDays,
  createBooking,
  approveBooking,
};
