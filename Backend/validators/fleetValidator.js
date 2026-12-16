const { z } = require('zod');
const { Vehicle, Branch } = require('../models');

const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

const updateCategorySchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional(),
});

const createBranchSchema = z.object({
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().toUpperCase().max(20).optional().default(''),
  address: z
    .object({
      street: z.string().trim().max(200).optional().default(''),
      city: z.string().trim().max(100).optional().default(''),
      state: z.string().trim().max(100).optional().default(''),
      country: z.string().trim().max(100).optional().default(''),
      postalCode: z.string().trim().max(30).optional().default(''),
    })
    .optional()
    .default({}),
  contact: z
    .object({
      phone: z.string().trim().max(30).optional().default(''),
      email: z.string().trim().email().toLowerCase().optional().or(z.literal('')).default(''),
      managerName: z.string().trim().max(100).optional().default(''),
    })
    .optional()
    .default({}),
  status: z.enum(Branch.STATUSES).optional().default('Active'),
});

const updateBranchSchema = createBranchSchema.partial();

const createVehicleSchema = z.object({
  name: z.string().trim().min(2).max(120),
  brand: z.string().trim().min(1).max(80),
  model: z.string().trim().min(1).max(80),
  year: z.number().int().min(1900).max(2100).optional(),
  registrationNumber: z.string().trim().min(2).max(40).toUpperCase(),
  categoryId: objectIdString,
  branchId: objectIdString.nullable().optional(),
  description: z.string().trim().max(2000).optional().default(''),
  dailyPrice: z.number().min(0),
  fuelType: z.enum(Vehicle.FUEL_TYPES),
  transmission: z.enum(Vehicle.TRANSMISSIONS),
  seatingCapacity: z.number().int().min(1).max(50),
  isAvailable: z.boolean().optional().default(true),
});

const updateVehicleSchema = createVehicleSchema.partial();

const availabilitySchema = z.object({
  isAvailable: z.boolean(),
});

module.exports = {
  createCategorySchema,
  updateCategorySchema,
  createBranchSchema,
  updateBranchSchema,
  createVehicleSchema,
  updateVehicleSchema,
  availabilitySchema,
};
