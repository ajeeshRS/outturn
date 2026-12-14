import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  async redirects() {
    return ["token", "size", "budget", "exit"].map(key => ({
      source: "/",
      has: [{ type: "query" as const, key }],
      destination: "/calculator",
      permanent: false,
    }))
  },
  cacheComponents: true,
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
