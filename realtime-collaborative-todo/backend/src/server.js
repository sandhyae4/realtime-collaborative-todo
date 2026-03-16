require("./config/env"); // load .env first
const http = require("http");
const { Server } = require("socket.io");

const app = require("./app");
const connectDB = require("./config/db");
const env = require("./config/env");
const logger = require("./utils/logger");
const { initSocket } = require("./sockets/todoSocket");
const { startArchiveCron } = require("./workers/archiveTodosCron");

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: env.CLIENT_URL, methods: ["GET", "POST"], credentials: true },
});

app.set("io", io);

const start = async () => {
  await connectDB();
  initSocket(io);
  startArchiveCron(io);

  server.listen(env.PORT, () => {
    logger.info(`Server running on http://localhost:${env.PORT}`);
    logger.info(`Health check: http://localhost:${env.PORT}/health`);
  });
};

start().catch((err) => {
  logger.error({ err }, "Startup failed");
  process.exit(1);
});

process.on("SIGTERM", () => server.close(() => process.exit(0)));
process.on("SIGINT", () => server.close(() => process.exit(0)));
