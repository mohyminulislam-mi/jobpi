'use client';

import { useEffect, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCw, ServerCrash } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';

export type RouteError = Error & { digest?: string };

/**
 * Shared body for every error.tsx. In production Next.js hides the real
 * message of a server error; only `digest` reaches the browser. Match it
 * against the server log to find the cause.
 */
export function ErrorView({
  error,
  reset,
  homeHref = '/',
  homeLabel = 'Home e jao',
}: {
  error: RouteError;
  reset: () => void;
  homeHref?: string;
  homeLabel?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    console.error(error);
  }, [error]);

  // reset() alone only re-renders on the client. refresh() also refetches the
  // server components, which is what failed when the API was down.
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return (
    <Container className="flex flex-1 items-center py-20">
      <EmptyState
        className="w-full"
        icon={ServerCrash}
        title="Kichu ekta vul hoyeche"
        description={
          <>
            Page-ta ekhon load kora gelo na. Server hoyto shamoyikvabe bondho. Ektu por abar cheshta koro.
            {error.digest && (
              <span className="mt-2 block text-xs text-ink-subtle">Error code: {error.digest}</span>
            )}
          </>
        }
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={retry} icon={RotateCw} disabled={pending}>
              {pending ? 'Load hocche…' : 'Abar cheshta koro'}
            </Button>
            <Button href={homeHref} variant="outline">
              {homeLabel}
            </Button>
          </div>
        }
      />
    </Container>
  );
}
