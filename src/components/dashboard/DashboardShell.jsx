"use client";

import { useState } from "react";
import { Sidebar, useBadges } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { RouterProvider } from "@/lib/routerContext";
import { ToastProvider } from "@/lib/toastContext";
import SessionGuard from "@/components/auth/SessionGuard";
import ActivityTracker from "@/components/auth/ActivityTracker";

// Admin panel chrome (design 30): forest sidebar + white top bar.
export default function DashboardShell({ user, children }) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  // Pending counts: red badges in the sidebar, bell in the top bar.
  const badges = useBadges();

  return (
    <ToastProvider>
      <RouterProvider>
        <SessionGuard />
        <ActivityTracker />
        <div className="flex min-h-screen w-full bg-[#F3F7F5]">
          <Sidebar
            badges={badges}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar initialUser={user} badges={badges} onOpenMobile={() => setMobileSidebarOpen(true)} />
            <main className="w-full flex-1 p-4 sm:p-6 lg:px-[30px] lg:pb-10 lg:pt-[26px]">{children}</main>
          </div>
        </div>
      </RouterProvider>
    </ToastProvider>
  );
}
