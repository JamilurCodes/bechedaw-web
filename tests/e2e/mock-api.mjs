import { createServer } from "node:http";

const listing = {
  id: "demo-listing",
  title: "Refurbished Pixel 8",
  description: "A well-cared-for phone with a clean screen and reliable battery.",
  images: ["/placeholder.svg"],
  priceMinor: 2500000,
  price: 25000,
  currency: "BDT",
  condition: "used",
  category: { id: "category-electronics", name: "Electronics", slug: "electronics" },
  categoryId: "category-electronics",
  location: "Dhaka",
  sellerId: "test-seller",
  seller: {
    id: "test-seller",
    name: "Test Seller",
    contactName: null,
    profileImage: null,
    businessName: "Test Store",
    verified: true,
    memberSince: "2025-01-01T00:00:00.000Z",
  },
  status: "approved",
  isFeatured: true,
  views: 14,
  rating: { average: 0, count: 0 },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  archived: false,
};

const meta = { page: 1, pageSize: 12, total: 1, totalPages: 1, hasPrev: false, hasNext: false };
const categories = [
  {
    id: "category-electronics",
    name: "Electronics",
    slug: "electronics",
    description: "Phones, laptops and more.",
    image: "/placeholder.svg",
    isActive: true,
    listingCount: 1,
  },
];

function send(res, status, data) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(data));
}

const server = createServer((req, res) => {
  const url = new URL(req.url || "/", "http://127.0.0.1:8123");
  const path = url.pathname;
  if (path === "/api/health") return send(res, 200, { success: true, data: { status: "ok" } });
  if (path === "/api/categories") return send(res, 200, { success: true, data: { categories } });
  if (path === "/api/listings/facets") {
    return send(res, 200, {
      success: true,
      data: { locations: [{ location: "Dhaka", count: 1 }], conditions: [{ condition: "used", count: 1 }], priceRange: { min: 25000, max: 25000 } },
    });
  }
  if (path === "/api/listings/demo-listing") return send(res, 200, { success: true, data: { listing } });
  if (path === "/api/listings/demo-listing/reviews") {
    return send(res, 200, {
      success: true,
      data: { items: [], summary: { average: 0, count: 0 }, meta: { page: 1, pageSize: 5, total: 0, totalPages: 0, hasPrev: false, hasNext: false } },
    });
  }
  if (path === "/api/listings") return send(res, 200, { success: true, data: { items: [listing], meta } });
  if (path === "/api/reviews/recent") return send(res, 200, { success: true, data: { reviews: [] } });
  if (path === "/api/categories/electronics") {
    return send(res, 200, { success: true, data: { category: categories[0], listings: { items: [listing], meta } } });
  }
  return send(res, 404, { success: false, error: { code: "NOT_FOUND", message: "Test API route not found" } });
});

server.listen(8123, "127.0.0.1");
