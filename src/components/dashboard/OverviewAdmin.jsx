"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, ChevronRight, Settings } from "lucide-react";

import { apiRequest } from "@/lib/api";

// Overview, first part: what needs the admin's attention. The charts and
// cards of design 30 come in Step 22 with their data (applications, payments).
export default function OverviewAdmin() {
  const [badges, setBadges] = useState(null);

  useEffect(() => {
    apiRequest("/admin/badges")
      .then((res) => setBadges(res.data || {}))
      .catch(() => setBadges({}));
  }, []);

  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <div>
        <p className="text-sm text-ink-muted">Welcome back · {today}</p>
        <h1 className="text-3xl font-bold text-ink">Dashboard Overview</h1>
      </div>

      <section className="max-w-xl rounded-2xl border border-line bg-white p-6 shadow-card">
        <h2 className="mb-4 text-lg font-bold text-ink">Needs your action</h2>
        <div className="space-y-3">
          {badges === null ? (
            <div className="h-14 animate-pulse rounded-xl bg-page" />
          ) : badges.jobs !== undefined ? (
            <Link
              href="/dashboard/jobs"
              className="flex items-center gap-3 rounded-xl bg-page px-4 py-3.5 text-ink transition hover:bg-brand-50"
            >
              <Briefcase className="h-5 w-5" aria-hidden />
              <span className="flex-1 font-medium">Jobs pending review</span>
              <span className="rounded-lg bg-danger-soft px-2.5 py-0.5 text-sm font-bold text-danger">
                {badges.jobs}
              </span>
              <ChevronRight className="h-4 w-4 text-ink-subtle" aria-hidden />
            </Link>
          ) : (
            <p className="text-sm text-ink-muted">Nothing waiting for you.</p>
          )}
          <Link
            href="/dashboard/settings"
            className="flex items-center gap-3 rounded-xl bg-page px-4 py-3.5 text-ink transition hover:bg-brand-50"
          >
            <Settings className="h-5 w-5" aria-hidden />
            <span className="flex-1 font-medium">Homepage builder</span>
            <ChevronRight className="h-4 w-4 text-ink-subtle" aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}
