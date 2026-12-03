import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Perspective, Place } from "@/lib/types";
import { JourneyDraft } from "@/components/add-journey/journey-draft";
import { uploadImageToCloudinary } from "@/lib/cloudinary";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

interface FetchJsonOptions extends RequestInit {
  token?: string | null;
}

export async function fetchJson<T>(path: string, init?: FetchJsonOptions): Promise<T> {
  const { token, ...rest } = init ?? {};
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(rest.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...rest, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message ?? `Request failed: ${res.status}`);
  }
  return res.json();
}

interface PlacesPage {
  data: Place[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const PLACES_PAGE_LIMIT = 100;

async function fetchAllPlaces(token: string): Promise<Place[]> {
  const first = await fetchJson<PlacesPage>(`/places?page=1&limit=${PLACES_PAGE_LIMIT}`, { token });
  const places = [...first.data];

  for (let page = 2; page <= first.meta.totalPages; page += 1) {
    const next = await fetchJson<PlacesPage>(`/places?page=${page}&limit=${PLACES_PAGE_LIMIT}`, { token });
    places.push(...next.data);
  }

  return places;
}

export function usePlaces(token?: string | null) {
  return useQuery({
    queryKey: ["places", token],
    queryFn: () => fetchAllPlaces(token as string),
    enabled: Boolean(token),
  });
}

export interface PlaceStats {
  perspective: Record<Perspective, number>;
  region: { region: string | null; count: number }[];
}

export function usePlaceStats(token?: string | null) {
  return useQuery({
    queryKey: ["places", "stats", token],
    queryFn: () => fetchJson<PlaceStats>("/places/stats", { token }),
    enabled: Boolean(token),
  });
}

export function usePlace(id: string) {
  return useQuery({
    queryKey: ["places", id],
    queryFn: () => fetchJson<Place>(`/places/${id}`),
    enabled: Boolean(id),
  });
}

interface CreatedJourneyResult {
  place: Place;
  checklistCreatedCount: number;
  foodCreatedCount: number;
}

async function submitJourney(draft: JourneyDraft, token: string): Promise<CreatedJourneyResult> {
  const uploadedPhotos = await Promise.all(
    draft.photos.map(async (photo) => ({
      url: await uploadImageToCloudinary(photo.file),
      isCover: photo.isCover,
    })),
  );

  const place = await fetchJson<Place>("/places", {
    method: "POST",
    token,
    body: JSON.stringify({
      name: draft.placeName,
      lat: draft.lat,
      lng: draft.lng,
      region: draft.province ?? undefined,
      visitedAt: draft.startDate || undefined,
      perspective: draft.perspective satisfies Perspective,
      notes: draft.story || undefined,
      coverPhotoUrl: uploadedPhotos.find((p) => p.isCover)?.url ?? uploadedPhotos[0]?.url,
    }),
  });

  let checklistCreatedCount = 0;
  let foodCreatedCount = 0;

  for (const item of draft.checklist) {
    if (!item.label.trim()) continue;

    if (item.kind === "food") {
      await fetchJson(`/places/${place.id}/food-items`, {
        method: "POST",
        token,
        body: JSON.stringify({ name: item.label }),
      });
      foodCreatedCount += 1;
      continue;
    }

    const created = await fetchJson<{ id: string }>(`/places/${place.id}/checklist-items`, {
      method: "POST",
      token,
      body: JSON.stringify({ label: item.label }),
    });
    checklistCreatedCount += 1;

    if (item.done) {
      await fetchJson(`/checklist-items/${created.id}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ done: true }),
      });
    }
  }

  for (const photo of uploadedPhotos) {
    await fetchJson(`/places/${place.id}/photos`, {
      method: "POST",
      token,
      body: JSON.stringify({ url: photo.url }),
    });
  }

  return { place, checklistCreatedCount, foodCreatedCount };
}

export function useCreateJourney(token?: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (draft: JourneyDraft) => submitJourney(draft, token as string),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["places"] });
    },
  });
}
