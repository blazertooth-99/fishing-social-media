"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, Loader2, MessageCircle, Share2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { requestBrowserNotificationPermission } from "@/lib/browser-notifications";
import {
  extractApiErrorMessage,
  likePost,
  unlikePost,
  type ApiPost,
} from "@/lib/api/posts";
import {
  getPostShareCount,
  POST_SHARE_EVENT,
  recordPostShare,
} from "@/lib/post-shares";
import { usePreferences } from "@/lib/preferences";

interface PostActionsProps {
  post: ApiPost;
  currentUserId?: string | null;
  onPostUpdated?: (post: ApiPost) => void;
  onCommentClick?: () => void;
  compact?: boolean;
  openComments?: boolean;
  requestedCommentId?: string | null;
  highlightRecentComment?: boolean;
  allowAutoOpen?: boolean;
}

function interactionError(err: unknown, fallback: string): string {
  const status = (err as { status?: number })?.status;
  if (status === 401) return "Please log in to continue.";
  return extractApiErrorMessage(err, fallback);
}

export default function PostActions({
  post,
  onPostUpdated,
  onCommentClick,
  compact = false,
}: PostActionsProps) {
  const router = useRouter();
  const [override, setOverride] = useState<{
    key: string;
    patch: Partial<ApiPost>;
  } | null>(null);
  const [shareCount, setShareCount] = useState(0);
  const [liking, setLiking] = useState(false);
  const { hideLikeCounts: hideLikes } = usePreferences();
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const propKey = `${post.like_count ?? 0}|${post.is_liked ? "1" : "0"}|${
    post.comment_count ?? 0
  }`;
  const activePatch = override?.key === propKey ? override.patch : null;
  const likeCount = activePatch?.like_count ?? post.like_count ?? 0;
  const liked = activePatch?.is_liked ?? Boolean(post.is_liked);
  const commentCount = activePatch?.comment_count ?? post.comment_count ?? 0;

  useEffect(() => {
    const sync = () =>
      setShareCount(
        Math.max(getPostShareCount(post.id), post.share_count ?? 0),
      );
    sync();
    window.addEventListener(POST_SHARE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(POST_SHARE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [post.id, post.share_count]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function applyPatch(patch: Partial<ApiPost>) {
    setOverride({
      key: propKey,
      patch: { ...(activePatch ?? {}), ...patch },
    });
  }

  function emitUpdate(patch: Partial<ApiPost>) {
    onPostUpdated?.({ ...post, ...(activePatch ?? {}), ...patch });
  }

  async function handleLike() {
    if (liking) return;
    const nextLiked = !liked;
    const nextCount = Math.max(0, likeCount + (nextLiked ? 1 : -1));
    setLiking(true);
    applyPatch({ is_liked: nextLiked, like_count: nextCount });
    setActionError(null);
    emitUpdate({ is_liked: nextLiked, like_count: nextCount });
    if (nextLiked) void requestBrowserNotificationPermission();

    try {
      const status = nextLiked
        ? await likePost(post.id, {
            is_liked: true,
            like_count: nextCount,
          })
        : await unlikePost(post.id, {
            is_liked: false,
            like_count: nextCount,
          });
      const finalLiked = Boolean(status.is_liked);
      const finalCount =
        typeof status.like_count === "number" ? status.like_count : nextCount;
      applyPatch({ is_liked: finalLiked, like_count: finalCount });
      emitUpdate({ is_liked: finalLiked, like_count: finalCount });
    } catch (err) {
      applyPatch({ is_liked: !nextLiked, like_count: likeCount });
      emitUpdate({ is_liked: !nextLiked, like_count: likeCount });
      setActionError(interactionError(err, "Could not update like"));
    } finally {
      setLiking(false);
    }
  }

  function handleOpenComments() {
    if (onCommentClick) {
      onCommentClick();
      return;
    }
    router.push(`/post/${encodeURIComponent(post.id)}`);
  }

  async function handleShare() {
    const url = `${window.location.origin}/post/${encodeURIComponent(post.id)}`;
    let shared = false;
    let message = "Post shared";

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({
          title: `Catch by ${post.author_display_name}`,
          text: post.content.slice(0, 180),
          url,
        });
        shared = true;
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
      }
    }

    if (!shared) {
      try {
        await navigator.clipboard.writeText(url);
        shared = true;
        message = "Link copied";
      } catch {
        shared = false;
      }
    }

    if (!shared) {
      setActionError("Unable to share this post.");
      return;
    }

    const count = recordPostShare(post.id);
    setShareCount(Math.max(count, post.share_count ?? 0));
    setNotice(message);
    setActionError(null);
  }

  const iconSize = compact ? 14 : 19;

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void handleLike()}
          disabled={liking}
          aria-pressed={liked}
          aria-label={`${liked ? "Unlike" : "Like"} post`}
          className={`min-h-10 gap-2 rounded-xl px-2.5 ${
            compact ? "min-h-11 gap-1.5 px-2.5 text-xs" : ""
          } ${
            liked
              ? "text-destructive"
              : "text-muted-foreground hover:text-destructive"
          }`}
        >
          {liking ? (
            <Loader2 size={iconSize} className="animate-spin" />
          ) : (
            <Heart size={iconSize} fill={liked ? "currentColor" : "none"} />
          )}
          {!hideLikes && likeCount}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleOpenComments}
          aria-label="View comments"
          className={`min-h-10 gap-2 rounded-xl px-2.5 text-muted-foreground hover:text-foreground ${
            compact ? "min-h-11 gap-1.5 px-2.5 text-xs" : ""
          }`}
        >
          <MessageCircle size={iconSize} />
          {commentCount}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void handleShare()}
          aria-label="Share post"
          className={`min-h-10 gap-2 rounded-xl px-2.5 text-muted-foreground hover:text-foreground ${
            compact ? "min-h-11 gap-1.5 px-2.5 text-xs" : ""
          }`}
        >
          <Share2 size={compact ? 14 : 18} />
          {shareCount}
        </Button>
      </div>

      {(actionError || notice) && (
        <div className="mt-1 px-2">
          {actionError ? (
            <p role="alert" className="text-[11px] font-medium text-destructive">
              {actionError}
            </p>
          ) : (
            <p role="status" className="text-[11px] font-medium text-icon">
              {notice}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
