"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Users } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import type { CustomerSummary } from "@/lib/adminTypes";
import { Card, EmptyState, ErrorBanner, LoadingBlock, PageHeader, secondaryButtonClass } from "@/components/admin/ui";
import { formatCurrency } from "@/lib/delivery";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setCustomers(await adminApi.getCustomers());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load customers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customers"
        description="Derived from orders by phone number: order count, lifetime spend and last activity."
        actions={<button onClick={() => void load()} className={secondaryButtonClass}><RefreshCw className="h-3.5 w-3.5" /> Refresh</button>}
      />
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading && customers.length === 0 && <LoadingBlock label="Loading customers…" />}
      <Card title={`Customer directory (${customers.length})`}>
        {customers.length === 0 ? (
          <EmptyState title="No customers yet" description="Customers appear here when orders include a phone number." icon={Users} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-400">
                <tr><th className="py-2 pr-3">Customer</th><th className="py-2 pr-3">Phone</th><th className="py-2 pr-3 text-right">Orders</th><th className="py-2 pr-3 text-right">Lifetime spend</th><th className="py-2">Last order</th></tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {customers.map((customer) => (
                  <tr key={customer.phone} className="hover:bg-stone-50/60">
                    <td className="py-2 pr-3 font-semibold text-stone-900">{customer.name}</td>
                    <td className="py-2 pr-3 font-mono text-stone-500">{customer.phone}</td>
                    <td className="py-2 pr-3 text-right text-stone-600">{customer.orders}</td>
                    <td className="py-2 pr-3 text-right font-semibold text-stone-900">{formatCurrency(customer.totalSpent)}</td>
                    <td className="py-2 text-stone-500">{new Date(customer.lastOrderAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <p className="text-[11px] text-stone-400">
        There is no separate customer account model yet; this view groups orders by the phone number supplied at checkout.
      </p>
    </div>
  );
}
