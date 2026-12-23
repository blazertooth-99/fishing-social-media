"use client";

import { useRouter } from "next/navigation";
import {
  AtSign,
  Bell,
  CalendarDays,
  ChevronRight,
  Heart,
  MessageCircle,
  UserPlus,
} from "lucide-react";

import { formatRelativeTime } from "@/lib/api/posts";
import {
  getNotificationCommentId,
  getNotificationHref,
  getNotificationPostId,
  type ApiNotification,
} from "@/lib/api/notifications";

/** Human-readable action for a notification event type. */
export function describeNotificationEvent(eventType: string): string {
  switch (eventType.toUpperCase()) {
    case "LIKE":
      return "liked your post";
    case "COMMENT":
      return "commented on your post";
    case "FOLLOW":
      return "started following you";
    case "MENTION":
      return "mentioned you";
    case "EVENT_INVITE":
    case "EVENT_ACTIVITY":
      return "shared an event update";
    case "COMMUNITY_INVITE":
      return "invited you to a community";
    case "COMMUNITY_POST":
      return "posted in your community";
    default:
      return eventType
        .toLowerCase()
        .split("_")
        .filter(Boolean)
        .join(" ");
  }
}

function NotificationIcon({ eventType }: { eventType: string }) {
  const normalized = eventType.toUpperCase();
  const size = 18;
  const iconClass =
    normalized === "LIKE"
      ? "bg-destructive/15 text-destructive"
      : normalized.startsWith("EVENT")
        ? "bg-amber-500/15 text-amber-500"
        : "bg-card-section text-icon";

  const Icon =
    normalized === "LIKE"
      ? Heart
      : normalized === "COMMENT"
        ? MessageCircle
        : normalized === "FOLLOW"
          ? UserPlus
          : normalized === "MENTION"
            ? AtSign
            : normalized.startsWith("EVENT")
              ? CalendarDays
              : Bell;

  return (
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconClass}`}
    >
      <Icon size={size} />
    </span>
  );
}

function actorInitials(name: string) {
  return name
    .split(/[\s_]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function NotificationRow({
  notification,
  onMarkAsRead,
}: {
  notification: ApiNotification;
  onMarkAsRead: (id: string) => void;
}) {
  const router = useRouter();
  const actorName =
    notification.actor?.display_name ||
    notification.actor?.username ||
    "Someone";
  const actorUsername = notification.actor?.username ?? null;
  const unread = !notification.is_read;

  function handleClick() {
    onMarkAsRead(notification.id);
    const eventType = notification.event_type.toUpperCase();
    const targetsPost =
      getNotificationPostId(notification) ||
      getNotificationCommentId(notification);
    if (
      (eventType === "LIKE" ||
        eventType === "COMMENT" ||
        eventType === "REPLY") &&
      targetsPost
    ) {
      router.push(getNotificationHref(notification));
      return;
    }
    if (actorUsername) {
      router.push(`/users/${encodeURIComponent(actorUsername)}`);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      title={
        actorUsername
          ? `View @${actorUsername}'s profile`
          : describeNotificationEvent(notification.event_type)
      }
      className={`flex min-h-16 w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors ${
        unread
          ? "border-link/40 bg-card-section/60 hover:bg-card-section"
          : "border-border bg-card hover:bg-text-hover"
      }`}
    >
      {notification.actor ? (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
          {actorInitials(actorName)}
        </span>
      ) : (
        <NotificationIcon eventType={notification.event_type} />
      )}

      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-6 text-muted-foreground">
          <span className="font-semibold text-foreground">{actorName}</span>{" "}
          {describeNotificationEvent(notification.event_type)}
          <span className="ml-1.5 whitespace-nowrap text-xs text-muted-foreground">
            {formatRelativeTime(notification.created_at)}
          </span>
        </span>
        <span className="mt-0.5 block text-[11px] uppercase tracking-wide text-muted-foreground">
          {notification.event_type} · {notification.entity_type}
        </span>
      </span>

      {unread && (
        <span
          className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-link"
          aria-label="Unread"
        />
      )}
      {actorUsername && (
        <ChevronRight
          size={16}
          className="mt-1.5 shrink-0 text-muted-foreground"
          aria-hidden
        />
      )}
    </button>
  );
}
