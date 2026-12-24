import type { MetadataRoute } from 'next';

/** /manifest.webmanifest: "Add to Home screen" on Android and desktop. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'jobpi.com.bd — Diploma Job in Bangladesh',
    short_name: 'jobpi',
    description: 'Diploma ও polytechnic engineer-দের job, govt circular আর industrial attachment।',
    lang: 'bn',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#062E22',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Find Jobs', url: '/jobs' },
      { name: 'Govt Circular', url: '/govt-circular' },
    ],
  };
}
