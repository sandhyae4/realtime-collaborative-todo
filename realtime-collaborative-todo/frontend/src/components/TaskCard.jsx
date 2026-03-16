import { useState } from "react";
import { useUpdateTaskMutation, useDeleteTaskMutation } from "../api/todoApi";

const PRIORITY_LABELS = { low: "🟢 Low", medium: "🟡 Medium", high: "🔴 High" };
const STATUS_OPTIONS = ["pending", "in_progress", "done"];

export default function TaskCard({ task, boardId }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    title: task.title,
    description: task.description || "",
    priority: task.priority,
    status: task.status,
    dueDate: task.dueDate ? task.dueDate.split("T")[0] : "",
  });

  const [updateTask, { isLoading: updating }] = useUpdateTaskMutation();
  const [deleteTask, { isLoading: deleting }] = useDeleteTaskMutation();

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleStatusChange = async (e) => {
    await updateTask({ boardId, taskId: task._id, status: e.target.value });
  };

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (window.confirm("Delete this task?")) {
      await deleteTask({ boardId, taskId: task._id });
    }
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    const res = await updateTask({
      boardId,
      taskId: task._id,
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      priority: form.priority,
      status: form.status,
      dueDate: form.dueDate || null,
    });
    if (!res.error) setEditing(false);
  };

  // ── Edit Mode ─────────────────────────────────────────────────────
  if (editing) {
    return (
      <div className="task-card" style={{ border: "2px solid var(--accent)" }}>
        <form onSubmit={handleEditSave}>
          <div className="form-group" style={{ marginBottom: 10 }}>
            <label style={{ fontSize: 11 }}>TITLE</label>
            <input
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              required
              autoFocus
              style={{ padding: "7px 10px", fontSize: 14 }}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 10 }}>
            <label style={{ fontSize: 11 }}>DESCRIPTION</label>
            <textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={2}
              style={{ padding: "7px 10px", fontSize: 13, resize: "vertical",
                width: "100%", border: "1.5px solid var(--sky-mid)",
                borderRadius: "var(--radius-sm)", background: "var(--sky)",
                outline: "none", fontFamily: "inherit" }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ fontSize: 11 }}>PRIORITY</label>
              <select value={form.priority} onChange={(e) => set("priority", e.target.value)}
                style={{ padding: "7px 10px", fontSize: 13 }}>
                <option value="low">🟢 Low</option>
                <option value="medium">🟡 Medium</option>
                <option value="high">🔴 High</option>
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ fontSize: 11 }}>STATUS</label>
              <select value={form.status} onChange={(e) => set("status", e.target.value)}
                style={{ padding: "7px 10px", fontSize: 13 }}>
                <option value="pending">📋 Pending</option>
                <option value="in_progress">🔄 In Progress</option>
                <option value="done">✅ Done</option>
              </select>
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 11 }}>DUE DATE</label>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => set("dueDate", e.target.value)}
              style={{ padding: "7px 10px", fontSize: 13 }}
            />
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="submit"
              disabled={updating}
              style={{
                flex: 1, padding: "8px", background: "var(--accent)",
                color: "white", border: "none", borderRadius: "var(--radius-sm)",
                fontWeight: 600, cursor: "pointer", fontSize: 13,
              }}
            >
              {updating ? "Saving..." : "💾 Save"}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setForm({
                  title: task.title,
                  description: task.description || "",
                  priority: task.priority,
                  status: task.status,
                  dueDate: task.dueDate ? task.dueDate.split("T")[0] : "",
                });
              }}
              style={{
                padding: "8px 14px", background: "var(--sky-mid)",
                color: "var(--accent-dark)", border: "none",
                borderRadius: "var(--radius-sm)", fontWeight: 600,
                cursor: "pointer", fontSize: 13,
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ── View Mode ─────────────────────────────────────────────────────
  return (
    <div className="task-card">
      <div className="task-card-header">
        <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
          <div className={`priority-dot priority-${task.priority}`} />
          <span className="task-title">{task.title}</span>
        </div>
        <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
          {/* Edit button */}
          <button
            onClick={() => setEditing(true)}
            title="Edit task"
            style={{
              background: "var(--sky)", border: "1px solid var(--sky-mid)",
              borderRadius: 6, padding: "2px 7px", cursor: "pointer",
              fontSize: 13, color: "var(--accent)",
            }}
          >
            ✏️
          </button>
          {/* Delete button */}
          <button
            onClick={handleDelete}
            disabled={deleting}
            title="Delete task"
            style={{
              background: "none", border: "none",
              color: "var(--danger)", cursor: "pointer",
              fontSize: 15, padding: "2px 4px",
            }}
          >
            ✕
          </button>
        </div>
      </div>

      {task.description && (
        <p className="task-description">{task.description}</p>
      )}

      <div className="task-meta">
        <span className={`badge badge-${task.priority === "high" ? "danger" : task.priority === "medium" ? "warning" : "success"}`}>
          {PRIORITY_LABELS[task.priority]}
        </span>
        {task.createdBy && (
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            👤 {task.createdBy.name}
          </span>
        )}
      </div>

      <div className="task-actions">
        <select value={task.status} onChange={handleStatusChange} disabled={updating}>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace("_", " ")}</option>
          ))}
        </select>
        {task.dueDate && (
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            📅 {new Date(task.dueDate).toLocaleDateString()}
          </span>
        )}
      </div>
    </div>
  );
}