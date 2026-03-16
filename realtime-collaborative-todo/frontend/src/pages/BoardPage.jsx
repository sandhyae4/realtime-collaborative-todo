import { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useGetBoardQuery } from "../api/todoApi";
import { getSocket } from "../sockets/socket";
import Board from "../components/Board";
import "../styles/main.css";

export default function BoardPage() {
  const { boardId } = useParams();
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();
  const { data, isLoading, isError } = useGetBoardQuery(boardId);
  const [onlineMembers, setOnlineMembers] = useState([]);

  // Listen for presence updates
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handlePresence = ({ boardId: bId, members }) => {
      if (bId === boardId) setOnlineMembers(members);
    };
    socket.on("presence:update", handlePresence);
    return () => socket.off("presence:update", handlePresence);
  }, [boardId]);

  if (isLoading)
    return (
      <>
        <nav className="navbar">
          <Link to="/dashboard" className="navbar-brand">
            <div className="navbar-brand-icon">📋</div>TodoBoard
          </Link>
        </nav>
        <div className="spinner-wrap"><div className="spinner" /></div>
      </>
    );

  if (isError)
    return (
      <>
        <nav className="navbar">
          <Link to="/dashboard" className="navbar-brand">
            <div className="navbar-brand-icon">📋</div>TodoBoard
          </Link>
        </nav>
        <div style={{ padding: 32 }}>
          <div className="alert alert-error">Board not found or access denied.</div>
          <Link to="/dashboard" className="back-link">← Back to Dashboard</Link>
        </div>
      </>
    );

  const board = data?.board;

  return (
    <>
      {/* Navbar */}
      <nav className="navbar">
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Link to="/dashboard" className="back-link" style={{ marginBottom: 0 }}>← Boards</Link>
          <Link to="/dashboard" className="navbar-brand">
            <div className="navbar-brand-icon">📋</div>TodoBoard
          </Link>
        </div>
        <div className="navbar-right">
          <div className="navbar-user">
            <div className="avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <span style={{ display: "none" }}>{user?.name}</span>
          </div>
          <Link to="/dashboard" className="btn btn-ghost btn-sm">Dashboard</Link>
        </div>
      </nav>

      {/* Board kanban */}
      {board && <Board board={board} onlineMembers={onlineMembers} />}
    </>
  );
}
