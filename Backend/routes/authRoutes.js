const express = require('express');
const validate = require('../middleware/validate');
const { authenticateUser } = require('../middleware/auth');
const authController = require('../controllers/authController');
const {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} = require('../validators/authValidator');

const router = express.Router();

router.post('/register', validate({ body: registerSchema }), authController.register);
router.post('/login', validate({ body: loginSchema }), authController.login);
router.post('/platform/login', validate({ body: loginSchema }), authController.platformLogin);

router.get('/me', authenticateUser, authController.getMe);
router.patch('/me', authenticateUser, validate({ body: updateProfileSchema }), authController.updateMe);
router.post(
  '/change-password',
  authenticateUser,
  validate({ body: changePasswordSchema }),
  authController.changePassword
);

module.exports = router;
