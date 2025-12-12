import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',
  basePath: '/emdash-observer',
  assetPrefix: '/emdash-observer',
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
