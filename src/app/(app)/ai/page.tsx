import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AskAiApp } from '@/components/ai/AskAiApp';
import { Container } from '@/components/site/Container';
import { EmptyState } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { TECHNOLOGY_BY_KEY } from '@/lib/constants';
import { getAiChat, getAiUsage, getCircularBySlug, getJobBySlug, listAiChats } from '@/lib/db';
import { getViewer } from '@/lib/session';

export const metadata: Metadata = { title: 'Ask AI | jobpi', robots: { index: false } };
export const dynamic = 'force-dynamic';

type Search = { c?: string; job?: string; circular?: string; mode?: string; q?: string };
const one = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 200) : undefined);

/**
 * Ask AI (README 4.7, design 05). `?c=<chat>` opens a chat; `?job=<slug>` /
 * `?circular=<slug>` (Ask AI / Prepare with AI buttons) start one about that
 * listing with a prefilled question; `?q=` prefills the box.
 */
export default async function AskAiPage(props: { searchParams: Promise<Search> }) {
  const searchParams = await props.searchParams;
  const viewer = await getViewer();
  if (!viewer) redirect('/login?next=/ai');
  const { user, profile } = viewer;
  if (user.role !== 'student' && user.role !== 'employer') redirect('/dashboard');
  const token = (await getSessionToken())!;

  const chatId = one(searchParams.c);
  const jobSlug = one(searchParams.job);
  const circularSlug = one(searchParams.circular);

  const [chats, usage, chat, job, circular] = await Promise.all([
    listAiChats(token).catch(() => null),
    getAiUsage(token).catch(() => null),
    chatId ? getAiChat(token, chatId).catch(() => null) : null,
    jobSlug ? getJobBySlug(jobSlug).catch(() => null) : null,
    circularSlug ? getCircularBySlug(circularSlug).catch(() => null) : null,
  ]);
  if (!chats || !usage) {
    return (
      <Container className="py-10">
        <EmptyState title="Ask AI load kora gelo na" description="Server-e somossa. Ektu pore abar chesta koro." />
      </Container>
    );
  }

  let draft = one(searchParams.q) ?? '';
  let context: { job?: string; circular?: string; label?: string } | null = null;
  if (!chat && job) {
    context = { job: job.slug, label: job.title };
    draft ||=
      searchParams.mode === 'prep'
        ? `"${job.title}" (${job.company.name}) job-er interview-er jonno amake prepare koro — ki ki prosno ashte pare?`
        : `"${job.title}" (${job.company.name}) job-ta ki amar jonno thik? Apply korar age ki ki dekhbo?`;
  } else if (!chat && circular) {
    context = { circular: circular.slug, label: circular.title };
    draft ||= `"${circular.title}" (${circular.org}) circular-er exam prep kivabe korbo? Syllabus ar 5ta MCQ dao.`;
  }

  return (
    <div className="flex-1 bg-page py-6">
      <Container>
        <AskAiApp
          firstName={user.name.split(' ')[0] || user.name}
          technology={profile ? TECHNOLOGY_BY_KEY[profile.technology].label : null}
          initialChats={chats}
          initialChat={chat}
          usage={usage}
          context={context}
          draft={draft}
        />
      </Container>
    </div>
  );
}
