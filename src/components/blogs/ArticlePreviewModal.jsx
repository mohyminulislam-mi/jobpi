"use client";

import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { BLOG_CATEGORIES } from "@/components/blog/shared";

/**
 * The article as readers will see it, unsaved changes included.
 * content is what CKEditor (or the server's sanitiser) produced: no scripts or event handlers.
 */
export default function ArticlePreviewModal({ open, onClose, values, coverUrl, liveSlug }) {
  const category = BLOG_CATEGORIES.find((c) => c.key === values.category);
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Preview"
      footer={
        liveSlug && (
          <Button size="sm" variant="outline" icon={ExternalLink} href={`/blog/${liveSlug}`} target="_blank">
            Live page দেখো
          </Button>
        )
      }
    >
      <article>
        {category && <span className={`inline-block rounded-lg px-[9px] py-1 text-xs font-bold ${category.tint} ${category.chip}`}>{category.label}</span>}
        <h3 className="mt-2 text-[28px] font-extrabold leading-[1.3] tracking-[-0.025em] text-forest">{values.title || "Untitled"}</h3>
        <p className="mt-1.5 text-sm text-ink-muted">{values.authorName}</p>
        {coverUrl && <img src={coverUrl} alt={values.coverAlt} className="mt-4 aspect-[2/1] w-full rounded-2xl object-cover" />}
        {values.content ? (
          <div className="blog-content mt-5" dangerouslySetInnerHTML={{ __html: values.content }} />
        ) : (
          <p className="mt-5 text-ink-muted">এখনো কিছু লেখা হয়নি।</p>
        )}
      </article>
    </Modal>
  );
}
