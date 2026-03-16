const express = require("express");
const cors = require("cors");
const pinoHttp = require("pino-http");
const crypto = require("crypto");
const mongoose = require("mongoose");

const logger = require("./utils/logger");
const env = require("./config/env");
const { apiLimiter } = require("./middleware/rateLimiter");
const errorHandler = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const boardRoutes = require("./routes/boardRoutes");
const taskRoutes = require("./routes/taskRoutes");

const app = express();

// CORS
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));

// Body parser
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true }));

// Pino request-ID logging on ALL routes
app.use(
  pinoHttp({
    logger,
    genReqId: (req) => req.headers["x-request-id"] || crypto.randomUUID(),
    customLogLevel: (req, res, err) => {
      if (res.statusCode >= 500 || err) return "error";
      if (res.statusCode >= 400) return "warn";
      return "info";
    },
    serializers: {
      req: (req) => ({ id: req.id, method: req.method, url: req.url }),
    },
  })
);

// Rate limit all /api routes
app.use("/api", apiLimiter);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/boards", boardRoutes);
app.use("/api/boards/:boardId/tasks", taskRoutes);

// Health check — DB ping + uptime
app.get("/health", async (req, res) => {
  let dbStatus = "connected";
  let dbLatencyMs = null;
  try {
    const t = Date.now();
    await mongoose.connection.db.admin().ping();
    dbLatencyMs = Date.now() - t;
  } catch {
    dbStatus = "disconnected";
  }
  res.status(dbStatus === "connected" ? 200 : 503).json({
    status: dbStatus === "connected" ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    uptime: { seconds: Math.floor(process.uptime()) },
    database: { status: dbStatus, latencyMs: dbLatencyMs },
    memory: { heapUsed: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)} MB` },
  });
});

// 404
app.use((req, res) => res.status(404).json({ success: false, message: "Route not found" }));

// Global error handler
app.use(errorHandler);

module.exports = app;
