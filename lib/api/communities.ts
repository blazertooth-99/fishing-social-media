// lib/api/communities.ts
// Communities API client.
// Verified against .agentv1/documentation/FRONTEND_API_GUIDE.md §15 (Communities)
// plus live shape checks: GET /communities -> { data: CommunityListItem[] },
// GET /communities/{id_or_slug} -> { data: CommunityDetail }.

import { apiFetch } from "./client";

export type CommunityVisibility = "PUBLIC" | "PRIVATE";

export interface ApiCommunity {
  id: string;
  creator_id?: string | null;
  name: string;
  slug: string;
  description: string | null;
  visibility: CommunityVisibility | string;
  avatar_media_id: string | null;
  created_at?: string | null;
  member_count: number;
  event_count?: number | null;
  post_count?: number | null;
  is_member?: boolean | null;
  my_role?: string | null;
  [key: string]: unknown;
}

export interface CreateCommunityRequest {
  name: string;
  slug?: string;
  description?: string | null;
  visibility: CommunityVisibility;
  avatar_media_id?: string | null;
}

export interface CreateCommunityInput {
  name: string;
  slug?: string;
  description?: string;
  visibility?: CommunityVisibility;
  avatarMediaId?: string | null;
}

interface SingleEnvelope<T> {
  data: T;
}

interface CollectionEnvelope<T> {
  data: T[];
  pagination?: {
    next_cursor?: string | null;
    has_more?: boolean;
    limit?: number;
  } | null;
}

/**
 * Turn "Bay Area Kayak Anglers!" -> "bay-area-kayak-anglers".
 * Backend accepts an explicit slug; when the user leaves it blank we
 * generate one client-side so the created card shows a clean URL part.
 */
export function slugifyCommunityName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 80);
}

export function isValidCommunitySlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length >= 3 && slug.length <= 80;
}

export function buildCreateCommunityPayload(
  input: CreateCommunityInput,
): CreateCommunityRequest {
  const name = input.name.trim();
  const rawSlug = (input.slug ?? "").trim().toLowerCase();
  const slug = rawSlug || slugifyCommunityName(name);
  const description = (input.description ?? "").trim();

  return {
    name,
    slug,
    ...(description ? { description } : { description: null }),
    visibility: input.visibility ?? "PUBLIC",
    ...(input.avatarMediaId ? { avatar_media_id: input.avatarMediaId } : { avatar_media_id: null }),
  };
}

/**
 * POST /api/v1/communities — Auth required.
 * Response: 201 Created { data: CommunityDetailResponse }
 */
