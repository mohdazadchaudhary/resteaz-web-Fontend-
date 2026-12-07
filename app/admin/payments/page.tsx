"use client";

import { useCallback, useEffect, useState } from "react";
import { CreditCard, RefreshCw } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import type { PaymentSummary } from "@/lib/adminTypes";
import { Badge, Card, EmptyState, ErrorBanner, LoadingBlock, PageHeader, secondaryButtonClass } from "@/components/admin/ui";
import { formatCurrency } from "@/lib/delivery";

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setPayments(await adminApi.getPayments());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load payments.");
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
        title="Payments & transactions"
        description="Payment attempts recorded by the payment provider abstraction. Provider signatures and secrets are never returned by this API."
        actions={<button onClick={() => void load()} className={secondaryButtonClass}><RefreshCw className="h-3.5 w-3.5" /> Refresh</button>}
      />
      {error && <ErrorBanner message={error} onRetry={() => void load()} />}
      {loading && payments.length === 0 && <LoadingBlock label="Loading payments…" />}
      <Card title={`Transactions (${payments.length})`}>
        {payments.length === 0 ? (
          <EmptyState title="No payments yet" description="Counter and UPI payment attempts appear here after checkout." icon={CreditCard} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-400">
                <tr><th className="py-2 pr-3">Payment</th><th className="py-2 pr-3">Order</th><th className="py-2 pr-3">Method</th><th className="py-2 pr-3">Provider</th><th className="py-2 pr-3 text-right">Amount</th><th className="py-2 pr-3">Status</th><th className="py-2">Created</th></tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-stone-50/60">
                    <td className="py-2 pr-3 font-mono font-semibold text-stone-800">#{payment.id}</td>
                    <td className="py-2 pr-3 text-stone-600">#{payment.orderId}</td>
                    <td className="py-2 pr-3 text-stone-600">{payment.method}</td>
                    <td className="py-2 pr-3 text-stone-500">
                      {payment.provider}
                      {payment.providerPaymentId && <p className="text-[10px] text-stone-400">{payment.providerPaymentId}</p>}
                    </td>
                    <td className="py-2 pr-3 text-right font-semibold text-stone-900">{formatCurrency(payment.amount)}</td>
                    <td className="py-2 pr-3">
                      <Badge tone={payment.status === "SUCCESS" ? "success" : payment.status === "FAILED" ? "danger" : payment.status === "REFUNDED" ? "info" : "warning"}>
                        {payment.status}
                      </Badge>
                    </td>
                    <td className="py-2 text-stone-500">{new Date(payment.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
