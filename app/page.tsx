"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Check,
  Cloud,
  CloudRain,
  CloudSun,
  Compass,
  Heart,
  ImageOff,
  Loader2,
  MapPin,
  MessageCircle,
  PartyPopper,
  PlaneTakeoff,
  Play,
  Route,
  Star,
  Sun,
  Ticket,
  TrendingUp,
  UtensilsCrossed,
} from "lucide-react";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import JourneyMap from "@/components/dashboard/journey-map-loader";
import { PerspectiveChip } from "@/components/dashboard/perspective-chip";
import { DishAvatar } from "@/components/dashboard/dish-avatar";
import { BoardingPassModal } from "@/components/boarding-pass/boarding-pass-modal";
import { LandingPage } from "@/components/landing/landing-page";
import { useAuth } from "@/lib/auth-context";
import { usePlaceStats, usePlaces } from "@/lib/api";
import { useLiveWeather, type WeatherCondition } from "@/lib/use-live-weather";
import type { MapViewMode, Perspective } from "@/lib/types";
import { checklistProgress, formatVisitedDate, monthGroupLabel } from "@/lib/format";
import {
  journeyStats,
  nextBadge,
  passportInfo,
  regionProgress,
  totalPhotosArchived,
} from "@/lib/dashboard-data";

const tileBase =
  "rounded-3xl p-6 bg-card relative overflow-hidden shadow-sm";

const sansFont = "font-[ui-sans-serif,system-ui,-apple-system,sans-serif]";

const weatherIcons: Record<WeatherCondition, typeof Sun> = {
  sunny: Sun,
  "partly-cloudy": CloudSun,
  cloudy: Cloud,
  rainy: CloudRain,
};

const ALL_PERSPECTIVES: Perspective[] = ["shared", "partnerA", "partnerB"];

