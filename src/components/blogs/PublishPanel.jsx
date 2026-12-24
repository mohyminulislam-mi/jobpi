"use client";

import { Calendar } from "lucide-react";
import { formatDhakaDateTime, toDhakaInput } from "@/lib/articleStatus";
import { Checkbox } from "@/components/ui/Choice";
import { Input } from "@/components/ui/Input";
import { cardClass, cardTitleClass, inputClass, labelClass, selectClass } from "./formStyles";

const STATUSES = [
  { value: "published", label: "Published" },
  { value: "scheduled", label: "Scheduled" },
  { value: "draft", label: "Draft" },
];

/**
 * Publish card: what the header's main button will do (status), when, and the author.
 * phase = where the saved article is now: "new" | "draft" | "scheduled" | "live".
 */
export default function PublishPanel({
  phase,
  publishedAt,
  dirty,
  status,
  onStatusChange,
  scheduleAt,
  onScheduleAtChange,
  authorName,
  onAuthorChange,
  majorUpdate,
  onMajorUpdateChange,
}) {
  const live = phase === "live";

  return (
    <section className={cardClass}>
      <h2 className={cardTitleClass}>Publish</h2>

      <div className="mt-2.5 space-y-3.5">
        <div>
          <label htmlFor="status" className={labelClass}>
            Status
          </label>
          <select id="status" value={status} onChange={(e) => onStatusChange(e.target.value)} className={selectClass}>
            {STATUSES.filter((s) => !(live && s.value === "scheduled")).map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {live ? (
          <div>
            <p className={labelClass}>Schedule</p>
            <p className={`${inputClass} flex items-center gap-2.5 !bg-page`}>
              <Calendar className="h-4 w-4 text-ink-subtle" aria-hidden />
              {formatDhakaDateTime(publishedAt)}
            </p>
          </div>
        ) : (
          <div>
            <Input
              label="Schedule"
              icon={Calendar}
              type="datetime-local"
              value={scheduleAt}
              // "now" can move on a minute between the server render and hydration
              suppressHydrationWarning
              min={toDhakaInput(new Date().toISOString())}
              onChange={(e) => onScheduleAtChange(e.target.value)}
              hint="Dhaka time। সময় দিলে তখন নিজে থেকেই publish হবে।"
            />
            {phase === "draft" && publishedAt && new Date(publishedAt) <= new Date() && (
              <p className="mt-1 text-xs text-ink-muted">Publish করলে date থাকবে: {formatDhakaDateTime(publishedAt)}</p>
            )}
          </div>
        )}

        <div>
          <label htmlFor="authorName" className={labelClass}>
            Author
          </label>
          <input id="authorName" type="text" maxLength={80} value={authorName} onChange={(e) => onAuthorChange(e.target.value)} className={inputClass} />
        </div>

        {live && (
          <Checkbox
            checked={majorUpdate}
            onChange={(e) => onMajorUpdateChange(e.target.checked)}
            className="!items-start !text-sm"
            label={
              <>
                Major content update
                <span className="block text-xs text-ink-muted">Public page-এর &ldquo;Updated&rdquo; date বদলাবে।</span>
              </>
            }
          />
        )}
      </div>

      <p className="mt-3.5 text-xs text-ink-muted">
        {dirty && <span className="font-semibold text-amber-600">Unsaved changes · </span>}
        <kbd className="rounded border border-line bg-page px-1 font-mono">Ctrl</kbd> + <kbd className="rounded border border-line bg-page px-1 font-mono">S</kbd> দিয়ে save
      </p>
    </section>
  );
}
