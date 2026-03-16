const mongoose = require("mongoose");
const Task = require("../models/Task");
const Board = require("../models/Board");
const crypto = require("crypto");
const env = require("../config/env");
const logger = require("../utils/logger");

const isMember = async (boardId, userId) => {
  const board = await Board.findById(boardId);
  if (!board) throw Object.assign(new Error("Board not found"), { status: 404 });
  const member = board.members.some((m) => m.user.toString() === userId.toString());
  if (!member) throw Object.assign(new Error("Not a board member"), { status: 403 });
  return board;
};

const getTasks = async (boardId, userId, query) => {
  await isMember(boardId, userId);
  const filter = { board: boardId, status: { $ne: "archived" } };
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;

  return Task.find(filter)
    .populate("createdBy", "name email")
    .populate("assignedTo", "name email")
    .sort({ createdAt: -1 });
};

const createTask = async (boardId, data, userId) => {
  await isMember(boardId, userId);

  if (data.idempotencyKey) {
    const existing = await Task.findOne({ idempotencyKey: data.idempotencyKey })
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email");
    if (existing) return { task: existing, duplicate: true };
  }

  const task = await Task.create({
    ...data,
    board: boardId,
    createdBy: userId,
    assignedTo: data.assignedTo || null,
    dueDate: data.dueDate || null,
    idempotencyKey: data.idempotencyKey || undefined,
  });
  await task.populate("createdBy", "name email");
  await task.populate("assignedTo", "name email");
  return { task, duplicate: false };
};

const updateTask = async (boardId, taskId, data, userId) => {
  await isMember(boardId, userId);
  const task = await Task.findOne({ _id: taskId, board: boardId });
  if (!task) throw Object.assign(new Error("Task not found"), { status: 404 });

  const wasCompleted = task.status !== "done" && data.status === "done";
  Object.assign(task, data);
  await task.save();
  await task.populate("createdBy", "name email");
  await task.populate("assignedTo", "name email");

  // Fire outbound webhook on task completion
  if (wasCompleted && !task.webhookDelivered && env.WEBHOOK_URL) {
    fireWebhook(task, userId).catch((e) => logger.error({ e }, "Webhook failed"));
  }

  return task;
};

const deleteTask = async (boardId, taskId, userId) => {
  await isMember(boardId, userId);
  const task = await Task.findOneAndDelete({ _id: taskId, board: boardId });
  if (!task) throw Object.assign(new Error("Task not found"), { status: 404 });
  return task;
};

const bulkMove = async (boardId, taskIds, status, userId) => {
  await isMember(boardId, userId);
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const tasks = await Task.find({ _id: { $in: taskIds }, board: boardId, status: { $ne: "archived" } }).session(session);
    if (tasks.length !== taskIds.length) {
      await session.abortTransaction();
      throw Object.assign(new Error("Some tasks not found or archived"), { status: 400 });
    }
    await Task.updateMany(
      { _id: { $in: taskIds }, board: boardId },
      { $set: { status, lastActivityAt: new Date(), ...(status === "done" ? { completedAt: new Date() } : {}) } },
      { session }
    );
    await session.commitTransaction();
    return Task.find({ _id: { $in: taskIds } })
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email");
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

const fireWebhook = async (task, userId) => {
  const timestamp = Date.now();
  const payload = JSON.stringify({
    event: "task.completed",
    timestamp,
    data: { taskId: task._id, title: task.title, boardId: task.board, completedAt: task.completedAt },
  });
  const sig = crypto.createHmac("sha256", env.WEBHOOK_SECRET).update(`${timestamp}.${payload}`).digest("hex");

  const res = await fetch(env.WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-TodoBoard-Signature": `sha256=${sig}`, "X-TodoBoard-Timestamp": String(timestamp) },
    body: payload,
    signal: AbortSignal.timeout(5000),
  });

  if (res.ok) await Task.findByIdAndUpdate(task._id, { webhookDelivered: true });
};

module.exports = { getTasks, createTask, updateTask, deleteTask, bulkMove };
