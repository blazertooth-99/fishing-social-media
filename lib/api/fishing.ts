// lib/api/fishing.ts
// Fishing Logbook API client: Trips, Trip Members, Catches, Gear, History/Stats, Species Taxonomy.
// Verified against .agentv1/documentation/FRONTEND_API_GUIDE.md §15.

import { apiFetch } from "./client";

export type TripPrivacy = "PUBLIC" | "FOLLOWERS_ONLY" | "PRIVATE";
export type GearType = "ROD" | "REEL" | "LINE" | "LURE" | "HOOK" | "TACKLE_BOX" | "OTHER" | string;

export interface ApiTripMember {
  user_id: string;
  username?: string;
  display_name?: string;
  avatar_media_id?: string | null;
  joined_at?: string | null;
  [key: string]: unknown;
}

export interface ApiCatch {
  id: string;
  angler_id: string;
  angler_username?: string | null;
  trip_id?: string | null;
  species_id?: string | null;
  species_common_name?: string | null;
  media_id?: string | null;
  gear_id?: string | null;
  gear_name?: string | null;
  weight_kg?: number | null;
  length_cm?: number | null;
  bait_or_lure?: string | null;
  caught_at: string;
  notes?: string | null;
  [key: string]: unknown;
}

export interface ApiTripDetail {
  id: string;
  owner_id: string;
  owner_username?: string | null;
  owner_display_name?: string | null;
  spot_id?: string | null;
  title: string;
  started_at: string;
  ended_at?: string | null;
  privacy: TripPrivacy | string;
  weather_notes?: string | null;
  water_temp_c?: number | null;
  created_at?: string | null;
  members?: ApiTripMember[];
  catches?: ApiCatch[];
  [key: string]: unknown;
}

export interface CreateTripRequest {
  title: string;
  started_at: string;
  ended_at?: string | null;
  privacy?: TripPrivacy;
  spot_id?: string | null;
  weather_notes?: string | null;
  water_temp_c?: number | null;
}

export interface UpdateTripRequest {
  title?: string;
  started_at?: string;
  ended_at?: string | null;
  privacy?: TripPrivacy;
  spot_id?: string | null;
  weather_notes?: string | null;
  water_temp_c?: number | null;
}

export interface CreateCatchRequest {
  trip_id?: string | null;
  species_id?: string | null;
  media_id?: string | null;
  gear_id?: string | null;
  weight_kg?: number | null;
  length_cm?: number | null;
  bait_or_lure?: string | null;
  caught_at?: string;
  notes?: string | null;
}

export type UpdateCatchRequest = Partial<CreateCatchRequest>;

export interface ApiGearItem {
  id: string;
  user_id: string;
  gear_type: GearType;
  brand: string;
  model_name: string;
  specifications?: Record<string, string | number | boolean> | null;
  external_product_url?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
}

export interface CreateGearRequest {
  gear_type: GearType;
  brand: string;
  model_name: string;
  specifications?: Record<string, string | number | boolean>;
  external_product_url?: string | null;
}

export type UpdateGearRequest = Partial<CreateGearRequest>;

export interface ApiFishingHistory {
  total_trips: number;
  total_catches: number;
  species_count: number;
  largest_catch_weight_kg: number | null;
  largest_catch_length_cm: number | null;
  [key: string]: unknown;
}

export interface ApiFishSpecies {
  id: string;
  slug?: string | null;
  common_name: string;
  scientific_name?: string | null;
  water_type?: string | null;
  photo_url?: string | null;
  [key: string]: unknown;
}

export interface PaginationMeta {
  next_cursor?: string | null;
  has_more?: boolean;
  limit?: number;
}

interface SingleEnvelope<T> {
  data: T;
}

interface CollectionEnvelope<T> {
  data: T[];
  pagination?: PaginationMeta | null;
}

// ---------------- TRIPS ----------------

