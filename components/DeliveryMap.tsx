"use client";

import { useEffect, useRef, useState } from "react";
import {
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  ScaleControl,
  setWorkerUrl,
  type GeoJSONSource,
  type StyleSpecification,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { BoundingBox, RoadNetwork } from "@/lib/api";
import { routeBounds, type Coordinate } from "@/lib/delivery";

// Turbopack does not emit the worker chunk of the maplibre-gl package, so the
// worker is served from public/maplibre and registered explicitly.
setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

interface DeliveryMapProps {
  pickup: Coordinate | null;
  destination: Coordinate | null;
  routeGeometry: Coordinate[];
  network: RoadNetwork | null;
  selectingDestination: boolean;
  onDestinationSelect: (point: Coordinate) => void;
  onViewportChange: (box: BoundingBox) => void;
  className?: string;
}

const DEFAULT_CENTER: Coordinate = { latitude: 12.9716, longitude: 77.5946 };
const ROUTE_SOURCE = "delivery-route";
const NETWORK_SOURCE = "road-network";
const ROUTE_OUTLINE_LAYER = "delivery-route-outline";

const OSM_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};

function markerElement(kind: "pickup" | "destination"): HTMLDivElement {
  const element = document.createElement("div");
  element.className =
    kind === "pickup"
      ? "h-5 w-5 rounded-full border-[3px] border-white bg-emerald-600 shadow-md"
      : "h-5 w-5 rounded-full border-[3px] border-white bg-amber-600 shadow-md";
  element.title = kind === "pickup" ? "Restaurant pickup" : "Delivery destination";
  return element;
}

/**
 * Interactive OpenStreetMap viewer rendered with MapLibre GL JS. It draws the
 * pickup and destination markers, the backend route geometry and the road
 * network for the current viewport. It never computes routes itself.
 */
