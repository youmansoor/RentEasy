const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const PLATFORM_ROLES = ['super_admin', 'platform_support'];

const platformUserSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    role: {
      type: String,
      enum: PLATFORM_ROLES,
      default: 'super_admin',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLoginAt: Date,
  },
  {
    timestamps: true,
  }
);

platformUserSchema.methods.comparePassword = async function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

const PlatformUser = mongoose.model('PlatformUser', platformUserSchema);
PlatformUser.ROLES = PLATFORM_ROLES;

module.exports = PlatformUser;
