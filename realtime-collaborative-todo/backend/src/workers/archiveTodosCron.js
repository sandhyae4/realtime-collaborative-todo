const cron = require("node-cron");
const Task = require("../models/Task");
const logger = require("../utils/logger");

const startArchiveCron = (io) => {
  // Runs every day at 2:00 AM
  cron.schedule("0 2 * * *", async () => {
    logger.info("Running archive stale tasks cron job...");
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const staleTasks = await Task.find({
        status: { $in: ["pending", "in_progress"] },
        lastActivityAt: { $lt: thirtyDaysAgo },
      }).select("_id board title");

      if (staleTasks.length === 0) {
        logger.info("No stale tasks to archive");
        return;
      }

      const staleIds = staleTasks.map((t) => t._id);
      await Task.updateMany(
        { _id: { $in: staleIds } },
        { $set: { status: "archived", archivedAt: new Date() } }
      );

      logger.info({ count: staleTasks.length }, "Archived stale tasks");

      // Group by board and notify clients via socket
      if (io) {
        const byBoard = staleTasks.reduce((acc, task) => {
          const boardId = task.board.toString();
          if (!acc[boardId]) acc[boardId] = [];
          acc[boardId].push(task._id.toString());
          return acc;
        }, {});

        for (const [boardId, taskIds] of Object.entries(byBoard)) {
          io.to(`board:${boardId}`).emit("tasks:archived", { taskIds, reason: "inactive_30_days" });
        }
      }
    } catch (err) {
      logger.error({ err }, "Archive cron job error");
    }
  });

  logger.info("Archive cron scheduled - runs daily at 2:00 AM");
};

module.exports = { startArchiveCron };
