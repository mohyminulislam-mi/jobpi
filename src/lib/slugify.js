// Article slug: lowercase English letters, numbers and hyphens only.
// Mirrors SLUG_PATTERN in jobpi-server/utils/blogHelpers.js. A Bangla title
// gives "", so the editor has to type an English slug.
//
// final=false is used while typing, so a trailing "-" is not removed
// before the user types the next word.
export function slugify(value = "", { final = true } = {}) {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-");

  return final ? slug.replace(/^-+|-+$/g, "") : slug.replace(/^-+/, "");
}
