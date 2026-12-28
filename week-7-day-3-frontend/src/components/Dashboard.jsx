import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API } from "../utils/session";
import { decodeToken } from "../utils/jwt";

const fmtDate = (d, withTime = false) =>
  new Date(d).toLocaleString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
    ...(withTime && { hour: "2-digit", minute: "2-digit" }),
  });

export default function Dashboard() {
  const { user, logout, updateUser, notice, clearNotice } = useAuth();
  const navigate = useNavigate();
  const [refreshing, setRefreshing] = useState(true);
  const [fetchError, setFetchError] = useState("");

  // Fetch fresh user data on mount
  useEffect(() => {
    const controller = new AbortController();
    const token = localStorage.getItem("token");

    (async () => {
      try {
        const res = await fetch(`${API}/me`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (res.status === 401) {
          // Message goes through AuthContext; router state would be lost to ProtectedRoute's redirect
          logout("Your session is no longer valid. Please sign in again.");
          navigate("/login", { replace: true });
          return;
        }
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        const data = await res.json();
        updateUser(data.user);
        setFetchError("");
      } catch (err) {
        if (err.name === "AbortError") return;
        setFetchError("Couldn't refresh your profile. Showing saved data.");
      } finally {
        if (!controller.signal.aborted) setRefreshing(false);
      }
    })();

    return () => controller.abort();
  }, [logout, navigate, updateUser]);

  const handleLogout = () => {
    logout("You have been logged out.");
    navigate("/login", { replace: true });
  };

  if (!user) return null;

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const payload = decodeToken(localStorage.getItem("token") || "");
  const methods = [user.hasPassword && "Email & password", user.googleLinked && "Google"].filter(Boolean);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-right">
          <span className="muted topbar-email">{user.email}</span>
          <button type="button" className="btn btn-ghost" onClick={handleLogout}>
            Log Out
          </button>
        </div>
      </header>

      <main className="dash">
        {notice && (
          <div className="banner banner-success" role="status">
            <span>{notice}</span>
            <button type="button" className="banner-close" onClick={clearNotice} aria-label="Dismiss">
              ×
            </button>
          </div>
        )}
        {fetchError && <div className="banner banner-error" role="alert">{fetchError}</div>}

        <section className="dash-hero">
          <div className="avatar" aria-hidden="true">{initials}</div>
          <div>
            <h1>Welcome back, {user.name.split(" ")[0]}</h1>
            <p className="muted">{refreshing ? "Refreshing your profile…" : "Here's an overview of your account."}</p>
          </div>
        </section>

        <section className={`dash-grid${refreshing ? " is-refreshing" : ""}`}>
          <article className="card card-wide">
            <h2>Profile</h2>
            <dl className="info-list">
              <div>
                <dt>Name</dt>
                <dd>{user.name}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{user.email}</dd>
              </div>
              <div>
                <dt>Member since</dt>
                <dd>{user.createdAt ? fmtDate(user.createdAt) : "—"}</dd>
              </div>
            </dl>
          </article>

          <article className="card">
            <h2>Sign-in methods</h2>
            <ul className="tag-list">
              {methods.length ? methods.map((m) => <li key={m} className="tag">{m}</li>) : <li className="muted">—</li>}
            </ul>
          </article>

          <article className="card">
            <h2>Session</h2>
            <dl className="info-list">
              <div>
                <dt>Signed in</dt>
                <dd>{payload?.iat ? fmtDate(payload.iat * 1000, true) : "—"}</dd>
              </div>
              <div>
                <dt>Expires</dt>
                <dd>{payload?.exp ? fmtDate(payload.exp * 1000, true) : "—"}</dd>
              </div>
            </dl>
          </article>

          <article className="card">
            <h2>User ID</h2>
            <p className="stat">#{user.id}</p>
          </article>
        </section>
      </main>
    </div>
  );
}
