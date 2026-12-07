"use client";

import { use, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Compass,
  Globe,
  Heart,
  ImageOff,
  Lock,
  Mars,
  MapPin,
  Pencil,
  Star,
  Ticket,
  UtensilsCrossed,
  Venus,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import PlaceMap from "@/components/map/place-map-loader";
import { BoardingPassModal } from "@/components/boarding-pass/boarding-pass-modal";
import { usePlace } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatVisitedDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const PERSPECTIVE_BADGE = {
  shared: { icon: Heart, label: "Cùng nhau" },
  partnerA: { icon: Mars, label: "Bạn trai" },
  partnerB: { icon: Venus, label: "Bạn gái" },
} as const;

// Highlights fields the backend doesn't provide yet (trip duration, an
// overall memorable-ness rating) so it reads as an obvious placeholder
// instead of a real value, per explicit request.
const demoText = "text-red-500 dark:text-red-400";

export default function PlaceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, token } = useAuth();
  const { data: place, isLoading } = usePlace(id, token);
  const [boardingPassOpen, setBoardingPassOpen] = useState(false);

  if (isLoading || !place) {
    return (
      <div className="px-4 py-6 md:px-8">
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const { icon: PerspectiveIcon, label: perspectiveLabel } = PERSPECTIVE_BADGE[place.perspective];
  const isOwner = Boolean(user && user.id === place.userId);

  return (
    <div className="pb-24 md:pb-10">
      <div className="flex items-center justify-between px-4 pt-6 md:px-8">
        <Link href="/places" className="flex items-center gap-1.5 text-sm font-bold text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" />
          Quay lại danh sách
        </Link>
        <div className="flex items-center gap-3">
          {isOwner && (
            <Link
              href={`/places/${id}/edit`}
              className="flex items-center gap-1.5 rounded-full bg-muted px-4 py-2 text-sm font-bold text-foreground transition-colors hover:bg-muted/70"
            >
              <Pencil className="size-4" />
              Chỉnh sửa
            </Link>
          )}
          <button
            type="button"
            onClick={() => setBoardingPassOpen(true)}
            className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition-all hover:brightness-110 active:scale-95"
          >
            <Ticket className="size-4" />
            Xuất Boarding Pass
          </button>
        </div>
      </div>

      <div className="relative mx-4 mt-4 aspect-[16/9] overflow-hidden rounded-3xl bg-muted shadow-md sm:aspect-[21/9] md:mx-8">
        {place.coverPhotoUrl ? (
          <Image
            src={place.coverPhotoUrl}
            alt={place.name}
            fill
            priority
            sizes="100vw"
            className="object-cover"
            style={{ objectPosition: place.coverPhotoPosition }}
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <ImageOff className="size-10" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/10" />

        <div className="absolute inset-x-4 top-4 flex flex-wrap items-start justify-between gap-2 sm:inset-x-6 sm:top-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-sm font-bold text-white backdrop-blur-sm">
              <PerspectiveIcon className="size-3.5" />
              {perspectiveLabel}
            </span>
            <span className={cn("inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-sm font-bold backdrop-blur-sm", demoText)}>
              <Clock className="size-3.5" />
              3 ngày 2 đêm
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-sm font-bold text-white backdrop-blur-sm">
              <CalendarDays className="size-3.5" />
              {formatVisitedDate(place.visitedAt)}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-sm font-bold text-white backdrop-blur-sm">
            {place.privacy === "public" ? <Globe className="size-3.5" /> : <Lock className="size-3.5" />}
            {place.privacy === "public" ? "Công khai" : "Chỉ hai đứa"}
          </span>
        </div>

        <div className="absolute inset-x-4 bottom-4 flex flex-col gap-1.5 sm:inset-x-6 sm:bottom-6">
          {place.region && (
            <span className="flex items-center gap-1.5 text-sm font-bold text-white/85">
              <MapPin className="size-3.5" />
              {place.region}
            </span>
          )}
          <h1 className="font-heading text-2xl font-bold text-white drop-shadow-sm">{place.name}</h1>
          <span className={cn("inline-flex w-fit items-center gap-1 rounded-full bg-black/55 px-3 py-1 text-sm font-bold backdrop-blur-sm", demoText)}>
            <Star className="size-3.5 fill-current" />
            Cực kỳ đáng nhớ
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 px-4 pt-6 md:px-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col overflow-hidden rounded-3xl bg-card shadow-sm">
          <div className="h-72 sm:h-80">
            <PlaceMap places={[place]} center={[place.lat, place.lng]} zoom={11} />
          </div>
          <div className="flex items-center justify-between px-4 py-3 text-sm text-muted-foreground">
            <span>{place.region}</span>
            <span>
              {place.lat.toFixed(4)}°, {place.lng.toFixed(4)}°
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {place.foodList.length > 0 && (
            <div className="flex flex-col gap-2.5 rounded-3xl bg-card p-4 shadow-sm">
              <span className="flex items-center gap-1.5 text-sm font-bold">
                <UtensilsCrossed className="size-4 text-primary" />
                Món ngon đã thử
              </span>
              <div className="flex flex-wrap gap-1.5">
                {place.foodList.map((food) => (
                  <span key={food.id} className="rounded-full bg-muted px-3 py-1.5 text-sm font-bold text-foreground">
                    {food.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {place.checklist.length > 0 && (
            <div className="flex flex-col gap-2.5 rounded-3xl bg-card p-4 shadow-sm">
              <span className="flex items-center gap-1.5 text-sm font-bold">
                <Compass className="size-4 text-primary" />
                Trải nghiệm đã làm
              </span>
              <div className="flex flex-wrap gap-1.5">
                {place.checklist.map((item) => (
                  <span
                    key={item.id}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-sm font-bold",
                      item.done ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {item.label}
                  </span>
                ))}
              </div>
            </div>
          )}

          {place.notes && (
            <div className="rounded-3xl bg-card p-4 shadow-sm">
              <p className="text-sm italic leading-relaxed text-muted-foreground">“{place.notes}”</p>
            </div>
          )}
        </div>
      </div>

      {place.photos.length > 0 && (
        <div className="px-4 pt-8 md:px-8">
          <h2 className="mb-4 font-heading text-lg font-bold">Khoảnh khắc hành trình ({place.photos.length} ảnh)</h2>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {place.photos.map((photo, i) => (
              <div
                key={photo.id}
                className={cn(
                  "flex flex-col gap-2 rounded-xl bg-card p-2.5 shadow-md transition-transform duration-200 hover:-translate-y-1 hover:rotate-0",
                  i % 2 === 0 ? "rotate-[-1.5deg]" : "rotate-[1.5deg]",
                )}
              >
                <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                  <Image src={photo.url} alt={photo.caption ?? place.name} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover" />
                </div>
                {photo.caption && <p className="px-1 pb-1 text-center text-sm italic text-muted-foreground">{photo.caption}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      <BoardingPassModal
        open={boardingPassOpen}
        onClose={() => setBoardingPassOpen(false)}
        passengerLabel={place.name}
        coverPhotoUrl={place.coverPhotoUrl}
      />
    </div>
  );
}
