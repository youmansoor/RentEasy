const bcrypt = require('bcryptjs');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { User } = require('../models');
const authService = require('../services/authService');

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerCustomer({
    ...req.body,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registration successful',
    data: result,
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser({
    ...req.body,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Login successful',
    data: result,
  });
});

const platformLogin = asyncHandler(async (req, res) => {
  const result = await authService.loginPlatformUser({
    ...req.body,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Platform login successful',
    data: result,
  });
});

const getMe = asyncHandler(async (req, res) => {
  const memberships = await authService.getUserMemberships(req.user._id);
  return sendSuccess(res, {
    message: 'Profile retrieved',
    data: {
      user: authService.sanitizeUser(req.user),
      memberships,
    },
  });
});

const updateMe = asyncHandler(async (req, res) => {
  const allowedFields = ['fullName', 'phone', 'avatarUrl'];
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      req.user[field] = req.body[field];
    }
  }
  await req.user.save();

  return sendSuccess(res, {
    message: 'Profile updated',
    data: { user: authService.sanitizeUser(req.user) },
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw new AppError('Current password is incorrect', 400, 'INVALID_PASSWORD');
  }

  user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
  await user.save();

  return sendSuccess(res, {
    message: 'Password changed successfully',
  });
});

module.exports = {
  register,
  login,
  platformLogin,
  getMe,
  updateMe,
  changePassword,
};
