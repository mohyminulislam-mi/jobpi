import { NextRequest, NextResponse } from "next/server";
import { jobFacets, searchListings } from "@/lib/db";
import { getMatchProfile } from "@/lib/session";
import { parseJobFilters } from "@/lib/jobQuery";

/**
 * Find Jobs search over jobs + open govt circulars. Query params: see lib/jobQuery.ts (q, kind, tech, div, exp,
 * salaryMin, salaryMax, year, cgpa, sort, page) plus pageSize.
 * Logged-in students get `match` on each listing.
 * Response: { items, total, page, pageSize, pageCount, facets }.
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const filters = parseJobFilters(sp);
  const pageSize = Number(sp.get("pageSize"));
  if (pageSize > 0) filters.pageSize = Math.min(pageSize, 50);

  const profile = await getMatchProfile();

  const [page, facets] = await Promise.all([
    searchListings(filters, profile),
    jobFacets(filters),
  ]);

  return NextResponse.json({ ...page, facets });
}
