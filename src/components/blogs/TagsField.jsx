"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { X } from "lucide-react";
import { inputClass } from "./formStyles";

/** Tag chips with an input. value: string[]; Enter, comma or leaving the field adds what was typed. */
export default function TagsField({ value, onChange }) {
  const [text, setText] = useState("");

  const commit = () => {
    const added = text
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t && !value.some((v) => v.toLowerCase() === t.toLowerCase()));
    setText("");
    if (added.length) onChange([...value, ...added]);
  };

  const onKeyDown = (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commit();
    } else if (event.key === "Backspace" && !text && value.length) {
      onChange(value.slice(0, -1));
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      // The form's Ctrl+S handler runs right after this one and must see the tag
      flushSync(commit);
    }
  };

  return (
    <div>
      {value.length > 0 && (
        <ul className="mb-2.5 flex flex-wrap gap-1.5">
          {value.map((tag) => (
            <li key={tag} className="inline-flex items-center gap-1 rounded-[10px] bg-chip py-1.5 pl-3 pr-2 text-[13px] font-semibold leading-[18px] text-ink">
              {tag}
              <button type="button" onClick={() => onChange(value.filter((t) => t !== tag))} aria-label={`Remove ${tag}`} className="cursor-pointer rounded p-0.5 hover:text-danger">
                <X className="h-3 w-3" strokeWidth={3} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        id="tags"
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={commit}
        placeholder="Tag লিখে Enter চাপো"
        aria-label="Add tag"
        className={inputClass}
      />
    </div>
  );
}
