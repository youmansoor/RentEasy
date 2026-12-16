const { z } = require('zod');
const { RentalPayment } = require('../models');

const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

const createPaymentSchema = z.object({
  bookingId: objectIdString,
  amount: z.number().min(0),
  currency: z.string().trim().toUpperCase().length(3).optional().default('USD'),
  paymentMethod: z.enum(RentalPayment.METHODS).optional().default('Cash'),
  status: z.enum(RentalPayment.STATUSES).optional(),
  transactionReference: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
});

const updatePaymentStatusSchema = z.object({
  status: z.enum(RentalPayment.STATUSES),
  transactionReference: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(1000).optional(),
});

module.exports = {
  createPaymentSchema,
  updatePaymentStatusSchema,
};
