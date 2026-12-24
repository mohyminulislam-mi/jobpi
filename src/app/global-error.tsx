'use client';

/**
 * Last resort: only shown when the root layout itself fails. It replaces the
 * root layout, so it brings its own <html>/<body> and cannot rely on
 * globals.css, fonts or the shared components.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="bn">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#F3F8F5',
          color: '#0B2A20',
          fontFamily: 'system-ui, sans-serif',
          textAlign: 'center',
          padding: 24,
        }}
      >
        <div>
          <h1 style={{ fontSize: 22, margin: '0 0 8px' }}>Kichu ekta vul hoyeche</h1>
          <p style={{ color: '#5B6B65', margin: 0 }}>Site-ta ekhon load kora gelo na. Ektu por abar cheshta koro.</p>
          {error.digest && <p style={{ color: '#8A9893', fontSize: 12 }}>Error code: {error.digest}</p>}
          <button
            onClick={() => reset()}
            style={{
              marginTop: 20,
              height: 40,
              padding: '0 16px',
              border: 0,
              borderRadius: 12,
              background: '#00A86B',
              color: '#fff',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Abar cheshta koro
          </button>
        </div>
      </body>
    </html>
  );
}
