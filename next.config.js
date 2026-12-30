/** @type {import('next').NextConfig} */
const nextConfig = { experimental: { serverActions: { bodySizeLimit: '2mb' } }, poweredByHeader: false };
module.exports = nextConfig;
