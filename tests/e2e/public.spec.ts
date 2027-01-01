import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

type AssistantAbortState = { started: boolean; aborted: boolean; signalPresent: boolean };

async function getAssistantAbortState(page: Page): Promise<AssistantAbortState> {
  return page.evaluate(() => {
    const state = (window as Window & { __assistantAbortState?: AssistantAbortState }).__assistantAbortState;
    return state ?? { started: false, aborted: false, signalPresent: false };
  });
}

const viewportWidths = [320, 375, 430, 768, 1024, 1366, 1440];

test.beforeEach(async ({ page }) => {
  await page.route("**/api/auth/get-session", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "null" }),
  );
  await page.route("**/api/auth/token", (route) =>
    route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "signed out" }) }),
  );
});

test("public pages remain usable across the required viewport widths", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Good things deserve");

  for (const width of viewportWidths) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (width < 1024) {
      await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
    } else {
      await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
    }
  }
});

test("mobile navigation opens, closes on Escape, and restores focus", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const trigger = page.locator('button[aria-controls="mobile-navigation"]');
  await trigger.click();
  await expect(page.locator("#mobile-navigation")).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(page.locator("#mobile-navigation")).toHaveCount(0);
});

test("registration role selection supports native radio keyboard interaction", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/register");
  const options = page.getByRole("radio", { name: /Buy things|Buy & sell/ });
  await expect(options).toHaveCount(2);
  await expect(options.nth(0)).toBeChecked();
  await options.nth(0).focus();
  await page.keyboard.press("ArrowRight");
  await expect(options.nth(1)).toBeChecked();
  await expect(page.getByRole("button", { name: /Create my seller account/ })).toBeVisible();
});

test("login validation associates errors with fields and focuses the first invalid input", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Sign in" }).click();
  const email = page.locator("#login-email");
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toHaveAttribute("aria-describedby", "login-email-error");
  await expect(page.locator("#login-email-error")).toContainText("Enter your email address");
  await expect(email).toBeFocused();
});

test("listing search and filters update the URL and product details render", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route("**/api/backend/listings**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        data: {
          items: [
            {
              id: "demo-listing",
              title: "Refurbished Pixel 8",
              description: "A well-cared-for phone.",
              images: ["/placeholder.svg"],
              priceMinor: 2500000,
              price: 25000,
              currency: "BDT",
              condition: "used",
              category: { id: "electronics", name: "Electronics", slug: "electronics" },
              categoryId: "electronics",
              location: "Dhaka",
              seller: { name: "Test Seller", verified: true },
              status: "approved",
              isFeatured: false,
              views: 1,
              rating: { average: 0, count: 0 },
              createdAt: "2026-01-01T00:00:00.000Z",
              archived: false,
            },
          ],
          meta: { page: 1, pageSize: 12, total: 1, totalPages: 1, hasPrev: false, hasNext: false },
        },
      }),
    }),
  );
  await page.goto("/listings");
  await expect(page.getByRole("heading", { name: "Browse listings" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Refurbished Pixel 8/ }).first()).toBeVisible();

  await page.getByLabel("Search listings", { exact: true }).fill("Pixel");
  await expect(page).toHaveURL(/q=Pixel/);
  await page.getByRole("button", { name: /Filters/ }).click();
  const locationFilter = page.locator("#mobile-listing-filters #mobile-filter-location");
  await expect(locationFilter).toBeVisible();
  await locationFilter.fill("Dhaka");
  await expect(page).toHaveURL(/location=Dhaka/);

  await page.goto("/listings/demo-listing");
  await expect(page.getByRole("heading", { name: "Refurbished Pixel 8" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Description" })).toBeVisible();
  await expect(page.getByText("Buyer reviews")).toBeVisible();
});

test("robots and sitemap expose only public discovery routes", async ({ page }) => {
  const robots = await page.goto("/robots.txt");
  expect(robots?.status()).toBe(200);
  await expect(page.locator("body")).toContainText("/dashboard/");
  await expect(page.locator("body")).toContainText("/sitemap.xml");

  const sitemap = await page.goto("/sitemap.xml");
  expect(sitemap?.status()).toBe(200);
  await expect(page.locator("body")).toContainText("/listings");
});

test("categories render, and listing failures show a recoverable error state", async ({ page }) => {
  await page.goto("/categories");
  await expect(page.getByRole("heading", { name: "Shop by category" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Electronics/ }).first()).toBeVisible();

  await page.route("**/api/backend/listings**", (route) =>
    route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ success: false }) }),
  );
  await page.goto("/listings");
  await expect(page.getByText(/server had a problem handling this request/i)).toBeVisible();
});

test("assistant announces the conversation, focuses input, and closes with Escape", async ({ page }) => {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Ask Bechedaw Assistant" });
  await toggle.click();
  await expect(page.getByRole("log", { name: "Conversation with Bechedaw Assistant" })).toBeVisible();
  await expect(page.getByLabel("Message Bechedaw Assistant")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Ask Bechedaw Assistant" })).toBeFocused();
});

test("assistant aborts an in-flight request when closed and suppresses the cancellation error", async ({ page }) => {
  await page.addInitScript(() => {
    const state = { started: false, aborted: false, signalPresent: false };
    (window as Window & { __assistantAbortState?: typeof state }).__assistantAbortState = state;
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof Request ? input.url : input.toString();
      if (url.includes("/api/backend/assistant/chat")) {
        state.started = true;
        state.signalPresent = Boolean(init?.signal);
        return new Promise<Response>((_resolve, reject) => {
          const signal = init?.signal;
          const onAbort = () => {
            state.aborted = true;
            reject(new DOMException("The operation was aborted.", "AbortError"));
          };
          if (signal?.aborted) onAbort();
          else signal?.addEventListener("abort", onAbort, { once: true });
        });
      }
      return originalFetch(input, init);
    };
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Ask Bechedaw Assistant" }).click();
  await page.getByLabel("Message Bechedaw Assistant").fill("Find a used phone");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect.poll(async () => (await getAssistantAbortState(page)).started).toBe(true);

  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Ask Bechedaw Assistant" })).toBeFocused();
  await expect.poll(async () => (await getAssistantAbortState(page)).aborted).toBe(true);
  expect((await getAssistantAbortState(page)).signalPresent).toBe(true);

  await page.getByRole("button", { name: "Ask Bechedaw Assistant" }).click();
  const log = page.getByRole("log", { name: "Conversation with Bechedaw Assistant" });
  await expect(log).toBeVisible();
  await expect(page.getByText("Searching listings…")).toHaveCount(0);
  await expect(log).not.toContainText(/unavailable|aborted/i);
});

test("protected dashboards redirect signed-out visitors and auth pages pass axe", async ({ page }) => {
  await page.goto("/dashboard/user");
  await expect(page).toHaveURL(/\/login\?next=/);

  await page.goto("/login");
  const loginViolations = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(loginViolations.violations).toEqual([]);

  await page.goto("/register");
  const registerViolations = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(registerViolations.violations).toEqual([]);
});
