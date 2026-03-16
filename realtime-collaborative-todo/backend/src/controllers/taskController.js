const taskService = require("../services/taskService");

const getTasks = async (req, res, next) => {
  try {
    const tasks = await taskService.getTasks(req.params.boardId, req.user._id, req.query);
    res.json({ success: true, tasks });
  } catch (err) { next(err); }
};

const createTask = async (req, res, next) => {
  try {
    const { task, duplicate } = await taskService.createTask(req.params.boardId, req.validatedData, req.user._id);
    const io = req.app.get("io");
    if (!duplicate) io.to(`board:${req.params.boardId}`).emit("task:created", { task });
    res.status(duplicate ? 200 : 201).json({ success: true, task, duplicate });
  } catch (err) { next(err); }
};

const updateTask = async (req, res, next) => {
  try {
    const task = await taskService.updateTask(req.params.boardId, req.params.taskId, req.validatedData, req.user._id);
    const io = req.app.get("io");
    io.to(`board:${req.params.boardId}`).emit("task:updated", { task });
    res.json({ success: true, task });
  } catch (err) { next(err); }
};

const deleteTask = async (req, res, next) => {
  try {
    await taskService.deleteTask(req.params.boardId, req.params.taskId, req.user._id);
    const io = req.app.get("io");
    io.to(`board:${req.params.boardId}`).emit("task:deleted", { taskId: req.params.taskId });
    res.json({ success: true, message: "Task deleted" });
  } catch (err) { next(err); }
};

const bulkMove = async (req, res, next) => {
  try {
    const tasks = await taskService.bulkMove(req.params.boardId, req.validatedData.taskIds, req.validatedData.status, req.user._id);
    const io = req.app.get("io");
    io.to(`board:${req.params.boardId}`).emit("tasks:bulk-moved", { tasks, status: req.validatedData.status });
    res.json({ success: true, tasks });
  } catch (err) { next(err); }
};

module.exports = { getTasks, createTask, updateTask, deleteTask, bulkMove };
