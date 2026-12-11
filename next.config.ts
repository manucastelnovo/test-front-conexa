import path from 'node:path';
import type { NextConfig } from 'next';

// `cacheComponents` stays off on purpose: data caching uses `fetch` + `next.revalidate`
// (see .claude/docs/rendering-strategies.md §3).
const nextConfig: NextConfig = {
  // Pin the root: a stray lockfile in a parent folder would otherwise be picked as the workspace root.
  turbopack: {
    root: path.resolve(__dirname),
  },
  experimental: {
    // Inline the CSS as <style> in the <head> instead of render-blocking <link> requests.
    // Why: the mobile LCP element is the h1 text, and ~85% of its time was render delay spent
    // waiting for 3 stylesheets. The CSS is small (~10 KB gzip, CSS Modules) and it is a
    // single-page app mostly opened once, so first-load speed beats separate CSS caching.
    // Trade-offs (node_modules/next/dist/docs/.../inlineCss.md): styles are not cached apart
    // from the HTML and are duplicated in the RSC payload; production builds only.
    // Revisit if the CSS grows a lot or the app gets more pages with returning visitors.
    inlineCss: true,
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
