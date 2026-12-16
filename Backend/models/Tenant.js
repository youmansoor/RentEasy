const mongoose = require('mongoose');

const TENANT_STATUSES = ['Pending', 'Active', 'Suspended', 'Rejected', 'Closed'];

const tenantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
      minlength: [2, 'Business name must be at least 2 characters'],
      maxlength: [120, 'Business name cannot exceed 120 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Tenant slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens'],
    },
    businessCode: {
      type: String,
      required: [true, 'Business code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    ownerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner account is required'],
      index: true,
    },
    email: {
      type: String,
      required: [true, 'Business email is required'],
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      trim: true,
      default: '',
    },
    country: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    logoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    customDomain: {
      type: String,
      lowercase: true,
      trim: true,
      default: undefined,
    },
    status: {
      type: String,
      enum: TENANT_STATUSES,
      default: 'Pending',
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    suspensionReason: {
      type: String,
      trim: true,
      default: '',
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PlatformUser',
    },
    approvedAt: Date,
    suspendedAt: Date,
    closedAt: Date,
  },
  {
    timestamps: true,
  }
);

tenantSchema.index({ customDomain: 1 }, { unique: true, sparse: true });
tenantSchema.index({ status: 1, createdAt: -1 });

const Tenant = mongoose.model('Tenant', tenantSchema);
Tenant.STATUSES = TENANT_STATUSES;

module.exports = Tenant;
