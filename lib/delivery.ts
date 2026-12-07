/**
 * Small, framework-free helpers for the delivery map and checkout. Keeping
 * them here makes the formatting and validation logic unit-testable.
 */

export interface Coordinate {
  latitude: number;
  longitude: number;
}

export function isValidLatitude(value: number | null | undefined): boolean {
  return typeof value === "number" && Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isValidLongitude(value: number | null | undefined): boolean {
  return typeof value === "number" && Number.isFinite(value) && value >= -180 && value <= 180;
}

/**
 * Validates a delivery destination before it is sent to the backend.
 * Returns an error message, or null when the destination is usable.
 */
export function validateDeliveryDestination(
  latitude: number | null | undefined,
  longitude: number | null | undefined,
  address: string,
): string | null {
  if (!address.trim()) {
    return "Enter a delivery address.";
  }
  if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
    return "Select a valid delivery location on the map.";
  }
  return null;
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return "—";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `${hours} h ${minutes % 60} min`;
}

export function formatCurrency(amount: number | null | undefined): string {
  if (typeof amount !== "number" || !Number.isFinite(amount)) return "₹0.00";
  return `₹${amount.toFixed(2)}`;
}

/**
 * Bounding box for MapLibre's fitBounds: [[minLng, minLat], [maxLng, maxLat]].
 */
export function routeBounds(points: Coordinate[]): [[number, number], [number, number]] | null {
  const valid = points.filter(
    (point) => isValidLatitude(point.latitude) && isValidLongitude(point.longitude),
  );
  if (valid.length === 0) return null;
  const latitudes = valid.map((point) => point.latitude);
  const longitudes = valid.map((point) => point.longitude);
  return [
    [Math.min(...longitudes), Math.min(...latitudes)],
    [Math.max(...longitudes), Math.max(...latitudes)],
  ];
}
