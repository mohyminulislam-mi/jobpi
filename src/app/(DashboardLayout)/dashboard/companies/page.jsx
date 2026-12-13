import CompaniesAdmin from "@/components/dashboard/CompaniesAdmin";

export const metadata = { title: "Companies · Admin" };

// Admin Companies (design 32). ?tab=pending ashe Overview-er "Needs your action" theke.
export default async function CompaniesPage(props) {
  const searchParams = await props.searchParams;
  const tab = typeof searchParams?.tab === "string" ? searchParams.tab : "all";
  return <CompaniesAdmin initialTab={tab} />;
}
