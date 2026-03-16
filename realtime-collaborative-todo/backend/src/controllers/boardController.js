const boardService = require("../services/boardService");

const getBoards = async (req, res, next) => {
  try {
    const boards = await boardService.getBoards(req.user._id);
    res.json({ success: true, boards });
  } catch (err) { next(err); }
};

const createBoard = async (req, res, next) => {
  try {
    const board = await boardService.createBoard(req.validatedData, req.user._id);
    res.status(201).json({ success: true, board });
  } catch (err) { next(err); }
};

const getBoard = async (req, res, next) => {
  try {
    const board = await boardService.getBoard(req.params.boardId, req.user._id);
    res.json({ success: true, board });
  } catch (err) { next(err); }
};

const addMember = async (req, res, next) => {
  try {
    const board = await boardService.addMember(req.params.boardId, req.body.email, req.body.role, req.user._id);
    res.json({ success: true, board });
  } catch (err) { next(err); }
};

const deleteBoard = async (req, res, next) => {
  try {
    await boardService.deleteBoard(req.params.boardId, req.user._id);
    res.json({ success: true, message: "Board deleted" });
  } catch (err) { next(err); }
};

module.exports = { getBoards, createBoard, getBoard, addMember, deleteBoard };
