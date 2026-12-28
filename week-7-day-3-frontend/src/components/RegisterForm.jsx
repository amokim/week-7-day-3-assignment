import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { validateRegister } from "../utils/validateRegister";
import AuthLayout from "./AuthLayout";
import GoogleButton from "./GoogleButton";

const INITIAL = { name: "", email: "", password: "", confirmPassword: "" };

const FIELDS = [
  { name: "name", label: "Full Name", type: "text", autoComplete: "name", placeholder: "Jane Doe" },
  { name: "email", label: "Email", type: "email", autoComplete: "email", placeholder: "you@example.com" },
  { name: "password", label: "Password", type: "password", autoComplete: "new-password", placeholder: "Min. 8 chars, 1 uppercase, 1 number" },
  { name: "confirmPassword", label: "Confirm Password", type: "password", autoComplete: "new-password", placeholder: "Re-enter your password" },
];

export default function RegisterForm() {
  const { register } = useAuth();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
    if (apiError) setApiError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");

    // Client-side validation first
    const validationErrors = validateRegister(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    // Then POST to API (via AuthContext). On 201 the token + user are stored,
    // and the dashboard renders with the success message.
    setLoading(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
    } catch (err) {
      setApiError(err.message); // 409 duplicate email / 400 validation error
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Create account" subtitle="Join us. It only takes a minute.">
      <GoogleButton label="Sign up with Google" disabled={loading} />
      <div className="divider"><span>or register with email</span></div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="field-grid">
        {FIELDS.map((f) => (
          <div className="field" key={f.name}>
            <label htmlFor={f.name}>{f.label}</label>
            <input
              id={f.name}
              name={f.name}
              type={f.type}
              autoComplete={f.autoComplete}
              placeholder={f.placeholder}
              value={form[f.name]}
              onChange={handleChange}
              disabled={loading}
              aria-invalid={!!errors[f.name]}
              aria-describedby={errors[f.name] ? `${f.name}-error` : undefined}
            />
            {errors[f.name] && (
              <p className="field-error" id={`${f.name}-error`} role="alert">
                {errors[f.name]}
              </p>
            )}
          </div>
        ))}
        </div>

        {apiError && (
          <div className="banner banner-error" role="alert">
            {apiError}
          </div>
        )}

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading && <span className="spinner" aria-hidden="true" />}
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="switch-auth">
        Already have an account?{" "}
        <Link to="/login" className="link-btn">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
