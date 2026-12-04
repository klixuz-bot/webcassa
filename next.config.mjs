// Base URL of the existing Django cashier backend. The browser only talks to
// this Next.js origin; requests are proxied so Django's CSRF cookie stays same-origin.
const DJANGO_API_URL = (process.env.DJANGO_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

// Laptop's Wi-Fi IP. Next.js 16 `next dev` blocks its own scripts (/_next/*) and
// hot-reload socket for any hostname other than localhost unless it is listed here.
// Without this the phone gets the server-rendered HTML, but React never starts,
// so no /api/* request is ever made.
const LAN_HOST = process.env.LAN_HOST || '10.10.50.169'

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: [LAN_HOST, '192.168.*.*', '10.*.*.*', '172.*.*.*'],
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Forward API requests from Next.js to the Django server on this laptop.
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${DJANGO_API_URL}/api/:path*` }]
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ]
  },
}

export default nextConfig
