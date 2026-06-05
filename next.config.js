// Fix SSL certificate errors in corporate/proxy environments
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
}

module.exports = nextConfig
