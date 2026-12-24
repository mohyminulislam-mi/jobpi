"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  Bot,
  Briefcase,
  Building2,
  ChartNoAxesCombined,
  Circle,
  CreditCard,
  FileText,
  FolderKanban,
  GraduationCap,
  Landmark,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  MessageSquare,
  Settings,
  ShieldCheck,
  TrendingUp,
  UserCog,
  Users,
  X,
} from "lucide-react";

import { PiMark } from "@/components/site/PiMark";
import { apiRequest, getSidebarMenus } from "@/lib/api";

// Icon names stored on the Menu documents (scripts/seedMenus.js on the server).
const ICONS = {
  "layout-dashboard": TrendingUp,
  "chart-no-axes-combined": ChartNoAxesCombined,
  briefcase: Briefcase,
  landmark: Landmark,
  "graduation-cap": GraduationCap,
  building: Building2,
  users: Users,
  "file-text": FileText,
  "message-square": MessageSquare,
  megaphone: Megaphone,
  "credit-card": CreditCard,
  bell: Bell,
  bot: Bot,
  settings: Settings,
  "user-cog": UserCog,
  "shield-check": ShieldCheck,
  "list-checks": ListChecks,
  activity: Activity,
  "folder-kanban": FolderKanban,
  dashboard: LayoutDashboard,
};

// Event a page fires after it changes something a badge counts (e.g. approving jobs).
export const SIDEBAR_BADGES_EVENT = "dashboard:badges-changed";

export function useBadges() {
  const [badges, setBadges] = useState({});

  useEffect(() => {
    let active = true;
    const load = () =>
      apiRequest("/admin/badges")
        .then((res) => active && setBadges(res.data || {}))
        .catch(() => {});

    load();
    window.addEventListener(SIDEBAR_BADGES_EVENT, load);
    return () => {
      active = false;
      window.removeEventListener(SIDEBAR_BADGES_EVENT, load);
    };
  }, []);

  return badges;
}

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 shadow-[inset_0_-3px_0_rgba(0,0,0,0.12)]">
        <PiMark bold className="h-[13px] text-lime" />
      </span>
      <span className="text-[22px] font-extrabold leading-none tracking-[-0.03em] text-white">
        jobpi <span className="text-[13px] font-semibold tracking-normal text-lime">admin</span>
      </span>
    </Link>
  );
}

function NavLink({ item, active, badge, onNavigate }) {
  const Icon = ICONS[item.icon] || Circle;

  return (
    <Link
      href={item.path || "/dashboard"}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex h-[38px] items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition ${
        active
          ? "bg-lime/[0.12] text-lime"
          : "text-white/70 hover:bg-white/5 hover:text-white"
      }`}
    >
      <Icon className="h-[18px] w-[18px] shrink-0" />
      <span className="flex-1 truncate">{item.name}</span>
      {badge > 0 && (
        <span className="rounded-full bg-danger px-[7px] text-[11px] font-bold leading-[18px] text-white">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </Link>
  );
}

export function Sidebar({ badges, mobileOpen, onCloseMobile }) {
  const pathname = usePathname() || "/";
  const [menus, setMenus] = useState(null);

  useEffect(() => {
    let mounted = true;
    getSidebarMenus()
      .then((data) => mounted && setMenus(data.menus || []))
      .catch((error) => {
        console.error("Failed to fetch sidebar menus:", error);
        if (mounted) setMenus([]);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const isActive = (path) => {
    if (!path) return false;
    if (path === "/dashboard") return pathname === "/dashboard";
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  // Groups → "MAIN", "CONTENT" headings; a page without a group stands alone.
  const sections = (menus || []).map((menu) =>
    menu.type === "group"
      ? { id: menu._id, title: menu.name, items: menu.children || [] }
      : { id: menu._id, title: null, items: [menu] },
  );

  const content = (
    <div className="flex h-full flex-col bg-forest text-white">
      <div className="flex items-center justify-between px-6 pb-[29px] pt-[22px]">
        <Brand />
        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-[17px] overflow-y-auto px-4 pb-6 pt-2" aria-label="Dashboard">
        {menus === null ? (
          <div className="space-y-2 px-1">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-10 animate-pulse rounded-xl bg-white/5" />
            ))}
          </div>
        ) : sections.length === 0 ? (
          <p className="px-3 py-5 text-center text-sm text-white/50">No accessible menus found.</p>
        ) : (
          sections
            .filter((section) => section.items.length > 0)
            .map((section) => (
              <div key={section.id}>
                {section.title && (
                  <p className="mb-[7px] px-2.5 text-[11px] font-semibold uppercase leading-4 tracking-[0.12em] text-white/45">
                    {section.title}
                  </p>
                )}
                <div className="space-y-0.5">
                  {section.items.map((item) => (
                    <NavLink
                      key={item._id}
                      item={item}
                      active={isActive(item.path)}
                      badge={badges[item.slug]}
                      onNavigate={onCloseMobile}
                    />
                  ))}
                </div>
              </div>
            ))
        )}
      </nav>
    </div>
  );

  return (
    <>
      <aside className="sticky top-0 z-30 hidden h-screen w-[264px] shrink-0 lg:block">{content}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-forest/60" onClick={onCloseMobile} aria-hidden="true" />
          <div className="relative z-10 h-full w-72 max-w-[80vw] shadow-2xl">{content}</div>
        </div>
      )}
    </>
  );
}
