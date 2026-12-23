"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Flag,
  Globe2,
  Link2,
  Loader2,
  Lock,
  LogOut,
  MoreHorizontal,
  RefreshCw,
  Share2,
  Users,
} from "lucide-react";

import MobileBottomNav from "@/app/components/mobile/mobile-bottom-nav";
import CommunityDetailTabs, {
  type CommunityDetailState,
} from "@/app/components/shared/community/community-detail-tabs";
import {
  CommunityAvatarBadge,
  RoleBadge,
} from "@/app/components/shared/community/community-detail-widgets";
import type { ReportTarget } from "@/app/components/shared/community/report-dialog";
import type { CommunityDetailTab } from "@/app/components/shared/community/use-community-detail";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  canManageCommunity,
  isCommunityMember,
  isCommunityOwner,
} from "@/lib/api/communities";

interface MobileCommunityDetailProps {
  detail: CommunityDetailState;
  onOpenCreateEvent: () => void;
  onOpenReport: (target: ReportTarget) => void;
  onSelectHashtag: (tag: string) => void;
  onRequestLeave: () => void;
}

export default function MobileCommunityDetail({
  detail,
  onOpenCreateEvent,
  onOpenReport,
  onSelectHashtag,
  onRequestLeave,
}: MobileCommunityDetailProps) {
  const { community } = detail;
  const [shareCopied, setShareCopied] = useState(false);

  const isMember = community
    ? isCommunityMember(community, detail.currentUserId)
    : false;
  const isOwner = isCommunityOwner(community, detail.currentUserId);
  const canModerate = canManageCommunity(community, detail.currentUserId);
  const myRole = (
    community?.my_role ?? (isOwner ? "OWNER" : "")
  ).toUpperCase();
  const isPrivate =
    String(community?.visibility || "PUBLIC").toUpperCase() === "PRIVATE";

  async function handleShareCommunity() {
    if (!community || typeof window === "undefined") return;
    const url = `${window.location.origin}/community/${encodeURIComponent(community.slug || community.id)}`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: community.name, url });
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  }

  const tabs: { id: CommunityDetailTab; label: string }[] = [
    {
      id: "posts",
      label: `Posts (${community?.post_count ?? detail.posts.length})`,
    },
    {
      id: "events",
      label: `Events (${community?.event_count ?? detail.events.length})`,
    },
    {
      id: "members",
      label: `Members (${community?.member_count ?? detail.members.length})`,
    },
    { id: "about", label: "About" },
  ];

  return (
    <div className="min-h-dvh overflow-x-hidden bg-background pb-28 text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-navigation/95 px-2.5 py-2 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <Link
              href="/community"
              aria-label="Back to communities"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-foreground hover:bg-text-hover"
            >
              <ArrowLeft size={19} aria-hidden="true" />
            </Link>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-foreground">
                {community?.name ?? "Community"}
              </p>
              {community && (
                <p className="truncate font-mono text-xs text-muted-foreground">
                  @{community.slug}
                </p>
              )}
            </div>
          </div>

          {community && (
            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => void handleShareCommunity()}
                aria-label={shareCopied ? "Link copied" : "Share community"}
                className="h-11 w-11 rounded-xl text-foreground hover:bg-text-hover"
              >
                {shareCopied ? (
                  <Check size={17} className="text-icon" aria-hidden="true" />
                ) : (
                  <Share2 size={17} aria-hidden="true" />
                )}
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Community options"
                      className="h-11 w-11 rounded-xl text-foreground hover:bg-text-hover"
                    />
                  }
                >
                  <MoreHorizontal size={18} aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-48 rounded-xl border border-border bg-popover text-popover-foreground"
                >
                  <DropdownMenuItem
                    onClick={() => void detail.reload()}
                    className="min-h-11 cursor-pointer gap-2 text-xs font-medium text-foreground"
                  >
                    <RefreshCw size={14} aria-hidden="true" />
                    <span>Refresh</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => void handleShareCommunity()}
                    className="min-h-11 cursor-pointer gap-2 text-xs font-medium text-foreground"
                  >
                    <Link2 size={14} aria-hidden="true" />
                    <span>Copy link</span>
                  </DropdownMenuItem>

                  {canModerate && (
                    <DropdownMenuItem
                      onClick={onOpenCreateEvent}
                      className="min-h-11 cursor-pointer gap-2 text-xs font-semibold text-foreground"
                    >
                      <CalendarPlus size={14} aria-hidden="true" />
                      <span>Schedule event</span>
                    </DropdownMenuItem>
                  )}

                  {isMember && !isOwner && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={onRequestLeave}
                        className="min-h-11 cursor-pointer gap-2 text-xs font-semibold text-destructive"
                      >
                        <LogOut size={14} aria-hidden="true" />
                        <span>Leave community</span>
                      </DropdownMenuItem>
                    </>
                  )}

                  {!isOwner && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() =>
                          onOpenReport({
                            type: "COMMUNITY",
                            id: community.id,
                            label: community.name,
                          })
                        }
                        className="min-h-11 cursor-pointer gap-2 text-xs font-medium text-destructive"
                      >
                        <Flag size={14} aria-hidden="true" />
                        <span>Report community</span>
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      </header>

      <main className="space-y-3 px-3.5 pt-3.5">
        {detail.loading ? (
          <div className="space-y-3" role="status" aria-live="polite">
            <p className="px-1 text-xs font-medium text-muted-foreground">
              Loading community...
            </p>
            <div className="animate-pulse rounded-2xl border border-border bg-card p-4">
              <div className="flex items-start gap-3">
                <div className="h-14 w-14 rounded-xl bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/2 rounded bg-muted" />
                  <div className="h-3 w-full rounded bg-muted" />
                </div>
              </div>
            </div>
          </div>
        ) : detail.notFound || !community ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <h1 className="text-base font-bold text-foreground">
              Community not found
            </h1>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              This community does not exist or was removed.
            </p>
            <Link
              href="/community"
              className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              Browse communities
            </Link>
          </div>
        ) : detail.error ? (
          <div
            role="alert"
            className="rounded-2xl border border-destructive/30 bg-card p-6 text-center"
          >
            <h1 className="text-base font-bold text-foreground">
              Could not load community
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">{detail.error}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void detail.reload()}
              className="mt-3 min-h-11 gap-1.5 rounded-xl border-border text-xs font-semibold text-foreground hover:bg-text-hover"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : (
          <>
            <section className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-start gap-3.5">
                <CommunityAvatarBadge community={community} size={52} />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h1 className="text-lg font-bold leading-snug text-foreground">
                      {community.name}
                    </h1>
                    {(myRole === "OWNER" ||
                      myRole === "ADMIN" ||
                      myRole === "MODERATOR") && <RoleBadge role={myRole} />}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      {isPrivate ? (
                        <Lock size={12} aria-hidden="true" />
                      ) : (
                        <Globe2 size={12} aria-hidden="true" />
                      )}
                      {isPrivate ? "Private" : "Public"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users size={12} aria-hidden="true" />
                      {(community.member_count ?? 0).toLocaleString()} members
                    </span>
                    <span>
                      {(
                        community.post_count ?? detail.posts.length
                      ).toLocaleString()}{" "}
                      posts
                    </span>
                  </div>
                </div>
              </div>

              {community.description && (
                <p className="mt-3 text-xs leading-5 text-foreground/90">
                  {community.description}
                </p>
              )}

              {detail.membershipError && (
                <p
                  role="alert"
                  className="mt-3 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
                >
                  {detail.membershipError}
                </p>
              )}

              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                {!isOwner && (
                  <Button
                    type="button"
                    variant={isMember ? "outline" : "default"}
                    disabled={detail.membershipLoading}
                    onClick={() =>
                      isMember ? onRequestLeave() : void detail.handleJoin()
                    }
                    className={
                      isMember
                        ? "min-h-11 flex-1 gap-1.5 rounded-xl border-border text-xs font-semibold text-foreground hover:bg-text-hover"
                        : "min-h-11 flex-1 rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                    }
                  >
                    {detail.membershipLoading ? (
                      <Loader2
                        size={14}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                    ) : isMember ? (
                      <>
                        <Check
                          size={14}
                          className="text-icon"
                          aria-hidden="true"
                        />
                        Joined
                      </>
                    ) : (
                      "Join community"
                    )}
                  </Button>
                )}

                {canModerate && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onOpenCreateEvent}
                    className="min-h-11 flex-1 gap-1.5 rounded-xl border-border text-xs font-semibold text-foreground hover:bg-text-hover"
                  >
                    <CalendarPlus size={14} aria-hidden="true" />
                    Schedule event
                  </Button>
                )}
              </div>
            </section>

            <div
              role="tablist"
              aria-label="Community sections"
              className="flex gap-1 overflow-x-auto rounded-2xl border border-border bg-card p-1"
            >
              {tabs.map((item) => {
                const active = detail.tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => detail.setTab(item.id)}
                    className={`min-h-11 flex-1 shrink-0 whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-text-hover hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <CommunityDetailTabs
              detail={detail}
              onOpenCreateEvent={onOpenCreateEvent}
              onOpenReport={onOpenReport}
              onSelectHashtag={onSelectHashtag}
              onRequestLeave={onRequestLeave}
            />
          </>
        )}
      </main>

      <MobileBottomNav />
    </div>
  );
}
