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
    <div className="min-h-screen bg-background pb-28">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-2.5 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <Link
              href="/community"
              aria-label="Back to communities"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-800 hover:bg-slate-100"
            >
              <ArrowLeft size={19} aria-hidden="true" />
            </Link>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">
                {community?.name ?? "Community"}
              </p>
              {community && (
                <p className="truncate font-mono text-xs text-slate-600">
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
                className="h-11 w-11 rounded-xl text-slate-800 hover:bg-slate-100"
              >
                {shareCopied ? (
                  <Check size={17} className="text-emerald-700" aria-hidden="true" />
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
                      className="h-11 w-11 rounded-xl text-slate-800 hover:bg-slate-100"
                    />
                  }
                >
                  <MoreHorizontal size={18} aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-48 rounded-xl border border-slate-200 bg-white"
                >
                  <DropdownMenuItem
                    onClick={() => void detail.reload()}
                    className="min-h-11 cursor-pointer gap-2 text-xs font-medium text-slate-800"
                  >
                    <RefreshCw size={14} aria-hidden="true" />
                    <span>Refresh</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => void handleShareCommunity()}
                    className="min-h-11 cursor-pointer gap-2 text-xs font-medium text-slate-800"
                  >
                    <Link2 size={14} aria-hidden="true" />
                    <span>Copy link</span>
                  </DropdownMenuItem>

                  {canModerate && (
                    <DropdownMenuItem
                      onClick={onOpenCreateEvent}
                      className="min-h-11 cursor-pointer gap-2 text-xs font-semibold text-slate-900"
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
                        className="min-h-11 cursor-pointer gap-2 text-xs font-semibold text-red-700"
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
                        className="min-h-11 cursor-pointer gap-2 text-xs font-medium text-red-700"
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
            <p className="px-1 text-xs font-medium text-slate-600">
              Loading community...
            </p>
            <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-start gap-3">
                <div className="h-14 w-14 rounded-xl bg-slate-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/2 rounded bg-slate-200" />
                  <div className="h-3 w-full rounded bg-slate-200" />
                </div>
              </div>
            </div>
          </div>
        ) : detail.notFound || !community ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <h1 className="text-base font-bold text-slate-900">
              Community not found
            </h1>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              This community does not exist or was removed.
            </p>
            <Link
              href="/community"
              className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-xs font-semibold text-white"
            >
              Browse communities
            </Link>
          </div>
        ) : detail.error ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-white p-6 text-center"
          >
            <h1 className="text-base font-bold text-slate-900">
              Could not load community
            </h1>
            <p className="mt-1 text-xs text-slate-600">{detail.error}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void detail.reload()}
              className="mt-3 min-h-11 gap-1.5 rounded-xl border-[#6E8296] text-xs font-semibold text-slate-800"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : (
          <>
            <section className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-start gap-3.5">
                <CommunityAvatarBadge community={community} size={52} />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h1 className="text-lg font-bold leading-snug text-slate-900">
                      {community.name}
                    </h1>
                    {(myRole === "OWNER" ||
                      myRole === "ADMIN" ||
                      myRole === "MODERATOR") && <RoleBadge role={myRole} />}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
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
                <p className="mt-3 text-xs leading-5 text-slate-700">
                  {community.description}
                </p>
              )}

              {detail.membershipError && (
                <p
                  role="alert"
                  className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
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
                        ? "min-h-11 flex-1 gap-1.5 rounded-xl border-[#6E8296] text-xs font-semibold text-slate-800"
                        : "min-h-11 flex-1 rounded-xl bg-primary text-xs font-semibold text-white hover:bg-[#1a526d]"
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
                          className="text-emerald-700"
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
                    className="min-h-11 flex-1 gap-1.5 rounded-xl border-[#6E8296] text-xs font-semibold text-slate-800"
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
              className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1"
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
                        ? "bg-primary text-white"
                        : "text-slate-700 hover:bg-slate-100"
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
