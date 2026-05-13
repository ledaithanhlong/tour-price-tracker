import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  async rewrites() {
    return [
      {
        source: '/api-php/:path*',
        destination: 'http://localhost/travel-scraper/api/:path*',
      },
    ];
  },
};

export default nextConfig;
