import type { NextConfig } from "next";

// Server-only API origin. Falls back to localhost for local development; the
// browser always talks to same-origin `/api/backend/*`, which Next rewrites.
const isProductionDeployment = process.env.VERCEL_ENV === "production" || process.env.DEPLOYMENT_ENV === "production";
const configuredApiUrl = process.env.API_URL?.trim();
if (isProductionDeployment && !configuredApiUrl) {
  throw new Error("API_URL is required for production builds and runtime.");
}
const API_URL = (configuredApiUrl || "http://localhost:8000").replace(/\/+$/, "");
if (isProductionDeployment) {
  let parsedApiUrl: URL;
  try {
    parsedApiUrl = new URL(API_URL);
  } catch {
    throw new Error("API_URL must be a valid absolute URL.");
  }
  if (
    parsedApiUrl.protocol !== "https:" ||
    parsedApiUrl.pathname !== "/" ||
    parsedApiUrl.search ||
    parsedApiUrl.hash ||
    parsedApiUrl.username ||
    parsedApiUrl.password ||
    ["localhost", "127.0.0.1", "::1"].includes(parsedApiUrl.hostname)
  ) {
    throw new Error("API_URL must use a public HTTPS origin in production.");
  }
}

const nextConfig: NextConfig = {
  distDir: process.env.BECHEDAW_E2E === "1" ? ".next-e2e" : ".next",
  reactCompiler: true,
  serverExternalPackages: ["mongodb", "better-auth"],
  images: {
    remotePatterns: [{ protocol: "https", hostname: "i.ibb.co", pathname: "/**" }],
  },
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