export async function createCommunity(
  payload: CreateCommunityRequest,
): Promise<ApiCommunity> {
  const res = await apiFetch<SingleEnvelope<ApiCommunity>>("/communities", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

/**
 * GET /api/v1/communities?limit=&cursor=
 * Live backend returns a plain array envelope { data: [...] } (no pagination
 * object). Accept both shapes so a future paginated backend keeps working.
 */
export async function listCommunities(opts?: {
  limit?: number;
  cursor?: string | null;
}): Promise<{ items: ApiCommunity[]; nextCursor: string | null; hasMore: boolean }> {
  const params = new URLSearchParams();
  params.set("limit", String(opts?.limit ?? 20));
  if (opts?.cursor) params.set("cursor", opts.cursor);

  const res = await apiFetch<CollectionEnvelope<ApiCommunity> | ApiCommunity[]>(
    `/communities?${params.toString()}`,
    { method: "GET" },
  );

  if (Array.isArray(res)) {
    return { items: res, nextCursor: null, hasMore: false };
  }
  return {
    items: res.data ?? [],
    nextCursor: res.pagination?.next_cursor ?? null,
    hasMore: res.pagination?.has_more === true && Boolean(res.pagination?.next_cursor),
  };
}

/**
 * List communities the viewer has joined.
 *
 * There is no dedicated "my communities" endpoint in FRONTEND_API_GUIDE §15,
 * and the live `GET /api/v1/communities` list does NOT reliably return
 * `is_member`/`my_role` even when authenticated (verified 2026-10-07: a
 * logged-in owner still gets no flags on the list, while
 * `GET /communities/{slug}` detail does). So membership is resolved from
 * three sources:
 *   1. server flags (`is_member` / `my_role`) when present,
 *   2. `creator_id === currentUserId` (creators are always owners),
 *   3. local join cache (localStorage, written on every join/create success).
 * Locally-known communities missing from the fetched pages are backfilled via
 * `GET /communities/{slug}` detail (bounded, best-effort).
 */
export async function listJoinedCommunities(opts?: {
  limit?: number;
  maxPages?: number;
  currentUserId?: string | null;
}): Promise<ApiCommunity[]> {
  const limit = opts?.limit ?? 20;
  const maxPages = opts?.maxPages ?? 5;
  const currentUserId = opts?.currentUserId ?? null;
  const joined: ApiCommunity[] = [];
  let cursor: string | null | undefined;
  const seen = new Set<string>();

  for (let page = 0; page < maxPages; page++) {
    const { items, nextCursor, hasMore } = await listCommunities({ limit, cursor });
    for (const item of items) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      if (isCommunityMember(item, currentUserId)) joined.push(item);
    }
    if (!hasMore || !nextCursor) break;
    cursor = nextCursor;
  }

  // Backfill locally-known joins that fell outside the fetched pages.
  const missing = getLocalJoinedCommunities().filter(
    (entry) =>
      !joined.some((c) => c.id === entry.id || c.slug === entry.slug),
  );
  for (const entry of missing.slice(0, 10)) {
    try {
      const detail = await getCommunityByIdOrSlug(entry.slug || entry.id);
      if (seen.has(detail.id)) continue;
      seen.add(detail.id);
      joined.push(withMembershipFlag(detail, "MEMBER"));
    } catch {
      // Detail gone (deleted/private) — drop the stale cache entry.
      markCommunityLeft(entry.slug || entry.id);
    }
  }

  return joined;
}

/**
 * Browser event fired whenever membership changes (join / leave / create).
 * `useJoinedCommunities` (Your communities sidebar) listens to this so the
 * sidebar refreshes immediately without a page reload.
 */
export const COMMUNITY_MEMBERSHIP_EVENT = "community:membership-changed";

export function notifyCommunityMembershipChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(COMMUNITY_MEMBERSHIP_EVENT));
  }
}

/**
 * True when the viewer is a member (or owner/admin/moderator) of the community.
 * Sources, in order:
 *   1. server flags (`is_member` / `my_role`) when the backend sends them,
 *   2. `creator_id === currentUserId` (creators are always owners),
 *   3. local join cache (written on every join/create success, so the Joined
 *      state survives page navigation even when the list omits the flags).
 */
export function isCommunityMember(
  community: ApiCommunity,
  currentUserId?: string | null,
): boolean {
  if (community.is_member === true) return true;
  if (typeof community.my_role === "string" && community.my_role.trim() !== "") {
    return true;
  }
  if (
    currentUserId &&
    typeof community.creator_id === "string" &&
    community.creator_id === currentUserId
  ) {
    return true;
  }
  if (isLocalCommunityMember(community)) return true;
  return false;
}

/**
 * Client-side join cache. The live `GET /communities` list omits
 * `is_member`/`my_role` even for authenticated members, so without this the
 * Join button would flip back to "Join" on every reload. Written on every
 * join/create success, cleared on leave.
 */
const LOCAL_JOINED_KEY = "fc_joined_communities_v1";

export interface LocalJoinedEntry {
  id: string;
  slug: string;
}

export function getLocalJoinedCommunities(): LocalJoinedEntry[] {
  if (typeof window === "undefined" || typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_JOINED_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (e): e is LocalJoinedEntry =>
          !!e && typeof (e as LocalJoinedEntry).id === "string",
      )
      .map((e) => ({ id: e.id, slug: typeof e.slug === "string" ? e.slug : "" }));
  } catch {
    return [];
  }
}

function setLocalJoinedCommunities(entries: LocalJoinedEntry[]): void {
  if (typeof window === "undefined" || typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(LOCAL_JOINED_KEY, JSON.stringify(entries.slice(0, 200)));
  } catch {
    // Storage full/blocked — membership still works for this session via flags.
  }
}

