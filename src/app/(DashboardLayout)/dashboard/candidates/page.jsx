import CandidatesAdmin from "@/components/dashboard/CandidatesAdmin";

export const metadata = { title: "Candidates · Admin" };

// Admin Candidates (design 33). ?tab=queue ashe Overview-er "Needs your action" theke, ?q= top bar search theke.
export default async function CandidatesPage(props) {
  const searchParams = await props.searchParams;
  const tab = typeof searchParams?.tab === "string" ? searchParams.tab : "all";
  const q = typeof searchParams?.q === "string" ? searchParams.q.slice(0, 100) : "";
  return <CandidatesAdmin initialTab={tab} initialQuery={q} />;
}
