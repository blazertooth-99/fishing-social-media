"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import DesktopSidebar from "../desktop-sidebar";
import DesktopRightSidebar from "../desktop-right-sidebar";
import DesktopFishingPost from "../desktop-fishing-post";
import CreatePost from "@/app/components/shared/post/create-post";

import { api } from "@/lib/api";
import {
  extractApiErrorMessage,
  getFeed,
  getPostById,
  type ApiPost,
} from "@/lib/api/posts";
import { Button } from "@/components/ui/button";

const PAGE_LIMIT = 20;

export default function DesktopLayout({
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
        const status = (err as { status?: number })?.status;
        if (status === 401 && !append) {
          router.replace("/login");
          return;
        }
        if (!append) setError(extractApiErrorMessage(err, "Failed to load feed"));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [router, focusedPostId],
  );

  useEffect(() => {
    async function check() {
      const session = await api.getSession();
      if (!session?.data) {
        router.replace("/login");
        return;
      }
      setCurrentUserId(session.data.user_id ?? null);
      await loadFeed(null, false);
    }

    check();
  }, [router, loadFeed]);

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
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto grid min-h-screen max-w-[1380px] grid-cols-[220px_minmax(0,1fr)] gap-6 px-4 py-6 lg:px-8 xl:grid-cols-[240px_minmax(0,660px)_310px] xl:gap-8">
        {/* LEFT SIDEBAR */}
        <aside className="rounded-2xl border border-border bg-navigation">
          <DesktopSidebar />
        </aside>

        {/* MAIN FEED (Threads-style clean center column) */}
        <section className="min-w-0">
          <div className="mx-auto max-w-[640px] space-y-5">
            <header className="px-1 pt-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-link">
                Home feed
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
                Fishman
              </h1>
            </header>

            <CreatePost onPostCreated={handlePostCreated} />

            <div className="space-y-4">
              {loading &&
                Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="animate-pulse rounded-2xl border border-border bg-card p-5"
                  >
                    <div className="h-4 w-1/3 rounded bg-muted" />
                    <div className="mt-3 h-3 w-full rounded bg-muted" />
                    <div className="mt-3 aspect-[4/3] rounded-xl bg-muted" />
                  </div>
                ))}

              {!loading && error && (
                <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-5 text-sm text-destructive">
                  {error}
                  <div className="mt-3">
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
                <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                  No posts yet. Share your first catch above.
                </div>
              )}

              {!loading &&
                !error &&
                posts.map((post) => (
                  <div key={post.id} id={`post-${post.id}`}>
                    <DesktopFishingPost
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
                    disabled={loadingMore}
                    onClick={() => loadFeed(nextCursor, true)}
                    className="min-h-11 rounded-full border-border bg-card px-6 text-foreground hover:bg-text-hover"
                  >
                    {loadingMore ? "Loading..." : "Load more"}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* RIGHT SIDEBAR */}
        <aside className="hidden rounded-2xl border border-border bg-navigation xl:block">
          <DesktopRightSidebar />
        </aside>
      </div>
    </main>
  );
}
