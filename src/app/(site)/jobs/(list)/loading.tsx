import { Container } from '@/components/site/Container';
import { JobCardSkeleton, Skeleton } from '@/components/ui';

/** First load of /jobs. Filter changes keep the old list dimmed instead (FilterNav). */
export default function Loading() {
  return (
    <div className="bg-page pb-20 pt-6 sm:pt-8">
      <Container>
        <Skeleton className="h-16 w-full rounded-2xl" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)_300px]">
          <Skeleton className="hidden h-[640px] rounded-2xl lg:block" />
          <div className="space-y-5">
            <Skeleton className="h-9 w-2/3" />
            <Skeleton className="h-8 w-1/2" />
            {Array.from({ length: 4 }, (_, i) => (
              <JobCardSkeleton key={i} />
            ))}
          </div>
          <div className="hidden space-y-5 xl:block">
            <Skeleton className="h-56 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        </div>
      </Container>
    </div>
  );
}
