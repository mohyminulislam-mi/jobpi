import JobsAdmin from "@/components/dashboard/JobsAdmin";

export const metadata = { title: "Jobs · Admin" };

// Admin Jobs (README 6.2, design 31). ?q= comes from the top bar search, ?tab= from Overview.
export default async function JobsPage(props) {
  const searchParams = await props.searchParams;
  const q = typeof searchParams?.q === "string" ? searchParams.q.slice(0, 100) : "";
  const tab = typeof searchParams?.tab === "string" ? searchParams.tab : "all";
  return <JobsAdmin initialQuery={q} initialTab={tab} />;
}
