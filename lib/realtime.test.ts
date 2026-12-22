import { describe, expect, it } from "vitest";
import { deliverySocketUrl, orderSocketUrl } from "./realtime";

describe("orderSocketUrl", () => {
  it("converts http and https base URLs to ws and wss", () => {
    expect(orderSocketUrl("abc", "http://localhost:8080"))
      .toBe("ws://localhost:8080/ws/orders?token=abc");
    expect(orderSocketUrl("abc", "https://api.example.com/"))
      .toBe("wss://api.example.com/ws/orders?token=abc");
  });

  it("encodes the token", () => {
    expect(orderSocketUrl("a b+c", "http://localhost:8080"))
      .toBe("ws://localhost:8080/ws/orders?token=a%20b%2Bc");
  });

  it("returns null without a token", () => {
    expect(orderSocketUrl(null, "http://localhost:8080")).toBeNull();
    expect(orderSocketUrl("", "http://localhost:8080")).toBeNull();
  });

  it("builds the delivery tracking socket url per order", () => {
    expect(deliverySocketUrl(31, "http://localhost:8080"))
      .toBe("ws://localhost:8080/ws/deliveries?orderId=31");
    expect(deliverySocketUrl(null, "http://localhost:8080")).toBeNull();
  });
});
