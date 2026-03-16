import { useState } from "react";
import { useCreateTaskMutation } from "../api/todoApi";
import { v4 as uuidv4 } from "uuid";

export default function TaskForm({ boardId, onClose }) {
  const [form, setForm] = useState({ title: "", description: "", priority: "medium", dueDate: "" });
  const [createTask, { isLoading, error }] = useCreateTaskMutation();

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const payload = {
      boardId,
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      priority: form.priority,
      dueDate: form.dueDate || undefined,
      idempotencyKey: uuidv4(),
    };
    const res = await createTask(payload);
    if (!res.error) {
      setForm({ title: "", description: "", priority: "medium", dueDate: "" });
      onClose?.();
    }
  };

  return (
    <div className="task-form">
      <h3>➕ New Task</h3>
      {error && <div className="alert alert-error">{error.data?.message || "Failed to create task"}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Title *</label>
          <input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="What needs to be done?" required />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Optional details..." rows={2} style={{ resize:"vertical" }} />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Priority</label>
            <select value={form.priority} onChange={(e) => set("priority", e.target.value)}>
              <option value="low">🟢 Low</option>
              <option value="medium">🟡 Medium</option>
              <option value="high">🔴 High</option>
            </select>
          </div>
          <div className="form-group">
            <label>Due Date</label>
            <input type="date" value={form.dueDate} onChange={(e) => set("dueDate", e.target.value)} />
          </div>
        </div>
        <div style={{ display:"flex", gap:10 }}>
          <button type="submit" className="btn btn-primary" style={{ flex:1 }} disabled={isLoading}>
            {isLoading ? "Creating..." : "Create Task"}
          </button>
          {onClose && (
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          )}
        </div>
      </form>
    </div>
  );
}
