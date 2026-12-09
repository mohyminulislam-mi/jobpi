import SiteSettingsAdmin from "@/components/dashboard/SiteSettingsAdmin";

export const metadata = { title: "Site Settings · Admin" };

// Site Settings → Homepage builder (README 6.10, design 39).
export default function SettingsPage() {
  return <SiteSettingsAdmin />;
}
