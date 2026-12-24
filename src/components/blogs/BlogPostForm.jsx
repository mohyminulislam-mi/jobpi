"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import AdvancedSeoPanel from "./AdvancedSeoPanel";
import ArticleDetailsPanel from "./ArticleDetailsPanel";
import ArticleSeoPanel from "./ArticleSeoPanel";
import CoverImageField from "./CoverImageField";
import PublishPanel from "./PublishPanel";
import { cardClass, inputClass, labelClass } from "./formStyles";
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
    <div className="flex min-h-115 items-center justify-center rounded-xl border border-slate-200 text-sm text-slate-400">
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
      toast.error("Title-e English okkhor nei, slug hate likhte hobe.", "Slug");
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

  const handleSubmit = (event) => {
    event.preventDefault();
    submit(phase === "scheduled" ? "scheduled" : "published");
  };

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
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
    >
      {/* ===== Main column ===== */}
      <div className="min-w-0 space-y-6">
        <section className={`${cardClass} space-y-5`}>
          <div>
            <label htmlFor="title" className={labelClass}>
              Title <span className="text-rose-500">*</span>
            </label>
            <input
              id="title"
              type="text"
              maxLength={200}
              value={form.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Enter your blog title"
              className={inputClass}
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="slug" className={labelClass}>
                Slug <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={generateSlug}
                className="mb-1.5 cursor-pointer text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                Generate from title
              </button>
            </div>
            <input
              id="slug"
              type="text"
              maxLength={200}
              value={form.slug}
              onChange={(e) => handleSlugChange(e.target.value)}
              onBlur={() => {
                if (cleanSlug !== form.slug) updateField("slug", cleanSlug);
              }}
              placeholder="your-blog-slug"
              className={inputClass}
            />
            <p className="mt-1.5 text-xs text-slate-400">
              {phase === "live" && cleanSlug !== savedBlog.slug
                ? "Purono URL theke notun URL-e permanent redirect hobe."
                : "English letters, numbers and hyphens only."}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="excerpt" className={labelClass}>
                Excerpt
              </label>
              <span className="text-xs text-slate-400">
                {form.excerpt.length}/300
              </span>
            </div>
            <textarea
              id="excerpt"
              rows={3}
              maxLength={300}
              value={form.excerpt}
              onChange={(e) => updateField("excerpt", e.target.value)}
              placeholder="Short summary for blog cards and social previews"
              className={`${inputClass} resize-none`}
            />
          </div>
        </section>

        <section className={cardClass}>
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Content <span className="text-rose-500">*</span>
          </h2>
          <BlogEditor
            initialData={initialData?.content || ""}
            onChange={(value) => updateField("content", value)}
          />
        </section>

        <ArticleSeoPanel
          values={form}
          onChange={updateField}
          hasCoverImage={Boolean(coverUrl)}
        />

        <AdvancedSeoPanel
          values={form}
          onChange={updateField}
          onError={(message) => toast.error(message, "Invalid image")}
        />

        <ArticleDetailsPanel values={form} onChange={updateField} blogId={blogId} />
      </div>

      {/* ===== Sidebar ===== */}
      <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <PublishPanel
          phase={phase}
          publishedAt={savedBlog?.publishedAt}
          saving={saving}
          dirty={dirty}
          scheduleAt={form.scheduleAt}
          onScheduleAtChange={(value) => updateField("scheduleAt", value)}
          majorUpdate={form.majorUpdate}
          onMajorUpdateChange={(value) => updateField("majorUpdate", value)}
          onSave={submit}
          onLeave={confirmLeave}
        />

        <section className={cardClass}>
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Cover Image
          </h2>
          <CoverImageField
            imageUrl={coverUrl}
            onSelect={({ file, preview }) =>
              updateCover({ ...cover, file, preview })
            }
            onRemove={() =>
              updateCover({ file: null, preview: "", removed: true })
            }
            onError={(message) => toast.error(message, "Invalid image")}
          />
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <label htmlFor="coverAlt" className={labelClass}>
                Alt text
              </label>
              <span className="text-xs text-slate-400">{form.coverAlt.length}/125</span>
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

        <section className={`${cardClass} space-y-5`}>
          <div>
            <label htmlFor="category" className={labelClass}>
              Category
            </label>
            <select
              id="category"
              value={form.category}
              onChange={(e) => updateField("category", e.target.value)}
              className={`${inputClass} cursor-pointer`}
            >
              <option value="">Select category</option>
              {categories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tags" className={labelClass}>
              Tags
            </label>
            <input
              id="tags"
              type="text"
              value={form.tags}
              onChange={(e) => updateField("tags", e.target.value)}
              placeholder="Career, Engineering"
              className={inputClass}
            />
            <p className="mt-1.5 text-xs text-slate-400">
              Separate tags with commas.
            </p>
          </div>

          <div>
            <label htmlFor="authorName" className={labelClass}>
              Author
            </label>
            <input
              id="authorName"
              type="text"
              maxLength={80}
              value={form.authorName}
              onChange={(e) => updateField("authorName", e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="circularId" className={labelClass}>
              Govt circular card
            </label>
            <select
              id="circularId"
              value={form.circularId}
              onChange={(e) => updateField("circularId", e.target.value)}
              className={`${inputClass} cursor-pointer`}
            >
              <option value="">None</option>
              {circulars.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}{c.orgShort ? ` — ${c.orgShort}` : ""}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-slate-400">Article-er niche &ldquo;View Circular&rdquo; card.</p>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => updateField("featured", e.target.checked)}
              className="h-4 w-4 accent-brand-600"
            />
            Featured (Blog page-er boro card)
          </label>
        </section>
      </aside>
    </form>
  );
}
