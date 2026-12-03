import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // No Next.js branding: the dev-mode badge and the X-Powered-By header.
  devIndicators: false,
  poweredByHeader: false,
  // The example skills are read from disk at request time, so the API routes need them bundled.
  outputFileTracingIncludes: { "/api/*": ["./examples/*.md"] },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
