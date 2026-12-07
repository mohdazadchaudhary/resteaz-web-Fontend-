"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiService, type BoundingBox, type RoadNetwork } from "@/lib/api";

const MAX_NETWORK_SPAN_DEGREES = 0.2;

/**
 * Loads the road network for the map viewport, debounced. Very wide viewports
 * are skipped so a city map does not request the entire imported network.
 */
export function useRoadNetwork() {
  const [network, setNetwork] = useState<RoadNetwork | null>(null);
  const timer = useRef<number | null>(null);

  const onViewportChange = useCallback((box: BoundingBox) => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
    }
    timer.current = window.setTimeout(() => {
      const latitudeSpan = box.maxLatitude - box.minLatitude;
      const longitudeSpan = box.maxLongitude - box.minLongitude;
      if (latitudeSpan > MAX_NETWORK_SPAN_DEGREES || longitudeSpan > MAX_NETWORK_SPAN_DEGREES) {
        setNetwork(null);
        return;
      }
      apiService.getRoadNetwork(box)
        .then((data) => setNetwork(data))
        .catch(() => setNetwork(null));
    }, 400);
  }, []);

  useEffect(() => () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
    }
  }, []);

  return { network, onViewportChange };
}
