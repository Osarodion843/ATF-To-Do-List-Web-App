import type { NextConfig } from "next";

// Cache Components stays off: every page is per-user and renders at request
// time, and signed-in data must never be served from a cache after logout.
const nextConfig: NextConfig = {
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
