"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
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

import DesktopSidebar from "../desktop-sidebar";
import CommunityDetailTabs, {
  type CommunityDetailState,
} from "@/app/components/shared/community/community-detail-tabs";
import {
  CommunityAvatarBadge,
  MemberRow,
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

interface DesktopCommunityDetailProps {
  detail: CommunityDetailState;
  onOpenCreateEvent: () => void;
  onOpenReport: (target: ReportTarget) => void;
  onSelectHashtag: (tag: string) => void;
  onRequestLeave: () => void;
}

export default function DesktopCommunityDetail({
  detail,
  onOpenCreateEvent,
  onOpenReport,
  onSelectHashtag,
  onRequestLeave,
}: DesktopCommunityDetailProps) {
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
      window.setTimeout(() => setShareCopied(false), 2200);
    } catch {
      // Clipboard blocked
    }
  }

  const tabs: { id: CommunityDetailTab; label: string }[] = [
    {
      id: "posts",
      label: `Discussion (${community?.post_count ?? detail.posts.length})`,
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
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto grid max-w-[1380px] grid-cols-[220px_minmax(0,1fr)] gap-6 px-4 py-6 lg:px-8 xl:grid-cols-[240px_minmax(0,1fr)_310px] xl:gap-8">
        <aside className="rounded-2xl border border-border bg-navigation">
          <DesktopSidebar />
        </aside>

        <main className="min-w-0">
          <div className="mx-auto max-w-3xl space-y-4">
            <div>
              <Link
                href="/community"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-text-hover hover:text-foreground"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                All communities
              </Link>
            </div>

            {detail.loading ? (
              <div
                role="status"
                aria-live="polite"
                className="space-y-4"
              >
                <p className="text-xs font-medium text-muted-foreground">
                  Loading community...
                </p>
                <div className="animate-pulse rounded-2xl border border-border bg-card p-6">
                  <div className="flex items-start gap-4">
                    <div className="h-16 w-16 rounded-xl bg-muted" />
                    <div className="flex-1 space-y-2.5">
                      <div className="h-5 w-1/3 rounded bg-muted" />
                      <div className="h-3.5 w-1/2 rounded bg-muted" />
                      <div className="h-3.5 w-full rounded bg-muted" />
                    </div>
                  </div>
                </div>
              </div>
            ) : detail.notFound || !community ? (
              <div className="rounded-2xl border border-border bg-card p-10 text-center">
                <h1 className="text-base font-bold text-foreground">
                  Community not found
                </h1>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
                  This community handle does not exist or may have been removed.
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
                className="rounded-2xl border border-destructive/30 bg-card p-8 text-center"
              >
                <h1 className="text-base font-bold text-foreground">
                  Could not load community
                </h1>
                <p className="mt-1 text-xs text-muted-foreground">{detail.error}</p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void detail.reload()}
                  className="mt-4 min-h-11 gap-2 rounded-xl border-border text-xs font-semibold text-foreground hover:bg-text-hover"
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  Retry
                </Button>
              </div>
            ) : (
              <>
                <section className="overflow-hidden rounded-2xl border border-border bg-card">
                  <div className="h-14 border-b border-border bg-card-section" />
                  <div className="p-5 pt-0">
                    <div className="-mt-7 flex flex-wrap items-end justify-between gap-3">
                      <CommunityAvatarBadge
                        community={community}
                        size={64}
                        className="border-4 border-card shadow-xs"
                      />

                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        {canModerate && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={onOpenCreateEvent}
                            className="min-h-11 gap-1.5 rounded-xl border-border px-3.5 text-xs font-semibold text-foreground hover:bg-text-hover"
                          >
                            <CalendarPlus size={15} aria-hidden="true" />
                            Schedule event
                          </Button>
                        )}

                        {isOwner ? (
                          <span className="inline-flex min-h-11 items-center">
                            <RoleBadge role="OWNER" />
                          </span>
                        ) : isMember ? (
                          <Button
                            type="button"
                            variant="outline"
                            disabled={detail.membershipLoading}
                            onClick={onRequestLeave}
                            className="min-h-11 gap-1.5 rounded-xl border-border px-3.5 text-xs font-semibold text-foreground hover:bg-text-hover"
                          >
                            {detail.membershipLoading ? (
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
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            disabled={detail.membershipLoading}
                            onClick={() => void detail.handleJoin()}
                            className="min-h-11 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                          >
                            {detail.membershipLoading ? (
                              <Loader2
                                size={14}
                                className="animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              "Join community"
                            )}
                          </Button>
                        )}

                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => void handleShareCommunity()}
                          className="min-h-11 gap-1.5 rounded-xl border-border px-3 text-xs font-semibold text-foreground hover:bg-text-hover"
                        >
                          {shareCopied ? (
                            <>
                              <Check size={14} aria-hidden="true" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Share2 size={14} aria-hidden="true" />
                              Share
                            </>
                          )}
                        </Button>

                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                aria-label="More community actions"
                                className="h-11 w-11 rounded-xl border-border text-foreground hover:bg-text-hover"
                              />
                            }
                          >
                            <MoreHorizontal size={17} aria-hidden="true" />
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
                              <span>Refresh community</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => void handleShareCommunity()}
                              className="min-h-11 cursor-pointer gap-2 text-xs font-medium text-foreground"
                            >
                              <Link2 size={14} aria-hidden="true" />
                              <span>Copy link</span>
                            </DropdownMenuItem>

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
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl font-bold tracking-tight text-foreground">
                        {community.name}
                      </h1>
                      {(myRole === "ADMIN" || myRole === "MODERATOR") && (
                        <RoleBadge role={myRole} />
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="font-mono">@{community.slug}</span>
                      <span className="inline-flex items-center gap-1">
                        {isPrivate ? (
                          <Lock size={13} aria-hidden="true" />
                        ) : (
                          <Globe2 size={13} aria-hidden="true" />
                        )}
                        {isPrivate ? "Private" : "Public"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users size={13} aria-hidden="true" />
                        {(community.member_count ?? 0).toLocaleString()} members
                      </span>
                      <span>
                        {(
                          community.post_count ?? detail.posts.length
                        ).toLocaleString()}{" "}
                        posts
                      </span>
                      <span>
                        {(
                          community.event_count ?? detail.events.length
                        ).toLocaleString()}{" "}
                        events
                      </span>
                    </div>

                    {community.description && (
                      <p className="mt-3 text-sm leading-6 text-foreground/90">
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
                  </div>
                </section>

                <div
                  role="tablist"
                  aria-label="Community sections"
                  className="flex flex-wrap gap-1 rounded-2xl border border-border bg-card p-1.5 sm:grid sm:grid-cols-4"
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
                        className={`min-h-11 rounded-xl px-3 text-xs font-semibold transition-colors ${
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
          </div>
        </main>

        {community && !detail.loading && !detail.error && (
          <aside className="hidden min-w-0 xl:block">
            <div className="sticky top-6 space-y-5">
              <section className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-foreground">Events</h2>
                  <CalendarDays
                    size={16}
                    className="text-link"
                    aria-hidden="true"
                  />
                </div>

                {detail.events.length === 0 ? (
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">
                    No events scheduled for this community yet.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {detail.events.slice(0, 3).map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => detail.setTab("events")}
                        className="block w-full rounded-xl border border-border bg-background p-3 text-left transition-colors hover:bg-text-hover"
                      >
                        <p className="truncate text-xs font-bold text-foreground">
                          {ev.title}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {new Date(ev.starts_at).toLocaleDateString()} ·{" "}
                          {ev.status}
                        </p>
                      </button>
                    ))}
                  </div>
                )}

                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    canModerate && detail.events.length === 0
                      ? onOpenCreateEvent()
                      : detail.setTab("events")
                  }
                  className="mt-3 min-h-11 w-full rounded-xl border-border text-xs font-semibold text-foreground hover:bg-text-hover"
                >
                  {canModerate && detail.events.length === 0
                    ? "Schedule event"
                    : "Open events tab"}
                </Button>
              </section>

              <section className="rounded-2xl border border-border bg-card p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-foreground">
                      Members
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {(community.member_count ?? detail.members.length).toLocaleString()}{" "}
                      total
                    </p>
                  </div>
                  <Users
                    size={16}
                    className="text-link"
                    aria-hidden="true"
                  />
                </div>

                {detail.members.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No members listed.</p>
                ) : (
                  <div className="space-y-2">
                    {detail.members.slice(0, 5).map((m) => (
                      <MemberRow key={m.user_id} member={m} />
                    ))}
                  </div>
                )}

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => detail.setTab("members")}
                  className="mt-3 min-h-11 w-full rounded-xl border-border text-xs font-semibold text-foreground hover:bg-text-hover"
                >
                  View directory
                </Button>
              </section>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
