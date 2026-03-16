const crypto = require("crypto");
const User = require("../models/User");
const { generateToken } = require("../middleware/authMiddleware");
const logger = require("../utils/logger");

const register = async ({ name, email, password }) => {
  const existing = await User.findOne({ email });
  if (existing) throw Object.assign(new Error("Email already registered"), { status: 409 });

  const user = new User({ name, email, password, isVerified: true });
  await user.save();

  const token = generateToken(user._id);
  return {
    message: "Account created successfully!",
    token,
    user: { id: user._id, name: user.name, email: user.email },
  };
};

const login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password)))
    throw Object.assign(new Error("Invalid email or password"), { status: 401 });

  return { token: generateToken(user._id), user: { id: user._id, name: user.name, email: user.email } };
};

const forgotPassword = async (email) => {
  const user = await User.findOne({ email });
  if (!user) return { message: "If that email exists, a reset link was sent." };

  const token = user.generatePasswordResetToken();
  await user.save();
  logger.info({ resetToken: token }, "Password reset token generated (email disabled)");
  return { message: "If that email exists, a reset link was sent." };
};

const resetPassword = async (token, password) => {
  const hashed = crypto.createHash("sha256").update(token).digest("hex");
  const user = await User.findOne({
    passwordResetToken: hashed,
    passwordResetExpires: { $gt: Date.now() },
  }).select("+passwordResetToken +passwordResetExpires");

  if (!user) throw Object.assign(new Error("Invalid or expired token"), { status: 400 });
  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();
  return { message: "Password reset successfully" };
};

module.exports = { register, login, forgotPassword, resetPassword };