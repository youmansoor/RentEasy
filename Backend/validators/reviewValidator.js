const { z } = require('zod');
const { Review } = require('../models');

const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

const createReviewSchema = z.object({
  bookingId: objectIdString,
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().default(''),
});

const updateReviewSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  comment: z.string().trim().max(1000).optional(),
});

const moderateReviewSchema = z.object({
  status: z.enum(Review.STATUSES),
  moderationNotes: z.string().trim().max(500).optional().default(''),
});

module.exports = {
  createReviewSchema,
  updateReviewSchema,
  moderateReviewSchema,
};
