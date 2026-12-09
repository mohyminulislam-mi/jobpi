import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { getProfile, getUserById, upsertProfile } from "@/lib/db";
import type { CandidateProfile } from "@/lib/types";

/** Public profile by username (or id): { user, profile }. */
export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  // jobfy-server looks up username or id and hides suspended / staff accounts.
  const user = await getUserById(params.id);
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  return NextResponse.json({ user, profile: await getProfile(user.id) });
}

/** Fields a candidate may edit themselves. BTEB verification and completeness are set by the server. */
const EDITABLE: (keyof CandidateProfile)[] = [
  "btebRoll", "regNo", "technology", "institute", "session", "status", "semester", "passingYear",
  "cgpa", "bscOngoing", "experience", "skills", "certificates", "education", "headline", "about",
  "openToWork", "links", "cvUrl", "preferences",
];

/** Update own candidate profile. */
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Login required." }, { status: 401 });
  if (session.id !== params.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await request.json();
    const patch = Object.fromEntries(
      Object.entries(body).filter(([k]) => (EDITABLE as string[]).includes(k))
    ) as Partial<CandidateProfile>;
    return NextResponse.json(await upsertProfile(session.id, patch));
  } catch {
    return NextResponse.json({ error: "Server Error" }, { status: 500 });
  }
}
