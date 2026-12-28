import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { isTokenExpired } from "../utils/jwt";
import FullPageSpinner from "../components/FullPageSpinner";

// Login/Register pages: if already signed in, go to where the user was heading (or the dashboard).
export default function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const token = localStorage.getItem("token");

  if (loading) return <FullPageSpinner />;

  if (user && token && !isTokenExpired(token)) {
    const to = location.state?.from?.pathname || "/dashboard";
    return <Navigate to={to} replace />;
  }

  return children;
}
