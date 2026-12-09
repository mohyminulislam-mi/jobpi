import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { listSavedIds, toggleSaved } from "@/lib/db";

/** IDs of the logged-in user's saved jobs and circulars. */
export async function GET(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Login required." }, { status: 401 });
  return NextResponse.json(await listSavedIds(session.id));
}

/** Toggle a bookmark. Body: { targetType: 'job' | 'circular', targetId }. Returns { saved }. */
export async function POST(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Login required." }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const targetType = body?.targetType === "circular" ? "circular" : "job";
  if (typeof body?.targetId !== "string" || !body.targetId) {
    return NextResponse.json({ error: "targetId is required." }, { status: 400 });
  }
  return NextResponse.json({ saved: await toggleSaved(session.id, targetType, body.targetId) });
}
