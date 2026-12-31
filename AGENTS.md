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

- This directory is the standalone Next.js 16 App Router package; the Express API is sibling `../api` with its own install/commands. There is no npm workspace. Routes are in `src/app`, shared UI in `src/components`, and helpers/types in `src/lib` (`@/*` maps to `src/*`). See `README.md` for setup and `../README.md` for the combined architecture.
- Use the custom `useSession` from `src/lib/auth-client.ts`, not Better Auth's generated hook. After auth mutations dispatch `bechedaw:auth-changed` and clear the token cache with `clearAuthTokenCache()`.
- Browser API calls go through `apiFetch`/`apiDownload` in `src/lib/api.ts`; they use same-origin `/api/backend/*`, rewritten in `next.config.ts` to the server-only `API_URL`. JWTs are fetched on demand and cached in memory, never local storage. Do not expose server secrets or `API_URL` as `NEXT_PUBLIC_*`.
- Server Components may use `src/lib/server-api.ts` helpers only for public API data. Treat only genuine HTTP 404 as not-found; unavailable/malformed/5xx results should reach the route error UI. Pages using session, cookies, or live data need `dynamic = "force-dynamic"`.
- Authorization is layered: `src/proxy.js` (`proxy`, not `middleware.js`) → server guards (`requireUser`) → Express. When changing protected routes, update both proxy matcher/rules and server guards. Proxy lookup failures must not clear cookies; clear stale cookies only on definite signed-out responses.
- Roles, seller status, and ban state are server-controlled. OAuth users remain ordinary users; email seller sign-up starts pending. Better Auth owns `/api/auth/callback/google`; no custom callback route. Keep account linking conservative.
- Preserve `reactCompiler`, `serverExternalPackages`, the `/api/backend` rewrite, and Tailwind v4 Turbopack CSS rule in `next.config.ts` unless required. Tailwind theme tokens are in `src/app/globals.css`; there is no `tailwind.config`.
- Money uses integer minor units plus currency: format `*Minor` with `formatMinor` and major-unit values with `formatMoney` from `src/lib/format.ts` (do not divide twice).
- Run commands from this directory (`npm ci`, `npm run dev`, `npm run lint`, `npm run build`, `npm start`); start `../api` separately for live API-backed use. Verification order: `npx next typegen` → `npx tsc --noEmit` → `npm run lint` → `npm run build`; typegen supplies `.next/types`. No web test runner/script exists. API integration tests are in `../api` and require `MONGODB_URI` plus the isolated `bechedaw_test` database (`cd ../api && npm test`).
