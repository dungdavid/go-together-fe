import type { Feature, Geometry, MultiPolygon, Polygon } from "geojson";
import { Perspective, Place } from "@/lib/types";

/**
 * Maps a place id to the exact "Name" property used in
 * public/geo/vn-provinces.geojson, since that dataset has no diacritics
 * and our Place.region is a free-text display string that doesn't match it.
 * Only covers a handful of seed-data places; real places are matched by
 * geometry instead (see findProvinceForPlace below).
 */
export const placeProvince: Record<string, string> = {
  "sa-pa": "Lao Cai",
  "ta-xua": "Son La",
  "hoi-an": "Quang Nam",
  "ha-long-bay": "Quang Ninh",
  "da-lat": "Lam Dong",
  "phu-quoc": "Kien Giang",
};

const perspectivePriority: Perspective[] = ["shared", "partnerA", "partnerB"];

function isPointInRing(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const crosses = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

function isPointInPolygon(lng: number, lat: number, rings: number[][][]): boolean {
  if (!isPointInRing(lng, lat, rings[0])) return false;
  for (let i = 1; i < rings.length; i++) {
    if (isPointInRing(lng, lat, rings[i])) return false;
  }
  return true;
}

function isPointInFeature(lng: number, lat: number, feature: Feature<Geometry>): boolean {
  if (feature.geometry.type === "Polygon") {
    return isPointInPolygon(lng, lat, (feature.geometry as Polygon).coordinates);
  }
  if (feature.geometry.type === "MultiPolygon") {
    return (feature.geometry as MultiPolygon).coordinates.some((rings) => isPointInPolygon(lng, lat, rings));
  }
  return false;
}

/** Flattens a Polygon/MultiPolygon geometry into its raw list of rings, for rendering (not point-in-polygon). */
export function ringsOfGeometry(geometry: Geometry): number[][][] {
  if (geometry.type === "Polygon") return (geometry as Polygon).coordinates;
  if (geometry.type === "MultiPolygon") return (geometry as MultiPolygon).coordinates.flat();
  return [];
}

function ringArea(ring: number[][]): number {
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}

function ringBounds(ring: number[][]): [[number, number], [number, number]] {
  let south = Infinity;
  let west = Infinity;
  let north = -Infinity;
  let east = -Infinity;
  for (const [lng, lat] of ring) {
    if (lat < south) south = lat;
    if (lat > north) north = lat;
    if (lng < west) west = lng;
    if (lng > east) east = lng;
  }
  return [
    [south, west],
    [north, east],
  ];
}

/** Strips Vietnamese diacritics and case so "Đà Nẵng" matches the GeoJSON's plain "Da Nang". */
export function normalizeProvinceQuery(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .trim();
}

/**
 * Bounds of the single largest ring (by true area, shoelace formula) across
 * one or more geometries. Some provinces (Da Nang, Khanh Hoa) bundle a tiny,
 * far-out disputed island group into the same multipolygon as the mainland,
 * or file it as its own separate same-named feature — either way, a naive
 * "whole feature" or "whole feature's bounding box" picks up that distant
 * island and produces an absurdly wide fly-to. Comparing ring-by-ring
 * (instead of feature-by-feature) reliably isolates just the mainland
 * landmass regardless of which feature it happens to live in.
 */
export function mainlandBoundsForGeometries(geometries: Geometry[]): [[number, number], [number, number]] | null {
  let bestRing: number[][] | null = null;
  let bestArea = -1;

  for (const geometry of geometries) {
    for (const ring of ringsOfGeometry(geometry)) {
      const area = ringArea(ring);
      if (area > bestArea) {
        bestArea = area;
        bestRing = ring;
      }
    }
  }

  return bestRing ? ringBounds(bestRing) : null;
}

/** Finds the province (by its GeoJSON "Name" property) whose polygon contains the place's coordinates. */
export function findProvinceForPlace(place: Place, provinces: GeoJSON.FeatureCollection): string | null {
  for (const feature of provinces.features as Feature<Geometry, { Name?: string }>[]) {
    if (isPointInFeature(place.lng, place.lat, feature)) {
      return feature.properties?.Name ?? null;
    }
  }
  return null;
}

/**
 * Builds a province-name -> perspective map by locating every place inside
 * the provinces GeoJSON geometrically (point-in-polygon on place.lat/lng),
 * rather than relying on a hand-maintained id-to-province table. A province
 * visited under more than one distinct perspective is treated as "shared".
 */
export function buildProvincePerspectiveMap(
  provinces: GeoJSON.FeatureCollection,
  places: Place[],
): Map<string, Perspective> {
  const perspectivesByProvince = new Map<string, Set<Perspective>>();

  for (const place of places) {
    const provinceName = findProvinceForPlace(place, provinces);
    if (!provinceName) continue;
    const set = perspectivesByProvince.get(provinceName) ?? new Set<Perspective>();
    set.add(place.perspective);
    perspectivesByProvince.set(provinceName, set);
  }

  const result = new Map<string, Perspective>();
  for (const [provinceName, perspectives] of perspectivesByProvince) {
    const perspective = perspectives.size > 1 ? "shared" : perspectivePriority.find((p) => perspectives.has(p));
    if (perspective) result.set(provinceName, perspective);
  }
  return result;
}

export interface ProvinceHeat {
  /** photos + checklist items + food items across every place in the province — the "Nhiệt độ" fill driver. */
  weight: number;
  photoCount: number;
  storyCount: number;
}

/**
 * Builds a province-name -> content-richness map for the "Nhiệt độ" map mode:
 * how many photos and stories (checklist + food items) were logged in each
 * province, rather than the binary visited/unvisited signal used elsewhere.
 */
export function buildProvinceHeatMap(provinces: GeoJSON.FeatureCollection, places: Place[]): Map<string, ProvinceHeat> {
  const result = new Map<string, ProvinceHeat>();

  for (const place of places) {
    const provinceName = findProvinceForPlace(place, provinces);
    if (!provinceName) continue;

    const photoCount = place.photos.length;
    const storyCount = place.checklist.length + place.foodList.length;
    const existing = result.get(provinceName) ?? { weight: 0, photoCount: 0, storyCount: 0 };
    result.set(provinceName, {
      weight: existing.weight + photoCount + storyCount,
      photoCount: existing.photoCount + photoCount,
      storyCount: existing.storyCount + storyCount,
    });
  }

  return result;
}
