const mongoose = require('mongoose');

const INVOICE_STATUSES = ['Pending', 'Paid', 'Overdue', 'Void'];

const platformInvoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subscription',
      required: true,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plan',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      uppercase: true,
      default: 'USD',
    },
    billingPeriodStart: Date,
    billingPeriodEnd: Date,
    status: {
      type: String,
      enum: INVOICE_STATUSES,
      default: 'Pending',
    },
    dueDate: {
      type: Date,
      required: true,
    },
    paidAt: Date,
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

platformInvoiceSchema.index({ tenantId: 1, createdAt: -1 });
platformInvoiceSchema.index({ status: 1, dueDate: 1 });

const PlatformInvoice = mongoose.model('PlatformInvoice', platformInvoiceSchema);
PlatformInvoice.STATUSES = INVOICE_STATUSES;

module.exports = PlatformInvoice;
