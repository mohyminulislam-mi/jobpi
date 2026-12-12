import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { ApiError, apiJson, clientHeaders } from "@/lib/server";

const STAFF_ROLES = ["admin", "manager"];

// Dashboard login. Same session cookie as the site (jobpi_token, httpOnly);
// only staff accounts are let in. The token never reaches the browser.
export async function POST(request) {
  const credentials = await request.json().catch(() => null);
  const email = credentials?.email;
  const password = credentials?.password;

  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    return NextResponse.json({ message: "Email and password are required" }, { status: 400 });
  }

  let result;
  try {
    result = await apiJson("/auth/login", {
      method: "POST",
      body: { email: email.trim(), password },
      headers: clientHeaders(request),
    });
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    return NextResponse.json({ message: "Authentication service is unavailable" }, { status: 502 });
  }

  if (!result?.token || !result.user || !Number.isFinite(result.expiresAt)) {
    return NextResponse.json(
      { message: "Authentication service returned an invalid response" },
      { status: 502 },
    );
  }

  // Students and employers share the user collection but not the dashboard.
  if (!STAFF_ROLES.includes(result.user.role)) {
    return NextResponse.json(
      { message: "This account can't sign in to the dashboard. Use the site login." },
      { status: 403 },
    );
  }

  const response = NextResponse.json({
    success: true,
    user: result.user,
    expiresAt: result.expiresAt,
  });
  setSessionCookie(response, result.token, result.expiresAt);
  return response;
}
