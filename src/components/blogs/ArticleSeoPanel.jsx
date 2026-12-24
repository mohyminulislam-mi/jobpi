"use client";

import { useMemo } from "react";
import { CheckCircle2, ChevronDown, Circle } from "lucide-react";
import { slugify } from "@/lib/slugify";
import { cardClass, cardTitleClass, inputClass, labelClass } from "./formStyles";

function countWords(html = "") {
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .trim();

  return text ? text.split(/\s+/).length : 0;
}

function CharCount({ value, max }) {
  return (
    <span className={`text-xs ${value.length > max ? "text-danger" : "text-ink-muted"}`}>
      {value.length}/{max}
    </span>
  );
}

// SEO card: score from a live checklist, meta fields and the focus keyword.
// values: the blog form state, onChange(field, value)
export default function ArticleSeoPanel({ values, onChange, hasCoverImage }) {
  const metaTitle = values.seoTitle.trim() || values.title.trim();
  const metaDescription = values.seoDescription.trim() || values.excerpt.trim();
  const keyword = values.focusKeyword.trim().toLowerCase();

  const wordCount = useMemo(() => countWords(values.content), [values.content]);

  // A Bangla keyword can't be in the (English) slug, so that check is left out
  const keywordSlug = slugify(keyword);

  const checks = [
    {
      label: "SEO title is 30–70 characters",
      passed: metaTitle.length >= 30 && metaTitle.length <= 70,
    },
    {
      label: "Meta description is 120–170 characters",
      passed: metaDescription.length >= 120 && metaDescription.length <= 170,
    },
    { label: "Focus keyword is set", passed: Boolean(keyword) },
    {
      label: "Focus keyword is in the SEO title",
      passed: Boolean(keyword) && metaTitle.toLowerCase().includes(keyword),
    },
    {
      label: "Focus keyword is in the meta description",
      passed:
        Boolean(keyword) && metaDescription.toLowerCase().includes(keyword),
    },
    ...(keyword && !keywordSlug
      ? []
      : [
          {
            label: "Focus keyword is in the slug",
            passed: Boolean(keywordSlug) && values.slug.includes(keywordSlug),
          },
        ]),
    {
      label: `Content has at least 300 words (${wordCount})`,
      passed: wordCount >= 300,
    },
    { label: "Cover image is added", passed: Boolean(hasCoverImage) },
  ];

  const passedCount = checks.filter((check) => check.passed).length;

  const score = Math.round((passedCount / checks.length) * 100);
  const tone = score >= 75 ? ["text-brand-600", "bg-brand-600"] : score >= 40 ? ["text-amber-600", "bg-amber-500"] : ["text-danger", "bg-danger"];

  return (
    <section className={cardClass}>
      <h2 className={cardTitleClass}>SEO</h2>
      <div className="mt-1 flex items-center justify-between">
        <p id="seoScore" className="text-[13px] text-ink-muted">
          SEO score
        </p>
        <p className={`text-[22px] font-bold leading-7 ${tone[0]}`}>{score}</p>
      </div>
      <div role="progressbar" aria-labelledby="seoScore" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100} className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E9F1ED]">
        <div className={`h-full rounded-full ${tone[1]}`} style={{ width: `${score}%` }} />
      </div>

      <details className="group mt-2.5">
        <summary className="flex cursor-pointer list-none items-center gap-1 text-[13px] font-semibold text-brand-700 [&::-webkit-details-marker]:hidden">
          Checklist ({passedCount}/{checks.length})
          <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" aria-hidden />
        </summary>
        <ul className="mt-2 space-y-1.5">
          {checks.map((check) => (
            <li key={check.label} className="flex items-start gap-2 text-[13px] leading-[18px]">
              {check.passed ? (
                <CheckCircle2 className="mt-px h-4 w-4 shrink-0 text-brand-600" aria-hidden />
              ) : (
                <Circle className="mt-px h-4 w-4 shrink-0 text-ink-subtle" aria-hidden />
              )}
              <span className={check.passed ? "text-ink" : "text-ink-muted"}>
                {check.label}
                <span className="sr-only">{check.passed ? " — done" : " — missing"}</span>
              </span>
            </li>
          ))}
        </ul>
      </details>

      <div className="mt-3.5 space-y-3.5">
        <div>
          <div className="flex items-start justify-between">
            <label htmlFor="seoTitle" className={labelClass}>
              Meta title
            </label>
            <CharCount value={values.seoTitle} max={70} />
          </div>
          <input
            id="seoTitle"
            type="text"
            maxLength={70}
            value={values.seoTitle}
            onChange={(e) => onChange("seoTitle", e.target.value)}
            placeholder={values.title || "ফাঁকা রাখলে title বসবে"}
            className={inputClass}
          />
        </div>

        <div>
          <div className="flex items-start justify-between">
            <label htmlFor="seoDescription" className={labelClass}>
              Meta description
            </label>
            <CharCount value={values.seoDescription} max={170} />
          </div>
          <textarea
            id="seoDescription"
            rows={3}
            maxLength={170}
            value={values.seoDescription}
            onChange={(e) => onChange("seoDescription", e.target.value)}
            placeholder={values.excerpt || "ফাঁকা রাখলে excerpt বসবে"}
            className={`${inputClass} resize-none`}
          />
        </div>

        <div>
          <label htmlFor="focusKeyword" className={labelClass}>
            Focus keyword
          </label>
          <input
            id="focusKeyword"
            type="text"
            maxLength={80}
            value={values.focusKeyword}
            onChange={(e) => onChange("focusKeyword", e.target.value)}
            placeholder="যেমন: রড সিমেন্টের হিসাব"
            className={inputClass}
          />
          <p className="mt-1.5 text-xs text-ink-muted">শুধু SEO score-এর জন্য, site-এ দেখায় না।</p>
        </div>
      </div>
    </section>
  );
}
