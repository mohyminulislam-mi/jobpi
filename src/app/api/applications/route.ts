import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { createApplication, DuplicateError, getJob, listApplicationsByUser } from "@/lib/db";

/** My Applications: the logged-in student's applications with job + company. */
export async function GET(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Login required." }, { status: 401 });
  return NextResponse.json(await listApplicationsByUser(session.id));
}

/** Apply. Body: { jobId, answers?, expectedSalary?, coverNote?, cvUrl? } */
export async function POST(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Login required." }, { status: 401 });
  if (session.role !== "student") {
    return NextResponse.json({ error: "Only job seekers can apply." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const job = body.jobId ? await getJob(String(body.jobId)) : null;
    if (!job || job.status !== "active") {
      return NextResponse.json({ error: "Job not found." }, { status: 404 });
    }

    const application = await createApplication({
      jobId: job.id,
      userId: session.id,
      answers: typeof body.answers === "object" && body.answers ? body.answers : {},
      expectedSalary: Number(body.expectedSalary) || null,
      coverNote: typeof body.coverNote === "string" ? body.coverNote : "",
      cvUrl: typeof body.cvUrl === "string" ? body.cvUrl : null,
    });

    return NextResponse.json({ message: "Application submitted!", application }, { status: 201 });
  } catch (err) {
    if (err instanceof DuplicateError) {
      return NextResponse.json({ error: "You have already applied to this job." }, { status: 409 });
    }
    console.error("Apply error:", err);
    return NextResponse.json({ error: "Server error." }, { status: 500 });
  }
}