export default function HomePage() {
  const { user, token, isAuthenticated, isLoading: authLoading } = useAuth();
  const { data: places, isLoading } = usePlaces(token);
  const { data: stats } = usePlaceStats(token);
  const { status: weatherStatus, weather: liveWeather, retry: retryWeather } = useLiveWeather(isAuthenticated);
  const [isBoardingPassOpen, setIsBoardingPassOpen] = useState(false);
  const [mapFilters, setMapFilters] = useState<Set<Perspective>>(new Set(ALL_PERSPECTIVES));
  const [mapMode, setMapMode] = useState<MapViewMode>("footprint");
  const [showRoute, setShowRoute] = useState(false);

  function toggleMapFilter(perspective: Perspective) {
    setMapFilters((prev) => {
      const next = new Set(prev);
      if (next.has(perspective)) next.delete(perspective);
      else next.add(perspective);
      return next;
    });
  }

  const placesByVisitedAtDesc = places
    ? [...places].sort((a, b) => ((a.visitedAt ?? "") < (b.visitedAt ?? "") ? 1 : -1))
    : [];
  const recentPlaces = placesByVisitedAtDesc.slice(0, 4);
  const latestTrip = placesByVisitedAtDesc[0];

  // Every dish the couple logged, newest trip first, so the tile shows what
  // they actually ate instead of a fixed highlight reel.
  const foodItems = placesByVisitedAtDesc.flatMap((place) => place.foodList ?? []);
  const placesWithFood = placesByVisitedAtDesc.filter((place) => (place.foodList ?? []).length > 0).length;
  const ratedDishes = foodItems.filter((dish) => typeof dish.rating === "number");
  const averageRating =
    ratedDishes.length > 0
      ? ratedDishes.reduce((sum, dish) => sum + (dish.rating ?? 0), 0) / ratedDishes.length
      : null;

  const mapPlaces = (places ?? []).filter((place) => mapFilters.has(place.perspective));

  // Single source of truth for the counts shown in the map legend, the coverage ring,
  // and every other "provinces visited" readout on this page: GET /places/stats.
  const coverageSplit = stats?.perspective ?? { shared: 0, partnerA: 0, partnerB: 0 };
  const provincesVisited = stats ? stats.region.filter((r) => r.region).length : journeyStats.provincesVisited;

  const coveragePercent = Math.round((provincesVisited / journeyStats.provincesTotal) * 100);
  const circumference = 2 * Math.PI * 42;
  const sharedLen = (coverageSplit.shared / journeyStats.provincesTotal) * circumference;
  const partnerALen = (coverageSplit.partnerA / journeyStats.provincesTotal) * circumference;
  const partnerBLen = (coverageSplit.partnerB / journeyStats.provincesTotal) * circumference;

  const tripProgress = latestTrip ? checklistProgress(latestTrip) : null;

  if (authLoading) return null;
  if (!isAuthenticated) return <LandingPage />;

  return (
    <div className="pb-24 md:pb-10">
      {/* HERO */}
      {/* <section className="px-4 pt-6 pb-6 md:px-8">
        <div className="flex flex-col gap-3 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-3">
            <div className="inline-flex w-fit items-center gap-2 rounded-full bg-secondary px-3 py-1">
              <span className="size-2 animate-pulse rounded-full bg-primary" />
              <span className="font-sans text-sm font-bold uppercase tracking-widest text-muted-foreground">
                Hành trình của
              </span>
            </div>
            <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-2xl">
              {journeyStats.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span>Từ {journeyStats.sinceYear}</span>
              <span className="text-border">/</span>
              <span>{journeyStats.destinationsCount} điểm đến</span>
              <span className="text-border">/</span>
              <span>{journeyStats.experiencesCount} trải nghiệm</span>
              <span className="text-border">/</span>
              <span className="font-bold text-foreground">{provincesVisited} tỉnh thành</span>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-secondary/70 p-2">
            <PerspectiveChip perspective="shared" />
            <PerspectiveChip perspective="partnerA" />
            <PerspectiveChip perspective="partnerB" />
          </div>
        </div>
      </section> */}

      {/* BENTO GRID */}
      <section className="pt-2 grid grid-cols-12 auto-rows-min gap-4 px-4 pb-10 md:gap-6 md:px-8">
        {/* 1. MAP TILE */}
        <div className={`${tileBase} col-span-12 flex h-[calc(100vh-9rem)] flex-col justify-between md:h-[calc(100vh-5.5rem)]`}>
          <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-baseline gap-3">
                <span className={`${sansFont} text-2xl font-bold tabular-nums tracking-tight`}>
                  {provincesVisited}
                  <span className="text-lg font-bold text-muted-foreground">/{journeyStats.provincesTotal}</span>
                </span>
                <span className={`${sansFont} inline-flex items-center gap-1 rounded-md bg-primary/10 px-2.5 py-0.5 text-sm font-bold uppercase tracking-wide text-primary-strong`}>
                  <TrendingUp className="size-3.5" />+{journeyStats.newThisYear} trong 2026
                </span>
              </div>
              <p className={`${sansFont} text-sm font-bold uppercase tracking-wider text-muted-foreground`}>
                Tỉnh thành Việt Nam đã lưu dấu
              </p>
            </div>

            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-secondary/70 p-1">
                  {(
                    [
                      ["footprint", "Dấu chân"],
                      ["compare", "So sánh"],
                      ["heat", "Nhiệt độ"],
                    ] as [MapViewMode, string][]
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setMapMode(value)}
                      className={`${sansFont} rounded-md px-3 py-1 text-sm font-bold transition-colors ${
                        mapMode === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowRoute((v) => !v)}
                  className={`${sansFont} flex items-center gap-1.5 rounded-lg p-1 px-3 py-1.5 text-sm font-bold transition-colors ${
                    showRoute ? "bg-primary text-primary-foreground" : "bg-secondary/70 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Route className="size-3.5" />
                  Tuyến hành trình
                </button>
              </div>

              {mapMode === "compare" && (
                <div className="flex items-center gap-2 rounded-2xl bg-secondary/70 px-3 py-2 text-sm text-muted-foreground">
                  <span className="size-2 rounded-full bg-entity-partner-a" />
                  Bạn trai
                  <span className="mx-1 text-border">↔</span>
                  Bạn gái
                  <span className="size-2 rounded-full bg-entity-partner-b" />
                </div>
              )}

              {mapMode === "heat" && (
                <div className="flex items-center gap-2 rounded-2xl bg-secondary/70 px-3 py-2 text-sm text-muted-foreground">
                  <span>Nhạt</span>
                  <span className="h-2 w-16 rounded-full bg-gradient-to-r from-primary/15 to-primary" />
                  <span>Đậm</span>
                  <span className="ml-1">· số ảnh &amp; câu chuyện mỗi tỉnh</span>
                </div>
              )}

              {mapMode === "footprint" && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl bg-secondary/70 px-3 py-2">
                  <LegendFilterRow
                    colorClass="bg-entity-shared"
                    label={`Cùng nhau (${coverageSplit.shared})`}
                    checked={mapFilters.has("shared")}
                    onToggle={() => toggleMapFilter("shared")}
                  />
                  <LegendFilterRow
                    colorClass="bg-entity-partner-a"
                    label={`Bạn trai (${coverageSplit.partnerA})`}
                    checked={mapFilters.has("partnerA")}
                    onToggle={() => toggleMapFilter("partnerA")}
                  />
                  <LegendFilterRow
                    colorClass="bg-entity-partner-b"
                    label={`Bạn gái (${coverageSplit.partnerB})`}
                    checked={mapFilters.has("partnerB")}
                    onToggle={() => toggleMapFilter("partnerB")}
                  />
                  <LegendRow colorClass="bg-muted-foreground/40" label={`Chưa đặt chân (${journeyStats.provincesTotal - provincesVisited})`} muted />
                </div>
              )}
            </div>
          </div>

          <div className="relative z-10 my-3 w-full flex-1 overflow-hidden rounded-2xl">
            <JourneyMap places={mapPlaces} mode={mapMode} showRoute={showRoute} />
          </div>

          {/* <div className="relative z-10 flex w-full flex-col items-stretch gap-3 rounded-2xl bg-secondary/70 p-3 sm:flex-row sm:items-center">
            <div className="flex w-full items-center gap-3 sm:w-auto">
              <button
                type="button"
                aria-label="Phát hoạt ảnh hành trình lũy kế"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground/10 text-foreground transition-colors hover:bg-foreground/20"
              >
                <Play className="size-4" />
              </button>
              <div className="flex flex-col">
                <span className={`${sansFont} text-sm font-bold`}>Hành trình lũy kế</span>
                <span className={`${sansFont} text-sm text-muted-foreground`}>Mốc hiện tại: Tháng 10/2026</span>
              </div>
            </div>
            <div className="flex w-full items-center justify-between gap-3 px-2 sm:w-7/12">
              {["2019", "2021", "2023", "2024", "2025"].map((year) => (
                <span key={year} className={`${sansFont} cursor-pointer text-sm text-muted-foreground hover:text-foreground`}>
                  {year}
                </span>
              ))}
              <div className={`${sansFont} flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-1 text-sm font-bold text-primary-foreground`}>
                <span className="size-1.5 animate-ping rounded-full bg-primary-foreground" />
                2026
              </div>
            </div>
          </div> */}
        </div>

        {/* 2. COVERAGE RING TILE */}
        {/* <div className={`${tileBase} col-span-12 sm:col-span-6 flex min-h-[240px] flex-col justify-between`}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Độ phủ Việt Nam</span>
            <Compass className="size-[18px] text-primary" />
          </div>
          <div className="relative my-2 flex items-center justify-center">
            <svg className="size-36 -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="var(--color-muted)" strokeWidth="11" />
              <circle
                cx="50" cy="50" r="42" fill="none"
                stroke="var(--color-entity-shared)" strokeWidth="11" strokeLinecap="round"
                strokeDasharray={`${sharedLen} ${circumference}`}
              />
              <circle
                cx="50" cy="50" r="42" fill="none"
                stroke="var(--color-entity-partner-a)" strokeWidth="11"
                strokeDasharray={`${partnerALen} ${circumference}`}
                strokeDashoffset={-sharedLen}
              />
              <circle
                cx="50" cy="50" r="42" fill="none"
                stroke="var(--color-entity-partner-b)" strokeWidth="11" strokeLinecap="round"
                strokeDasharray={`${partnerBLen} ${circumference}`}
                strokeDashoffset={-(sharedLen + partnerALen)}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-sans text-2xl font-bold tabular-nums tracking-tight">{coveragePercent}%</span>
              <span className="mt-1 text-sm uppercase tracking-wider text-muted-foreground">
                {provincesVisited}/{journeyStats.provincesTotal} Tỉnh
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2 text-sm">
            <LegendRow colorClass="bg-entity-shared" label={`Chung: ${coverageSplit.shared}`} />
            <LegendRow colorClass="bg-entity-partner-a" label={`Bạn trai: ${coverageSplit.partnerA}`} />
            <LegendRow colorClass="bg-entity-partner-b" label={`Bạn gái: ${coverageSplit.partnerB}`} />
          </div>
        </div> */}

        {/* 3. REGIONS TILE */}
        {/* <div className={`${tileBase} col-span-12 sm:col-span-6 flex min-h-[240px] flex-col justify-between`}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Tiến độ 3 miền</span>
            <Compass className="size-[18px] text-entity-partner-a" />
          </div>
          <div className="my-auto flex flex-col gap-3.5">
            {regionProgress.map((region) => {
              const percent = Math.round((region.visited / region.total) * 100);
              return (
                <div key={region.name} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-bold">{region.name}</span>
                    {region.total > 0 && region.visited > 0 ? (
                      <span className="text-muted-foreground">
                        {region.visited}/{region.total} tỉnh <span className="font-bold text-primary">({percent}%)</span>
                      </span>
                    ) : (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-sm text-muted-foreground">Chưa khám phá</span>
                    )}
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2 text-sm">
            <span className="text-muted-foreground">Kế hoạch mùa khô 2027</span>
            <a href="#" className="inline-flex items-center gap-1 font-bold text-primary hover:text-foreground">
              Lên lịch trình Miền Nam <ArrowRight className="size-3.5" />
            </a>
          </div>
        </div> */}

        {/* 4. LATEST TRIP TILE (chỉ hiển thị khi đã đăng nhập) */}
        {isAuthenticated && (
          <div className="relative col-span-12 flex min-h-[380px] flex-col justify-between overflow-hidden rounded-3xl p-6 shadow-md lg:col-span-4 lg:row-span-2">
            {latestTrip ? (
              <>
                {latestTrip.coverPhotoUrl && (
                  <Image
                    src={latestTrip.coverPhotoUrl}
                    alt={latestTrip.name}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 33vw"
                    className="-z-20 object-cover"
                  />
                )}
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/60 to-black/20" />

                <div className="relative z-10 flex items-center justify-between">
                  <PerspectiveChip perspective={latestTrip.perspective} className="bg-white/15 text-white" />
                  <span className="rounded-md border border-white/10 bg-black/40 px-3 py-1 text-sm uppercase tracking-wider text-white/90">
                    {monthGroupLabel(latestTrip.visitedAt)}
                  </span>
                </div>

                <div className="relative z-10 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-sm uppercase tracking-widest text-white/80">
                    <MapPin className="size-3.5" />
                    {latestTrip.region}
                  </div>
                  <h2 className="font-heading text-2xl font-bold text-white drop-shadow-md">{latestTrip.name}</h2>
                  <p className="line-clamp-2 text-sm text-white/80">{latestTrip.notes}</p>
                  <div className="flex items-center justify-between pt-3">
                    <div className="flex items-center gap-3 text-sm text-white/90">
                      <span className="flex items-center gap-1"><Heart className="size-3.5 fill-rose-400 text-rose-400" /> 31</span>
                      <span className="flex items-center gap-1"><Star className="size-3.5 fill-amber-400 text-amber-400" /> {tripProgress?.done ?? 6}</span>
                      <span className="flex items-center gap-1"><MessageCircle className="size-3.5 text-sky-400" /> 11</span>
                    </div>
                    <Link
                      href={`/places/${latestTrip.id}`}
                      className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-sm text-white backdrop-blur-md transition-colors hover:bg-white/25"
                    >
                      Chi tiết chặng <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                </div>
              </>
            ) : isLoading ? (
              <Skeleton className="absolute inset-0" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border text-center">
                <MapPin className="size-6 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Chưa có chuyến đi nào được ghi lại</p>
                <Link
                  href="/add"
                  className="inline-flex items-center gap-1 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition-all hover:brightness-110"
                >
                  Thêm chuyến đi đầu tiên <ArrowRight className="size-3.5" />
                </Link>
              </div>
            )}
          </div>
        )}

        {/* 5. FOOD TILE */}
        <div className={`${tileBase} col-span-12 sm:col-span-6 lg:col-span-4 flex min-h-[220px] flex-col justify-between`}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Ẩm thực đã thử</span>
            <UtensilsCrossed className="size-[18px] text-muted-foreground" />
          </div>
          <div className="my-1 flex items-baseline gap-2">
            <span className="font-sans text-2xl font-bold tabular-nums">
              {isLoading ? "—" : foodItems.length}
            </span>
            <span className="text-sm text-muted-foreground">món ngon bản địa đặc trưng</span>
          </div>

          {isLoading ? (
            <div className="flex items-center gap-3 py-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="flex shrink-0 flex-col items-center gap-1.5">
                  <Skeleton className="size-12 rounded-full" />
                  <Skeleton className="h-3 w-12" />
                </div>
              ))}
            </div>
          ) : foodItems.length > 0 ? (
            <>
              <div
                className="flex items-center gap-3 overflow-x-auto py-1"
                tabIndex={0}
                role="region"
                aria-label="Danh sách món ăn đã thử, cuộn ngang"
              >
                <TooltipProvider>
                  {foodItems.slice(0, 8).map((food) => (
                    <Tooltip key={food.id}>
                      <TooltipTrigger
                        render={
                          <div className="flex shrink-0 flex-col items-center gap-1.5">
                            <DishAvatar name={food.name} photoUrl={food.photoUrl} />
                            <span className="max-w-[64px] truncate text-center text-sm text-muted-foreground">
                              {food.name}
                            </span>
                          </div>
                        }
                      />
                      <TooltipContent>{food.name}</TooltipContent>
                    </Tooltip>
                  ))}
                </TooltipProvider>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/50 px-2.5 py-2 text-sm text-muted-foreground">
                <span>Ghi lại từ {placesWithFood} chuyến đi</span>
                {averageRating !== null && <span>{averageRating.toFixed(1)}/5 sao</span>}
              </div>
            </>
          ) : (
            <p className="rounded-lg bg-muted/50 px-2.5 py-3 text-sm text-muted-foreground">
              Chưa ghi lại món ăn nào. Thêm món khi tạo chuyến đi để lưu lại hương vị của chuyến đó.
            </p>
          )}
        </div>

        {/* 6. NEXT BADGE TILE (chỉ hiển thị khi đã đăng nhập) */}
        {isAuthenticated && (
          <div className={`${tileBase} col-span-12 sm:col-span-6 lg:col-span-4 flex min-h-[220px] flex-col justify-between`}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Huy hiệu tiếp theo</span>
              <Award className="size-[18px] text-primary" />
            </div>
            <div className="my-auto flex items-center gap-4">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary">
                <Award className="size-7 text-primary-foreground" />
              </div>
              <div className="flex w-full flex-col gap-1">
                <span className="text-base font-bold leading-tight">{nextBadge.name}</span>
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>Tiến độ</span>
                  <span className="font-bold text-primary">{nextBadge.current}/{nextBadge.total} ({Math.round((nextBadge.current / nextBadge.total) * 100)}%)</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(nextBadge.current / nextBadge.total) * 100}%` }} />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-secondary p-2 text-sm text-muted-foreground">
              <PartyPopper className="size-4 text-amber-500" />
              {nextBadge.hint}
            </div>
          </div>
        )}

        {/* 7. WEATHER TILE (chỉ hiển thị khi đã đăng nhập) */}
        {isAuthenticated && (
          <div className={`${tileBase} col-span-12 sm:col-span-6 lg:col-span-4 flex min-h-[220px] flex-col justify-between`}>
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Thời tiết tại vị trí của bạn</span>
                <span className="mt-0.5 text-sm font-bold">
                  {liveWeather?.locationLabel ?? (weatherStatus === "denied" || weatherStatus === "error" ? "Chưa xác định được vị trí" : "Đang xác định vị trí…")}
                </span>
              </div>
              <CloudSun className="size-5 text-muted-foreground" />
            </div>

            {(weatherStatus === "locating" || weatherStatus === "loading") && (
              <div className="flex flex-1 items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                {weatherStatus === "locating" ? "Đang lấy vị trí của bạn…" : "Đang tải thời tiết…"}
              </div>
            )}

            {(weatherStatus === "denied" || weatherStatus === "error") && (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 py-4 text-center">
                <p className="text-sm text-muted-foreground">
                  {weatherStatus === "denied"
                    ? "Cho phép truy cập vị trí để xem thời tiết nơi bạn đang ở"
                    : "Không lấy được dữ liệu thời tiết lúc này"}
                </p>
                <button
                  type="button"
                  onClick={retryWeather}
                  className="rounded-full bg-secondary px-3 py-1.5 text-sm font-bold text-foreground transition-colors hover:bg-secondary/70"
                >
                  Thử lại
                </button>
              </div>
            )}

            {weatherStatus === "ready" && liveWeather && (
              <>
                <div className="my-2 flex items-baseline justify-between">
                  <div>
                    <span className="font-sans text-2xl font-bold tabular-nums">
                      {liveWeather.tempC}°<span className="text-lg font-normal text-muted-foreground">C</span>
                    </span>
                    <span className="block text-sm text-muted-foreground">{liveWeather.conditionLabel}</span>
                  </div>
                </div>
                <div className="grid grid-cols-5 gap-1.5 pt-2 text-center">
                  {liveWeather.days.map((day) => {
                    const Icon = weatherIcons[day.condition];
                    return (
                      <div
                        key={day.label}
                        className={`flex flex-col items-center gap-1 rounded-lg p-1 ${day.isHighlighted ? "bg-secondary ring-1 ring-primary/30" : "bg-secondary/50"}`}
                      >
                        <span className={`text-sm ${day.isHighlighted ? "font-bold text-primary" : "text-muted-foreground"}`}>{day.label}</span>
                        <Icon className="size-[15px] text-amber-500" />
                        <span className={`text-sm ${day.isHighlighted ? "font-bold" : ""}`}>{day.tempC}°</span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* 8. RECENT PLACES TILE + 9. PASSPORT TILE (chỉ hiển thị khi đã đăng nhập) */}
        {isAuthenticated && (
          <>
            <div className={`${tileBase} col-span-12 lg:col-span-8 flex min-h-[300px] flex-col justify-between`}>
              <div className="flex items-center justify-between pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Địa điểm gần đây</span>
                  <span className="size-1.5 rounded-full bg-primary" />
                </div>
                <Link href="/places" className="flex items-center gap-1 text-sm font-bold text-primary hover:text-foreground">
                  Xem tất cả {journeyStats.destinationsCount} trạm dừng <ArrowRight className="size-[15px]" />
                </Link>
              </div>

              <div className="my-1 flex flex-col gap-1">
                {isLoading
                  ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="my-1 h-14 w-full" />)
                  : recentPlaces.map((place) => {
                      const progress = checklistProgress(place);
                      return (
                        <Link
                          key={place.id}
                          href={`/places/${place.id}`}
                          className="flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-secondary/70"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
                              {place.coverPhotoUrl ? (
                                <Image src={place.coverPhotoUrl} alt={place.name} width={40} height={40} className="size-full object-cover" />
                              ) : (
                                <ImageOff className="size-4 text-muted-foreground" />
                              )}
                            </div>
                            <div className="flex min-w-0 flex-col">
                              <span className="truncate text-sm font-bold">{place.name}</span>
                              <span className="text-sm text-muted-foreground">{place.region}</span>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-3">
                            <span className="hidden w-[116px] shrink-0 sm:block">
                              <PerspectiveChip perspective={place.perspective} className="whitespace-nowrap" />
                            </span>
                            <span className="w-16 shrink-0 text-right text-sm tabular-nums text-muted-foreground">
                              {progress.done}/{progress.total} điểm
                            </span>
                            <span className="w-24 shrink-0 text-right text-sm tabular-nums text-muted-foreground/70">
                              {formatVisitedDate(place.visitedAt)}
                            </span>
                          </div>
                        </Link>
                      );
                    })}
              </div>

              <div className="flex items-center justify-between pt-2 text-sm text-muted-foreground">
                <span>Tổng cộng {journeyStats.experiencesCount} câu chuyện và {totalPhotosArchived.toLocaleString("vi-VN")} bức ảnh đã ghi lại</span>
                <span>Đồng bộ đám mây</span>
              </div>
            </div>

            <div className={`${tileBase} col-span-12 lg:col-span-4 flex min-h-[300px] flex-col justify-between`}>
              <div className="relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-border bg-muted/50 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm uppercase tracking-widest text-muted-foreground">Travel Passport // Expedition VN</span>
                  <PlaneTakeoff className="size-4 text-primary" />
                </div>
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="block text-base font-bold">VN · {provincesVisited} PROVINCES</span>
                    <span className="text-sm text-muted-foreground">{passportInfo.passengerLabel}</span>
                  </div>
                  <div className="flex size-12 shrink-0 -rotate-12 items-center justify-center rounded-full border border-dashed border-destructive/60 bg-destructive/10 p-1 text-center text-sm font-bold leading-none text-destructive">
                    {passportInfo.sealLabel}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-[2px] opacity-70">
                    {[2, 1, 3, 1, 4, 2, 1, 3, 1, 2, 1, 3, 2].map((w, i) => (
                      <span key={i} className="h-6 bg-foreground" style={{ width: `${w}px` }} />
                    ))}
                  </div>
                  <span className="font-mono text-sm text-muted-foreground">{passportInfo.code}</span>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-2">
                <p className="text-sm text-muted-foreground">
                  Tạo tấm thẻ Boarding Pass kỷ niệm để chia sẻ trực tiếp lên Instagram Story hoặc in album ảnh cặp đôi.
                </p>
                <button
                  type="button"
                  onClick={() => setIsBoardingPassOpen(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition-all hover:brightness-110 active:scale-[0.99]"
                >
                  <Ticket className="size-[18px]" />
                  Xuất Boarding Pass &amp; Story
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <footer className="flex flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row md:px-8">
        <span>Go Together · Made with ♥ by {journeyStats.title}</span>
        <span className="flex items-center gap-2">
          <span className="size-2 animate-pulse rounded-full bg-primary" />
          Đồng bộ thời gian thực
        </span>
      </footer>

      <BoardingPassModal
        open={isBoardingPassOpen}
        onClose={() => setIsBoardingPassOpen(false)}
        passengerLabel={user?.displayName}
        coverPhotoUrl={latestTrip?.coverPhotoUrl}
      />
    </div>
  );
}

function LegendRow({ colorClass, label, muted }: { colorClass: string; label: string; muted?: boolean }) {
  return (
    <div className={`${sansFont} flex items-center gap-1.5 text-sm ${muted ? "text-muted-foreground/60" : ""}`}>
      <span className={`size-2 rounded-full ${colorClass}`} />
      <span>{label}</span>
    </div>
  );
}

function LegendFilterRow({
  colorClass,
  label,
  checked,
  onToggle,
}: {
  colorClass: string;
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onToggle}
      className={`${sansFont} flex items-center gap-1.5 rounded-md px-1 py-0.5 text-sm transition-colors hover:bg-background/60 ${checked ? "" : "text-muted-foreground/50"}`}
    >
      <span
        className={`flex size-3.5 shrink-0 items-center justify-center rounded-[4px] border ${
          checked ? `${colorClass} border-transparent` : "border-muted-foreground/40"
        }`}
      >
        {checked && <Check className="size-2.5 text-white" strokeWidth={3} />}
      </span>
      <span>{label}</span>
    </button>
  );
}
