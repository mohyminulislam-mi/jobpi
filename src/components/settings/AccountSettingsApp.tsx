'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, Cpu, Eye, Loader2, Phone, Plus, Settings, ShieldCheck, Smartphone, Users, type LucideIcon } from 'lucide-react';
import { NotificationSettingsCard } from '@/components/notifications/NotificationSettingsCard';
import { Button, Input, Modal, Toggle } from '@/components/ui';
import { cn } from '@/lib/cn';
import { timeAgo } from '@/lib/format';
import type { AccountSession, AccountState, NotificationSettings } from '@/lib/types';
import { meRequest, passwordStrength } from './account';
import { PrivacyForm } from './PrivacyForm';

type SectionKey = 'general' | 'password' | 'two-factor' | 'sessions' | 'notifications' | 'privacy';

const SECTIONS: { key: SectionKey; label: string; icon: LucideIcon }[] = [
  { key: 'general', label: 'General', icon: Users },
  { key: 'password', label: 'Password', icon: ShieldCheck },
  { key: 'two-factor', label: 'Two-Factor Auth', icon: Phone },
  { key: 'sessions', label: 'Active Sessions', icon: Eye },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'privacy', label: 'Privacy', icon: Settings },
];

function Card({ id, title, subtitle, children }: { id: SectionKey; title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 rounded-2xl border border-line bg-white p-6 shadow-card sm:p-[30px]">
      <h2 id={`${id}-title`} className={cn('font-bold leading-7 tracking-[-0.01em] text-ink', subtitle ? 'text-[22px]' : 'text-[19px]')}>
        {title}
      </h2>
      {subtitle && <p className="mt-0.5 text-[15px] text-ink-muted">{subtitle}</p>}
      <div className={subtitle ? 'mt-6' : 'mt-3'}>{children}</div>
    </section>
  );
}

/** Label on the left, control on the right (design 18 Change Password). */
function Row({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 sm:grid-cols-[13rem_1fr] sm:items-start sm:gap-8">
      <label htmlFor={htmlFor} className="font-semibold text-ink sm:pt-3">
        {label}
      </label>
      <div>{children}</div>
    </div>
  );
}

function Status({ status }: { status: { error: boolean; text: string } | null }) {
  return (
    <p aria-live="polite" className={cn('text-sm', status?.error ? 'text-danger' : 'text-brand-700')}>
      {status?.text ?? ''}
    </p>
  );
}

/* ------------------------------------------------------------- General */

