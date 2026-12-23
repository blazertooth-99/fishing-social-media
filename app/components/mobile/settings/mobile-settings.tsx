"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import {
  ArrowLeft,
  ChevronRight,
  CircleHelp,
  LockKeyhole,
  LogOut,
  SlidersHorizontal,
  UserRoundCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { prefersReducedMotion } from "@/lib/gsap";

import { SettingsSectionId } from "@/app/components/shared/settings/settings-types";
import { PrivacySection } from "@/app/components/shared/settings/sections/privacy-section";
import { AccountStatusSection } from "@/app/components/shared/settings/sections/account-status-section";
import { MoreSettingsSection } from "@/app/components/shared/settings/sections/more-settings-section";
import { HelpSection } from "@/app/components/shared/settings/sections/help-section";

const settingsItems: {
  id: SettingsSectionId;
  title: string;
  description: string;
  icon: typeof LockKeyhole;
  badge?: string;
}[] = [
  {
    id: "privacy",
    title: "Privacy",
    description: "Default post & location privacy, blocked users, and likes.",
    icon: LockKeyhole,
  },
  {
    id: "account-status",
    title: "Account & Profile",
    description: "Session status, profile details, username check, and delete.",
    icon: UserRoundCheck,
    badge: "Active",
  },
  {
    id: "more-settings",
    title: "Preferences & Theme",
    description: "Light/Dark/System theme, notifications, units, and sign out.",
    icon: SlidersHorizontal,
  },
  {
    id: "help",
    title: "Help & Reports",
    description: "Submit moderation reports, FAQs, and cache management.",
    icon: CircleHelp,
  },
];

export default function MobileSettings() {
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const [activeSection, setActiveSection] = useState<
    "main" | SettingsSectionId
  >("main");
  const [loggingOut, setLoggingOut] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      if (activeSection === "main") {
        gsap.from(".mobile-settings-item", {
          y: 8,
          opacity: 0,
          duration: 0.25,
          stagger: 0.04,
          ease: "power2.out",
          force3D: true,
          clearProps: "transform,opacity",
        });
      } else {
        gsap.from(".mobile-sub-content", {
          x: 10,
          opacity: 0,
          duration: 0.25,
          ease: "power2.out",
          force3D: true,
          clearProps: "transform,opacity",
        });
      }
    }, containerRef);

    return () => ctx.revert();
  }, [activeSection]);

  const handleLogout = async () => {
    if (loggingOut) return;

    try {
      setLoggingOut(true);
      await api.logout();
      router.replace("/login");
    } catch {
      api.setSessionToken(null);
      router.replace("/login");
    } finally {
      setLoggingOut(false);
      setShowLogoutConfirm(false);
    }
  };

  const getSectionTitle = () => {
    switch (activeSection) {
      case "privacy":
        return "Privacy";
      case "account-status":
        return "Account & Profile";
      case "more-settings":
        return "Preferences & Theme";
      case "help":
        return "Help & Reports";
      default:
        return "Settings";
    }
  };

  return (
    <main
      ref={containerRef}
      className="min-h-dvh overflow-x-hidden bg-background pb-20 text-foreground"
    >
      {activeSection === "main" ? (
        <div>
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-navigation/95 px-3 backdrop-blur-md">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => router.back()}
              aria-label="Go back"
              className="h-11 w-11 rounded-full text-foreground hover:bg-text-hover"
            >
              <ArrowLeft size={20} />
            </Button>
            <h1 className="text-base font-bold tracking-tight text-foreground">
              Settings
            </h1>
          </header>

          <div className="mx-auto max-w-xl space-y-4 p-4">
            <div className="overflow-hidden rounded-2xl border border-border bg-card divide-y divide-border">
              {settingsItems.map((item) => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    className="mobile-settings-item group flex min-h-16 w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-text-hover"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card-section text-icon">
                      <Icon size={19} strokeWidth={1.8} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {item.title}
                        </span>
                        {item.badge && (
                          <span className="inline-flex items-center rounded-full bg-card-section px-2 py-0.5 text-[10px] font-semibold text-icon">
                            {item.badge}
                          </span>
                        )}
                      </div>

                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </span>
                    </div>

                    <ChevronRight
                      size={18}
                      className="shrink-0 text-muted-foreground"
                    />
                  </button>
                );
              })}
            </div>

            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                className="mobile-settings-item group flex min-h-16 w-full items-center gap-3.5 px-4 py-3.5 text-left text-destructive transition-colors hover:bg-destructive/10"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                  <LogOut size={19} strokeWidth={1.8} />
                </span>

                <div className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">Sign out</span>
                  <span className="mt-0.5 block text-xs text-destructive/80">
                    End current session
                  </span>
                </div>

                <ChevronRight
                  size={18}
                  className="shrink-0 text-destructive/60"
                />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div>
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-navigation/95 px-3 backdrop-blur-md">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setActiveSection("main")}
              aria-label="Back to settings menu"
              className="h-11 w-11 rounded-full text-foreground hover:bg-text-hover"
            >
              <ArrowLeft size={20} />
            </Button>
            <h1 className="text-base font-bold tracking-tight text-foreground">
              {getSectionTitle()}
            </h1>
          </header>

          <div className="mobile-sub-content mx-auto max-w-xl p-4">
            {activeSection === "privacy" && <PrivacySection />}
            {activeSection === "account-status" && <AccountStatusSection />}
            {activeSection === "more-settings" && <MoreSettingsSection />}
            {activeSection === "help" && <HelpSection />}
          </div>
        </div>
      )}

      <Dialog open={showLogoutConfirm} onOpenChange={setShowLogoutConfirm}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle>Sign out of Fishman?</DialogTitle>
            <DialogDescription>
              You will need to sign in again with Google to access your feed
              and logbook.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowLogoutConfirm(false)}
              disabled={loggingOut}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? "Signing out..." : "Sign out"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
