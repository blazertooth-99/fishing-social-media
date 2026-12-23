"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { Compass, RefreshCw, Search, Sparkles, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import MobileHeader from "@/app/components/mobile/mobile-header";
import MobileBottomNav from "@/app/components/mobile/mobile-bottom-nav";
import MobileFishingPost from "@/app/components/mobile/mobile-fishing-post";
import ExploreSearchResults from "@/app/components/shared/explore/explore-search-results";
import TrendingPosts from "@/app/components/shared/explore/trending-posts";
import TrendingSearches from "@/app/components/shared/explore/trending-searches";
import type { ExploreFeedState } from "@/app/components/shared/explore/use-explore-feed";
import type { ExploreSearchState } from "@/app/components/shared/explore/use-explore-search";
import type { ApiPost } from "@/lib/api/posts";
import { prefersReducedMotion } from "@/lib/gsap";

interface MobileExploreProps {
  feed: ExploreFeedState;
  search: ExploreSearchState;
}

export default function MobileExplore({ feed, search }: MobileExploreProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(".mobile-explore-header", {
        y: 10,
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
    <main
      ref={containerRef}
      className="min-h-dvh overflow-x-hidden bg-background pb-24 text-foreground"
    >
      <MobileHeader />

      <div className="mx-auto max-w-xl px-4 pt-4">
        <div className="mobile-explore-header flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-link">
              Discover the fishing world
            </p>
            <h1 className="mt-0.5 text-2xl font-bold">Explore</h1>
          </div>

          <Compass size={22} className="text-icon" />
        </div>

        <div className="relative mt-4">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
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
            placeholder="Search fishing..."
            className="h-11 rounded-full border border-border bg-card pl-10 pr-11 text-foreground shadow-none"
            aria-label="Search Explore"
          />

          {search.query.length > 0 && (
            <button
              type="button"
              onClick={search.clear}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-text-hover hover:text-foreground"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {search.isActive ? (
          <div className="mt-4">
            <ExploreSearchResults
              query={search.query.trim()}
              results={search.results}
              isSearching={search.isSearching}
              error={search.error}
              onRetry={search.retry}
              onSelectHashtag={search.runSearch}
            />
          </div>
        ) : showTypingHint ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-card p-5 text-center text-xs text-muted-foreground">
            Keep typing. Search starts at two characters.
          </div>
        ) : (
          <>
            <div className="mt-4">
              <TrendingSearches
                variant="mobile"
                items={feed.trendingSearches}
                onSelect={search.runSearch}
              />
            </div>

            <div className="mt-3">
              <TrendingPosts
                variant="mobile"
                posts={feed.trendingPosts}
                loading={feed.loading}
                onOpenPost={openPost}
              />
            </div>

            <div className="mt-5">
              <div className="mb-3 flex items-end justify-between gap-2 px-1">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-link">
                    <Sparkles size={13} />
                    Recommended for you
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold text-foreground">
                    Fresh catches
                  </h2>
                </div>

                {!feed.loading && feed.recommendedPosts.length > 0 && (
                  <Badge
                    variant="secondary"
                    className="rounded-full bg-card-section text-[11px] text-primary"
                  >
                    {feed.recommendedPosts.length} picks
                  </Badge>
                )}
              </div>

              <div className="space-y-3">
                {feed.loading && feed.recommendedPosts.length === 0 ? (
                  Array.from({ length: 3 }).map((_, index) => (
                    <div
                      key={index}
                      className="animate-pulse overflow-hidden rounded-2xl border border-border bg-card p-3"
                    >
                      <div className="h-3 w-1/2 rounded bg-muted" />
                      <div className="mt-2 aspect-[4/3] rounded-xl bg-muted" />
                    </div>
                  ))
                ) : feed.error && feed.recommendedPosts.length === 0 ? (
                  <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive">
                    {feed.error}
                    <div className="mt-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void feed.reload()}
                      >
                        <RefreshCw size={13} />
                        Try again
                      </Button>
                    </div>
                  </div>
                ) : feed.recommendedPosts.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
                    No recommended posts yet. Share your first catch.
                  </div>
                ) : (
                  feed.recommendedPosts.map((post) => (
                    <MobileFishingPost
                      key={post.id}
                      post={post}
                      currentUserId={feed.currentUserId}
                    />
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <MobileBottomNav />
    </main>
  );
}
