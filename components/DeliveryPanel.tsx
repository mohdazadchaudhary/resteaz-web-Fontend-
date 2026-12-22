"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Bike,
  Clock,
  MapPin,
  Navigation,
  RefreshCw,
  Trash2,
  Truck,
} from "lucide-react";
import {
  apiService,
  type DeliveryPricingQuote,
  type DeliveryResponse,
  type Restaurant,
  type RouteResult,
} from "@/lib/api";
import { formatCurrency, formatDistance, formatDuration, type Coordinate } from "@/lib/delivery";
import { useRoadNetwork } from "@/hooks/useRoadNetwork";
import DeliveryMap from "./DeliveryMap";

interface DeliveryPanelProps {
  restaurants: Restaurant[];
  restaurantId: number | null;
  onRestaurantChange: (id: number) => void;
  cartSubtotal: number;
  destination: Coordinate | null;
  onDestinationChange: (point: Coordinate | null) => void;
  address: string;
  onAddressChange: (value: string) => void;
  onQuoteChange: (quote: DeliveryPricingQuote | null) => void;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function statusClasses(status: DeliveryResponse["status"]): string {
  switch (status) {
    case "DELIVERED":
      return "bg-emerald-100 text-emerald-800";
    case "CANCELLED":
      return "bg-rose-100 text-rose-800";
    case "EN_ROUTE":
    case "PICKED_UP":
      return "bg-blue-100 text-blue-800";
    default:
      return "bg-amber-100 text-amber-800";
  }
}

/**
 * Delivery planning panel: restaurant pickup, map-based destination selection,
 * backend route preview, fee breakdown and the active delivery tracker. All
 * routing and pricing values come from the backend APIs.
 */
export default function DeliveryPanel({
  restaurants,
  restaurantId,
  onRestaurantChange,
  cartSubtotal,
  destination,
  onDestinationChange,
  address,
  onAddressChange,
  onQuoteChange,
}: DeliveryPanelProps) {
  const [pickup, setPickup] = useState<Coordinate | null>(null);
  const [pickupError, setPickupError] = useState<string | null>(null);
  const [routePreview, setRoutePreview] = useState<RouteResult | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [quote, setQuote] = useState<DeliveryPricingQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [selectingDestination, setSelectingDestination] = useState(false);
  const { network, onViewportChange } = useRoadNetwork();
  const [activeDeliveries, setActiveDeliveries] = useState<DeliveryResponse[]>([]);
  const [selectedDeliveryId, setSelectedDeliveryId] = useState<number | null>(null);
  const [recalculating, setRecalculating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [geocodeError, setGeocodeError] = useState<string | null>(null);

  useEffect(() => {
    if (restaurantId === null) {
      setPickup(null);
      return;
    }
    let active = true;
    apiService.getRestaurantPickupPoint(restaurantId)
      .then((point) => {
        if (active) {
          setPickup(point);
          setPickupError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setPickup(null);
          setPickupError(errorMessage(error, "Could not load the restaurant pickup point."));
        }
      });
    return () => {
      active = false;
    };
  }, [restaurantId]);

  useEffect(() => {
    if (restaurantId === null || !destination || !pickup) {
      setRoutePreview(null);
      setRouteError(null);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      setRouteLoading(true);
      apiService.planRoute({
        originLatitude: pickup.latitude,
        originLongitude: pickup.longitude,
        destinationLatitude: destination.latitude,
        destinationLongitude: destination.longitude,
        preference: "FASTEST_TIME",
      })
        .then((route) => {
          if (active) {
            setRoutePreview(route);
            setRouteError(null);
          }
        })
        .catch((error: unknown) => {
          if (active) {
            setRoutePreview(null);
            setRouteError(errorMessage(error, "Could not plan a route to this location."));
          }
        })
        .finally(() => {
          if (active) setRouteLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [restaurantId, pickup, destination]);

  useEffect(() => {
    if (restaurantId === null || !destination) {
      setQuote(null);
      onQuoteChange(null);
      return;
    }
    let active = true;
    apiService.getDeliveryQuote({
      restaurantId,
      destinationLatitude: destination.latitude,
      destinationLongitude: destination.longitude,
      orderSubtotal: cartSubtotal,
    })
      .then((nextQuote) => {
        if (active) {
          setQuote(nextQuote);
          setQuoteError(null);
          onQuoteChange(nextQuote);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setQuote(null);
          setQuoteError(errorMessage(error, "Could not calculate the delivery fee."));
          onQuoteChange(null);
        }
      });
    return () => {
      active = false;
    };
  }, [restaurantId, destination, cartSubtotal, onQuoteChange]);

  useEffect(() => {
    if (restaurantId === null) {
      setActiveDeliveries([]);
      return;
    }
    let active = true;
    const load = () => {
      apiService.getActiveDeliveries()
        .then((deliveries) => {
          if (active) {
            setActiveDeliveries(
              deliveries.filter((delivery) => delivery.restaurantId === restaurantId),
            );
          }
        })
        .catch(() => undefined);
    };
    load();
    const interval = window.setInterval(load, 15000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [restaurantId]);

  const selectedDelivery =
    activeDeliveries.find((delivery) => delivery.id === selectedDeliveryId) ?? null;

  const displayPickup = selectedDelivery
    ? selectedDelivery.geometry[0] ?? pickup
    : pickup;
  const displayDestination = selectedDelivery
    ? {
        latitude: selectedDelivery.destinationLatitude,
        longitude: selectedDelivery.destinationLongitude,
      }
    : destination;
  const displayGeometry = selectedDelivery
    ? selectedDelivery.geometry
    : routePreview?.geometry ?? [];
  const displayDistance = selectedDelivery
    ? selectedDelivery.plannedDistanceMeters
    : routePreview?.distanceMeters ?? quote?.distanceMeters ?? null;
  const displayDuration = selectedDelivery
    ? selectedDelivery.estimatedDurationSeconds
    : routePreview?.durationSeconds ?? quote?.durationSeconds ?? null;
  const displayProvider = selectedDelivery
    ? selectedDelivery.routingProvider
    : routePreview?.provider ?? quote?.routingProvider ?? null;

  const handleRecalculate = async () => {
    if (!selectedDelivery) return;
    setRecalculating(true);
    try {
      const updated = await apiService.recalculateDeliveryRoute(selectedDelivery.id);
      setActiveDeliveries((current) =>
        current.map((delivery) => (delivery.id === updated.id ? updated : delivery)));
    } catch (error) {
      setRouteError(errorMessage(error, "Could not recalculate the delivery route."));
    } finally {
      setRecalculating(false);
    }
  };

  const locateAddress = async () => {
    if (!address.trim()) {
      setGeocodeError("Type an address first.");
      return;
    }
    setGeocoding(true);
    try {
      const results = await apiService.searchAddress(address, 1);
      if (results.length === 0) {
        setGeocodeError("No matching location found. Pick it on the map instead.");
        return;
      }
      onDestinationChange({ latitude: results[0].latitude, longitude: results[0].longitude });
      setGeocodeError(null);
    } catch (error) {
      setGeocodeError(errorMessage(error, "Address search is unavailable. Pick the location on the map."));
    } finally {
      setGeocoding(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid gap-2 md:grid-cols-2">
        <label className="space-y-1 text-[11px] font-semibold text-stone-600">
          <span>Pickup restaurant</span>
          <select
            value={restaurantId ?? ""}
            onChange={(event) => onRestaurantChange(Number(event.target.value))}
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs font-medium text-stone-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          >
            {restaurants.length === 0 && <option value="">No active restaurant</option>}
            {restaurants.map((restaurant) => (
              <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-[11px] font-semibold text-stone-600">
          <span>Delivery address</span>
          <div className="flex gap-1.5">
            <input
              value={address}
              onChange={(event) => onAddressChange(event.target.value)}
              placeholder="Flat, building, street, area"
              maxLength={500}
              className="w-full flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs font-medium text-stone-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
            <button
              type="button"
              onClick={() => void locateAddress()}
              disabled={geocoding}
              className="rounded-lg border border-stone-300 bg-white px-2.5 text-[10px] font-bold text-stone-700 transition hover:bg-stone-50 disabled:opacity-50"
            >
              {geocoding ? "…" : "Find"}
            </button>
          </div>
          {geocodeError && (
            <span className="block text-[10px] font-medium text-rose-600">{geocodeError}</span>
          )}
        </label>
      </div>

      <div className="relative h-[340px] overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
        <DeliveryMap
          className="h-full w-full"
          pickup={displayPickup}
          destination={displayDestination}
          routeGeometry={displayGeometry}
          network={network}
          selectingDestination={selectingDestination && !selectedDelivery}
          onDestinationSelect={(point) => {
            onDestinationChange(point);
            setSelectingDestination(false);
            setSelectedDeliveryId(null);
            if (!address.trim()) {
              apiService.reverseGeocode(point.latitude, point.longitude)
                .then((result) => onAddressChange(result.displayName))
                .catch(() => undefined);
            }
          }}
          onViewportChange={onViewportChange}
        />
        {selectingDestination && !selectedDelivery && (
          <div className="pointer-events-none absolute left-3 top-3 z-10 rounded-lg bg-stone-900/85 px-3 py-1.5 text-[11px] font-semibold text-white">
            Click the map to set the delivery location
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <button
          type="button"
          onClick={() => setSelectingDestination((current) => !current)}
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold transition ${
            selectingDestination
              ? "border-amber-400 bg-amber-100 text-amber-900"
              : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
          }`}
        >
          <Navigation className="h-3.5 w-3.5" />
          {selectingDestination ? "Cancel selection" : "Select on map"}
        </button>
        {destination && (
          <>
            <span className="rounded-full bg-stone-100 px-2.5 py-1 font-mono text-stone-700">
              {destination.latitude.toFixed(5)}, {destination.longitude.toFixed(5)}
            </span>
            <button
              type="button"
              onClick={() => onDestinationChange(null)}
              className="inline-flex items-center gap-1 rounded-full border border-stone-300 bg-white px-2.5 py-1 font-semibold text-stone-600 hover:bg-stone-50"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </button>
          </>
        )}
        {routeLoading && <span className="text-stone-500">Planning route…</span>}
        {displayDistance !== null && (
          <span className="inline-flex items-center gap-1 rounded-full bg-stone-900 px-2.5 py-1 font-semibold text-white">
            <MapPin className="h-3.5 w-3.5 text-amber-400" /> {formatDistance(displayDistance)}
          </span>
        )}
        {displayDuration !== null && (
          <span className="inline-flex items-center gap-1 rounded-full bg-stone-900 px-2.5 py-1 font-semibold text-white">
            <Clock className="h-3.5 w-3.5 text-amber-400" /> {formatDuration(displayDuration)}
          </span>
        )}
        {displayProvider && (
          <span className="rounded-full border border-stone-300 px-2.5 py-1 font-mono text-stone-500">
            {displayProvider}
          </span>
        )}
      </div>

      {(pickupError || routeError || quoteError) && (
        <p className="flex items-start gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-800">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {pickupError ?? routeError ?? quoteError}
        </p>
      )}

      {quote && !selectedDelivery && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs">
          <div className="flex items-center justify-between font-bold text-amber-950">
            <span className="flex items-center gap-1.5">
              <Bike className="h-4 w-4" /> Delivery charge
            </span>
            <span>{formatCurrency(quote.finalFee)}</span>
          </div>
          <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 text-amber-900 sm:grid-cols-2">
            <div className="flex justify-between gap-2">
              <dt>Road distance</dt>
              <dd className="font-semibold">{formatDistance(quote.distanceMeters)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Base fee</dt>
              <dd className="font-semibold">{formatCurrency(quote.baseFee)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Included distance</dt>
              <dd className="font-semibold">{quote.includedKilometers} km</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Additional ({quote.billableKilometers} km)</dt>
              <dd className="font-semibold">{formatCurrency(quote.additionalDistanceFee)}</dd>
            </div>
            {quote.discount > 0 && (
              <div className="flex justify-between gap-2 text-emerald-700">
                <dt>Discount</dt>
                <dd className="font-semibold">-{formatCurrency(quote.discount)}</dd>
              </div>
            )}
            <div className="col-span-full flex justify-between gap-2 border-t border-amber-200 pt-1 font-bold text-amber-950">
              <dt>Final delivery fee</dt>
              <dd>{formatCurrency(quote.finalFee)}</dd>
            </div>
          </dl>
        </div>
      )}

      {activeDeliveries.length > 0 && (
        <div className="space-y-2 rounded-xl border border-stone-200 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="flex items-center gap-1.5 text-xs font-bold text-stone-800">
              <Truck className="h-4 w-4 text-amber-600" /> Active deliveries
            </h4>
            <select
              value={selectedDelivery?.id ?? ""}
              onChange={(event) =>
                setSelectedDeliveryId(event.target.value ? Number(event.target.value) : null)}
              className="rounded-lg border border-stone-300 bg-white px-2 py-1 text-[11px] font-medium text-stone-900"
            >
              <option value="">Current destination</option>
              {activeDeliveries.map((delivery) => (
                <option key={delivery.id} value={delivery.id}>
                  #{delivery.id} · {delivery.status}
                </option>
              ))}
            </select>
          </div>
          {selectedDelivery && (
            <div className="grid gap-2 text-[11px] text-stone-600 sm:grid-cols-[1fr_auto]">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span>Status</span>
                  <span className={`rounded-full px-2 py-0.5 font-bold ${statusClasses(selectedDelivery.status)}`}>
                    {selectedDelivery.status}
                  </span>
                </div>
                <div>
                  Courier:{" "}
                  <strong className="text-stone-900">
                    {selectedDelivery.courierName ?? "Unassigned"}
                  </strong>
                  {selectedDelivery.courierPhone ? ` · ${selectedDelivery.courierPhone}` : ""}
                </div>
                <div>
                  Order: {selectedDelivery.orderId ? `#${selectedDelivery.orderId}` : "standalone"} ·
                  ETA {formatDuration(selectedDelivery.estimatedDurationSeconds)} ·{" "}
                  {formatDistance(selectedDelivery.plannedDistanceMeters)}
                </div>
              </div>
              <div className="flex items-start">
                <button
                  type="button"
                  onClick={handleRecalculate}
                  disabled={recalculating}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-semibold text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${recalculating ? "animate-spin" : ""}`} />
                  Recalculate
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
