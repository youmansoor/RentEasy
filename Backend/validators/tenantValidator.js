const { z } = require('zod');

const registerTenantSchema = z.object({
  businessName: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens')
    .optional(),
  businessEmail: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().max(30).optional().default(''),
  address: z.string().trim().max(250).optional().default(''),
  city: z.string().trim().max(100).optional().default(''),
  country: z.string().trim().max(100).optional().default(''),
  description: z.string().trim().max(1000).optional().default(''),
  owner: z.object({
    fullName: z.string().trim().min(2).max(100),
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(8).max(128),
    phone: z.string().trim().max(30).optional().default(''),
  }),
});

const updateTenantProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().toLowerCase().optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(250).optional(),
  city: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
  description: z.string().trim().max(1000).optional(),
  logoUrl: z.string().trim().max(500).optional(),
  customDomain: z.string().trim().toLowerCase().max(255).optional(),
});

const updateTenantSettingsSchema = z.object({
  currency: z.string().trim().toUpperCase().length(3).optional(),
  timezone: z.string().trim().min(2).max(80).optional(),
  taxRatePercent: z.number().min(0).max(100).optional(),
  minRentalDays: z.number().int().min(1).optional(),
  maxRentalDays: z.number().int().min(1).optional(),
  requireBookingApproval: z.boolean().optional(),
  allowSameDayBooking: z.boolean().optional(),
  bookingTerms: z.string().trim().max(5000).optional(),
});

module.exports = {
  registerTenantSchema,
  updateTenantProfileSchema,
  updateTenantSettingsSchema,
};
