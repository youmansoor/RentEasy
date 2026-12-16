const mongoose = require('mongoose');

const tenantSettingsSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: [true, 'Tenant ID is required'],
      unique: true,
    },
    currency: {
      type: String,
      uppercase: true,
      trim: true,
      default: 'USD',
    },
    timezone: {
      type: String,
      trim: true,
      default: 'UTC',
    },
    taxRatePercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    minRentalDays: {
      type: Number,
      default: 1,
      min: 1,
    },
    maxRentalDays: {
      type: Number,
      default: 90,
      min: 1,
    },
    requireBookingApproval: {
      type: Boolean,
      default: true,
    },
    allowSameDayBooking: {
      type: Boolean,
      default: true,
    },
    bookingTerms: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

const TenantSettings = mongoose.model('TenantSettings', tenantSettingsSchema);

module.exports = TenantSettings;
