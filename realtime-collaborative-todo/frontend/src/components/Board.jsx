import { useState } from "react";
import { useSelector } from "react-redux";
import { useGetTasksQuery, useBulkMoveMutation } from "../api/todoApi";
import { useTasks } from "../hooks/useTasks";
import TaskCard from "./TaskCard";
import TaskForm from "./TaskForm";
import ErrorBoundary from "./ErrorBoundary";

const COLUMNS = [
  { key: "pending",     label: "To Do",       icon: "📋" },
  { key: "in_progress", label: "In Progress",  icon: "🔄" },
  { key: "done",        label: "Done",         icon: "✅" },
];

export default function Board({ board, onlineMembers }) {
  const boardId = board._id;
  const { data, isLoading, isError, refetch } = useGetTasksQuery({ boardId });
  const [bulkMove] = useBulkMoveMutation();
  const [showForm, setShowForm] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const user = useSelector((s) => s.auth.user);

  // Connect socket room + sync cache
  useTasks(boardId);

  const tasks = data?.tasks || [];

  const byStatus = (status) => tasks.filter((t) => t.status === status);

  const toggleSelect = (id) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const handleBulkMove = async (status) => {
    if (!selectedIds.length) return;
    await bulkMove({ boardId, taskIds: selectedIds, status });
    setSelectedIds([]);
  };

  if (isLoading)
    return (
      <div className="spinner-wrap">
        <div className="spinner" />
      </div>
    );

  if (isError)
    return (
      <div style={{ padding: 32 }}>
        <div className="alert alert-error">
          Failed to load tasks.{" "}
          <button className="text-link" onClick={refetch}>
            Retry
          </button>
        </div>
      </div>
    );

  return (
    <ErrorBoundary>
      <div className="board-page">
        {/* Board Header */}
        <div className="board-header">
          <div className="board-header-left">
            <h2>📋 {board.name}</h2>
            {board.description && (
              <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                {board.description}
              </span>
            )}
          </div>

          {/* Online presence indicators */}
          <div className="presence-list">
            {onlineMembers?.map((m) => (
              <div className="presence-dot" key={m.userId}>
                {m.name === user?.name ? "You" : m.name}
              </div>
            ))}
          </div>
        </div>

        {/* Toolbar */}
        <div className="board-toolbar">
          <button
            className="btn btn-primary"
            style={{ width: "auto" }}
            onClick={() => setShowForm((v) => !v)}
          >
            {showForm ? "✕ Cancel" : "➕ New Task"}
          </button>

          {selectedIds.length > 0 && (
            <>
              <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                {selectedIds.length} selected
              </span>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => handleBulkMove("pending")}
              >
                → To Do
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => handleBulkMove("in_progress")}
              >
                → In Progress
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => handleBulkMove("done")}
              >
                → Done
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setSelectedIds([])}
              >
                Clear
              </button>
            </>
          )}
        </div>

        {/* Task creation form */}
        {showForm && (
          <div style={{ padding: "0 28px" }}>
            <TaskForm boardId={boardId} onClose={() => setShowForm(false)} />
          </div>
        )}

        {/* Kanban columns */}
        <div className="board-columns">
          {COLUMNS.map(({ key, label, icon }) => {
            const colTasks = byStatus(key);
            return (
              <div className="column" key={key}>
                <div className="column-header">
                  <span className="column-title">
                    {icon} {label}
                    <span className="column-count">{colTasks.length}</span>
                  </span>
                </div>

                {colTasks.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">
                      {key === "pending" ? "📝" : key === "in_progress" ? "⚡" : "🎉"}
                    </div>
                    <p>No tasks here</p>
                  </div>
                ) : (
                  colTasks.map((task) => (
                    <div
                      key={task._id}
                      style={{ position: "relative" }}
                      onClick={(e) => {
                        if (e.ctrlKey || e.metaKey) {
                          e.preventDefault();
                          toggleSelect(task._id);
                        }
                      }}
                    >
                      {selectedIds.includes(task._id) && (
                        <div
                          style={{
                            position: "absolute",
                            inset: 0,
                            borderRadius: "var(--radius-sm)",
                            border: "2px solid var(--accent)",
                            zIndex: 1,
                            pointerEvents: "none",
                          }}
                        />
                      )}
                      <TaskCard task={task} boardId={boardId} />
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>

        <p style={{ textAlign: "center", fontSize: 12, color: "var(--text-muted)", paddingBottom: 16 }}>
          💡 Ctrl+Click tasks to multi-select, then bulk move
        </p>
      </div>
    </ErrorBoundary>
  );
}
