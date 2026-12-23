"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { Compass, Flame, RefreshCw, Search, Sparkles, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import DesktopSidebar from "../desktop-sidebar";
import DesktopFishingPost from "../desktop-fishing-post";
import ExploreSearchResults from "@/app/components/shared/explore/explore-search-results";
import TrendingPosts from "@/app/components/shared/explore/trending-posts";
import TrendingSearches from "@/app/components/shared/explore/trending-searches";
import type { ExploreFeedState } from "@/app/components/shared/explore/use-explore-feed";
import type { ExploreSearchState } from "@/app/components/shared/explore/use-explore-search";
import type { ApiPost } from "@/lib/api/posts";
import { prefersReducedMotion } from "@/lib/gsap";

interface DesktopExploreProps {
  feed: ExploreFeedState;
  search: ExploreSearchState;
}

export default function DesktopExplore({ feed, search }: DesktopExploreProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(".explore-header", {
        y: 12,
        opacity: 0,
        duration: 0.35,
        ease: "power2.out",
        force3D: true,
        clearProps: "transform,opacity",
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  function openPost(post: ApiPost) {
    if (post.community_id) {
      router.push(`/community/${encodeURIComponent(post.community_id)}`);
      return;
    }
    router.push(`/post/${encodeURIComponent(post.id)}`);
  }

  const showTypingHint = search.query.trim().length > 0 && !search.isActive;

  return (
    <main ref={containerRef} className="min-h-screen bg-background text-foreground">
      <div className="mx-auto grid max-w-[1380px] grid-cols-[220px_minmax(0,1fr)] gap-6 px-4 py-6 lg:px-8 xl:grid-cols-[240px_minmax(0,660px)_310px] xl:gap-8">
        <aside className="rounded-2xl border border-border bg-navigation">
          <DesktopSidebar />
        </aside>

        <section className="min-w-0">
          <div className="mx-auto max-w-[640px]">
            <header className="explore-header mb-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-link">
                    Discover the fishing world
                  </p>

                  <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
                    Explore
                  </h1>
                </div>

                <Compass size={24} className="text-icon" />
              </div>

              <div className="relative mt-4">
                <Search
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                  size={17}
                />

                <Input
                  value={search.query}
                  onChange={(event) => search.setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      search.runSearch(search.query);
                      event.currentTarget.blur();
                    }
                  }}
                  placeholder="Search anglers, posts, communities, spots..."
                  className="h-11 rounded-xl border border-border bg-card pl-10 pr-10 text-foreground shadow-none focus-visible:border-link focus-visible:ring-link/20"
                  aria-label="Search Explore"
                />

                {search.query.length > 0 && (
                  <button
                    type="button"
                    onClick={search.clear}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-text-hover hover:text-foreground"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <p className="mt-2 text-xs text-muted-foreground">
                Search posts, anglers, communities, spots, places, species,
                gear, events, and hashtags.
              </p>
            </header>

            {search.isActive ? (
              <ExploreSearchResults
                query={search.query.trim()}
                results={search.results}
                isSearching={search.isSearching}
                error={search.error}
                onRetry={search.retry}
                onSelectHashtag={search.runSearch}
              />
            ) : showTypingHint ? (
              <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
                Keep typing. Search starts at two characters.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-link">
                      <Sparkles size={14} />
                      Recommended for you
                    </p>
                    <h2 className="mt-0.5 text-xl font-bold tracking-tight text-foreground">
                      Fresh catches worth a look
                    </h2>
                  </div>

                  {!feed.loading && feed.recommendedPosts.length > 0 && (
                    <Badge
                      variant="secondary"
                      className="rounded-full bg-card-section text-primary"
                    >
                      {feed.recommendedPosts.length} picks
                    </Badge>
                  )}
                </div>

                {feed.loading && feed.recommendedPosts.length === 0 ? (
                  <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, index) => (
                      <div
                        key={index}
                        className="animate-pulse rounded-2xl border border-border bg-card p-5"
                      >
                        <div className="h-4 w-1/3 rounded bg-muted" />
                        <div className="mt-3 h-3 w-full rounded bg-muted" />
                        <div className="mt-3 aspect-[4/3] rounded-xl bg-muted" />
                      </div>
                    ))}
                  </div>
                ) : feed.error && feed.recommendedPosts.length === 0 ? (
                  <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-5 text-sm text-destructive">
                    {feed.error}
                    <div className="mt-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void feed.reload()}
                      >
                        <RefreshCw size={14} />
                        Try again
                      </Button>
                    </div>
                  </div>
                ) : feed.recommendedPosts.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                    No recommended posts yet. Join a community or share your
                    first catch.
                  </div>
                ) : (
                  feed.recommendedPosts.map((post) => (
                    <DesktopFishingPost
                      key={post.id}
                      post={post}
                      currentUserId={feed.currentUserId}
                    />
                  ))
                )}
              </div>
            )}
          </div>
        </section>

        <aside className="hidden xl:block">
          <div className="sticky top-6 space-y-4">
            <TrendingSearches
              items={feed.trendingSearches}
              onSelect={search.runSearch}
            />

            <TrendingPosts
              posts={feed.trendingPosts}
              loading={feed.loading}
              onOpenPost={openPost}
            />

            <section className="rounded-2xl border border-border bg-primary p-5 text-primary-foreground">
              <Flame size={20} className="text-[#9EEAFF]" />

              <h3 className="mt-3 font-bold">Share your best catch</h3>

              <p className="mt-1.5 text-sm leading-6 text-primary-foreground/80">
                Post your latest trip and help fellow anglers discover new
                spots, patterns, and techniques.
              </p>

              <Button
                type="button"
                onClick={() => router.push("/post")}
                className="mt-4 min-h-11 w-full rounded-xl bg-card text-foreground hover:bg-text-hover"
              >
                Create a post
              </Button>
            </section>
          </div>
        </aside>
      </div>
    </main>
  );
}
