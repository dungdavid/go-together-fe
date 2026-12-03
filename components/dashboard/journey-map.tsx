"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import { useTheme } from "next-themes";
import { type Layer, type LatLngBoundsExpression, type PathOptions } from "leaflet";
import "leaflet/dist/leaflet.css";
import { GeoJSON, MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvent } from "react-leaflet";
import { ArrowRight, Heart, ImageOff, Mars, Search, Venus, X } from "lucide-react";
import type { Feature, Geometry } from "geojson";
import { MapViewMode, Place, Perspective } from "@/lib/types";
import {
  buildProvinceHeatMap,
  buildProvincePerspectiveMap,
  mainlandBoundsForGeometries,
  normalizeProvinceQuery,
  ringsOfGeometry,
  type ProvinceHeat,
} from "@/lib/province-map";
import { perspectiveMapColors, perspectiveMarkerIcon } from "@/lib/perspective-colors";
import { checklistProgress, formatVisitedDate } from "@/lib/format";

// Solid (not tinted) perspective badge for the hover popup — paired with an
// icon so "Bạn trai / Bạn gái / Cùng nhau" reads at a glance instead of
// relying on a muted dot that's easy to miss.
const POPUP_PERSPECTIVE: Record<Perspective, { label: string; icon: typeof Heart; solidBg: string }> = {
  shared: { label: "Cùng nhau", icon: Heart, solidBg: "bg-entity-shared" },
  partnerA: { label: "Bạn trai", icon: Mars, solidBg: "bg-entity-partner-a" },
  partnerB: { label: "Bạn gái", icon: Venus, solidBg: "bg-entity-partner-b" },
};

const HEAT_COLOR = "#FF5A3C";
const ROUTE_COLOR = "#FF5A3C";

const REGION_FILL_MIN_ZOOM = 6;
const VN_CENTER: [number, number] = [16.5, 107.5];
const VN_BOUNDS: LatLngBoundsExpression = [
  [6.0, 100.0],
  [24.5, 117.5],
];
const sansFont = "font-[ui-sans-serif,system-ui,-apple-system,sans-serif]";

const CARTO_API_KEY = process.env.NEXT_PUBLIC_CARTO_API_KEY;
const basemapUrl = `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png${
  CARTO_API_KEY ? `?key=${CARTO_API_KEY}` : ""
}`;

function ZoomWatcher({ onZoom }: { onZoom: (zoom: number) => void }) {
  useMapEvent("zoomend", (e) => onZoom(e.target.getZoom()));
  return null;
}

interface ProvincePathStyle {
  name: string | undefined;
  fillColor: string;
  fillOpacity: number;
  strokeColor: string;
  strokeOpacity: number;
}

/**
 * Renders the "bạn gái" province fill as a plain SVG sibling of Leaflet's own
 * panes, projecting each polygon's lat/lng rings to container pixels via
 * map.latLngToContainerPoint. A Leaflet pane's own <svg> is sized far larger
 * than the viewport (to cover pan overscan) and shifted with a CSS transform,
 * so a CSS clip-path on it does NOT line up with visible screen percentages —
 * this element is a plain, untransformed, viewport-sized box instead, so the
 * clip-path divider lines up with what's actually on screen.
 */
function ComparePartnerBOverlay({
  provinces,
  dividerPercent,
  styleFor,
}: {
  provinces: GeoJSON.FeatureCollection;
  dividerPercent: number;
  styleFor: (name?: string) => ProvincePathStyle;
}) {
  const map = useMap();
  const [size, setSize] = useState(() => map.getSize());
  const [paths, setPaths] = useState<{ d: string; style: ProvincePathStyle }[]>([]);

  useEffect(() => {
    function recompute() {
      setSize(map.getSize());
      const next = (provinces.features as Feature<Geometry, { Name?: string }>[]).map((feature) => {
        const d = ringsOfGeometry(feature.geometry)
          .map((ring) => `M${ring.map(([lng, lat]) => {
            const p = map.latLngToContainerPoint([lat, lng]);
            return `${p.x},${p.y}`;
          }).join("L")}Z`)
          .join(" ");
        return { d, style: styleFor(feature.properties?.Name) };
      });
      setPaths(next);
    }
    recompute();
    map.on("move zoom resize", recompute);
    return () => {
      map.off("move zoom resize", recompute);
    };
  }, [map, provinces, styleFor]);

  return (
    <svg
      width={size.x}
      height={size.y}
      className="pointer-events-none absolute left-0 top-0 z-[450]"
      style={{ clipPath: `inset(0 0 0 ${dividerPercent}%)` }}
    >
      {paths.map(({ d, style }, i) => (
        <path
          key={`${style.name ?? "feature"}-${i}`}
          d={d}
          fillRule="evenodd"
          fill={style.fillColor}
          fillOpacity={style.fillOpacity}
          stroke={style.strokeColor}
          strokeOpacity={style.strokeOpacity}
          strokeWidth={0.6}
        />
      ))}
    </svg>
  );
}

