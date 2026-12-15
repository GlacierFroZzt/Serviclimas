"use client";

import { useEffect, useRef } from "react";
import type L from "leaflet";
import { cn } from "@/core/utils/cn";

interface LeafletMapProps {
  lat: number;
  lng: number;
  zoom?: number;
  interactive?: boolean;
  onChange?: (coords: { lat: number; lng: number }) => void;
  className?: string;
}

export function LeafletMap({
  lat,
  lng,
  zoom = 14,
  interactive = false,
  onChange,
  className,
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const container = containerRef.current;
      if (!container) return;

      const leaflet = await import("leaflet");
      if (cancelled || !containerRef.current) return;

      const map = leaflet.map(containerRef.current, {
        zoomControl: interactive,
        boxZoom: interactive,
        doubleClickZoom: interactive,
        dragging: interactive,
        scrollWheelZoom: interactive,
        attributionControl: true,
      });

      map.setView([lat, lng], zoom);

      leaflet
        .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap",
          maxZoom: 19,
        })
        .addTo(map);

      const pinIcon = leaflet.divIcon({
        className: "serviclimas-pin-wrapper",
        html: '<div class="serviclimas-pin"></div>',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });

      const marker = leaflet
        .marker([lat, lng], { draggable: interactive, icon: pinIcon })
        .addTo(map);

      if (interactive) {
        marker.on("dragend", () => {
          const pos = marker.getLatLng();
          onChangeRef.current?.({
            lat: Number(pos.lat.toFixed(6)),
            lng: Number(pos.lng.toFixed(6)),
          });
        });

        map.on("click", (ev: L.LeafletMouseEvent) => {
          marker.setLatLng(ev.latlng);
          onChangeRef.current?.({
            lat: Number(ev.latlng.lat.toFixed(6)),
            lng: Number(ev.latlng.lng.toFixed(6)),
          });
        });
      }

      mapRef.current = map;
      markerRef.current = marker;
    }

    void init();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // Initialize map once per mount/interactive mode; subsequent coord changes update imperatively below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactive]);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    const current = markerRef.current.getLatLng();
    if (
      Math.abs(current.lat - lat) > 0.00001 ||
      Math.abs(current.lng - lng) > 0.00001
    ) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.setView([lat, lng], Math.max(mapRef.current.getZoom(), zoom));
    }
  }, [lat, lng, zoom]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "h-full w-full overflow-hidden rounded-xl bg-[#111115]",
        className
      )}
    />
  );
}
