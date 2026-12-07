export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface FoodItem {
  id: string;
  name: string;
  notes?: string;
  rating?: number;
  photoUrl?: string;
}

export interface Photo {
  id: string;
  url: string;
  caption?: string;
}

export type Perspective = "shared" | "partnerA" | "partnerB";

export type Privacy = "public" | "private";

export type MapViewMode = "footprint" | "compare" | "heat";

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  photoUrl?: string | null;
  dateOfBirth?: string | null;
}

export interface Partner {
  id: string;
  username: string;
  displayName: string;
  photoUrl: string | null;
}

export interface Place {
  id: string;
  userId: string;
  name: string;
  lat: number;
  lng: number;
  region?: string;
  visitedAt?: string;
  coverPhotoUrl?: string;
  /** CSS object-position value (e.g. "50% 20%"); undefined means centered. */
  coverPhotoPosition?: string;
  notes?: string;
  perspective: Perspective;
  privacy: Privacy;
  checklist: ChecklistItem[];
  foodList: FoodItem[];
  photos: Photo[];
}
