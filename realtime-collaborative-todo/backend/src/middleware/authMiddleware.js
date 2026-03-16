const jwt = require("jsonwebtoken");
const User = require("../models/User");
const env = require("../config/env");
const logger = require("../utils/logger");

const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }
    if (!token) return res.status(401).json({ success: false, message: "Not authorized. Please log in." });

    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ success: false, message: "User not found" });

    req.user = user;
    next();
  } catch (err) {
    if (err.name === "JsonWebTokenError") return res.status(401).json({ success: false, message: "Invalid token" });
    if (err.name === "TokenExpiredError") return res.status(401).json({ success: false, message: "Token expired" });
    logger.error({ err }, "Auth middleware error");
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const generateToken = (userId) =>
  jwt.sign({ id: userId }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });

module.exports = { protect, generateToken };