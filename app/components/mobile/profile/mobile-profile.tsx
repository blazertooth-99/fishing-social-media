"use client";

import MobileHeader from "@/app/components/mobile/mobile-header";
import MobileBottomNav from "@/app/components/mobile/mobile-bottom-nav";
import {
  ThreadsProfileView,
  ProfileUpdateData,
} from "@/app/components/shared/profile/threads-profile-view";
import type { UserProfile } from "@/lib/api/profile";

interface MobileProfileProps {
  profile: UserProfile;
  saving?: boolean;
  onUpdateProfile?: (data: ProfileUpdateData) => Promise<void>;
}

export default function MobileProfile({
  profile,
  saving = false,
  onUpdateProfile,
}: MobileProfileProps) {
  return (
    <main className="min-h-dvh overflow-x-hidden bg-background pb-24 text-foreground transition-colors duration-200">
      <MobileHeader />
      <div className="mx-auto max-w-xl px-4 pt-2">
        <ThreadsProfileView
          profile={profile}
          saving={saving}
          onUpdateProfile={onUpdateProfile}
          isDesktop={false}
        />
      </div>
      <MobileBottomNav />
    </main>
  );
}
