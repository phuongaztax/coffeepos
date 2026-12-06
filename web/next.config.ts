import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // image Docker gọn cho VPS 1GB RAM
  // Mã bản build (git SHA): tab đang mở bản cũ sẽ tự tải lại sau deploy thay vì báo "This page couldn't load"
  deploymentId: process.env.NEXT_DEPLOYMENT_ID,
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
