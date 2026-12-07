"use client";

import { useMemo, useState } from "react";
import { Globe2, Sparkles } from "lucide-react";
import { PlaceGridCard } from "@/components/places/place-grid-card";
import { usePublicPlaces } from "@/lib/api";
import { provinces, regionLabels, ProvinceRegion } from "@/lib/vietnam-provinces";
import { cn } from "@/lib/utils";

const REGION_FILTERS: ProvinceRegion[] = ["bac", "trung", "nam"];

function provinceMacroRegion(regionField?: string): ProvinceRegion | null {
  if (!regionField) return null;
  const provinceName = regionField.split("·")[0].trim();
  return provinces.find((p) => p.name === provinceName)?.region ?? null;
}

export function CommunityJourneysSection() {
  const { data, isLoading } = usePublicPlaces(6);
  const [regionFilter, setRegionFilter] = useState<ProvinceRegion | "all">("all");

  const places = data?.data ?? [];
  const filteredPlaces = useMemo(
    () => (data?.data ?? []).filter((place) => regionFilter === "all" || provinceMacroRegion(place.region) === regionFilter),
    [data, regionFilter],
  );

  return (
    <section className="px-4 py-16 md:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <span className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-widest text-primary">
            <Globe2 className="size-3.5" />
            Khám phá hành trình công khai
          </span>
          <h2 className="font-heading text-2xl font-bold leading-snug tracking-tight sm:text-2xl">
            Hành trình từ cộng đồng
          </h2>
        </div>

        {places.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <FilterChip label="Tất cả" active={regionFilter === "all"} onClick={() => setRegionFilter("all")} />
            {REGION_FILTERS.map((region) => (
              <FilterChip
                key={region}
                label={regionLabels[region]}
                active={regionFilter === region}
                onClick={() => setRegionFilter(region)}
              />
            ))}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-72 w-full animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : filteredPlaces.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPlaces.map((place) => (
            <PlaceGridCard key={place.id} place={place} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-muted/40 px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Sparkles className="size-6" />
          </div>
          <div className="flex flex-col gap-1">
            <p className="font-bold">
              {places.length > 0 ? "Chưa có hành trình nào ở vùng miền này" : "Chưa có hành trình công khai nào"}
            </p>
            <p className="text-sm text-muted-foreground">
              Hãy là người đầu tiên chia sẻ một chuyến đi công khai với cộng đồng.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

function FilterChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full px-3 py-1.5 text-sm font-bold transition-all active:scale-95",
        active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
}
