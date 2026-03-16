const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { authLimiter, emailLimiter } = require("../middleware/rateLimiter");
const { validate, registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } = require("../validation/schemas");

router.post("/register", authLimiter, validate(registerSchema), authController.register);
router.get("/verify-email", authController.verifyEmail);
router.post("/resend-verification", emailLimiter, authController.verifyEmail);
router.post("/login", authLimiter, validate(loginSchema), authController.login);
router.post("/forgot-password", emailLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post("/reset-password", validate(resetPasswordSchema), authController.resetPassword);
router.get("/me", protect, authController.getMe);

module.exports = router;