/** SMS code → phoneVerified (Step 24): needed for SMS alerts and password reset by SMS. */
function PhoneVerify({ onVerified }: { onVerified: () => void }) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ error: boolean; text: string } | null>(null);

  async function send() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await meRequest<{ simulated?: boolean; verified?: boolean }>('phone/send-code', { method: 'POST', body: {} });
      if (r?.verified) return onVerified();
      setSent(true);
      setMsg({ error: false, text: `6 digit code পাঠানো হয়েছে (10 minute)।${r?.simulated ? ' Dev: SMS gateway নেই — code server log-এ।' : ''}` });
    } catch (err) {
      setMsg({ error: true, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setBusy(true);
    setMsg(null);
    try {
      await meRequest('phone/verify', { method: 'POST', body: { code: code.trim() } });
      onVerified();
    } catch (err) {
      setMsg({ error: true, text: (err as Error).message });
      setBusy(false);
    }
  }

  return (
    <div className="mt-2 rounded-xl bg-amber-50 px-4 py-3 text-sm">
      <p className="font-semibold text-amber-800">Mobile verify করা হয়নি — SMS alert আর SMS দিয়ে password reset-এর জন্য লাগবে।</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {sent && (
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="6 digit code"
            aria-label="SMS code"
            className="h-10 w-36 rounded-xl border border-line bg-white px-3 tracking-[0.25em] outline-none focus:border-brand-500"
          />
        )}
        {sent && (
          <Button type="button" size="sm" disabled={busy || code.length !== 6} onClick={() => void verify()}>
            Verify
          </Button>
        )}
        <Button type="button" size="sm" variant={sent ? 'ghost' : 'outline'} disabled={busy} onClick={() => void send()}>
          {sent ? 'আবার পাঠাও' : 'SMS code পাঠাও'}
        </Button>
      </div>
      {msg && <p role={msg.error ? 'alert' : 'status'} className={cn('mt-2 text-xs', msg.error ? 'text-danger' : 'text-amber-800')}>{msg.text}</p>}
    </div>
  );
}

function GeneralCard({ state, onState }: { state: AccountState; onState: (s: AccountState) => void }) {
  const a = state.account;
  const [username, setUsername] = useState(a.username);
  const [email, setEmail] = useState(a.email);
  const [phone, setPhone] = useState(a.phone);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null);
  const contactChanged = email.trim().toLowerCase() !== a.email || phone.trim() !== a.phone;
  // Google-only accounts have no password: the server asks for a fresh login instead
  const needsPassword = contactChanged && a.hasPassword !== false;
  const changed = contactChanged || username.trim().toLowerCase() !== a.username;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const next = await meRequest<AccountState>('account/general', {
        method: 'PUT',
        body: { username, email, phone, ...(needsPassword ? { currentPassword: password } : {}) },
      });
      onState(next);
      setUsername(next.account.username);
      setEmail(next.account.email);
      setPhone(next.account.phone);
      setPassword('');
      setStatus({ error: false, text: 'Saved.' });
    } catch (err) {
      setStatus({ error: true, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card id="general" title="General" subtitle="Login-এর email / mobile আর profile link।">
      <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
        <Row label="Username" htmlFor="set-username">
          <div className="flex h-12 items-center overflow-hidden rounded-xl border border-line bg-white focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100">
            <span className="hidden h-full items-center border-r border-line bg-page px-3 text-sm text-ink-muted sm:flex">jobpi.com.bd/u/</span>
            <input
              id="set-username"
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              maxLength={30}
              autoComplete="username"
              className="h-full min-w-0 flex-1 border-0 bg-transparent px-3 text-ink outline-none"
            />
          </div>
          <p className="mt-1.5 text-xs text-ink-muted">a–z, 0–9 আর -। বদলালে পুরোনো profile link আর কাজ করবে না।</p>
        </Row>
        <Row label="Email" htmlFor="set-email">
          <Input id="set-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} autoComplete="email" />
        </Row>
        <Row label="Mobile" htmlFor="set-phone">
          <Input
            id="set-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={14}
            autoComplete="tel"
            hint={a.phoneVerified && phone === a.phone ? 'Verified via OTP ✓' : phone !== a.phone ? 'Save করার পর SMS code দিয়ে verify করো।' : undefined}
          />
          {a.phone && !a.phoneVerified && phone === a.phone && (
            <PhoneVerify onVerified={() => onState({ ...state, account: { ...a, phoneVerified: true } })} />
          )}
        </Row>
        {needsPassword && (
          <Row label="Current password" htmlFor="set-general-pw">
            <Input
              id="set-general-pw"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              hint="Email বা mobile বদলাতে password লাগবে।"
            />
          </Row>
        )}
        <div className="flex flex-wrap items-center gap-4 sm:pl-[15rem]">
          <Button type="submit" disabled={busy || !changed}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            Save Changes
          </Button>
          <Status status={status} />
        </div>
      </form>
    </Card>
  );
}

/* ------------------------------------------------------------ Password */

function PasswordCard({ hasPassword, onChanged }: { hasPassword: boolean; onChanged: () => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null);
  const strength = passwordStrength(next);
  const mismatch = confirm.length > 0 && confirm !== next;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (next.length < 8 || !/\d/.test(next)) return setStatus({ error: true, text: 'নতুন password কমপক্ষে 8 অক্ষর আর 1টা number।' });
    if (next !== confirm) return setStatus({ error: true, text: 'Confirm password মেলেনি।' });
    setBusy(true);
    setStatus(null);
    try {
      // The proxy puts the fresh token in the cookie; other devices are logged out.
      await meRequest('account/password', { method: 'PUT', body: { ...(hasPassword ? { currentPassword: current } : {}), newPassword: next } });
      setCurrent('');
      setNext('');
      setConfirm('');
      setStatus({ error: false, text: 'Password বদলানো হয়েছে। অন্য সব device থেকে logout করা হয়েছে।' });
      onChanged();
    } catch (err) {
      setStatus({ error: true, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card
      id="password"
      title={hasPassword ? 'Change Password' : 'Set a Password'}
      subtitle={hasPassword ? 'নিরাপত্তার জন্য প্রতি ৬ মাসে password বদলাও।' : 'তুমি Google দিয়ে login করো। Password দিলে mobile / email দিয়েও login করতে পারবে।'}
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
        {hasPassword && (
          <Row label="Current password" htmlFor="pw-current">
            <Input id="pw-current" type="password" icon={ShieldCheck} value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required />
          </Row>
        )}
        <Row label="New password" htmlFor="pw-new">
          <Input id="pw-new" type="password" icon={ShieldCheck} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" maxLength={128} required />
          <div className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden>
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className={cn('h-[5px] rounded-full', i <= strength.score ? (strength.score <= 1 ? 'bg-danger' : strength.score === 2 ? 'bg-amber-400' : 'bg-brand-600') : 'bg-line')} />
            ))}
          </div>
          <p className="mt-1.5 text-xs text-ink-muted">
            {next ? `${strength.label} · ` : ''}At least 8 characters, 1 number
          </p>
        </Row>
        <Row label="Confirm new password" htmlFor="pw-confirm">
          <Input
            id="pw-confirm"
            type="password"
            icon={ShieldCheck}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Must match the new password"
            autoComplete="new-password"
            error={mismatch ? 'Password মেলেনি।' : undefined}
            required
          />
        </Row>
        <div className="flex flex-wrap items-center gap-4 sm:pl-[15rem]">
          <Button type="submit" disabled={busy || (hasPassword && !current) || !next || !confirm}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            Save New Password
          </Button>
          {hasPassword && (
            <Link href="/forgot-password" className="text-sm font-semibold text-brand-600 hover:underline">
              Forgot password?
            </Link>
          )}
        </div>
        <Status status={status} />
      </form>
    </Card>
  );
}

