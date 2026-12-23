// lib/api/social.ts
// Social graph & user block API client.
// Verified against .agentv1/documentation/FRONTEND_API_GUIDE.md §15.

import { apiFetch } from "./client";
import type { ProfileRelationship } from "./profile";

export interface ApiFollowUser {
  user_id: string;
  username: string;
  display_name: string;
  avatar_media_id: string | null;
  [key: string]: unknown;
}

export interface ApiRelationshipStatus {
  target_username: string;
  relationship: ProfileRelationship;
}

interface CollectionEnvelope<T> {
  data: T[];
}

/**
 * GET /api/v1/users/{username}/followers?limit=20 — Auth optional.
 */
export async function listFollowers(
  username: string,
  opts?: { limit?: number },
): Promise<ApiFollowUser[]> {
  const params = new URLSearchParams();
  params.set("limit", String(opts?.limit ?? 50));

  const res = await apiFetch<CollectionEnvelope<ApiFollowUser>>(
    `/users/${encodeURIComponent(username)}/followers?${params.toString()}`,
    { method: "GET" },
  );
  return res.data ?? [];
}

/**
 * GET /api/v1/users/{username}/following?limit=20 — Auth optional.
 */
export async function listFollowing(
  username: string,
  opts?: { limit?: number },
): Promise<ApiFollowUser[]> {
  const params = new URLSearchParams();
  params.set("limit", String(opts?.limit ?? 50));

  const res = await apiFetch<CollectionEnvelope<ApiFollowUser>>(
    `/users/${encodeURIComponent(username)}/following?${params.toString()}`,
    { method: "GET" },
  );
  return res.data ?? [];
}

/**
 * GET /api/v1/users/{username}/relationship — Auth required.
 */
export async function getRelationshipStatus(
  username: string,
): Promise<ApiRelationshipStatus> {
  const res = await apiFetch<{ data: ApiRelationshipStatus }>(
    `/users/${encodeURIComponent(username)}/relationship`,
    { method: "GET" },
  );
  return res.data;
}

/**
 * POST /api/v1/users/{username}/follow — Auth required.
 */
export async function followUser(username: string): Promise<string> {
  const res = await apiFetch<{ data: { message: string } }>(
    `/users/${encodeURIComponent(username)}/follow`,
    { method: "POST" },
  );
  return res.data?.message ?? `Successfully followed ${username}`;
}

/**
 * DELETE /api/v1/users/{username}/follow — Auth required.
 */
export async function unfollowUser(username: string): Promise<string> {
  const res = await apiFetch<{ data: { message: string } }>(
    `/users/${encodeURIComponent(username)}/follow`,
    { method: "DELETE" },
  );
  return res.data?.message ?? `Successfully unfollowed ${username}`;
}

/**
 * POST /api/v1/users/{username}/block — Auth required.
 */
export async function blockUser(username: string): Promise<string> {
  const res = await apiFetch<{ data?: { message?: string } }>(
    `/users/${encodeURIComponent(username)}/block`,
    { method: "POST" },
  );
  return res.data?.message ?? `Successfully blocked user ${username}`;
}

/**
 * DELETE /api/v1/users/{username}/block — Auth required.
 */
export async function unblockUser(username: string): Promise<string> {
  const res = await apiFetch<{ data?: { message?: string } }>(
    `/users/${encodeURIComponent(username)}/block`,
    { method: "DELETE" },
  );
  return res.data?.message ?? `Successfully unblocked user ${username}`;
}

/**
 * GET /api/v1/users/blocks?limit=50 — Auth required.
 */
export async function listBlockedUsers(opts?: {
  limit?: number;
}): Promise<ApiFollowUser[]> {
  const params = new URLSearchParams();
  if (opts?.limit !== undefined) params.set("limit", String(opts.limit));
  const query = params.toString();
  const res = await apiFetch<CollectionEnvelope<ApiFollowUser> | ApiFollowUser[]>(
    `/users/blocks${query ? `?${query}` : ""}`,
    { method: "GET" },
  );
  if (Array.isArray(res)) return res;
  return res.data ?? [];
}

export function extractSocialErrorMessage(
  err: unknown,
  fallback: string,
): string {
  const thrown = err as {
    status?: number;
    data?: {
      error?: { message?: string };
      message?: string;
    };
  };
  const msg =
    thrown?.data?.error?.message || thrown?.data?.message || fallback;
  if (thrown?.status === 401) return "Please log in to continue.";
  return msg;
}
