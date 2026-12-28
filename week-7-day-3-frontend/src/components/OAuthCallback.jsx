import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import FullPageSpinner from "./FullPageSpinner";

// Google redirects the browser to /auth/callback#token=<JWT>
export default function OAuthCallback() {
  const { user, loading } = useAuth();

  if (loading) return <FullPageSpinner label="Completing Google sign-in..." />;

  return <Navigate to={user ? "/dashboard" : "/login?error=google-auth-failed"} replace />;
}
