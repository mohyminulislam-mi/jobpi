import { NextResponse } from 'next/server';
import { getViewer } from '@/lib/session';

/** Current user + candidate profile (null for employers/staff or before onboarding). */
export async function GET() {
  const viewer = await getViewer();
  if (!viewer) {
    return NextResponse.json({ success: false, message: 'Not authenticated.' }, { status: 401 });
  }
  return NextResponse.json({ success: true, user: viewer.user, profile: viewer.profile });
}
