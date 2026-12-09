'use client';

import { useState } from 'react';
import { Bell } from 'lucide-react';
import { Button, Modal } from '@/components/ui';

export function ModalDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" icon={Bell} onClick={() => setOpen(true)}>
        Open modal
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Remind before deadline"
        description="SAE (Civil) — PWD · Deadline 09 Dec"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Set reminder</Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">Deadline-er 3 din ar 1 din age SMS o notification pabe।</p>
      </Modal>
    </>
  );
}
