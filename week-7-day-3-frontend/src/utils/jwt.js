// Decode a JWT payload WITHOUT verifying its signature (the server does that).
export function decodeToken(token) {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

// A token is expired if it is missing, malformed, has no exp, or exp is in the past.
export function isTokenExpired(token) {
  const payload = token && decodeToken(token);
  if (!payload || typeof payload.exp !== "number") return true;
  return payload.exp * 1000 <= Date.now();
}

export function msUntilExpiry(token) {
  const payload = decodeToken(token);
  return payload?.exp ? payload.exp * 1000 - Date.now() : 0;
}
