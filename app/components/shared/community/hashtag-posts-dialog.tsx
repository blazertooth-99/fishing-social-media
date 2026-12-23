"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Hash, RefreshCw } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { getAvatarUrl } from "@/lib/api/media";
import { formatRelativeTime } from "@/lib/api/posts";
import {
  extractSearchErrorMessage,
  getSearchMediaThumbnailUrl,
  listHashtagPosts,
  type SearchPost,
} from "@/lib/api/search";

interface HashtagPostsDialogProps {
  tag: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function initials(name: string): string {
  return (
    name
      .split(/[\s_-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "FC"
  );
}

interface HashtagResultState {
  key: string;
  posts: SearchPost[];
  error: string | null;
}

export default function HashtagPostsDialog({
  tag,
  open,
  onOpenChange,
}: HashtagPostsDialogProps) {
  const cleanTag = (tag ?? "").trim().replace(/^#+/, "");
  const [reloadNonce, setReloadNonce] = useState(0);
  const requestKey = open && cleanTag ? `${cleanTag}:${reloadNonce}` : "";

  const [result, setResult] = useState<HashtagResultState>({
    key: "",
    posts: [],
    error: null,
  });

  useEffect(() => {
    if (!open || !cleanTag) return;
    let cancelled = false;
    const key = `${cleanTag}:${reloadNonce}`;

    listHashtagPosts(cleanTag, { limit: 25 })
      .then((items) => {
        if (cancelled) return;
        setResult({ key, posts: items, error: null });
      })
      .catch((err) => {
        if (cancelled) return;
        setResult({
          key,
          posts: [],
          error: extractSearchErrorMessage(
            err,
            `Failed to load #${cleanTag} posts.`,
          ),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [open, cleanTag, reloadNonce]);

  const loading = Boolean(requestKey && result.key !== requestKey);
  const error = result.key === requestKey ? result.error : null;
  const posts = result.key === requestKey ? result.posts : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88dvh] overflow-hidden rounded-2xl border border-border bg-card p-0 text-foreground sm:max-w-lg">
        <div className="flex max-h-[88dvh] flex-col">
          <DialogHeader className="border-b border-border px-5 py-4 pr-12">
            <DialogTitle className="flex items-center gap-1.5 text-base font-bold text-foreground">
              <Hash size={17} className="text-link" aria-hidden="true" />
              {cleanTag}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Posts tagged with #{cleanTag} across FishConnect.
            </DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
            {loading ? (
              <div className="space-y-3" role="status" aria-live="polite">
                <p className="text-xs font-medium text-muted-foreground">
                  Loading posts for #{cleanTag}...
                </p>
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="animate-pulse rounded-xl border border-border bg-background p-3.5"
                  >
                    <div className="h-3.5 w-1/3 rounded bg-muted" />
                    <div className="mt-2 h-3 w-full rounded bg-muted" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div
                role="alert"
                className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-center"
              >
                <p className="text-xs font-semibold text-destructive">{error}</p>
                <p className="mt-1 text-xs text-destructive/90">
                  Check your connection and retry loading #{cleanTag}.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReloadNonce((n) => n + 1)}
                  className="mt-3 min-h-11 gap-1.5 rounded-xl border-destructive/40 bg-card text-xs text-destructive hover:bg-destructive/10"
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  Retry
                </Button>
              </div>
            ) : posts.length === 0 ? (
              <div className="rounded-xl border border-border bg-background p-6 text-center">
                <p className="text-sm font-semibold text-foreground">
                  No posts use #{cleanTag} yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Mention #{cleanTag} in a community post to start the topic.
                </p>
              </div>
            ) : (
              posts.map((post) => {
                const authorName =
                  post.author?.display_name || post.author?.username || "Angler";
                const avatarSrc = getAvatarUrl(
                  post.author?.avatar_media_id ?? null,
                );
                const thumbSrc = getSearchMediaThumbnailUrl(
                  post.media_thumbnail_id,
                );

                return (
                  <article
                    key={post.id}
                    className="rounded-xl border border-border bg-background p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/users/${encodeURIComponent(post.author.username)}`}
                        onClick={() => onOpenChange(false)}
                        className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Avatar className="h-9 w-9 shrink-0 border border-border">
                          {avatarSrc && (
                            <AvatarImage src={avatarSrc} alt={authorName} />
                          )}
                          <AvatarFallback className="bg-card-section text-xs font-bold text-primary">
                            {initials(authorName)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {authorName}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            @{post.author.username}
                          </p>
                        </div>
                      </Link>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {formatRelativeTime(post.created_at)}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-start gap-3">
                      <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-xs leading-5 text-foreground/90">
                        {post.content_snippet}
                      </p>
                      {thumbSrc && (
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                          <Image
                            src={thumbSrc}
                            alt={`Thumbnail by ${authorName}`}
                            width={64}
                            height={64}
                            className="h-full w-full object-cover"
                            unoptimized
                          />
                        </div>
                      )}
                    </div>

                    <div className="mt-2.5 flex justify-end">
                      <Link
                        href={`/feed?post=${encodeURIComponent(post.id)}`}
                        onClick={() => onOpenChange(false)}
                        className="inline-flex min-h-11 items-center rounded-lg px-3 text-xs font-semibold text-link hover:bg-text-hover"
                      >
                        Open in feed
                      </Link>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
