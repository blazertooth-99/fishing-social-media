// components/shared/profile/user-profile-controller.tsx
// Controller for viewing ANOTHER user's public profile:
// /users/[username] — used from new-follower notifications and
// follower/following lists.

"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import DesktopSidebar from "@/app/components/desktop/desktop-sidebar";
import MobileBottomNav from "@/app/components/mobile/mobile-bottom-nav";
import MobileHeader from "@/app/components/mobile/mobile-header";
import { useAuth } from "@/app/components/providers/auth-provider";
import { PublicProfileView } from "@/app/components/shared/profile/public-profile-view";
import {
  getPublicProfile,
  type UserProfile,
} from "@/lib/api/profile";
import { getSessionToken } from "@/lib/api/client";

export default function UserProfileController() {
  const params = useParams<{ username: string }>();
  const router = useRouter();
  const { user: viewer } = useAuth();
  const username = Array.isArray(params?.username)
    ? params.username[0]
    : params?.username;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    if (!username) return;
    try {
      setLoading(true);
      setError(null);

      const token = getSessionToken();
      if (!token) {
        router.replace("/login");
        return;
      }

      const data = await getPublicProfile(decodeURIComponent(username));

      // Opening your own username → canonical own-profile page.
      if (data.relationship === "SELF") {
        router.replace("/profile");
        return;
      }

      setProfile(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (
        message.includes("401") ||
        message.toLowerCase().includes("unauthorized")
      ) {
        router.replace("/login");
        return;
      }
      setError(message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }, [username, router]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadProfile();
    });
  }, [loadProfile]);

  if (loading) {
    return (
      <main className="min-h-screen bg-background text-foreground">
        <div className="mx-auto grid max-w-[1380px] grid-cols-1 gap-6 px-4 py-6 md:grid-cols-[220px_minmax(0,1fr)] lg:px-8 xl:grid-cols-[240px_minmax(0,680px)] xl:gap-8">
          <aside className="hidden rounded-2xl border border-border bg-navigation md:block">
            <DesktopSidebar />
          </aside>
          <div className="flex min-h-[50vh] w-full flex-col items-center justify-center">
            <div className="mx-auto mb-4 size-8 animate-spin rounded-full border-4 border-border border-t-primary" />
            <p className="text-sm font-medium text-muted-foreground">
              Loading profile...
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
        <div className="max-w-md text-center">
          <h1 className="mb-2 text-xl font-bold text-foreground">
            Profile not found
          </h1>
          <p className="mb-6 text-sm text-muted-foreground">
            {error ?? `User @${username} could not be found.`}
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={loadProfile}
              className="min-h-11 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="min-h-11 rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition hover:bg-text-hover"
            >
              Go Back
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <>
      {/* DESKTOP */}
      <div className="hidden md:block">
        <main className="min-h-screen bg-background text-foreground transition-colors duration-200">
          <div className="mx-auto grid max-w-[1380px] grid-cols-[220px_minmax(0,1fr)] gap-6 px-4 py-6 lg:px-8 xl:grid-cols-[240px_minmax(0,680px)] xl:gap-8">
            <aside className="rounded-2xl border border-border bg-navigation">
              <DesktopSidebar />
            </aside>
            <section className="mx-auto min-w-0 w-full max-w-[660px]">
              <PublicProfileView
                profile={profile}
                viewerUserId={viewer?.user_id ?? null}
                isDesktop
                onRelationshipChange={setProfile}
              />
            </section>
          </div>
        </main>
      </div>

      {/* MOBILE */}
      <div className="block md:hidden">
        <main className="min-h-dvh overflow-x-hidden bg-background pb-24 text-foreground transition-colors duration-200">
          <MobileHeader />
          <div className="mx-auto max-w-xl px-4 pt-2">
            <PublicProfileView
              profile={profile}
              viewerUserId={viewer?.user_id ?? null}
              onRelationshipChange={setProfile}
            />
          </div>
          <MobileBottomNav />
        </main>
      </div>
    </>
  );
}
