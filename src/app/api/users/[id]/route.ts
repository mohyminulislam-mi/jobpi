import { NextRequest, NextResponse } from "next/server";
import { getProfile, getUserById } from "@/lib/db";

/** Public profile by username (or id): { user, profile }. Own profile edits go to /api/me/profile. */
export async function GET(_request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  // jobfy-server looks up username or id and hides suspended / staff accounts.
  const user = await getUserById(params.id);
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  return NextResponse.json({ user, profile: user.role === "student" ? await getProfile(user.id) : null });
}
