import { SearchX } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { Button, EmptyState } from '@/components/ui';

export default function JobNotFound() {
  return (
    <Container className="py-20">
      <EmptyState
        icon={SearchX}
        title="এই job-টা পাওয়া যাচ্ছে না"
        description="Job-টা হয়তো বন্ধ হয়ে গেছে বা employer সরিয়ে নিয়েছে।"
        action={
          <Button href="/jobs" variant="primary">
            অন্য job দেখো
          </Button>
        }
      />
    </Container>
  );
}
