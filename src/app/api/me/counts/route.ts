import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { unreadCounts } from "@/lib/db";

/** Navbar badges: unread messages and notifications. Zeros when logged out. */
export async function GET(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ messages: 0, notifications: 0 });
  return NextResponse.json(await unreadCounts(session.id));
}
