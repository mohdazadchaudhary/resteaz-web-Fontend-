"use client";

import { useEffect, useRef } from "react";
import { API_BASE_URL } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import { orderSocketUrl, type OrderEvent } from "@/lib/realtime";

const MAX_RETRY_DELAY_MS = 30_000;

/**
 * Subscribes to staff order events. Reconnects with exponential backoff and
 * cleans up on unmount. Does nothing when there is no staff token or when
 * disabled.
 */
export function useOrderEvents(
  onEvent: (event: OrderEvent) => void,
  enabled = true,
): void {
  const callbackRef = useRef(onEvent);

  useEffect(() => {
    callbackRef.current = onEvent;
  });

  useEffect(() => {
    if (!enabled) return;
    const url = orderSocketUrl(getAuthToken(), API_BASE_URL);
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
          callbackRef.current(JSON.parse(message.data as string) as OrderEvent);
        } catch {
          // Ignore malformed frames; the UI keeps polling as a fallback.
        }
      };
      socket.onclose = () => {
        if (closed) return;
        attempts += 1;
        const delay = Math.min(MAX_RETRY_DELAY_MS, 1000 * 2 ** attempts);
        retryTimer = window.setTimeout(connect, delay);
      };
    };

    connect();
    return () => {
      closed = true;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      socket?.close();
    };
  }, [enabled]);
}
