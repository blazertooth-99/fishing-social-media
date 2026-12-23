"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Flame,
  Hash,
  Heart,
  Loader2,
  MapPin,
  Search,
  Star,
  TrendingUp,
  UserPlus,
  X,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  extractHashtags,
  useHomeSidebar,
} from "@/app/components/shared/feed/use-home-sidebar";
import {
  formatSpotDistance,
  formatSpotRating,
} from "@/lib/api/fishing-spots";
import { getAvatarUrl } from "@/lib/api/media";
import type { ApiPost } from "@/lib/api/posts";

function initials(name: string): string {
  return name
    .split(/[\s_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function snippet(content: string): string {
  return content.trim().replace(/\s+/g, " ") || "Photo post";
}

function waterTypeLabel(value: string): string {
  const normalized = value.toLowerCase().replace(/_/g, " ");
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex animate-pulse items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-3/4 rounded bg-muted" />
            <div className="h-2.5 w-1/2 rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function RightSidebar() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const {
    trendingPosts,
    trendingHashtags,
    recommendedSpots,
    suggestions,
    loading,
    errors,
    follow,
    followPending,
    followError,
  } = useHomeSidebar();

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = search.trim();
    router.push(query ? `/explore?q=${encodeURIComponent(query)}` : "/explore");
  }

  function openHashtag(tag: string) {
    router.push(`/explore?q=${encodeURIComponent(tag)}`);
  }

  function openTrendingPost(post: ApiPost) {
    const [tag] = extractHashtags(post.content);
    if (tag) {
      openHashtag(tag);
      return;
    }
    router.push(`/post/${encodeURIComponent(post.id)}`);
  }

  return (
    <div className="sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto px-4 py-5">
      <form onSubmit={handleSearch} role="search" className="relative">
        <Search
          size={17}
          aria-hidden="true"
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
        />

        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search anglers, fish, spots..."
          aria-label="Search anglers, posts, and spots"
          className="h-11 rounded-xl border border-border bg-background pl-10 pr-10 text-foreground shadow-none focus-visible:border-link focus-visible:ring-link/20"
        />

        {search.length > 0 && (
          <button
            type="button"
            onClick={() => setSearch("")}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-text-hover hover:text-foreground"
          >
            <X size={14} />
          </button>
        )}
      </form>

      <section className="mt-5 rounded-2xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp size={17} className="text-icon" />
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Trending this week
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Hashtag posts anglers love
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push("/explore")}
            className="text-xs font-semibold text-link hover:underline"
          >
            See all
          </button>
        </div>

        {loading ? (
          <ListSkeleton rows={4} />
        ) : errors.trending ? (
          <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {errors.trending}
          </p>
        ) : trendingPosts.length === 0 ? (
          <p className="rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
            No hashtag posts this week yet.
          </p>
        ) : (
          <>
            {trendingHashtags.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-1.5">
                {trendingHashtags.map((hashtag) => (
                  <button
                    key={hashtag.tag}
                    type="button"
                    onClick={() => openHashtag(hashtag.tag)}
                    className="inline-flex items-center gap-1 rounded-full bg-card-section px-2.5 py-1 text-[11px] font-semibold text-link transition-colors hover:bg-text-hover"
                  >
                    <Hash size={10} />
                    {hashtag.tag}
                    <span className="text-muted-foreground">{hashtag.count}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-1">
              {trendingPosts.map((post, index) => {
                const tags = extractHashtags(post.content).slice(0, 2);

                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => openTrendingPost(post)}
                    className="group flex w-full items-start gap-2.5 rounded-xl p-2 text-left transition-colors hover:bg-text-hover"
                  >
                    <span className="w-4 shrink-0 pt-0.5 text-center text-xs font-bold text-muted-foreground">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-xs font-semibold leading-4 text-foreground">
                        {snippet(post.content)}
                      </span>

                      <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                        <span className="truncate">@{post.author_username}</span>
                        {tags.map((tag) => (
                          <span key={tag} className="text-link">
                            #{tag}
                          </span>
                        ))}
                        <span className="inline-flex shrink-0 items-center gap-0.5">
                          <Heart size={10} />
                          {post.like_count ?? 0}
                        </span>
                      </span>
                    </span>

                    <ArrowUpRight
                      size={13}
                      className="mt-0.5 shrink-0 text-muted-foreground transition-colors group-hover:text-link"
                    />
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>

      <section className="mt-4 rounded-2xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin size={17} className="text-icon" />
            <h2 className="text-sm font-bold text-foreground">
              Recommended spots
            </h2>
          </div>

          <button
            type="button"
            onClick={() => router.push("/fishing-spots")}
            className="text-xs font-semibold text-link hover:underline"
          >
            See all
          </button>
        </div>

        {loading ? (
          <ListSkeleton rows={3} />
        ) : errors.spots ? (
          <p className="rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
            No recommended spots available in this area right now
          </p>
        ) : recommendedSpots.length === 0 ? (
          <p className="rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
            No fishing spots to recommend yet.
          </p>
        ) : (
          <div className="space-y-1">
            {recommendedSpots.map((spot) => (
              <button
                key={spot.id}
                type="button"
                onClick={() => router.push("/fishing-spots")}
                className="group flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-text-hover"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-card-section text-icon">
                  <MapPin size={15} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-foreground">
                    {spot.name}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                    <span className="truncate">
                      {waterTypeLabel(String(spot.water_type))}
                    </span>
                    {spot.distance_meters != null && (
                      <>
                        <span>·</span>
                        <span className="shrink-0">
                          {formatSpotDistance(spot.distance_meters)}
                        </span>
                      </>
                    )}
                  </span>
                </span>

                <span className="flex shrink-0 items-center gap-1 rounded-full bg-card-section px-2 py-0.5 text-[11px] font-semibold text-foreground">
                  <Star size={10} className="fill-amber-400 text-amber-400" />
                  {formatSpotRating(spot.average_rating, spot.review_count)}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="mt-4 rounded-2xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center gap-2">
          <UserPlus size={17} className="text-icon" />
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Follow suggestions
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Anglers you might want to follow
            </p>
          </div>
        </div>

        {loading ? (
          <ListSkeleton rows={4} />
        ) : suggestions.length === 0 ? (
          <p className="rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
            No follow suggestions right now.
          </p>
        ) : (
          <div className="space-y-3">
            {suggestions.map((angler) => {
              const avatarUrl = getAvatarUrl(angler.avatarMediaId);

              return (
                <div key={angler.id} className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        `/users/${encodeURIComponent(angler.username)}`,
                      )
                    }
                    aria-label={`Open ${angler.displayName}'s profile`}
                  >
                    <Avatar className="h-9 w-9">
                      {avatarUrl && (
                        <AvatarImage src={avatarUrl} alt={angler.displayName} />
                      )}
                      <AvatarFallback className="bg-card-section text-[10px] font-bold text-secondary-foreground">
                        {initials(angler.displayName)}
                      </AvatarFallback>
                    </Avatar>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        `/users/${encodeURIComponent(angler.username)}`,
                      )
                    }
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-semibold text-foreground">
                      {angler.displayName}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      @{angler.username}
                      {angler.postCount > 0
                        ? ` · ${angler.postCount} post${
                            angler.postCount === 1 ? "" : "s"
                          }`
                        : ""}
                    </p>
                  </button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void follow(angler)}
                    disabled={followPending === angler.username}
                    className="min-h-9 shrink-0 rounded-full border-border px-3 text-xs font-semibold text-foreground hover:bg-text-hover hover:text-link"
                  >
                    {followPending === angler.username ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      "Follow"
                    )}
                  </Button>
                </div>
              );
            })}
          </div>
        )}

        {followError && (
          <p role="alert" className="mt-3 text-xs font-medium text-destructive">
            {followError}
          </p>
        )}
      </section>

      <div className="px-2 py-6 text-center">
        <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
          <Flame size={12} className="text-icon" />
          2026 Fishman
        </p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          Fish · Explore · Connect
        </p>
      </div>
    </div>
  );
}
