const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,

  keyGenerator: (req) => {
    const ip = req.ip; 
    const email = req.body.email?.toLowerCase() || 'no-email';
    return `${ip}-${email}`;
  },
  message: {
    status: 'fail',
    message:
      'Too many registration attempts for this email/IP, please try again after 1 hour',
  },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,

  keyGenerator: (req) => {
    const ip = req.ip; 
    const email = req.body.email?.toLowerCase() || 'no-email';
    return `${ip}-${email}`;
  },
  message: {
    status: 'fail',
    message:
      'Too many login attempts for this email/IP, please try again after 15 minutes',
  },
});

module.exports = { registerLimiter, loginLimiter };
