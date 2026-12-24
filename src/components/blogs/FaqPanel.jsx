"use client";

import { Plus, Trash2 } from "lucide-react";
import { cardClass, cardTitleClass, inputClass } from "./formStyles";

const MAX_FAQS = 10;

// Questions shown under the article. values: the blog form state, onChange(field, value)
export default function FaqPanel({ values, onChange }) {
  const updateFaq = (index, field, value) => {
    onChange(
      "faqs",
      values.faqs.map((faq, i) => (i === index ? { ...faq, [field]: value } : faq)),
    );
  };

  const addFaq = () => {
    if (values.faqs.length >= MAX_FAQS) return;
    onChange("faqs", [...values.faqs, { question: "", answer: "" }]);
  };

  const removeFaq = (index) => {
    onChange(
      "faqs",
      values.faqs.filter((_, i) => i !== index),
    );
  };

  return (
    <section className={cardClass}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className={cardTitleClass}>
          FAQs ({values.faqs.length}/{MAX_FAQS})
        </h2>
        <button
          type="button"
          onClick={addFaq}
          disabled={values.faqs.length >= MAX_FAQS}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-brand-600 transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Add FAQ
        </button>
      </div>

      {values.faqs.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-ink-muted">
          No FAQs yet. FAQs help readers find quick answers.
        </p>
      ) : (
        <div className="space-y-3">
          {values.faqs.map((faq, index) => (
            <div
              key={index}
              className="space-y-2 rounded-xl border border-line p-3"
            >
              <div className="flex items-start gap-2">
                <input
                  type="text"
                  maxLength={200}
                  value={faq.question}
                  onChange={(e) => updateFaq(index, "question", e.target.value)}
                  placeholder={`Question ${index + 1}`}
                  aria-label={`FAQ question ${index + 1}`}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => removeFaq(index)}
                  aria-label={`Remove FAQ ${index + 1}`}
                  className="cursor-pointer rounded-lg p-2.5 text-ink-muted transition hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <textarea
                rows={2}
                maxLength={1000}
                value={faq.answer}
                onChange={(e) => updateFaq(index, "answer", e.target.value)}
                placeholder="Answer"
                aria-label={`FAQ answer ${index + 1}`}
                className={`${inputClass} resize-none`}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
