"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Settings } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import Logo from "@/assets/image/logo/logo_black_500px.png";
import { menuFeed } from "@/app/utils/constant";
import {
  NOTIFICATIONS_READ_EVENT,
  NOTIFICATION_RECEIVED_EVENT,
  getUnreadNotificationCount,
} from "@/lib/api/notifications";
import { useJoinedCommunities } from "@/app/components/shared/community/use-joined-communities";

const Sidebar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);
  const {
    communities: joinedCommunities,
    isLoading: joinedLoading,
    error: joinedError,
    isLoggedOut: joinedLoggedOut,
    reload: reloadJoined,
  } = useJoinedCommunities({ limit: 20, maxPages: 5 });

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const count = await getUnreadNotificationCount();
        if (!cancelled) setUnreadCount(count);
      } catch {
        // Silently ignore (e.g. logged out) — no badge shown.
      }
    }
    init();
    async function onNotificationsRead() {
      try {
        const count = await getUnreadNotificationCount();
        if (!cancelled) setUnreadCount(count);
      } catch {
        // Silently ignore — badge keeps its last value.
      }
    }
    window.addEventListener(NOTIFICATIONS_READ_EVENT, onNotificationsRead);
    window.addEventListener(NOTIFICATION_RECEIVED_EVENT, onNotificationsRead);
    return () => {
      cancelled = true;
      window.removeEventListener(NOTIFICATIONS_READ_EVENT, onNotificationsRead);
      window.removeEventListener(
        NOTIFICATION_RECEIVED_EVENT,
        onNotificationsRead,
      );
    };
  }, [pathname]);

  return (
    <div className="sticky top-0 flex h-[calc(100vh-3rem)] flex-col bg-navigation px-3 py-5 text-foreground">
      {/* LOGO */}
      <Link
        href="/feed"
        className="mb-7 flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-text-hover"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card-section">
          <Image
            src={Logo}
            alt="Fishman logo"
            width={22}
            height={22}
            className="object-contain dark:invert"
          />
        </div>

        <div className="min-w-0">
          <p className="truncate font-bold tracking-tight text-foreground">
            Fishman
          </p>
          <p className="truncate text-xs text-muted-foreground">
            Fishing community
          </p>
        </div>
      </Link>

      {/* NAVIGATION */}
      <nav aria-label="Primary navigation" className="space-y-1">
        {menuFeed.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.link || pathname.startsWith(`${item.link}/`);
          const showBadge = item.link === "/notifications" && unreadCount > 0;

          return (
            <Link
              key={item.label}
              href={item.link}
              className={`group flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-card-section font-semibold text-tactive"
                  : "text-tinactive hover:bg-text-hover hover:text-thover"
              }`}
            >
              <Icon
                size={19}
                aria-hidden="true"
                className={
                  isActive
                    ? "text-icon"
                    : "text-tinactive transition-colors group-hover:text-thover"
                }
              />

              <span className="truncate">{item.label}</span>

              {showBadge && (
                <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <Separator className="my-5" />

      {/* YOUR COMMUNITIES */}
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        <div className="mb-3 flex items-center justify-between px-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Your communities
          </p>

          <Link
            href="/community"
            className="text-xs font-semibold text-link hover:underline"
          >
            See all
          </Link>
        </div>

        {joinedLoading && joinedCommunities.length === 0 ? (
          <div className="space-y-2.5 px-1">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="flex animate-pulse items-center gap-3 rounded-xl p-2"
              >
                <div className="h-9 w-9 rounded-full bg-muted" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-2/3 rounded bg-muted" />
                  <div className="h-2.5 w-1/3 rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : joinedCommunities.length > 0 ? (
          <div className="space-y-1">
            {joinedCommunities.slice(0, 5).map((community) => (
              <button
                key={community.id}
                type="button"
                onClick={() =>
                  router.push(
                    `/community/${encodeURIComponent(community.slug || community.id)}`,
                  )
                }
                className="flex min-h-11 w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-text-hover"
              >
                <Avatar className="h-9 w-9 shrink-0">
                  <AvatarFallback className="bg-card-section text-xs font-bold text-primary">
                    {community.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {community.name}
                  </p>

                  <p className="truncate text-xs text-muted-foreground">
                    {(community.member_count ?? 0).toLocaleString()} members
                    {community.my_role ? ` · ${community.my_role}` : ""}
                  </p>
                </div>
              </button>
            ))}
            {joinedError && (
              <button
                type="button"
                onClick={() => void reloadJoined()}
                className="w-full rounded-xl p-2 text-left text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Couldn&apos;t refresh. Tap to retry
              </button>
            )}
          </div>
        ) : joinedLoggedOut ? (
          <div className="rounded-xl bg-muted p-3 text-xs leading-5 text-muted-foreground">
            Log in to see communities you joined.
          </div>
        ) : joinedError ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs leading-5 text-destructive">
            {joinedError}
            <button
              type="button"
              onClick={() => void reloadJoined()}
              className="mt-1 block font-semibold underline"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="rounded-xl bg-muted p-3 text-xs leading-5 text-muted-foreground">
            You haven&apos;t joined any community yet.
            <Link
              href="/community"
              className="mt-1 block font-semibold text-link hover:underline"
            >
              Browse communities
            </Link>
          </div>
        )}
      </div>

      {/* BOTTOM */}
      <div className="mt-4 border-t border-border pt-3">
        <Link
          href="/settings"
          className={`group flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
            pathname === "/settings"
              ? "bg-card-section font-semibold text-tactive"
              : "text-tinactive hover:bg-text-hover hover:text-thover"
          }`}
        >
          <Settings
            size={19}
            aria-hidden="true"
            className={
              pathname === "/settings"
                ? "text-icon"
                : "text-tinactive transition-colors group-hover:text-thover"
            }
          />
          <span>Settings</span>
        </Link>
      </div>
    </div>
  );
};
export default Sidebar;
