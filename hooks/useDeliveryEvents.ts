"use client";

import { useEffect, useRef } from "react";
import { API_BASE_URL } from "@/lib/api";
import { deliverySocketUrl, type DeliveryEvent } from "@/lib/realtime";

const MAX_RETRY_DELAY_MS = 30_000;

/**
 * Subscribes to delivery updates for one order. The REST polling on the
 * tracking page stays as a fallback; this hook just triggers earlier refreshes.
 */
export function useDeliveryEvents(
  orderId: number | null | undefined,
  onEvent: (event: DeliveryEvent) => void,
  enabled = true,
): void {
  const callbackRef = useRef(onEvent);

  useEffect(() => {
    callbackRef.current = onEvent;
  });

  useEffect(() => {
    if (!enabled) return;
    const url = deliverySocketUrl(orderId, API_BASE_URL);
    if (!url) return;

    let socket: WebSocket | null = null;
    let retryTimer: number | null = null;
    let attempts = 0;
    let closed = false;

    const connect = () => {
      if (closed) return;
      socket = new WebSocket(url);
      socket.onopen = () => {
        attempts = 0;
      };
      socket.onmessage = (message) => {
        try {
          callbackRef.current(JSON.parse(message.data as string) as DeliveryEvent);
        } catch {
          // Ignore malformed frames; polling still refreshes the page.
        }
      };
      socket.onclose = () => {
        if (closed) return;
        attempts += 1;
        retryTimer = window.setTimeout(connect, Math.min(MAX_RETRY_DELAY_MS, 1000 * 2 ** attempts));
      };
    };

    connect();
    return () => {
      closed = true;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      socket?.close();
    };
  }, [enabled, orderId]);
}
