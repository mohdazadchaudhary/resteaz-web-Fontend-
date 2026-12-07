"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { Bike, RefreshCw } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import {
  apiService,
  type DeliveryResponse,
  type DeliveryStatus,
  type Restaurant,
  type RoutePoint,
} from "@/lib/api";
import { useRoadNetwork } from "@/hooks/useRoadNetwork";
import {
  Badge,
  EmptyState,
  ErrorBanner,
  LoadingBlock,
  PageHeader,
  secondaryButtonClass,
  type BadgeTone,
} from "@/components/admin/ui";
import { formatDistance, formatDuration } from "@/lib/delivery";

const DeliveryMap = dynamic(() => import("@/components/DeliveryMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[460px] animate-pulse rounded-xl border border-stone-200 bg-stone-100" />
  ),
});

const NEXT_STATUS: Record<string, DeliveryStatus | undefined> = {
  PENDING: "ASSIGNED",
  ASSIGNED: "EN_ROUTE",
  EN_ROUTE: "PICKED_UP",
  PICKED_UP: "DELIVERED",
};

function statusTone(status: DeliveryStatus): BadgeTone {
  switch (status) {
    case "DELIVERED":
      return "success";
    case "CANCELLED":
      return "danger";
    case "EN_ROUTE":
    case "PICKED_UP":
      return "info";
    default:
      return "warning";
  }
}

