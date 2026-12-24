/**
 * Security headers on every page and API response.
 * CSP here only covers what cannot break the app (no script-src yet: Next's
 * inline scripts and CKEditor would need nonces): no framing (clickjacking),
 * no <base> hijack, no plugins, forms post only to this site.
 */
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  images: {
    // Profile photos uploaded through jobfy-server (Cloudinary).
    remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com' }],
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ];
  },
  // Old Vercel address → real domain. Set REDIRECT_OLD_HOST=1 only after jobpi.com.bd is live,
  // otherwise the working address would point at a dead one.
  async redirects() {
    if (process.env.REDIRECT_OLD_HOST !== '1') return [];
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'jobpi-mi.vercel.app' }],
        destination: 'https://jobpi.com.bd/:path*',
        statusCode: 301,
      },
    ];
  },
};

export default nextConfig;
