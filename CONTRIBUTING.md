# Contributing to RestEaz Web

Thanks for helping improve the RestEaz frontend. This guide covers the local workflow and checks expected for changes to this repository.

## Before you start

- Read [`README.md`](README.md) first. It is the source of truth for what is implemented; items under Roadmap are not implemented.
- Read [`AGENTS.md`](AGENTS.md) before changing Next.js-specific code. It points to the bundled Next.js documentation under `node_modules/next/dist/docs/` after `npm install`; do not remove its `nextjs-agent-rules` block.
- Install Node.js 20.9+ (verified with Node 24) and npm; use `package-lock.json` (`npm ci` for a clean install).
- Never commit `.env.local` or other `.env*` files (only `.env.example` is tracked), local secrets, `.next/`, `node_modules/` or `*.tsbuildinfo`.

## Development workflow

1. Create a feature branch from `main` (or the active development branch) and keep changes focused.
2. Match the existing structure:
   - `app/` - App Router pages. Customer flow lives in `app/page.tsx`, tracking in `app/order/[orderId]/page.tsx`, staff console under `app/admin/`.
   - `components/` - shared UI; admin components under `components/admin/`.
   - `lib/api.ts` - customer-facing API calls and shared catalog/order/tracking/routing/pricing/geocoding helpers. Keep staff-only delivery dispatch and admin report downloads in `lib/adminApi.ts`.
   - `lib/adminApi.ts` + `lib/adminTypes.ts` - admin ERP client and types.
   - `lib/` - framework-free helpers with Vitest unit tests.
3. Server state is fetched client-side; all prices, discounts, delivery fees, routes and status transitions must come from backend responses, never browser calculations.
4. Update `README.md`, [`GEOCODING.md`](GEOCODING.md) when relevant, and [`CHANGELOG.md`](CHANGELOG.md) for notable changes.

## Environment

Copy `.env.example` to `.env.local` and set:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Both values are inlined at build time; rebuild/redeploy after changing them. `NEXT_PUBLIC_APP_URL` has no fallback in code and is required for QR links. Never put secrets in `NEXT_PUBLIC_*` values.

## Checks

Run these before opening a pull request:

```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
```

Latest verified baseline: 3 test files / 14 tests passing, TypeScript clean, ESLint 0 errors (36 warnings), production build with 25 route entries (23 static, 2 dynamic).

## Assets and dependencies

- Real screenshots/demo assets only; do not fabricate screenshots or commit generated placeholder media.
- If you upgrade `maplibre-gl`, re-copy `node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs` to `public/maplibre/maplibre-gl-worker.mjs` and note it in the README.
- `socket.io-client` is currently unused; prefer the native WebSocket helpers in `lib/realtime.ts`.

## Security-sensitive changes

- Backend authorization is the security boundary; client-side role filtering in `AdminShell`/`AdminAuthGate` is UX only.
- Staff token lives in `sessionStorage`; report downloads and dispatch calls must attach `Authorization: Bearer <token>` through `adminApi`.
- Keep the customer delivery panel free of staff dispatch controls (active-delivery lists, courier updates, route recalculation).

## Pull request checklist

- [ ] Branch is up to date with the target branch.
- [ ] `npm test`, `npx tsc --noEmit`, `npm run lint` and `npm run build` pass.
- [ ] Behaviour changes have tests where practical and documentation updates.
- [ ] No `.env.local`, secrets, build output or generated assets are staged.
- [ ] `CHANGELOG.md` has an entry for notable changes.

## Reporting issues

Include the steps to reproduce, expected vs actual behaviour, browser/Node versions, and whether the backend was running in mock or Razorpay provider mode.
