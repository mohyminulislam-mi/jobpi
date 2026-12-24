"use client";

import { useState } from "react";
import { ChevronDown, Loader2, Upload } from "lucide-react";
import { uploadBlogImage } from "@/lib/api/blogs";
import { cardClass, inputClass, labelClass } from "./formStyles";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // same limit as the API

// Collapsed by default. values: the blog form state, onChange(field, value), onError(message)
export default function AdvancedSeoPanel({ values, onChange, onError }) {
  const [uploading, setUploading] = useState(false);

  const uploadOgImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_IMAGE_SIZE) {
      onError("Image must be 5MB or smaller.");
      return;
    }
    setUploading(true);
    try {
      const { url } = await uploadBlogImage(file);
      onChange("ogImage", url);
    } catch (error) {
      onError(error.message || "Image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <details className={`${cardClass} group`}>
      <summary className="flex cursor-pointer list-none items-center justify-between text-base font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
        Advanced SEO
        <ChevronDown className="h-5 w-5 text-slate-400 transition group-open:rotate-180" aria-hidden />
      </summary>

      <div className="mt-5 space-y-5">
        <div>
          <label htmlFor="secondaryKeywords" className={labelClass}>
            Secondary keywords
          </label>
          <input
            id="secondaryKeywords"
            type="text"
            value={values.secondaryKeywords}
            onChange={(e) => onChange("secondaryKeywords", e.target.value)}
            placeholder="keyword one, keyword two"
            className={inputClass}
          />
          <p className="mt-1.5 text-xs text-slate-400">Separate with commas. Internal only, never shown on the site.</p>
        </div>

        <div>
          <label htmlFor="canonicalUrl" className={labelClass}>
            Canonical URL
          </label>
          <input
            id="canonicalUrl"
            type="url"
            maxLength={2048}
            value={values.canonicalUrl}
            onChange={(e) => onChange("canonicalUrl", e.target.value)}
            placeholder="Empty = this article's own URL"
            className={inputClass}
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={values.noindex}
            onChange={(e) => onChange("noindex", e.target.checked)}
            className="h-4 w-4 accent-brand-600"
          />
          Noindex (hide from Google and the sitemap)
        </label>

        <div>
          <label htmlFor="ogTitle" className={labelClass}>
            Social title
          </label>
          <input
            id="ogTitle"
            type="text"
            maxLength={100}
            value={values.ogTitle}
            onChange={(e) => onChange("ogTitle", e.target.value)}
            placeholder={values.seoTitle || values.title || "Same as SEO title"}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="ogDescription" className={labelClass}>
            Social description
          </label>
          <textarea
            id="ogDescription"
            rows={2}
            maxLength={200}
            value={values.ogDescription}
            onChange={(e) => onChange("ogDescription", e.target.value)}
            placeholder={values.seoDescription || values.excerpt || "Same as meta description"}
            className={`${inputClass} resize-none`}
          />
        </div>

        <div>
          <label htmlFor="ogImage" className={labelClass}>
            Social image
          </label>
          <div className="flex gap-2">
            <input
              id="ogImage"
              type="url"
              maxLength={2048}
              value={values.ogImage}
              onChange={(e) => onChange("ogImage", e.target.value)}
              placeholder="Empty = cover image"
              className={inputClass}
            />
            <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-700 transition focus-within:ring-4 focus-within:ring-brand-100 hover:bg-slate-50">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" aria-hidden />}
              Upload
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading} onChange={uploadOgImage} />
            </label>
          </div>
        </div>
      </div>
    </details>
  );
}
