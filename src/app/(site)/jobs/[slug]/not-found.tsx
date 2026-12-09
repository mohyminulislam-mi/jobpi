import { SearchX } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { Button, EmptyState } from '@/components/ui';

export default function JobNotFound() {
  return (
    <Container className="py-20">
      <EmptyState
        icon={SearchX}
        title="Ei job-ta pawa jacche na"
        description="Job-ta hoyto bondho hoye geche ba employer sorie niyeche."
        action={
          <Button href="/jobs" variant="primary">
            Onno job dekho
          </Button>
        }
      />
    </Container>
  );
}
