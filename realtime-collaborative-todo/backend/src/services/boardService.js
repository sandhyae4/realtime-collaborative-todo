const Board = require("../models/Board");
const User = require("../models/User");

const getBoards = (userId) =>
  Board.find({ "members.user": userId })
    .populate("owner", "name email")
    .populate("members.user", "name email")
    .sort({ updatedAt: -1 });

const createBoard = async ({ name, description }, userId) => {
  const board = await Board.create({
    name, description, owner: userId,
    members: [{ user: userId, role: "owner" }],
  });
  await User.findByIdAndUpdate(userId, { $push: { boards: board._id } });
  await board.populate("owner", "name email");
  await board.populate("members.user", "name email");
  return board;
};

const getBoard = async (boardId, userId) => {
  const board = await Board.findById(boardId)
    .populate("owner", "name email")
    .populate("members.user", "name email");
  if (!board) throw Object.assign(new Error("Board not found"), { status: 404 });
  const isMember = board.members.some((m) => m.user._id.toString() === userId.toString());
  if (!isMember) throw Object.assign(new Error("Not a board member"), { status: 403 });
  return board;
};

const addMember = async (boardId, email, role, requesterId) => {
  const board = await Board.findById(boardId);
  if (!board) throw Object.assign(new Error("Board not found"), { status: 404 });
  if (board.owner.toString() !== requesterId.toString())
    throw Object.assign(new Error("Only owner can add members"), { status: 403 });

  const user = await User.findOne({ email });
  if (!user) throw Object.assign(new Error("User not found"), { status: 404 });

  const alreadyMember = board.members.some((m) => m.user.toString() === user._id.toString());
  if (alreadyMember) throw Object.assign(new Error("Already a member"), { status: 409 });

  board.members.push({ user: user._id, role: role || "editor" });
  await board.save();
  await User.findByIdAndUpdate(user._id, { $push: { boards: board._id } });
  await board.populate("members.user", "name email");
  return board;
};

const deleteBoard = async (boardId, userId) => {
  const board = await Board.findById(boardId);
  if (!board) throw Object.assign(new Error("Board not found"), { status: 404 });
  if (board.owner.toString() !== userId.toString())
    throw Object.assign(new Error("Only owner can delete board"), { status: 403 });

  const memberIds = board.members.map((m) => m.user);
  await User.updateMany({ _id: { $in: memberIds } }, { $pull: { boards: boardId } });
  await Board.findByIdAndDelete(boardId);
};

module.exports = { getBoards, createBoard, getBoard, addMember, deleteBoard };
