import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useGetBoardsQuery, useCreateBoardMutation, useDeleteBoardMutation } from "../api/todoApi";
import { logout } from "../store";
import { disconnectSocket } from "../sockets/socket";
import "../styles/main.css";

function CreateBoardModal({ onClose }) {
  const [createBoard, { isLoading }] = useCreateBoardMutation();
  const [form, setForm] = useState({ name: "", description: "" });
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const res = await createBoard(form);
    if (res.error) setError(res.error.data?.message || "Failed to create board");
    else onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Create New Board</h3>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Board Name</label>
            <input
              autoFocus
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Sprint 12, Marketing Q2..."
              required
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Optional board description"
              rows={2}
              style={{ resize: "vertical" }}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" style={{ width: "auto" }} disabled={isLoading}>
              {isLoading ? "Creating..." : "Create Board"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EditBoardModal({ board, onClose }) {
  const token = useSelector((s) => s.auth.token);
  const { refetch } = useGetBoardsQuery();
  const [form, setForm] = useState({ name: board.name, description: board.description || "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) { setError("Board name is required"); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/boards/" + board._id, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ name: form.name.trim(), description: form.description.trim() }),
      });
      const data = await res.json();
      if (!data.success) setError(data.message || "Failed to update board");
      else { refetch(); onClose(); }
    } catch {
      setError("Something went wrong");
    }
    setLoading(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Edit Board</h3>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Board Name</label>
            <input
              autoFocus
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Board name"
              required
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Optional description"
              rows={2}
              style={{ resize: "vertical" }}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" style={{ width: "auto" }} disabled={loading}>
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function InviteMemberModal({ board, onClose }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const token = useSelector((s) => s.auth.token);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setStatus("");
    try {
      const res = await fetch("/api/boards/" + board._id + "/members", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!data.success) setError(data.message);
      else { setStatus("Member added successfully!"); setEmail(""); }
    } catch {
      setError("Failed to add member");
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Invite Member to {board.name}</h3>
        {error && <div className="alert alert-error">{error}</div>}
        {status && <div className="alert alert-success">{status}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Member Email</label>
            <input
              type="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="colleague@company.com"
              required
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
            <button type="submit" className="btn btn-primary" style={{ width: "auto" }}>
              Add Member
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const { data, isLoading, isError } = useGetBoardsQuery();
  const [deleteBoard] = useDeleteBoardMutation();
  const [showCreate, setShowCreate] = useState(false);
  const [editBoard, setEditBoard] = useState(null);
  const [inviteBoard, setInviteBoard] = useState(null);

  const boards = data?.boards || [];

  const handleLogout = () => {
    disconnectSocket();
    dispatch(logout());
    navigate("/login");
  };

  const handleDelete = async (e, boardId) => {
    e.preventDefault();
    e.stopPropagation();
    if (window.confirm("Delete this board and all its tasks?")) {
      await deleteBoard(boardId);
    }
  };

  return (
    <>
      <nav className="navbar">
        <Link to="/dashboard" className="navbar-brand">
          <div className="navbar-brand-icon">T</div>
          TodoBoard
        </Link>
        <div className="navbar-right">
          <div className="navbar-user">
            <div className="avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <span>{user?.name}</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </nav>

      <div className="dashboard">
        <div className="dashboard-header">
          <h2>My Boards</h2>
          <button
            className="btn btn-primary"
            style={{ width: "auto" }}
            onClick={() => setShowCreate(true)}
          >
            + New Board
          </button>
        </div>

        {isLoading && (
          <div className="spinner-wrap">
            <div className="spinner" />
          </div>
        )}

        {isError && (
          <div className="alert alert-error">
            Failed to load boards. Please refresh.
          </div>
        )}

        {!isLoading && (
          <div className="boards-grid">
            {boards.map((board) => (
              <div key={board._id} className="board-card-wrapper">
                <Link to={"/board/" + board._id} className="board-card">
                  <div className="board-card-letter">
                    {board.name[0].toUpperCase()}
                  </div>
                  <h3 className="board-card-title">{board.name}</h3>
                  <p className="board-card-desc">
                    {board.description || "No description"}
                  </p>
                  <div className="board-card-footer">
                    <div className="board-members-avatars">
                      {board.members.slice(0, 4).map((m) => (
                        <div className="avatar" key={m.user?._id}>
                          {m.user?.name?.[0]?.toUpperCase()}
                        </div>
                      ))}
                      {board.members.length > 4 && (
                        <div
                          className="avatar"
                          style={{
                            background: "var(--sky-mid)",
                            color: "var(--accent-dark)",
                          }}
                        >
                          +{board.members.length - 4}
                        </div>
                      )}
                    </div>
                    <span className="badge badge-sky">
                      {board.members.length}{" "}
                      {board.members.length !== 1 ? "members" : "member"}
                    </span>
                  </div>
                </Link>

                <div className="board-card-actions">
                  <button
                    className="board-action-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      setEditBoard(board);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    className="board-action-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      setInviteBoard(board);
                    }}
                  >
                    Invite
                  </button>
                  <button
                    className="board-action-btn board-action-btn-danger"
                    onClick={(e) => handleDelete(e, board._id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}

            <div className="new-board-card" onClick={() => setShowCreate(true)}>
              <div className="new-board-card-icon">+</div>
              <strong>Create New Board</strong>
              <span style={{ fontSize: 13, marginTop: 4 }}>
                Start collaborating
              </span>
            </div>
          </div>
        )}

        {!isLoading && boards.length === 0 && (
          <div className="empty-state" style={{ marginTop: 40 }}>
            <div
              className="empty-state-icon"
              style={{ fontSize: 48, marginBottom: 12 }}
            >
              B
            </div>
            <h3>No boards yet</h3>
            <p>Create your first board to get started!</p>
          </div>
        )}
      </div>

      {showCreate && <CreateBoardModal onClose={() => setShowCreate(false)} />}
      {editBoard && (
        <EditBoardModal board={editBoard} onClose={() => setEditBoard(null)} />
      )}
      {inviteBoard && (
        <InviteMemberModal
          board={inviteBoard}
          onClose={() => setInviteBoard(null)}
        />
      )}
    </>
  );
}