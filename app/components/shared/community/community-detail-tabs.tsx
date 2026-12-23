"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  CalendarPlus,
  Flag,
  Globe2,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";

import {
  CommunityEventCard,
  CommunityPostCard,
  MemberRow,
} from "@/app/components/shared/community/community-detail-widgets";
import CommunityPostComposer from "@/app/components/shared/community/community-post-composer";
import type { ReportTarget } from "@/app/components/shared/community/report-dialog";
import type {
  EventStatusFilter,
  useCommunityDetail,
} from "@/app/components/shared/community/use-community-detail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  canManageCommunity,
  isCommunityMember,
  isCommunityOwner,
} from "@/lib/api/communities";

export type CommunityDetailState = ReturnType<typeof useCommunityDetail>;

interface CommunityDetailTabsProps {
  detail: CommunityDetailState;
  onOpenCreateEvent: () => void;
  onOpenReport: (target: ReportTarget) => void;
  onSelectHashtag: (tag: string) => void;
  onRequestLeave: () => void;
}

type PostSortMode = "newest" | "active";
type MemberRoleFilter = "ALL" | "LEADERS" | "MEMBERS";

export default function CommunityDetailTabs({
  detail,
  onOpenCreateEvent,
  onOpenReport,
  onSelectHashtag,
  onRequestLeave,
}: CommunityDetailTabsProps) {
  const { community } = detail;
  const [postQuery, setPostQuery] = useState("");
  const [postSort, setPostSort] = useState<PostSortMode>("newest");
  const [memberQuery, setMemberQuery] = useState("");
  const [memberRoleFilter, setMemberRoleFilter] =
    useState<MemberRoleFilter>("ALL");

  const isMember = community
    ? isCommunityMember(community, detail.currentUserId)
    : false;
  const isOwner = isCommunityOwner(community, detail.currentUserId);
  const canModerate = canManageCommunity(community, detail.currentUserId);

  const memberRoleByUserId = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of detail.members) {
      map.set(m.user_id, m.role);
    }
    return map;
  }, [detail.members]);

  const displayedPosts = useMemo(() => {
    const q = postQuery.trim().toLowerCase();
    const list = q
      ? detail.posts.filter(
          (p) =>
            p.content.toLowerCase().includes(q) ||
            p.author_display_name.toLowerCase().includes(q) ||
            p.author_username.toLowerCase().includes(q),
        )
      : detail.posts;

    if (postSort === "active") {
      return [...list].sort((a, b) => {
        const scoreA = (a.like_count ?? 0) + (a.comment_count ?? 0);
        const scoreB = (b.like_count ?? 0) + (b.comment_count ?? 0);
        if (scoreB !== scoreA) return scoreB - scoreA;
        return (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0);
      });
    }
    return list;
  }, [detail.posts, postQuery, postSort]);

  const filteredMembers = useMemo(() => {
    const q = memberQuery.trim().toLowerCase();
    return detail.members.filter((m) => {
      const roleUpper = String(m.role || "MEMBER").toUpperCase();
      if (memberRoleFilter === "LEADERS") {
        if (
          roleUpper !== "OWNER" &&
          roleUpper !== "ADMIN" &&
          roleUpper !== "MODERATOR"
        ) {
          return false;
        }
      } else if (memberRoleFilter === "MEMBERS") {
        if (
          roleUpper === "OWNER" ||
          roleUpper === "ADMIN" ||
          roleUpper === "MODERATOR"
        ) {
          return false;
        }
      }

      if (!q) return true;
      return (
        (m.display_name || "").toLowerCase().includes(q) ||
        m.username.toLowerCase().includes(q)
      );
    });
  }, [detail.members, memberQuery, memberRoleFilter]);

  const leaders = useMemo(
    () =>
      detail.members.filter((m) => {
        const r = String(m.role || "").toUpperCase();
        return r === "OWNER" || r === "ADMIN" || r === "MODERATOR";
      }),
    [detail.members],
  );

  if (!community) return null;
  const communityKey = community.slug || community.id;
  const isPrivate =
    String(community.visibility || "PUBLIC").toUpperCase() === "PRIVATE";
  const createdDate = community.created_at
    ? new Date(community.created_at).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  if (detail.tab === "posts") {
    return (
      <div className="space-y-4">
        {isMember ? (
          <CommunityPostComposer
            communityIdOrSlug={communityKey}
            communityName={community.name}
            onPostCreated={detail.handlePostCreated}
          />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
            <div>
              <p className="text-sm font-semibold text-foreground">
                Join {community.name} to post in discussions
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Members can share catch updates, ask questions, and reply to
                threads.
              </p>
            </div>
            <Button
              type="button"
              disabled={detail.membershipLoading}
              onClick={() => void detail.handleJoin()}
              className="min-h-11 shrink-0 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              {detail.membershipLoading ? (
                <Loader2
                  size={15}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                "Join community"
              )}
            </Button>
          </div>
        )}

        {detail.posts.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3">
            <div className="relative min-w-[180px] flex-1">
              <label htmlFor="community-post-filter" className="sr-only">
                Search posts in {community.name}
              </label>
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="community-post-filter"
                value={postQuery}
                onChange={(e) => setPostQuery(e.target.value)}
                placeholder="Filter posts in this group..."
                className="min-h-11 rounded-xl border-border bg-background pl-9 pr-10 text-xs text-foreground focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-ring"
              />
              {postQuery && (
                <button
                  type="button"
                  onClick={() => setPostQuery("")}
                  aria-label="Clear post filter"
                  className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>

            <div>
              <label htmlFor="community-post-sort" className="sr-only">
                Sort posts
              </label>
              <select
                id="community-post-sort"
                value={postSort}
                onChange={(e) => setPostSort(e.target.value as PostSortMode)}
                className="min-h-11 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="newest">Newest first</option>
                <option value="active">Most engagement</option>
              </select>
            </div>
          </div>
        )}

        {displayedPosts.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <p className="text-sm font-bold text-foreground">
              {detail.posts.length === 0
                ? "No discussions posted yet"
                : "No posts match your search"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {detail.posts.length === 0
                ? isMember
                  ? "Use the composer above to publish the first post."
                  : "Join this community to start the first discussion."
                : "Clear the search filter to see all posts in this group."}
            </p>
            {detail.posts.length > 0 && postQuery && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setPostQuery("")}
                className="mt-3 min-h-11 rounded-xl border-border text-xs font-semibold text-foreground hover:bg-text-hover"
              >
                Clear search
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {displayedPosts.map((post) => (
              <CommunityPostCard
                key={post.id}
                post={post}
                communitySlug={communityKey}
                currentUserId={detail.currentUserId}
                canModerate={canModerate}
                authorRole={
                  memberRoleByUserId.get(post.author_id) ??
                  (community.creator_id === post.author_id ? "OWNER" : null)
                }
                onPostUpdated={detail.handlePostUpdated}
                onPostDeleted={detail.handlePostDeleted}
                onReport={onOpenReport}
                onSelectHashtag={onSelectHashtag}
              />
            ))}

            {detail.postsHasMore && !postQuery && (
              <Button
                type="button"
                variant="outline"
                disabled={detail.loadingMorePosts}
                onClick={() => void detail.loadMorePosts()}
                className="min-h-11 w-full gap-2 rounded-xl border-border bg-card text-xs font-semibold text-foreground hover:bg-text-hover"
              >
                {detail.loadingMorePosts && (
                  <Loader2
                    size={14}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                )}
                {detail.loadingMorePosts ? "Loading..." : "Load more posts"}
              </Button>
            )}
          </div>
        )}
      </div>
    );
  }

  if (detail.tab === "events") {
    const filterOptions: { id: EventStatusFilter; label: string }[] = [
      { id: "ALL", label: "All" },
      { id: "UPCOMING", label: "Upcoming" },
      { id: "ENDED", label: "Past" },
    ];

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3">
          <div
            role="tablist"
            aria-label="Event status filter"
            className="inline-flex rounded-xl bg-muted p-1"
          >
            {filterOptions.map((opt) => {
              const selected = detail.eventStatusFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => void detail.handleChangeEventFilter(opt.id)}
                  className={`min-h-11 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                    selected
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => void detail.reloadEvents()}
              aria-label="Refresh events"
              className="h-11 w-11 rounded-xl text-foreground hover:bg-text-hover"
            >
              <RefreshCw
                size={15}
                className={detail.eventsLoading ? "animate-spin" : ""}
                aria-hidden="true"
              />
            </Button>

            {canModerate && (
              <Button
                type="button"
                onClick={onOpenCreateEvent}
                className="min-h-11 gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                <CalendarPlus size={15} aria-hidden="true" />
                Schedule event
              </Button>
            )}
          </div>
        </div>

        {detail.eventsLoading && detail.events.length === 0 ? (
          <div className="space-y-3" role="status" aria-live="polite">
            <p className="px-1 text-xs font-medium text-muted-foreground">
              Loading community events...
            </p>
            {[0, 1].map((i) => (
              <div
                key={i}
                className="animate-pulse rounded-2xl border border-border bg-card p-5"
              >
                <div className="h-4 w-1/3 rounded bg-muted" />
                <div className="mt-2 h-3 w-2/3 rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : detail.eventsError ? (
          <div
            role="alert"
            className="rounded-2xl border border-destructive/30 bg-card p-6 text-center"
          >
            <p className="text-sm font-bold text-foreground">
              Could not load events
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{detail.eventsError}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void detail.reloadEvents()}
              className="mt-3 min-h-11 gap-1.5 rounded-xl border-border text-xs font-semibold text-foreground hover:bg-text-hover"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : detail.events.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-card-section text-link">
              <CalendarDays size={22} aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-bold text-foreground">
              {detail.eventStatusFilter === "ALL"
                ? "No events scheduled yet"
                : `No ${detail.eventStatusFilter.toLowerCase()} events`}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {canModerate
                ? "Schedule a group trip, meetup, or tournament for your members."
                : detail.eventStatusFilter !== "ALL"
                  ? "Switch filter to All to view past or other community events."
                  : "Community admins and moderators can post upcoming trips and tournaments here."}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {detail.eventStatusFilter !== "ALL" && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void detail.handleChangeEventFilter("ALL")}
                  className="min-h-11 rounded-xl border-border text-xs font-semibold text-foreground hover:bg-text-hover"
                >
                  Show all events
                </Button>
              )}
              {canModerate && (
                <Button
                  type="button"
                  onClick={onOpenCreateEvent}
                  className="min-h-11 gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                >
                  <Plus size={14} aria-hidden="true" />
                  Schedule event
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {detail.events.map((ev) => (
              <CommunityEventCard
                key={ev.id}
                event={ev}
                communitySlug={communityKey}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (detail.tab === "members") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3">
          <div className="relative min-w-[180px] flex-1">
            <label htmlFor="community-member-search" className="sr-only">
              Search community members
            </label>
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="community-member-search"
              value={memberQuery}
              onChange={(e) => setMemberQuery(e.target.value)}
              placeholder="Search members by name or @username..."
              className="min-h-11 rounded-xl border-border bg-background pl-9 pr-10 text-xs text-foreground focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-ring"
            />
            {memberQuery && (
              <button
                type="button"
                onClick={() => setMemberQuery("")}
                aria-label="Clear member search"
                className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          <div>
            <label htmlFor="community-member-role" className="sr-only">
              Filter members by role
            </label>
            <select
              id="community-member-role"
              value={memberRoleFilter}
              onChange={(e) =>
                setMemberRoleFilter(e.target.value as MemberRoleFilter)
              }
              className="min-h-11 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ALL">All roles ({detail.members.length})</option>
              <option value="LEADERS">Admins & moderators</option>
              <option value="MEMBERS">Members</option>
            </select>
          </div>
        </div>

        {filteredMembers.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-card-section text-link">
              <Users size={22} aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-bold text-foreground">
              {detail.members.length === 0
                ? "No members listed yet"
                : "No members match your filter"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {detail.members.length === 0
                ? "Join this community to appear in the member directory."
                : "Reset the search query or role filter to view all members."}
            </p>
            {detail.members.length > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setMemberQuery("");
                  setMemberRoleFilter("ALL");
                }}
                className="mt-3 min-h-11 rounded-xl border-border text-xs font-semibold text-foreground hover:bg-text-hover"
              >
                Reset member filter
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredMembers.map((member) => (
              <MemberRow
                key={member.user_id}
                member={member}
                currentUserId={detail.currentUserId}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-sm font-bold text-foreground">
          About {community.name}
        </h2>
        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-foreground/90">
          {community.description?.trim() ||
            "No description has been added by the community owner yet."}
        </p>

        <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-4 text-xs sm:grid-cols-2">
          <div className="rounded-xl border border-border/60 bg-background p-3">
            <dt className="font-semibold text-muted-foreground">Visibility</dt>
            <dd className="mt-1 flex items-center gap-1.5 text-foreground">
              {isPrivate ? (
                <>
                  <Lock size={13} aria-hidden="true" />
                  <span>Private community</span>
                </>
              ) : (
                <>
                  <Globe2 size={13} aria-hidden="true" />
                  <span>Public community</span>
                </>
              )}
            </dd>
          </div>

          <div className="rounded-xl border border-border/60 bg-background p-3">
            <dt className="font-semibold text-muted-foreground">Handle</dt>
            <dd className="mt-1 font-mono text-foreground">@{community.slug}</dd>
          </div>

          <div className="rounded-xl border border-border/60 bg-background p-3">
            <dt className="font-semibold text-muted-foreground">Activity</dt>
            <dd className="mt-1 text-foreground">
              {(community.member_count ?? 0).toLocaleString()} members ·{" "}
              {(community.post_count ?? detail.posts.length).toLocaleString()}{" "}
              posts ·{" "}
              {(
                community.event_count ?? detail.events.length
              ).toLocaleString()}{" "}
              events
            </dd>
          </div>

          {createdDate && (
            <div className="rounded-xl border border-border/60 bg-background p-3">
              <dt className="font-semibold text-muted-foreground">Created</dt>
              <dd className="mt-1 text-foreground">{createdDate}</dd>
            </div>
          )}
        </dl>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
          {isMember && !isOwner && (
            <Button
              type="button"
              variant="outline"
              disabled={detail.membershipLoading}
              onClick={onRequestLeave}
              className="min-h-11 rounded-xl border-destructive/40 text-xs font-semibold text-destructive hover:bg-destructive/10"
            >
              Leave community
            </Button>
          )}

          {!isOwner && (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                onOpenReport({
                  type: "COMMUNITY",
                  id: community.id,
                  label: community.name,
                })
              }
              className="min-h-11 gap-1.5 rounded-xl border-border text-xs font-semibold text-foreground hover:bg-text-hover"
            >
              <Flag size={14} aria-hidden="true" />
              Report community
            </Button>
          )}
        </div>
      </section>

      {leaders.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-sm font-bold text-foreground">
            Admins & moderators ({leaders.length})
          </h2>
          <div className="mt-3 space-y-2">
            {leaders.map((leader) => (
              <MemberRow
                key={leader.user_id}
                member={leader}
                currentUserId={detail.currentUserId}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
