# RestEaz Web

Next.js frontend for **RestEaz** — a customer ordering experience (QR dine-in, delivery, pickup, payment and order tracking) and a staff admin console (kitchen display, table sessions/billing, menu, inventory, HR/payroll, offers, delivery dispatch, reports and audit) in one application.

| | |
|---|---|
| **Repository** | [mohdazadchaudhary/resteaz-web-Fontend-](https://github.com/mohdazadchaudhary/resteaz-web-Fontend-) |
| **Backend** | [mohdazadchaudhary/resteaz-web-backend](https://github.com/mohdazadchaudhary/resteaz-web-backend) (must run on `NEXT_PUBLIC_API_URL`, default `http://localhost:8080`) |
| **Framework** | Next.js 16.3.5 (App Router) · React 19.2.8 · TypeScript 5 |
| **Styling / UI** | Tailwind CSS v4 · lucide-react · qrcode.react · MapLibre GL JS 6 |
| **Realtime** | Native browser WebSocket (REST polling retained as fallback) |
| **Testing** | Vitest 5 + ESLint 9 + `tsc --noEmit` |

---

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Screenshots and demo](#screenshots-and-demo)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Application routes](#application-routes)
- [How it works](#how-it-works)
  - [Customer ordering (QR / delivery / pickup)](#customer-ordering-qr--delivery--pickup)
  - [Payments and order tracking](#payments-and-order-tracking)
  - [Delivery map, geocoding and routing](#delivery-map-geocoding-and-routing)
  - [Staff sign-in and roles](#staff-sign-in-and-roles)
  - [Kitchen display and realtime updates](#kitchen-display-and-realtime-updates)
  - [Admin console modules](#admin-console-modules)
- [Project structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment configuration](#environment-configuration)
- [Running locally](#running-locally)
- [Testing and quality checks](#testing-and-quality-checks)
- [Production deployment](#production-deployment)
- [Security](#security)
- [Known limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Related documentation](#related-documentation)
- [License](#license)

---

## Overview

RestEaz Web is a single Next.js App Router project with two distinct surfaces:

- **Customer surface** at `/` — browse the live menu, build a tray with add-ons, apply an offer, choose dine-in (table QR), delivery (map-based destination, route preview and fee quote) or pickup, pay at the counter or via UPI (demo/mock provider unless the backend implements a real gateway), and track the order at `/order/[orderId]`.
- **Staff surface** at `/admin` — a protected console with role-filtered navigation for daily operations and ERP modules, plus an inline kitchen board on the customer app at `/#kds`.

Everything is rendered from data fetched from the RestEaz backend. Prices, discounts, delivery fees, routes and status transitions are calculated and validated by the backend; the frontend never computes routes or final prices itself.

> **Source of truth:** this README reflects the code in this repository. Items under [Roadmap](#roadmap) are planned, not implemented. Payments are **demo/mock** until the backend's Razorpay provider is implemented.

---

## Features

### Customer ordering
- **Dine-in via table QR:** `/table/[qrToken]` redirects to `/?qrToken=...`. The page resolves the table with `GET /api/tables/{qrToken}`; when no token is present it falls back to the first active table, and a "Change Table" selector updates the `qrToken` in the URL.
- **Delivery and pickup modes:** delivery collects an address, map-picked coordinates, route preview and fee quote; pickup requires only a restaurant.
- **Live menu browsing:** categories, dietary filter, text search, images resolved from the backend base URL, availability states and add-on selection (a checkbox per available extra).
- **Tray / cart:** item quantities (`−` / `+`), selected add-ons, live subtotal, offer code validation against `/api/offers/validate`, delivery fee integration, and checkout with customer name/phone.
- **Payments:** `Pay at Counter` or `Pay Now with UPI`. In mock mode a demo outcome selector (`SUCCESS` / `FAILED`) is shown; failed UPI payments can be retried without creating a duplicate order.
- **Table bill:** dine-in guests see the shared table session summary and can press **Request bill** (`POST /api/tables/{qrToken}/request-bill`).
- **Order confirmation and tracking:** after placing an order the page links to `/order/[orderId]` ("Track Order" / "Track payment status").

### Order tracking
- `/order/[orderId]` polls the order every 5 seconds, shows status progress (cancelled state included), fulfilment type, table or delivery address, items and add-ons, delivery fee, totals, offer details and payment status.
- For delivery orders it also loads the linked delivery and shows status, destination address, courier name/phone, ETA, planned distance, dispatch time and delivered time.
- A public WebSocket (`/ws/deliveries?orderId=`) triggers earlier refreshes; polling remains the fallback.
- Demo/mock payments are clearly labelled in the UI ("DEMO / MOCK; no real payment collected").

### Delivery map
- MapLibre GL JS map with OpenStreetMap raster tiles, pickup and destination markers, backend route geometry and the road network for the current viewport.
- Address search via the backend geocoding endpoints (**Find** button); clicking the map sets the destination and, when the address field is empty, reverse-geocodes to fill it.
- Route preview and delivery pricing quote from backend APIs. When active deliveries exist, the panel also shows an **Active deliveries** dropdown and a **Recalculate** button (the button calls a staff-only backend endpoint — see [Known limitations](#known-limitations)).
- Routes are **never computed in the browser**.

### Staff authentication and roles
- Dedicated sign-in page at `/admin/login`; a client-side gate (`AdminAuthGate`) verifies stored tokens against `GET /api/auth/me` and redirects unauthenticated visitors to the login page.
- Sessions are tab-scoped in `sessionStorage` (`resteaz.staff.token`, `resteaz.staff.user`) and sent as `Authorization: Bearer <token>`.
- Role-filtered sidebar: `ADMIN` sees everything; `MANAGER` does not see Employees, Attendance, Payroll, Settings or Audit; `KITCHEN` sees Kitchen Display only and is redirected from `/admin` to `/admin/kitchen`.
- Logout revokes the token via `POST /api/auth/logout` and clears local storage.

### Admin console
- Overview KPIs, sales & revenue analytics with charts, orders board, restaurants/branches, tables & QR code generator/download, billing & table sessions, kitchen display, menu & categories with image upload and add-ons, inventory & grocery, suppliers & purchases, offers & discounts, employees, attendance, payroll, delivery dispatch board, customers, payments, reports (CSV/PDF/Excel), settings with staff account management (ADMIN) and audit logs.
- Tables use a shared enterprise-style UI (`components/admin/ui.tsx`) inside a collapsible responsive shell (`AdminShell`), separate from the customer app.

### Realtime
- Staff order events over `/ws/orders?token=` with exponential-backoff reconnect (capped at 30 s) and REST polling fallback.
- Customer delivery events over `/ws/deliveries?orderId=` with the same reconnect strategy.

---

## Screenshots and demo

No screenshots, GIFs or demo videos are committed to this repository. `public/` contains only the default Next.js SVG icons and the vendored MapLibre worker (`public/maplibre/maplibre-gl-worker.mjs`).

To see the application live, run the backend (see the [backend README](https://github.com/mohdazadchaudhary/resteaz-web-backend)) and then this frontend:

- Customer ordering: `http://localhost:3000/`
- Inline kitchen board (requires staff sign-in): `http://localhost:3000/#kds`
- Admin sign-in / console: `http://localhost:3000/admin/login` → `http://localhost:3000/admin`
- Table QR link format: `http://localhost:3000/table/<qrToken>` (generated in **Tables & QR Management**; requires `NEXT_PUBLIC_APP_URL`)

Default backend development admin: `admin` / `admin123` (set `ADMIN_PASSWORD` on the backend for any shared environment).

---

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser"]
        CUST["Customer pages<br/>/ · /table/[qrToken] · /order/[orderId]"]
        KDS["Inline KDS<br/>/#kds"]
        ADMIN["Admin console<br/>/admin/**"]
    end

    subgraph NextApp["Next.js 16 App Router"]
        PAGES["app/** pages (client components)"]
        COMP["components/<br/>DeliveryPanel · DeliveryMap<br/>admin/AdminAuthGate · AdminShell · StaffUsersCard · ui"]
        HOOKS["hooks/<br/>useOrderEvents · useDeliveryEvents · useRoadNetwork"]
        LIBS["lib/<br/>api.ts · adminApi.ts · adminTypes.ts<br/>auth.ts · realtime.ts · delivery.ts · kitchen.ts"]
    end

    subgraph Backend["RestEaz backend · Spring Boot"]
        REST["REST API /api/**"]
        WS["WebSockets<br/>/ws/orders · /ws/deliveries"]
    end

    subgraph External["Third party"]
        TILES["OpenStreetMap raster tiles"]
        GEO["Backend geocoding → Nominatim"]
    end

    CUST --> PAGES
    KDS --> PAGES
    ADMIN --> PAGES
    PAGES --> COMP
    PAGES --> HOOKS
    COMP --> LIBS
    HOOKS --> LIBS
    LIBS -->|"fetch JSON + Bearer token"| REST
    HOOKS -->|"native WebSocket"| WS
    COMP -->|"map tiles"| TILES
    COMP -->|"search / reverse"| GEO
```

### Realtime update flow

```mermaid
sequenceDiagram
    autonumber
    participant K as Kitchen / Orders page
    participant API as Backend REST
    participant WS as /ws/orders
    participant T as /order/[orderId] tracking
    participant DWS as /ws/deliveries

    K->>API: GET /api/orders/restaurant/{id} (staff token)
    K->>WS: connect ?token=<staff token>
    API-->>WS: ORDER_CREATED / ORDER_UPDATED
    WS-->>K: order event (ids + statuses only)
    K->>API: Refetch queue (polling also runs every 8–20 s)

    T->>API: GET /api/orders/{id} (every 5 s)
    T->>DWS: connect ?orderId=<id> (delivery orders only)
    API-->>DWS: DELIVERY_UPDATED
    DWS-->>T: delivery status event
    T->>API: Refresh order + delivery
```

---

## Tech stack

| Area | Technology | Version / notes |
|---|---|---|
| Framework | Next.js | `16.3.5` (App Router, Turbopack dev/build) |
| UI library | React / React DOM | `19.2.8` |
| Language | TypeScript | `^5` (strict config via `tsconfig.json`) |
| Styling | Tailwind CSS v4 | `tailwindcss` + `@tailwindcss/postcss`, `@import "tailwindcss"` in `app/globals.css` |
| Fonts | `next/font/google` | Geist and Geist Mono |
| Icons | lucide-react | `^1.48.0` |
| QR codes | qrcode.react | `^4.2.0` (`QRCodeCanvas` in Tables & QR) |
| Map | maplibre-gl | `^6.21.0` with OSM raster tiles; worker served from `public/maplibre/maplibre-gl-worker.mjs` |
| Realtime | Browser `WebSocket` | `socket.io-client ^4.8.3` is listed in `package.json` but is **not imported anywhere**; the app uses native WebSocket helpers in `lib/realtime.ts` |
| Unit tests | Vitest | `^5.1.2` (`npm test` → `vitest run`) |
| Lint | ESLint 9 + `eslint-config-next` | `16.3.5`; `react-hooks/set-state-in-effect` set to warn |
| Package manager | npm | Lockfile `package-lock.json` |

The project has no global state library, no data-fetching library (React Query/SWR) and no component library; pages use local React state and `fetch` wrappers in `lib/`.

---

## Application routes

Next.js `npm run build` lists **25 route entries**: 23 statically prerendered entries (including `/_not-found`) and 2 dynamic routes (`/order/[orderId]`, `/table/[qrToken]`).

### Customer routes

| Route | Rendering | Purpose |
|---|---|---|
| `/` | Static | Customer ordering app (Dine-In / Delivery / Pickup); staff-only inline KDS when the URL hash is `#kds` |
| `/table/[qrToken]` | Dynamic (server) | Redirects to `/?qrToken=<token>` |
| `/order/[orderId]` | Dynamic (client data) | Order tracking with status steps, items, payment and delivery details |

### Staff routes

| Route | Sidebar label | Access in UI | Purpose |
|---|---|---|---|
| `/admin/login` | — | Public | Staff sign-in |
| `/admin` | Overview | ADMIN, MANAGER (KITCHEN redirected to `/admin/kitchen`) | Business overview KPI cards |
| `/admin/sales` | Sales & Revenue | ADMIN, MANAGER | Revenue/order analytics, charts and breakdowns |
| `/admin/orders` | Orders | ADMIN, MANAGER | Restaurant order list with status/fulfilment filters and lifecycle actions |
| `/admin/restaurants` | Restaurants / Branches | ADMIN, MANAGER | Create/list/update branches with pickup coordinates |
| `/admin/tables` | Tables & QR Management | ADMIN, MANAGER | Create tables, toggle active, generate/preview/download QR PNG |
| `/admin/billing` | Billing & Sessions | ADMIN, MANAGER | Table sessions: request bill, settle (full/selected orders), transfer, cancel |
| `/admin/kitchen` | Kitchen Display | ADMIN, MANAGER, KITCHEN | Live ticket board with item status, priority and elapsed time |
| `/admin/menu` | Menu & Categories | ADMIN, MANAGER | Categories, menu items, add-ons, availability and image upload |
| `/admin/inventory` | Inventory & Grocery | ADMIN, MANAGER | Grocery items, stock movements, ledger and summary alerts |
| `/admin/suppliers` | Suppliers & Purchases | ADMIN, MANAGER | Suppliers, purchase invoices and supplier payments |
| `/admin/offers` | Offers & Discounts | ADMIN, MANAGER | Create/edit offers (percentage, flat amount, free delivery), toggle active, delete |
| `/admin/delivery` | Delivery Management | ADMIN, MANAGER | Dispatch board with map, courier assignment, status progression, route recalculation |
| `/admin/customers` | Customers | ADMIN, MANAGER | Customers grouped by phone from orders |
| `/admin/payments` | Payments & Transactions | ADMIN, MANAGER | Payment attempts list (no provider signature) |
| `/admin/reports` | Reports & Analytics | ADMIN, MANAGER | CSV/PDF/Excel export buttons for sales, inventory, payroll and attendance |
| `/admin/employees` | Employees & Staff | ADMIN | Employee profiles and status management |
| `/admin/attendance` | Attendance | ADMIN | Daily attendance entry, overtime and monthly summaries |
| `/admin/payroll` | Salary & Payroll | ADMIN | Payroll generation, payslips, mark paid, salary advances |
| `/admin/settings` | Settings | ADMIN | Staff users & roles (ADMIN only) and runtime configuration cards |
| `/admin/audit` | Audit Logs | ADMIN | Administrative audit trail |

Navigation filtering is implemented in `components/admin/AdminShell.tsx`; the backend enforces the corresponding permissions on its API (for example, a `KITCHEN` user cannot call `/api/admin/**`, and only `ADMIN` can manage staff). In the sidebar a `KITCHEN` user only sees **Kitchen Display** (`/admin/kitchen`) and is redirected from `/admin` to `/admin/kitchen`; the backend order APIs also allow the `KITCHEN` role, so the restriction for `/admin/orders` is a UI choice on top of the backend rules.

---

## How it works

### Customer ordering (QR / delivery / pickup)

1. On load, `/` fetches active restaurants, active tables, categories and menu items in parallel. If `?qrToken` is present it resolves that table via `GET /api/tables/{qrToken}`; otherwise it selects the first active table. The Change Table selector updates the URL's `qrToken`.
2. The order mode switcher offers:
   - **Dine-In** — requires a selected active table/restaurant; shows the table context and the shared bill panel (summary + **Request bill**).
   - **Delivery** — requires a restaurant selection, a typed address and destination coordinates picked on the map (or found via geocoding). The `DeliveryPanel` shows the backend route preview and fee quote, and passes the quote to the tray totals.
   - **Pickup** — requires an active restaurant; no table or address.
3. Menu items can be filtered by category, dietary type and search text. Unavailable items are disabled. Available add-ons are selected per item with checkboxes and are sent with quantity `1` (the backend accepts add-on quantities from 1 to 20 and snapshots the add-on name and price on the order item).
4. The tray holds items/add-ons, shows subtotal, delivery fee, discount and total, and validates entered offer codes through `POST /api/offers/validate`.
5. Checkout validates the destination/table, builds an idempotency key (a `crypto.randomUUID()` tied to the current order fingerprint so retries of the same checkout reuse it) and calls `POST /api/orders`.
6. On success the page shows a confirmation with the order ID and links to `/order/[orderId]`. For UPI the payment attempt runs right after order creation; if it fails, the page shows a retry action that calls `POST /api/orders/{id}/payment/retry` instead of creating a new order.

### Payments and order tracking

- **Counter:** the order is placed with payment status `PENDING`; the confirmation/tracking page shows the pending payment until staff settle it.
- **UPI (mock):** after `POST /api/orders`, the page calls `POST /api/payments/orders/{id}`. In mock mode the user can choose the simulated outcome (`SUCCESS` / `FAILED`) via the "demo control" selector; the UI text explicitly states this is not a real payment screen. Failed attempts stay on the order and can be retried; successful payments are idempotent.
- **Tracking page** (`/order/[orderId]`):
  - fetches the order on mount and polls every 5 s;
  - shows status steps for the order lifecycle, cancelled state, items with add-ons, fulfilment, table number or delivery address, delivery fee, totals, offer name/code/discount, customer info and payment method/status;
  - appends "(DEMO / MOCK; no real payment collected)" when `order.payment.demo` is true;
  - for delivery orders fetches `GET /api/deliveries/order/{orderId}`, shows the delivery card, connects `useDeliveryEvents` for instant refresh, and keeps polling as fallback.

### Delivery map, geocoding and routing

**Components**
- `components/DeliveryMap.tsx` — MapLibre GL JS map with OpenStreetMap raster tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`, attribution shown). Registers the worker with `setWorkerUrl("/maplibre/maplibre-gl-worker.mjs")` because Turbopack does not emit the MapLibre worker chunk. Draws pickup/destination markers, the backend route geometry and road-network edges; reports the viewport bounding box to the parent; in selection mode a map click sets the destination.
- `components/DeliveryPanel.tsx` — address input with **Find** (forward geocode via `GET /api/geocoding/search`), map click destination with reverse geocoding (`GET /api/geocoding/reverse`) only when the address field is empty, pickup point resolution (`GET /api/restaurants/{id}/pickup-point`), route preview (`POST /api/routing/route`), delivery quote (`POST /api/delivery-pricing/quote`), active delivery list (`GET /api/deliveries/active`) and route recalculation (`POST /api/deliveries/{id}/recalculate`, staff-only on the backend). The component is used in the customer delivery mode; the admin Delivery Management page imports the same `DeliveryMap` component with its own controls.
- `hooks/useRoadNetwork.ts` — requests `GET /api/routing/network` for the current viewport, debounced by 400 ms; viewports wider than 0.2° in latitude or longitude are skipped so a city map does not fetch the entire imported network.
- The admin **Delivery Management** page imports the same map dynamically and adds status transitions, courier name/phone updates and recalculation for deliveries of the selected restaurant.

**Rules**
- The browser never computes routes, distances or fees; all come from backend responses.
- If geocoding is disabled or fails (backend returns `503`), the address search shows an error and the customer continues by clicking the map.
- The source of truth for the map picker is the coordinate pair; the address string is descriptive.
- Geocoding details and provider policy are documented in [GEOCODING.md](GEOCODING.md).

**MapLibre worker maintenance** — after upgrading `maplibre-gl`, copy the new worker into `public/maplibre/`:

```powershell
# Windows PowerShell
Copy-Item node_modules\maplibre-gl\dist\maplibre-gl-worker.mjs public\maplibre\maplibre-gl-worker.mjs
```

```bash
# Linux / macOS
cp node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs public/maplibre/maplibre-gl-worker.mjs
```

### Staff sign-in and roles

```mermaid
stateDiagram-v2
    [*] --> LoginPage: open /admin without session
    LoginPage --> AdminShell: POST /api/auth/login succeeds
    AdminShell --> AdminShell: token verified by GET /api/auth/me
    AdminShell --> LoginPage: no token / 401 on /api/auth/me
    AdminShell --> LoginPage: Logout (POST /api/auth/logout)
    AdminShell --> KitchenPage: KITCHEN visits /admin
```

- `/admin/login` calls `adminApi.login(username, password)` and stores `{token, user}` in `sessionStorage`; if a token already exists the page redirects straight to `/admin`.
- `app/admin/layout.tsx` wraps the console in `AdminAuthGate`, which skips the check on `/admin/login`, redirects to login when no token exists, and verifies the token with `GET /api/auth/me` before rendering `AdminShell`; on failure it clears storage and redirects.
- `AdminShell` shows the staff user's username/role, groups the navigation, filters items by role, redirects `KITCHEN` users from `/admin` to `/admin/kitchen`, and logs out from the header.
- `StaffUsersCard` on Settings (ADMIN only) lists staff accounts and supports create (username, password ≥ 8 characters, role), role change, activate/deactivate and delete. The backend refuses to remove the last active admin or self-delete.

### Kitchen display and realtime updates

There are two kitchen views backed by the same staff queue API (`GET /api/orders/restaurant/{restaurantId}`):

1. **Admin KDS** at `/admin/kitchen` (sidebar item "Kitchen Display"):
   - columns: **New orders** (`PENDING`) → **Accepted** (`CONFIRMED`) → **Preparing** (`PREPARING`) → **Ready to serve** (`READY`);
   - primary action advances the order (`Accept order`, `Start preparation`, `Mark ready`, `Complete` → `COMPLETED`);
   - each item can be advanced (`PENDING → PREPARING → READY`);
   - priority cycle button (`NORMAL` → `HIGH` → `URGENT` → `NORMAL`), priority badge, elapsed minutes since creation (timer refreshed every 30 s) and payment status badge;
   - sorted by priority (URGENT → HIGH → NORMAL) then oldest first (`lib/kitchen.ts`);
   - realtime: `useOrderEvents` on `/ws/orders?token=...` triggers an immediate refetch; polling every 20 s is the fallback.
2. **Inline customer-app KDS** at `/#kds` (visiting `/#kds` switches the customer page to the staff view):
   - requires a staff token (link to `/admin/login` when signed out; the queue fetch is skipped without a token);
   - restaurant selector, polling every 8 s plus `useOrderEvents` realtime refresh.

Realtime hooks:
- `useOrderEvents` — builds `ws(s)://<API host>/ws/orders?token=<token>` (token from `sessionStorage`); ignores malformed frames; reconnects with exponential backoff (`1 s · 2^attempts`, capped at 30 s); does nothing when disabled or no token.
- `useDeliveryEvents` — builds `ws(s)://<API host>/ws/deliveries?orderId=<id>`; same backoff; enabled only for delivery orders on the tracking page.
- `lib/realtime.ts` converts the API base URL's `http`/`https` scheme to `ws`/`wss` and strips trailing slashes.

Other polling intervals: admin Orders every 10 s, admin Kitchen every 20 s, inline KDS every 8 s, order tracking every 5 s.

### Admin console modules

| Page | What it does in the UI | Backend APIs used |
|---|---|---|
| Overview | KPI cards for today's/monthly revenue, monthly expenses, estimated net profit, order counts, average order value, tables (active/available/occupied), active deliveries and customers | `GET /api/admin/analytics/overview` |
| Sales & Revenue | Date range picker, revenue/order charts, previous period comparison, top/least items, payment-method and fulfilment breakdowns | `GET /api/admin/analytics/sales?from=&to=` |
| Orders | Restaurant selector, status and fulfilment filters, visible non-cancelled revenue sum, advance status, cancel order, 10 s refresh | `GET /api/restaurants`, `GET /api/orders/restaurant/{id}`, `PATCH /api/orders/{id}/status`, `POST /api/orders/{id}/cancel` |
| Restaurants / Branches | List, create and edit branches including pickup latitude/longitude | `GET/POST/PUT /api/restaurants` |
| Tables & QR Management | Create tables for a restaurant, activate/deactivate tables, preview QR code, download QR PNG (`resteaz-table-<number>-qr.png`) with URL `NEXT_PUBLIC_APP_URL/table/<qrToken>` | `GET/POST /api/tables`, `PATCH /api/tables/{id}/status`, `GET /api/restaurants` |
| Billing & Sessions | Active/all session filter, session order lines and totals, request bill, settle (with payment method and reference), partial settlement by selected orders, table transfer, cancel empty session | `/api/admin/table-sessions/**` |
| Kitchen Display | Ticket board with order/item progression, priority, elapsed time and payment badges (see above) | `GET /api/orders/restaurant/{id}`, order PATCH/cancel endpoints, `/ws/orders` |
| Menu & Categories | Category CRUD, menu item CRUD with image upload preview, add-on selection/creation, availability actions | `/api/categories/**`, `/api/menu/**`, `/api/add-ons/**` |
| Inventory & Grocery | Grocery item create/edit/deactivate, stock movement entry, movement ledger, summary alerts (low stock, expiring, stock value) | `/api/admin/inventory/**` |
| Suppliers & Purchases | Supplier list/create/edit, purchase creation with line items, purchase list/detail, record supplier payments | `/api/admin/suppliers/**`, `/api/admin/purchases/**` |
| Offers & Discounts | Offer list with type/value/limits/validity/usage, create/edit (PERCENTAGE, FLAT_AMOUNT, FREE_DELIVERY), activate/deactivate, delete | `/api/admin/offers/**` |
| Delivery Management | Restaurant selector, delivery list with 15 s refresh, map with the selected delivery's route geometry and road network, courier name/phone inputs, next-status action, route recalculation | `/api/deliveries/**`, `/api/restaurants/{id}/pickup-point`, `/api/routing/network` |
| Customers | Customers grouped by phone with order count, lifetime spend and last activity | `GET /api/admin/analytics/customers` |
| Payments & Transactions | Payment attempts with method/provider/status (no provider signature) | `GET /api/admin/analytics/payments` |
| Reports & Analytics | Date range / month selectors and CSV, PDF and Excel download buttons for sales, inventory, payroll and attendance | `/api/admin/reports/{sales,inventory,payroll,attendance}.{csv,pdf,xlsx}` (see [Known limitations](#known-limitations) about authentication on these downloads) |
| Employees & Staff | Employee list/create/edit and status changes | `/api/admin/employees/**` |
| Attendance | Monthly attendance entry/upsert and summary | `/api/admin/attendance/**` |
| Salary & Payroll | Payroll generation, payslips, summary/overview, mark paid, salary advances | `/api/admin/payroll/**` |
| Settings | Staff users & roles card (ADMIN), API base URL, map/routing, geocoding, delivery pricing, payroll policy, security and known-gaps information cards | `/api/admin/users/**`, `/api/auth/**` |
| Audit Logs | Administrative audit trail with entity filter/limit | `GET /api/admin/audit-logs?entityType=&limit=` |

Shared client modules:
- `lib/api.ts` — customer-facing calls plus shared catalog/order/delivery/routing/pricing/geocoding methods; reads `NEXT_PUBLIC_API_URL` (fallback `http://localhost:8080`); attaches the stored bearer token automatically when present; `resolveImageUrl` resolves relative `/uploads/...` image paths against the API base URL; `readErrorMessage` extracts `message`/`error`/raw text from error responses.
- `lib/adminApi.ts` + `lib/adminTypes.ts` — admin ERP calls and response types; keeps admin and customer surfaces separate.
- `lib/auth.ts` — `sessionStorage` token/user helpers and `hasRole`.
- `lib/delivery.ts` — coordinate validation, distance/duration/currency formatting and route bounding boxes (unit tested).
- `lib/kitchen.ts` — priority-then-age kitchen sorting (unit tested).
- `lib/realtime.ts` — WebSocket URL builders and event types (unit tested).

---

## Project structure

```text
resteaz-web/
├── app/
│   ├── layout.tsx                  # Root layout, Geist fonts, metadata
│   ├── globals.css                 # Tailwind v4 entry and theme variables
│   ├── page.tsx                    # Customer ordering app + inline #kds staff view
│   ├── favicon.ico
│   ├── table/[qrToken]/page.tsx    # Server redirect to /?qrToken=...
│   ├── order/[orderId]/page.tsx    # Order tracking page
│   └── admin/
│       ├── layout.tsx              # Wraps admin console in AdminAuthGate
│       ├── page.tsx                # Overview
│       ├── login/page.tsx          # Staff sign-in
│       ├── sales/page.tsx
│       ├── orders/page.tsx
│       ├── restaurants/page.tsx
│       ├── tables/page.tsx
│       ├── billing/page.tsx
│       ├── kitchen/page.tsx
│       ├── menu/page.tsx
│       ├── inventory/page.tsx
│       ├── suppliers/page.tsx
│       ├── offers/page.tsx
│       ├── delivery/page.tsx
│       ├── customers/page.tsx
│       ├── payments/page.tsx
│       ├── reports/page.tsx
│       ├── employees/page.tsx
│       ├── attendance/page.tsx
│       ├── payroll/page.tsx
│       ├── settings/page.tsx
│       └── audit/page.tsx
├── components/
│   ├── DeliveryMap.tsx             # MapLibre GL JS map (OSM tiles, worker)
│   ├── DeliveryPanel.tsx           # Address search, map picker, route, quote, active deliveries
│   └── admin/
│       ├── AdminAuthGate.tsx       # Client-side session gate
│       ├── AdminShell.tsx          # Responsive collapsible sidebar shell
│       ├── BarChart.tsx            # Lightweight chart component
│       ├── StaffUsersCard.tsx      # Staff account management (ADMIN)
│       └── ui.tsx                  # Cards, PageHeader, Badge, StatCard, buttons, EmptyState, etc.
├── hooks/
│   ├── useOrderEvents.ts           # Staff order WebSocket
│   ├── useDeliveryEvents.ts        # Public delivery WebSocket
│   └── useRoadNetwork.ts           # Debounced viewport road-network fetch
├── lib/
│   ├── api.ts, adminApi.ts, adminTypes.ts
│   ├── auth.ts, realtime.ts, delivery.ts, kitchen.ts
│   ├── delivery.test.ts, kitchen.test.ts, realtime.test.ts
│   └── custom_code/                # Empty legacy Dart placeholders (unused by the Next app)
├── public/
│   ├── maplibre/maplibre-gl-worker.mjs
│   └── *.svg                       # Default Next.js icons
├── docs/                           # Project reports and notes
├── GEOCODING.md                    # Geocoding implementation and provider notes
├── BACKEND_FEATURE_INVENTORY.md    # Earlier static feature review (kept for history; may be stale)
├── AGENTS.md / CLAUDE.md           # Repository working notes for contributors/agents
├── eslint.config.mjs
├── next.config.ts                  # Empty Next config (no custom headers/redirects)
├── postcss.config.mjs
├── package.json / package-lock.json
└── tsconfig.json
```

---

## Prerequisites

| Tool | Requirement |
|---|---|
| Node.js | **≥ 20.9.0** (Next.js 16 requirement; verified with Node `v24.15.0`) |
| npm | Comes with Node (verified with npm `11.16.0`; `package-lock.json` is committed) |
| RestEaz backend | Running and reachable at `NEXT_PUBLIC_API_URL` (default `http://localhost:8080`), with its PostgreSQL database and road network configured |
| Network access | The browser loads OSM raster tiles from `tile.openstreetmap.org` for maps |

---

## Installation

```bash
# 1. Clone
git clone https://github.com/mohdazadchaudhary/resteaz-web-Fontend-.git
cd resteaz-web-Fontend-

# 2. Install dependencies (use `npm ci` for a clean lockfile install)
npm install
```

Create a local `.env.local` file (it is git-ignored by `.env*` in `.gitignore` and is not committed):

```env
NEXT_PUBLIC_API_URL=http://localhost:8080
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Start the backend first (see the [backend repository](https://github.com/mohdazadchaudhary/resteaz-web-backend)), then start the frontend:

```powershell
# Windows PowerShell
npm run dev
```

```bash
# Linux / macOS
npm run dev
```

Open `http://localhost:3000`.

---

## Environment configuration

Only two public environment variables are read by the frontend code. Both are inlined by Next.js at **build time** when prefixed with `NEXT_PUBLIC_`, so a rebuild/redeploy is required after changing them.

| Variable | Read in | Required | Description |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | `lib/api.ts` (used by both `apiService` and `adminApi`) | Optional (defaults to `http://localhost:8080`) | Backend base URL. WebSocket URLs are derived from it by replacing `http://` → `ws://` and `https://` → `wss://`. Menu image URLs under `/uploads/...` are resolved against this base. |
| `NEXT_PUBLIC_APP_URL` | `app/admin/tables/page.tsx` | Required for QR generation | Public origin of this frontend used to build table QR links: `${NEXT_PUBLIC_APP_URL}/table/${qrToken}`. There is **no fallback** in code, so if the variable is unset QR codes encode `undefined/table/<token>`. Set it to the origin users will open (for example `https://app.example.com` in production). |

Notes:

- No `.env.example` file is committed in this repository; `.env.local` is strictly local. Do not commit `.env*` files.
- `NEXT_PUBLIC_*` values are visible in the browser bundle — never put secrets in them.
- No other environment variables are read by the application code (`process.env` usage is limited to the two above).
- The Settings page displays the active `NEXT_PUBLIC_API_URL` for troubleshooting.

---

## Running locally

```powershell
# Windows PowerShell — development server (Turbopack)
npm run dev

# Production build and local production server
npm run build
npm run start
```

```bash
# Linux / macOS
npm run dev
npm run build
npm run start
```

- Dev server: `http://localhost:3000` (Next.js picks another port if 3000 is busy).
- Make sure the backend is running at the URL configured in `NEXT_PUBLIC_API_URL`, otherwise menu loading, sign-in and all other API calls fail.
- To exercise a table QR flow, open **Admin → Tables & QR Management**, download or copy a table's QR link (`NEXT_PUBLIC_APP_URL/table/<qrToken>`), and open it in a browser.

---

## Testing and quality checks

```bash
npm test              # Vitest: lib/delivery.test.ts, lib/kitchen.test.ts, lib/realtime.test.ts
npx tsc --noEmit      # TypeScript type check
npm run lint          # ESLint (Next core-web-vitals + TypeScript config)
npm run build         # Production build
```

Latest local verification (2026-12-28):

| Command | Result |
|---|---|
| `npm test` | **3 test files, 14 tests passed** (Vitest 5.1.2) |
| `npx tsc --noEmit` | Exit code 0 (no type errors) |
| `npm run lint` | 0 errors, 37 warnings (mostly `react-hooks/set-state-in-effect` from data-loading effects and `@next/next/no-img-element` for menu/tray images) |
| `npm run build` | Succeeded; 25 route entries compiled/prerendered (23 static, 2 dynamic: `/order/[orderId]`, `/table/[qrToken]`) |

What the unit tests cover:
- `lib/delivery.test.ts` — coordinate validation, destination validation, distance/duration/currency formatting and route bounds.
- `lib/kitchen.test.ts` — kitchen ordering by priority then age.
- `lib/realtime.test.ts` — WebSocket URL construction for staff orders and customer deliveries.

There are no component, integration or end-to-end tests in the repository yet, and CI is not configured.

---

## Production deployment

No `vercel.json`, `Dockerfile`, CI workflow, or hosting configuration is committed. The app is a standard Next.js 16 project and can be deployed either as a Node.js server or to a Next.js-compatible platform.

**Option A — Node server**

```bash
npm ci
npm run build
npm run start   # defaults to port 3000; set PORT to override
```

**Option B — Vercel or similar Next.js platform**

- Import the repository, set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_APP_URL` in the project's environment settings, and deploy. Next.js detects the framework automatically (no `vercel.json` needed).
- Set the variables **before** building, because `NEXT_PUBLIC_*` values are inlined into the client bundle at build time.

**Checklist**

1. **Backend URL:** set `NEXT_PUBLIC_API_URL` to the public HTTPS/WSS URL of the backend (for example `https://api.example.com`). The realtime hooks derive `wss://api.example.com/ws/orders` and `/ws/deliveries` automatically.
2. **Public app URL:** set `NEXT_PUBLIC_APP_URL` to the deployed frontend origin (for example `https://app.example.com`) so generated table QR codes point at the deployed `/table/[qrToken]` URLs.
3. **Backend CORS/WebSocket origins:** the current backend allows all origins (`*`), so cross-origin requests work out of the box; if the backend is later restricted, add this frontend's origin.
4. **HTTPS:** serve the frontend over HTTPS. An HTTPS API URL is required for `wss://` WebSockets; mixed content will otherwise block realtime.
5. **Static assets:** `public/maplibre/maplibre-gl-worker.mjs` must be served by the deployment (it is part of the repository and copied into the build output by Next.js). Ensure the static file is reachable at `/maplibre/maplibre-gl-worker.mjs`.
6. **Map tiles:** the app requests OpenStreetMap raster tiles directly from `tile.openstreetmap.org`. For production traffic, comply with the [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/) or switch `DeliveryMap.tsx` to a commercial/self-hosted tile source. The browser also needs network access to `tile.openstreetmap.org` unless tiles are proxied.
7. **Geocoding:** address search calls the backend (`/api/geocoding/*`), which forwards to Nominatim by default. Configure `GEOCODING_*` on the backend for production; if disabled, the map picker flow still works.
8. **Caching:** all admin pages and `/` are statically prerendered shells that fetch data client-side; API responses are not cached by the app. Configure CDN caching for `/_next/static/*` as usual.
9. **Headers:** `next.config.ts` currently has no custom `headers()`; add security headers (CSP, HSTS, frame-ancestors, etc.) at the hosting/proxy layer or in Next config before exposing the app publicly.

---

## Security

### Implemented in this repository

- **Staff authentication flow:** sign-in through the backend, bearer token attached to API calls in `lib/api.ts` and `lib/adminApi.ts`, client-side gate (`AdminAuthGate`) verifies the token with `/api/auth/me`, logout revokes the token server-side.
- **Tab-scoped sessions:** staff token and user live in `sessionStorage`, so they are cleared when the browser tab closes.
- **Role-aware navigation:** sidebar items are filtered by role; `KITCHEN` is redirected from `/admin` to `/admin/kitchen`; staff account management only loads for `ADMIN`.
- **Server-side enforcement:** all authorization decisions for data and mutations are enforced by the Spring Boot backend; the frontend hides UI that the user's role cannot use.
- **Payment demo guardrails:** mock payment outcomes are labelled as demo/mock in the UI and order tracking; no real payment data is collected.
- **No secrets in config:** only two public `NEXT_PUBLIC_*` values are used; no server-side secrets are stored in the frontend.

### Security limitations and notes

- **`sessionStorage` tokens are accessible to JavaScript:** any XSS can read the staff token. There is no HttpOnly cookie session. Apply a strict Content-Security-Policy and keep dependencies updated.
- **Client-side role filtering is UX, not a security boundary:** `AdminAuthGate` verifies authentication, not per-route roles. A signed-in `MANAGER` or `KITCHEN` user who types an admin-only URL directly may see the page shell, but backend API calls are still rejected with `403`. Only the `/admin` → `/admin/kitchen` redirect is enforced client-side for `KITCHEN`.
- **Public customer pages:** there are no customer accounts. Order tracking and delivery reads are keyed by order ID and are public by design on the backend; anyone who knows an order ID can view its tracking page, including customer name/phone on the order response. Do not treat order IDs as secrets.
- **Active deliveries visible in the customer delivery panel:** the delivery panel calls public `GET /api/deliveries/active` and lists every active delivery (ID, status, courier name/phone, ETA, distance) in a dropdown for any visitor. It also renders a **Recalculate** button; the backend restricts `POST /api/deliveries/{id}/recalculate` to `ADMIN`/`MANAGER`, so for a guest (or `KITCHEN` user) the request fails and the panel shows an error, while a staff session in the same tab can trigger it.
- **Map/geocoding third parties:** the browser loads tiles directly from `tile.openstreetmap.org` (the tile provider sees the user's IP and viewed coordinates). Typed addresses and reverse-geocoded coordinates are sent through the backend to the configured geocoding provider (Nominatim by default); see [GEOCODING.md](GEOCODING.md).
- **No security headers configured:** `next.config.ts` is empty; there is no CSP, HSTS or frame policy in the app itself.
- **Report downloads:** the Reports page opens `/api/admin/reports/*` URLs with `window.open` without an `Authorization` header. Because the backend requires a staff bearer token for `/api/admin/**`, those direct browser downloads receive `401`. See [Known limitations](#known-limitations).
- **Default backend credentials:** the backend's development admin (`admin` / `admin123`) must be changed for any shared deployment.

---

## Known limitations

- **Staff controls visible in the customer delivery panel:** the customer checkout's `DeliveryPanel` shows the active-deliveries dropdown and a Recalculate button even though recalculation is an `ADMIN`/`MANAGER` action, so guests see a permission error if they press it. Move those controls into the admin Delivery Management page (or gate them by role).
- **Report download buttons are unauthenticated:** `app/admin/reports/page.tsx` opens the export URL in a new tab with `window.open`; no bearer token is sent, so the backend responds `401`. The backend endpoints themselves support CSV/PDF/XLSX downloads when called with `Authorization: Bearer <token>` (for example via an API client). Fixing this requires fetching the file with the token and downloading the blob.
- **Stale Settings page copy:** the **Security** and **Known gaps** cards in `app/admin/settings/page.tsx` still say the API has no login/RBAC, that table sessions and offers are not implemented, that reports are CSV only and that realtime push is not implemented. These statements are outdated — authentication/RBAC, table sessions, offers, PDF/XLSX reports and WebSocket updates are implemented in the code; treat those two cards as informational only until updated.
- **Unused `socket.io-client` dependency:** declared in `package.json` but not imported anywhere; realtime uses the native WebSocket API.
- **Legacy empty files:** `lib/custom_code/actions/index.dart` and `lib/custom_code/widgets/index.dart` are empty tracked files that are not part of the Next.js app.
- **`NEXT_PUBLIC_APP_URL` has no fallback:** if unset, table QR codes encode `undefined/table/<token>`. It must be configured before building for QR features.
- **No customer accounts or saved addresses/carts:** all customer state is in browser memory; refreshing clears the tray.
- **Delivery tracking is status-based:** the tracking page shows courier details, ETA and planned distance from the stored route, refreshed by polling plus the delivery WebSocket; there is no live courier GPS map for customers. The MapLibre map is used in checkout and the admin dispatch board.
- **OpenStreetMap public tiles in development/production default:** requires compliance with OSM's tile usage policy or a tile provider change.
- **MapLibre worker is vendored:** upgrading `maplibre-gl` requires manually copying `node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs` to `public/maplibre/maplibre-gl-worker.mjs`.
- **Unit tests only:** tests cover helper logic in `lib/`; there are no component or E2E tests and no CI workflow.
- **Lint warnings:** 37 warnings currently reported (`set-state-in-effect`, `no-img-element`); the build does not fail on them, but they are not yet cleaned up.
- **Unpaginated admin tables:** customer, payment and order lists render everything returned by the backend; there is no client-side pagination.
- **Demo/mock payments:** UPI flows depend on the backend mock provider (or a future real implementation); the UI shows a demo outcome selector only while the mock provider is active.

---

## Roadmap

Planned improvements (not implemented):

- Fix report downloads to fetch with the bearer token and save files client-side (or use a signed download URL).
- Refresh the Settings page cards to reflect implemented auth/RBAC, table sessions, offers, PDF/XLSX reports and WebSocket updates.
- Remove unused `socket.io-client` and the empty `lib/custom_code` placeholder files.
- Add component and end-to-end tests (for example Playwright flows for QR ordering, KDS updates and billing) and a CI workflow running `npm test`, `npx tsc --noEmit`, `npm run lint` and `npm run build`.
- Clean up lint warnings and adopt `next/image` where appropriate.
- Add configurable map tile providers and optional self-hosted tile styles.
- Add pagination/infinite scroll for large admin lists (orders, payments, customers, audit logs).
- Add security headers / CSP in `next.config.ts` or hosting configuration.
- Improve mobile responsiveness of legacy admin pages (menu, tables, billing) to match the newer admin shell.

---

## Contributing

1. Read [AGENTS.md](AGENTS.md) before changing Next.js-specific code. It points to the bundled Next.js documentation in `node_modules/next/dist/docs/` (installed by `npm install`); do not remove its `nextjs-agent-rules` block.
2. Create a feature branch from the active development branch and keep changes focused.
3. Match the existing structure: customer API calls in `lib/api.ts`, admin calls in `lib/adminApi.ts`/`lib/adminTypes.ts`, shared UI in `components/admin/ui.tsx`, framework-free helpers in `lib/`.
4. Before opening a pull request run:
   ```bash
   npm test
   npx tsc --noEmit
   npm run lint
   npm run build
   ```
5. Do not commit `.env*` files, `.next/`, `node_modules/`, `*.tsbuildinfo` or local secrets. If you upgrade `maplibre-gl`, re-copy the worker file into `public/maplibre/`.
6. Update this README and [GEOCODING.md](GEOCODING.md) when behaviour or configuration changes.

---

## Related documentation

- [GEOCODING.md](GEOCODING.md) — geocoding endpoints, map-picker fallback, provider configuration and Nominatim policy notes.
- `docs/` — project context, PRD, system audit, updates, test and implementation reports. Some older review notes (including `BACKEND_FEATURE_INVENTORY.md` and sections of `docs/`) may describe earlier project states; prefer the source code, the backend README and this README when they disagree.
- Backend repository: [mohdazadchaudhary/resteaz-web-backend](https://github.com/mohdazadchaudhary/resteaz-web-backend) — API, WebSocket, database, security and deployment details.

---

## License

No `LICENSE` file is included in this repository. Unless a license is added by the project owner, all rights are reserved by the author. Contact the repository owner if you need licensing terms.
