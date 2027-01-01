import type { MetadataRoute } from "next";

const siteUrl = (process.env.BETTER_AUTH_URL || "https://bechedaw-web-ruddy.vercel.app").replace(/\/+$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/listings", "/categories", "/about", "/become-seller", "/contact", "/terms"];
  return routes.map((route) => ({
    url: `${siteUrl}${route}`,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route === "/listings" || route === "/categories" ? 0.8 : 0.5,
  }));
}
