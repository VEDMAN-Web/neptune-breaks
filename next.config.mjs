/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Deploys build into a side folder, then swap it in, so the site stays up while building.
  distDir: process.env.NEXT_DIST || '.next',
  poweredByHeader: false,
  compress: true,
  images: {
    // Card pictures are shown small; serve resized AVIF/WebP instead of the full-size files.
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [390, 640, 828, 1080, 1280, 1600],
    imageSizes: [64, 100, 140, 180, 220, 280, 360],
    qualities: [75, 88],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  experimental: { optimizePackageImports: ['socket.io-client'] },
  async headers() {
    return [
      { source: '/img/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' }] },
      { source: '/_next/static/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ];
  },
};
export default nextConfig;
