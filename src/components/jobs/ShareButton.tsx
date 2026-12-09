'use client';

import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { cn } from '@/lib/cn';

/** Native share sheet on phones; copies the link elsewhere and shows a tick. */
export function ShareButton({ title, path, className }: { title: string; path: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = new URL(path, window.location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // User cancelled or share failed: fall back to copy.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link', url);
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      aria-label={copied ? 'Link copied' : 'Share'}
      className={cn(
        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors',
        copied ? 'border-brand-600 bg-brand-50 text-brand-600' : 'border-line bg-white text-ink-muted hover:text-ink',
        className,
      )}
    >
      {copied ? <Check className="h-4 w-4" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
      <span role="status" className="sr-only">
        {copied ? 'Link copied' : ''}
      </span>
    </button>
  );
}
