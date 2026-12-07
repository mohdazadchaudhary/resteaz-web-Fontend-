"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, XCircle } from "lucide-react";
import { apiService, type OrderResponse, type Restaurant } from "@/lib/api";
import {
  Badge,
  EmptyState,
  ErrorBanner,
  LoadingBlock,
  PageHeader,
  secondaryButtonClass,
  type BadgeTone,
} from "@/components/admin/ui";
import { formatCurrency } from "@/lib/delivery";

const NEXT_STATUS: Record<string, string | undefined> = {
  PENDING: "CONFIRMED",
  CONFIRMED: "PREPARING",
  PREPARING: "READY",
  READY: "COMPLETED",
};

function statusTone(status: string): BadgeTone {
  switch (status) {
    case "COMPLETED":
      return "success";
    case "CANCELLED":
      return "danger";
    case "READY":
      return "info";
    case "PREPARING":
      return "warning";
    default:
      return "neutral";
  }
}

export default function AdminOrdersPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantId, setRestaurantId] = useState<number | null>(null);
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [fulfilmentFilter, setFulfilmentFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (id: number) => {
    setLoading(true);
    try {
      setOrders(await apiService.getRestaurantOrders(id));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    apiService.getRestaurants()
      .then((data) => {
        const active = data.filter((restaurant) => restaurant.active);
        setRestaurants(active);
        if (active.length > 0) setRestaurantId((current) => current ?? active[0].id);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load restaurants."));
  }, []);

  useEffect(() => {
    if (restaurantId === null) return;
    void load(restaurantId);
    const interval = window.setInterval(() => void load(restaurantId), 10000);
    return () => window.clearInterval(interval);
  }, [restaurantId, load]);

  const filteredOrders = useMemo(
    () => orders.filter((order) =>
      (statusFilter === "ALL" || order.status === statusFilter)
      && (fulfilmentFilter === "ALL" || order.fulfilment === fulfilmentFilter)),
    [orders, statusFilter, fulfilmentFilter],
  );

  const visibleRevenue = filteredOrders
    .filter((order) => order.status !== "CANCELLED")
    .reduce((sum, order) => sum + order.totalAmount, 0);

  const advance = async (order: OrderResponse) => {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    try {
      const updated = await apiService.updateOrderStatus(order.id, next);
      setOrders((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update order status.");
    }
  };

  const cancel = async (order: OrderResponse) => {
    if (!window.confirm(`Cancel order #${order.id}?`)) return;
    try {
      const updated = await apiService.cancelOrder(order.id);
      setOrders((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel the order.");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Orders"
        description="All orders for the selected restaurant, with kitchen lifecycle actions."
        actions={(
          <button
            onClick={() => restaurantId !== null && void load(restaurantId)}
            className={secondaryButtonClass}
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        )}
      />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-white p-3 shadow-sm">
        <select
          value={restaurantId ?? ""}
          onChange={(event) => setRestaurantId(Number(event.target.value))}
          className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-medium text-stone-900"
        >
          {restaurants.length === 0 && <option value="">No active restaurant</option>}
          {restaurants.map((restaurant) => (
            <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
          ))}
        </select>
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs text-stone-700">
          {["ALL", "PENDING", "CONFIRMED", "PREPARING", "READY", "COMPLETED", "CANCELLED"].map((status) => (
            <option key={status} value={status}>{status === "ALL" ? "All statuses" : status}</option>
          ))}
        </select>
        <select value={fulfilmentFilter} onChange={(event) => setFulfilmentFilter(event.target.value)} className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs text-stone-700">
          {["ALL", "DINE_IN", "DELIVERY", "PICKUP"].map((type) => (
            <option key={type} value={type}>{type === "ALL" ? "All fulfilment" : type.replace("_", "-")}</option>
          ))}
        </select>
        <span className="ml-auto text-[11px] text-stone-500">
          {filteredOrders.length} orders · <strong className="text-stone-800">{formatCurrency(visibleRevenue)}</strong> (excl. cancelled)
        </span>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => restaurantId !== null && void load(restaurantId)} />}
      {loading && orders.length === 0 && <LoadingBlock label="Loading orders…" />}

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        {filteredOrders.length === 0 && !loading ? (
          <EmptyState title="No orders match these filters" description="Change the restaurant or filters, or wait for the next order." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="px-3 py-2.5">Order</th>
                  <th className="px-3 py-2.5">Placed</th>
                  <th className="px-3 py-2.5">Fulfilment</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Items</th>
                  <th className="px-3 py-2.5 text-right">Total</th>
                  <th className="px-3 py-2.5">Payment</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="align-top hover:bg-stone-50/60">
                    <td className="px-3 py-2.5 font-mono font-bold text-stone-900">#{order.id}</td>
                    <td className="px-3 py-2.5 text-stone-500">{new Date(order.createdAt).toLocaleString()}</td>
                    <td className="px-3 py-2.5">
                      <Badge tone={order.fulfilment === "DINE_IN" ? "neutral" : "info"}>
                        {order.fulfilment.replace("_", "-")}
                      </Badge>
                      {order.tableNumber && <p className="mt-1 text-[10px] text-stone-500">Table {order.tableNumber}</p>}
                      {order.deliveryAddress && <p className="mt-1 max-w-40 truncate text-[10px] text-stone-500" title={order.deliveryAddress}>{order.deliveryAddress}</p>}
                    </td>
                    <td className="px-3 py-2.5 text-stone-600">
                      {order.customerName || "Guest"}
                      {order.customerPhone && <p className="text-[10px] text-stone-400">{order.customerPhone}</p>}
                    </td>
                    <td className="px-3 py-2.5 text-stone-600">
                      <p>{order.items.reduce((count, item) => count + item.quantity, 0)} items</p>
                      <p className="max-w-44 truncate text-[10px] text-stone-400" title={order.items.map((item) => item.name).join(", ")}>
                        {order.items.map((item) => item.name).join(", ")}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-stone-900">
                      {formatCurrency(order.totalAmount)}
                      {order.deliveryFee != null && order.deliveryFee > 0 && (
                        <p className="text-[10px] font-normal text-stone-400">incl. {formatCurrency(order.deliveryFee)} delivery</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge tone={order.paymentStatus === "SUCCESS" ? "success" : order.paymentStatus === "FAILED" ? "danger" : "warning"}>
                        {order.paymentMethod} · {order.paymentStatus}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5"><Badge tone={statusTone(order.status)}>{order.status}</Badge></td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1">
                        {NEXT_STATUS[order.status] && (
                          <button onClick={() => void advance(order)} className="rounded-md bg-stone-900 px-2 py-1 text-[10px] font-bold text-white transition hover:bg-stone-700">
                            {NEXT_STATUS[order.status]}
                          </button>
                        )}
                        {(order.status === "PENDING" || order.status === "CONFIRMED") && (
                          <button onClick={() => void cancel(order)} className="rounded-md bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700 transition hover:bg-rose-100" title="Cancel order">
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
