import FeedModerationAdmin from "@/components/dashboard/FeedModerationAdmin";

export const metadata = { title: "Social Feed · Admin" };

// Social Feed Moderation (design 36). ?tab=reported ashe Overview-er "Needs your action" theke.
export default async function FeedModerationPage(props) {
  const searchParams = await props.searchParams;
  const tab = typeof searchParams?.tab === "string" ? searchParams.tab : "reported";
  return <FeedModerationAdmin initialTab={tab} />;
}
