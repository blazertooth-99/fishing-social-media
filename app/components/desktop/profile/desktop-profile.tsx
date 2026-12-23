"use client";

import DesktopSidebar from "@/app/components/desktop/desktop-sidebar";
import {
  ThreadsProfileView,
  ProfileUpdateData,
} from "@/app/components/shared/profile/threads-profile-view";
import type { UserProfile } from "@/lib/api/profile";

interface DesktopProfileProps {
  profile: UserProfile;
  saving?: boolean;
  onUpdateProfile?: (data: ProfileUpdateData) => Promise<void>;
}

export default function DesktopProfile({
  profile,
  saving = false,
  onUpdateProfile,
}: DesktopProfileProps) {
  return (
    <main className="min-h-screen bg-background text-foreground transition-colors duration-200">
      <div className="mx-auto grid max-w-[1380px] grid-cols-[220px_minmax(0,1fr)] gap-6 px-4 py-6 lg:px-8 xl:grid-cols-[240px_minmax(0,680px)] xl:gap-8">
        {/* DESKTOP LEFT SIDEBAR */}
        <aside className="rounded-2xl border border-border bg-navigation">
          <DesktopSidebar />
        </aside>

        {/* THREADS PROFILE MAIN VIEW */}
        <section className="min-w-0 w-full max-w-[660px] mx-auto">
          <ThreadsProfileView
            profile={profile}
            saving={saving}
            onUpdateProfile={onUpdateProfile}
            isDesktop={true}
          />
        </section>
      </div>
    </main>
  );
}
