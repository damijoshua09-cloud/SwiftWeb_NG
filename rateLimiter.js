const rateLimit = require("express-rate-limit");

/**
 * Contact form: max 5 submissions per 15 minutes per IP.
 * Generous enough for a real visitor, tight enough to stop bots
 * hammering the endpoint.
 */
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many messages sent from this device. Please try again in a while.",
  },
});

/**
 * Admin login: max 10 attempts per 15 minutes per IP, to slow down
 * password-guessing / brute-force attempts.
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again in a while.",
  },
});

module.exports = { contactLimiter, loginLimiter };
