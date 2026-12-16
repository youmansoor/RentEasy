const mongoose = require('mongoose');

const PAYMENT_STATUSES = ['Unpaid', 'Pending', 'Paid', 'Refunded'];
const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Card Terminal', 'Mobile Wallet', 'Other'];

const rentalPaymentSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: [true, 'Tenant ID is required'],
      index: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'Booking ID is required'],
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Customer ID is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Payment amount is required'],
      min: 0,
    },
    currency: {
      type: String,
      uppercase: true,
      default: 'USD',
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'Cash',
    },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'Pending',
    },
    transactionReference: {
      type: String,
      trim: true,
      default: '',
    },
    paidAt: Date,
    refundedAt: Date,
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

rentalPaymentSchema.index({ tenantId: 1, bookingId: 1 });
rentalPaymentSchema.index({ tenantId: 1, customerId: 1, createdAt: -1 });
rentalPaymentSchema.index({ tenantId: 1, status: 1 });
rentalPaymentSchema.index({ tenantId: 1, transactionReference: 1 });

const RentalPayment = mongoose.model('RentalPayment', rentalPaymentSchema);
RentalPayment.STATUSES = PAYMENT_STATUSES;
RentalPayment.METHODS = PAYMENT_METHODS;

module.exports = RentalPayment;
