"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CompassIcon, LayoutGrid, History, MapPinPlus, Plus, Search, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PlaceGridCard } from "@/components/places/place-grid-card";
import { PlaceTimelineEntry } from "@/components/places/place-timeline-entry";
import { perspectiveConfig } from "@/components/dashboard/perspective-chip";
import { Select } from "@/components/ui/select";
import { usePlaces } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Perspective, Place } from "@/lib/types";
import { monthGroupKey, monthGroupLabel } from "@/lib/format";
import { provinces, regionLabels, ProvinceRegion } from "@/lib/vietnam-provinces";
import { cn } from "@/lib/utils";

const PERSPECTIVE_FILTERS: Perspective[] = ["shared", "partnerA", "partnerB"];
const REGION_FILTERS: ProvinceRegion[] = ["bac", "trung", "nam"];
const PROVINCES_TOTAL = provinces.length;

function provinceMacroRegion(regionField?: string): ProvinceRegion | null {
  if (!regionField) return null;
  const provinceName = regionField.split("·")[0].trim();
  return provinces.find((p) => p.name === provinceName)?.region ?? null;
}

export default function PlacesPage() {
  const { token } = useAuth();
  const { data: places, isLoading } = usePlaces(token);
  const [query, setQuery] = useState("");
  const [perspectiveFilter, setPerspectiveFilter] = useState<Perspective | "all">("all");
  const [regionFilter, setRegionFilter] = useState<ProvinceRegion | "all">("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [viewMode, setViewMode] = useState<"grid" | "timeline">("grid");

  const sortedPlaces = useMemo(() => {
    const sign = sortOrder === "newest" ? -1 : 1;
    return [...(places ?? [])].sort((a, b) => {
      if (!a.visitedAt) return 1;
      if (!b.visitedAt) return -1;
      return a.visitedAt < b.visitedAt ? sign : a.visitedAt > b.visitedAt ? -sign : 0;
    });
  }, [places, sortOrder]);

  const regionAndQueryMatches = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return sortedPlaces.filter((place) => {
      const matchesRegion = regionFilter === "all" || provinceMacroRegion(place.region) === regionFilter;
      const matchesQuery =
        !normalizedQuery ||
        place.name.toLowerCase().includes(normalizedQuery) ||
        place.region?.toLowerCase().includes(normalizedQuery);
      return matchesRegion && matchesQuery;
    });
  }, [sortedPlaces, query, regionFilter]);

  const filteredPlaces = useMemo(
    () => regionAndQueryMatches.filter((place) => perspectiveFilter === "all" || place.perspective === perspectiveFilter),
    [regionAndQueryMatches, perspectiveFilter],
  );

  const hasAnyPlace = (places?.length ?? 0) > 0;
  const hasFilteredPlace = filteredPlaces.length > 0;

  const monthGroups = useMemo(() => {
    const map = new Map<string, { label: string; places: Place[] }>();
    for (const place of filteredPlaces) {
      const key = monthGroupKey(place.visitedAt);
      if (!map.has(key)) map.set(key, { label: monthGroupLabel(place.visitedAt), places: [] });
      map.get(key)!.places.push(place);
    }
    return [...map.values()];
  }, [filteredPlaces]);

  const provincesVisited = useMemo(() => {
    const names = new Set((places ?? []).map((p) => p.region?.split("·")[0].trim()).filter(Boolean));
    return names.size;
  }, [places]);
  const totalPhotos = useMemo(() => (places ?? []).reduce((sum, p) => sum + p.photos.length, 0), [places]);

  return (
    <div className="pb-24 md:pb-10">
      <div className="relative overflow-hidden bg-gradient-to-br from-primary/15 via-transparent to-transparent px-4 pb-6 pt-8 md:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-bold uppercase tracking-widest text-primary">
              {places?.length ?? 0} chuyến đi đã lưu
            </span>
            <h1 className="font-heading text-2xl font-bold tracking-tight">Danh sách chuyến đi</h1>
            <p className="text-sm text-muted-foreground">Lưu giữ từng toạ độ, món ngon và những khoảnh khắc hai đứa đã đi qua.</p>
          </div>

          <div className="flex items-center gap-5 sm:gap-8">
            <HeaderStat value={places?.length ?? 0} label="Chuyến đi" />
            <HeaderStat value={`${provincesVisited}/${PROVINCES_TOTAL}`} label="Tỉnh thành" highlight />
            <HeaderStat value={totalPhotos} label="Khoảnh khắc" />
          </div>
        </div>
      </div>

      {hasAnyPlace && (
        <div className="flex flex-col gap-3 px-4 pt-4 md:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-2 rounded-xl bg-muted px-3.5 py-2.5">
              <Search className="size-[18px] shrink-0 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo tên hoặc tỉnh thành..."
                className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} aria-label="Xoá tìm kiếm" className="shrink-0 text-muted-foreground hover:text-foreground">
                  <X className="size-4" />
                </button>
              )}
            </div>

            <Select
              className="w-44 shrink-0"
              value={regionFilter}
              onValueChange={(v) => setRegionFilter(v as ProvinceRegion | "all")}
              options={[
                { value: "all", label: "Tất cả vùng miền" },
                ...REGION_FILTERS.map((region) => ({ value: region, label: regionLabels[region] })),
              ]}
            />

            <Select
              className="w-36 shrink-0"
              value={sortOrder}
              onValueChange={(v) => setSortOrder(v as "newest" | "oldest")}
              options={[
                { value: "newest", label: "Mới nhất" },
                { value: "oldest", label: "Cũ nhất" },
              ]}
            />

            <div className="flex shrink-0 items-center gap-1.5">
              <ViewToggleButton icon={LayoutGrid} label="Lưới" active={viewMode === "grid"} onClick={() => setViewMode("grid")} />
              <ViewToggleButton icon={History} label="Dòng thời gian" active={viewMode === "timeline"} onClick={() => setViewMode("timeline")} />
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            <FilterChip
              label={`Tất cả (${regionAndQueryMatches.length})`}
              active={perspectiveFilter === "all"}
              onClick={() => setPerspectiveFilter("all")}
            />
            {PERSPECTIVE_FILTERS.map((perspective) => {
              const { label, dotClass } = perspectiveConfig(perspective);
              const count = regionAndQueryMatches.filter((p) => p.perspective === perspective).length;
              return (
                <FilterChip
                  key={perspective}
                  label={`${label} (${count})`}
                  dotClass={dotClass}
                  active={perspectiveFilter === perspective}
                  onClick={() => setPerspectiveFilter(perspective)}
                />
              );
            })}
          </div>
        </div>
      )}

      <section className="px-4 py-4 md:px-8">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-72 w-full rounded-lg" />
            ))}
          </div>
        ) : !hasAnyPlace ? (
          <EmptyState
            icon={MapPinPlus}
            title="Chưa có địa điểm nào"
            description="Thêm địa điểm đầu tiên để bắt đầu nhật ký hành trình của hai bạn."
            action={
              <Link href="/add" className={buttonVariants()}>
                <Plus className="size-4" />
                Thêm địa điểm đầu tiên
              </Link>
            }
          />
        ) : !hasFilteredPlace ? (
          <EmptyState
            icon={CompassIcon}
            title="Không tìm thấy địa điểm nào"
            description="Thử đổi từ khoá tìm kiếm hoặc chọn lại bộ lọc."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setPerspectiveFilter("all");
                  setRegionFilter("all");
                }}
                className="text-sm font-bold text-primary hover:text-foreground"
              >
                Xoá bộ lọc
              </button>
            }
          />
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPlaces.map((place, i) => (
              <div
                key={place.id}
                className="animate-in fade-in slide-in-from-bottom-2 fill-mode-backwards"
                style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
              >
                <PlaceGridCard place={place} />
              </div>
            ))}
          </div>
        ) : (
          <div className="relative flex flex-col gap-8 pl-6 before:absolute before:bottom-1 before:left-[11px] before:top-1 before:w-px before:bg-border">
            {monthGroups.map((group, groupIndex) => (
              <div
                key={group.label}
                className="relative animate-in fade-in slide-in-from-bottom-2 fill-mode-backwards"
                style={{ animationDelay: `${Math.min(groupIndex, 6) * 60}ms` }}
              >
                <span className="absolute -left-[18px] top-1 size-2.5 rounded-full bg-primary ring-4 ring-background" />
                <div className="mb-2 flex flex-col gap-0.5">
                  <h2 className="text-lg font-bold">{group.label}</h2>
                  <p className="text-sm text-muted-foreground">{monthNarrative(group.places)}</p>
                </div>
                <div className="flex flex-col gap-1">
                  {group.places.map((place) => (
                    <PlaceTimelineEntry key={place.id} place={place} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function monthNarrative(places: Place[]): string {
  const sharedCount = places.filter((p) => p.perspective === "shared").length;
  if (places.length === 1) {
    return sharedCount > 0 ? "1 chuyến đi cùng nhau." : "1 địa điểm mới được ghi lại.";
  }
  if (sharedCount > 0) {
    return `${places.length} địa điểm, trong đó có ${sharedCount} chuyến cùng nhau.`;
  }
  return `${places.length} địa điểm mới được ghi lại.`;
}

function HeaderStat({ value, label, highlight }: { value: string | number; label: string; highlight?: boolean }) {
  return (
    <div className="flex flex-col">
      <span className={cn("font-heading text-2xl font-bold tabular-nums", highlight && "text-primary")}>{value}</span>
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}

function ViewToggleButton({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "flex items-center gap-1.5 rounded-full px-3 py-2.5 text-sm font-bold transition-all active:scale-95",
        active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="size-4" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function FilterChip({
  label,
  dotClass,
  active,
  onClick,
}: {
  label: string;
  dotClass?: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold transition-all active:scale-95",
        active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground",
      )}
    >
      {dotClass && <span className={cn("size-1.5 rounded-full", active ? "bg-white" : dotClass)} />}
      {label}
    </button>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <div className="col-span-full flex flex-col items-center gap-3 rounded-2xl bg-muted/40 px-6 py-16 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Icon className="size-6" />
      </div>
      <div className="flex flex-col gap-1">
        <p className="font-bold">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}