export default function AdminDeliveryPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantId, setRestaurantId] = useState<number | null>(null);
  const [pickup, setPickup] = useState<RoutePoint | null>(null);
  const [deliveries, setDeliveries] = useState<DeliveryResponse[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [courierName, setCourierName] = useState("");
  const [courierPhone, setcourierPhone] = useState("");
  const [nextStatus, setNextStatus] = useState<DeliveryStatus | "">("");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { network, onViewportChange } = useRoadNetwork();

  const loadDeliveries = useCallback(async (id: number) => {
    setLoading(true);
    try {
      const data = await adminApi.getRestaurantDeliveries(id);
      setDeliveries(data);
      setSelectedId((current) => {
        if (current !== null && data.some((delivery) => delivery.id === current)) return current;
        return data.find((delivery) => !["DELIVERED", "CANCELLED"].includes(delivery.status))?.id
          ?? data[0]?.id ?? null;
      });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load deliveries.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    adminApi.getRestaurants()
      .then((data) => {
        const active = data.filter((restaurant) => restaurant.active);
        setRestaurants(active);
        if (active.length > 0) setRestaurantId((current) => current ?? active[0].id);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load restaurants."));
  }, []);

  useEffect(() => {
    if (restaurantId === null) return;
    apiService.getRestaurantPickupPoint(restaurantId)
      .then(setPickup)
      .catch(() => setPickup(null));
  }, [restaurantId]);

  useEffect(() => {
    if (restaurantId === null) return;
    void loadDeliveries(restaurantId);
    const interval = window.setInterval(() => void loadDeliveries(restaurantId), 15000);
    return () => window.clearInterval(interval);
  }, [restaurantId, loadDeliveries]);

  const selected = deliveries.find((delivery) => delivery.id === selectedId) ?? null;

  useEffect(() => {
    if (!selected) return;
    setCourierName(selected.courierName ?? "");
    setcourierPhone(selected.courierPhone ?? "");
    setNextStatus(NEXT_STATUS[selected.status] ?? "");
  }, [selected]);

  const applyStatus = async () => {
    if (!selected || !nextStatus) return;
    setUpdating(true);
    try {
      const updated = await adminApi.updateDeliveryStatus(selected.id, {
        status: nextStatus,
        courierName: courierName.trim() || undefined,
        courierPhone: courierPhone.trim() || undefined,
      });
      setDeliveries((current) => current.map((delivery) => delivery.id === updated.id ? updated : delivery));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the delivery.");
    } finally {
      setUpdating(false);
    }
  };

  const cancelDelivery = async () => {
    if (!selected || !window.confirm(`Cancel delivery #${selected.id}?`)) return;
    setUpdating(true);
    try {
      const updated = await adminApi.updateDeliveryStatus(selected.id, { status: "CANCELLED" });
      setDeliveries((current) => current.map((delivery) => delivery.id === updated.id ? updated : delivery));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel the delivery.");
    } finally {
      setUpdating(false);
    }
  };

  const recalculate = async () => {
    if (!selected) return;
    setUpdating(true);
    try {
      const updated = await adminApi.recalculateDeliveryRoute(selected.id);
      setDeliveries((current) => current.map((delivery) => delivery.id === updated.id ? updated : delivery));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not recalculate the route.");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Delivery management"
        description="Dispatch board with the backend OSM route, courier details and live status control."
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
            <button onClick={() => restaurantId !== null && void loadDeliveries(restaurantId)} className={secondaryButtonClass}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>
        )}
      />

      {error && <ErrorBanner message={error} onRetry={() => restaurantId !== null && void loadDeliveries(restaurantId)} />}
      {loading && deliveries.length === 0 && <LoadingBlock label="Loading deliveries…" />}

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className="space-y-2">
          {deliveries.length === 0 && !loading && (
            <div className="rounded-xl border border-stone-200 bg-white">
              <EmptyState title="No deliveries yet" description="Delivery orders placed from the customer app appear here." icon={Bike} />
            </div>
          )}
          {deliveries.map((delivery) => (
            <button
              key={delivery.id}
              onClick={() => setSelectedId(delivery.id)}
              className={`w-full rounded-xl border bg-white p-3 text-left shadow-sm transition ${
                delivery.id === selectedId ? "border-stone-900 ring-1 ring-stone-900" : "border-stone-200 hover:border-stone-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-stone-900">#{delivery.id}</span>
                <Badge tone={statusTone(delivery.status)}>{delivery.status}</Badge>
              </div>
              <p className="mt-1 truncate text-[11px] text-stone-600">{delivery.destinationAddress}</p>
              <div className="mt-1 flex items-center justify-between text-[10px] text-stone-400">
                <span>{delivery.courierName ?? "Unassigned"}</span>
                <span>{formatDistance(delivery.plannedDistanceMeters)} · {formatDuration(delivery.estimatedDurationSeconds)}</span>
              </div>
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <div className="relative h-[460px] overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
            <DeliveryMap
              className="h-full w-full"
              pickup={selected?.geometry[0] ?? pickup}
              destination={selected ? {
                latitude: selected.destinationLatitude,
                longitude: selected.destinationLongitude,
              } : null}
              routeGeometry={selected?.geometry ?? []}
              network={network}
              selectingDestination={false}
              onDestinationSelect={() => undefined}
              onViewportChange={onViewportChange}
            />
          </div>

          {selected ? (
            <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-stone-900">
                    Delivery #{selected.id}
                    <Badge tone={statusTone(selected.status)}>{selected.status}</Badge>
                  </h3>
                  <p className="mt-1 text-xs text-stone-600">{selected.destinationAddress}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-stone-400">
                    {selected.destinationLatitude.toFixed(5)}, {selected.destinationLongitude.toFixed(5)}
                    {selected.orderId ? ` · order #${selected.orderId}` : " · standalone"}
                  </p>
                  <p className="mt-1 text-[11px] text-stone-500">
                    {formatDistance(selected.plannedDistanceMeters)} · {formatDuration(selected.estimatedDurationSeconds)} ETA
                    {selected.courierName ? ` · courier ${selected.courierName}` : ""}
                    {selected.courierPhone ? ` (${selected.courierPhone})` : ""}
                  </p>
                </div>
                <div className="text-right text-[10px] text-stone-400">
                  <p>Created {new Date(selected.createdAt).toLocaleString()}</p>
                  {selected.dispatchedAt && <p>Dispatched {new Date(selected.dispatchedAt).toLocaleString()}</p>}
                  {selected.deliveredAt && <p>Delivered {new Date(selected.deliveredAt).toLocaleString()}</p>}
                </div>
              </div>

              <div className="mt-4 grid gap-2 border-t border-stone-100 pt-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="space-y-1 text-[10px] font-semibold text-stone-500">
                  <span>Courier name</span>
                  <input value={courierName} onChange={(event) => setCourierName(event.target.value)} placeholder="Ravi" className="w-full rounded-lg border border-stone-300 px-2 py-1.5 text-xs text-stone-900" />
                </label>
                <label className="space-y-1 text-[10px] font-semibold text-stone-500">
                  <span>Courier phone</span>
                  <input value={courierPhone} onChange={(event) => setcourierPhone(event.target.value)} placeholder="9999999999" className="w-full rounded-lg border border-stone-300 px-2 py-1.5 text-xs text-stone-900" />
                </label>
                <div className="space-y-1 text-[10px] font-semibold text-stone-500">
                  <span>Route</span>
                  <button onClick={() => void recalculate()} disabled={updating} className="flex w-full items-center justify-center rounded-lg border border-stone-300 px-2 py-1.5 text-stone-700 transition hover:bg-stone-50 disabled:opacity-50" title="Recalculate route">
                    <RefreshCw className={`h-3.5 w-3.5 ${updating ? "animate-spin" : ""}`} />
                  </button>
                </div>
                <div className="flex items-end">
                  <button onClick={() => void applyStatus()} disabled={updating || !nextStatus} className="w-full rounded-lg bg-stone-900 px-2 py-2 text-xs font-semibold text-white transition hover:bg-stone-700 disabled:opacity-50">
                    {nextStatus ? `Mark ${nextStatus}` : "No transition"}
                  </button>
                </div>
              </div>

              {!["DELIVERED", "CANCELLED"].includes(selected.status) && (
                <button onClick={() => void cancelDelivery()} disabled={updating} className="mt-2 text-[10px] font-semibold text-rose-600 underline underline-offset-2 disabled:opacity-50">
                  Cancel this delivery
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-stone-200 bg-white">
              <EmptyState title="Select a delivery" description="Choose a delivery from the list to see its route and update its status." icon={Bike} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
