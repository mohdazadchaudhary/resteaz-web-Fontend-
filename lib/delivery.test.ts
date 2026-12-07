import { describe, expect, it } from "vitest";
import {
  formatCurrency,
  formatDistance,
  formatDuration,
  isValidLatitude,
  isValidLongitude,
  routeBounds,
  validateDeliveryDestination,
} from "./delivery";

describe("coordinate validation", () => {
  it("accepts valid ranges and rejects out-of-range or missing values", () => {
    expect(isValidLatitude(19.076)).toBe(true);
    expect(isValidLatitude(-90)).toBe(true);
    expect(isValidLatitude(90.1)).toBe(false);
    expect(isValidLatitude(null)).toBe(false);
    expect(isValidLongitude(72.8777)).toBe(true);
    expect(isValidLongitude(-180)).toBe(true);
    expect(isValidLongitude(-180.1)).toBe(false);
    expect(isValidLongitude(Number.NaN)).toBe(false);
  });

  it("requires an address and a map-selected location", () => {
    expect(validateDeliveryDestination(19.076, 72.8777, "Bandra West")).toBeNull();
    expect(validateDeliveryDestination(19.076, 72.8777, "  ")).toMatch(/address/i);
    expect(validateDeliveryDestination(null, 72.8777, "Bandra West")).toMatch(/location/i);
    expect(validateDeliveryDestination(19.076, undefined, "Bandra West")).toMatch(/location/i);
    expect(validateDeliveryDestination(100, 72.8777, "Bandra West")).toMatch(/location/i);
  });
});

describe("formatting", () => {
  it("formats distances in meters and kilometers", () => {
    expect(formatDistance(850)).toBe("850 m");
    expect(formatDistance(5_200)).toBe("5.2 km");
    expect(formatDistance(-1)).toBe("—");
  });

  it("formats durations in minutes and hours", () => {
    expect(formatDuration(30)).toBe("1 min");
    expect(formatDuration(600)).toBe("10 min");
    expect(formatDuration(3_900)).toBe("1 h 5 min");
    expect(formatDuration(Number.NaN)).toBe("—");
  });

  it("formats currency with two decimals", () => {
    expect(formatCurrency(44)).toBe("₹44.00");
    expect(formatCurrency(0)).toBe("₹0.00");
    expect(formatCurrency(null)).toBe("₹0.00");
  });
});

describe("routeBounds", () => {
  it("returns a MapLibre bounds pair for the route", () => {
    expect(routeBounds([
      { latitude: 19.07, longitude: 72.87 },
      { latitude: 19.12, longitude: 72.91 },
    ])).toEqual([[72.87, 19.07], [72.91, 19.12]]);
  });

  it("returns null when there are no valid points", () => {
    expect(routeBounds([])).toBeNull();
    expect(routeBounds([{ latitude: Number.NaN, longitude: 72.87 }])).toBeNull();
  });
});
