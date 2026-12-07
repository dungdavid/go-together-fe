"use client";

import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { fetchDishImage } from "@/lib/dish-image";

// Looked-up images are keyed by dish name and never change, so cache them for
// the whole session instead of refetching Wikipedia on every dashboard mount.
function useDishImage(dishName: string, enabled: boolean) {
  return useQuery({
    queryKey: ["dish-image", dishName],
    queryFn: () => fetchDishImage(dishName),
    enabled: enabled && dishName.trim().length > 0,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });
}

export function DishAvatar({ name, photoUrl }: { name: string; photoUrl?: string | null }) {
  const { data: searchedUrl } = useDishImage(name, !photoUrl);
  const src = photoUrl ?? searchedUrl ?? null;

  if (!src) {
    return (
      <div className="flex size-12 items-center justify-center rounded-full border border-border bg-muted text-sm font-bold text-muted-foreground">
        {name.trim().slice(0, 1).toUpperCase()}
      </div>
    );
  }

  return (
    <div className="size-12 overflow-hidden rounded-full border border-border">
      <Image src={src} alt={name} width={48} height={48} className="size-full object-cover" unoptimized />
    </div>
  );
}
