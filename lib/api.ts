import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Partner, Perspective, Place } from "@/lib/types";
import { JourneyDraft } from "@/components/add-journey/journey-draft";
import { uploadImageToCloudinary } from "@/lib/cloudinary";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

interface FetchJsonOptions extends RequestInit {
  token?: string | null;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function fetchJson<T>(path: string, init?: FetchJsonOptions): Promise<T> {
  const { token, ...rest } = init ?? {};
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(rest.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { cache: "no-store", ...rest, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, body?.message ?? `Request failed: ${res.status}`);
  }
  // DELETE (and some PATCH) responses come back 204 No Content — calling
  // res.json() on an empty body throws, which silently turned every delete
  // mutation into a failure (no onSuccess/invalidate ever ran).
  if (res.status === 204) return undefined as T;
  return res.json();
}

export function writeErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 401) return "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.";
    if (err.status === 403) return "Bạn không phải chủ sở hữu chuyến đi này.";
    if (err.status === 404) return "Chuyến đi hoặc mục này không tồn tại.";
  }
  return err instanceof Error ? err.message : "Có lỗi xảy ra, vui lòng thử lại.";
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

export function usePublicPlaces(limit = 6, perspective?: Perspective) {
  // Deliberately sends no token — the backend treats an anonymous request as
  // a "browse" view and returns public places across all users, which is
  // what a community/discovery feed needs (a logged-in caller's token would
  // instead return only their own places).
  const params = new URLSearchParams({ page: "1", limit: String(limit) });
  if (perspective) params.set("perspective", perspective);
  return useQuery({
    queryKey: ["places", "public", limit, perspective],
    queryFn: () => fetchJson<PlacesPage>(`/places?${params.toString()}`),
  });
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

export function usePlace(id: string, token?: string | null) {
  return useQuery({
    queryKey: ["places", id, token],
    // Token is sent when available but not required — GET /places/:id stays
    // public for places with privacy "public"; private ones 404 for anyone
    // but the owner, so the owner's token must still be attached when present.
    queryFn: () => fetchJson<Place>(`/places/${id}`, { token }),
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
      privacy: draft.privacy,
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

export type PlacePatch = Partial<
  Pick<
    Place,
    | "name"
    | "lat"
    | "lng"
    | "region"
    | "visitedAt"
    | "perspective"
    | "privacy"
    | "notes"
    | "coverPhotoUrl"
    | "coverPhotoPosition"
  >
>;

function useInvalidatePlaces() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["places"] });
}

export function useUpdatePlace(token?: string | null) {
  const invalidate = useInvalidatePlaces();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: PlacePatch }) =>
      fetchJson<Place>(`/places/${id}`, { method: "PATCH", token, body: JSON.stringify(patch) }),
    onSuccess: invalidate,
  });
}

export function useAddChecklistItem(token?: string | null) {
  const invalidate = useInvalidatePlaces();
  return useMutation({
    mutationFn: ({ placeId, label }: { placeId: string; label: string }) =>
      fetchJson(`/places/${placeId}/checklist-items`, { method: "POST", token, body: JSON.stringify({ label }) }),
    onSuccess: invalidate,
  });
}

export function useToggleChecklistItem(token?: string | null) {
  const invalidate = useInvalidatePlaces();
  return useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) =>
      fetchJson(`/checklist-items/${id}`, { method: "PATCH", token, body: JSON.stringify({ done }) }),
    onSuccess: invalidate,
  });
}

export function useDeleteChecklistItem(token?: string | null) {
  const invalidate = useInvalidatePlaces();
  return useMutation({
    mutationFn: ({ id }: { id: string }) => fetchJson(`/checklist-items/${id}`, { method: "DELETE", token }),
    onSuccess: invalidate,
  });
}

export function useAddFoodItem(token?: string | null) {
  const invalidate = useInvalidatePlaces();
  return useMutation({
    mutationFn: ({ placeId, name }: { placeId: string; name: string }) =>
      fetchJson(`/places/${placeId}/food-items`, { method: "POST", token, body: JSON.stringify({ name }) }),
    onSuccess: invalidate,
  });
}

export function useDeleteFoodItem(token?: string | null) {
  const invalidate = useInvalidatePlaces();
  return useMutation({
    mutationFn: ({ id }: { id: string }) => fetchJson(`/food-items/${id}`, { method: "DELETE", token }),
    onSuccess: invalidate,
  });
}

export function useAddPhoto(token?: string | null) {
  const invalidate = useInvalidatePlaces();
  return useMutation({
    mutationFn: async ({ placeId, file }: { placeId: string; file: File }) => {
      const url = await uploadImageToCloudinary(file);
      return fetchJson(`/places/${placeId}/photos`, { method: "POST", token, body: JSON.stringify({ url }) });
    },
    onSuccess: invalidate,
  });
}

export function useUpdatePhotoCaption(token?: string | null) {
  const invalidate = useInvalidatePlaces();
  return useMutation({
    mutationFn: ({ id, caption }: { id: string; caption: string }) =>
      fetchJson(`/photos/${id}`, { method: "PATCH", token, body: JSON.stringify({ caption }) }),
    onSuccess: invalidate,
  });
}

export function useDeletePhoto(token?: string | null) {
  const invalidate = useInvalidatePlaces();
  return useMutation({
    mutationFn: ({ id }: { id: string }) => fetchJson(`/photos/${id}`, { method: "DELETE", token }),
    onSuccess: invalidate,
  });
}

export function usePartners(token?: string | null) {
  return useQuery({
    queryKey: ["partners", token],
    queryFn: () => fetchJson<Partner[]>("/users/me/partners", { token }),
    enabled: Boolean(token),
  });
}

export function useAddPartner(token?: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (partnerId: string) =>
      fetchJson<Partner>("/users/me/partners", { method: "POST", token, body: JSON.stringify({ partnerId }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["partners"] }),
  });
}

export function useRemovePartner(token?: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (partnerId: string) => fetchJson(`/users/me/partners/${partnerId}`, { method: "DELETE", token }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["partners"] }),
  });
}

interface UserSummary {
  id: string;
  name: string;
  username: string;
  photoUrl: string | null;
}

interface UsersPage {
  data: UserSummary[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export function useSearchUsers(search: string, token?: string | null) {
  const params = new URLSearchParams({ page: "1", limit: "10" });
  if (search.trim()) params.set("search", search.trim());
  return useQuery({
    queryKey: ["users", "search", search],
    queryFn: () => fetchJson<UsersPage>(`/users?${params.toString()}`, { token }),
    enabled: Boolean(token),
  });
}
