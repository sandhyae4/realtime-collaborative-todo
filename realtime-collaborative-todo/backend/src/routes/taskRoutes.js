const express = require("express");
const router = express.Router({ mergeParams: true });
const taskController = require("../controllers/taskController");
const { protect } = require("../middleware/authMiddleware");
const { validate, createTaskSchema, updateTaskSchema, bulkMoveSchema } = require("../validation/schemas");

router.use(protect);
router.get("/", taskController.getTasks);
router.post("/", validate(createTaskSchema), taskController.createTask);
router.post("/bulk-move", validate(bulkMoveSchema), taskController.bulkMove);
router.put("/:taskId", validate(updateTaskSchema), taskController.updateTask);
router.delete("/:taskId", taskController.deleteTask);

module.exports = router;
