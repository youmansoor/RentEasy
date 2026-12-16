const { z } = require('zod');
const { Subscription, PlatformInvoice } = require('../models');

const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

const approveTenantSchema = z.object({
  planId: objectIdString.optional(),
  billingCycle: z.enum(Subscription.BILLING_CYCLES).optional().default('monthly'),
  trialDays: z.number().int().min(0).max(90).optional().default(14),
});

const reasonSchema = z.object({
  reason: z.string().trim().max(500).optional().default(''),
});

const createPlanSchema = z.object({
  name: z.string().trim().min(2).max(80),
  code: z.string().trim().toLowerCase().regex(/^[a-z0-9-_]+$/),
  description: z.string().trim().max(500).optional().default(''),
  monthlyPrice: z.number().min(0),
  annualPrice: z.number().min(0),
  currency: z.string().trim().toUpperCase().length(3).optional().default('USD'),
  limits: z.object({
    maxVehicles: z.number().int().min(1),
    maxStaff: z.number().int().min(1),
    maxBranches: z.number().int().min(1),
    features: z.array(z.string().trim()).optional().default([]),
  }),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(0),
});

const updatePlanSchema = createPlanSchema.partial();

const createSubscriptionSchema = z.object({
  tenantId: objectIdString,
  planId: objectIdString,
  status: z.enum(Subscription.STATUSES).optional().default('Active'),
  billingCycle: z.enum(Subscription.BILLING_CYCLES).optional().default('monthly'),
  periodDays: z.number().int().min(1).max(366).optional().default(30),
  autoRenew: z.boolean().optional().default(true),
});

const updateSubscriptionSchema = z.object({
  planId: objectIdString.optional(),
  status: z.enum(Subscription.STATUSES).optional(),
  billingCycle: z.enum(Subscription.BILLING_CYCLES).optional(),
  currentPeriodEnd: z.string().datetime({ offset: true }).optional(),
  autoRenew: z.boolean().optional(),
});

const createInvoiceSchema = z.object({
  tenantId: objectIdString,
  subscriptionId: objectIdString,
  amount: z.number().min(0),
  currency: z.string().trim().toUpperCase().length(3).optional().default('USD'),
  dueDate: z.string().datetime({ offset: true }),
  notes: z.string().trim().max(500).optional().default(''),
});

const updateInvoiceStatusSchema = z.object({
  status: z.enum(PlatformInvoice.STATUSES),
  notes: z.string().trim().max(500).optional(),
});

module.exports = {
  approveTenantSchema,
  reasonSchema,
  createPlanSchema,
  updatePlanSchema,
  createSubscriptionSchema,
  updateSubscriptionSchema,
  createInvoiceSchema,
  updateInvoiceStatusSchema,
};
