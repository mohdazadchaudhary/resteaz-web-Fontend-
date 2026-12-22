"use client";

import { API_BASE_URL } from "@/lib/api";
import { Card, PageHeader } from "@/components/admin/ui";
import StaffUsersCard from "@/components/admin/StaffUsersCard";

export default function AdminSettingsPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Settings"
        description="Runtime configuration visible to the admin console and staff account management."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <StaffUsersCard />

        <Card title="API connection">
          <dl className="space-y-1 text-xs text-stone-600">
            <div className="flex justify-between gap-2"><dt>Frontend API base URL</dt><dd className="font-mono text-stone-900">{API_BASE_URL}</dd></div>
            <div className="flex justify-between gap-2"><dt>Configured by</dt><dd className="font-mono text-stone-900">NEXT_PUBLIC_API_URL</dd></div>
          </dl>
        </Card>

        <Card title="Map & routing">
          <ul className="space-y-1 text-xs text-stone-600">
            <li>Map rendering: MapLibre GL JS with OpenStreetMap raster tiles.</li>
            <li>Serving tiles: use a compliant or self-hosted tile provider in production.</li>
            <li>Routing: the backend custom OSM road graph with Dijkstra (no frontend routing).</li>
            <li>Road data: imported from an OSM XML extract into PostgreSQL.</li>
            <li>Geocoding: configurable provider (Nominatim by default); the map picker remains the fallback.</li>
          </ul>
        </Card>

        <Card title="Geocoding">
          <p className="text-xs leading-relaxed text-stone-600">
            Address search calls the backend, which forwards to the configured provider
            (<code className="mx-1 rounded bg-stone-100 px-1">GEOCODING_PROVIDER</code>,
            <code className="mx-1 rounded bg-stone-100 px-1">GEOCODING_BASE_URL</code>,
            <code className="mx-1 rounded bg-stone-100 px-1">GEOCODING_USER_AGENT</code>).
            Public Nominatim has strict usage limits - self-host it or use a commercial
            provider in production. Details are in <code className="rounded bg-stone-100 px-1">resteaz-web/GEOCODING.md</code>.
          </p>
        </Card>

        <Card title="Delivery pricing">
          <p className="text-xs leading-relaxed text-stone-600">
            Calculated on the backend from the actual road distance. Configure with
            <code className="mx-1 rounded bg-stone-100 px-1">DELIVERY_BASE_FEE</code>,
            <code className="mx-1 rounded bg-stone-100 px-1">DELIVERY_INCLUDED_KM</code>,
            <code className="mx-1 rounded bg-stone-100 px-1">DELIVERY_PER_KM_FEE</code>,
            <code className="mx-1 rounded bg-stone-100 px-1">DELIVERY_MINIMUM_FEE</code> and
            <code className="mx-1 rounded bg-stone-100 px-1">DELIVERY_FREE_ABOVE_SUBTOTAL</code>.
            The pricing API is the single source of truth for the checkout breakdown.
          </p>
        </Card>

        <Card title="Payroll policy">
          <p className="text-xs leading-relaxed text-stone-600">
            Allowances, overtime pay and absence deductions are zero unless configured through
            <code className="mx-1 rounded bg-stone-100 px-1">app.payroll.allowance-percent</code>,
            <code className="mx-1 rounded bg-stone-100 px-1">app.payroll.overtime-hourly-rate</code> and
            <code className="mx-1 rounded bg-stone-100 px-1">app.payroll.absence-deduction-per-day</code>.
            The system never invents a deduction policy.
          </p>
        </Card>

        <Card title="Security">
          <p className="text-xs leading-relaxed text-stone-600">
            The API is currently open (no login) and the admin console is not protected by
            authentication or role checks. This is a known limitation and must be resolved before
            production. Payment provider credentials stay in backend environment variables.
          </p>
        </Card>

        <Card title="Known gaps">
          <ul className="list-inside list-disc space-y-1 text-xs text-stone-600">
            <li>No authentication / RBAC or table sessions yet.</li>
            <li>Offers & discounts are not implemented.</li>
            <li>Reports are CSV only (no PDF/Excel formatting).</li>
            <li>Realtime push is not implemented; KDS and delivery views poll.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
