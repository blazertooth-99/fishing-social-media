"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  CheckCheck,
  Laptop,
  LogOut,
  Moon,
  Ruler,
  Shield,
  Sun,
} from "lucide-react";

import { SettingsToggle } from "../components/settings-toggle";
import { Button } from "@/components/ui/button";
import {
  useTheme,
  type ThemeMode,
} from "@/app/components/providers/theme-provider";
import { api } from "@/lib/api";
import { markAllNotificationsAsRead } from "@/lib/api/notifications";
import {
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  type BrowserNotificationPermission,
} from "@/lib/browser-notifications";
import { updatePreferences, usePreferences } from "@/lib/preferences";

export function MoreSettingsSection() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { unitSystem, browserNotifications: browserNotifEnabled } =
    usePreferences();

  const [permissionState, setPermissionState] =
    useState<BrowserNotificationPermission>("default");
  const [markingRead, setMarkingRead] = useState(false);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = React.useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      setPermissionState(getBrowserNotificationPermission());
    });

    api
      .getSession()
      .then((res) => {
        setSessionEmail(res?.data?.email ?? null);
      })
      .catch(() => {});

    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  async function handleToggleBrowserNotifications(next: boolean) {
    if (next) {
      const perm = await requestBrowserNotificationPermission();
      setPermissionState(perm);
      if (perm !== "granted") {
        updatePreferences({ browserNotifications: false });
        showToast(
          perm === "denied"
            ? "Browser notifications blocked in browser settings"
            : "Browser notification permission not granted",
        );
        return;
      }
    }
    updatePreferences({ browserNotifications: next });
    showToast(
      next ? "Browser alerts enabled" : "Browser alerts disabled",
    );
  }

  async function handleMarkAllRead() {
    if (markingRead) return;
    try {
      setMarkingRead(true);
      const count = await markAllNotificationsAsRead();
      showToast(
        count > 0
          ? `Marked ${count} notification${count === 1 ? "" : "s"} as read`
          : "All notifications are already read",
      );
    } catch {
      showToast("Failed to mark notifications as read");
    } finally {
      setMarkingRead(false);
    }
  }

  async function handleLogout() {
    if (loggingOut) return;
    try {
      setLoggingOut(true);
      await api.logout();
    } catch {
      api.setSessionToken(null);
    } finally {
      setLoggingOut(false);
      router.replace("/login");
    }
  }

  const themeOptions: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Laptop },
  ];

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl border border-border bg-primary px-4 py-3 text-sm text-primary-foreground shadow-lg"
        >
          <Check size={16} className="text-[#9EEAFF]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. APPEARANCE (THEME SWITCHER) */}
      <h3 className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Appearance
      </h3>

      <div className="overflow-hidden rounded-2xl border border-border bg-card p-5">
        <p className="text-sm font-semibold text-foreground">App Theme</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Choose Light, Dark, or follow your device system theme.
        </p>

        <div className="mt-4 grid grid-cols-3 gap-3">
          {themeOptions.map((mode) => {
            const Icon = mode.icon;
            const isSelected = theme === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setTheme(mode.id);
                  showToast(`Theme set to ${mode.label}`);
                }}
                className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-2xl border p-4 text-center transition-colors ${
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground hover:bg-text-hover"
                }`}
              >
                <Icon size={20} />
                <span className="text-xs font-semibold">{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. NOTIFICATIONS */}
      <h3 className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Notifications
      </h3>

      <div className="overflow-hidden rounded-2xl border border-border bg-card divide-y divide-border">
        <div className="flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card-section text-icon">
              <Bell size={19} strokeWidth={1.8} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Browser Desktop Alerts
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Show realtime SSE alerts when likes, comments, or follows
                arrive (Permission: {permissionState}).
              </p>
            </div>
          </div>
          <SettingsToggle
            checked={browserNotifEnabled}
            onCheckedChange={(val) => void handleToggleBrowserNotifications(val)}
            ariaLabel="Toggle browser desktop alerts"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card-section text-icon">
              <CheckCheck size={19} strokeWidth={1.8} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Clear Unread Notifications
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Mark all current inbox notifications as read on the server.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={markingRead}
            onClick={() => void handleMarkAllRead()}
            className="min-h-10 rounded-full border-border text-xs font-semibold"
          >
            {markingRead ? "Updating..." : "Mark all read"}
          </Button>
        </div>
      </div>

      {/* 3. MEASUREMENT UNITS */}
      <h3 className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Logbook Units
      </h3>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card-section text-icon">
              <Ruler size={19} strokeWidth={1.8} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Catch Weight &amp; Length Units
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {unitSystem === "metric"
                  ? "Metric (kg, cm)"
                  : "Imperial (lbs, in)"}
              </p>
            </div>
          </div>

          <div className="flex rounded-xl border border-border bg-muted p-1">
            {(
              [
                { id: "metric", label: "Metric" },
                { id: "imperial", label: "Imperial" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  updatePreferences({ unitSystem: opt.id });
                  showToast(`Units switched to ${opt.label}`);
                }}
                className={`min-h-9 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                  unitSystem === opt.id
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. AUTHENTICATION & SESSION */}
      <h3 className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Session &amp; Security
      </h3>

      <div className="overflow-hidden rounded-2xl border border-border bg-card divide-y divide-border">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card-section text-icon">
              <Shield size={19} strokeWidth={1.8} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Google OAuth Session
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {sessionEmail
                  ? `Signed in as ${sessionEmail}`
                  : "Active server-side session"}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loggingOut}
            onClick={() => void handleLogout()}
            className="min-h-10 gap-1.5 rounded-full border-destructive/30 text-xs font-semibold text-destructive hover:bg-destructive/10"
          >
            <LogOut size={14} />
            {loggingOut ? "Signing out..." : "Sign out"}
          </Button>
        </div>
      </div>
    </div>
  );
}
