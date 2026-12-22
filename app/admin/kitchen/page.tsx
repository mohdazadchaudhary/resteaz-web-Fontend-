"use client";

import { useCallback, useEffect, useState } from "react";
import { ChefHat, Clock, Flag, RefreshCw } from "lucide-react";
import { apiService, type OrderResponse, type Restaurant } from "@/lib/api";
import { useOrderEvents } from "@/hooks/useOrderEvents";
import { sortKitchenOrders } from "@/lib/kitchen";
import { Badge, EmptyState, ErrorBanner, LoadingBlock, PageHeader, secondaryButtonClass } from "@/components/admin/ui";
import { formatCurrency } from "@/lib/delivery";

const COLUMNS = [
  { status: "PENDING", title: "New orders", accent: "border-t-amber-400" },
  { status: "CONFIRMED", title: "Accepted", accent: "border-t-blue-400" },
  { status: "PREPARING", title: "Preparing", accent: "border-t-indigo-400" },
  { status: "READY", title: "Ready to serve", accent: "border-t-emerald-400" },
];

const NEXT_STATUS: Record<string, string | undefined> = {
  PENDING: "CONFIRMED",
  CONFIRMED: "PREPARING",
  PREPARING: "READY",
  READY: "COMPLETED",
};

const ACTION_LABEL: Record<string, string> = {
  PENDING: "Accept order",
  CONFIRMED: "Start preparation",
  PREPARING: "Mark ready",
  READY: "Complete",
};

