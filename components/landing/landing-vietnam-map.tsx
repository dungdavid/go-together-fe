"use client";

import { useEffect, useState } from "react";
import type { PathOptions } from "leaflet";
import "leaflet/dist/leaflet.css";
import { CircleMarker, GeoJSON, MapContainer, Polyline, TileLayer } from "react-leaflet";

const JOURNEY_POINTS: [number, number][] = [
  [22.8025, 104.9784], // Hà Giang
  [21.0285, 105.8542], // Hà Nội
  [20.2506, 105.9745], // Ninh Bình
  [17.6102, 106.2838], // Phong Nha
  [16.4637, 107.5909], // Huế
  [16.0544, 108.2022], // Đà Nẵng
  [13.7765, 109.2233], // Quy Nhơn
  [12.2388, 109.1967], // Nha Trang
  [11.9404, 108.4583], // Đà Lạt
  [10.7769, 106.7009], // TP.HCM
];

const VIETNAM_BOUNDS: [[number, number], [number, number]] = [
  [8.2, 101.8],
  [23.4, 110.3],
];

const POINT_COLORS = ["#FF5A3C", "#FB7185", "#38BDF8"];

const outlineStyle: PathOptions = {
  color: "#FF5A3C",
  weight: 2.5,
  fillColor: "#FF5A3C",
  fillOpacity: 0.1,
};

export default function LandingVietnamMap({ className }: { className?: string }) {
  const [outline, setOutline] = useState<GeoJSON.FeatureCollection | null>(null);

  useEffect(() => {
    fetch("/geo/vn-outline.geojson")
      .then((res) => res.json())
      .then(setOutline)
      .catch(() => setOutline(null));
  }, []);

  return (
    <MapContainer
      bounds={VIETNAM_BOUNDS}
      className={`isolate ${className ?? "h-full w-full"}`}
      zoomControl={false}
      dragging={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      touchZoom={false}
      boxZoom={false}
      keyboard={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {outline && <GeoJSON data={outline} style={outlineStyle} />}

      <Polyline
        positions={JOURNEY_POINTS}
        pathOptions={{ color: "#FF5A3C", weight: 2.5, dashArray: "6,6" }}
      />

      {JOURNEY_POINTS.map((pos, i) => {
        const isEndpoint = i === 0 || i === JOURNEY_POINTS.length - 1;
        return (
          <CircleMarker
            key={i}
            center={pos}
            radius={isEndpoint ? 6 : 4.5}
            pathOptions={{
              color: "#fff",
              weight: 1.5,
              fillColor: POINT_COLORS[i % POINT_COLORS.length],
              fillOpacity: 1,
            }}
          />
        );
      })}
    </MapContainer>
  );
}
