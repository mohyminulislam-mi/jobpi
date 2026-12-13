import { NextRequest, NextResponse } from "next/server";
import { getJob, getJobBySlug, similarJobs } from "@/lib/db";
import { matchProfile } from "@/lib/match";
import { getMatchProfile } from "@/lib/session";

/** Job details by slug (or id). Adds `match` for logged-in students. */
export async function GET(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const job = (await getJobBySlug(params.id)) ?? (await getJob(params.id));
  if (!job || job.status !== "active") {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const profile = await getMatchProfile();

  return NextResponse.json({
    job,
    similarJobs: await similarJobs(job),
    match: profile ? matchProfile(profile, job) : null,
  });
}
