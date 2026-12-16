import { z } from 'zod';
import { FUEL_TYPES, TRANSMISSIONS, PAYMENT_METHODS } from '../constants/enums';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerCustomerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  tenantSlug: z.string().trim().toLowerCase().optional().or(z.literal('')),
});

export const registerTenantSchema = z.object({
  businessName: z.string().trim().min(2, 'Business name must be at least 2 characters').max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]*$/, 'Slug may only contain lowercase letters, numbers, and hyphens')
    .optional()
    .or(z.literal('')),
  businessEmail: z.string().trim().email('Enter a valid business email'),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  address: z.string().trim().max(250).optional().or(z.literal('')),
  city: z.string().trim().max(100).optional().or(z.literal('')),
  country: z.string().trim().max(100).optional().or(z.literal('')),
  description: z.string().trim().max(1000).optional().or(z.literal('')),
  ownerFullName: z.string().trim().min(2, 'Owner name must be at least 2 characters').max(100),
  ownerEmail: z.string().trim().email('Enter a valid owner email'),
  ownerPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
  ownerPhone: z.string().trim().max(30).optional().or(z.literal('')),
});

export const vehicleSchema = z.object({
  name: z.string().trim().min(2, 'Vehicle name is required').max(120),
  brand: z.string().trim().min(1, 'Brand is required').max(80),
  model: z.string().trim().min(1, 'Model is required').max(80),
  year: z.coerce.number().int().min(1900).max(2100).optional().or(z.literal('')),
  registrationNumber: z.string().trim().min(2, 'Registration number is required').max(40),
  categoryId: z.string().min(1, 'Category is required'),
  branchId: z.string().optional().nullable(),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  dailyPrice: z.coerce.number().min(0, 'Daily price must be 0 or greater'),
  fuelType: z.enum(FUEL_TYPES),
  transmission: z.enum(TRANSMISSIONS),
  seatingCapacity: z.coerce.number().int().min(1).max(50),
  isAvailable: z.boolean().optional().default(true),
});

export const bookingSchema = z
  .object({
    pickupDate: z.string().min(1, 'Pickup date is required'),
    returnDate: z.string().min(1, 'Return date is required'),
    notes: z.string().trim().max(1000).optional().or(z.literal('')),
  })
  .refine((data) => new Date(data.returnDate) > new Date(data.pickupDate), {
    message: 'Return date must be after pickup date',
    path: ['returnDate'],
  });

export const paymentRecordSchema = z.object({
  amount: z.coerce.number().min(0, 'Amount must be 0 or greater'),
  currency: z.string().trim().length(3).optional().default('USD'),
  paymentMethod: z.enum(PAYMENT_METHODS),
  transactionReference: z.string().trim().max(120).optional().or(z.literal('')),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().or(z.literal('')),
});