/* ------------------------------------------------------------ Sessions */

const isPhone = (s: AccountSession) => /Android|iOS|Jobpi App/.test(s.device);

function SessionsCard({ state, onState }: { state: AccountState; onState: (s: AccountState) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null);

  async function logout(id: string) {
    setBusy(id);
    setStatus(null);
    try {
      await meRequest(`account/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
      onState({ ...state, sessions: state.sessions.filter((s) => s.id !== id) });
    } catch (err) {
      setStatus({ error: true, text: (err as Error).message });
    } finally {
      setBusy(null);
    }
  }

  async function logoutOthers() {
    setBusy('others');
    setStatus(null);
    try {
      onState(await meRequest<AccountState>('account/sessions/revoke-others', { method: 'POST' }));
      setStatus({ error: false, text: 'অন্য সব device থেকে logout করা হয়েছে।' });
    } catch (err) {
      setStatus({ error: true, text: (err as Error).message });
    } finally {
      setBusy(null);
    }
  }

  const others = state.sessions.filter((s) => !s.current).length;

  return (
    <Card id="sessions" title="Active Sessions">
      <ul className="divide-y divide-line">
        {state.sessions.map((s) => {
          const Icon = isPhone(s) ? Smartphone : Cpu;
          return (
            <li key={s.id} className="flex items-center gap-3.5 py-3.5 first:pt-0 last:pb-0">
              <Icon className={cn('h-6 w-6 shrink-0', s.current ? 'text-brand-600' : 'text-ink-muted')} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold leading-5 text-ink">{s.device}</p>
                <p className="text-[13px] text-ink-muted">
                  {[s.ip, s.current ? 'This device' : timeAgo(s.lastSeenAt)].filter(Boolean).join(' · ')}
                </p>
              </div>
              {s.current ? (
                <span className="rounded-lg bg-brand-100 px-[9px] py-1 text-xs font-semibold text-brand-700">Active now</span>
              ) : (
                <Button variant="outline" size="sm" disabled={busy !== null} onClick={() => logout(s.id)}>
                  {busy === s.id && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  Log out
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {others > 1 && (
        <Button variant="ghost" className="mt-4 text-danger" disabled={busy !== null} onClick={logoutOthers}>
          {busy === 'others' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Log out all other devices ({others})
        </Button>
      )}
      <Status status={status} />
    </Card>
  );
}

/* -------------------------------------------------------------- Delete */

function DeleteAccountModal({ open, hasPassword, onClose }: { open: boolean; hasPassword: boolean; onClose: () => void }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await meRequest('account', { method: 'DELETE', body: { password, confirm } });
      // The token is already dead on the server; this clears the cookie.
      await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
      router.push('/');
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Delete account" description="এই কাজ আর ফেরানো যাবে না।">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <ul className="list-disc space-y-1 rounded-xl bg-red-50 py-3 pl-8 pr-4 text-sm text-danger">
          <li>Profile, CV, photo, saved job, notification, AI chat আর post মুছে যাবে।</li>
          <li>Company-র কাছে থাকা application-এ নাম &quot;Deleted user&quot; দেখাবে।</li>
          <li>এই email / mobile দিয়ে আবার নতুন account খোলা যাবে।</li>
        </ul>
        {hasPassword && (
          <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        )}
        <Input label='Confirm করতে "DELETE" লেখো' value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" required />
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" disabled={busy || (hasPassword && !password) || confirm !== 'DELETE'}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            Delete my account
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/* ----------------------------------------------------------------- App */

/**
 * Account Settings (README 4.10, design 18): section nav on the left (jumps
 * to the card), every card stacked on the right, Delete account at the bottom
 * of the nav. Each card saves on its own.
 */
export function AccountSettingsApp({
  initial,
  notifications,
  technology,
  openToWork,
}: {
  initial: AccountState;
  notifications: NotificationSettings | null;
  technology?: string;
  /** Students with a profile: Open to work in Privacy (null otherwise). */
  openToWork: boolean | null;
}) {
  const [state, setState] = useState(initial);
  const [active, setActive] = useState<SectionKey>('general');
  const [deleting, setDeleting] = useState(false);
  const role = state.account.role === 'employer' ? 'employer' : 'student';

  // Highlight the last card whose top has passed the sticky header.
  useEffect(() => {
    const onScroll = () => {
      let current: SectionKey = SECTIONS[0].key;
      for (const s of SECTIONS) {
        const el = document.getElementById(s.key);
        if (el && el.getBoundingClientRect().top <= 140) current = s.key;
      }
      // Scrolled to the bottom: the last card, even if it never reaches the top.
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = SECTIONS[SECTIONS.length - 1].key;
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  async function refresh() {
    setState(await meRequest<AccountState>('account').catch(() => state));
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-7">
      <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
        <nav aria-label="Settings sections" className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-0 lg:overflow-visible lg:rounded-2xl lg:border lg:border-line lg:bg-white lg:p-2.5 lg:shadow-card">
          {SECTIONS.map((s) => (
            <a
              key={s.key}
              href={`#${s.key}`}
              onClick={() => setActive(s.key)}
              aria-current={active === s.key ? 'true' : undefined}
              className={cn(
                'flex shrink-0 cursor-pointer items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold leading-[22px] transition-colors lg:px-3.5',
                active === s.key ? 'bg-brand-100 text-brand-700' : 'border border-line bg-white text-ink-soft hover:bg-page lg:border-0',
              )}
            >
              <s.icon className="h-[18px] w-[18px]" aria-hidden />
              {s.label}
            </a>
          ))}
        </nav>
        <button
          type="button"
          onClick={() => setDeleting(true)}
          className="hidden cursor-pointer items-center gap-2 self-start px-5 py-2 text-[15px] font-semibold text-danger hover:underline lg:inline-flex"
        >
          <Plus className="h-4 w-4 rotate-45" aria-hidden /> Delete account
        </button>
      </aside>

      <div className="flex min-w-0 flex-col gap-6">
        <GeneralCard state={state} onState={setState} />
        <PasswordCard hasPassword={state.account.hasPassword !== false} onChanged={refresh} />
        <section id="two-factor" aria-labelledby="two-factor-title" className="flex scroll-mt-24 items-center justify-between gap-6 rounded-2xl border border-line bg-white p-6 shadow-card sm:px-[30px]">
          <div>
            <h2 id="two-factor-title" className="flex flex-wrap items-center gap-2.5 text-[19px] font-bold leading-7 tracking-[-0.01em] text-ink">
              Two-Factor Authentication
              <span className="rounded-lg bg-amber-100 px-[9px] py-1 text-xs font-semibold leading-4 tracking-normal text-amber-700">শীঘ্রই আসছে — SMS চালু হলে</span>
            </h2>
            <p className="mt-0.5 text-sm text-ink-muted">Login-এর সময় SMS OTP চাওয়া হবে</p>
          </div>
          <Toggle checked={false} disabled label="Two-factor authentication" className="[&>div:first-child]:sr-only" />
        </section>
        <SessionsCard state={state} onState={setState} />
        {notifications ? (
          <NotificationSettingsCard initial={notifications} role={role} technology={technology} sectionId="notifications" showApp={false} />
        ) : (
          <Card id="notifications" title="Notifications" subtitle="Settings load করা গেল না। পরে আবার চেষ্টা করো।">
            <span />
          </Card>
        )}
        <Card id="privacy" title="Privacy">
          <PrivacyForm initial={state.account.privacy} openToWork={openToWork} showSearchable={role === 'student'} />
        </Card>
        <button
          type="button"
          onClick={() => setDeleting(true)}
          className="inline-flex cursor-pointer items-center gap-2 self-start px-2 py-2 text-[15px] font-semibold text-danger hover:underline lg:hidden"
        >
          <Plus className="h-4 w-4 rotate-45" aria-hidden /> Delete account
        </button>
      </div>

      <DeleteAccountModal open={deleting} hasPassword={state.account.hasPassword !== false} onClose={() => setDeleting(false)} />
    </div>
  );
}
