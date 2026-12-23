"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Heart, Loader2, MessageCircle, Share2, X } from "lucide-react";

import Image from "next/image";

import CommunityTag from "@/app/components/shared/post/community-tag";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

import {
  createComment,
  extractApiErrorMessage,
  formatRelativeTime,
  likePost,
  listComments,
  resolveMediaUrl,
  unlikePost,
  type ApiComment,
  type ApiPost,
} from "@/lib/api/posts";
import {
  getPostShareCount,
  POST_SHARE_EVENT,
  recordPostShare,
} from "@/lib/post-shares";
import { getAvatarUrl } from "@/lib/api/media";
import { requestBrowserNotificationPermission } from "@/lib/browser-notifications";
import { takePendingCommentFocus } from "@/lib/notification-focus";
import { usePreferences } from "@/lib/preferences";

interface PostActionsProps {
  post: ApiPost;
  currentUserId?: string | null;
  onPostUpdated?: (post: ApiPost) => void;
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

function initials(name: string): string {
  return name
    .split(/[\s_]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function mostRecentCommentId(items: ApiComment[]): string | null {
  if (items.length === 0) return null;
  return items.reduce((latest, item) => {
    const itemTime = Date.parse(item.created_at);
    const latestTime = Date.parse(latest.created_at);
    if (!Number.isFinite(itemTime)) return latest;
    return !Number.isFinite(latestTime) || itemTime > latestTime ? item : latest;
  }).id;
}

function CommentItem({
  comment,
  nested,
  highlighted = false,
  onReply,
}: {
  comment: ApiComment;
  nested?: boolean;
  highlighted?: boolean;
  onReply: (comment: ApiComment) => void;
}) {
  const name =
    comment.author_display_name || comment.author_username || "Angler";
  const avatarUrl = getAvatarUrl(comment.author_avatar_media_id ?? null);

  return (
    <div className={`flex gap-2.5 ${nested ? "ml-8" : ""}`}>
      <Avatar className="h-8 w-8 shrink-0">
        {avatarUrl && <AvatarImage src={avatarUrl} alt={name} />}
        <AvatarFallback className="bg-card-section text-[10px] font-bold text-primary">
          {initials(name)}
        </AvatarFallback>
      </Avatar>
      <div
        id={`comment-${comment.id}`}
        className={`min-w-0 flex-1 rounded-2xl px-3 py-2 transition-colors duration-150 ${
          highlighted
            ? "bg-card-section ring-2 ring-link"
            : "bg-muted"
        }`}
      >
        <div className="flex items-center gap-2">
          <p className="truncate text-xs font-semibold text-foreground">{name}</p>
          {comment.created_at && (
            <span className="shrink-0 text-[10px] text-muted-foreground">
              {formatRelativeTime(comment.created_at)}
            </span>
          )}
        </div>
        <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-slate-700">
          {comment.content}
        </p>
        {!nested && (
          <button
            type="button"
            onClick={() => onReply(comment)}
            className="mt-1 text-[11px] font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Reply
          </button>
        )}
      </div>
    </div>
  );
}

function PostPreview({
  post,
  likeCount,
  commentCount,
  shareCount,
  liked,
  liking,
  onLike,
  onShare,
}: {
  post: ApiPost;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  liked: boolean;
  liking: boolean;
  onLike: () => void;
  onShare: () => void;
}) {
  const name = post.author_display_name || post.author_username || "Angler";
  const avatarUrl = getAvatarUrl(post.author_avatar_media_id);
  const cover = post.media?.[0]
    ? resolveMediaUrl(
        post.media[0].display_url || post.media[0].thumbnail_url,
      )
    : null;
  const locationLabel = !post.location
    ? null
    : post.location.privacy === "PRIVATE"
      ? "Private location"
      : (post.location.name ?? "Shared location");

  return (
    <div className="flex flex-col">
      <div className="flex items-start gap-3 p-4">
        <Avatar className="h-10 w-10 shrink-0 border border-border">
          {avatarUrl && <AvatarImage src={avatarUrl} alt={name} />}
          <AvatarFallback className="bg-card-section text-xs font-bold text-primary">
            {initials(name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-foreground">{name}</p>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className="truncate">@{post.author_username}</span>
            <span>·</span>
            <span>{formatRelativeTime(post.created_at)}</span>
          </div>
          {post.community_id && (
            <div className="mt-1.5">
              <CommunityTag communityId={post.community_id} />
            </div>
          )}
        </div>
      </div>

      {post.content && (
        <p className="whitespace-pre-wrap break-words px-4 pb-3 text-sm leading-6 text-foreground">
          {post.content}
        </p>
      )}

      {cover && (
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
          <Image
            src={cover}
            alt={`Catch by ${name}`}
            fill
            loading="eager"
            sizes="(max-width: 768px) 95vw, 600px"
            className="object-cover"
            unoptimized
          />
        </div>
      )}

      <div className="flex items-center gap-1 border-t border-border px-3 py-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onLike}
          disabled={liking}
          aria-pressed={liked}
          className={`min-h-10 gap-1.5 rounded-xl text-xs ${
            liked ? "text-destructive" : "text-muted-foreground hover:text-destructive"
          }`}
        >
          {liking ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Heart size={15} fill={liked ? "currentColor" : "none"} />
          )}
          Like{likeCount > 0 ? ` · ${likeCount}` : ""}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onShare}
          className="min-h-10 gap-1.5 rounded-xl text-xs text-muted-foreground"
        >
          <Share2 size={15} />
          Share{shareCount > 0 ? ` · ${shareCount}` : ""}
        </Button>

        <span className="ml-auto flex items-center gap-1.5 px-2 text-[11px] font-medium text-muted-foreground">
          <MessageCircle size={14} /> {commentCount}
        </span>
      </div>

      {locationLabel && (
        <div className="flex items-center gap-1 px-4 pb-3 text-[11px] text-link">
          <span className="truncate">{locationLabel}</span>
        </div>
      )}
    </div>
  );
}

export default function PostActions({
  post,
  currentUserId,
  onPostUpdated,
  compact = false,
  openComments = false,
  requestedCommentId = null,
  highlightRecentComment = false,
  allowAutoOpen = false,
}: PostActionsProps) {
  const [override, setOverride] = useState<{
    key: string;
    patch: Partial<ApiPost>;
  } | null>(null);
  const [shareCount, setShareCount] = useState(0);
  const [liking, setLiking] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<ApiComment[]>([]);
  const { hideLikeCounts: hideLikes } = usePreferences();
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMoreComments, setHasMoreComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState<ApiComment | null>(null);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [highlightedCommentId, setHighlightedCommentId] = useState<
    string | null
  >(null);
  const handledFocusRef = useRef<string | null>(null);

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

  const loadComments = useCallback(
    async (
      cursor?: string | null,
      append = false,
      focus?: { commentId: string | null; highlight: boolean } | null,
    ) => {
      setCommentsLoading(true);
      setCommentsError(null);
      try {
        const result = await listComments(post.id, { limit: 20, cursor });
        setComments((prev) =>
          append
            ? [
                ...prev,
                ...result.items.filter(
                  (item) => !prev.some((existing) => existing.id === item.id),
                ),
              ]
            : result.items,
        );
        setNextCursor(result.nextCursor);
        setHasMoreComments(result.hasMore);
        const shouldHighlight = focus?.highlight ?? highlightRecentComment;
        if (!append && (openComments || focus) && shouldHighlight) {
          const preferred = focus?.commentId ?? requestedCommentId;
          const requested =
            preferred && result.items.some((item) => item.id === preferred)
              ? preferred
              : null;
          setHighlightedCommentId(requested ?? mostRecentCommentId(result.items));
        }
      } catch (err) {
        setCommentsError(interactionError(err, "Could not load comments"));
      } finally {
        setCommentsLoading(false);
      }
    },
    [post.id, openComments, requestedCommentId, highlightRecentComment],
  );

  const openCommentsFor = useCallback(
    (focus?: { commentId: string | null; highlight: boolean } | null) => {
      const focusKey = `${post.id}:${focus?.commentId ?? "recent"}:${
        focus?.highlight ? "1" : "0"
      }`;
      if (handledFocusRef.current === focusKey) return;
      handledFocusRef.current = focusKey;
      setCommentsOpen(true);
      setReplyTo(null);
      setCommentText("");
      setComments([]);
      setNextCursor(null);
      setHasMoreComments(false);
      setCommentsError(null);
      void loadComments(null, false, focus);
    },
    [post.id, loadComments],
  );

  useEffect(() => {
    if (!allowAutoOpen) return;
    // A pending focus comes from the notification deep-link and carries the
    // comment that was actually resolved, so prefer it over the URL params.
    const pending = takePendingCommentFocus(post.id);
    if (pending) {
      openCommentsFor({
        commentId: pending.commentId,
        highlight: pending.highlight,
      });
      return;
    }
    if (!openComments) return;
    openCommentsFor({
      commentId: requestedCommentId,
      highlight: highlightRecentComment,
    });
  }, [
    allowAutoOpen,
    openComments,
    openCommentsFor,
    post.id,
    requestedCommentId,
    highlightRecentComment,
  ]);

  useEffect(() => {
    if (!highlightedCommentId) return;
    document
      .getElementById(`comment-${highlightedCommentId}`)
      ?.scrollIntoView({ block: "nearest" });
    const timer = window.setTimeout(() => setHighlightedCommentId(null), 1000);
    return () => window.clearTimeout(timer);
  }, [highlightedCommentId]);

  function handleOpenComments() {
    setCommentsOpen(true);
    setReplyTo(null);
    setCommentText("");
    setComments([]);
    setNextCursor(null);
    setHasMoreComments(false);
    setCommentsError(null);
    void loadComments(null, false);
  }

  async function handleSubmitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = commentText.trim();
    if (!content || submittingComment) return;

    setSubmittingComment(true);
    setActionError(null);
    try {
      const created = await createComment(post.id, content, replyTo?.id ?? null);
      void requestBrowserNotificationPermission();
      setComments((prev) =>
        prev.some((item) => item.id === created.id) ? prev : [...prev, created],
      );
      const nextCount = commentCount + 1;
      applyPatch({ comment_count: nextCount });
      emitUpdate({ comment_count: nextCount });
      setCommentText("");
      setReplyTo(null);
    } catch (err) {
      setActionError(interactionError(err, "Could not post comment"));
    } finally {
      setSubmittingComment(false);
    }
  }

  async function handleShare() {
    const url = `${window.location.origin}/feed?post=${encodeURIComponent(post.id)}`;
    let shared = false;
    let message = "Post shared";

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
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

  const repliesByParent = new Map<string, ApiComment[]>();
  for (const comment of comments) {
    if (!comment.parent_comment_id) continue;
    const replies = repliesByParent.get(comment.parent_comment_id) ?? [];
    replies.push(comment);
    repliesByParent.set(comment.parent_comment_id, replies);
  }
  const rootComments = comments.filter(
    (comment) =>
      !comment.parent_comment_id ||
      !comments.some((item) => item.id === comment.parent_comment_id),
  );
  const iconSize = compact ? 14 : 19;

  return (
    <>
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
          className={`min-h-10 gap-2 rounded-xl px-2.5 text-muted-foreground ${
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
          className={`min-h-10 gap-2 rounded-xl px-2.5 text-muted-foreground ${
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

      <Dialog open={commentsOpen} onOpenChange={setCommentsOpen}>
        <DialogContent className="w-[95vw] max-w-2xl overflow-hidden rounded-3xl border border-border bg-card p-0 text-foreground">
          <div className="flex max-h-[90vh] flex-col">
            <div className="min-h-0 max-h-[45vh] shrink-0 overflow-y-auto border-b border-border bg-background/60">
              <PostPreview
                post={post}
                likeCount={likeCount}
                commentCount={commentCount}
                shareCount={shareCount}
                liked={liked}
                liking={liking}
                onLike={() => void handleLike()}
                onShare={() => void handleShare()}
              />
              {(actionError || notice) && (
                <div className="px-4 pb-2">
                  {actionError ? (
                    <p
                      role="alert"
                      className="text-[11px] font-medium text-destructive"
                    >
                      {actionError}
                    </p>
                  ) : (
                    <p
                      role="status"
                      className="text-[11px] font-medium text-icon"
                    >
                      {notice}
                    </p>
                  )}
                </div>
              )}
            </div>

            <DialogHeader className="border-b border-border px-5 py-4 pr-14">
              <DialogTitle>Comments</DialogTitle>
              <DialogDescription>
                {commentCount} {commentCount === 1 ? "comment" : "comments"} on
                this post
              </DialogDescription>
            </DialogHeader>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-3">
                {commentsLoading && comments.length === 0 && (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    Loading comments...
                  </p>
                )}

                {commentsError && (
                  <div className="space-y-2 rounded-2xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    <p>{commentsError}</p>
                    <button
                      type="button"
                      onClick={() => void loadComments(null, false)}
                      className="font-semibold underline"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {!commentsLoading && !commentsError && comments.length === 0 && (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    No comments yet. Be the first to comment.
                  </p>
                )}

                {rootComments.map((comment) => (
                  <div key={comment.id} className="space-y-2">
                    <CommentItem
                      comment={comment}
                      highlighted={highlightedCommentId === comment.id}
                      onReply={setReplyTo}
                    />
                    {(repliesByParent.get(comment.id) ?? []).map((reply) => (
                      <CommentItem
                        key={reply.id}
                        comment={reply}
                        nested
                        highlighted={highlightedCommentId === reply.id}
                        onReply={setReplyTo}
                      />
                    ))}
                  </div>
                ))}

                {hasMoreComments && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void loadComments(nextCursor, true)}
                    disabled={commentsLoading}
                    className="w-full rounded-full text-xs"
                  >
                    {commentsLoading ? "Loading..." : "Load more comments"}
                  </Button>
                )}
              </div>

              <form
                onSubmit={handleSubmitComment}
                className="space-y-2 border-t border-border px-5 py-3"
              >
                {replyTo && (
                  <div className="flex items-center justify-between rounded-xl bg-muted px-3 py-2 text-[11px] text-muted-foreground">
                    <span>
                      Replying to{" "}
                      <strong className="text-foreground">
                        {replyTo.author_display_name || replyTo.author_username}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setReplyTo(null)}
                      aria-label="Cancel reply"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}
                <Textarea
                  value={commentText}
                  onChange={(event) => setCommentText(event.target.value)}
                  maxLength={1000}
                  rows={2}
                  placeholder="Write a comment..."
                  className="resize-none rounded-2xl border-border bg-background text-sm text-foreground"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">
                    {currentUserId ? "" : "Log in to comment"}
                  </span>
                  <Button
                    type="submit"
                    disabled={submittingComment || commentText.trim().length === 0}
                    className="min-h-10 gap-2 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                  >
                    {submittingComment && (
                      <Loader2 size={14} className="animate-spin" />
                    )}
                    Comment
                  </Button>
                </div>
              </form>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
