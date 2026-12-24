import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ChatApp } from '@/components/messages/ChatApp';
import { Container } from '@/components/site/Container';
import { EmptyState } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { getConversationThread, listConversations, type ConversationSummary } from '@/lib/db';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Messages | jobpi', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Messages (README 4.8, design 06). `?c=<id>` opens a thread. */
export default async function MessagesPage(props: { searchParams: Promise<{ c?: string }> }) {
  const searchParams = await props.searchParams;
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/messages');
  if (user.role !== 'student' && user.role !== 'employer') redirect('/dashboard');
  const token = (await getSessionToken())!;

  let conversations: ConversationSummary[];
  try {
    conversations = await listConversations(token);
  } catch {
    return (
      <Container className="py-10">
        <EmptyState title="Messages load kora gelo na" description="Server-e somossa. Ektu pore abar chesta koro." />
      </Container>
    );
  }
  const wanted = typeof searchParams.c === 'string' ? searchParams.c : null;
  const thread = wanted ? await getConversationThread(token, wanted).catch(() => null) : null;

  return (
    <div className="flex-1 bg-page py-6">
      <Container>
        <ChatApp me={user.id} role={user.role} initialConversations={conversations} initialThread={thread} />
      </Container>
    </div>
  );
}
