const jwt = require("jsonwebtoken");
const User = require("../models/User");
const env = require("../config/env");
const logger = require("../utils/logger");

// boardId -> Map<socketId, { userId, name, email }>
const boardPresence = new Map();

const initSocket = (io) => {
  // JWT auth for every socket connection
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(" ")[1];
      if (!token) return next(new Error("Authentication required"));
      const decoded = jwt.verify(token, env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("name email");
      if (!user) return next(new Error("User not found"));
      socket.user = user;
      next();
    } catch (err) {
      logger.warn({ msg: err.message }, "Socket auth failed");
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    logger.info({ socketId: socket.id, user: socket.user.name }, "Socket connected");

    // Join board room
    socket.on("board:join", ({ boardId }) => {
      if (!boardId) return;
      socket.join(`board:${boardId}`);

      if (!boardPresence.has(boardId)) boardPresence.set(boardId, new Map());
      boardPresence.get(boardId).set(socket.id, {
        userId: socket.user._id.toString(),
        name: socket.user.name,
        email: socket.user.email,
      });

      io.to(`board:${boardId}`).emit("presence:update", {
        boardId,
        members: getPresenceList(boardId),
      });

      logger.info({ boardId, user: socket.user.name }, "Joined board room");
    });

    // Leave board room
    socket.on("board:leave", ({ boardId }) => {
      leaveBoard(socket, boardId, io);
    });

    // Typing indicator
    socket.on("task:typing", ({ boardId, taskId }) => {
      socket.to(`board:${boardId}`).emit("task:typing", {
        user: { name: socket.user.name, id: socket.user._id },
        taskId,
      });
    });

    // Disconnect - clean up all rooms
    socket.on("disconnect", () => {
      for (const [boardId, members] of boardPresence.entries()) {
        if (members.has(socket.id)) {
          members.delete(socket.id);
          io.to(`board:${boardId}`).emit("presence:update", {
            boardId,
            members: getPresenceList(boardId),
          });
          if (members.size === 0) boardPresence.delete(boardId);
        }
      }
      logger.info({ socketId: socket.id }, "Socket disconnected");
    });
  });
};

const leaveBoard = (socket, boardId, io) => {
  socket.leave(`board:${boardId}`);
  const members = boardPresence.get(boardId);
  if (members) {
    members.delete(socket.id);
    io.to(`board:${boardId}`).emit("presence:update", {
      boardId,
      members: getPresenceList(boardId),
    });
    if (members.size === 0) boardPresence.delete(boardId);
  }
};

const getPresenceList = (boardId) => {
  const members = boardPresence.get(boardId);
  if (!members) return [];
  const seen = new Set();
  const result = [];
  for (const info of members.values()) {
    if (!seen.has(info.userId)) {
      seen.add(info.userId);
      result.push({ userId: info.userId, name: info.name, email: info.email });
    }
  }
  return result;
};

module.exports = { initSocket };
