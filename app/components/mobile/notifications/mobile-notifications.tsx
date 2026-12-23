"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Loader2, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import MobileHeader from "@/app/components/mobile/mobile-header";
import MobileBottomNav from "@/app/components/mobile/mobile-bottom-nav";
import { useNotifications } from "@/app/components/shared/notifications/use-notifications";
import { NotificationRow } from "@/app/components/shared/notifications/notification-widgets";
import type { NotificationFilter } from "@/lib/api/notifications";

const FILTERS: { value: NotificationFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
];

export default function MobileNotifications() {
  const router = useRouter();
  const {
    filter,
    changeFilter,
    items,
    loading,
    loadingMore,
    markingAll,
    error,
    hasMore,
    unauthorized,
    unreadVisibleCount,
    handleLoadMore,
    handleRetry,
    handleMarkAsRead,
    handleMarkAllAsRead,
  } = useNotifications();

  useEffect(() => {
    if (unauthorized) {
      router.replace("/login");
    }
  }, [unauthorized, router]);

  if (unauthorized) {
    return null;
  }

  return (
    <main className="min-h-dvh overflow-x-hidden bg-background pb-24 text-foreground">
      <MobileHeader />

      <header className="border-b border-border bg-card px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-link">Activity</p>
            <h1 className="text-xl font-bold leading-tight text-foreground">
              Notifications
            </h1>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleMarkAllAsRead}
            disabled={markingAll || unreadVisibleCount === 0}
            className="h-11 w-11 rounded-full text-foreground"
            aria-label="Mark all as read"
          >
            {markingAll ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <CheckCheck size={18} />
            )}
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => changeFilter(f.value)}
              className={`min-h-9 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                filter === f.value
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-background text-muted-foreground hover:bg-text-hover"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>

      <section className="mx-auto max-w-xl space-y-3 px-4 pt-4">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-2xl bg-muted"
            />
          ))
        ) : error ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-center">
            <p className="text-sm font-medium text-destructive">{error}</p>
            <Button
              type="button"
              variant="outline"
              onClick={handleRetry}
              className="mt-3 gap-2 rounded-xl"
            >
              <RefreshCw size={15} />
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-12 text-center">
            <Bell size={28} className="mx-auto text-muted-foreground" />
            <p className="mt-3 text-sm font-semibold text-foreground">
              No {filter === "all" ? "" : `${filter} `}notifications yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Likes, comments and follows will show up here.
            </p>
          </div>
        ) : (
          <>
            {items.map((n) => (
              <NotificationRow
                key={n.id}
                notification={n}
                onMarkAsRead={handleMarkAsRead}
              />
            ))}
            {hasMore && (
              <div className="pt-2 text-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="min-h-11 gap-2 rounded-xl border-border bg-card"
                >
                  {loadingMore && (
                    <Loader2 size={15} className="animate-spin" />
                  )}
                  Load more
                </Button>
              </div>
            )}
          </>
        )}
      </section>

      <MobileBottomNav />
    </main>
  );
}
