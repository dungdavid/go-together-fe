import Link from "next/link";
import Image from "next/image";
import { Heart, ImageOff, Images, Mars, Venus } from "lucide-react";
import { Place } from "@/lib/types";
import { checklistProgress, formatVisitedDate } from "@/lib/format";

const PERSPECTIVE_BADGE = {
  shared: { icon: Heart, label: "Cùng nhau" },
  partnerA: { icon: Mars, label: "Bạn trai" },
  partnerB: { icon: Venus, label: "Bạn gái" },
} as const;

export function PlaceGridCard({ place }: { place: Place }) {
  const { done, total } = checklistProgress(place);
  const { icon: PerspectiveIcon, label } = PERSPECTIVE_BADGE[place.perspective];
  // Real tags only: checklist experiences first, then dishes — no invented data.
  const tags = [...place.checklist.map((c) => c.label), ...place.foodList.map((f) => f.name)].slice(0, 2);

  return (
    <Link
      href={`/places/${place.id}`}
      className="group block overflow-hidden rounded-2xl bg-card shadow-sm transition-shadow duration-200 hover:shadow-lg"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
        {place.coverPhotoUrl ? (
          <Image
            src={place.coverPhotoUrl}
            alt={place.name}
            fill
            sizes="(max-width: 768px) 100vw, 384px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            style={{ objectPosition: place.coverPhotoPosition }}
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-1.5 text-muted-foreground">
            <ImageOff className="size-8" />
            <span className="text-sm">Chưa có ảnh bìa</span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-sm font-bold text-white backdrop-blur-sm">
          <PerspectiveIcon className="size-3.5" />
          {label}
        </span>
        {total > 0 && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-black/55 px-2.5 py-1 text-sm font-bold text-white backdrop-blur-sm">
            {done}/{total}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1.5 p-4">
        <p className="text-sm font-bold uppercase tracking-wide text-primary">{place.region}</p>
        <h3 className="font-heading text-lg font-bold leading-snug">{place.name}</h3>
        <p className="text-sm text-muted-foreground">Đã ghé {formatVisitedDate(place.visitedAt)}</p>
        {place.notes && <p className="line-clamp-2 text-sm italic text-muted-foreground">“{place.notes}”</p>}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {tags.map((tag) => (
              <span key={tag} className="rounded-md bg-muted px-2 py-0.5 text-sm text-muted-foreground">
                {tag}
              </span>
            ))}
          </div>
        )}
        <div className="flex items-center gap-1.5 pt-1 text-sm text-muted-foreground">
          <Images className="size-3.5" />
          {place.photos.length} ảnh
        </div>
      </div>
    </Link>
  );
}
