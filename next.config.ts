import type { NextConfig } from "next";

// Server-only API origin. Falls back to localhost for local development; the
// browser always talks to same-origin `/api/backend/*`, which Next rewrites.
const API_URL = (process.env.API_URL || "http://localhost:8000").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  reactCompiler: true,
  serverExternalPackages: ["mongodb", "better-auth"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      {
        source: "/api/backend/:path*",
        destination: `${API_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
