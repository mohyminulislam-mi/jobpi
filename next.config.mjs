/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Profile photos uploaded through jobfy-server (Cloudinary).
    remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com' }],
  },
};

export default nextConfig;
