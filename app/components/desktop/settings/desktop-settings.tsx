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
import { api } from "@/lib/api";
import { animatePanelSwap, prefersReducedMotion } from "@/lib/gsap";

import { SettingsSectionId } from "@/app/components/shared/settings/settings-types";
import { PrivacySection } from "@/app/components/shared/settings/sections/privacy-section";
import { AccountStatusSection } from "@/app/components/shared/settings/sections/account-status-section";
import { MoreSettingsSection } from "@/app/components/shared/settings/sections/more-settings-section";
import { HelpSection } from "@/app/components/shared/settings/sections/help-section";

const settingsNavItems: {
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

export default function DesktopSettings() {
  const containerRef = useRef<HTMLDivElement>(null);
  const detailPanelRef = useRef<HTMLDivElement>(null);

  const router = useRouter();

  const [activeSection, setActiveSection] =
    useState<SettingsSectionId>("privacy");
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useLayoutEffect(() => {
    let cancelled = false;
    async function checkSession() {
      setCheckingSession(true);
      setSessionError(null);
      try {
        const session = await api.getSession();
        if (cancelled) return;
        if (!session?.data) {
          router.replace("/login");
          return;
        }
      } catch {
        if (cancelled) return;
        setSessionError(
          "Failed to verify your session. Check your connection and try again.",
        );
      } finally {
        if (!cancelled) setCheckingSession(false);
      }
    }

    void checkSession();
    return () => {
      cancelled = true;
    };
  }, [router]);

  useLayoutEffect(() => {
    if (checkingSession || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "power2.out", force3D: true },
      });

      tl.from(".settings-sidebar", {
        x: -12,
        opacity: 0,
        duration: 0.3,
        clearProps: "transform,opacity",
      }).from(
        ".settings-content-panel",
        {
          y: 12,
          opacity: 0,
          duration: 0.3,
          clearProps: "transform,opacity",
        },
        "-=0.15",
      );
    }, containerRef);

    return () => ctx.revert();
  }, [checkingSession]);

  useLayoutEffect(() => {
    if (!detailPanelRef.current || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      if (detailPanelRef.current) {
        animatePanelSwap(detailPanelRef.current);
      }
    }, detailPanelRef);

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
    }
  };

  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <p className="text-sm font-medium text-muted-foreground">
          Checking session...
        </p>
      </main>
    );
  }

  if (sessionError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 text-center">
          <p className="text-sm font-semibold text-foreground">
            Connection problem
          </p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            {sessionError}
          </p>
          <div className="mt-4 flex gap-2">
            <Button
              onClick={() => router.back()}
              variant="outline"
              className="flex-1 rounded-xl"
            >
              Go back
            </Button>
            <Button
              onClick={() => window.location.reload()}
              className="flex-1 rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover"
            >
              Try again
            </Button>
          </div>
        </div>
      </main>
    );
  }

  const currentItem = settingsNavItems.find(
    (item) => item.id === activeSection,
  );

  return (
    <main
      ref={containerRef}
      className="min-h-screen bg-background text-foreground"
    >
      <div className="mx-auto max-w-6xl px-6 py-8">
        {/* TOP BAR */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              onClick={() => router.back()}
              variant="ghost"
              size="icon"
              aria-label="Go back"
              className="h-10 w-10 rounded-full hover:bg-text-hover"
            >
              <ArrowLeft size={20} strokeWidth={1.8} />
            </Button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Settings
              </h1>
              <p className="text-xs text-muted-foreground">
                Manage privacy, account status, appearance, and moderation
                reports
              </p>
            </div>
          </div>

          <div className="text-xs font-medium text-muted-foreground">
            Fishman Account Settings
          </div>
        </div>

        {/* MASTER-DETAIL LAYOUT */}
        <div className="grid grid-cols-12 items-start gap-6 lg:gap-8">
          <aside className="settings-sidebar sticky top-6 col-span-12 space-y-4 lg:col-span-4">
            <div className="overflow-hidden rounded-2xl border border-border bg-card p-2">
              <nav aria-label="Settings sections" className="space-y-1">
                {settingsNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveSection(item.id)}
                      className={`group flex min-h-14 w-full items-center gap-3.5 rounded-xl px-3.5 py-3 text-left transition-colors ${
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground hover:bg-text-hover"
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                          isActive
                            ? "bg-white/15 text-white"
                            : "bg-card-section text-icon"
                        }`}
                      >
                        <Icon size={18} strokeWidth={1.8} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold">
                            {item.title}
                          </span>
                          {item.badge && (
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                isActive
                                  ? "bg-white/20 text-white"
                                  : "bg-card-section text-icon"
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <span
                          className={`mt-0.5 block line-clamp-1 text-xs ${
                            isActive
                              ? "text-primary-foreground/80"
                              : "text-muted-foreground"
                          }`}
                        >
                          {item.description}
                        </span>
                      </div>

                      <ChevronRight
                        size={16}
                        className={`shrink-0 transition-transform ${
                          isActive
                            ? "text-white"
                            : "text-muted-foreground group-hover:translate-x-0.5"
                        }`}
                      />
                    </button>
                  );
                })}

                <div className="my-2 border-t border-border" />

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="group flex min-h-14 w-full items-center gap-3.5 rounded-xl px-3.5 py-3 text-left text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                    <LogOut size={18} strokeWidth={1.8} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">
                      {loggingOut ? "Signing out..." : "Sign out"}
                    </span>
                    <span className="mt-0.5 block text-xs text-destructive/80">
                      End current session
                    </span>
                  </div>

                  <ChevronRight
                    size={16}
                    className="shrink-0 text-destructive/60"
                  />
                </button>
              </nav>
            </div>
          </aside>

          <section className="settings-content-panel col-span-12 lg:col-span-8">
            <div
              ref={detailPanelRef}
              className="rounded-2xl border border-border bg-card p-6 sm:p-7"
            >
              <div className="mb-6 border-b border-border pb-4">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span>Settings</span>
                  <span>/</span>
                  <span className="font-semibold text-foreground">
                    {currentItem?.title}
                  </span>
                </div>
                <h2 className="mt-1.5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  {currentItem?.title}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {currentItem?.description}
                </p>
              </div>

              {activeSection === "privacy" && <PrivacySection />}
              {activeSection === "account-status" && <AccountStatusSection />}
              {activeSection === "more-settings" && <MoreSettingsSection />}
              {activeSection === "help" && <HelpSection />}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