export function markCommunityJoined(community: { id: string; slug?: string | null }): void {
  const entries = getLocalJoinedCommunities().filter((e) => e.id !== community.id);
  entries.unshift({ id: community.id, slug: community.slug ?? "" });
  setLocalJoinedCommunities(entries);
}

export function markCommunityLeft(idOrSlug: string): void {
  setLocalJoinedCommunities(
    getLocalJoinedCommunities().filter((e) => e.id !== idOrSlug && e.slug !== idOrSlug),
  );
}

export function isLocalCommunityMember(community: { id?: string; slug?: string | null }): boolean {
  const entries = getLocalJoinedCommunities();
  return entries.some(
    (e) =>
      (!!community.id && e.id === community.id) ||
      (!!community.slug && !!e.slug && e.slug === community.slug),
  );
}

/** Button label for the membership state: Owner / Joined / Join. */
export function membershipButtonLabel(
  community: ApiCommunity,
  currentUserId?: string | null,
): string {
  const role = typeof community.my_role === "string" ? community.my_role.toUpperCase() : "";
  if (role === "OWNER") return "Owner";
  if (role === "ADMIN") return "Admin";
  if (role === "MODERATOR") return "Moderator";
  if (
    currentUserId &&
    typeof community.creator_id === "string" &&
    community.creator_id === currentUserId
  ) {
    return "Owner";
  }
  if (isCommunityMember(community, currentUserId)) return "Joined";
  return "Join";
}

export function isCommunityOwner(
  community: ApiCommunity | null | undefined,
  currentUserId?: string | null,
): boolean {
  if (!community) return false;
  const role = typeof community.my_role === "string" ? community.my_role.toUpperCase() : "";
  if (role === "OWNER") return true;
  return Boolean(
    currentUserId &&
      typeof community.creator_id === "string" &&
      community.creator_id === currentUserId,
  );
}

export function canManageCommunity(
  community: ApiCommunity | null | undefined,
  currentUserId?: string | null,
): boolean {
  if (!community) return false;
  if (isCommunityOwner(community, currentUserId)) return true;
  const role = typeof community.my_role === "string" ? community.my_role.toUpperCase() : "";
  return role === "ADMIN" || role === "MODERATOR";
}

/**
 * Force membership flags on a community object (used optimistically after
 * join/create when the backend omits `is_member`/`my_role`).
 */
export function withMembershipFlag(
  community: ApiCommunity,
  role: string = "MEMBER",
): ApiCommunity {
  return {
    ...community,
    is_member: true,
    my_role: community.my_role ?? role,
  };
}

/**
 * GET /api/v1/communities/{id_or_slug} — single community detail.
 * Used after create to display the fresh community on /community.
 */
export async function getCommunityByIdOrSlug(idOrSlug: string): Promise<ApiCommunity> {
  const res = await apiFetch<SingleEnvelope<ApiCommunity>>(
    `/communities/${encodeURIComponent(idOrSlug)}`,
    { method: "GET" },
  );
  return res.data;
}

/**
 * POST /api/v1/communities/{id_or_slug}/join — Auth required.
 * Response: 201 Created.
 */
export async function joinCommunity(idOrSlug: string): Promise<void> {
  await apiFetch(`/communities/${encodeURIComponent(idOrSlug)}/join`, {
    method: "POST",
  });
}

/**
 * POST /api/v1/communities/{id_or_slug}/leave — Auth required.
 * Response: 200 OK { data: null }.
 */
export async function leaveCommunity(idOrSlug: string): Promise<void> {
  await apiFetch(`/communities/${encodeURIComponent(idOrSlug)}/leave`, {
    method: "POST",
  });
}

export type CommunityMemberRole =
  | "OWNER"
  | "ADMIN"
  | "MODERATOR"
  | "MEMBER";

export interface ApiCommunityMember {
  community_id: string;
  user_id: string;
  username: string;
  display_name: string;
  avatar_media_id: string | null;
  role: CommunityMemberRole | string;
  joined_at: string;
  [key: string]: unknown;
}

/**
 * GET /api/v1/communities/{id_or_slug}/members?limit=20 — Auth optional.
 * Limit only (default 20, max 100), no cursor. Plain array envelope.
 */
