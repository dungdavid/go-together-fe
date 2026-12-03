"use client";

import { useEffect, useRef, useState } from "react";
import type { Marker as LeafletMarker } from "leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapContainer, Marker, TileLayer, useMap, useMapEvent } from "react-leaflet";
import type { Feature, Geometry } from "geojson";
import { Crosshair } from "lucide-react";
import { mainlandBoundsForGeometries } from "@/lib/province-map";
import { provinces as provinceList } from "@/lib/vietnam-provinces";

const CARTO_API_KEY = process.env.NEXT_PUBLIC_CARTO_API_KEY;
const basemapUrl = `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png${
  CARTO_API_KEY ? `?key=${CARTO_API_KEY}` : ""
}`;

const pinIcon = L.divIcon({
  className: "",
  html: `<span style="display:block;width:26px;height:26px;border-radius:9999px 9999px 9999px 2px;transform:rotate(-45deg);background:#FF5A3C;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.45);"></span>`,
  iconSize: [26, 26],
  iconAnchor: [13, 26],
});

function ClickToPlace({ onPlace }: { onPlace: (lat: number, lng: number) => void }) {
  useMapEvent("click", (e) => {
    // Leaflet binds its own click listener straight onto the map container
    // DOM node, which fires during native bubbling before the event ever
    // reaches React's root-delegated handlers — so stopPropagation() inside
    // a React onClick on an overlay button (like RecenterButton) is always
    // too late to stop this handler from also firing. Checking the actual
    // click target here is the only reliable way to ignore clicks that
    // originated from map-chrome controls instead of the basemap itself.
    const target = e.originalEvent.target as HTMLElement | null;
    if (target?.closest("[data-map-ui]")) return;
    onPlace(e.latlng.lat, e.latlng.lng);
  });
  return null;
}

function RecenterButton({ province }: { province: string | null }) {
  const map = useMap();
  const [provinces, setProvinces] = useState<GeoJSON.FeatureCollection | null>(null);

  useEffect(() => {
    fetch("/geo/vn-provinces.geojson")
      .then((res) => res.json())
      .then(setProvinces)
      .catch(() => setProvinces(null));
  }, []);

  function recenter() {
    if (!provinces || !province) return;
    const asciiName = provinceList.find((p) => p.name === province)?.asciiName;
    if (!asciiName) return;
    const matches = (provinces.features as Feature<Geometry, { Name?: string }>[]).filter(
      (feature) => feature.properties?.Name === asciiName,
    );
    const bounds = mainlandBoundsForGeometries(matches.map((feature) => feature.geometry));
    if (bounds) map.flyToBounds(bounds, { maxZoom: 10, duration: 0.6 });
  }

  return (
    <button
      type="button"
      data-map-ui
      onClick={recenter}
      disabled={!province}
      className="absolute bottom-2 right-2 z-[1000] flex items-center gap-1.5 rounded-full bg-card/95 px-2.5 py-1.5 text-[11px] font-medium text-foreground shadow-md backdrop-blur-sm transition-all hover:bg-card active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Crosshair className="size-3.5" />
      Về {province ?? "tỉnh đã chọn"}
    </button>
  );
}

export default function CoordinatePickerMap({
  lat,
  lng,
  province,
  onChange,
}: {
  lat: number;
  lng: number;
  province: string | null;
  onChange: (lat: number, lng: number) => void;
}) {
  const markerRef = useRef<LeafletMarker>(null);

  return (
    <div className="relative h-56 w-full overflow-hidden rounded-2xl border border-border">
      <MapContainer center={[lat, lng]} zoom={8} scrollWheelZoom className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url={basemapUrl}
        />
        <ClickToPlace onPlace={onChange} />
        <Marker
          position={[lat, lng]}
          icon={pinIcon}
          draggable
          ref={markerRef}
          eventHandlers={{
            dragend: () => {
              const marker = markerRef.current;
              if (!marker) return;
              const { lat: newLat, lng: newLng } = marker.getLatLng();
              onChange(newLat, newLng);
            },
          }}
        />
        <RecenterButton province={province} />
      </MapContainer>
    </div>
  );
}