export default function AdminKitchenPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantId, setRestaurantId] = useState<number | null>(null);
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  const load = useCallback(async (id: number) => {
    setLoading(true);
    try {
      setOrders(await apiService.getRestaurantOrders(id));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load kitchen orders.");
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
    setNow(Date.now());
    const tick = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    if (restaurantId === null) return;
    void load(restaurantId);
    // WebSocket events refresh immediately; the interval is only a fallback.
    const interval = window.setInterval(() => void load(restaurantId), 20000);
    return () => window.clearInterval(interval);
  }, [restaurantId, load]);

  useOrderEvents((event) => {
    if (restaurantId !== null && event.restaurantId === restaurantId) {
      void load(restaurantId);
    }
  }, restaurantId !== null);

  const advance = async (order: OrderResponse) => {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    try {
      const updated = await apiService.updateOrderStatus(order.id, next);
      setOrders((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the order.");
    }
  };

  const advanceItem = async (orderId: number, itemId: number, nextStatus: string) => {
    try {
      const updated = await apiService.updateOrderItemStatus(orderId, itemId, nextStatus);
      setOrders((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the item.");
    }
  };

  const setPriority = async (order: OrderResponse, priority: string) => {
    try {
      const updated = await apiService.updateOrderPriority(order.id, priority);
      setOrders((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the priority.");
    }
  };

  const elapsedMinutes = (createdAt: string) => {
    if (now === 0) return 0;
    return Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 60000));
  };

  const activeOrders = orders.filter((order) => COLUMNS.some((column) => column.status === order.status));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Kitchen display"
        description="Live ticket board. Orders arrive from customer checkout and refresh instantly over WebSocket, with polling as a fallback."
        actions={(
          <div className="flex items-center gap-2">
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
            <button onClick={() => restaurantId !== null && void load(restaurantId)} className={secondaryButtonClass}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>
        )}
      />

      {error && <ErrorBanner message={error} onRetry={() => restaurantId !== null && void load(restaurantId)} />}
      {loading && orders.length === 0 && <LoadingBlock label="Loading kitchen tickets…" />}

      <div className="grid gap-4 xl:grid-cols-4">
        {COLUMNS.map((column) => {
          const columnOrders = sortKitchenOrders(
            activeOrders.filter((order) => order.status === column.status));
          return (
            <section key={column.status} className={`rounded-xl border border-t-4 border-stone-200 bg-white shadow-sm ${column.accent}`}>
              <header className="flex items-center justify-between border-b border-stone-100 px-3 py-2.5">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-700">
                  <ChefHat className="h-3.5 w-3.5 text-stone-400" /> {column.title}
                </h3>
                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600">
                  {columnOrders.length}
                </span>
              </header>
              <div className="max-h-[65vh] space-y-2 overflow-y-auto p-2">
                {columnOrders.length === 0 && (
                  <EmptyState title="No tickets" />
                )}
                {columnOrders.map((order) => {
                  const minutes = elapsedMinutes(order.createdAt);
                  const overdue = (order.status === "PENDING" && minutes >= 10)
                    || (order.status !== "PENDING" && minutes >= 25);
                  return (
                    <article key={order.id} className={`rounded-lg border p-3 text-xs shadow-sm ${overdue ? "border-rose-300 bg-rose-50/40" : "border-stone-200"}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-sm font-extrabold text-stone-900">#{order.id}</p>
                          <p className="text-[10px] text-stone-500">
                            {order.fulfilment === "DINE_IN"
                              ? `Table ${order.tableNumber ?? "—"}`
                              : order.fulfilment === "DELIVERY"
                                ? `Delivery · ${order.deliveryAddress ?? "address pending"}`
                                : "Pickup"}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${overdue ? "bg-rose-100 text-rose-700" : "bg-stone-100 text-stone-600"}`}>
                            <Clock className="h-3 w-3" /> {minutes} min
                          </span>
                          <button
                            onClick={() => void setPriority(order,
                              order.priority === "NORMAL" ? "HIGH"
                                : order.priority === "HIGH" ? "URGENT" : "NORMAL")}
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase transition ${
                              order.priority === "URGENT"
                                ? "bg-rose-600 text-white"
                                : order.priority === "HIGH"
                                  ? "bg-amber-500 text-white"
                                  : "bg-stone-100 text-stone-500 hover:bg-stone-200"
                            }`}
                            title="Cycle priority"
                          >
                            <Flag className="h-2.5 w-2.5" /> {order.priority}
                          </button>
                        </div>
                      </div>

                      <ul className="mt-2 space-y-1.5 border-t border-stone-100 pt-2">
                        {order.items.map((item) => (
                          <li key={item.id} className="text-stone-700">
                            <div className="flex justify-between gap-2">
                              <span><strong className="text-stone-900">{item.quantity}×</strong> {item.name}</span>
                              <span className="text-stone-400">{formatCurrency(item.subtotal)}</span>
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                                item.status === "READY"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : item.status === "PREPARING"
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-stone-100 text-stone-500"
                              }`}>
                                {item.status}
                              </span>
                              {item.status !== "READY" && (
                                <button
                                  onClick={() => void advanceItem(order.id, item.id,
                                    item.status === "PENDING" ? "PREPARING" : "READY")}
                                  className="text-[9px] font-bold text-stone-500 underline underline-offset-2 hover:text-stone-800"
                                >
                                  {item.status === "PENDING" ? "Start" : "Mark ready"}
                                </button>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2">
                        <Badge tone={order.paymentStatus === "SUCCESS" ? "success" : order.paymentStatus === "FAILED" ? "danger" : "warning"}>
                          {order.paymentStatus}
                        </Badge>
                        <span className="text-[11px] font-bold text-stone-800">{formatCurrency(order.totalAmount)}</span>
                      </div>

                      {NEXT_STATUS[order.status] && (
                        <button
                          onClick={() => void advance(order)}
                          className="mt-2 w-full rounded-lg bg-stone-900 py-1.5 text-[11px] font-bold text-white transition hover:bg-stone-700"
                        >
                          {ACTION_LABEL[order.status]} →
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <p className="text-[11px] text-stone-400">
        {orders.filter((order) => order.status === "COMPLETED").length} completed and{" "}
        {orders.filter((order) => order.status === "CANCELLED").length} cancelled orders in the loaded queue.
      </p>
    </div>
  );
}
