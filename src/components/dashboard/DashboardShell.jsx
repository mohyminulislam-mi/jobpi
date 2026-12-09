"use client";

import { useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { RouterProvider } from "@/lib/routerContext";
import { ToastProvider } from "@/lib/toastContext";
import SessionGuard from "@/components/auth/SessionGuard";
import ActivityTracker from "@/components/auth/ActivityTracker";

// Admin panel chrome (design 30): forest sidebar + white top bar.
export default function DashboardShell({ user, children }) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <ToastProvider>
      <RouterProvider>
        <SessionGuard />
        <ActivityTracker />
        <div className="flex min-h-screen w-full bg-page">
          <Sidebar
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar initialUser={user} onOpenMobile={() => setMobileSidebarOpen(true)} />
            <main className="w-full flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
          </div>
        </div>
      </RouterProvider>
    </ToastProvider>
  );
}
