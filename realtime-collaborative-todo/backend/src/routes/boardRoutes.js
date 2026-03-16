const express = require("express");
const router = express.Router();
const boardController = require("../controllers/boardController");
const { protect } = require("../middleware/authMiddleware");
const { validate, createBoardSchema } = require("../validation/schemas");

router.use(protect);
router.get("/", boardController.getBoards);
router.post("/", validate(createBoardSchema), boardController.createBoard);
router.get("/:boardId", boardController.getBoard);
router.post("/:boardId/members", boardController.addMember);
router.delete("/:boardId", boardController.deleteBoard);

module.exports = router;
