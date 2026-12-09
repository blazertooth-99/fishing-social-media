"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Heart,
  MapPin,
  MessageCircle,
  Plus,
  RefreshCw,
  UserRound,
  Users,
  Waves,
} from "lucide-react";

import {
  CommunityAvatarBadge,
  RoleBadge,
  communityInitials,
} from "@/app/components/shared/community/community-detail-widgets";
import {
  useTrendingContent,
  type TrendingPerson,
} from "@/app/components/shared/community/use-trending-content";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { ApiCommunity } from "@/lib/api/communities";
import { formatSpotRating } from "@/lib/api/fishing-spots";
import { getAvatarUrl } from "@/lib/api/media";
import { resolveMediaUrl, type ApiPost } from "@/lib/api/posts";

type TrendingTab = "communities" | "posts" | "people" | "spots";

const TRENDING_TABS = [
  { id: "communities" as const, label: "Groups", icon: Users },
  { id: "posts" as const, label: "Posts", icon: MessageCircle },
  { id: "people" as const, label: "Anglers", icon: UserRound },
  { id: "spots" as const, label: "Spots", icon: MapPin },
];

interface DesktopCommunityRightSidebarProps {
  joined: ApiCommunity[];
  joinedLoading: boolean;
  joinedError: string | null;
  isLoggedOut: boolean;
  onReloadJoined: () => void;
  onCreateCommunity: () => void;
  onFocusSearch?: () => void;
}

function PersonAvatar({ person }: { person: TrendingPerson }) {
  const src = getAvatarUrl(person.avatarMediaId);
  return (
    <Avatar className="h-9 w-9 shrink-0 border border-slate-200">
      {src && <AvatarImage src={src} alt={person.displayName} />}
      <AvatarFallback className="bg-[#E5F9FF] text-xs font-bold text-[#123C50]">
        {communityInitials(person.displayName || person.username)}
      </AvatarFallback>
    </Avatar>
  );
}

function PostThumbnail({ post }: { post: ApiPost }) {
  const media = post.media?.[0];
  const src = media
    ? resolveMediaUrl(media.thumbnail_url || media.display_url)
    : null;

  if (!src) {
    return (
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-700"
      >
        <MessageCircle size={15} />
      </span>
    );
  }

  return (
    <span className="relative block h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
      <Image
        src={src}
        alt=""
        width={36}
        height={36}
        className="h-full w-full object-cover"
        unoptimized
      />
    </span>
  );
}

function SidebarSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2.5" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex animate-pulse items-center gap-3 py-1">
          <div className="h-9 w-9 rounded-lg bg-slate-200" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 w-2/3 rounded bg-slate-200" />
            <div className="h-2.5 w-1/2 rounded bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function DesktopCommunityRightSidebar({
  joined,
  joinedLoading,
  joinedError,
  isLoggedOut,
  onReloadJoined,
  onCreateCommunity,
  onFocusSearch,
}: DesktopCommunityRightSidebarProps) {
  const [activeTab, setActiveTab] = useState<TrendingTab>("communities");

  const {
    communities,
    posts,
    people,
    spots,
    errors,
    loading: trendingLoading,
    reload: reloadTrending,
  } = useTrendingContent(5);

  const joinedIds = useMemo(
    () => new Set(joined.map((c) => c.id)),
    [joined],
  );

  const activeError =
    activeTab === "communities"
      ? errors.communities
      : activeTab === "spots"
        ? errors.spots
        : errors.posts;

  const activeCount =
    activeTab === "communities"
      ? communities.length
      : activeTab === "posts"
        ? posts.length
        : activeTab === "people"
          ? people.length
          : spots.length;

  return (
    <div className="sticky top-6 space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Your communities
            </h2>
            <p className="text-xs text-slate-600">
              Groups you own or joined
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onReloadJoined}
            aria-label="Refresh your communities"
            className="h-11 w-11 rounded-xl text-slate-700 hover:bg-slate-100"
          >
            <RefreshCw
              size={15}
              className={joinedLoading ? "animate-spin" : ""}
              aria-hidden="true"
            />
          </Button>
        </div>

        {joinedLoading && joined.length === 0 ? (
          <SidebarSkeleton rows={3} />
        ) : joinedError && joined.length === 0 ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
          >
            <p>{joinedError}</p>
            <button
              type="button"
              onClick={onReloadJoined}
              className="mt-1 min-h-11 font-semibold underline"
            >
              Retry
            </button>
          </div>
        ) : joined.length > 0 ? (
          <div className="space-y-1">
            {joined.slice(0, 6).map((community) => {
              const role =
                typeof community.my_role === "string"
                  ? community.my_role.toUpperCase()
                  : "";
              return (
                <Link
                  key={community.id}
                  href={`/community/${encodeURIComponent(community.slug || community.id)}`}
                  className="flex min-h-11 items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#123C50]"
                >
                  <CommunityAvatarBadge community={community} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-semibold text-slate-900">
                        {community.name}
                      </span>
                      {(role === "OWNER" ||
                        role === "ADMIN" ||
                        role === "MODERATOR") && <RoleBadge role={role} />}
                    </span>
                    <span className="block truncate text-xs text-slate-600">
                      {(community.member_count ?? 0).toLocaleString()} members
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-semibold text-slate-800">
              {isLoggedOut
                ? "Log in to sync your groups"
                : "You have not joined a group yet"}
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              {isLoggedOut
                ? "Sign in to join discussions and save shortcuts here."
                : "Join any group from the list or create your own."}
            </p>
            {isLoggedOut ? (
              <Link
                href="/login"
                className="mt-2.5 inline-flex min-h-11 items-center rounded-xl bg-primary px-3.5 text-xs font-semibold text-white hover:bg-[#1a526d]"
              >
                Log in
              </Link>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={onFocusSearch}
                className="mt-2.5 min-h-11 rounded-xl border-[#6E8296] text-xs font-semibold text-slate-800"
              >
                Find a group
              </Button>
            )}
          </div>
        )}

        <Button
          type="button"
          onClick={onCreateCommunity}
          className="mt-3 min-h-11 w-full gap-1.5 rounded-xl bg-primary text-xs font-semibold text-white hover:bg-[#1a526d]"
        >
          <Plus size={15} aria-hidden="true" />
          Create community
        </Button>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Active on FishConnect
            </h2>
            <p className="text-xs text-slate-600">
              Ranked from live community and feed data
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={reloadTrending}
            aria-label="Refresh active content"
            className="h-11 w-11 rounded-xl text-slate-700 hover:bg-slate-100"
          >
            <RefreshCw
              size={15}
              className={trendingLoading ? "animate-spin" : ""}
              aria-hidden="true"
            />
          </Button>
        </div>

        <div
          role="tablist"
          aria-label="Active categories"
          className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
        >
          {TRENDING_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-700 hover:text-slate-900"
                }`}
              >
                <Icon size={13} aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {trendingLoading && activeCount === 0 ? (
          <SidebarSkeleton rows={4} />
        ) : activeError && activeCount === 0 ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
          >
            <p>{activeError}</p>
            <button
              type="button"
              onClick={reloadTrending}
              className="mt-1 min-h-11 font-semibold underline"
            >
              Retry
            </button>
          </div>
        ) : activeCount === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
            No {activeTab} activity recorded yet.
          </div>
        ) : activeTab === "communities" ? (
          <div className="space-y-1">
            {communities.map((community) => (
              <Link
                key={community.id}
                href={`/community/${encodeURIComponent(community.slug || community.id)}`}
                className="flex min-h-11 items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-slate-50"
              >
                <CommunityAvatarBadge community={community} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-semibold text-slate-900">
                      {community.name}
                    </span>
                    {joinedIds.has(community.id) && (
                      <Badge
                        variant="secondary"
                        className="shrink-0 rounded-md border border-emerald-300 bg-emerald-50 px-1.5 py-0 text-[10px] font-semibold text-emerald-800"
                      >
                        Joined
                      </Badge>
                    )}
                  </span>
                  <span className="block text-xs text-slate-600">
                    {(community.member_count ?? 0).toLocaleString()} members
                  </span>
                </span>
              </Link>
            ))}
          </div>
        ) : activeTab === "posts" ? (
          <div className="space-y-1">
            {posts.map((post) => {
              const targetHref = post.community_id
                ? `/community/${encodeURIComponent(post.community_id)}`
                : `/feed?post=${encodeURIComponent(post.id)}`;
              return (
                <Link
                  key={post.id}
                  href={targetHref}
                  className="flex min-h-11 items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-slate-50"
                >
                  <PostThumbnail post={post} />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-1 text-xs font-semibold text-slate-900">
                      {post.content.trim() || "Shared catch photo"}
                    </span>
                    <span className="mt-0.5 flex items-center gap-2 text-xs text-slate-600">
                      <span className="truncate">@{post.author_username}</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Heart size={11} aria-hidden="true" />
                        {post.like_count ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <MessageCircle size={11} aria-hidden="true" />
                        {post.comment_count ?? 0}
                      </span>
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        ) : activeTab === "people" ? (
          <div className="space-y-1">
            {people.map((person) => (
              <Link
                key={person.id}
                href={`/users/${encodeURIComponent(person.username)}`}
                className="flex min-h-11 items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-slate-50"
              >
                <PersonAvatar person={person} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-slate-900">
                    {person.displayName}
                  </span>
                  <span className="block truncate text-xs text-slate-600">
                    @{person.username} · {person.postCount}{" "}
                    {person.postCount === 1 ? "post" : "posts"}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="space-y-1">
            {spots.map((spot) => (
              <Link
                key={spot.id}
                href="/fishing-spots"
                className="flex min-h-11 items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-slate-50"
              >
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-[#E5F9FF] text-[#123C50]"
                >
                  <Waves size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-slate-900">
                    {spot.name}
                  </span>
                  <span className="block truncate text-xs text-slate-600">
                    {spot.water_type} ·{" "}
                    {formatSpotRating(spot.average_rating, spot.review_count)}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
