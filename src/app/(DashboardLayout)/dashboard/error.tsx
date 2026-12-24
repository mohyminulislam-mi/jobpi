'use client';

import { ErrorView, type RouteError } from '@/components/site/ErrorView';

export default function RouteErrorPage({ error, reset }: { error: RouteError; reset: () => void }) {
  return <ErrorView error={error} reset={reset} homeHref="/dashboard" homeLabel="Dashboard e jao" />;
}
