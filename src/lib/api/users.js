import { isAuthenticationError, logoutAndRedirect } from "../api";

// Through the dashboard proxy, which adds the session cookie as the token.
const API_BASE = "/api/dash";

export async function usersApi(path = "", options = {}) {
  const headers = {
    Accept: "application/json",
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}/users${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload.success === false) {
    if (
      response.status === 401 ||
      isAuthenticationError(payload.message || "")
    ) {
      void logoutAndRedirect();
      throw new Error(
        "Session expired or you are not logged in. Please sign in again.",
      );
    }
    if (response.status === 403) {
      throw new Error("You do not have permission to manage users.");
    }
    throw new Error(payload.message || "Request failed. Please try again.");
  }

  return payload;
}
