"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bike,
  ChefHat,
  Clock,
  IndianRupee,
  MapPin,
  QrCode,
  ReceiptText,
  ShoppingBag,
  Store,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import type { AdminOverview } from "@/lib/adminTypes";
import { ErrorBanner, LoadingBlock, PageHeader, StatCard } from "@/components/admin/ui";
import { formatCurrency } from "@/lib/delivery";

const shortcuts = [
  { href: "/admin/sales", label: "Sales analytics", icon: TrendingUp },
  { href: "/admin/orders", label: "Order queue", icon: ShoppingBag },
  { href: "/admin/kitchen", label: "Kitchen display", icon: ChefHat },
  { href: "/admin/tables", label: "Tables & QR", icon: QrCode },
  { href: "/admin/delivery", label: "Delivery map", icon: Bike },
];

export default function AdminOverviewPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setOverview(await adminApi.getOverview());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Business overview"
        description="Live operational and financial snapshot built from persisted orders, payments, deliveries, purchases and payroll."
        actions={(
          <button onClick={() => void load()} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50">
            Refresh
          </button>
        )}
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading && !overview && <LoadingBlock label="Loading business metrics…" />}

      {overview && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Today's revenue" value={formatCurrency(overview.todayRevenue)} hint="Paid or completed orders created today" icon={IndianRupee} tone="positive" />
            <StatCard label="Monthly revenue" value={formatCurrency(overview.monthlyRevenue)} hint="Current calendar month" icon={TrendingUp} tone="positive" />
            <StatCard label="Monthly expenses" value={formatCurrency(overview.monthlyExpenses)} hint="Purchases + paid payroll" icon={Wallet} tone="warning" />
            <StatCard label="Estimated net profit" value={formatCurrency(overview.estimatedNetProfit)} hint="Revenue − recorded expenses (estimate)" icon={ReceiptText} tone={overview.estimatedNetProfit >= 0 ? "positive" : "danger"} />

            <StatCard label="Total orders" value={overview.totalOrders.toLocaleString("en-IN")} hint="All time" icon={ShoppingBag} />
            <StatCard label="Completed orders" value={overview.completedOrders.toLocaleString("en-IN")} hint="Served / closed" icon={ReceiptText} />
            <StatCard label="Pending orders" value={overview.pendingOrders.toLocaleString("en-IN")} hint="Placed, confirmed, preparing or ready" icon={Clock} tone="warning" />
            <StatCard label="Average order value" value={formatCurrency(overview.averageOrderValue)} hint="Revenue-bearing orders" icon={IndianRupee} />

            <StatCard label="Active tables" value={overview.activeTables.toLocaleString("en-IN")} hint={`${overview.occupiedTables} occupied`} icon={Store} />
            <StatCard label="Available tables" value={overview.availableTables.toLocaleString("en-IN")} hint="Active and not occupied" icon={MapPin} tone="positive" />
            <StatCard label="Active deliveries" value={overview.activeDeliveryOrders.toLocaleString("en-IN")} hint="Pending through picked up" icon={Bike} tone="warning" />
            <StatCard label="Total customers" value={overview.totalCustomers.toLocaleString("en-IN")} hint="Distinct phone numbers on orders" icon={Users} />
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-widest text-stone-400">Shortcuts</h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {shortcuts.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} className="flex items-center gap-2 rounded-lg border border-stone-200 px-3 py-2.5 text-xs font-semibold text-stone-700 transition hover:border-stone-300 hover:bg-stone-50">
                  <Icon className="h-4 w-4 text-stone-400" />
                  {label}
                </Link>
              ))}
            </div>
          </div>

          <p className="rounded-lg border border-stone-200 bg-stone-100/60 px-3 py-2 text-[11px] leading-relaxed text-stone-500">
            <strong className="text-stone-700">How these figures are calculated:</strong> revenue counts
            non-cancelled orders whose payment succeeded or that were completed. Expenses are received
            purchases in the current month plus payroll marked as paid. Net profit is an estimate, not an
            accounting statement.
          </p>
        </>
      )}
    </div>
  );
}
