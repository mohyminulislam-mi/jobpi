import 'server-only';
import { ImageResponse } from 'next/og';

/** Social share picture, 1200×630. */
export const OG_SIZE = { width: 1200, height: 630 };

// The image renderer cannot shape Bangla letters, so only Latin text goes in.
const latin = (s: string) => s.replace(/৳\s*/g, 'BDT ').replace(/[–—]/g, '-').replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim();
const cut = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 3).trimEnd()}...` : s);

export function ogImage({ eyebrow, title, subtitle, facts = [] }: { eyebrow: string; title: string; subtitle?: string; facts?: { label: string; value: string }[] }) {
  const heading = cut(latin(title) || 'Diploma Engineer Job', 80);
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 64,
          color: '#ffffff',
          background: 'linear-gradient(135deg, #062E22 0%, #0E4A37 100%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', fontSize: 40, fontWeight: 700 }}>
            jobpi<span style={{ color: '#D7FF3A' }}>.com.bd</span>
          </div>
          <div style={{ display: 'flex', fontSize: 26, padding: '10px 24px', borderRadius: 12, background: '#D7FF3A', color: '#062E22' }}>{latin(eyebrow)}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: heading.length > 45 ? 58 : 72, fontWeight: 700, lineHeight: 1.1 }}>{heading}</div>
          {subtitle && latin(subtitle) && <div style={{ display: 'flex', marginTop: 20, fontSize: 36, color: '#A3E9C7' }}>{cut(latin(subtitle), 60)}</div>}
        </div>
        <div style={{ display: 'flex', gap: 56 }}>
          {facts
            .filter((f) => latin(f.value))
            .map((f) => (
              <div key={f.label} style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', fontSize: 24, color: 'rgba(255,255,255,0.65)' }}>{f.label}</div>
                <div style={{ display: 'flex', fontSize: 34, fontWeight: 700 }}>{cut(latin(f.value), 34)}</div>
              </div>
            ))}
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
