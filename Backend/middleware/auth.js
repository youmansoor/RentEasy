const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyAccessToken } = require('../utils/jwt');
const { User, PlatformUser } = require('../models');

const extractBearerToken = (req) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
};

const authenticateUser = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new AppError('Authentication token is required', 401, 'AUTHENTICATION_REQUIRED');
  }

  const decoded = verifyAccessToken(token);
  if (decoded.actorType !== 'user' || !decoded.sub) {
    throw new AppError('Invalid user authentication token', 401, 'AUTHENTICATION_FAILED');
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    throw new AppError('User account is inactive or not found', 401, 'AUTHENTICATION_FAILED');
  }

  req.user = user;
  req.actorType = 'user';
  next();
});

const optionalAuthenticateUser = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) return next();

  try {
    const decoded = verifyAccessToken(token);
    if (decoded.actorType === 'user' && decoded.sub) {
      const user = await User.findById(decoded.sub);
      if (user && user.isActive) {
        req.user = user;
        req.actorType = 'user';
      }
    }
  } catch (_err) {
    // Ignore invalid optional token on public endpoints
  }
  next();
});

const authenticatePlatformUser = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new AppError('Platform authentication token is required', 401, 'AUTHENTICATION_REQUIRED');
  }

  const decoded = verifyAccessToken(token);
  if (decoded.actorType !== 'platform_user' || !decoded.sub) {
    throw new AppError('Platform admin privileges required', 403, 'PLATFORM_ACCESS_DENIED');
  }

  const platformUser = await PlatformUser.findById(decoded.sub);
  if (!platformUser || !platformUser.isActive) {
    throw new AppError('Platform account is inactive or not found', 401, 'AUTHENTICATION_FAILED');
  }

  req.platformUser = platformUser;
  req.actorType = 'platform_user';
  next();
});

const requirePlatformRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.platformUser) {
    return next(new AppError('Platform authentication required', 401, 'AUTHENTICATION_REQUIRED'));
  }
  if (allowedRoles.length > 0 && !allowedRoles.includes(req.platformUser.role)) {
    return next(new AppError('Insufficient platform permissions', 403, 'INSUFFICIENT_PERMISSIONS'));
  }
  return next();
};

module.exports = {
  authenticateUser,
  optionalAuthenticateUser,
  authenticatePlatformUser,
  requirePlatformRoles,
};
