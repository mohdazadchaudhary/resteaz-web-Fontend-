import { describe, expect, it } from "vitest";
import { sortKitchenOrders } from "./kitchen";

describe("sortKitchenOrders", () => {
  it("puts urgent and high priority tickets before normal ones", () => {
    const orders = [
      { id: 1, priority: "NORMAL", createdAt: "2026-12-22T09:00:00" },
      { id: 2, priority: "URGENT", createdAt: "2026-12-22T09:30:00" },
      { id: 3, priority: "HIGH", createdAt: "2026-12-22T09:15:00" },
    ];

    expect(sortKitchenOrders(orders).map((order) => order.id)).toEqual([2, 3, 1]);
  });

  it("keeps the oldest ticket first within the same priority", () => {
    const orders = [
      { id: 1, priority: "NORMAL", createdAt: "2026-12-22T09:20:00" },
      { id: 2, priority: "NORMAL", createdAt: "2026-12-22T09:05:00" },
    ];

    expect(sortKitchenOrders(orders).map((order) => order.id)).toEqual([2, 1]);
  });

  it("does not mutate the input", () => {
    const orders = [
      { id: 1, priority: "NORMAL", createdAt: "2026-12-22T09:20:00" },
      { id: 2, priority: "URGENT", createdAt: "2026-12-22T09:05:00" },
    ];

    sortKitchenOrders(orders);

    expect(orders.map((order) => order.id)).toEqual([1, 2]);
  });
});
