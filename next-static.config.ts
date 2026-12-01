import type { NextConfig } from "next";

const CANONICAL_ORIGIN = "https://fresh.collections.eyeamfresh.blog";

const nextConfig: NextConfig = {
  cacheComponents: false,
  output: "export",
  distDir: "out",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "header", key: "x-forwarded-proto", value: "http" }],
        destination: `${CANONICAL_ORIGIN}/:path*`,
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
