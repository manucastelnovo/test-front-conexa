import path from 'node:path';
import type { NextConfig } from 'next';

// `cacheComponents` stays off on purpose: data caching uses `fetch` + `next.revalidate`
// (see .claude/docs/rendering-strategies.md §3).
const nextConfig: NextConfig = {
  // Pin the root: a stray lockfile in a parent folder would otherwise be picked as the workspace root.
  turbopack: {
    root: path.resolve(__dirname),
  },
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
