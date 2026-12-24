'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { BellRing, Check, Loader2, MessageSquare, Plus } from 'lucide-react';
import { Button } from '@/components/ui';
import { meRequest } from '@/components/settings/account';
import { cn } from '@/lib/cn';

interface Props {
  companyId: string;
  loggedIn: boolean;
  following: boolean;
  canFollow: boolean;
  canMessage: boolean;
  isStaff: boolean;
}

function useLogin() {
  const router = useRouter();
  const path = usePathname();
  return () => router.push(`/login?next=${encodeURIComponent(path)}`);
}

const FOLLOW_EVENT = 'jobpi:company-follow';

/** Follow state is shared by the header button and the "Get job alerts" card. */
function useFollow(companyId: string, loggedIn: boolean, initial: boolean) {
  const [following, setFollowing] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const login = useLogin();
  useEffect(() => {
    const sync = (e: Event) => setFollowing((e as CustomEvent<boolean>).detail);
    window.addEventListener(FOLLOW_EVENT, sync);
    return () => window.removeEventListener(FOLLOW_EVENT, sync);
  }, []);
  async function toggle() {
    if (!loggedIn) return login();
    setBusy(true);
    setError('');
    try {
      const r = await meRequest<{ following: boolean }>('follow', { body: { targetType: 'company', targetId: companyId } });
      setFollowing(r.following);
      window.dispatchEvent(new CustomEvent(FOLLOW_EVENT, { detail: r.following }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return { following, busy, error, toggle };
}

/** Follow + Message HR (design 21 header). HR chat opens the thread of the visitor's application. */
export function CompanyActions({ companyId, loggedIn, following: initial, canFollow, canMessage, isStaff }: Props) {
  const router = useRouter();
  const login = useLogin();
  const follow = useFollow(companyId, loggedIn, initial);
  const [msgBusy, setMsgBusy] = useState(false);
  const [msgError, setMsgError] = useState('');

  async function message() {
    if (!loggedIn) return login();
    if (!canMessage) {
      setMsgError('এই company-তে apply করলে তারপর HR-কে message করতে পারবে।');
      return;
    }
    setMsgBusy(true);
    setMsgError('');
    try {
      const r = await meRequest<{ id: string }>(`companies/${encodeURIComponent(companyId)}/message`, { method: 'POST' });
      router.push(`/messages?c=${encodeURIComponent(r.id)}`);
    } catch (e) {
      setMsgError((e as Error).message);
      setMsgBusy(false);
    }
  }

  if (isStaff) {
    return (
      <Button href="/employer/jobs" variant="outline">
        Manage jobs
      </Button>
    );
  }
  const error = follow.error || msgError;
  return (
    <div className="flex flex-col items-start gap-2 md:items-end">
      <div className="flex gap-3">
        {(canFollow || !loggedIn) && (
          <Button variant="outline" onClick={follow.toggle} disabled={follow.busy} aria-pressed={follow.following} icon={follow.following ? Check : Plus}>
            {follow.following ? 'Following' : 'Follow'}
          </Button>
        )}
        <Button onClick={message} disabled={msgBusy} icon={msgBusy ? undefined : MessageSquare}>
          {msgBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Message HR
        </Button>
      </div>
      {error && (
        <p role="alert" className="max-w-xs text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Dark "Hiring now · N open jobs · Get job alerts" card. Alerts = following the company. */
export function JobAlertCard({ companyId, loggedIn, following: initial, canFollow, openJobs }: Omit<Props, 'canMessage' | 'isStaff'> & { openJobs: number }) {
  const follow = useFollow(companyId, loggedIn, initial);
  return (
    <section className="rounded-2xl bg-forest p-6 text-white">
      <p className="text-[15px] font-semibold leading-5 text-lime">Hiring now</p>
      <p className="mt-1 text-[28px] font-extrabold leading-10 tracking-[-0.02em]">
        {openJobs} open job{openJobs === 1 ? '' : 's'}
      </p>
      {(canFollow || !loggedIn) && (
        <button
          type="button"
          onClick={follow.toggle}
          disabled={follow.busy}
          aria-pressed={follow.following}
          className={cn(
            'mt-3 flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] text-sm font-semibold transition-colors disabled:opacity-60',
            follow.following ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-lime text-forest hover:bg-lime-dark',
          )}
        >
          {follow.following ? <Check className="h-4 w-4" aria-hidden /> : <BellRing className="h-4 w-4" aria-hidden />}
          {follow.following ? 'Job alerts on' : 'Get job alerts'}
        </button>
      )}
      {follow.error && <p role="alert" className="mt-2 text-sm text-red-200">{follow.error}</p>}
    </section>
  );
}
