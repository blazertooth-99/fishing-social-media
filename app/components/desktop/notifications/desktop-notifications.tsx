"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Loader2, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import DesktopSidebar from "@/app/components/desktop/desktop-sidebar";
import { useNotifications } from "@/app/components/shared/notifications/use-notifications";
import { NotificationRow } from "@/app/components/shared/notifications/notification-widgets";
import type { NotificationFilter } from "@/lib/api/notifications";

const FILTERS: { value: NotificationFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
];

export default function DesktopNotifications() {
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
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto grid max-w-[1380px] grid-cols-[220px_minmax(0,1fr)] gap-6 px-4 py-6 lg:px-8 xl:grid-cols-[240px_minmax(0,680px)] xl:gap-8">
        <aside className="rounded-2xl border border-border bg-navigation">
          <DesktopSidebar />
        </aside>

        <section className="min-w-0">
          <div className="mx-auto max-w-[640px]">
            <header className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-link">
                Activity
              </p>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  Notifications
                </h1>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleMarkAllAsRead}
                  disabled={markingAll || unreadVisibleCount === 0}
                  className="min-h-10 gap-2 rounded-xl border-border bg-card text-foreground hover:bg-text-hover"
                >
                  {markingAll ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <CheckCheck size={15} />
                  )}
                  Mark all as read
                </Button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {FILTERS.map((f) => (
                  <Button
                    key={f.value}
                    type="button"
                    variant={filter === f.value ? "default" : "outline"}
                    onClick={() => changeFilter(f.value)}
                    className={`min-h-10 rounded-full px-4 py-1.5 text-sm ${
                      filter === f.value
                        ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                        : "border-border bg-card text-foreground hover:bg-text-hover"
                    }`}
                  >
                    {f.label}
                  </Button>
                ))}
              </div>
            </header>

            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-20 animate-pulse rounded-2xl bg-muted"
                  />
                ))}
              </div>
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
                <div className="space-y-3">
                  {items.map((n) => (
                    <NotificationRow
                      key={n.id}
                      notification={n}
                      onMarkAsRead={handleMarkAsRead}
                    />
                  ))}
                </div>
                {hasMore && (
                  <div className="mt-6 text-center">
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
          </div>
        </section>
      </div>
    </main>
  );
}