export async function listCommunityMembers(
  idOrSlug: string,
  opts?: { limit?: number },
): Promise<ApiCommunityMember[]> {
  const params = new URLSearchParams();
  params.set("limit", String(opts?.limit ?? 20));

  const res = await apiFetch<CollectionEnvelope<ApiCommunityMember>>(
    `/communities/${encodeURIComponent(idOrSlug)}/members?${params.toString()}`,
    { method: "GET" },
  );
  return res.data ?? [];
}

export interface ApiCommunityPostMedia {
  id: string;
  display_url: string;
  thumbnail_url: string;
  width?: number | null;
  height?: number | null;
  [key: string]: unknown;
}

export interface ApiCommunityPost {
  id: string;
  author_id: string;
  author_username: string;
  author_display_name: string;
  author_avatar_media_id: string | null;
  content: string;
  privacy: string;
  location: {
    name?: string | null;
    privacy: string;
    coordinates: { lat: number; lng: number } | null;
  } | null;
  trip_id?: string | null;
  catch_id?: string | null;
  spot_id?: string | null;
  gear_id?: string | null;
  community_id?: string | null;
  place_id?: string | null;
  event_id?: string | null;
  is_promotional?: boolean;
  external_link_url?: string | null;
  external_link_title?: string | null;
  media: ApiCommunityPostMedia[];
  like_count: number;
  comment_count: number;
  is_liked?: boolean;
  created_at: string;
  updated_at: string;
  [key: string]: unknown;
}

/**
 * GET /api/v1/communities/{id_or_slug}/posts — community timeline.
 * Accepts both plain-array and paginated envelopes.
 */
export async function listCommunityPosts(
  idOrSlug: string,
  opts?: { limit?: number; cursor?: string | null },
): Promise<{ items: ApiCommunityPost[]; nextCursor: string | null; hasMore: boolean }> {
  const params = new URLSearchParams();
  params.set("limit", String(opts?.limit ?? 20));
  if (opts?.cursor) params.set("cursor", opts.cursor);

  const res = await apiFetch<CollectionEnvelope<ApiCommunityPost> | ApiCommunityPost[]>(
    `/communities/${encodeURIComponent(idOrSlug)}/posts?${params.toString()}`,
    { method: "GET" },
  );

  if (Array.isArray(res)) {
    return { items: res, nextCursor: null, hasMore: false };
  }
  return {
    items: res.data ?? [],
    nextCursor: res.pagination?.next_cursor ?? null,
    hasMore: res.pagination?.has_more === true && Boolean(res.pagination?.next_cursor),
  };
}

export interface CreateCommunityPostRequest {
  content: string;
  media_ids?: string[];
  latitude?: number;
  longitude?: number;
  location_name?: string;
  location_privacy?: "EXACT" | "APPROXIMATE" | "PRIVATE";
  privacy?: "PUBLIC" | "FOLLOWERS_ONLY" | "PRIVATE";
}

/**
 * POST /api/v1/communities/{id_or_slug}/posts: members only.
 * Community posts are text-first; media_ids and location are optional.
 */
export async function createCommunityPost(
  idOrSlug: string,
  payload: CreateCommunityPostRequest,
): Promise<ApiCommunityPost> {
  const body: Record<string, unknown> = {
    content: payload.content.trim(),
  };
  if (payload.media_ids && payload.media_ids.length > 0) {
    body.media_ids = payload.media_ids;
  }
  if (
    typeof payload.latitude === "number" &&
    typeof payload.longitude === "number" &&
    Number.isFinite(payload.latitude) &&
    Number.isFinite(payload.longitude)
  ) {
    body.latitude = payload.latitude;
    body.longitude = payload.longitude;
    body.location_privacy = payload.location_privacy ?? "APPROXIMATE";
    const cleanLocName = (payload.location_name ?? "").trim();
    if (cleanLocName) body.location_name = cleanLocName;
  }
  if (payload.privacy) {
    body.privacy = payload.privacy;
  }

  const res = await apiFetch<SingleEnvelope<ApiCommunityPost>>(
    `/communities/${encodeURIComponent(idOrSlug)}/posts`,
    { method: "POST", body: JSON.stringify(body) },
  );
  return res.data;
}

export type CommunityEventStatus =
  | "UPCOMING"
  | "ONGOING"
  | "ENDED"
  | "CANCELLED"
  | string;

