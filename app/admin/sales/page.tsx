"use client";

import { useCallback, useEffect, useState } from "react";
import { IndianRupee, ShoppingBag, TrendingDown, TrendingUp } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import type { SalesAnalytics } from "@/lib/adminTypes";
import BarChart from "@/components/admin/BarChart";
import { Card, EmptyState, ErrorBanner, LoadingBlock, PageHeader, StatCard } from "@/components/admin/ui";
import { formatCurrency } from "@/lib/delivery";

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return isoDate(date);
}

const presets = [
  { id: "today", label: "Today" },
  { id: "week", label: "Last 7 days" },
  { id: "month", label: "This month" },
  { id: "year", label: "This year" },
] as const;

export default function AdminSalesPage() {
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(isoDate(new Date()));
  const [sales, setSales] = useState<SalesAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (rangeFrom: string, rangeTo: string) => {
    setLoading(true);
    try {
      setSales(await adminApi.getSales(rangeFrom, rangeTo));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load sales analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(from, to);
    // Initial range only; the Apply button reloads with the edited dates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  const applyPreset = (preset: (typeof presets)[number]["id"]) => {
    const end = new Date();
    const start = new Date();
    if (preset === "week") start.setDate(end.getDate() - 6);
    if (preset === "month") start.setDate(1);
    if (preset === "year") {
      start.setMonth(0);
      start.setDate(1);
    }
    const nextFrom = preset === "today" ? isoDate(end) : isoDate(start);
    const nextTo = isoDate(end);
    setFrom(nextFrom);
    setTo(nextTo);
    void load(nextFrom, nextTo);
  };

  const growthPositive = (sales?.revenueChangePercent ?? 0) >= 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales & revenue analytics"
        description="Revenue, order volume, product mix, fulfilment split and payment methods from persisted orders."
      />

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-stone-200 bg-white p-3 shadow-sm">
        <label className="space-y-1 text-[11px] font-semibold text-stone-600">
          <span>From</span>
          <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="block rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs text-stone-900" />
        </label>
        <label className="space-y-1 text-[11px] font-semibold text-stone-600">
          <span>To</span>
          <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="block rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs text-stone-900" />
        </label>
        <button onClick={() => void load(from, to)} className="rounded-lg bg-stone-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-stone-700">
          Apply
        </button>
        <div className="flex flex-wrap gap-1.5 sm:ml-auto">
          {presets.map((preset) => (
            <button key={preset.id} onClick={() => applyPreset(preset.id)} className="rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-stone-600 transition hover:bg-stone-100">
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load(from, to)} />}
      {loading && !sales && <LoadingBlock label="Aggregating sales…" />}

      {sales && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Revenue" value={formatCurrency(sales.revenue)} hint={`Previous period ${formatCurrency(sales.previousRevenue)}`} icon={IndianRupee} tone="positive" />
            <StatCard label="Period growth" value={`${growthPositive ? "+" : ""}${sales.revenueChangePercent.toFixed(2)}%`} hint={`${sales.previousFrom} → ${sales.previousTo}`} icon={growthPositive ? TrendingUp : TrendingDown} tone={growthPositive ? "positive" : "danger"} />
            <StatCard label="Revenue orders" value={sales.orders.toLocaleString("en-IN")} hint="Paid or completed, non-cancelled" icon={ShoppingBag} />
            <StatCard label="Average order value" value={formatCurrency(sales.averageOrderValue)} hint={`${sales.from} → ${sales.to}`} icon={IndianRupee} />
          </div>

          <Card title="Daily revenue" description={`${sales.from} to ${sales.to}`}>
            <BarChart
              data={sales.series.map((point) => ({ label: point.date, value: point.revenue }))}
              valueFormatter={(value) => formatCurrency(value)}
            />
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Best-selling items" description="By revenue in the selected period">
              {sales.topItems.length === 0 ? <EmptyState title="No item sales yet" /> : (
                <ul className="divide-y divide-stone-100">
                  {sales.topItems.map((item) => (
                    <li key={item.menuItemId} className="flex items-center justify-between gap-3 py-2 text-xs">
                      <span className="truncate font-semibold text-stone-800">{item.name}</span>
                      <span className="shrink-0 text-stone-500">{item.quantity} sold · <strong className="text-stone-900">{formatCurrency(item.revenue)}</strong></span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="Least-selling items" description="Lowest revenue in the selected period">
              {sales.leastItems.length === 0 ? <EmptyState title="No item sales yet" /> : (
                <ul className="divide-y divide-stone-100">
                  {sales.leastItems.map((item) => (
                    <li key={item.menuItemId} className="flex items-center justify-between gap-3 py-2 text-xs">
                      <span className="truncate font-semibold text-stone-800">{item.name}</span>
                      <span className="shrink-0 text-stone-500">{item.quantity} sold · <strong className="text-stone-900">{formatCurrency(item.revenue)}</strong></span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="Payment methods" description="Revenue orders in the period">
              <table className="w-full text-left text-xs">
                <thead className="text-[10px] uppercase tracking-wider text-stone-400">
                  <tr><th className="pb-2">Method</th><th className="pb-2 text-right">Orders</th><th className="pb-2 text-right">Amount</th></tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {sales.payments.map((payment) => (
                    <tr key={payment.method}>
                      <td className="py-2 font-semibold text-stone-700">{payment.method}</td>
                      <td className="py-2 text-right text-stone-500">{payment.count}</td>
                      <td className="py-2 text-right font-semibold text-stone-900">{formatCurrency(payment.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            <Card title="Fulfilment split" description="Dine-in vs delivery vs pickup">
              <table className="w-full text-left text-xs">
                <thead className="text-[10px] uppercase tracking-wider text-stone-400">
                  <tr><th className="pb-2">Type</th><th className="pb-2 text-right">Orders</th><th className="pb-2 text-right">Revenue</th></tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {sales.fulfilment.map((entry) => (
                    <tr key={entry.fulfilment}>
                      <td className="py-2 font-semibold text-stone-700">{entry.fulfilment.replace("_", "-")}</td>
                      <td className="py-2 text-right text-stone-500">{entry.orders}</td>
                      <td className="py-2 text-right font-semibold text-stone-900">{formatCurrency(entry.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
