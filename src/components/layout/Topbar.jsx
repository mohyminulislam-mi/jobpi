"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, LogOut, Menu, Search, UserRound } from "lucide-react";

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
        className="h-10 w-10 rounded-full object-cover"
      />
    );
  }
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest text-sm font-bold text-white">
      {initials(user.name)}
    </span>
  );
}

export function Topbar({ initialUser, onOpenMobile }) {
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
    <header className="sticky top-0 z-20 flex h-[72px] items-center gap-4 border-b border-line bg-white px-4 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onOpenMobile}
        className="rounded-lg p-2 text-ink-muted hover:bg-page lg:hidden"
        aria-label="Open sidebar"
      >
        <Menu className="h-5 w-5" />
      </button>

      <form onSubmit={handleSearch} className="hidden max-w-md flex-1 md:block" role="search">
        <label className="flex items-center gap-2.5 rounded-xl border border-line bg-page px-3.5 py-2.5 focus-within:border-brand-500">
          <Search className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search jobs, companies..."
            aria-label="Search jobs"
            className="w-full bg-transparent text-sm outline-none placeholder:text-ink-subtle"
          />
        </label>
      </form>

      <div className="ml-auto flex items-center gap-3 sm:gap-5">
        <Link
          href="/"
          target="_blank"
          className="hidden items-center gap-2 rounded-xl bg-brand-100 px-4 py-2 text-sm font-semibold text-brand-700 transition hover:bg-brand-200 sm:flex"
        >
          <Eye className="h-4 w-4" /> View Site
        </Link>

        {user && (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-3 rounded-xl p-1 text-left hover:bg-page"
            >
              <Avatar key={user.image || "none"} user={user} />
              <span className="hidden sm:block">
                <span className="block text-sm font-bold text-ink">{user.name}</span>
                <span className="block text-xs text-ink-muted">{roleLabel(user)}</span>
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
