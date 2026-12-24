// Article status + schedule time helpers (dashboard). The server decides what
// is really public (liveFilter in jobpi-server/utils/blogHelpers.js).

/** Published, or scheduled and its time has passed. */
export function isArticleLive(article) {
  if (article?.status === "published") return true;
  return (
    article?.status === "scheduled" &&
    Boolean(article.publishedAt) &&
    new Date(article.publishedAt).getTime() <= Date.now()
  );
}

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000; // UTC+6, no daylight saving

/** UTC ISO → "2026-12-30T18:00" (Dhaka) for <input type="datetime-local">. */
export function toDhakaInput(iso) {
  if (!iso) return "";
  return new Date(new Date(iso).getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 16);
}

/** "2026-12-30T18:00" typed as Dhaka time → UTC ISO, "" when not a full date. */
export function fromDhakaInput(value) {
  const date = new Date(`${value}:00+06:00`);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

/** "30 Dec 2026, 6:00 pm" in Dhaka, whatever the computer's time zone. */
export function formatDhakaDateTime(iso) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
