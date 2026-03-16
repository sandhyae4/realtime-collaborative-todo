const rateLimit = require("express-rate-limit");

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 100,
  message: { success: false, message: "Too many requests. Try again in 15 minutes." },
  standardHeaders: true, legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 10,
  message: { success: false, message: "Too many auth attempts. Try again in 15 minutes." },
  standardHeaders: true, legacyHeaders: false,
});

const emailLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 5,
  message: { success: false, message: "Too many email requests. Try again in 1 hour." },
  standardHeaders: true, legacyHeaders: false,
});

module.exports = { apiLimiter, authLimiter, emailLimiter };
