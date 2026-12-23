"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CircleUserRound,
  Settings,
  Users,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { navigation } from "@/app/utils/constant";
import {
  NOTIFICATIONS_READ_EVENT,
  NOTIFICATION_RECEIVED_EVENT,
  getUnreadNotificationCount,
} from "@/lib/api/notifications";

export default function MobileBottomNav() {
  const router = useRouter();
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState(0);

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
      window.removeEventListener(
        NOTIFICATIONS_READ_EVENT,
        onNotificationsRead,
      );
      window.removeEventListener(
        NOTIFICATION_RECEIVED_EVENT,
        onNotificationsRead,
      );
    };
  }, [pathname]);

  const badgeLabel = unreadCount > 99 ? "99+" : String(unreadCount);
  const isMenuActive = ["/profile", "/notifications", "/community", "/settings"].some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-navigation/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-md items-center justify-between gap-1 py-1">
        {navigation.map((item) => {
          const Icon = item.icon;

          // POST BUTTON
          if (item.primary) {
            return (
              <Link
                key={item.label}
                href="/post"
                aria-label="Create post"
                className="flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1"
              >
                <span className="flex h-9 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-colors active:bg-primary-hover">
                  <Icon size={20} />
                </span>
                <span className="text-[11px] font-semibold text-primary dark:text-link">
                  {item.label}
                </span>
              </Link>
            );
          }

          // MENU DROPDOWN
          if (item.dropdown) {
            return (
              <DropdownMenu key={item.label}>
                <DropdownMenuTrigger
                  type="button"
                  aria-label="More menu"
                  className="group flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 outline-none"
                >
                  <span
                    className={`relative flex h-8 w-10 items-center justify-center rounded-xl transition-colors ${
                      isMenuActive
                        ? "bg-card-section text-icon"
                        : "text-tinactive group-hover:bg-text-hover group-hover:text-thover"
                    }`}
                  >
                    <Icon className="!size-5" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-white">
                        {badgeLabel}
                      </span>
                    )}
                  </span>

                  <span
                    className={`text-[11px] leading-none transition-colors ${
                      isMenuActive
                        ? "font-semibold text-tactive"
                        : "font-medium text-tinactive group-hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </span>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  side="top"
                  align="end"
                  sideOffset={10}
                  className="w-52 rounded-2xl border-border bg-popover shadow-lg"
                >
                  <DropdownMenuItem
                    className="min-h-11 cursor-pointer gap-3 rounded-xl px-3 py-2.5"
                    onClick={() => router.push("/profile")}
                  >
                    <CircleUserRound className="!size-[18px] text-icon" />
                    <span className="font-medium">Profile</span>
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    className="min-h-11 cursor-pointer gap-3 rounded-xl px-3 py-2.5"
                    onClick={() => router.push("/notifications")}
                  >
                    <Bell className="!size-[18px] text-icon" />
                    <span className="font-medium">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-bold text-white">
                        {badgeLabel}
                      </span>
                    )}
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    className="min-h-11 cursor-pointer gap-3 rounded-xl px-3 py-2.5"
                    onClick={() => router.push("/community")}
                  >
                    <Users className="!size-[18px] text-icon" />
                    <span className="font-medium">Community</span>
                  </DropdownMenuItem>

                  <DropdownMenuSeparator className="my-1" />

                  <DropdownMenuItem
                    className="min-h-11 cursor-pointer gap-3 rounded-xl px-3 py-2.5"
                    onClick={() => router.push("/settings")}
                  >
                    <Settings className="!size-[18px] text-icon" />
                    <span className="font-medium">Settings</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            );
          }

          // NORMAL LINK
          const isActive =
            Boolean(item.link) &&
            (pathname === item.link || pathname.startsWith(`${item.link}/`));

          return (
            <Link
              key={item.label}
              href={item.link || "/feed"}
              className="group flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1"
            >
              <span
                className={`flex h-8 w-10 items-center justify-center rounded-xl transition-colors ${
                  isActive
                    ? "bg-card-section text-icon"
                    : "text-tinactive group-hover:bg-text-hover group-hover:text-thover"
                }`}
              >
                <Icon className="!size-5" />
              </span>

              <span
                className={`text-[11px] leading-none transition-colors ${
                  isActive
                    ? "font-semibold text-tactive"
                    : "font-medium text-tinactive group-hover:text-foreground"
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
