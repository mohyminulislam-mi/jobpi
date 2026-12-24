/** Public origin for canonical URLs, sitemap.xml and JSON-LD (Step 24). Set NEXT_PUBLIC_SITE_URL in production. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://jobpi.com.bd').replace(/\/+$/, '');

/** Support contact. The phone shows only when NEXT_PUBLIC_SUPPORT_PHONE is set. */
export const SUPPORT_EMAIL = 'support@jobpi.com.bd';
export const SUPPORT_PHONE = process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? '';
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

/** Default share picture (app/opengraph-image). A page's own `openGraph` replaces the layout's, so it has to name it. */
export const DEFAULT_OG_IMAGE = '/opengraph-image';

/** Production indexing switch: preview / staging deploys set NEXT_PUBLIC_NOINDEX=1. */
export const NOINDEX = process.env.NEXT_PUBLIC_NOINDEX === '1';
