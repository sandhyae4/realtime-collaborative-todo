const authService = require("../services/authService");

const register = async (req, res, next) => {
  try {
    const result = await authService.register(req.validatedData);
    res.status(201).json({ success: true, ...result });
  } catch (err) { next(err); }
};

const verifyEmail = async (req, res) => {
  res.json({ success: true, message: "Email verification is disabled." });
};

const login = async (req, res, next) => {
  try {
    const result = await authService.login(req.validatedData);
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
};

const forgotPassword = async (req, res, next) => {
  try {
    const result = await authService.forgotPassword(req.validatedData.email);
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
};

const resetPassword = async (req, res, next) => {
  try {
    const result = await authService.resetPassword(req.validatedData.token, req.validatedData.password);
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
};

const getMe = (req, res) => res.json({ success: true, user: req.user });

module.exports = { register, verifyEmail, login, forgotPassword, resetPassword, getMe };