import AdsAdmin from "@/components/dashboard/AdsAdmin";

export const metadata = { title: "Ads & Sponsors · Admin" };

// Ads & Sponsors (design 37).
export default async function AdsPage({ searchParams }) {
  const { tab } = await searchParams;
  return <AdsAdmin initialTab={typeof tab === "string" ? tab : "all"} />;
}
