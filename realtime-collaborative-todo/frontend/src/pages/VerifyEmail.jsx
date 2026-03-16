import { useEffect, useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { setCredentials } from "../store";
import { connectSocket } from "../sockets/socket";
import "../styles/main.css";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [status, setStatus] = useState("verifying");

  useEffect(() => {
    const token = params.get("token");
    if (!token) { setStatus("invalid"); return; }

    fetch(`/api/auth/verify-email?token=${token}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          dispatch(setCredentials({ token: data.token, user: data.user }));
          connectSocket(data.token);
          setStatus("success");
          setTimeout(() => navigate("/dashboard"), 2000);
        } else {
          setStatus("error");
        }
      })
      .catch(() => setStatus("error"));
  }, []);

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ textAlign: "center" }}>
        {status === "verifying" && (
          <>
            <div className="spinner" style={{ margin: "0 auto 20px" }} />
            <p>Verifying your email...</p>
          </>
        )}
        {status === "success" && (
          <>
            <div style={{ fontSize: 56, marginBottom: 16 }}>✅</div>
            <h2 style={{ color: "var(--success)", marginBottom: 8 }}>Email Verified!</h2>
            <p style={{ color: "var(--text-muted)" }}>Redirecting to dashboard...</p>
          </>
        )}
        {(status === "error" || status === "invalid") && (
          <>
            <div style={{ fontSize: 56, marginBottom: 16 }}>❌</div>
            <h2 style={{ color: "var(--danger)", marginBottom: 8 }}>Verification Failed</h2>
            <p style={{ color: "var(--text-muted)", marginBottom: 20 }}>
              The link is invalid or has expired.
            </p>
            <Link to="/login" className="btn btn-primary" style={{ width: "auto", display: "inline-flex" }}>
              Back to Login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
