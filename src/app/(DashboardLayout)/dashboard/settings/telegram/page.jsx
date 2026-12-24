import TelegramAdmin from "@/components/dashboard/TelegramAdmin";

export const metadata = { title: "Telegram auto-post · Admin" };

// Site Settings → Telegram: bot, channel and the auto-post switch.
export default function TelegramSettingsPage() {
  return <TelegramAdmin />;
}
