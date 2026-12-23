// lib/preferences.ts
// Client-side user preferences persisted in localStorage with useSyncExternalStore support.

import { useSyncExternalStore } from "react";
import type { LocationPrivacy, PostPrivacy } from "@/lib/api/posts";

export type UnitSystem = "metric" | "imperial";

export interface FishmanPreferences {
  defaultPostPrivacy: PostPrivacy;
  defaultLocationPrivacy: LocationPrivacy;
  hideLikeCounts: boolean;
  unitSystem: UnitSystem;
  browserNotifications: boolean;
}

export const PREFERENCES_STORAGE_KEY = "fishman-preferences";
export const PREFERENCES_CHANGED_EVENT = "fishman:preferences-changed";

export const DEFAULT_PREFERENCES: FishmanPreferences = {
  defaultPostPrivacy: "PUBLIC",
  defaultLocationPrivacy: "APPROXIMATE",
  hideLikeCounts: false,
  unitSystem: "metric",
  browserNotifications: false,
};

let cachedRaw: string | null = null;
let cachedParsed: FishmanPreferences = DEFAULT_PREFERENCES;

export function getPreferences(): FishmanPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedParsed = DEFAULT_PREFERENCES;
      return DEFAULT_PREFERENCES;
    }
    if (raw === cachedRaw) return cachedParsed;
    const parsed = JSON.parse(raw) as Partial<FishmanPreferences>;
    cachedRaw = raw;
    cachedParsed = {
      defaultPostPrivacy:
        parsed.defaultPostPrivacy === "FOLLOWERS_ONLY" ||
        parsed.defaultPostPrivacy === "PRIVATE"
          ? parsed.defaultPostPrivacy
          : "PUBLIC",
      defaultLocationPrivacy:
        parsed.defaultLocationPrivacy === "EXACT" ||
        parsed.defaultLocationPrivacy === "PRIVATE"
          ? parsed.defaultLocationPrivacy
          : "APPROXIMATE",
      hideLikeCounts: Boolean(parsed.hideLikeCounts),
      unitSystem: parsed.unitSystem === "imperial" ? "imperial" : "metric",
      browserNotifications: Boolean(parsed.browserNotifications),
    };
    return cachedParsed;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function subscribePreferences(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(PREFERENCES_CHANGED_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(PREFERENCES_CHANGED_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getServerPreferences(): FishmanPreferences {
  return DEFAULT_PREFERENCES;
}

export function usePreferences(): FishmanPreferences {
  return useSyncExternalStore(
    subscribePreferences,
    getPreferences,
    getServerPreferences,
  );
}

export function updatePreferences(
  patch: Partial<FishmanPreferences>,
): FishmanPreferences {
  const next = { ...getPreferences(), ...patch };
  if (typeof window !== "undefined") {
    try {
      const raw = JSON.stringify(next);
      localStorage.setItem(PREFERENCES_STORAGE_KEY, raw);
      cachedRaw = raw;
      cachedParsed = next;
    } catch {
      // Ignore storage failures.
    }
    window.dispatchEvent(
      new CustomEvent(PREFERENCES_CHANGED_EVENT, { detail: next }),
    );
  }
  return next;
}

export function formatCatchWeight(
  weightKg: number | null | undefined,
  unit: UnitSystem,
): string {
  if (weightKg === null || weightKg === undefined || Number.isNaN(weightKg)) {
    return "No weight";
  }
  if (unit === "imperial") {
    return `${(weightKg * 2.20462).toFixed(2)} lbs`;
  }
  return `${weightKg.toFixed(2)} kg`;
}

export function formatCatchLength(
  lengthCm: number | null | undefined,
  unit: UnitSystem,
): string {
  if (lengthCm === null || lengthCm === undefined || Number.isNaN(lengthCm)) {
    return "No length";
  }
  if (unit === "imperial") {
    return `${(lengthCm / 2.54).toFixed(1)} in`;
  }
  return `${lengthCm.toFixed(1)} cm`;
}
