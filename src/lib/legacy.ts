/**
 * TEMPORARY. Maps the new API shapes to what the pre-redesign pages render
 * (old feed). Delete together with that page in Step 4.6.
 */
import type { PostWithAuthor } from './db';

export interface LegacyPost {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  likes: number;
  comments: number;
  createdAt: string;
}

export function toLegacyPost(p: PostWithAuthor): LegacyPost {
  const name = p.company?.name ?? p.author.name;
  return {
    id: p.id,
    authorId: p.authorId,
    authorName: name,
    authorAvatar: p.author.avatar ?? `https://placehold.co/96x96/00A86B/fff?text=${encodeURIComponent(name[0] ?? '?')}`,
    content: p.content,
    likes: p.reactions,
    comments: p.comments,
    createdAt: p.createdAt,
  };
}
