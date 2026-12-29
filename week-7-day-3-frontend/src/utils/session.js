export const API = `${import.meta.env.VITE_API_URL || "http://localhost:4000/api"}/auth`;
export const GOOGLE_AUTH_URL = `${API}/google`;

export const OAUTH_ERRORS = {
  "google-auth-failed": "Google sign-in failed. Please try again.",
}

export function clearStorage() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

export function saveSession({ token, user }) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}
