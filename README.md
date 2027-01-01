# Bechedaw.com — Web Client

Next.js 16 App Router frontend for Bechedaw.com, a community marketplace for buying and selling pre-owned goods. This package owns the browser UI, hosted Better Auth endpoints, and the `/api/backend/*` proxy rewrite to the sibling Express API in `../api`.

This repository is self-contained for client setup. The companion Express API lives in the separate `bechedaw-api` repository (sibling `../api` in a combined workspace); its routes are documented in `../api/docs/API_REFERENCE.md` when both repositories are checked out side by side. Live demo: [bechedaw-web-ruddy.vercel.app](https://bechedaw-web-ruddy.vercel.app/). The production deployment notes below cover hosting this client.

## Requirements

- Node.js 22+ and npm
- The Express API running (default `http://localhost:8000`)
- The same MongoDB database and Better Auth/JWT configuration as `../api`

## Setup

1. Copy `.env.example` to `.env` or `.env.local` and fill in local values matching `../api/.env`:

   ```bash
   cp .env.example .env.local
   ```

2. Install dependencies from this directory:

   ```bash
   npm ci
   ```

3. Start the API from `../api`, then start this app:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`. In development, the Next rewrite maps `/api/backend/*` to `${API_URL}/api/*`.

## Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | Shared MongoDB deployment used by Better Auth |
| `DB_NAME` | Yes | Database name (fallback `MONGODB_DB_NAME`) |
| `BETTER_AUTH_URL` | Yes | Public origin of this Next app, e.g. `http://localhost:3000`; used for JWT issuer/JWKS and OAuth callbacks |
| `BETTER_AUTH_SECRET` | Yes | Secret used by Better Auth; generate a unique value for each environment |
| `JWT_AUDIENCE` | No | JWT audience; keep consistent with API (`bechedaw-api` by default) |
| `API_URL` | No locally; required for deployment | Server-only Express origin for the `/api/backend` rewrite (defaults to `http://localhost:8000` only for local development) |
| `DEPLOYMENT_ENV` | No | Set to `production` on non-Vercel production hosts to enable fail-closed frontend configuration checks; Vercel supplies `VERCEL_ENV` automatically |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | No | Server-only Google OAuth credentials; Google sign-in is enabled only when both are set |

Assistant provider settings (`GEMINI_API_KEY`, `GEMINI_MODEL`, `CHATBOT_REQUIRE_AUTH`) belong to `../api` and are not read by this client. Never expose `API_URL`, `BETTER_AUTH_SECRET`, Google secrets, or provider keys through `NEXT_PUBLIC_*`. `.env` files are local secrets and must not be committed.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run test:e2e` | Playwright browser and axe regression tests |
| `npx next typegen` | Generate Next.js route types |
| `npx tsc --noEmit` | TypeScript check (run after `next typegen`) |

Recommended verification order:

```bash
npx next typegen
npx tsc --noEmit
npm run lint
npm run build
npm run test:e2e
```

Browser regression tests use Playwright and axe-core:

```bash
npx playwright install chromium
npm run test:e2e
```

They cover the public homepage, category/listing/detail routes, search/filter URL behavior, form validation, native registration-role keyboard controls, responsive overflow at 320/375/430/768/1024/1366/1440px, mobile navigation, assistant focus/Escape and in-flight request cancellation behavior, signed-out dashboard redirects, and axe checks on login/registration. The browser suite uses a local mocked API and does not verify MongoDB-backed buyer/seller/admin sessions or external providers; API integration tests remain in `../api`.

## Stack

- Next.js `16.5.3` (App Router, `dynamic = "force-dynamic"` for live/auth pages), React `19.3.1`, TypeScript
- Tailwind CSS v4 via `@tailwindcss/turbopack` with theme tokens in `src/app/globals.css` (no `tailwind.config`)
- Better Auth `1.7.32` + `@better-auth/mongo-adapter` hosted at `src/app/api/auth/[...all]/route.ts`
- Motion (`motion/react`) for hero reveals, scroll reveals, card hover/tap, menus, dialogs, and assistant transitions
- `lucide-react` icons

## Roles and features

- **Buyer (`role: "user"`):** browse/search listings and categories, wishlist items, check out through Stripe Checkout, view orders, leave eligible reviews, and receive notifications. OAuth-created accounts start in this role.
- **Seller (`role: "seller"`):** email seller sign-up starts with `sellerStatus: "pending"` until an admin approves the seller application; approved sellers submit listings for moderation and manage their listings and sales.
- **Admin (`role: "admin"`):** moderates listings and seller applications, manages users, and views analytics/transactions/audit logs.
- **Assistant:** Bechedaw Assistant is available to signed-in users when `GEMINI_API_KEY` is configured on `../api`; listing cards always come from the database response, never from model text. Closing the panel, unmounting the widget, or starting a replacement request aborts the in-flight browser request and suppresses abort errors.

## Source layout

- `src/app/` — App Router pages, layouts, and auth handlers
  - `page.tsx` — homepage; public data is fetched server-side
  - `listings/`, `categories/` — catalog browsing and detail pages
  - `checkout/[listingId]/` — protected checkout page
  - `contact/` — contact page with the live contact form
  - `login/`, `register/` — email/password and optional Google sign-in
  - `dashboard/` — role dashboards (`admin`, `user`, approved `seller`), notifications, profile, orders, listings, reviews
  - `error.tsx` — route-level error UI with retry (`reset`) and safe home link
- `src/components/` — shared client and server UI (`Navbar`, `ListingCard`, `Modal`, `AssistantWidget`, `DashboardShell`, `MotionProvider`, `MotionPrimitives`, etc.)
- `src/lib/` — API clients, auth/session helpers, server data fetching, formatting, types, navigation helpers
- `src/proxy.ts` — Next.js 16 proxy (formerly middleware) for route protection

## Architecture notes

- **Browser API calls:** use `apiFetch` / `apiDownload` from `src/lib/api.ts`. Requests go to same-origin `/api/backend/*`, rewritten in `next.config.ts` to `${API_URL}/api/*`. A short-lived JWT is fetched from `/api/auth/token` and cached in memory only; it is never stored in `localStorage`. Payment/API errors never clear the Better Auth session.
- **Server-side public fetches:** `src/lib/server-api.ts` exports `serverGetResult` (plus `unwrapServerResult` and `serverGetOptional`). Results distinguish a genuine `404` (`reason: "not-found"`) from timeouts, network failures, malformed responses, and `5xx` (`reason: "unavailable"`). Listing detail, category detail, checkout, homepage, and listings pages render `notFound()` only for real 404s and otherwise surface the route error state with retry instead of showing empty fallbacks as if data did not exist.
- **Auth layering:**
  1. `src/proxy.ts` redirects signed-out visitors on private routes, handles role/seller-status gates, rewrites auth lookup failures to `/session-error` without clearing cookies, and clears stale cookies only for definite signed-out responses.
  2. Server layouts/pages call `requireUser` from `src/lib/session.ts`; role dashboards enforce role/seller status.
  3. Express verifies the JWT and loads the live MongoDB user before authorizing. Frontend role visibility is not an authorization boundary.
- **Google OAuth:** optional; enabled only when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are both set. Better Auth owns `${BETTER_AUTH_URL}/api/auth/callback/google`; there is no custom callback route. OAuth-created users remain `role: "user"`, email sign-up with `signupIntent: "sell"` starts `role: "seller"` with `sellerStatus: "pending"`, and account linking is conservative (no trusted providers, no different-email linking, no profile overwrite on link). Real Google browser consent is an external step not covered by local automated tests.
- **Custom `useSession`:** use `src/lib/auth-client.ts` (not Better Auth's generated hook). Dispatch the `window` event `bechedaw:auth-changed` after auth mutations, and call `clearAuthTokenCache()` as needed.
- **Money formatting:** amounts are stored as integer minor units with currency; the API exposes both `priceMinor` and derived major-unit `price`. Use `formatMinor` for `*Minor` fields and `formatMoney` for major-unit fields in `src/lib/format.ts` (do not divide twice).
- **Notifications:** `/dashboard/notifications` renders inside `DashboardShell` using the same role-aware navigation (`src/lib/dashboard-nav.ts`) as the role dashboards; every role sidebar includes a Notifications link, and the Navbar badge/list refresh via the `bechedaw:notifications-changed` event.
- **Motion & reduced motion:** `MotionProvider` wraps the app in `MotionConfig reducedMotion="user"`. `MotionPrimitives.Reveal` provides scroll/hero reveals for Server Components while keeping server boundaries intact; `ListingCard`, `Navbar`, `Modal`, and `AssistantWidget` animate hover/tap, menus, dialogs, panel transitions, and loading dots. CSS also includes a `prefers-reduced-motion` fallback. Modal and assistant dialogs manage initial focus, keyboard close, and focus restoration; the account menu supports Arrow/Home/End/Escape.
- **Images & discovery:** `SafeImage` uses Next Image optimization only for the trusted ImgBB host and keeps arbitrary user-provided URLs browser-loaded (not server-fetched), with a local fallback. `app/robots.ts` and `app/sitemap.ts` expose public routes and exclude private account/checkout paths.
- **Search requests:** listing queries are debounced and stale in-flight browser requests are aborted when search parameters change. Assistant requests use the same `AbortSignal` pattern and are cancelled when the panel closes or the widget unmounts.
- **Contact form:** `ContactForm` posts to the Express `POST /api/contact` endpoint (via `/api/backend/contact`) with client validation and loading/error/success states. If SMTP is not configured on the API, the message is still stored server-side and the UI says email delivery is not configured rather than claiming an email was sent.
- **Navbar breakpoints:** desktop navigation, search, and account controls share the `lg` breakpoint; the mobile/tablet menu button and panel are available below `lg`, so 768–1023px viewports always have a working navigation path.
- **Login help text:** refers users to their registered email/password, Google sign-in if available, and the contact page; it does not point to nonexistent demo credentials in documentation.

Preserve `reactCompiler`, `serverExternalPackages: ["mongodb", "better-auth"]`, the `/api/backend` rewrite, and the Tailwind v4 `@tailwindcss/turbopack` CSS rule in `next.config.ts` unless a task specifically requires changing them.

## External checks

Local type checks, lint, and production builds do not verify live Google OAuth consent, real Stripe card payments, live Gemini responses, or SMTP delivery. Those require provider credentials and manual/browser verification.

## Production deployment

This is a Next.js server application (App Router with `force-dynamic` auth/dashboard pages and server-side `/api/backend` rewrites), not a purely static export. Use placeholders from your hosting provider; do not invent domains or commit production secrets.

1. Deploy the companion API service first and confirm its HTTPS origin and `/api/health/ready` endpoint.
2. Configure frontend environment variables from `.env.example`:
   - Required: `MONGODB_URI`, `DB_NAME`, `BETTER_AUTH_URL=https://YOUR_WEB_DOMAIN`, `BETTER_AUTH_SECRET` (unique, high-entropy), `API_URL=https://YOUR_API_DOMAIN`, and `JWT_AUDIENCE` matching the API.
   - Optional: `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` (both required to enable Google sign-in). Configure assistant settings (`GEMINI_API_KEY`, `GEMINI_MODEL`, `CHATBOT_REQUIRE_AUTH`) on the API service instead.
   - Vercel production automatically enables fail-closed checks for an explicit HTTPS Better Auth origin, non-local MongoDB URI, database name, audience, 32+ character auth secret, and public HTTPS `API_URL`. For another host, set `DEPLOYMENT_ENV=production` during build and runtime to enable the same frontend checks.
   - Keep all secrets server-only; never expose them as `NEXT_PUBLIC_*`.
3. Google OAuth: in Google Cloud Console create/configure a Web application OAuth client and register the exact callback `https://YOUR_WEB_DOMAIN/api/auth/callback/google`. Set `BETTER_AUTH_URL` to `https://YOUR_WEB_DOMAIN`; Better Auth owns the callback route, so do not add a custom callback route.
4. Build with `npm ci` then `npm run build`; start with `npm start` behind HTTPS. Your host must supply Node.js 22+, a public HTTPS origin, and outbound access to the API origin, MongoDB, and Google (if OAuth is enabled).
5. Set `BETTER_AUTH_URL`, `CLIENT_URL`, and `CORS_ORIGINS` on the API to the same public web origin. The browser only calls same-origin `/api/backend/*`; Next rewrites to `API_URL` server-side.
6. Keep the same `MONGODB_URI` database as the API and use `JWT_AUDIENCE` consistently on both services. Do not run `npm run seed` against production.
7. After deployment, verify `/`, `/api/auth/ok`, `/api/auth/jwks`, `/login`, `/contact`, and a protected dashboard route in a browser, then run the external acceptance plan with provider test credentials.

Real Google browser consent, live Stripe payment/webhook delivery, live Gemini responses, SMTP delivery, and production hosting were not verified by local automated tests.
