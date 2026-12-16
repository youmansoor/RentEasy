const mongoose = require('mongoose');

const planSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Plan name is required'],
      unique: true,
      trim: true,
    },
    code: {
      type: String,
      required: [true, 'Plan code is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    monthlyPrice: {
      type: Number,
      required: [true, 'Monthly price is required'],
      min: 0,
    },
    annualPrice: {
      type: Number,
      required: [true, 'Annual price is required'],
      min: 0,
    },
    currency: {
      type: String,
      uppercase: true,
      trim: true,
      default: 'USD',
    },
    limits: {
      maxVehicles: {
        type: Number,
        required: [true, 'maxVehicles is required'],
        min: 1,
      },
      maxStaff: {
        type: Number,
        required: [true, 'maxStaff is required'],
        min: 1,
      },
      maxBranches: {
        type: Number,
        required: [true, 'maxBranches is required'],
        min: 1,
      },
      features: {
        type: [String],
        default: [],
      },
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Plan = mongoose.model('Plan', planSchema);

module.exports = Plan;
