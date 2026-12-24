"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Search, X } from "lucide-react";
import { getBlogs } from "@/lib/api/blogs";
import { isArticleLive } from "@/lib/articleStatus";
import { useDebounced } from "@/components/dashboard/adminUi";
import { inputClass, labelClass } from "./formStyles";

const MAX = 3;

// value: [{ _id, title, slug, status, publishedAt }], selfId: this article (never offered)
export default function RelatedPostsPicker({ value, onChange, selfId }) {
  const [query, setQuery] = useState("");
  const search = useDebounced(query.trim());
  // Results remember their search, so an old answer never shows for a new one
  const [found, setFound] = useState({ search: "", blogs: [], error: "" });

  useEffect(() => {
    if (!search) return;
    let active = true;
    getBlogs({ q: search, limit: 8 })
      .then((r) => active && setFound({ search, blogs: r.blogs, error: "" }))
      .catch((e) => active && setFound({ search, blogs: [], error: e.message }));
    return () => {
      active = false;
    };
  }, [search]);

  const full = value.length >= MAX;
  const chosen = new Set(value.map((p) => p._id));
  const options = found.blogs.filter((b) => b._id !== selfId && !chosen.has(b._id));

  const add = (post) => {
    onChange([...value, post]);
    setQuery("");
  };

  return (
    <div>
      <label htmlFor="relatedSearch" className={labelClass}>
        Related posts ({value.length}/{MAX})
      </label>

      {value.length > 0 && (
        <ul className="mb-2 space-y-2">
          {value.map((post) => (
            <li key={post._id} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700">
              <span className="min-w-0 flex-1 truncate">{post.title}</span>
              {!isArticleLive(post) && <span className="text-xs font-medium text-amber-600">Not public</span>}
              <button
                type="button"
                onClick={() => onChange(value.filter((p) => p._id !== post._id))}
                aria-label={`Remove ${post.title}`}
                className="cursor-pointer rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" aria-hidden />
        <input
          id="relatedSearch"
          type="search"
          autoComplete="off"
          value={query}
          disabled={full}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          placeholder={full ? "3 ta select kora hoyeche" : "Title ba slug diye khujo"}
          className={`${inputClass} pl-10`}
        />
      </div>

      {query.trim() && !full && (
        <div className="mt-2 rounded-xl border border-slate-200 p-1" aria-live="polite">
          {found.search !== query.trim() ? (
            <p className="flex items-center gap-2 px-3 py-2 text-sm text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" /> Khujchi...
            </p>
          ) : found.error ? (
            <p className="px-3 py-2 text-sm text-rose-600">{found.error}</p>
          ) : options.length === 0 ? (
            <p className="px-3 py-2 text-sm text-slate-400">Kono article paoa jay ni.</p>
          ) : (
            options.map((post) => (
              <button
                key={post._id}
                type="button"
                onClick={() => add(post)}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-brand-50"
              >
                <Plus className="h-4 w-4 shrink-0 text-brand-600" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{post.title}</span>
                {!isArticleLive(post) && <span className="text-xs text-amber-600">Not public</span>}
              </button>
            ))
          )}
        </div>
      )}
      <p className="mt-1.5 text-xs text-slate-400">Khali thakle same category-r article dekhabe. Public na howa porjonto draft dekhabe na.</p>
    </div>
  );
}
