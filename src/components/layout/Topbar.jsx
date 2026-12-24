"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, ChevronRight, Eye, LogOut, Menu, Search, UserRound } from "lucide-react";

import { logoutAndRedirect } from "@/lib/api";
import { useCurrentUser } from "@/lib/useCurrentUser";

function initials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] || "")
      .join("")
      .toUpperCase() || "A"
  );
}

function roleLabel(user) {
  if (user.role === "admin") return "Super Admin";
  return user.designation || "Manager";
}

function Avatar({ user }) {
  const [failed, setFailed] = useState(false);
  if (user.image && !failed) {
    return (
      // Remote upload; plain img avoids the Next image host config.
      <img
        src={user.image}
        alt=""
        onError={() => setFailed(true)}
        className="h-[38px] w-[38px] rounded-full object-cover"
      />
    );
  }
  return (
    <span className="flex h-[38px] w-[38px] items-center justify-center rounded-full bg-forest text-[13px] font-bold text-white">
      {initials(user.name)}
    </span>
  );
}

// What each sidebar badge counts, for the bell (keys = menu slugs from /admin/badges).
const PENDING = [
  { key: "jobs", label: "Jobs pending review", href: "/dashboard/jobs?tab=pending" },
  { key: "companies", label: "Company verification", href: "/dashboard/companies?tab=pending" },
  { key: "candidates", label: "BTEB verifications", href: "/dashboard/candidates?tab=queue" },
  { key: "feed", label: "Reported posts", href: "/dashboard/feed" },
];

function PendingBell({ badges }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const items = PENDING.filter((p) => badges?.[p.key] > 0);
  const total = items.reduce((sum, p) => sum + badges[p.key], 0);

  useEffect(() => {
    if (!open) return;
    const close = (event) => {
      if (event.type === "keydown" ? event.key === "Escape" : !ref.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`Needs your action: ${total}`}
        className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-ink hover:bg-page"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {total > 0 && (
          <span className="absolute right-0.5 top-0.5 min-w-4 rounded-full bg-danger px-1 text-center text-[10px] font-bold leading-4 text-white ring-2 ring-white">
            {total > 99 ? "99+" : total}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-white p-1.5 shadow-soft-lg">
          <p className="px-3 pb-1.5 pt-2 text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted">Needs your action</p>
          {items.length === 0 ? (
            <p className="px-3 pb-3 text-sm text-ink-muted">এখন কিছু বাকি নেই।</p>
          ) : (
            items.map((p) => (
              <Link
                key={p.key}
                href={p.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-ink hover:bg-page"
              >
                <span className="flex-1">{p.label}</span>
                <span className="rounded-lg bg-danger-soft px-2 py-0.5 text-xs font-bold text-danger">{badges[p.key]}</span>
                <ChevronRight className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function Topbar({ initialUser, badges, onOpenMobile }) {
  const router = useRouter();
  const user = useCurrentUser(initialUser);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  // Jobs is the only searchable list so far; more targets come with their pages.
  function handleSearch(event) {
    event.preventDefault();
    const q = query.trim();
    router.push(q ? `/dashboard/jobs?q=${encodeURIComponent(q)}` : "/dashboard/jobs");
  }

  async function handleLogout() {
    if (!window.confirm("আপনি কি নিশ্চিতভাবে Logout করতে চান?")) return;
    await logoutAndRedirect();
  }

  return (
    <header className="sticky top-0 z-20 flex h-[69px] items-center gap-4 border-b border-line bg-white px-4 sm:px-6 lg:px-[30px]">
      <button
        type="button"
        onClick={onOpenMobile}
        className="rounded-lg p-2 text-ink-muted hover:bg-page lg:hidden"
        aria-label="Open sidebar"
      >
        <Menu className="h-5 w-5" />
      </button>

      <form onSubmit={handleSearch} className="hidden max-w-[380px] flex-1 md:block" role="search">
        <label className="flex h-[42px] items-center gap-2.5 rounded-xl border border-line bg-page px-4 focus-within:border-brand-500">
          <Search className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search jobs, users, companies..."
            aria-label="Search jobs"
            className="w-full bg-transparent text-sm outline-none placeholder:text-ink-subtle"
          />
        </label>
      </form>

      <div className="ml-auto flex items-center gap-2 sm:gap-4">
        <Link
          href="/"
          target="_blank"
          className="hidden h-9 items-center gap-2 rounded-[10px] bg-brand-100 px-3.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-200 sm:flex"
        >
          <Eye className="h-4 w-4" /> View Site
        </Link>

        <PendingBell badges={badges} />

        {user && (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex cursor-pointer items-center gap-2.5 rounded-xl p-1 text-left hover:bg-page"
            >
              <Avatar key={user.image || "none"} user={user} />
              <span className="hidden sm:block">
                <span className="block text-sm font-semibold leading-[18px] text-ink">{user.name}</span>
                <span className="block text-xs leading-4 text-ink-muted">{roleLabel(user)}</span>
              </span>
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-soft-lg"
              >
                <Link
                  href="/dashboard/profile"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm text-ink hover:bg-page"
                >
                  <UserRound className="h-4 w-4" /> Profile
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-danger hover:bg-danger-soft"
                >
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
