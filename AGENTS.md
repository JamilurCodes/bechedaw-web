<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project guidance

- This directory is the standalone Next.js 16 App Router package; the Express API is sibling `../api` with its own install/commands. There is no npm workspace. Routes are in `src/app`, shared UI in `src/components`, helpers/types in `src/lib` (`@/*` maps to `src/*`). See `README.md` for setup and `../README.md` for the combined architecture.
- Run commands from this directory. Verification order: `npx next typegen` → `npx tsc --noEmit` → `npm run lint` → `npm run build`. Typegen supplies `.next/types`; run it before standalone `tsc`.
- Browser E2E suite: `npm run test:e2e` (`npx playwright install chromium` first). Playwright starts a mocked API on `8123` and Next dev on `3100` with `BECHEDAW_E2E=1` (dist dir `.next-e2e`), so no live MongoDB or providers are needed. Focus a test with `npx playwright test tests/e2e/public.spec.ts -g "<name>"`. This mocked suite does not verify real auth/MongoDB sessions or external provider flows.
- Use the custom `useSession` from `src/lib/auth-client.ts`, not Better Auth's generated hook. After auth mutations dispatch `bechedaw:auth-changed` and clear the token cache with `clearAuthTokenCache()`.
- Browser API calls go through `apiFetch`/`apiDownload` in `src/lib/api.ts`; they use same-origin `/api/backend/*`, rewritten in `next.config.ts` to the server-only `API_URL`. JWTs are fetched from `/api/auth/token` on demand and cached in memory only (one retry on 401), never localStorage. Payment/API errors must not clear the Better Auth session. Do not expose server secrets or `API_URL` as `NEXT_PUBLIC_*`.
- Server Components may use `src/lib/server-api.ts` helpers only for public API data. Treat only genuine HTTP 404 as not-found; timeouts/network errors/malformed/5xx results should reach the route error UI. Pages using session, cookies, or live data need `dynamic = "force-dynamic"`.
- Authorization is layered: `src/proxy.ts` (Next 16 `proxy`, not `middleware.js`) → server guards (`requireUser` in `src/lib/session.ts`) → Express. When changing protected routes, update both the proxy matcher/rules and server guards. Proxy lookup failures rewrite to `/session-error` without clearing cookies; clear stale cookies only on definite signed-out responses. Admins get `/dashboard/admin`, approved sellers `/dashboard/seller`, pending sellers `/dashboard/seller/status`, buyers `/dashboard/user`; all active accounts can use the buyer area.
- Better Auth owns `/api/auth/*` and `/api/auth/callback/google`; no custom callback route. Roles, seller status, and ban state are server-controlled. OAuth sign-up always creates a buyer; email seller sign-up (`signupIntent: "sell"`) starts `role: "seller"` with `sellerStatus: "pending"`; seller tools require approval. Keep account linking conservative.
- Preserve `reactCompiler`, `serverExternalPackages`, the `/api/backend` rewrite, and the Tailwind v4 Turbopack CSS rule in `next.config.ts` unless required. Tailwind theme tokens are in `src/app/globals.css`; there is no `tailwind.config`. Production mode (`VERCEL_ENV=production` or `DEPLOYMENT_ENV=production`) fails closed on missing/invalid `API_URL`, `BETTER_AUTH_URL`, auth secret, and MongoDB settings, so set required env placeholders from `.env.example` for production builds.
- Money uses integer minor units plus currency: format `*Minor` values with `formatMinor` and major-unit values with `formatMoney` from `src/lib/format.ts` (do not divide twice). API integration tests live in `../api` and require `MONGODB_URI` plus the isolated `bechedaw_test` database (`cd ../api && npm test`).
