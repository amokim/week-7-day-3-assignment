import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authAPI } from "../services/api";
import { isTokenExpired } from "../utils/jwt";
import { clearStorage, saveSession } from "../utils/session";

const AuthContext = createContext(null);

// Turn an axios error into a readable message for the forms
function toError(err, fallback) {
  const message = !err.response
    ? "Unable to reach the server. Is the backend running on port 4000?"
    : err.response.data?.error || fallback;
  return Object.assign(new Error(message), { status: err.response?.status ?? 0 });
}

// Runs once, BEFORE the first render (used as a lazy useState initializer).
// Returns a usable token, or null if there is none / it is expired.
function readInitialToken() {
  // Coming back from Google? The backend redirects to /auth/callback#token=<JWT>
  if (window.location.pathname === "/auth/callback") {
    const oauthToken = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (oauthToken) localStorage.setItem("token", oauthToken);
  }

  const token = localStorage.getItem("token");
  if (!token || isTokenExpired(token)) {
    clearStorage(); // missing, malformed or expired -> start logged out
    return null;
  }
  return token;
}

export function AuthProvider({ children }) {
  // Work out the starting state during the first render instead of inside the effect,
  // so the effect never has to call setState synchronously (fixes set-state-in-effect).
  const [initialToken] = useState(readInitialToken);
  const [loading, setLoading] = useState(initialToken !== null); // only "loading" if there is a token to validate
  const [user, setUser] = useState(null);
  const [notice, setNotice] = useState("");
  // Message for the login page after a logout (e.g. "You have been logged out.").
  // Kept in context rather than in router state: logout() makes ProtectedRoute redirect
  // to /login itself, and that redirect would replace any navigate() that carried a message.
  const [authMessage, setAuthMessage] = useState("");

  // Validate the stored token with GET /api/auth/me
  useEffect(() => {
    if (!initialToken) return; // nothing to validate; loading is already false

    let cancelled = false;

    authAPI
      .getMe()
      .then(({ data }) => {
        if (cancelled) return;
        localStorage.setItem("user", JSON.stringify(data.user));
        setUser(data.user);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.response?.status === 401) {
          clearStorage(); // token rejected by the server -> clear the session
        } else {
          // Server unreachable or 5xx: keep the cached user so a refresh doesn't log you out
          try {
            const cached = JSON.parse(localStorage.getItem("user"));
            if (cached) setUser(cached);
          } catch {
            clearStorage();
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialToken]); // every dependency is listed -> no exhaustive-deps warning

  const login = useCallback(async (email, password) => {
    try {
      const { data } = await authAPI.login({ email, password });
      saveSession(data);
      setNotice('');
      setAuthMessage('');
      setUser(data.user);
      return data.user;
    } catch (err) {
      throw toError(err, err.response?.status === 401 ? 'Invalid email or password' : 'Login failed');
    }
  }, []);

  const register = useCallback(async (name, email, password) => {
    try {
      const { data } = await authAPI.register({ name, email, password });
      saveSession(data);
      setNotice(`Welcome aboard, ${data.user.name}! Your account has been created.`);
      setAuthMessage('');
      setUser(data.user);
      return data.user;
    } catch (err) {
      throw toError(err, 'Registration failed');
    }
  }, []);

  // logout(message?): the optional message is shown on the login page.
  // Calls without a message (e.g. ProtectedRoute's cleanup) leave an existing message alone.
  const logout = useCallback((message) => {
    clearStorage();
    setNotice('');
    if (typeof message === 'string') setAuthMessage(message);
    setUser(null);
  }, []);

  const updateUser = useCallback((freshUser) => {
    localStorage.setItem('user', JSON.stringify(freshUser));
    setUser(freshUser);
  }, []);

  const clearNotice = useCallback(() => setNotice(''), []);

  const value = useMemo(
    () => ({ user, loading, notice, clearNotice, authMessage, login, register, logout, updateUser }),
    [user, loading, notice, clearNotice, authMessage, login, register, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

