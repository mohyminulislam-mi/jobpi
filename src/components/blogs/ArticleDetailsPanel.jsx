"use client";

import { Plus, Trash2 } from "lucide-react";
import { ARTICLE_TECHNOLOGIES } from "@/lib/constants";
import RelatedPostsPicker from "./RelatedPostsPicker";
import { cardClass, inputClass, labelClass } from "./formStyles";

const MAX_SOURCES = 10;

const CTA_OPTIONS = [
  { value: "none", label: "None" },
  { value: "jobs", label: "Find Jobs" },
  { value: "circular", label: "Govt Circulars" },
  { value: "internship", label: "Internship" },
  { value: "job_alert", label: "Job Alert" },
];

// Sources + fact check + reviewer, then what shows below the article.
// values: the blog form state, onChange(field, value)
export default function ArticleDetailsPanel({ values, onChange, blogId }) {
  const { sources, technologies } = values;

  const updateSource = (index, field, value) =>
    onChange("sources", sources.map((s, i) => (i === index ? { ...s, [field]: value } : s)));

  const toggleTechnology = (key) =>
    onChange("technologies", technologies.includes(key) ? technologies.filter((t) => t !== key) : [...technologies, key]);

  return (
    <>
      <section className={`${cardClass} space-y-5`}>
        <div>
          <h2 className="text-base font-semibold text-slate-900">Sources &amp; review</h2>
          <p className="mt-1 text-sm text-slate-500">Optional. Fill korle public page-e dekhabe.</p>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium text-slate-700">
              Sources ({sources.length}/{MAX_SOURCES})
            </p>
            <button
              type="button"
              onClick={() => onChange("sources", [...sources, { title: "", url: "" }])}
              disabled={sources.length >= MAX_SOURCES}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-brand-600 transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Add source
            </button>
          </div>
          <div className="space-y-3">
            {sources.map((source, index) => (
              <div key={index} className="flex items-start gap-2">
                <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    maxLength={200}
                    value={source.title}
                    onChange={(e) => updateSource(index, "title", e.target.value)}
                    placeholder="BTEB notice"
                    aria-label={`Source title ${index + 1}`}
                    className={inputClass}
                  />
                  <input
                    type="url"
                    maxLength={2048}
                    value={source.url}
                    onChange={(e) => updateSource(index, "url", e.target.value)}
                    placeholder="https://..."
                    aria-label={`Source link ${index + 1}`}
                    className={inputClass}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onChange("sources", sources.filter((_, i) => i !== index))}
                  aria-label={`Remove source ${index + 1}`}
                  className="cursor-pointer rounded-lg p-2.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label htmlFor="factCheckedAt" className={labelClass}>
              Fact checked on
            </label>
            <input
              id="factCheckedAt"
              type="date"
              value={values.factCheckedAt}
              onChange={(e) => onChange("factCheckedAt", e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="reviewedBy" className={labelClass}>
              Reviewed by
            </label>
            <input
              id="reviewedBy"
              type="text"
              maxLength={80}
              value={values.reviewedBy}
              onChange={(e) => onChange("reviewedBy", e.target.value)}
              placeholder="Reviewer name"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="reviewerRole" className={labelClass}>
              Reviewer role
            </label>
            <input
              id="reviewerRole"
              type="text"
              maxLength={100}
              value={values.reviewerRole}
              onChange={(e) => onChange("reviewerRole", e.target.value)}
              placeholder="e.g. Site Engineer"
              className={inputClass}
            />
          </div>
        </div>
      </section>

      <section className={`${cardClass} space-y-5`}>
        <h2 className="text-base font-semibold text-slate-900">Below the article</h2>

        <fieldset>
          <legend className={labelClass}>Technologies</legend>
          <div className="flex flex-wrap gap-2">
            {ARTICLE_TECHNOLOGIES.map((t) => {
              const on = technologies.includes(t.key);
              return (
                <button
                  key={t.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleTechnology(t.key)}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                    on ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-brand-300"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-slate-400">Ei technology-r 3 ta live job article-er niche dekhabe.</p>
        </fieldset>

        <RelatedPostsPicker value={values.relatedPosts} onChange={(v) => onChange("relatedPosts", v)} selfId={blogId} />

        <div>
          <label htmlFor="ctaType" className={labelClass}>
            Button block
          </label>
          <select
            id="ctaType"
            value={values.ctaType}
            onChange={(e) => onChange("ctaType", e.target.value)}
            className={`${inputClass} cursor-pointer`}
          >
            {CTA_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </section>
    </>
  );
}
