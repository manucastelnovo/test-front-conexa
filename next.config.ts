import type { NextConfig } from 'next';

// `cacheComponents` stays off on purpose: data caching uses `fetch` + `next.revalidate`
// (see .claude/docs/rendering-strategies.md §3).
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'rickandmortyapi.com',
        pathname: '/api/character/avatar/**',
      },
    ],
  },
};

export default nextConfig;