export async function createTrip(
  payload: CreateTripRequest,
): Promise<ApiTripDetail> {
  const res = await apiFetch<SingleEnvelope<ApiTripDetail>>("/fishing/trips", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function getTripDetail(id: string): Promise<ApiTripDetail> {
  const res = await apiFetch<SingleEnvelope<ApiTripDetail>>(
    `/fishing/trips/${encodeURIComponent(id)}`,
    { method: "GET" },
  );
  return res.data;
}

export async function updateTrip(
  id: string,
  payload: UpdateTripRequest,
): Promise<ApiTripDetail> {
  const res = await apiFetch<SingleEnvelope<ApiTripDetail>>(
    `/fishing/trips/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  return res.data;
}

export async function deleteTrip(id: string): Promise<string> {
  const res = await apiFetch<{ data?: { message?: string } }>(
    `/fishing/trips/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  return res.data?.message ?? "Fishing trip deleted successfully";
}

// ---------------- TRIP MEMBERS ----------------

export async function listTripMembers(id: string): Promise<ApiTripMember[]> {
  const res = await apiFetch<CollectionEnvelope<ApiTripMember> | ApiTripMember[]>(
    `/fishing/trips/${encodeURIComponent(id)}/members`,
    { method: "GET" },
  );
  if (Array.isArray(res)) return res;
  return res.data ?? [];
}

export async function addTripMember(
  tripId: string,
  userId: string,
): Promise<ApiTripMember> {
  const res = await apiFetch<SingleEnvelope<ApiTripMember>>(
    `/fishing/trips/${encodeURIComponent(tripId)}/members`,
    {
      method: "POST",
      body: JSON.stringify({ user_id: userId }),
    },
  );
  return res.data;
}

export async function removeTripMember(
  tripId: string,
  userId: string,
): Promise<string> {
  const res = await apiFetch<{ data?: { message?: string } }>(
    `/fishing/trips/${encodeURIComponent(tripId)}/members/${encodeURIComponent(userId)}`,
    { method: "DELETE" },
  );
  return res.data?.message ?? "Trip member removed successfully";
}

// ---------------- CATCHES ----------------

export async function recordCatch(
  payload: CreateCatchRequest,
): Promise<ApiCatch> {
  const res = await apiFetch<SingleEnvelope<ApiCatch>>("/fishing/catches", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function getCatchDetail(id: string): Promise<ApiCatch> {
  const res = await apiFetch<SingleEnvelope<ApiCatch>>(
    `/fishing/catches/${encodeURIComponent(id)}`,
    { method: "GET" },
  );
  return res.data;
}

export async function listMyCatches(opts?: {
  limit?: number;
  cursor?: string | null;
  speciesId?: string;
}): Promise<{ items: ApiCatch[]; pagination: PaginationMeta | null }> {
  const params = new URLSearchParams();
  params.set("limit", String(opts?.limit ?? 20));
  if (opts?.cursor) params.set("cursor", opts.cursor);
  if (opts?.speciesId) params.set("species_id", opts.speciesId);

  const res = await apiFetch<CollectionEnvelope<ApiCatch> | ApiCatch[]>(
    `/fishing/catches?${params.toString()}`,
    { method: "GET" },
  );
  if (Array.isArray(res)) {
    return { items: res, pagination: null };
  }
  return { items: res.data ?? [], pagination: res.pagination ?? null };
}

export async function updateCatch(
  id: string,
  payload: UpdateCatchRequest,
): Promise<ApiCatch> {
  const res = await apiFetch<SingleEnvelope<ApiCatch>>(
    `/fishing/catches/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  return res.data;
}

export async function deleteCatch(id: string): Promise<string> {
  const res = await apiFetch<{ data?: { message?: string } }>(
    `/fishing/catches/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  return res.data?.message ?? "Catch record deleted successfully";
}

// ---------------- GEAR ----------------

export async function addGearItem(
  payload: CreateGearRequest,
): Promise<ApiGearItem> {
  const res = await apiFetch<SingleEnvelope<ApiGearItem>>("/fishing/gear", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function listMyGear(): Promise<ApiGearItem[]> {
  const res = await apiFetch<CollectionEnvelope<ApiGearItem> | ApiGearItem[]>(
    "/fishing/gear",
    { method: "GET" },
  );
  if (Array.isArray(res)) return res;
  return res.data ?? [];
}

export async function updateGearItem(
  id: string,
  payload: UpdateGearRequest,
): Promise<ApiGearItem> {
  const res = await apiFetch<SingleEnvelope<ApiGearItem>>(
    `/fishing/gear/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  return res.data;
}

export async function deleteGearItem(id: string): Promise<string> {
  const res = await apiFetch<{ data?: { message?: string } }>(
    `/fishing/gear/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  return res.data?.message ?? "Tackle gear deleted successfully";
}

// ---------------- HISTORY & TAXONOMY ----------------

export async function getFishingHistory(): Promise<ApiFishingHistory> {
  const res = await apiFetch<SingleEnvelope<ApiFishingHistory>>(
    "/fishing/history",
    { method: "GET" },
  );
  return res.data;
}

export async function listFishSpecies(): Promise<ApiFishSpecies[]> {
  const res = await apiFetch<
    CollectionEnvelope<ApiFishSpecies> | ApiFishSpecies[]
  >("/fishing/species", { method: "GET" });
  if (Array.isArray(res)) return res;
  return res.data ?? [];
}
