/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    WALLET_CONNECT_PROJECT_ID: process.env.WALLET_CONNECT_PROJECT_ID,
  },
  reactStrictMode: true,
  webpack: (config) => {
    config.externals.push('pino-pretty', 'lokijs', 'encoding')
    return config
  },
  // This is required to support PostHog trailing slash API requests
  skipTrailingSlashRedirect: true,
  images: {
    minimumCacheTTL: 3600,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
}

// Injected content via Sentry wizard below

const { withSentryConfig } = require('@sentry/nextjs')

module.exports = withSentryConfig(nextConfig, {
  org: 'ooga-booga-ob',
  project: 'ooga-booga',
  silent: !process.env.CI,
  widenClientFileUpload: true,
  hideSourceMaps: true,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  tunnelRoute: '/monitoring-tunnel',
  disableLogger: true,
  automaticVercelMonitors: true,
})
