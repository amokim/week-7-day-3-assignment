import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { OAUTH_ERRORS } from "../utils/session";
import AuthLayout from "./AuthLayout";
import GoogleButton from "./GoogleButton";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginForm() {
  const { login, authMessage } = useAuth();
  const location = useLocation();
  const [params] = useSearchParams();
  // Router state carries "session expired" (from ProtectedRoute); authMessage carries logout messages
  const flash = location.state?.message || authMessage || OAUTH_ERRORS[params.get("error")];

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
    if (apiError) setApiError("");
  };

  const validate = () => {
    const errs = {};
    if (!form.email.trim()) errs.email = "Email is required";
    else if (!EMAIL_RE.test(form.email.trim())) errs.email = "Enter a valid email address";
    if (!form.password) errs.password = "Password is required";
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      await login(form.email.trim(), form.password);
      // On success AuthContext sets `user`; PublicOnlyRoute then redirects to the dashboard.
    } catch (err) {
      setApiError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue to your dashboard.">
      {flash && <div className="banner banner-info" role="status">{flash}</div>}

      <GoogleButton label="Sign in with Google" disabled={loading} />
      <div className="divider"><span>or continue with email</span></div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={handleChange}
            disabled={loading}
            aria-invalid={!!errors.email}
          />
          {errors.email && <p className="field-error" role="alert">{errors.email}</p>}
        </div>

        <div className="field">
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Your password"
            value={form.password}
            onChange={handleChange}
            disabled={loading}
            aria-invalid={!!errors.password}
          />
          {errors.password && <p className="field-error" role="alert">{errors.password}</p>}
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading && <span className="spinner" aria-hidden="true" />}
          {loading ? "Signing in…" : "Sign in"}
        </button>

        {apiError && (
          <div className="banner banner-error form-bottom-error" role="alert">
            {apiError}
          </div>
        )}
      </form>

      <p className="switch-auth">
        Don&apos;t have an account?{" "}
        <Link to="/register" className="link-btn">
          Create one
        </Link>
      </p>
    </AuthLayout>
  );
}