export interface ApiCommunityEvent {
  id: string;
  community_id: string | null;
  place_id?: string | null;
  organizer_id: string;
  organizer_username: string;
  organizer_display_name: string;
  organizer_avatar_media_id: string | null;
  title: string;
  description: string | null;
  starts_at: string;
  ends_at: string | null;
  location_name: string | null;
  external_registration_url: string | null;
  status: CommunityEventStatus;
  created_at: string;
  [key: string]: unknown;
}

export interface CreateCommunityEventRequest {
  title: string;
  description?: string | null;
  starts_at: string;
  ends_at?: string | null;
  location_name?: string | null;
  external_registration_url?: string | null;
}

export async function listCommunityEvents(
  idOrSlug: string,
  opts?: { status?: string | null; limit?: number },
): Promise<ApiCommunityEvent[]> {
  const params = new URLSearchParams();
  params.set("limit", String(opts?.limit ?? 20));
  if (opts?.status) params.set("status", opts.status);

  const res = await apiFetch<CollectionEnvelope<ApiCommunityEvent> | ApiCommunityEvent[]>(
    `/communities/${encodeURIComponent(idOrSlug)}/events?${params.toString()}`,
    { method: "GET" },
  );
  if (Array.isArray(res)) return res;
  return res.data ?? [];
}

export async function createCommunityEvent(
  idOrSlug: string,
  payload: CreateCommunityEventRequest,
): Promise<ApiCommunityEvent> {
  const cleanDesc = (payload.description ?? "").trim();
  const cleanLocation = (payload.location_name ?? "").trim();
  const cleanUrl = (payload.external_registration_url ?? "").trim();

  const body: Record<string, unknown> = {
    title: payload.title.trim(),
    starts_at: payload.starts_at,
    ...(cleanDesc ? { description: cleanDesc } : {}),
    ...(payload.ends_at ? { ends_at: payload.ends_at } : {}),
    ...(cleanLocation ? { location_name: cleanLocation } : {}),
    ...(cleanUrl ? { external_registration_url: cleanUrl } : {}),
  };

  const res = await apiFetch<SingleEnvelope<ApiCommunityEvent>>(
    `/communities/${encodeURIComponent(idOrSlug)}/events`,
    { method: "POST", body: JSON.stringify(body) },
  );
  return res.data;
}

export interface ApiErrorDetails {
  field?: string;
  issue?: string;
  [key: string]: unknown;
}

export interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: ApiErrorDetails[];
  };
  message?: string;
}

function readErrorBody(err: unknown): { status?: number; body?: ApiErrorBody } {
  const thrown = err as { status?: number; data?: unknown };
  if (thrown && typeof thrown === "object" && "status" in thrown) {
    const body = (thrown.data ?? undefined) as ApiErrorBody | undefined;
    const status = typeof thrown.status === "number" ? thrown.status : undefined;
    if (body && typeof body === "object") return { status, body };
    return { status, body: undefined };
  }
  return { status: undefined, body: undefined };
}

/**
 * All backend validation messages for a failed request.
 * Field-level `error.details` on 400/422 must be shown per guide §21.
 */
export function extractCommunityErrorMessages(err: unknown, fallback: string): string[] {
  const { status, body } = readErrorBody(err);
  const lines: string[] = [];

  const details = body?.error?.details;
  if (Array.isArray(details)) {
    for (const d of details) {
      const field = typeof d?.field === "string" ? d.field : "";
      const issue = typeof d?.issue === "string" ? d.issue : "";
      if (field && issue) lines.push(`${field}: ${issue}`);
      else if (issue) lines.push(issue);
      else if (field) lines.push(field);
    }
  }

  const msg = body?.error?.message || body?.message;
  if (msg) lines.push(msg);

  if (lines.length === 0) {
    if (err instanceof Error && err.message) lines.push(err.message);
    else lines.push(fallback);
  }

  if (status === 401 && !lines.some((l) => l.toLowerCase().includes("login"))) {
    lines.push("Please log in to continue.");
  }

  return lines;
}

export function extractCommunityErrorMessage(err: unknown, fallback: string): string {
  return extractCommunityErrorMessages(err, fallback)[0] ?? fallback;
}
