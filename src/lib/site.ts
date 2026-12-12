/** Public origin for canonical URLs, sitemap.xml and JSON-LD (Step 24). Set NEXT_PUBLIC_SITE_URL in production. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://jobpi.com.bd').replace(/\/+$/, '');

/** Production indexing switch: preview / staging deploys set NEXT_PUBLIC_NOINDEX=1. */
export const NOINDEX = process.env.NEXT_PUBLIC_NOINDEX === '1';
