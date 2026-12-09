import { redirect } from "next/navigation";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const STAFF_ROLES = ["admin", "manager"];

// /dashboard/* is for staff only (README 6). middleware.ts already sent
// cookie-less visitors to /dashboard-login; this checks the token and role.
export default async function DashboardLayout({ children }) {
  const user = await getSessionUser();
  if (!user || !STAFF_ROLES.includes(user.role)) redirect("/dashboard-login");

  return (
    <DashboardShell
      user={{ name: user.name, role: user.role, image: user.avatar, designation: user.designation }}
    >
      {children}
    </DashboardShell>
  );
}
