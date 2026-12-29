import type { NextConfig } from 'next'
import { buildContentSecurityPolicy } from './src/lib/csp'

const nextConfig: NextConfig = {
  // Vercel deployment: no Prisma, no Supabase, no external API.
  // Data is generated in-memory from a fixed UTC reference and queried synchronously.
  reactStrictMode: true,
  poweredByHeader: false,
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  typescript: {
    ignoreBuildErrors: false,
  },

  async headers() {
    const isDev = process.env.NODE_ENV !== 'production'

    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'X-DNS-Prefetch-Control', value: 'off' },
          {
            key: 'Content-Security-Policy',
            value: buildContentSecurityPolicy(isDev),
          },
        ],
      },
      ...(isDev
        ? []
        : [
            {
              source: '/_next/static/:path*',
              headers: [
                { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
              ],
            },
          ]),
    ]
  },
}

export default nextConfig