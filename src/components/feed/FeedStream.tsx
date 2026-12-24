'use client';

import { useState, type ReactNode } from 'react';
import { Loader2, MessageSquareDashed } from 'lucide-react';
import { AdSlot, Button, EmptyState, type Ad } from '@/components/ui';
import type { FeedPage, FeedPost } from '@/lib/types';
import { Composer, type ShareableJob } from './Composer';
import { PostCard, type FeedViewer } from './PostCard';
import { feedRequest } from './shared';

interface Props {
  initial: FeedPage;
  /** Query for "Load more" (view, tag, tech, author). */
  query: Record<string, string>;
  viewer: FeedViewer;
  /** Share link target, shown on top. */
  focusPost: FeedPost | null;
  jobs?: ShareableJob[];
  /** F-01 sponsored post after the first post. */
  ad: Ad | null;
  /** Shown when the tab has no posts. */
  empty: { title: string; description?: string; action?: ReactNode };
  /** Tabs and filter notes, between the composer and the posts. */
  header?: ReactNode;
  /** The composer only on tabs where a new post would show up. */
  showComposer: boolean;
}

/** Composer + tabs + posts + "Load more". New posts go on top at once. */
export function FeedStream({ initial, query, viewer, focusPost, jobs, ad, empty, header, showComposer }: Props) {
  const [posts, setPosts] = useState<FeedPost[]>(() =>
    focusPost ? [focusPost, ...initial.items.filter((p) => p.id !== focusPost.id)] : initial.items,
  );
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadMore = async () => {
    if (!cursor) return;
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ ...query, before: cursor });
      const page = await feedRequest<FeedPage>(`/api/feed?${qs}`);
      setPosts((prev) => [...prev, ...page.items.filter((p) => !prev.some((x) => x.id === p.id))]);
      setCursor(page.nextCursor);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const remove = (id: string) => setPosts((prev) => prev.filter((p) => p.id !== id));

  return (
    <div className="space-y-5">
      {showComposer && (
        <Composer
          loggedIn={viewer.loggedIn}
          canWrite={viewer.canWrite}
          me={{ name: viewer.name, avatar: viewer.avatar }}
          jobs={jobs}
          onPosted={(post) => setPosts((prev) => [post, ...prev])}
        />
      )}
      {header}

      {posts.length === 0 ? (
        <EmptyState icon={MessageSquareDashed} title={empty.title} description={empty.description} action={empty.action} />
      ) : (
        posts.map((post, i) => (
          <div key={post.id} className="space-y-5">
            <PostCard post={post} viewer={viewer} focused={post.id === focusPost?.id} onRemove={remove} />
            {i === 0 && <AdSlot slotId="F-01" sizeLabel="Sponsored post" layout="banner" ad={ad} />}
          </div>
        ))
      )}

      {error && (
        <p role="alert" className="text-center text-sm text-danger">
          {error}
        </p>
      )}
      {cursor && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={loadMore} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            Load more posts
          </Button>
        </div>
      )}
      {!cursor && posts.length > 3 && <p className="text-center text-sm text-ink-muted">সব post দেখা শেষ 🎉</p>}
    </div>
  );
}
