"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import MobileHeader from "../mobile-header";
import MobileBottomNav from "../mobile-bottom-nav";
import MobileFishingPost from "../mobile-fishing-post";
import CreatePost from "@/app/components/shared/post/create-post";

import {
  extractApiErrorMessage,
  getFeed,
  getPostById,
  type ApiPost,
} from "@/lib/api/posts";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useJoinedCommunities } from "@/app/components/shared/community/use-joined-communities";

const PAGE_LIMIT = 20;

export default function MobileLayout({
  focusedPostId = null,
  requestedCommentId = null,
  highlightRecentComment = false,
  allowAutoOpen = false,
}: {
  focusedPostId?: string | null;
  requestedCommentId?: string | null;
  highlightRecentComment?: boolean;
  allowAutoOpen?: boolean;
}) {
  const router = useRouter();
  const {
    communities: joinedCommunities,
    isLoading: joinedLoading,
    error: joinedError,
    isLoggedOut: joinedLoggedOut,
  } = useJoinedCommunities({ limit: 20, maxPages: 5 });
  const [posts, setPosts] = useState<ApiPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const loadFeed = useCallback(
    async (cursor?: string | null, append = false) => {
      try {
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
          setError(null);
        }
        const { items, pagination } = await getFeed({
          limit: PAGE_LIMIT,
          cursor: cursor ?? undefined,
        });
        let visibleItems = items;
        if (
          focusedPostId &&
          !append &&
          !items.some((p) => p.id === focusedPostId)
        ) {
          const focused = await getPostById(focusedPostId).catch(() => null);
          if (focused) visibleItems = [focused, ...items];
        }
        setPosts((prev) => (append ? [...prev, ...visibleItems] : visibleItems));
        setNextCursor(pagination?.next_cursor ?? null);
        setHasMore(
          pagination?.has_more === true && Boolean(pagination?.next_cursor),
        );
      } catch (err) {
        if (!append) setError(extractApiErrorMessage(err, "Failed to load feed"));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [focusedPostId],
  );

  useEffect(() => {
    async function init() {
      const session = await api.getSession().catch(() => null);
      setCurrentUserId(session?.data?.user_id ?? null);
      await loadFeed(null, false);
    }

    init();
  }, [loadFeed]);

  useEffect(() => {
    if (!focusedPostId || loading) return;
    document
      .getElementById(`post-${focusedPostId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focusedPostId, loading]);

  function handlePostCreated(post: ApiPost) {
    setPosts((prev) =>
      prev.some((p) => p.id === post.id) ? prev : [post, ...prev],
    );
  }

  function handlePostUpdated(updated: ApiPost) {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  }

  function handlePostDeleted(postId: string) {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  return (
    <main className="min-h-dvh overflow-x-hidden bg-background pb-24 text-foreground">
      <MobileHeader />

      <section className="mx-auto max-w-xl px-3 py-4">
        <h1 className="mb-3 px-1 text-xl font-bold tracking-tight">Home</h1>

        <div className="mb-3">
          <CreatePost onPostCreated={handlePostCreated} />
        </div>

        {/* YOUR COMMUNITIES */}
        <div className="mb-3 rounded-2xl border border-border bg-card p-3">
          <div className="mb-2 flex items-center justify-between px-1">
            <h2 className="text-sm font-bold text-foreground">
              Your communities
            </h2>
            <Link
              href="/community"
              className="text-xs font-semibold text-link hover:underline"
            >
              See all
            </Link>
          </div>

          {joinedLoading && joinedCommunities.length === 0 ? (
            <div className="flex gap-2 overflow-hidden">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-16 w-32 shrink-0 animate-pulse rounded-xl bg-muted"
                />
              ))}
            </div>
          ) : joinedCommunities.length > 0 ? (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              {joinedCommunities.slice(0, 10).map((community) => (
                <button
                  key={community.id}
                  type="button"
                  onClick={() =>
                    router.push(
                      `/community/${encodeURIComponent(community.slug || community.id)}`,
                    )
                  }
                  className="flex min-h-11 w-40 shrink-0 items-center gap-2 rounded-xl border border-border bg-background p-2 text-left transition-colors hover:bg-text-hover"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-card-section text-xs font-bold text-primary">
                    {community.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-foreground">
                      {community.name}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {(community.member_count ?? 0).toLocaleString()} members
                    </span>
                  </span>
                </button>
              ))}
            </div>
          ) : joinedLoggedOut ? (
            <p className="px-1 text-xs text-muted-foreground">
              Log in to see communities you joined.
            </p>
          ) : joinedError ? (
            <p className="px-1 text-xs text-destructive">{joinedError}</p>
          ) : (
            <div className="px-1">
              <p className="text-xs text-muted-foreground">
                You haven&apos;t joined any community yet.
              </p>
              <Link
                href="/community"
                className="mt-1 inline-block text-xs font-semibold text-link hover:underline"
              >
                Browse communities
              </Link>
            </div>
          )}
        </div>

        <div className="space-y-3">
          {loading &&
            Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse overflow-hidden rounded-2xl border border-border bg-card p-3"
              >
                <div className="h-3 w-1/2 rounded bg-muted" />
                <div className="mt-2 aspect-[4/3] rounded-xl bg-muted" />
              </div>
            ))}

          {!loading && error && (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive">
              {error}
              <div className="mt-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => loadFeed(null, false)}
                >
                  Try again
                </Button>
              </div>
            </div>
          )}

          {!loading && !error && posts.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
              No posts yet. Share your first catch above.
            </div>
          )}

          {!loading &&
            !error &&
            posts.map((post) => (
              <div key={post.id} id={`post-${post.id}`}>
                <MobileFishingPost
                  post={post}
                  currentUserId={currentUserId}
                  onPostUpdated={handlePostUpdated}
                  onPostDeleted={handlePostDeleted}
                  focusComments={allowAutoOpen && post.id === focusedPostId}
                  requestedCommentId={requestedCommentId}
                  highlightRecentComment={highlightRecentComment}
                  allowAutoOpen={allowAutoOpen}
                />
              </div>
            ))}

          {!loading && !error && hasMore && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={loadingMore}
                onClick={() => loadFeed(nextCursor, true)}
                className="min-h-11 rounded-full border-border bg-card px-6 text-foreground"
              >
                {loadingMore ? "Loading..." : "Load more"}
              </Button>
            </div>
          )}
        </div>
      </section>

      <MobileBottomNav />
    </main>
  );
}
