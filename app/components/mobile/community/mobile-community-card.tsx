"use client";

import Link from "next/link";
import {
  CalendarDays,
  Check,
  Globe2,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  Users,
} from "lucide-react";

import {
  CommunityAvatarBadge,
  RoleBadge,
} from "@/app/components/shared/community/community-detail-widgets";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  isCommunityMember,
  isCommunityOwner,
  type ApiCommunity,
} from "@/lib/api/communities";

interface CommunityListCardProps {
  community: ApiCommunity;
  currentUserId?: string | null;
  mutating?: boolean;
  onJoin: (community: ApiCommunity) => void;
  onLeave: (community: ApiCommunity) => void;
}

export default function CommunityListCard({
  community,
  currentUserId,
  mutating = false,
  onJoin,
  onLeave,
}: CommunityListCardProps) {
  const href = `/community/${encodeURIComponent(community.slug || community.id)}`;
  const isOwner = isCommunityOwner(community, currentUserId);
  const isMember = isCommunityMember(community, currentUserId);
  const roleUpper =
    typeof community.my_role === "string"
      ? community.my_role.toUpperCase()
      : isOwner
        ? "OWNER"
        : "";
  const isPrivate =
    String(community.visibility || "PUBLIC").toUpperCase() === "PRIVATE";

  return (
    <article className="rounded-2xl border border-border bg-card p-4 transition-colors hover:border-link/40 sm:p-5">
      <div className="flex items-start justify-between gap-3.5">
        <Link
          href={href}
          className="group flex min-w-0 flex-1 items-start gap-3.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <CommunityAvatarBadge community={community} size={48} />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-bold text-foreground group-hover:text-link">
                {community.name}
              </h2>
              {(roleUpper === "OWNER" ||
                roleUpper === "ADMIN" ||
                roleUpper === "MODERATOR") && <RoleBadge role={roleUpper} />}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="font-mono">@{community.slug}</span>
              <span className="inline-flex items-center gap-1">
                <Users size={13} aria-hidden="true" />
                {(community.member_count ?? 0).toLocaleString()}{" "}
                {community.member_count === 1 ? "member" : "members"}
              </span>
              <span className="inline-flex items-center gap-1">
                {isPrivate ? (
                  <Lock size={12} aria-hidden="true" />
                ) : (
                  <Globe2 size={12} aria-hidden="true" />
                )}
                {isPrivate ? "Private" : "Public"}
              </span>
              {typeof community.post_count === "number" &&
                community.post_count > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare size={12} aria-hidden="true" />
                    {community.post_count.toLocaleString()} posts
                  </span>
                )}
              {typeof community.event_count === "number" &&
                community.event_count > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={12} aria-hidden="true" />
                    {community.event_count.toLocaleString()} events
                  </span>
                )}
            </div>

            <p className="mt-2 line-clamp-2 text-sm leading-5 text-muted-foreground">
              {community.description?.trim() ||
                "Open community to view discussions, events, and members."}
            </p>
          </div>
        </Link>

        <div className="shrink-0">
          {isOwner ? (
            <Link
              href={href}
              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-muted px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-text-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Manage
            </Link>
          ) : isMember ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    disabled={mutating}
                    className="min-h-11 gap-1.5 rounded-xl border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-text-hover"
                  />
                }
              >
                {mutating ? (
                  <Loader2
                    size={14}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Check
                    size={14}
                    className="text-icon"
                    aria-hidden="true"
                  />
                )}
                Joined
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-44 rounded-xl border border-border bg-popover"
              >
                <DropdownMenuItem
                  render={<Link href={href} />}
                  className="min-h-11 cursor-pointer text-xs font-medium text-foreground"
                >
                  Open discussion
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => onLeave(community)}
                  className="min-h-11 cursor-pointer gap-2 text-xs font-semibold text-destructive"
                >
                  <LogOut size={14} aria-hidden="true" />
                  <span>Leave community</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              type="button"
              disabled={mutating}
              onClick={() => onJoin(community)}
              className="min-h-11 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
            >
              {mutating ? (
                <Loader2
                  size={14}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                "Join"
              )}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
