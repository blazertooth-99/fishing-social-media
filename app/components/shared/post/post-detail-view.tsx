"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  Loader2,
  MapPin,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  Send,
  Trash2,
  X,
} from "lucide-react";

import DesktopSidebar from "@/app/components/desktop/desktop-sidebar";
import MobileBottomNav from "@/app/components/mobile/mobile-bottom-nav";
import CommunityTag from "@/app/components/shared/post/community-tag";
import EditPostDialog from "@/app/components/shared/post/edit-post-dialog";
import PostActions from "@/app/components/shared/post/post-actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/app/components/providers/auth-provider";
import { getAvatarUrl } from "@/lib/api/media";
import {
  createComment,
  deletePost,
  extractApiErrorMessage,
  formatRelativeTime,
  getPostById,
  listComments,
  resolveMediaUrl,
  type ApiComment,
  type ApiPost,
} from "@/lib/api/posts";
import { requestBrowserNotificationPermission } from "@/lib/browser-notifications";
import { takePendingCommentFocus } from "@/lib/notification-focus";

interface PostDetailViewProps {
  postId: string;
  requestedCommentId?: string | null;
  highlightRecentComment?: boolean;
}

function initials(name: string): string {
  return name
    .split(/[\s_]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function interactionError(err: unknown, fallback: string): string {
  const status = (err as { status?: number })?.status;
  if (status === 401) return "Please log in to continue.";
  return extractApiErrorMessage(err, fallback);
}

function mostRecentCommentId(items: ApiComment[]): string | null {
  if (items.length === 0) return null;
  return items.reduce((latest, item) => {
    const itemTime = Date.parse(item.created_at);
    const latestTime = Date.parse(latest.created_at);
    if (!Number.isFinite(itemTime)) return latest;
    return !Number.isFinite(latestTime) || itemTime > latestTime
      ? item
      : latest;
  }).id;
}

function CommentBubble({
  comment,
  nested = false,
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
  const handle = comment.author_username ? `@${comment.author_username}` : null;
  const avatarUrl = getAvatarUrl(comment.author_avatar_media_id ?? null);

  return (
    <div className="flex items-start gap-3">
      {comment.author_username ? (
        <Link
          href={`/users/${encodeURIComponent(comment.author_username)}`}
          className="relative z-10 shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Avatar
            className={`${nested ? "h-7 w-7" : "h-9 w-9"} border border-border bg-card`}
          >
            {avatarUrl && <AvatarImage src={avatarUrl} alt={name} />}
            <AvatarFallback className="bg-card-section text-[11px] font-bold text-secondary-foreground">
              {initials(name)}
            </AvatarFallback>
          </Avatar>
        </Link>
      ) : (
        <Avatar
          className={`relative z-10 ${nested ? "h-7 w-7" : "h-9 w-9"} shrink-0 border border-border bg-card`}
        >
          {avatarUrl && <AvatarImage src={avatarUrl} alt={name} />}
          <AvatarFallback className="bg-card-section text-[11px] font-bold text-primary">
            {initials(name)}
          </AvatarFallback>
        </Avatar>
      )}

      <div
        id={`comment-${comment.id}`}
        className={`min-w-0 flex-1 rounded-2xl border px-3.5 py-2.5 transition-colors duration-150 ${
          highlighted
            ? "border-link bg-card-section ring-2 ring-link/40"
            : "border-border/80 bg-card"
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          {comment.author_username ? (
            <Link
              href={`/users/${encodeURIComponent(comment.author_username)}`}
              className="truncate text-xs font-semibold text-foreground hover:underline"
            >
              {name}
            </Link>
          ) : (
            <p className="truncate text-xs font-semibold text-foreground">
              {name}
            </p>
          )}
          {handle && (
            <span className="truncate text-xs text-muted-foreground">
              {handle}
            </span>
          )}
          {comment.created_at && (
            <span className="shrink-0 text-xs text-muted-foreground">
              · {formatRelativeTime(comment.created_at)}
            </span>
          )}
        </div>

        <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-foreground">
          {comment.content}
        </p>

        {!nested && (
          <div className="mt-1.5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => onReply(comment)}
              className="min-h-8 text-xs font-semibold text-link transition-colors hover:underline"
            >
              Reply
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PostDetailView({
  postId,
  requestedCommentId = null,
  highlightRecentComment = false,
}: PostDetailViewProps) {
  const router = useRouter();
  const { user } = useAuth();
  const currentUserId = user?.user_id ?? null;

  const [post, setPost] = useState<ApiPost | null>(null);
  const [postLoading, setPostLoading] = useState(true);
  const [postNotFound, setPostNotFound] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);

  const [comments, setComments] = useState<ApiComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMoreComments, setHasMoreComments] = useState(false);

  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState<ApiComment | null>(null);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [highlightedCommentId, setHighlightedCommentId] = useState<
    string | null
  >(null);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const commentInputRef = useRef<HTMLTextAreaElement | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const pendingFocusRef = useRef<{
    postId: string;
    focus: { commentId?: string | null; highlight?: boolean } | null;
  } | null>(null);
  const requestSeqRef = useRef(0);

  const focusCommentInput = useCallback(() => {
    commentInputRef.current?.focus();
    commentInputRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, []);

  const handleBack = useCallback(() => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/feed");
  }, [router]);

  const loadPost = useCallback(async (seq?: number) => {
    const activeSeq = seq ?? ++requestSeqRef.current;
    setPostLoading(true);
    setPostError(null);
    setPostNotFound(false);
    try {
      const data = await getPostById(postId);
      if (activeSeq !== requestSeqRef.current) return;
      setPost(data);
    } catch (err) {
      if (activeSeq !== requestSeqRef.current) return;
      const status = (err as { status?: number })?.status;
      if (status === 404) {
        setPostNotFound(true);
      } else {
        setPostError(extractApiErrorMessage(err, "Failed to load post."));
      }
    } finally {
      if (activeSeq === requestSeqRef.current) {
        setPostLoading(false);
      }
    }
  }, [postId]);

  const loadComments = useCallback(
    async (
      cursor: string | null = null,
      append = false,
      focus?: { commentId?: string | null; highlight?: boolean },
      seq?: number,
    ) => {
      const activeSeq = seq ?? requestSeqRef.current;
      setCommentsLoading(true);
      setCommentsError(null);
      try {
        const res = await listComments(postId, {
          cursor: cursor ?? undefined,
          limit: 25,
        });
        if (activeSeq !== requestSeqRef.current) return;
        setComments((prev) => {
          if (!append) return res.items;
          const seen = new Set(prev.map((c) => c.id));
          return [...prev, ...res.items.filter((c) => !seen.has(c.id))];
        });
        setNextCursor(res.nextCursor ?? null);
        setHasMoreComments(Boolean(res.hasMore));

        const targetComment = focus?.commentId ?? requestedCommentId;
        const shouldHighlight =
          focus?.highlight ??
          (highlightRecentComment || Boolean(targetComment));

        if (!append && shouldHighlight) {
          const match =
            (targetComment &&
              res.items.find((item) => item.id === targetComment)?.id) ||
            mostRecentCommentId(res.items);

          if (match) {
            setHighlightedCommentId(match);
            if (highlightTimerRef.current) {
              window.clearTimeout(highlightTimerRef.current);
            }
            window.requestAnimationFrame(() => {
              document
                .getElementById(`comment-${match}`)
                ?.scrollIntoView({ behavior: "smooth", block: "center" });
            });
            highlightTimerRef.current = window.setTimeout(() => {
              setHighlightedCommentId(null);
              highlightTimerRef.current = null;
            }, 3500);
          }
        }
      } catch (err) {
        if (activeSeq !== requestSeqRef.current) return;
        setCommentsError(interactionError(err, "Failed to load comments."));
      } finally {
        if (activeSeq === requestSeqRef.current) {
          setCommentsLoading(false);
        }
      }
    },
    [postId, requestedCommentId, highlightRecentComment],
  );

  useEffect(() => {
    const seq = ++requestSeqRef.current;
    if (pendingFocusRef.current?.postId !== postId) {
      const pending = takePendingCommentFocus(postId);
      pendingFocusRef.current = {
        postId,
        focus: pending
          ? { commentId: pending.commentId, highlight: pending.highlight }
          : null,
      };
    }

    let cancelled = false;
    async function init() {
      await Promise.resolve();
      if (cancelled) return;
      void loadPost(seq);
      void loadComments(
        null,
        false,
        pendingFocusRef.current?.focus ?? undefined,
        seq,
      );
    }

    void init();
    return () => {
      cancelled = true;
      requestSeqRef.current += 1;
      if (highlightTimerRef.current) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, [loadPost, loadComments, postId]);

  const handleReplySelect = useCallback(
    (comment: ApiComment) => {
      setReplyTo(comment);
      focusCommentInput();
    },
    [focusCommentInput],
  );

  async function handleSubmitComment(event: FormEvent) {
    event.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || submittingComment) return;

    setSubmittingComment(true);
    setCommentsError(null);
    try {
      const created = await createComment(
        postId,
        trimmed,
        replyTo?.id ?? null,
      );
      setComments((prev) => [...prev, created]);
      setCommentText("");
      setReplyTo(null);
      setPost((prev) =>
        prev ? { ...prev, comment_count: (prev.comment_count ?? 0) + 1 } : prev,
      );
      void requestBrowserNotificationPermission();
    } catch (err) {
      setCommentsError(interactionError(err, "Failed to post comment."));
    } finally {
      setSubmittingComment(false);
    }
  }

  async function handleConfirmDelete() {
    if (!post || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deletePost(post.id);
      setDeleteOpen(false);
      router.replace("/feed");
    } catch (err) {
      setDeleteError(extractApiErrorMessage(err, "Failed to delete post."));
    } finally {
      setDeleting(false);
    }
  }

  const { rootComments, repliesByParent } = useMemo(() => {
    const roots: ApiComment[] = [];
    const byParent = new Map<string, ApiComment[]>();
    const ids = new Set(comments.map((c) => c.id));

    for (const comment of comments) {
      if (comment.parent_comment_id && ids.has(comment.parent_comment_id)) {
        const list = byParent.get(comment.parent_comment_id) ?? [];
        list.push(comment);
        byParent.set(comment.parent_comment_id, list);
      } else {
        roots.push(comment);
      }
    }
    return { rootComments: roots, repliesByParent: byParent };
  }, [comments]);

  const isOwner = Boolean(
    post && currentUserId && post.author_id === currentUserId,
  );
  const authorName =
    post?.author_display_name || post?.author_username || "Angler";
  const avatarUrl = getAvatarUrl(post?.author_avatar_media_id ?? null);
  const cover = post?.media?.[0]
    ? resolveMediaUrl(
        post.media[0].display_url || post.media[0].thumbnail_url,
      )
    : null;
  const locationLabel = !post?.location
    ? null
    : post.location.privacy === "PRIVATE"
      ? "Private location"
      : (post.location.name ?? "Shared location");

  return (
    <div className="min-h-dvh bg-background pb-24 text-foreground md:pb-8">
      <div className="mx-auto grid max-w-[1380px] grid-cols-1 gap-6 md:grid-cols-[220px_minmax(0,1fr)] md:px-4 md:py-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8 lg:px-8">
        <aside className="hidden md:block">
          <div className="sticky top-6 overflow-hidden rounded-2xl border border-border bg-navigation">
            <DesktopSidebar />
          </div>
        </aside>

        <main className="min-w-0">
          <div className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-2xl flex-col md:min-h-[calc(100vh-3rem)]">
            <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-background/95 px-3 py-2.5 backdrop-blur-md md:rounded-t-2xl md:border md:border-b-0 md:bg-card/95 md:px-4">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleBack}
                aria-label="Go back"
                className="min-h-11 gap-2 rounded-xl px-3 text-sm font-semibold text-foreground hover:bg-text-hover"
              >
                <ArrowLeft size={18} aria-hidden="true" />
                Back
              </Button>
              <h1 className="text-base font-bold tracking-tight text-foreground">
                Post
              </h1>
            </header>

            <div className="flex-1 space-y-4 px-3 py-4 md:border-x md:border-border md:bg-card/40 md:px-5">
              {postLoading ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="animate-pulse rounded-2xl border border-border bg-card p-5"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-full bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-36 rounded bg-muted" />
                      <div className="h-3 w-24 rounded bg-muted" />
                    </div>
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="h-4 w-full rounded bg-muted" />
                    <div className="h-4 w-3/4 rounded bg-muted" />
                  </div>
                  <div className="mt-4 aspect-[4/3] w-full rounded-xl bg-muted" />
                </div>
              ) : postError ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-destructive/30 bg-card p-8 text-center"
                >
                  <h2 className="text-base font-bold text-foreground">
                    Could not load post
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {postError}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void loadPost()}
                    className="mt-4 min-h-11 gap-2 rounded-xl border-border text-xs font-semibold text-foreground hover:bg-text-hover"
                  >
                    <RefreshCw size={14} aria-hidden="true" />
                    Retry
                  </Button>
                </div>
              ) : postNotFound || !post ? (
                <div className="rounded-2xl border border-border bg-card p-8 text-center">
                  <h2 className="text-base font-bold text-foreground">
                    Post not found
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    This post may have been deleted or is no longer available.
                  </p>
                  <Button
                    type="button"
                    onClick={() => router.push("/feed")}
                    className="mt-4 min-h-11 rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                  >
                    Back to Home Feed
                  </Button>
                </div>
              ) : (
                <>
                  <article className="overflow-hidden rounded-2xl border border-border bg-card">
                    <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
                      <div className="flex min-w-0 items-center gap-3">
                        <Link
                          href={`/users/${encodeURIComponent(post.author_username)}`}
                          className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Avatar className="h-11 w-11 border border-border">
                            {avatarUrl && (
                              <AvatarImage src={avatarUrl} alt={authorName} />
                            )}
                            <AvatarFallback className="bg-card-section text-xs font-bold text-secondary-foreground">
                              {initials(authorName)}
                            </AvatarFallback>
                          </Avatar>
                        </Link>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2">
                            <Link
                              href={`/users/${encodeURIComponent(post.author_username)}`}
                              className="truncate text-sm font-bold text-foreground hover:underline"
                            >
                              {authorName}
                            </Link>
                            <span className="shrink-0 text-xs text-muted-foreground">
                              {formatRelativeTime(post.created_at)}
                            </span>
                          </div>
                          <Link
                            href={`/users/${encodeURIComponent(post.author_username)}`}
                            className="block truncate text-xs text-muted-foreground hover:text-link"
                          >
                            @{post.author_username}
                          </Link>
                          {post.community_id && (
                            <div className="mt-1.5">
                              <CommunityTag communityId={post.community_id} />
                            </div>
                          )}
                        </div>
                      </div>

                      {isOwner ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label="Post options"
                                className="h-10 w-10 rounded-full text-muted-foreground hover:bg-text-hover hover:text-foreground"
                              />
                            }
                          >
                            <MoreHorizontal size={18} />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem
                              onClick={() => setEditOpen(true)}
                              className="cursor-pointer gap-2"
                            >
                              <Pencil size={15} />
                              <span>Edit post</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => {
                                setDeleteError(null);
                                setDeleteOpen(true);
                              }}
                              className="cursor-pointer gap-2"
                            >
                              <Trash2 size={15} />
                              <span>Delete post</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : (
                        <Link
                          href={`/users/${encodeURIComponent(post.author_username)}`}
                          aria-label={`View @${post.author_username}`}
                          className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-text-hover hover:text-foreground"
                        >
                          <MoreHorizontal size={18} />
                        </Link>
                      )}
                    </div>

                    <div className="px-4 pb-3 sm:px-5">
                      <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-foreground">
                        {post.content}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {locationLabel && (
                          <Badge
                            variant="secondary"
                            className="gap-1 rounded-full bg-card-section text-link"
                          >
                            <MapPin size={12} />
                            {locationLabel}
                          </Badge>
                        )}
                        <Badge
                          variant="secondary"
                          className="gap-1 rounded-full bg-muted text-muted-foreground"
                        >
                          {post.privacy}
                          {post.location ? ` · ${post.location.privacy}` : ""}
                        </Badge>
                      </div>
                    </div>

                    {cover && (
                      <div className="px-4 pb-3 sm:px-5">
                        <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-muted">
                          <Image
                            src={cover}
                            alt={`Catch by ${authorName}`}
                            fill
                            priority
                            sizes="(max-width: 768px) 95vw, 640px"
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between border-t border-border px-4 py-2.5 sm:px-5">
                      <PostActions
                        post={post}
                        currentUserId={currentUserId}
                        onPostUpdated={setPost}
                        onCommentClick={focusCommentInput}
                      />

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Save post"
                        className="h-10 w-10 rounded-full text-muted-foreground hover:bg-text-hover hover:text-foreground"
                      >
                        <Bookmark size={17} />
                      </Button>
                    </div>
                  </article>

                  <section aria-label="Comments" className="space-y-3 pb-4">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="text-sm font-bold text-foreground">
                        Comments{" "}
                        <span className="font-medium text-muted-foreground">
                          ({post.comment_count ?? comments.length})
                        </span>
                      </h2>
                    </div>

                    {commentsLoading && comments.length === 0 && (
                      <div className="space-y-3">
                        {[0, 1, 2].map((i) => (
                          <div
                            key={i}
                            className="flex animate-pulse items-start gap-3 rounded-2xl border border-border bg-card p-3.5"
                          >
                            <div className="h-9 w-9 shrink-0 rounded-full bg-muted" />
                            <div className="flex-1 space-y-2">
                              <div className="h-3.5 w-32 rounded bg-muted" />
                              <div className="h-3.5 w-full rounded bg-muted" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {commentsError && (
                      <div
                        role="alert"
                        className="space-y-2 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
                      >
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

                    {!commentsLoading &&
                      !commentsError &&
                      comments.length === 0 && (
                        <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-center">
                          <p className="text-sm font-medium text-foreground">
                            No comments yet
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Start the conversation below.
                          </p>
                        </div>
                      )}

                    <div className="space-y-4">
                      {rootComments.map((comment) => {
                        const replies = repliesByParent.get(comment.id) ?? [];
                        const hasReplies = replies.length > 0;

                        return (
                          <div key={comment.id} className="relative">
                            {hasReplies && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute left-[17px] top-10 h-4 w-0.5 bg-border"
                              />
                            )}

                            <CommentBubble
                              comment={comment}
                              highlighted={highlightedCommentId === comment.id}
                              onReply={handleReplySelect}
                            />

                            {hasReplies && (
                              <div className="mt-2.5 space-y-2.5 pl-9 sm:pl-11">
                                {replies.map((reply, replyIdx) => {
                                  const isLastReply =
                                    replyIdx === replies.length - 1;
                                  return (
                                    <div key={reply.id} className="relative">
                                      {!isLastReply && (
                                        <span
                                          aria-hidden="true"
                                          className="pointer-events-none absolute -bottom-3 -left-[19px] top-0 w-0.5 bg-border sm:-left-[27px]"
                                        />
                                      )}
                                      <span
                                        aria-hidden="true"
                                        className="pointer-events-none absolute -left-[19px] -top-2.5 h-7 w-4 rounded-bl-xl border-b-2 border-l-2 border-border sm:-left-[27px] sm:w-6"
                                      />
                                      <CommentBubble
                                        comment={reply}
                                        nested
                                        highlighted={
                                          highlightedCommentId === reply.id
                                        }
                                        onReply={handleReplySelect}
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {hasMoreComments && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => void loadComments(nextCursor, true)}
                        disabled={commentsLoading}
                        className="min-h-11 w-full rounded-xl border-border bg-card text-xs font-semibold text-foreground hover:bg-text-hover"
                      >
                        {commentsLoading ? "Loading..." : "Load more comments"}
                      </Button>
                    )}
                  </section>
                </>
              )}
            </div>

            {post && !postLoading && !postNotFound && !postError && (
              <form
                onSubmit={handleSubmitComment}
                className="sticky bottom-[76px] z-20 space-y-2 border-t border-border bg-card/95 p-3 backdrop-blur-md md:bottom-0 md:rounded-b-2xl md:border md:p-4"
              >
                {replyTo && (
                  <div className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground">
                    <span className="truncate">
                      Replying to{" "}
                      <strong className="font-semibold text-foreground">
                        {replyTo.author_display_name || replyTo.author_username}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setReplyTo(null)}
                      aria-label="Cancel reply"
                      className="ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-text-hover hover:text-foreground"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

                <div className="flex items-end gap-2">
                  <Textarea
                    ref={commentInputRef}
                    value={commentText}
                    onChange={(event) => setCommentText(event.target.value)}
                    maxLength={1000}
                    rows={2}
                    placeholder={
                      replyTo
                        ? `Reply to ${replyTo.author_display_name || replyTo.author_username}...`
                        : "Write a comment..."
                    }
                    className="min-h-11 flex-1 resize-none rounded-xl border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-link focus-visible:ring-link/20"
                  />
                  <Button
                    type="submit"
                    disabled={
                      submittingComment || commentText.trim().length === 0
                    }
                    className="min-h-11 shrink-0 gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                  >
                    {submittingComment ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Send size={15} />
                    )}
                    <span className="hidden sm:inline">Comment</span>
                  </Button>
                </div>

                {!currentUserId && (
                  <p className="text-xs text-muted-foreground">
                    Log in to leave a comment.
                  </p>
                )}
              </form>
            )}
          </div>
        </main>
      </div>

      <div className="md:hidden">
        <MobileBottomNav />
      </div>

      {post && isOwner && (
        <>
          <EditPostDialog
            post={post}
            open={editOpen}
            onOpenChange={setEditOpen}
            onUpdated={(updated) => setPost(updated)}
          />

          <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <DialogContent className="rounded-2xl border border-border bg-card text-foreground sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>Delete this post?</DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  This removes the post and its comments permanently.
                </DialogDescription>
              </DialogHeader>
              {deleteError && (
                <p
                  role="alert"
                  className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                >
                  {deleteError}
                </p>
              )}
              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDeleteOpen(false)}
                  disabled={deleting}
                  className="min-h-11 rounded-xl border-border text-foreground hover:bg-text-hover"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => void handleConfirmDelete()}
                  disabled={deleting}
                  className="min-h-11 gap-2 rounded-xl"
                >
                  {deleting && <Loader2 size={14} className="animate-spin" />}
                  Delete
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
