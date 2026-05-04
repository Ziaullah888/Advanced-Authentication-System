const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { body } = require('express-validator');
const rateLimiter = require('../middlewares/rateLimit.middleware');
const { authenticate } = require('../middlewares/authenticate.middleware');

// Registration
router.post(
  '/register',
  rateLimiter.registerLimiter,
  body('username')
    .notEmpty()
    .isLength({ min: 3, max: 15 })
    .withMessage('Username must be between 3 and 15 characters'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  userController.registerUser
);

// Login
router.post(
  '/login',
  rateLimiter.loginLimiter,
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
  userController.loginUser
);

// get-me
router.get('/me', authenticate, userController.getMe);

// generate refresh token
router.post('/refresh-token', userController.refreshTokenHandler);

// logout
router.get('/logout', userController.logout);

// logout All
router.get('/logout-all', userController.logoutAllSessions);

// verify email
router.post('/verify-email', userController.verifyEmail);

module.exports = router;
