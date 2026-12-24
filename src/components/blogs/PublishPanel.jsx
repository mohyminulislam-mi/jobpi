"use client";

import Link from "next/link";
import { CalendarClock, Loader2, Save, Send } from "lucide-react";
import { formatDhakaDateTime, toDhakaInput } from "@/lib/articleStatus";
import { cardClass, inputClass, labelClass } from "./formStyles";

const outlineButton =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60";
const primaryButton =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-200 disabled:cursor-not-allowed disabled:opacity-60";

function SaveIcon({ busy, icon: Icon }) {
  return busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />;
}

/**
 * Publish card. phase: "new" | "draft" | "scheduled" | "live".
 * The submit button keeps a scheduled article scheduled, so pressing Enter in
 * a field never publishes it early.
 */
export default function PublishPanel({
  phase,
  publishedAt,
  saving,
  dirty,
  scheduleAt,
  onScheduleAtChange,
  majorUpdate,
  onMajorUpdateChange,
  onSave,
  onLeave,
}) {
  const busy = Boolean(saving);
  const live = phase === "live";
  const scheduled = phase === "scheduled";
  const suggested = phase === "draft" && publishedAt;

  return (
    <section className={cardClass}>
      <h2 className="text-base font-semibold text-slate-900">Publish</h2>
      {phase !== "new" && (
        <p className="mt-1 text-sm text-slate-500">
          Current status:{" "}
          <span className={`font-medium ${live ? "text-emerald-600" : scheduled ? "text-sky-600" : "text-amber-600"}`}>
            {live ? "Published" : scheduled ? "Scheduled" : "Draft"}
          </span>
        </p>
      )}
      {scheduled && <p className="mt-1 text-sm text-slate-500">{formatDhakaDateTime(publishedAt)} (Dhaka)</p>}
      {suggested && new Date(publishedAt) <= new Date() && (
        <p className="mt-1 text-xs text-slate-500">Publish korle date thakbe: {formatDhakaDateTime(publishedAt)}</p>
      )}

      {!live && (
        <div className="mt-4">
          <label htmlFor="scheduleAt" className={labelClass}>
            Schedule (Dhaka time)
          </label>
          <input
            id="scheduleAt"
            type="datetime-local"
            value={scheduleAt}
            min={toDhakaInput(new Date().toISOString())}
            onChange={(e) => onScheduleAtChange(e.target.value)}
            className={inputClass}
          />
        </div>
      )}

      {live && (
        <label className="mt-4 flex cursor-pointer items-start gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={majorUpdate}
            onChange={(e) => onMajorUpdateChange(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-brand-600"
          />
          <span>
            <span className="font-semibold">Major content update</span>
            <span className="block text-xs text-slate-400">Public page-er &ldquo;Updated&rdquo; date bodlabe.</span>
          </span>
        </label>
      )}

      <div className="mt-4 flex flex-col gap-2.5">
        <button type="submit" disabled={busy} className={primaryButton}>
          {scheduled ? (
            <SaveIcon busy={saving === "scheduled"} icon={CalendarClock} />
          ) : (
            <SaveIcon busy={saving === "published"} icon={Send} />
          )}
          {live ? "Update" : scheduled ? "Save schedule" : "Publish"}
        </button>

        {!live && (
          <button type="button" onClick={() => onSave(scheduled ? "published" : "scheduled")} disabled={busy} className={outlineButton}>
            {scheduled ? (
              <SaveIcon busy={saving === "published"} icon={Send} />
            ) : (
              <SaveIcon busy={saving === "scheduled"} icon={CalendarClock} />
            )}
            {scheduled ? "Publish now" : "Schedule"}
          </button>
        )}

        <button type="button" onClick={() => onSave("draft")} disabled={busy} className={outlineButton}>
          <SaveIcon busy={saving === "draft"} icon={Save} />
          {saving === "draft"
            ? "Saving..."
            : live
              ? "Unpublish (save as draft)"
              : scheduled
                ? "Cancel schedule (save as draft)"
                : "Save as draft"}
        </button>

        <Link
          href="/dashboard/blogs"
          onClick={onLeave}
          className="rounded-xl px-4 py-2 text-center text-sm font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
        >
          Cancel
        </Link>
      </div>

      <p className="mt-3 text-center text-xs text-slate-400">
        {dirty ? <span className="text-amber-600">Unsaved changes · </span> : null}
        Press <kbd className="rounded border border-slate-200 bg-slate-50 px-1 font-mono">Ctrl</kbd> +{" "}
        <kbd className="rounded border border-slate-200 bg-slate-50 px-1 font-mono">S</kbd> to quick save
      </p>
    </section>
  );
}
