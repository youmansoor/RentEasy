const mongoose = require('mongoose');

const SUBSCRIPTION_STATUSES = ['Trial', 'Active', 'Past Due', 'Suspended', 'Cancelled', 'Expired'];
const BILLING_CYCLES = ['monthly', 'annual'];

const subscriptionSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: [true, 'Tenant ID is required'],
      unique: true,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plan',
      required: [true, 'Plan ID is required'],
      index: true,
    },
    status: {
      type: String,
      enum: SUBSCRIPTION_STATUSES,
      default: 'Trial',
      index: true,
    },
    billingCycle: {
      type: String,
      enum: BILLING_CYCLES,
      default: 'monthly',
    },
    startDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    currentPeriodStart: {
      type: Date,
      required: true,
      default: Date.now,
    },
    currentPeriodEnd: {
      type: Date,
      required: true,
    },
    trialEndsAt: Date,
    cancelledAt: Date,
    autoRenew: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Subscription = mongoose.model('Subscription', subscriptionSchema);
Subscription.STATUSES = SUBSCRIPTION_STATUSES;
Subscription.BILLING_CYCLES = BILLING_CYCLES;

module.exports = Subscription;
