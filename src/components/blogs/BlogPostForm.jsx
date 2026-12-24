"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Eye, Landmark, Loader2, Star } from "lucide-react";
import AdvancedSeoPanel from "./AdvancedSeoPanel";
import ArticleDetailsPanel from "./ArticleDetailsPanel";
import ArticlePreviewModal from "./ArticlePreviewModal";
import ArticleSeoPanel from "./ArticleSeoPanel";
import BlogTabs from "./BlogTabs";
import CoverImageField from "./CoverImageField";
import FaqPanel from "./FaqPanel";
import PublishPanel from "./PublishPanel";
import TagsField from "./TagsField";
import { cardClass, cardTitleClass, inputClass, labelClass, selectClass } from "./formStyles";
import { AdminHeader } from "@/components/dashboard/adminUi";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Choice";
import { createBlog, updateBlog } from "@/lib/api/blogs";
import { fromDhakaInput, isArticleLive, toDhakaInput } from "@/lib/articleStatus";
import { slugify } from "@/lib/slugify";
import { apiRequest } from "@/lib/api";
import { BLOG_CATEGORIES } from "@/components/blog/shared";
import { useToast } from "@/lib/toastContext";

// CKEditor needs the browser, so it is loaded on the client only
const BlogEditor = dynamic(() => import("./BlogEditor"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[380px] items-center justify-center text-sm text-ink-muted">
      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      Loading editor...
    </div>
  ),
});

// Public blog categories (design 09) — key is stored, label shown
const CATEGORIES = BLOG_CATEGORIES.map((c) => ({ value: c.key, label: c.label }));

const hasText = (html = "") =>
  Boolean(html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, "").trim());

const splitList = (text) =>
  text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

function toFormState(blog) {
  return {
    title: blog?.title || "",
    slug: blog?.slug || "",
    content: blog?.content || "",
    category: blog?.category || "",
    tags: Array.isArray(blog?.tags) ? blog.tags.join(", ") : "",
    excerpt: blog?.excerpt || "",
    seoTitle: blog?.seoTitle || "",
    seoDescription: blog?.seoDescription || "",
    focusKeyword: blog?.focusKeyword || "",
    faqs: Array.isArray(blog?.faqs) ? blog.faqs : [],
    authorName: blog?.authorName || "Polytechnic Info Desk",
    featured: Boolean(blog?.featured),
    circularId: blog?.circularId || "",
    coverAlt: blog?.coverAlt || "",
    sources: Array.isArray(blog?.sources) ? blog.sources : [],
    factCheckedAt: blog?.factCheckedAt ? blog.factCheckedAt.slice(0, 10) : "",
    reviewedBy: blog?.reviewedBy || "",
    reviewerRole: blog?.reviewerRole || "",
    technologies: Array.isArray(blog?.technologies) ? blog.technologies : [],
    // With titles for the picker (EditBlogClient); only the ids are sent
    relatedPosts: blog?.relatedPostsInfo || [],
    ctaType: blog?.ctaType || "none",
    secondaryKeywords: Array.isArray(blog?.secondaryKeywords) ? blog.secondaryKeywords.join(", ") : "",
    canonicalUrl: blog?.canonicalUrl || "",
    noindex: Boolean(blog?.noindex),
    ogTitle: blog?.ogTitle || "",
    ogDescription: blog?.ogDescription || "",
    ogImage: blog?.ogImage || "",
    // <input type="datetime-local"> value, Dhaka time
    scheduleAt: isArticleLive(blog) ? "" : toDhakaInput(blog?.publishedAt),
    majorUpdate: false,
  };
}

