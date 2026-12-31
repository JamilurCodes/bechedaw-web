<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project notes

- This is the standalone Next.js 16 App Router package in `web/`; the Express API is the sibling `api/` package and there is no root npm workspace, so run commands from the package directory. Root `README.md` is the project setup/architecture doc; `web/README.md` documents this client package.
- Source layout: routes under `src/app`, components under `src/components` (admin panels in `src/components/admin`), helpers under `src/lib`; `@/*` maps to `src/*`.
- Auth is hosted here by Better Auth at `/api/auth/[...all]/route.ts` (`src/lib/auth.ts`): MongoDB adapter, email/password, JWT plugin (EdDSA, 15m tokens, audience `JWT_AUDIENCE` default `bechedaw-api`). `auth.ts` reads required `MONGODB_URI`/`BETTER_AUTH_SECRET` at module load. Roles (`admin`/`user`/`seller`), `sellerStatus`, and `isBanned` are server-controlled fields; seller sign-up starts as `role: seller`, `sellerStatus: pending`. Google OAuth is optional and enabled only when both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set; there is no custom callback route (Better Auth owns `${BETTER_AUTH_URL}/api/auth/callback/google`). Keep account linking conservative (no trusted providers, no different-email linking, no profile overwrite on link). `signupIntent: "sell"` is honored only on `/sign-up/email`; OAuth-created users always stay `role: "user"`. Email sign-up enforces >=6 chars with upper+lowercase, and banned emails are rejected at email sign-in.
- Browser API calls must go through `apiFetch`/`apiDownload` in `src/lib/api.ts`: same-origin `/api/backend/*` (rewritten in `next.config.ts` to `${API_URL}/api/*`), with a short-lived JWT fetched from `/api/auth/token` and cached in memory only. `API_URL` is server-only — never expose it or Gemini/ImgBB keys in `NEXT_PUBLIC_*`; the browser auth client uses `window.location.origin`.
- Server Components use `serverGetResult`/`unwrapServerResult`/`serverGetOptional` in `src/lib/server-api.ts` for public Express endpoints only. `serverGetResult` distinguishes genuine HTTP 404 (`reason: "not-found"`) from timeouts/network failures/malformed responses/5xx (`reason: "unavailable"`); public catalog pages call `notFound()` only on real 404 and otherwise throw to the route error boundary with retry. Protected data is fetched client-side with `apiFetch`. Pages/layouts that use session, cookies, or live API data export `const dynamic = "force-dynamic"` (all dashboard layouts do).
- Authorization is intentionally layered: `src/proxy.js` (exported `proxy`, Next 16 — do not rename to `middleware.js`) → server layout/page guards using `requireUser` from `src/lib/session.ts` → Express enforcement. When adding or moving protected routes, update both the proxy rules/matcher and the server guard. `/dashboard/user` allows any active account; approved-seller pages live under `src/app/dashboard/seller/(approved)/` and inherit its layout guard; pending/rejected sellers go to `/dashboard/seller/status`; admins go to `/dashboard/admin`; banned accounts go to `/unauthorized`. Proxy session-lookup failures rewrite to `/session-error` and must never clear cookies; only a definite signed-out response clears stale session cookies.
- Use the custom `useSession` from `src/lib/auth-client.ts`, not Better Auth's generated hook (it triggered an invalid-hook dispatcher error with React/Turbopack). It refreshes on the `window` event `bechedaw:auth-changed`; dispatch that event after auth mutations alongside `clearAuthTokenCache()`. `safeNextPath` exists in both `src/lib/navigation.ts` (client) and `src/lib/session.ts` (server) — keep the open-redirect guards.
- Preserve `reactCompiler`, `serverExternalPackages: ["mongodb", "better-auth"]`, the `/api/backend` rewrite, and the Tailwind v4 `@tailwindcss/turbopack` CSS rule in `next.config.ts` unless the task specifically requires changing them. Tailwind v4 theme tokens (`brand-*`, `accent-*`, `cream`, fonts, animations) live in `src/app/globals.css` via `@theme`; there is no `tailwind.config`.
- Money is stored as integer minor units with currency. The API serializes both `priceMinor` and derived major-unit `price`; format `*Minor` fields with `formatMinor` and major-unit fields with `formatMoney` from `src/lib/format.ts` — do not divide twice. Shared types live in `src/lib/types.ts`.
- `.env`/`.env.local` are local and secret-bearing. Never print or commit them; use `.env.example` for placeholders. Web env essentials: `MONGODB_URI`, `DB_NAME` (fallback `MONGODB_DB_NAME`), `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `JWT_AUDIENCE`, `API_URL`, optional `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` (server-only); optional browser hints `GEMINI_MODEL` and `CHATBOT_REQUIRE_AUTH` are also in `web/.env.example` (the Gemini key stays in `api/`). Both packages must share the same MongoDB database and auth origin/audience settings.

## Commands

- Run from `web/`: `npm ci`, `npm run dev`, `npm run lint`, `npm run build`, `npm start`.
- Verification order: `npx next typegen` → `npx tsc --noEmit` → `npm run lint` → `npm run build`. Run typegen before standalone `tsc`; `.next/types` supplies generated route types.
- No web test script or configured test runner is present; API integration tests live in `api/` (`cd api && npm test`, requires the `bechedaw_test` database). Full local usage also needs the API running and `cd api && npm run seed` only works while the web dev server is running.
