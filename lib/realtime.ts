/**
 * Realtime order event helpers shared by the WebSocket hook.
 */

export interface OrderEvent {
  type: string;
  orderId: number;
  restaurantId: number;
  status: string;
  paymentStatus: string;
  fulfilment: string;
  occurredAt: string;
}

/**
 * Builds the staff WebSocket URL. The bearer token travels as a query
 * parameter because browsers cannot set headers on a WebSocket handshake.
 * Returns null when there is no staff token.
 */
export function orderSocketUrl(token: string | null | undefined, apiBaseUrl: string): string | null {
  if (!token) return null;
  const wsBase = apiBaseUrl.replace(/^http/i, "ws").replace(/\/+$/, "");
  return `${wsBase}/ws/orders?token=${encodeURIComponent(token)}`;
}
