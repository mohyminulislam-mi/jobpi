'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, ChevronDown, FileText, LayoutDashboard, LogOut, Menu, MessageSquare, Settings, User, X } from 'lucide-react';
import { Badge, Button, UserAvatar } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { NavUser } from '@/lib/session';
import { Container } from './Container';
import { Logo } from './Logo';
import { useUnreadCounts } from './unreadCounts';

const links = [
  { href: '/jobs', label: 'Find Jobs' },
  { href: '/govt-circular', label: 'Govt Circular', isNew: true },
  { href: '/internship', label: 'Internship' },
  { href: '/feed', label: 'Social Feed' },
  { href: '/ai', label: 'Ask AI', dot: true },
];

interface NavbarProps {
  user: NavUser | null;
  /** Unread counts; badge hidden when 0. Left out: live from /api/me/counts (students, employers). */
  messageCount?: number;
  notificationCount?: number;
}

function CountIcon({ href, label, count, icon: Icon }: { href: string; label: string; count: number; icon: typeof Bell }) {
  return (
    <Link
      href={href}
      aria-label={count ? `${label} (${count} unread)` : label}
      className="relative rounded-xl p-2 text-ink hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
    >
      <Icon className="h-5 w-5" aria-hidden />
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-danger px-0.5 text-[9px] font-bold leading-none text-white">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </Link>
  );
}

function UserMenu({ user }: { user: NavUser }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setOpen(false);
    router.push('/');
    router.refresh();
  }

  const items =
    user.role === 'employer'
      ? [
          { href: '/employer', label: 'Employer Dashboard', icon: LayoutDashboard },
          { href: '/settings', label: 'Settings', icon: Settings },
        ]
      : [
          { href: '/profile', label: 'My Profile', icon: User },
          { href: '/applications', label: 'My Applications', icon: FileText },
          { href: '/settings', label: 'Settings', icon: Settings },
        ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex cursor-pointer items-center gap-2.5 rounded-xl p-1 text-left hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
      >
        {user.role === 'employer' && (
          // Hidden on phones: no room next to the hamburger
          <span className="hidden sm:inline-flex">
            <Badge variant="dark" className="!rounded-xl !px-3 !py-[5px] !text-[13px]">Employer</Badge>
          </span>
        )}
        <UserAvatar
          name={user.company?.name ?? user.name}
          initials={user.company?.initials}
          color={user.company?.color ?? 'teal'}
          size="md"
          className="[&>span]:h-10 [&>span]:w-10"
        />
        {user.role !== 'employer' && (
          <span className="hidden leading-tight xl:block">
            <span className="block max-w-[140px] truncate whitespace-nowrap text-sm font-bold text-ink">{user.name}</span>
            {user.subtitle && <span className="block max-w-[140px] truncate whitespace-nowrap text-xs text-ink-muted">{user.subtitle}</span>}
          </span>
        )}
        <ChevronDown className="h-4 w-4 text-ink-muted" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-line bg-white p-2 shadow-soft-lg">
          {items.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-page"
            >
              <Icon className="h-4 w-4 text-ink-muted" aria-hidden />
              {label}
            </Link>
          ))}
          <div className="my-1 border-t border-line" />
          <button
            type="button"
            role="menuitem"
            onClick={logout}
            className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-danger hover:bg-danger-soft"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

export function Navbar({ user, messageCount: messageProp, notificationCount: notificationProp }: NavbarProps) {
  const pathname = usePathname();
  const live = useUnreadCounts(!!user && (user.role === 'student' || user.role === 'employer') && messageProp === undefined);
  const messageCount = messageProp ?? live.messages;
  const notificationCount = notificationProp ?? live.notifications;
  const [mobileOpen, setMobileOpen] = useState(false);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  // Close the mobile menu after navigating.
  useEffect(() => setMobileOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <Container className="flex h-[75px] items-center gap-4 lg:gap-3 xl:gap-10">
        <Logo />

        <nav aria-label="Main" className="hidden flex-1 items-center gap-0.5 lg:flex xl:gap-1.5">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? 'page' : undefined}
              className={cn(
                'flex items-center gap-2 whitespace-nowrap rounded-xl px-2 py-2 text-sm font-medium transition-colors xl:px-3.5 xl:text-[15px]',
                isActive(l.href) ? 'bg-brand-100 font-semibold text-brand-700' : 'text-ink-soft hover:bg-brand-50',
              )}
            >
              {l.label}
              {l.isNew && <Badge variant="new" size="sm">New</Badge>}
              {l.dot && <span className="h-[7px] w-[7px] rounded-full bg-brand-600" aria-hidden />}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <div className="hidden items-center gap-2 sm:flex">
            <CountIcon href="/messages" label="Messages" count={messageCount} icon={MessageSquare} />
            <CountIcon href="/notifications" label="Notifications" count={notificationCount} icon={Bell} />
          </div>
          <span className="mx-2 hidden h-8 w-px bg-line sm:block" aria-hidden />
          {user ? (
            <UserMenu user={user} />
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button href="/login" variant="ghost">
                Login
              </Button>
              <Button href="/register">Sign Up</Button>
            </div>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="cursor-pointer rounded-xl p-2 text-ink hover:bg-brand-50 lg:hidden"
          >
            {mobileOpen ? <X className="h-6 w-6" aria-hidden /> : <Menu className="h-6 w-6" aria-hidden />}
          </button>
        </div>
      </Container>

      {mobileOpen && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-line bg-white lg:hidden">
          <Container className="flex flex-col gap-1 py-4">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={isActive(l.href) ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2 rounded-xl px-4 py-3 font-medium',
                  isActive(l.href) ? 'bg-brand-100 text-brand-700' : 'text-ink hover:bg-page',
                )}
              >
                {l.label}
                {l.isNew && <Badge variant="new" size="sm">New</Badge>}
              </Link>
            ))}
            <div className="mt-2 flex gap-2 border-t border-line pt-4 sm:hidden">
              <Link href="/messages" className="flex-1 rounded-xl bg-page px-4 py-3 text-center text-sm font-medium">
                Messages{messageCount > 0 && ` (${messageCount})`}
              </Link>
              <Link href="/notifications" className="flex-1 rounded-xl bg-page px-4 py-3 text-center text-sm font-medium">
                Notifications{notificationCount > 0 && ` (${notificationCount})`}
              </Link>
            </div>
            {!user && (
              <div className="mt-2 grid grid-cols-2 gap-2 sm:hidden">
                <Button href="/login" variant="outline">
                  Login
                </Button>
                <Button href="/register">Sign Up</Button>
              </div>
            )}
          </Container>
        </nav>
      )}
    </header>
  );
}
