# Changelog

Notable changes to the RestEaz web frontend. Dates are ISO-8601. This file follows a Keep a Changelog-style structure without claiming released version numbers; the package version remains `0.1.0`.

## [Unreleased] - 2026-12-28

### Added

- Committed `.env.example` template with `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_APP_URL`; `.gitignore` now tracks only `.env.example`.
- `CONTRIBUTING.md` and this `CHANGELOG.md`.
- Historical-snapshot banners on files under `docs/` and on `BACKEND_FEATURE_INVENTORY.md`.

### Fixed

- **Reports downloads authenticate:** `app/admin/reports/page.tsx` now fetches CSV/PDF/XLSX exports through `adminApi.downloadReport`, which attaches the staff bearer token, parses the `Content-Disposition` filename and saves the blob client-side. Failures show an inline error instead of opening a `401` tab.
- **Customer delivery panel is planning-only:** removed the public active-deliveries dropdown, courier details and staff-only Recalculate button from `components/DeliveryPanel.tsx`; dispatch stays in the admin Delivery Management page. Removed unused staff delivery methods from `lib/api.ts`.
- **Settings copy refreshed:** the Security and Known gaps cards now reflect implemented auth/RBAC, delivery dispatch restrictions, report formats, realtime updates, and remaining limitations such as mock UPI payments and missing rate limiting. Payroll policy text now names the public environment variables.
- **KDS sign-in guard:** the inline kitchen view skips order fetching without a staff token and prompts for sign-in, matching the backend restriction on order queues.

### Documentation

- Rewrote `README.md` to match the source: architecture diagrams, page/API tables, environment reference, security notes, known limitations and roadmap.
- Updated delivery, report-download, settings and environment sections; corrected lint warning count (36) and documented the single-start backend schema flow.

## Earlier milestones

- 2026-12-28: MVP completion report and verification updates; documentation upgrade commit.
- 2026-12-22 and earlier: admin offers page and checkout offer codes, per-item KDS controls and priority, realtime order/delivery updates, billing page and bill request, table reactivation, delivery tracking, report formats, bill splitting/transfer and geocoding address search. See `git log` and `docs/UPDATES.md` for details.
