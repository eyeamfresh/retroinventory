import type { NextConfig } from "next";

// Set while deploying behind Cloudflare's custom domain. Requests reaching the
// worker over plain HTTP are sent to HTTPS, because the session cookie is
// `Secure` in production and would otherwise be dropped by the browser.
const CANONICAL_ORIGIN = "https://fresh.collections.eyeamfresh.blog";

const isTauri = process.env.TAURI === "true";

const nextConfig: NextConfig = {
  // Cache Components are disabled: the OpenNext/Cloudflare adapter does not
  // fully support them yet (every route is server-rendered on demand, so
  // nothing is lost), and their runtime breaks on Workers with a 500.
  cacheComponents: false,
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
  // For Tauri standalone build - creates a self-contained Node.js server
  output: isTauri ? "standalone" : undefined,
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
