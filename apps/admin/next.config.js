/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  skipTrailingSlashRedirect: true,
  webpack: (config) => {
    config.externals.push('lokijs', 'encoding')
    return config
  },
}

export default nextConfig
