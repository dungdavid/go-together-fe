import Link from "next/link";
import Image from "next/image";
import { Heart, ImageOff, Mars, Venus } from "lucide-react";
import { Place } from "@/lib/types";
import { checklistProgress } from "@/lib/format";

const PERSPECTIVE_BADGE = {
  shared: { icon: Heart, className: "bg-entity-shared" },
  partnerA: { icon: Mars, className: "bg-entity-partner-a" },
  partnerB: { icon: Venus, className: "bg-entity-partner-b" },
} as const;

export function PlaceTimelineEntry({ place }: { place: Place }) {
  const { done, total } = checklistProgress(place);
  const { icon: PerspectiveIcon, className: perspectiveClass } = PERSPECTIVE_BADGE[place.perspective];

  return (
    <Link
      href={`/places/${place.id}`}
      className="group flex items-center gap-3.5 rounded-2xl p-2.5 transition-colors hover:bg-muted/60 active:scale-[0.99]"
    >
      <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
        {place.coverPhotoUrl ? (
          <Image
            src={place.coverPhotoUrl}
            alt={place.name}
            fill
            sizes="80px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            style={{ objectPosition: place.coverPhotoPosition }}
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <ImageOff className="size-5" />
          </div>
        )}
        <span className={`absolute bottom-1 left-1 flex size-5 items-center justify-center rounded text-white ${perspectiveClass}`}>
          <PerspectiveIcon className="size-3" />
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h3 className="truncate font-bold leading-snug">{place.name}</h3>
        <p className="truncate text-sm text-muted-foreground">{place.region}</p>
        {place.notes ? (
          <p className="line-clamp-1 text-sm text-muted-foreground italic">{place.notes}</p>
        ) : (
          total > 0 && (
            <p className="text-sm text-muted-foreground">{done}/{total} trải nghiệm</p>
          )
        )}
      </div>
    </Link>
  );
}
