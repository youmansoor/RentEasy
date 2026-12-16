const mongoose = require('mongoose');

const BRANCH_STATUSES = ['Active', 'Inactive'];

const branchSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: [true, 'Tenant ID is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Branch name is required'],
      trim: true,
      maxlength: 120,
    },
    code: {
      type: String,
      uppercase: true,
      trim: true,
      default: '',
    },
    address: {
      street: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      country: { type: String, trim: true, default: '' },
      postalCode: { type: String, trim: true, default: '' },
    },
    contact: {
      phone: { type: String, trim: true, default: '' },
      email: { type: String, lowercase: true, trim: true, default: '' },
      managerName: { type: String, trim: true, default: '' },
    },
    status: {
      type: String,
      enum: BRANCH_STATUSES,
      default: 'Active',
    },
  },
  {
    timestamps: true,
  }
);

branchSchema.index({ tenantId: 1, name: 1 }, { unique: true });
branchSchema.index({ tenantId: 1, status: 1 });

const Branch = mongoose.model('Branch', branchSchema);
Branch.STATUSES = BRANCH_STATUSES;

module.exports = Branch;
