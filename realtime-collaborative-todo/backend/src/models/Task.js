const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, trim: true, maxlength: 1000 },
  status: { type: String, enum: ["pending", "in_progress", "done", "archived"], default: "pending" },
  priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
  board: { type: mongoose.Schema.Types.ObjectId, ref: "Board", required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  dueDate: { type: Date, default: null },
  completedAt: { type: Date, default: null },
  archivedAt: { type: Date, default: null },
  lastActivityAt: { type: Date, default: Date.now },
  idempotencyKey: { type: String },
  webhookDelivered: { type: Boolean, default: false },
}, { timestamps: true });

taskSchema.pre("save", function (next) {
  if (this.isModified() && !this.isNew) this.lastActivityAt = new Date();
  if (this.isModified("status") && this.status === "done") this.completedAt = new Date();
  next();
});

taskSchema.index({ board: 1, status: 1 });
taskSchema.index({ lastActivityAt: 1 });
taskSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("Task", taskSchema);
