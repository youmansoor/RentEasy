const mongoose = require('mongoose');

const MEMBERSHIP_ROLES = ['owner', 'admin', 'staff', 'customer'];
const MEMBERSHIP_STATUSES = ['Active', 'Suspended', 'Invited'];

const tenantMembershipSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: [true, 'Tenant ID is required'],
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    role: {
      type: String,
      enum: MEMBERSHIP_ROLES,
      required: [true, 'Membership role is required'],
    },
    status: {
      type: String,
      enum: MEMBERSHIP_STATUSES,
      default: 'Active',
    },
    permissions: {
      type: [String],
      default: [],
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

tenantMembershipSchema.index({ tenantId: 1, userId: 1 }, { unique: true });
tenantMembershipSchema.index({ userId: 1, status: 1 });
tenantMembershipSchema.index({ tenantId: 1, role: 1, status: 1 });

const TenantMembership = mongoose.model('TenantMembership', tenantMembershipSchema);
TenantMembership.ROLES = MEMBERSHIP_ROLES;
TenantMembership.STATUSES = MEMBERSHIP_STATUSES;

module.exports = TenantMembership;
