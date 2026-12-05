
/** @type {import('next').NextConfig} */

const LAN_HOST = '10.10.56.237';

const DJANGO_API_URL = (
  process.env.DJANGO_API_URL || 'http://127.0.0.1:8000'
).replace(/\/$/, '');

const nextConfig = {
  allowedDevOrigins: [
    LAN_HOST,
    'localhost',
    '127.0.0.1',
  ],

  typescript: {
    ignoreBuildErrors: true,
  },

  images: {
    unoptimized: true,
  },

  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${DJANGO_API_URL}/api/:path*`,
      },
      // Product uploads come from Django's MEDIA_ROOT. Proxy them through the
      // current frontend origin so localhost and LAN visitors use the same URL.
      {
        source: '/media/:path*',
        destination: `${DJANGO_API_URL}/media/:path*`,
      },
    ];
  },
};

export default nextConfig;
