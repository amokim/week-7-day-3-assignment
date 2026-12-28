import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { isTokenExpired, msUntilExpiry } from "../utils/jwt";
import FullPageSpinner from "../components/FullPageSpinner";

export default function ProtectedRoute({ children }) {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  const token = localStorage.getItem("token");

  const expired = !!token && isTokenExpired(token);
  const authenticated = !!user && !!token && !expired;

  // Reset auth state (user -> null) when the session is invalid
  useEffect(() => {
    if (!loading && !authenticated) logout();
  }, [loading, authenticated, logout]);

  // Auto-logout the moment the token expires while the page is open
  useEffect(() => {
    if (!authenticated) return;
    const timer = setTimeout(logout, Math.max(msUntilExpiry(token), 0));
    return () => clearTimeout(timer);
  }, [authenticated, token, logout]);

  if (loading) return <FullPageSpinner />;

  if (!authenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location,
          message: expired ? "Your session has expired. Please sign in again." : undefined,
        }}
      />
    );
  }

  return children;
}
