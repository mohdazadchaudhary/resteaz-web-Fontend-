# RestEaz Web

Next.js 16 frontend for the RestEaz restaurant platform: customer ordering, kitchen display, admin tables/menu, and the delivery map and checkout.

## Delivery map and checkout

* The delivery tab renders an interactive OpenStreetMap map with MapLibre GL JS. Pickup and destination markers, backend route geometry and the road network for the current viewport are drawn on it; routes are never computed in the browser.
* Backend endpoints used: `POST /api/routing/route`, `GET /api/routing/network` (bounding box), `POST /api/delivery-pricing/quote`, `GET /api/restaurants/{id}/pickup-point`, plus the delivery management APIs.
* Destination selection: click "Select on map", then click the map. The address is typed by the customer; there is no geocoding (see `GEOCODING.md`).
* OSM raster tiles are used for development. For production, configure a tile provider that complies with the OpenStreetMap tile usage policy (or self-host tiles).
* MapLibre's worker is served from `public/maplibre/maplibre-gl-worker.mjs` because Turbopack does not emit it. After upgrading `maplibre-gl`, copy the new worker: `Copy-Item node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs public/maplibre/maplibre-gl-worker.mjs`.
* Commands: `npm run dev`, `npm test` (Vitest), `npx tsc --noEmit`, `npm run build`.

## Admin console

The staff ERP lives under `/admin` with its own application shell
(`app/admin/layout.tsx`): a collapsible, responsive sidebar and a neutral
enterprise design system that is separate from the customer app. The root
layout no longer renders a global navigation bar.

Implemented modules: Overview (real KPIs), Sales & Revenue (charts and
breakdowns), Orders, Restaurants & Branches, Tables & QR (existing page),
Kitchen Display, Menu & Categories (existing page), Inventory & Grocery,
Suppliers & Purchases, Employees & Staff, Attendance, Salary & Payroll,
Delivery Management (MapLibre board), Customers, Payments, Reports (CSV
exports), Settings and Audit Logs. "Offers & Discounts" is marked **Soon**
because no backend module exists for it.

Admin API calls live in `lib/adminApi.ts` and their types in
`lib/adminTypes.ts`; shared UI primitives are in `components/admin/`.

Staff sign in at `/admin/login`. Sessions are tab-scoped in `sessionStorage` and
sent as bearer tokens; roles (`ADMIN`, `MANAGER`, `KITCHEN`) filter the sidebar,
and staff accounts are managed in Settings (ADMIN only).

---

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