function ProvinceSearchBox({ provinces }: { provinces: GeoJSON.FeatureCollection }) {
  const map = useMap();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const features = provinces.features as Feature<Geometry, { Name?: string }>[];
  // onBlur closes the dropdown on a short delay so a suggestion's onClick
  // still lands; but that delay can outlive the blur itself — if the user
  // refocuses/types again before it fires, it goes off anyway and forces
  // isOpen back to false mid-typing, as if the new search had no results.
  // Clearing it on every focus/keystroke means only the *latest*
  // interaction ever gets to close the dropdown.
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clearBlurTimer() {
    if (blurTimerRef.current) {
      clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
  }

  // Some provinces (e.g. Da Nang, Khanh Hoa) exist as several disjoint
  // GeoJSON features sharing one "Name" — mainland plus a far-out disputed
  // island group, sometimes bundled into the very same multipolygon. Group
  // every matching feature by name so flying there can pick the single
  // largest ring across all of them (mainlandBoundsForGeometries), landing
  // on the mainland instead of an offshore island.
  const suggestions = useMemo(() => {
    const normalizedQuery = normalizeProvinceQuery(query);
    if (!normalizedQuery) return [];

    const featuresByName = new Map<string, Feature<Geometry, { Name?: string }>[]>();
    for (const feature of features) {
      const name = feature.properties?.Name;
      if (!name || !normalizeProvinceQuery(name).includes(normalizedQuery)) continue;
      const group = featuresByName.get(name) ?? [];
      group.push(feature);
      featuresByName.set(name, group);
    }
    return [...featuresByName.entries()].slice(0, 6);
  }, [features, query]);

  function flyToGroup(name: string, groupFeatures: Feature<Geometry, { Name?: string }>[]) {
    clearBlurTimer();
    const bounds = mainlandBoundsForGeometries(groupFeatures.map((feature) => feature.geometry));
    if (bounds) map.flyToBounds(bounds, { maxZoom: 9, duration: 0.8 });
    setQuery(name);
    setIsOpen(false);
  }

  return (
    <div className="absolute left-1/2 top-3 z-[650] w-[210px] -translate-x-1/2 sm:w-[250px]">
      <div className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card/95 px-3 py-1.5 shadow-sm backdrop-blur-sm">
        <Search className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        <input
          value={query}
          onChange={(e) => {
            clearBlurTimer();
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => {
            clearBlurTimer();
            setIsOpen(true);
          }}
          onBlur={() => {
            clearBlurTimer();
            blurTimerRef.current = setTimeout(() => setIsOpen(false), 150);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter" && suggestions[0]) flyToGroup(...suggestions[0]);
            if (e.key === "Escape") setIsOpen(false);
          }}
          placeholder="Tìm tỉnh..."
          aria-label="Tìm nhanh tỉnh thành trên bản đồ"
          className={`${sansFont} w-full min-w-0 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground`}
        />
        {query && (
          <button
            type="button"
            aria-label="Xoá tìm kiếm"
            onClick={() => {
              clearBlurTimer();
              setQuery("");
              setIsOpen(false);
            }}
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {isOpen && suggestions.length > 0 && (
        <div className="mt-1 overflow-hidden rounded-xl border border-border/60 bg-card shadow-md">
          {suggestions.map(([name, groupFeatures]) => (
            <button
              key={name}
              type="button"
              onClick={() => flyToGroup(name, groupFeatures)}
              className={`${sansFont} block w-full px-3 py-1.5 text-left text-xs text-foreground hover:bg-secondary`}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function CompareDivider({
  wrapperRef,
  percent,
  onChange,
}: {
  wrapperRef: RefObject<HTMLDivElement | null>;
  percent: number;
  onChange: (percent: number) => void;
}) {
  const draggingRef = useRef(false);

  function updateFromPointer(e: ReactPointerEvent) {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    onChange(Math.min(96, Math.max(4, pct)));
  }

  return (
    <div
      role="slider"
      aria-label="Kéo để so sánh dấu chân bạn trai và bạn gái"
      aria-valuemin={4}
      aria-valuemax={96}
      aria-valuenow={Math.round(percent)}
      tabIndex={0}
      onPointerDown={(e) => {
        e.stopPropagation();
        draggingRef.current = true;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        e.stopPropagation();
        if (draggingRef.current) updateFromPointer(e);
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        draggingRef.current = false;
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") onChange(Math.max(4, percent - 4));
        if (e.key === "ArrowRight") onChange(Math.min(96, percent + 4));
      }}
      style={{ left: `${percent}%`, touchAction: "none" }}
      className="absolute top-0 z-[650] flex h-full w-6 -translate-x-1/2 cursor-ew-resize items-center justify-center"
    >
      <div className="pointer-events-none absolute h-full w-[2px] bg-white/80 shadow-[0_0_6px_rgba(0,0,0,0.4)]" />
      <div className="pointer-events-none flex size-8 items-center justify-center rounded-full border-2 border-white bg-foreground/80 text-background shadow-md">
        <span className="font-[ui-sans-serif,system-ui,sans-serif] text-[10px] font-bold">↔</span>
      </div>
    </div>
  );
}

interface JourneyMapProps {
  places: Place[];
  className?: string;
  mode?: MapViewMode;
  showRoute?: boolean;
}

export default function JourneyMap({ places, className, mode = "footprint", showRoute = false }: JourneyMapProps) {
  const { resolvedTheme } = useTheme();
  const [zoom, setZoom] = useState(5);
  const [provinces, setProvinces] = useState<GeoJSON.FeatureCollection | null>(null);
  const [dividerPercent, setDividerPercent] = useState(50);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const popupCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clearPopupCloseTimer() {
    if (popupCloseTimerRef.current) {
      clearTimeout(popupCloseTimerRef.current);
      popupCloseTimerRef.current = null;
    }
  }

  // Leaflet popups render in their own pane, not inside the marker icon, so
  // moving the cursor from the icon up into the popup briefly leaves the
  // icon and fires mouseout — closing the popup before the user can reach
  // "Xem chi tiết" inside it. Closing on a short delay (cleared if the
  // cursor lands on the marker or the popup itself) gives that move time to
  // land instead of racing it.
  function schedulePopupClose(target: { closePopup: () => void }) {
    clearPopupCloseTimer();
    popupCloseTimerRef.current = setTimeout(() => target.closePopup(), 250);
  }

  const isLight = resolvedTheme === "light";
  const palette = perspectiveMapColors[isLight ? "light" : "dark"];
  const showRegionFill = zoom >= REGION_FILL_MIN_ZOOM;

  useEffect(() => {
    fetch("/geo/vn-provinces.geojson")
      .then((res) => res.json())
      .then(setProvinces)
      .catch(() => setProvinces(null));
  }, []);

  // Keyed on places.length (not the places array reference, which changes on
  // every parent render) so this only recomputes when who-visited-what
  // actually changes — matches the GeoJSON remount key convention below.
  const provincePerspectiveMap = useMemo(
    () => (provinces ? buildProvincePerspectiveMap(provinces, places) : new Map<string, Perspective>()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [provinces, places.length],
  );

  const provinceHeatMap = useMemo(
    () => (provinces ? buildProvinceHeatMap(provinces, places) : new Map<string, ProvinceHeat>()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [provinces, places.length],
  );
  const maxHeatWeight = useMemo(() => {
    let max = 0;
    for (const heat of provinceHeatMap.values()) max = Math.max(max, heat.weight);
    return max;
  }, [provinceHeatMap]);

  // Chronological route: every place that has a visitedAt date, oldest first.
  const routePositions = useMemo(() => {
    return places
      .filter((place): place is Place & { visitedAt: string } => Boolean(place.visitedAt))
      .sort((a, b) => (a.visitedAt < b.visitedAt ? -1 : a.visitedAt > b.visitedAt ? 1 : 0))
      .map((place): [number, number] => [place.lat, place.lng]);
  }, [places]);

  function styleProvince(feature?: Feature<Geometry, { Name?: string }>): PathOptions {
    const name = feature?.properties?.Name;
    const perspective = name ? provincePerspectiveMap.get(name) ?? null : null;
    const fillColor = perspective ? palette[perspective] : palette.unvisited;

    return {
      color: isLight ? "#FFFFFF" : "#000000",
      weight: 0.6,
      opacity: showRegionFill ? 0.5 : 0,
      fillColor,
      fillOpacity: showRegionFill ? (perspective ? 0.55 : 0.12) : 0,
    };
  }

  function compareSideStyle(perspectiveKey: Extract<Perspective, "partnerA" | "partnerB">, mask: boolean, name?: string) {
    const isMatch = name ? provincePerspectiveMap.get(name) === perspectiveKey : false;
    return {
      fillColor: isMatch ? palette[perspectiveKey] : palette.unvisited,
      fillOpacity: showRegionFill ? (isMatch ? 0.55 : mask ? 0.92 : 0.12) : mask ? 0.92 : 0,
      strokeColor: isLight ? "#FFFFFF" : "#000000",
      strokeOpacity: showRegionFill ? 0.5 : 0,
    };
  }

  function styleCompareBase(feature?: Feature<Geometry, { Name?: string }>): PathOptions {
    const { fillColor, fillOpacity, strokeColor, strokeOpacity } = compareSideStyle(
      "partnerA",
      false,
      feature?.properties?.Name,
    );
    return { color: strokeColor, weight: 0.6, opacity: strokeOpacity, fillColor, fillOpacity };
  }

  // Memoized so the SVG overlay's recompute effect only reruns on real data
  // changes, not on every dividerPercent tick while the user is dragging.
  const styleCompareOverlay = useCallback(
    (name?: string): ProvincePathStyle => ({ name, ...compareSideStyle("partnerB", true, name) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [provincePerspectiveMap, palette, showRegionFill],
  );

  function onEachProvince(feature: Feature<Geometry, { Name?: string }>, layer: Layer) {
    if (feature.properties?.Name) {
      layer.bindTooltip(feature.properties.Name, { sticky: true, className: sansFont });
    }
  }

  function styleHeat(feature?: Feature<Geometry, { Name?: string }>): PathOptions {
    const name = feature?.properties?.Name;
    const heat = name ? provinceHeatMap.get(name) : undefined;
    const ratio = heat && maxHeatWeight > 0 ? heat.weight / maxHeatWeight : 0;

    return {
      color: isLight ? "#FFFFFF" : "#000000",
      weight: 0.6,
      opacity: showRegionFill ? 0.5 : 0,
      fillColor: heat ? HEAT_COLOR : palette.unvisited,
      fillOpacity: showRegionFill ? (heat ? 0.18 + ratio * 0.72 : 0.08) : 0,
    };
  }

  function onEachProvinceHeat(feature: Feature<Geometry, { Name?: string }>, layer: Layer) {
    const name = feature.properties?.Name;
    if (!name) return;
    const heat = provinceHeatMap.get(name);
    const label = heat ? `${name} — ${heat.weight} ảnh & câu chuyện` : name;
    layer.bindTooltip(label, { sticky: true, className: sansFont });
  }

  const geoLayerKey = `${zoom}-${resolvedTheme}-${places.length}`;

  return (
    <div ref={wrapperRef} className={`relative ${className ?? "h-full w-full"}`}>
      <MapContainer
        center={VN_CENTER}
        zoom={zoom}
        minZoom={5}
        maxZoom={10}
        maxBounds={VN_BOUNDS}
        maxBoundsViscosity={1.0}
        worldCopyJump={false}
        scrollWheelZoom
        zoomAnimation={false}
        className="h-full w-full"
      >
      <ZoomWatcher onZoom={setZoom} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        url={basemapUrl}
      />

      {provinces && <ProvinceSearchBox provinces={provinces} />}

      {provinces && mode === "footprint" && (
        <GeoJSON
          key={geoLayerKey}
          data={provinces}
          style={styleProvince}
          onEachFeature={onEachProvince}
        />
      )}

      {provinces && mode === "heat" && (
        <GeoJSON
          key={`heat-${geoLayerKey}`}
          data={provinces}
          style={styleHeat}
          onEachFeature={onEachProvinceHeat}
        />
      )}

      {provinces && mode === "compare" && (
        <>
          <GeoJSON key={`base-${geoLayerKey}`} data={provinces} style={styleCompareBase} />
          <ComparePartnerBOverlay provinces={provinces} dividerPercent={dividerPercent} styleFor={styleCompareOverlay} />
        </>
      )}

      {showRoute && routePositions.length > 1 && (
        <Polyline
          positions={routePositions}
          pathOptions={{ color: ROUTE_COLOR, weight: 2.5, opacity: 0.85, dashArray: "6,6" }}
        />
      )}

      {places.map((place) => {
        const progress = checklistProgress(place);
        const { label, icon: PerspectiveIcon, solidBg } = POPUP_PERSPECTIVE[place.perspective];

        return (
          <Marker
            key={place.id}
            position={[place.lat, place.lng]}
            icon={perspectiveMarkerIcon(palette[place.perspective])}
            eventHandlers={{
              mouseover: (e) => {
                clearPopupCloseTimer();
                e.target.openPopup();
              },
              mouseout: (e) => schedulePopupClose(e.target),
              popupopen: (e) => {
                const el = e.popup.getElement();
                if (!el || el.dataset.hoverBound) return;
                el.dataset.hoverBound = "true";
                el.addEventListener("mouseenter", clearPopupCloseTimer);
                el.addEventListener("mouseleave", () => schedulePopupClose(e.target));
              },
            }}
          >
            <Popup className={sansFont} minWidth={230}>
              <div className={`${sansFont} flex flex-col gap-2`}>
                <div className="flex gap-3">
                  {place.coverPhotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={place.coverPhotoUrl} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                  ) : (
                    <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-muted">
                      <ImageOff className="size-5 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="truncate text-sm font-semibold">{place.name}</span>
                    <span className="truncate text-xs text-muted-foreground">{place.region}</span>
                    <span className={`inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold text-white ${solidBg}`}>
                      <PerspectiveIcon className="size-3" />
                      {label}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span>{formatVisitedDate(place.visitedAt)}</span>
                  {progress.total > 0 && (
                    <>
                      <span>·</span>
                      <span>{progress.done}/{progress.total} điểm</span>
                    </>
                  )}
                </div>

                <a
                  href={`/places/${place.id}`}
                  className="flex w-fit items-center gap-1 self-end rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground transition-all hover:brightness-110 active:scale-95"
                >
                  Xem chi tiết <ArrowRight className="size-2.5" />
                </a>
              </div>
            </Popup>
          </Marker>
        );
      })}

      {/* Rendered as children of MapContainer (same stacking context as
          Leaflet's own panes) with a z-index below popupPane (700) but above
          markerPane (600) — as siblings outside the map these used to paint
          over the ENTIRE map div regardless of number, including any open
          marker popup, since the map container itself has no elevated
          z-index to compete with them. */}
      {mode === "compare" && (
        <>
          <div className="pointer-events-none absolute bottom-3 left-3 z-[650] rounded-full bg-entity-partner-a px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
            Bạn trai
          </div>
          <div className="pointer-events-none absolute right-3 top-3 z-[650] rounded-full bg-entity-partner-b px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
            Bạn gái
          </div>
          <CompareDivider wrapperRef={wrapperRef} percent={dividerPercent} onChange={setDividerPercent} />
        </>
      )}
      </MapContainer>
    </div>
  );
}
