const { z } = require('zod');
const { TenantMembership } = require('../models');

const addStaffSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128).optional(),
  phone: z.string().trim().max(30).optional().default(''),
  role: z.enum(['admin', 'staff']).default('staff'),
  permissions: z.array(z.string().trim()).optional().default([]),
});

const updateStaffSchema = z.object({
  role: z.enum(['admin', 'staff']).optional(),
  status: z.enum(TenantMembership.STATUSES).optional(),
  permissions: z.array(z.string().trim()).optional(),
});

const updateMembershipStatusSchema = z.object({
  status: z.enum(['Active', 'Suspended']),
});

module.exports = {
  addStaffSchema,
  updateStaffSchema,
  updateMembershipStatusSchema,
};