// blogId + initialData → edit mode, otherwise create mode
export default function BlogPostForm({ blogId = null, initialData = null }) {
  const router = useRouter();
  const toast = useToast();
  const isEdit = Boolean(blogId);

  const [form, setForm] = useState(() => toFormState(initialData));
  // Last saved version (updated after a Ctrl+S save in edit mode)
  const [savedBlog, setSavedBlog] = useState(initialData);
  // Slug follows the title until the user edits the slug by hand
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [cover, setCover] = useState({ file: null, preview: "", removed: false });
  // "published" | "scheduled" | "draft" while saving, otherwise null
  const [saving, setSaving] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  // What the main button does; starts at where the saved article is
  const [status, setStatus] = useState(() =>
    isArticleLive(initialData) ? "published" : initialData?.status === "scheduled" ? "scheduled" : "draft",
  );

  const savedCoverUrl = cover.removed ? "" : savedBlog?.coverImage?.url || "";
  const coverUrl = cover.preview || savedCoverUrl;
  // Where the saved article is now; a scheduled one is live once its time passed
  const phase = !savedBlog
    ? "new"
    : isArticleLive(savedBlog)
      ? "live"
      : savedBlog.status === "scheduled"
        ? "scheduled"
        : "draft";
  // An unchanged slug is kept as it is: old articles may have a Bangla one
  const cleanSlug = form.slug === savedBlog?.slug ? form.slug : slugify(form.slug);

  const categories =
    form.category && !CATEGORIES.some((c) => c.value === form.category)
      ? [{ value: form.category, label: form.category }, ...CATEGORIES]
      : CATEGORIES;

  // "View Circular" card under the article (design 10)
  const [circulars, setCirculars] = useState([]);
  useEffect(() => {
    apiRequest("/admin/circulars?tab=all")
      .then((r) => setCirculars(r.data.items))
      .catch(() => setCirculars([]));
  }, []);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setDirty(true);
  };

  const updateCover = (next) => {
    setCover(next);
    setDirty(true);
  };

  const handleTitleChange = (value) => {
    setDirty(true);
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: slugTouched ? prev.slug : slugify(value),
    }));
  };

  const handleSlugChange = (value) => {
    setSlugTouched(true);
    updateField("slug", slugify(value, { final: false }));
  };

  const generateSlug = () => {
    const slug = slugify(form.title);
    if (!slug) {
      toast.error("Title-এ English অক্ষর নেই, slug হাতে লিখতে হবে।", "Slug");
      return;
    }
    setSlugTouched(false);
    updateField("slug", slug);
  };

  const validate = (status) => {
    if (!form.title.trim()) return "Please enter a blog title.";
    if (!cleanSlug) return "Please enter a slug in English letters, numbers and hyphens.";
    if (!hasText(form.content)) return "Please write your blog content.";
    if (status === "scheduled" && !fromDhakaInput(form.scheduleAt)) return "Please pick the schedule date and time.";
    return "";
  };

  const buildFormData = (status) => {
    const faqs = form.faqs.filter(
      (faq) => faq.question?.trim() && faq.answer?.trim(),
    );

    const data = new FormData();
    data.append("title", form.title.trim());
    data.append("slug", cleanSlug);
    data.append("content", form.content);
    data.append("category", form.category);
    data.append("tags", JSON.stringify(splitList(form.tags)));
    data.append("excerpt", form.excerpt.trim());
    data.append("seoTitle", form.seoTitle.trim());
    data.append("seoDescription", form.seoDescription.trim());
    data.append("focusKeyword", form.focusKeyword.trim());
    data.append("faqs", JSON.stringify(faqs));
    data.append("authorName", form.authorName.trim());
    data.append("featured", String(form.featured));
    data.append("circularId", form.circularId);
    data.append("coverAlt", form.coverAlt.trim());
    data.append("sources", JSON.stringify(form.sources.filter((s) => s.title.trim() || s.url.trim())));
    data.append("factCheckedAt", form.factCheckedAt);
    data.append("reviewedBy", form.reviewedBy.trim());
    data.append("reviewerRole", form.reviewerRole.trim());
    data.append("technologies", JSON.stringify(form.technologies));
    data.append("relatedPosts", JSON.stringify(form.relatedPosts.map((p) => p._id)));
    data.append("ctaType", form.ctaType);
    data.append("secondaryKeywords", JSON.stringify(splitList(form.secondaryKeywords)));
    data.append("canonicalUrl", form.canonicalUrl.trim());
    data.append("noindex", String(form.noindex));
    data.append("ogTitle", form.ogTitle.trim());
    data.append("ogDescription", form.ogDescription.trim());
    data.append("ogImage", form.ogImage.trim());
    data.append("status", status);
    if (status === "scheduled") data.append("publishedAt", fromDhakaInput(form.scheduleAt));
    if (form.majorUpdate) data.append("majorUpdate", "true");

    if (cover.file) {
      data.append("coverImage", cover.file);
    } else if (isEdit && cover.removed) {
      data.append("removeCoverImage", "true");
    }

    return data;
  };

  // stay=true (Ctrl+S): keep editing instead of going back to the list
  const submit = async (status, { stay = false } = {}) => {
    const error = validate(status);
    if (error) {
      toast.error(error, "Missing information");
      return;
    }

    setSaving(status);

    try {
      const formData = buildFormData(status);
      const result = isEdit
        ? await updateBlog(blogId, formData)
        : await createBlog(formData);

      toast.success(
        result.message ||
          (status === "draft" ? "Draft saved." : status === "scheduled" ? "Blog scheduled." : "Blog published."),
      );
      setDirty(false);

      if (!stay) {
        router.push("/dashboard/blogs");
      } else if (!isEdit) {
        // New blog now exists → continue in edit mode
        router.replace(`/dashboard/blogs/edit/${result.blog._id}`);
      } else {
        setSavedBlog(result.blog);
        setForm((prev) => ({ ...prev, majorUpdate: false }));
        setCover({ file: null, preview: "", removed: false });
        setSaving(null);
      }
    } catch (err) {
      toast.error(err.message || "Something went wrong.");
      setSaving(null);
    }
  };

  // A scheduled article stays scheduled, so pressing Enter in a field never publishes it early.
  // "Draft" on a live article takes it off the site; on any other article the button still publishes.
  const mainAction = status === "scheduled" ? "scheduled" : status === "draft" && phase === "live" ? "draft" : "published";
  const mainLabel =
    mainAction === "scheduled"
      ? phase === "scheduled"
        ? "Save schedule"
        : "Schedule"
      : mainAction === "draft"
        ? "Unpublish"
        : phase === "live"
          ? "Update"
          : "Publish";

  const handleSubmit = (event) => {
    event.preventDefault();
    submit(mainAction);
  };

  // The title grows with its text (long Bangla titles wrap)
  const titleRef = useRef(null);
  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [form.title]);

  // Ctrl+S / Cmd+S: save without changing the status (new blogs → draft)
  // useEffectEvent is React 19-only; a ref that always holds the latest handler does the same on React 18.
  const onSaveShortcutRef = useRef(null);
  onSaveShortcutRef.current = (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.key?.toLowerCase() !== "s") {
      return;
    }
    event.preventDefault();
    if (saving) return;
    submit(phase === "live" ? "published" : phase === "scheduled" ? "scheduled" : "draft", { stay: true });
  };

  useEffect(() => {
    // window (not the form) so it also works in editor fullscreen mode
    const onKeyDown = (event) => onSaveShortcutRef.current(event);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Warn before closing/reloading the tab with unsaved changes
  useEffect(() => {
    if (!dirty) return;

    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const confirmLeave = (event) => {
    if (dirty && !window.confirm("You have unsaved changes. Leave anyway?")) {
      event.preventDefault();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-[1400px] space-y-[18px]">
      <AdminHeader
        crumb="Content › Blog & Pages"
        title={isEdit ? "Edit Post" : "New Post"}
        actions={
          <>
            <Button size="sm" variant="outline" icon={Eye} onClick={() => setPreviewing(true)}>
              Preview
            </Button>
            {phase !== "live" && (
              <Button size="sm" variant="outline" onClick={() => submit("draft")} disabled={Boolean(saving)}>
                {saving === "draft" ? "Saving…" : "Save draft"}
              </Button>
            )}
            <Button size="sm" type="submit" disabled={Boolean(saving)}>
              {saving && saving === mainAction ? "Saving…" : mainLabel}
            </Button>
          </>
        }
      />
      <BlogTabs value="posts" onNavigate={confirmLeave} />

      <div className="grid grid-cols-1 items-start gap-[22px] lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_339px]">
        {/* ===== Main column ===== */}
        <div className="min-w-0 space-y-[22px]">
          <section className="rounded-2xl border border-line bg-white shadow-card">
            <div className="px-5 pb-2 pt-[26px] sm:px-[26px]">
              <textarea
                ref={titleRef}
                id="title"
                rows={1}
                maxLength={200}
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value.replace(/\s*\n\s*/g, " "))}
                onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                placeholder="Post title"
                aria-label="Title"
                aria-required
                className="block w-full resize-none overflow-hidden bg-transparent text-2xl font-extrabold leading-[1.35] tracking-[-0.03em] text-ink outline-none placeholder:text-ink-subtle sm:text-[30px]"
              />
              <div className="mt-1 flex items-center gap-2 text-[13px] text-ink-muted">
                <label htmlFor="slug" className="shrink-0">
                  jobpi.com.bd/blog/
                </label>
                <input
                  id="slug"
                  type="text"
                  maxLength={200}
                  value={form.slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  onBlur={() => {
                    if (cleanSlug !== form.slug) updateField("slug", cleanSlug);
                  }}
                  placeholder="your-post-url"
                  title="English letters, numbers and hyphens only"
                  className="-ml-2 h-7 min-w-0 flex-1 rounded-md bg-transparent outline-none placeholder:text-ink-subtle focus:bg-page focus:px-2"
                />
                <button type="button" onClick={generateSlug} className="shrink-0 cursor-pointer text-xs font-semibold text-brand-700 hover:underline">
                  Generate from title
                </button>
              </div>
              {phase === "live" && cleanSlug !== savedBlog.slug && (
                <p className="mt-1 text-xs text-amber-700">পুরোনো URL থেকে নতুন URL-এ permanent redirect হবে।</p>
              )}
            </div>

            <BlogEditor
              initialData={initialData?.content || ""}
              onChange={(value) => updateField("content", value)}
            />

            <div className="space-y-3.5 px-5 pb-[30px] sm:px-[26px]">
              <p className="flex min-h-[52px] items-center gap-3 rounded-[14px] border border-dashed border-line px-4 py-2 text-sm text-ink-muted">
                <Star className="h-[18px] w-[18px] shrink-0 text-ink" aria-hidden />
                <span>
                  Ad block — <b className="mx-1 font-semibold text-amber-700">B-03 In-article</b> মাঝের H2 heading-এর আগে নিজে থেকেই বসে (কমপক্ষে ২টা H2 লাগবে)
                </span>
              </p>
              <div className="flex min-h-[52px] flex-wrap items-center gap-x-3 rounded-[14px] border border-dashed border-line px-4 py-1.5 text-sm text-ink-muted">
                <Landmark className="h-[18px] w-[18px] shrink-0 text-ink" aria-hidden />
                <label htmlFor="circularId">Embed: Govt circular card —</label>
                <select
                  id="circularId"
                  value={form.circularId}
                  onChange={(e) => updateField("circularId", e.target.value)}
                  title="Article-এর নিচে “View Circular” card"
                  className="select-arrow h-9 min-w-0 flex-1 basis-40 cursor-pointer rounded-lg bg-white font-semibold text-ink outline-none focus:bg-page"
                >
                  <option value="">None</option>
                  {circulars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}{c.orgShort ? ` — ${c.orgShort}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className={cardClass}>
            <div className="flex items-center justify-between">
              <h2 className={cardTitleClass}>
                <label htmlFor="excerpt">Excerpt</label>
              </h2>
              <span className="text-xs text-ink-muted">{form.excerpt.length}/300</span>
            </div>
            <textarea
              id="excerpt"
              rows={3}
              maxLength={300}
              value={form.excerpt}
              onChange={(e) => updateField("excerpt", e.target.value)}
              placeholder="Blog card আর social preview-এর জন্য ছোট summary"
              className={`${inputClass} mt-2.5 resize-none`}
            />
          </section>

          <FaqPanel values={form} onChange={updateField} />

          <ArticleDetailsPanel values={form} onChange={updateField} blogId={blogId} />

          <AdvancedSeoPanel
            values={form}
            onChange={updateField}
            onError={(message) => toast.error(message, "Invalid image")}
          />
        </div>

        {/* ===== Sidebar ===== */}
        <aside className="space-y-5">
          <PublishPanel
            phase={phase}
            publishedAt={savedBlog?.publishedAt}
            dirty={dirty}
            status={status}
            onStatusChange={(value) => {
              setStatus(value);
              setDirty(true);
            }}
            scheduleAt={form.scheduleAt}
            onScheduleAtChange={(value) => {
              updateField("scheduleAt", value);
              if (value) setStatus("scheduled");
            }}
            authorName={form.authorName}
            onAuthorChange={(value) => updateField("authorName", value)}
            majorUpdate={form.majorUpdate}
            onMajorUpdateChange={(value) => updateField("majorUpdate", value)}
          />

          <section className={cardClass}>
            <h2 className={`${cardTitleClass} mb-2.5`}>Featured image</h2>
            <CoverImageField
              imageUrl={coverUrl}
              onSelect={({ file, preview }) => updateCover({ ...cover, file, preview })}
              onRemove={() => updateCover({ file: null, preview: "", removed: true })}
              onError={(message) => toast.error(message, "Invalid image")}
            />
            <div className="mt-3.5">
              <div className="flex items-start justify-between">
                <label htmlFor="coverAlt" className={labelClass}>
                  Alt text
                </label>
                <span className="text-xs text-ink-muted">{form.coverAlt.length}/125</span>
              </div>
              <input
                id="coverAlt"
                type="text"
                maxLength={125}
                value={form.coverAlt}
                onChange={(e) => updateField("coverAlt", e.target.value)}
                placeholder={form.title || "What the image shows"}
                className={inputClass}
              />
            </div>
          </section>

          <section className={cardClass}>
            <h2 className={`${cardTitleClass} mb-2.5`}>Category &amp; tags</h2>
            <select
              id="category"
              value={form.category}
              onChange={(e) => updateField("category", e.target.value)}
              aria-label="Category"
              className={`${selectClass} mb-2.5`}
            >
              <option value="">Select category</option>
              {categories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
            <TagsField value={splitList(form.tags)} onChange={(tags) => updateField("tags", tags.join(", "))} />
            <Checkbox
              checked={form.featured}
              onChange={(e) => updateField("featured", e.target.checked)}
              className="mt-2.5 !text-sm"
              label="Featured (Blog page-এর বড় card)"
            />
          </section>

          <ArticleSeoPanel values={form} onChange={updateField} hasCoverImage={Boolean(coverUrl)} />
        </aside>
      </div>

      <ArticlePreviewModal
        open={previewing}
        onClose={() => setPreviewing(false)}
        values={form}
        coverUrl={coverUrl}
        liveSlug={phase === "live" ? savedBlog.slug : ""}
      />
    </form>
  );
}
