import type { MetadataRoute } from "next";

const siteUrl = (process.env.BETTER_AUTH_URL || "https://bechedaw-web-ruddy.vercel.app").replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/checkout/", "/dashboard/", "/payment/", "/session-error", "/unauthorized"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
