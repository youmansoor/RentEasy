const { z } = require('zod');

const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

const createBookingSchema = z.object({
  vehicleId: objectIdString,
  pickupDate: z.string().datetime({ offset: true }).or(z.string().min(8)),
  returnDate: z.string().datetime({ offset: true }).or(z.string().min(8)),
  notes: z.string().trim().max(1000).optional().default(''),
});

const rejectBookingSchema = z.object({
  rejectionReason: z.string().trim().max(500).optional().default(''),
});

const cancelBookingSchema = z.object({
  cancellationReason: z.string().trim().max(500).optional().default(''),
});

module.exports = {
  createBookingSchema,
  rejectBookingSchema,
  cancelBookingSchema,
};