export default function DeliveryMap({
  pickup,
  destination,
  routeGeometry,
  network,
  selectingDestination,
  onDestinationSelect,
  onViewportChange,
  className = "",
}: DeliveryMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const pickupMarkerRef = useRef<Marker | null>(null);
  const destinationMarkerRef = useRef<Marker | null>(null);
  const initialCenterRef = useRef<Coordinate | null>(pickup);
  const [loadedMap, setLoadedMap] = useState<MapLibreMap | null>(null);

  const callbacksRef = useRef({ selectingDestination, onDestinationSelect, onViewportChange });
  useEffect(() => {
    callbacksRef.current = { selectingDestination, onDestinationSelect, onViewportChange };
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;
    const initial = initialCenterRef.current ?? DEFAULT_CENTER;
    const map = new MapLibreMap({
      container,
      style: OSM_STYLE,
      center: [initial.longitude, initial.latitude],
      zoom: 12,
      attributionControl: { compact: true },
    });
    map.addControl(new NavigationControl({ visualizePitch: false }), "top-right");
    map.addControl(new ScaleControl({ unit: "metric", maxWidth: 100 }), "bottom-left");
    mapRef.current = map;

    const emitViewport = () => {
      const bounds = map.getBounds();
      callbacksRef.current.onViewportChange({
        minLatitude: bounds.getSouth(),
        minLongitude: bounds.getWest(),
        maxLatitude: bounds.getNorth(),
        maxLongitude: bounds.getEast(),
      });
    };

    map.on("load", () => {
      if (mapRef.current === map) {
        setLoadedMap(map);
      }
      emitViewport();
    });
    map.on("moveend", emitViewport);
    map.on("click", (event) => {
      if (callbacksRef.current.selectingDestination) {
        callbacksRef.current.onDestinationSelect({
          latitude: event.lngLat.lat,
          longitude: event.lngLat.lng,
        });
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
      setLoadedMap(null);
    };
  }, []);

  useEffect(() => {
    if (!loadedMap) return;
    loadedMap.getCanvas().style.cursor = selectingDestination ? "crosshair" : "";
  }, [selectingDestination, loadedMap]);

  useEffect(() => {
    if (!loadedMap) return;

    pickupMarkerRef.current?.remove();
    pickupMarkerRef.current = null;
    if (pickup) {
      pickupMarkerRef.current = new Marker({ element: markerElement("pickup") })
        .setLngLat([pickup.longitude, pickup.latitude])
        .addTo(loadedMap);
    }

    destinationMarkerRef.current?.remove();
    destinationMarkerRef.current = null;
    if (destination) {
      destinationMarkerRef.current = new Marker({ element: markerElement("destination") })
        .setLngLat([destination.longitude, destination.latitude])
        .addTo(loadedMap);
    }
  }, [loadedMap, pickup, destination]);

  useEffect(() => {
    if (!loadedMap) return;
    const data = {
      type: "Feature" as const,
      properties: {},
      geometry: {
        type: "LineString" as const,
        coordinates: routeGeometry.map(
          (point) => [point.longitude, point.latitude] as [number, number],
        ),
      },
    };
    const existing = loadedMap.getSource(ROUTE_SOURCE) as GeoJSONSource | undefined;
    if (existing) {
      existing.setData(data);
      return;
    }
    loadedMap.addSource(ROUTE_SOURCE, { type: "geojson", data });
    loadedMap.addLayer({
      id: ROUTE_OUTLINE_LAYER,
      type: "line",
      source: ROUTE_SOURCE,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#ffffff", "line-width": 9, "line-opacity": 0.9 },
    });
    loadedMap.addLayer({
      id: "delivery-route-line",
      type: "line",
      source: ROUTE_SOURCE,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#d97706", "line-width": 5 },
    });
  }, [loadedMap, routeGeometry]);

  useEffect(() => {
    if (!loadedMap || !network) return;
    const nodeById = new Map(network.nodes.map((node) => [node.id, node]));
    const features = network.edges.flatMap((edge) => {
      const from = nodeById.get(edge.fromNodeId);
      const to = nodeById.get(edge.toNodeId);
      if (!from || !to) return [];
      return [{
        type: "Feature" as const,
        properties: {},
        geometry: {
          type: "LineString" as const,
          coordinates: [
            [from.longitude, from.latitude],
            [to.longitude, to.latitude],
          ] as [number, number][],
        },
      }];
    });
    const data = { type: "FeatureCollection" as const, features };
    const existing = loadedMap.getSource(NETWORK_SOURCE) as GeoJSONSource | undefined;
    if (existing) {
      existing.setData(data);
      return;
    }
    loadedMap.addSource(NETWORK_SOURCE, { type: "geojson", data });
    const layer = {
      id: "road-network-line",
      type: "line" as const,
      source: NETWORK_SOURCE,
      paint: { "line-color": "#64748b", "line-width": 1.5, "line-opacity": 0.55 },
    };
    if (loadedMap.getLayer(ROUTE_OUTLINE_LAYER)) {
      loadedMap.addLayer(layer, ROUTE_OUTLINE_LAYER);
    } else {
      loadedMap.addLayer(layer);
    }
  }, [loadedMap, network]);

  const fitToContent = () => {
    if (!loadedMap) return;
    const points = [
      ...routeGeometry,
      ...(pickup ? [pickup] : []),
      ...(destination ? [destination] : []),
    ];
    const bounds = routeBounds(points);
    if (!bounds) return;
    if (bounds[0][0] === bounds[1][0] && bounds[0][1] === bounds[1][1]) {
      loadedMap.easeTo({ center: bounds[0], zoom: 15, duration: 500 });
      return;
    }
    loadedMap.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 600 });
  };
  const fitRef = useRef(fitToContent);
  useEffect(() => {
    fitRef.current = fitToContent;
  });

  const fitSignature = [
    pickup?.latitude, pickup?.longitude,
    destination?.latitude, destination?.longitude,
    routeGeometry.length,
    routeGeometry[0]?.latitude, routeGeometry[0]?.longitude,
    routeGeometry.at(-1)?.latitude, routeGeometry.at(-1)?.longitude,
  ].join("|");

  useEffect(() => {
    if (loadedMap) fitRef.current();
  }, [loadedMap, fitSignature]);

  return (
    <div className={`relative ${className}`}>
      <div ref={containerRef} className="h-full w-full" />
      <button
        type="button"
        onClick={fitToContent}
        className="absolute bottom-4 right-4 z-10 rounded-lg border border-stone-300 bg-white/95 px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-sm backdrop-blur transition hover:bg-white"
      >
        Fit route
      </button>
    </div>
  );
}
