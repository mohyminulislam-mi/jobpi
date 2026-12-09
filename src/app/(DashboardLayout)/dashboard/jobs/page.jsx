import JobsAdmin from "@/components/dashboard/JobsAdmin";

export const metadata = { title: "Jobs · Admin" };

// Admin Jobs (README 6.2, design 31). ?q= comes from the top bar search.
export default function JobsPage({ searchParams }) {
  const q = typeof searchParams?.q === "string" ? searchParams.q.slice(0, 100) : "";
  return <JobsAdmin initialQuery={q} />;
}
