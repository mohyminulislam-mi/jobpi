import type { ReactNode } from 'react';
import { Container } from './Container';
import { PageHero } from './PageHero';

export interface TextSection {
  title: string;
  body: ReactNode;
}

/** Plain text page (Safety, Privacy, Terms): hero + numbered-free sections in one readable column. */
export function TextPage({ title, subtitle, label, updated, sections }: { title: string; subtitle: string; label: string; updated?: string; sections: TextSection[] }) {
  return (
    <div className="bg-page pb-20">
      <PageHero breadcrumb={[{ label: 'Home', href: '/' }, { label }]} title={title} subtitle={subtitle} />
      <Container className="pt-8">
        <div className="max-w-3xl space-y-8 rounded-2xl border border-line bg-white p-6 shadow-card sm:p-10">
          {updated && <p className="text-sm text-ink-muted">শেষ update: {updated}</p>}
          {sections.map((s) => (
            <section key={s.title}>
              <h2 className="text-xl font-bold text-ink">{s.title}</h2>
              <div className="mt-3 space-y-3 leading-relaxed text-ink [&_a]:font-semibold [&_a]:text-brand-700 [&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">{s.body}</div>
            </section>
          ))}
        </div>
      </Container>
    </div>
  );
}
