// lib/api/profile.ts

import { getAuthHeaders, API_BASE_URL, apiFetch } from "./client";

if (!API_BASE_URL) {
  throw new Error("NEXT_PUBLIC_API_BASE_URL is not defined");
}

// ======================================================
// TYPES
// ======================================================

export type ProfileRelationship = "SELF" | "FOLLOWING" | "NOT_FOLLOWING";

export interface UserProfile {
  user_id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_media_id: string | null;
  followers_count: number;
  following_count: number;
  relationship: ProfileRelationship;
}

export interface UpdateProfilePayload {
  display_name: string;
  bio: string;
  avatar_media_id?: string | null;
}

export interface UsernameAvailability {
  username: string;
  available: boolean;
}

// ======================================================
// ERROR HELPER
// ======================================================

function getApiErrorMessage(result: unknown, status: number): string {
  if (typeof result === "string") {
    return result;
  }

  if (typeof result !== "object" || result === null) {
    return `Request failed with status ${status}`;
  }

  const data = result as Record<string, unknown>;

  if (typeof data.error === "object" && data.error !== null) {
    const nested = data.error as Record<string, unknown>;
    if (typeof nested.message === "string") return nested.message;
  }
  if (typeof data.message === "string") return data.message;
  if (typeof data.error === "string") return data.error;
  if (typeof data.detail === "string") return data.detail;
  if (typeof data.errors === "string") return data.errors;

  if (data.errors && typeof data.errors === "object") {
    return JSON.stringify(data.errors);
  }

  return `Request failed with status ${status}`;
}

// ======================================================
// CHECK USERNAME AVAILABILITY
// GET /api/v1/users/check-username?username=...
// ======================================================

export async function checkUsernameAvailability(
  username: string,
): Promise<UsernameAvailability> {
  const clean = username.trim();
  const res = await apiFetch<{ data: UsernameAvailability }>(
    `/users/check-username?username=${encodeURIComponent(clean)}`,
    { method: "GET" },
  );
  return res.data;
}

// ======================================================
// GET MY PROFILE
// ======================================================

export async function getMyProfile(): Promise<UserProfile> {
  const url = `${API_BASE_URL}/users/me`;

  const response = await fetch(url, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
    headers: getAuthHeaders(),
  });

  const result: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(getApiErrorMessage(result, response.status));
  }

  if (typeof result !== "object" || result === null) {
    throw new Error("Invalid profile response from API.");
  }

  const data = (
    result as {
      data?: UserProfile;
    }
  ).data;

  if (!data) {
    throw new Error("Profile data is missing from API response.");
  }

  return data;
}

// ======================================================
// GET PUBLIC PROFILE BY USERNAME
// GET /api/v1/users/{username}
// ======================================================

export async function getPublicProfile(username: string): Promise<UserProfile> {
  const url = `${API_BASE_URL}/users/${encodeURIComponent(username)}`;

  const response = await fetch(url, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
    headers: getAuthHeaders(),
  });

  const result: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(getApiErrorMessage(result, response.status));
  }

  if (typeof result !== "object" || result === null) {
    throw new Error("Invalid profile response from API.");
  }

  const data = (
    result as {
      data?: UserProfile;
    }
  ).data;

  if (!data) {
    throw new Error("Profile data is missing from API response.");
  }

  return data;
}

// ======================================================
// UPDATE MY PROFILE
// ======================================================

export async function updateMyProfile(
  payload: UpdateProfilePayload,
): Promise<UserProfile> {
  const url = `${API_BASE_URL}/users/me`;

  const response = await fetch(url, {
    method: "PATCH",
    credentials: "include",
    headers: getAuthHeaders({
      "Content-Type": "application/json",
    }),
    body: JSON.stringify(payload),
  });

  const result: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(getApiErrorMessage(result, response.status));
  }

  if (typeof result !== "object" || result === null) {
    throw new Error("Invalid updated profile response.");
  }

  const data = (
    result as {
      data?: UserProfile;
    }
  ).data;

  if (!data) {
    throw new Error("Updated profile data is missing from API response.");
  }

  return data;
}

// ======================================================
// DELETE ACCOUNT
// DELETE /api/v1/users/me — Auth required.
// ======================================================

export async function deleteMyAccount(): Promise<string> {
  const res = await apiFetch<{ data?: { message?: string } }>("/users/me", {
    method: "DELETE",
  });
  return res.data?.message ?? "User account successfully deleted";
}
