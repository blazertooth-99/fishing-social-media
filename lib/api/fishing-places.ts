// lib/api/fishing-places.ts
// Commercial Fishing Places API client.
// Verified against .agentv1/documentation/FRONTEND_API_GUIDE.md §15.

import { apiFetch } from "./client";

export interface ApiFishingPlace {
  id: string;
  name: string;
  description?: string | null;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  coordinates?: { lat?: number | null; lng?: number | null } | null;
  phone?: string | null;
  website_url?: string | null;
  whatsapp_url?: string | null;
  facilities?: string[];
  opening_hours?: Record<string, string> | null;
  distance_meters?: number | null;
  average_rating?: number | null;
  review_count?: number | null;
  [key: string]: unknown;
}

export function resolvePlaceCoordinates(place: ApiFishingPlace): {
  lat: number | null;
  lng: number | null;
} {
  const lat =
    typeof place.lat === "number"
      ? place.lat
      : typeof place.coordinates?.lat === "number"
        ? place.coordinates.lat
        : null;
  const lng =
    typeof place.lng === "number"
      ? place.lng
      : typeof place.coordinates?.lng === "number"
        ? place.coordinates.lng
        : null;
  return { lat, lng };
}

export interface CreateFishingPlaceRequest {
  name: string;
  description?: string | null;
  lat: number;
  lng: number;
  address?: string | null;
  phone?: string | null;
  website_url?: string | null;
  whatsapp_url?: string | null;
  facilities?: string[];
  opening_hours?: Record<string, string>;
}

export interface CreatePlaceReviewRequest {
  rating: number;
  content?: string | null;
}

export interface ApiPlaceReview {
  id: string;
  place_id?: string | null;
  author_id?: string | null;
  author_username?: string | null;
  author_display_name?: string | null;
  rating: number;
  content?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
}

interface SingleEnvelope<T> {
  data: T;
}

interface CollectionEnvelope<T> {
  data: T[];
}

export async function createFishingPlace(
  payload: CreateFishingPlaceRequest,
): Promise<ApiFishingPlace> {
  const res = await apiFetch<SingleEnvelope<ApiFishingPlace>>(
    "/locations/places",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  return res.data;
}

export async function queryPlacesBounds(opts: {
  bbox?: [number, number, number, number];
  lat?: number;
  lng?: number;
  radius?: number;
  limit?: number;
}): Promise<ApiFishingPlace[]> {
  const params = new URLSearchParams();
  if (opts.bbox) {
    params.set("bbox", opts.bbox.join(","));
  } else if (opts.lat !== undefined && opts.lng !== undefined) {
    params.set("lat", String(opts.lat));
    params.set("lng", String(opts.lng));
    if (opts.radius !== undefined) params.set("radius", String(opts.radius));
  }
  if (opts.limit !== undefined) params.set("limit", String(opts.limit));

  const query = params.toString();
  const res = await apiFetch<
    CollectionEnvelope<ApiFishingPlace> | ApiFishingPlace[]
  >(`/locations/places/bounds${query ? `?${query}` : ""}`, {
    method: "GET",
  });
  if (Array.isArray(res)) return res;
  return res.data ?? [];
}

export async function submitPlaceReview(
  placeId: string,
  payload: CreatePlaceReviewRequest,
): Promise<ApiPlaceReview> {
  const res = await apiFetch<SingleEnvelope<ApiPlaceReview>>(
    `/locations/places/${encodeURIComponent(placeId)}/reviews`,
    {
      method: "POST",
      body: JSON.stringify({
        rating: payload.rating,
        ...(payload.content?.trim() ? { content: payload.content.trim() } : {}),
      }),
    },
  );
  return res.data;
}
