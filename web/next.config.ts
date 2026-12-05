import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // image Docker gọn cho VPS 1GB RAM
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
