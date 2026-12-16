const mongoose = require('mongoose');

const FUEL_TYPES = ['Petrol', 'Diesel', 'Electric', 'Hybrid', 'CNG', 'Other'];
const TRANSMISSIONS = ['Automatic', 'Manual'];

const vehicleImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    filename: { type: String, required: true },
    originalName: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    size: { type: Number, default: 0 },
  },
  { _id: true }
);

const vehicleSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: [true, 'Tenant ID is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Vehicle name is required'],
      trim: true,
      maxlength: 120,
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
      maxlength: 80,
    },
    model: {
      type: String,
      required: [true, 'Model is required'],
      trim: true,
      maxlength: 80,
    },
    year: {
      type: Number,
      min: 1900,
      max: 2100,
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      uppercase: true,
      trim: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      default: null,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    dailyPrice: {
      type: Number,
      required: [true, 'Daily rental price is required'],
      min: [0, 'Daily price cannot be negative'],
    },
    fuelType: {
      type: String,
      enum: FUEL_TYPES,
      required: [true, 'Fuel type is required'],
    },
    transmission: {
      type: String,
      enum: TRANSMISSIONS,
      required: [true, 'Transmission is required'],
    },
    seatingCapacity: {
      type: Number,
      required: [true, 'Seating capacity is required'],
      min: 1,
      max: 50,
    },
    images: {
      type: [vehicleImageSchema],
      default: [],
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

vehicleSchema.index({ tenantId: 1, registrationNumber: 1 }, { unique: true });
vehicleSchema.index({ tenantId: 1, categoryId: 1, isActive: 1, isAvailable: 1 });
vehicleSchema.index({ tenantId: 1, branchId: 1 });
vehicleSchema.index({ tenantId: 1, dailyPrice: 1 });
vehicleSchema.index({ tenantId: 1, name: 'text', brand: 'text', model: 'text' });

const Vehicle = mongoose.model('Vehicle', vehicleSchema);
Vehicle.FUEL_TYPES = FUEL_TYPES;
Vehicle.TRANSMISSIONS = TRANSMISSIONS;

module.exports = Vehicle;
