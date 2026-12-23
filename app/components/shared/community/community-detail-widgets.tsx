"use client";

import { Fragment, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CalendarDays,
  Check,
  Crown,
  ExternalLink,
  Flag,
  Heart,
  Link2,
  Loader2,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Send,
  Share2,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";

import EditPostDialog from "@/app/components/shared/post/edit-post-dialog";
import type { ReportTarget } from "@/app/components/shared/community/report-dialog";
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";

import type {
  ApiCommunity,
  ApiCommunityEvent,
  ApiCommunityMember,
  ApiCommunityPost,
  ApiCommunityPostMedia,
} from "@/lib/api/communities";
import { getAvatarUrl } from "@/lib/api/media";
import {
  createComment,
  deleteComment,
  deletePost,
  extractApiErrorMessage,
  formatRelativeTime,
  likePost,
  listComments,
  resolveMediaUrl,
  unlikePost,
  updateComment,
  type ApiComment,
  type ApiPost,
} from "@/lib/api/posts";
import {
  extractSocialErrorMessage,
  followUser,
  unfollowUser,
} from "@/lib/api/social";

export function communityInitials(name: string): string {
  return (
    name
      .split(/[\s_-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "FC"
  );
}

export function CommunityAvatarBadge({
  community,
  size = 48,
  className = "",
}: {
  community: Pick<ApiCommunity, "name" | "avatar_media_id">;
  size?: number;
  className?: string;
}) {
  const src = getAvatarUrl(community.avatar_media_id);
  return (
    <div
      style={{ width: size, height: size }}
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-card-section font-bold text-primary ${className}`}
    >
      {src ? (
        <Image
          src={src}
          alt={`${community.name} avatar`}
          width={size}
          height={size}
          className="h-full w-full object-cover"
          unoptimized
        />
      ) : (
        <span
          aria-hidden="true"
          className={size >= 56 ? "text-base" : "text-xs"}
        >
          {communityInitials(community.name)}
        </span>
      )}
    </div>
  );
}

export function RoleBadge({ role }: { role: string }) {
  const normalized = role.toUpperCase();
  if (normalized === "OWNER") {
    return (
      <Badge className="gap-1 rounded-md border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300 hover:bg-amber-500/15">
        <Crown size={11} aria-hidden="true" />
        Owner
      </Badge>
    );
  }
  if (normalized === "ADMIN" || normalized === "MODERATOR") {
    return (
      <Badge className="gap-1 rounded-md border border-violet-200 bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-800 hover:bg-violet-50">
        <ShieldCheck size={11} aria-hidden="true" />
        {normalized === "ADMIN" ? "Admin" : "Moderator"}
      </Badge>
    );
  }
  return (
    <Badge
      variant="secondary"
      className="rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-muted"
    >
      Member
    </Badge>
  );
}

export function RichPostText({
  text,
  onSelectHashtag,
}: {
  text: string;
  onSelectHashtag?: (tag: string) => void;
}) {
  const parts = text.split(/(@[a-zA-Z0-9_]+|#[a-zA-Z0-9_]+)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith("@") && part.length > 1) {
          const username = part.slice(1);
          return (
            <Link
              key={`${part}-${idx}`}
              href={`/users/${encodeURIComponent(username)}`}
              className="font-semibold text-link underline-offset-2 hover:underline"
            >
              {part}
            </Link>
          );
        }
        if (part.startsWith("#") && part.length > 1 && onSelectHashtag) {
          const tag = part.slice(1);
          return (
            <button
              key={`${part}-${idx}`}
              type="button"
              onClick={() => onSelectHashtag(tag)}
              className="inline font-semibold text-link underline-offset-2 hover:underline"
            >
              {part}
            </button>
          );
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </>
  );
}

export function MemberRow({
  member,
  currentUserId,
}: {
  member: ApiCommunityMember;
  currentUserId?: string | null;
}) {
  const avatarSrc = getAvatarUrl(member.avatar_media_id);
  const displayName = member.display_name || member.username;
  const isSelf = Boolean(currentUserId && currentUserId === member.user_id);

  const [following, setFollowing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [followError, setFollowError] = useState<string | null>(null);

  const joinedLabel = member.joined_at
    ? new Date(member.joined_at).toLocaleDateString(undefined, {
        month: "short",
        year: "numeric",
      })
    : null;

  async function handleToggleFollow() {
    if (followBusy || isSelf) return;
    const next = !following;
    setFollowBusy(true);
    setFollowError(null);
    setFollowing(next);
    try {
      if (next) {
        await followUser(member.username);
      } else {
        await unfollowUser(member.username);
      }
    } catch (err) {
      setFollowing(!next);
      setFollowError(extractSocialErrorMessage(err, "Could not update follow."));
    } finally {
      setFollowBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:bg-text-hover">
      <Link
        href={`/users/${encodeURIComponent(member.username)}`}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Avatar className="h-10 w-10 shrink-0 border border-border">
          {avatarSrc && <AvatarImage src={avatarSrc} alt={displayName} />}
          <AvatarFallback className="bg-card-section text-xs font-bold text-primary">
            {communityInitials(displayName)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold text-foreground">
              {displayName}
            </p>
            <RoleBadge role={member.role} />
          </div>
          <p className="truncate text-xs text-muted-foreground">
            @{member.username}
            {joinedLabel ? ` · Joined ${joinedLabel}` : ""}
          </p>
          {followError && (
            <p role="alert" className="mt-0.5 text-xs font-medium text-destructive">
              {followError}
            </p>
          )}
        </div>
      </Link>

      {currentUserId && !isSelf && (
        <Button
          type="button"
          variant={following ? "outline" : "default"}
          disabled={followBusy}
          onClick={() => void handleToggleFollow()}
          aria-pressed={following}
          className={
            following
              ? "min-h-11 shrink-0 gap-1.5 rounded-xl border-border px-3.5 text-xs font-semibold text-foreground hover:bg-text-hover"
              : "min-h-11 shrink-0 gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
          }
        >
          {followBusy ? (
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          ) : following ? (
            <>
              <UserCheck size={14} aria-hidden="true" />
              Following
            </>
          ) : (
            <>
              <UserPlus size={14} aria-hidden="true" />
              Follow
            </>
          )}
        </Button>
      )}
    </div>
  );
}

function formatEventDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function CommunityEventCard({
  event,
  communitySlug,
}: {
  event: ApiCommunityEvent;
  communitySlug: string;
}) {
  const [copied, setCopied] = useState(false);
  const startDate = new Date(event.starts_at);
  const validStart = !Number.isNaN(startDate.getTime());
  const monthLabel = validStart
    ? startDate.toLocaleDateString(undefined, { month: "short" }).toUpperCase()
    : "EVT";
  const dayLabel = validStart ? String(startDate.getDate()) : "--";
  const statusUpper = String(event.status || "UPCOMING").toUpperCase();

  const statusBadgeClass =
    statusUpper === "UPCOMING"
      ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
      : statusUpper === "ONGOING"
        ? "border-cyan-300 bg-cyan-50 text-cyan-800"
        : "border-border bg-muted text-muted-foreground";

  const organizerAvatar = getAvatarUrl(event.organizer_avatar_media_id);
  const organizerName =
    event.organizer_display_name || event.organizer_username || "Organizer";

  async function handleCopyEventLink() {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/community/${encodeURIComponent(communitySlug)}?tab=events`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <article className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start gap-3.5">
        <div
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-border bg-card-section text-primary"
        >
          <span className="text-[10px] font-bold tracking-wide">
            {monthLabel}
          </span>
          <span className="text-lg font-bold leading-tight">{dayLabel}</span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge
              variant="secondary"
              className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusBadgeClass}`}
            >
              {statusUpper}
            </Badge>
            <span className="text-xs text-muted-foreground">
              <CalendarDays
                size={13}
                className="mr-1 inline -translate-y-0.5"
                aria-hidden="true"
              />
              {formatEventDateTime(event.starts_at)}
            </span>
          </div>

          <h3 className="mt-1.5 text-base font-bold text-foreground">
            {event.title}
          </h3>

          {event.ends_at && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              Ends: {formatEventDateTime(event.ends_at)}
            </p>
          )}

          {event.location_name && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <MapPin size={13} className="shrink-0 text-link" aria-hidden="true" />
              <span>{event.location_name}</span>
            </p>
          )}

          {event.description && (
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-foreground/90">
              {event.description}
            </p>
          )}

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <Link
              href={`/users/${encodeURIComponent(event.organizer_username)}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg pr-2 text-xs text-muted-foreground hover:text-foreground"
            >
              <Avatar className="h-6 w-6 border border-border">
                {organizerAvatar && (
                  <AvatarImage src={organizerAvatar} alt={organizerName} />
                )}
                <AvatarFallback className="bg-card-section text-[10px] font-bold text-primary">
                  {communityInitials(organizerName)}
                </AvatarFallback>
              </Avatar>
              <span>
                Hosted by <strong className="font-semibold">{organizerName}</strong>
              </span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleCopyEventLink()}
                className="min-h-11 gap-1.5 rounded-xl border-border px-3 text-xs font-semibold text-foreground hover:bg-text-hover"
              >
                {copied ? (
                  <>
                    <Check size={14} aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Link2 size={14} aria-hidden="true" />
                    Share
                  </>
                )}
              </Button>

              {event.external_registration_url && (
                <a
                  href={event.external_registration_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Register
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

function resolvePostLocationLabel(
  location: ApiCommunityPost["location"],
): string | null {
  if (!location) return null;
  if (location.privacy === "PRIVATE") return "Private location";
  if (location.privacy === "APPROXIMATE") {
    return location.name
      ? `${location.name} (approx. 2 km area)`
      : "Approximate area (2 km)";
  }
  return location.name || "Shared coordinates";
}

interface CommunityPostCardProps {
  post: ApiCommunityPost;
  communitySlug: string;
  currentUserId?: string | null;
  canModerate?: boolean;
  authorRole?: string | null;
  onPostUpdated?: (post: ApiPost | ApiCommunityPost) => void;
  onPostDeleted?: (postId: string) => void;
  onReport?: (target: ReportTarget) => void;
  onSelectHashtag?: (tag: string) => void;
}

export function CommunityPostCard({
  post,
  communitySlug,
  currentUserId,
  canModerate = false,
  authorRole,
  onPostUpdated,
  onPostDeleted,
  onReport,
  onSelectHashtag,
}: CommunityPostCardProps) {
  const isAuthor = Boolean(currentUserId && currentUserId === post.author_id);
  const canDelete = isAuthor || canModerate;
  const authorName = post.author_display_name || post.author_username || "Angler";
  const authorAvatar = getAvatarUrl(post.author_avatar_media_id);
  const photos = (post.media ?? []).slice(0, 4);
  const extraPhotoCount = Math.max(0, (post.media?.length ?? 0) - 4);
  const locationLabel = resolvePostLocationLabel(post.location);
  const isEdited =
    Boolean(post.updated_at && post.created_at) &&
    Math.abs(Date.parse(post.updated_at) - Date.parse(post.created_at)) > 3000;

  const [liked, setLiked] = useState(Boolean(post.is_liked));
  const [likeCount, setLikeCount] = useState(post.like_count ?? 0);
  const [liking, setLiking] = useState(false);

  const [commentCount, setCommentCount] = useState(post.comment_count ?? 0);
  const [commentsExpanded, setCommentsExpanded] = useState(false);
  const [comments, setComments] = useState<ApiComment[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [commentsCursor, setCommentsCursor] = useState<string | null>(null);
  const [hasMoreComments, setHasMoreComments] = useState(false);

  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState<ApiComment | null>(null);
  const [submittingComment, setSubmittingComment] = useState(false);

  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [savingCommentEdit, setSavingCommentEdit] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);
  const [lightboxMedia, setLightboxMedia] =
    useState<ApiCommunityPostMedia | null>(null);

  const [feedback, setFeedback] = useState<{
    kind: "error" | "ok";
    text: string;
  } | null>(null);

  function showNotice(kind: "error" | "ok", text: string) {
    setFeedback({ kind, text });
    if (kind === "ok" && typeof window !== "undefined") {
      window.setTimeout(() => setFeedback(null), 2500);
    }
  }

  async function handleToggleLike() {
    if (liking) return;
    const nextLiked = !liked;
    const prevCount = likeCount;
    const nextCount = Math.max(0, prevCount + (nextLiked ? 1 : -1));

    setLiking(true);
    setLiked(nextLiked);
    setLikeCount(nextCount);
    setFeedback(null);

    try {
      const status = nextLiked
        ? await likePost(post.id, { is_liked: true, like_count: nextCount })
        : await unlikePost(post.id, { is_liked: false, like_count: nextCount });
      setLiked(status.is_liked);
      setLikeCount(status.like_count);
      onPostUpdated?.({
        ...post,
        is_liked: status.is_liked,
        like_count: status.like_count,
      });
    } catch (err) {
      setLiked(!nextLiked);
      setLikeCount(prevCount);
      const code = (err as { status?: number })?.status;
      showNotice(
        "error",
        code === 401
          ? "Log in to like posts."
          : extractApiErrorMessage(err, "Could not update like."),
      );
    } finally {
      setLiking(false);
    }
  }

  async function fetchComments(cursor?: string | null, append = false) {
    setCommentsLoading(true);
    setCommentsError(null);
    try {
      const res = await listComments(post.id, { limit: 20, cursor });
      setComments((prev) => {
        if (!append) return res.items;
        const existing = new Set(prev.map((c) => c.id));
        return [...prev, ...res.items.filter((c) => !existing.has(c.id))];
      });
      setCommentsCursor(res.nextCursor);
      setHasMoreComments(res.hasMore);
      setCommentsLoaded(true);
    } catch (err) {
      setCommentsError(extractApiErrorMessage(err, "Failed to load comments."));
    } finally {
      setCommentsLoading(false);
    }
  }

  function handleToggleComments() {
    const next = !commentsExpanded;
    setCommentsExpanded(next);
    if (next && !commentsLoaded && !commentsLoading) {
      void fetchComments(null, false);
    }
  }

  async function handleCreateComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = commentText.trim();
    if (!clean || submittingComment) return;

    setSubmittingComment(true);
    setFeedback(null);
    try {
      const created = await createComment(post.id, clean, replyTo?.id ?? null);
      setComments((prev) =>
        prev.some((c) => c.id === created.id) ? prev : [...prev, created],
      );
      const nextTotal = commentCount + 1;
      setCommentCount(nextTotal);
      setCommentText("");
      setReplyTo(null);
      onPostUpdated?.({ ...post, comment_count: nextTotal });
    } catch (err) {
      const code = (err as { status?: number })?.status;
      showNotice(
        "error",
        code === 401
          ? "Log in to comment on posts."
          : extractApiErrorMessage(err, "Could not post comment."),
      );
    } finally {
      setSubmittingComment(false);
    }
  }

  async function handleSaveCommentEdit(commentId: string) {
    const clean = editingCommentText.trim();
    if (!clean || savingCommentEdit) return;
    setSavingCommentEdit(true);
    try {
      const updated = await updateComment(commentId, clean);
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId ? (updated ?? { ...c, content: clean }) : c,
        ),
      );
      setEditingCommentId(null);
      setEditingCommentText("");
    } catch (err) {
      showNotice(
        "error",
        extractApiErrorMessage(err, "Could not update comment."),
      );
    } finally {
      setSavingCommentEdit(false);
    }
  }

  async function handleDeleteComment(commentId: string) {
    if (deletingCommentId) return;
    setDeletingCommentId(commentId);
    try {
      await deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      const nextTotal = Math.max(0, commentCount - 1);
      setCommentCount(nextTotal);
      onPostUpdated?.({ ...post, comment_count: nextTotal });
    } catch (err) {
      showNotice(
        "error",
        extractApiErrorMessage(err, "Could not delete comment."),
      );
    } finally {
      setDeletingCommentId(null);
    }
  }

  async function handleConfirmDeletePost() {
    if (deletingPost) return;
    setDeletingPost(true);
    try {
      await deletePost(post.id);
      setDeleteConfirmOpen(false);
      onPostDeleted?.(post.id);
    } catch (err) {
      showNotice("error", extractApiErrorMessage(err, "Could not delete post."));
    } finally {
      setDeletingPost(false);
    }
  }

  async function handleSharePost() {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/community/${encodeURIComponent(communitySlug)}#post-${encodeURIComponent(post.id)}`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `Post by ${authorName}`,
          text: post.content.slice(0, 140),
          url,
        });
        showNotice("ok", "Post shared.");
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showNotice("ok", "Post link copied.");
    } catch {
      showNotice("error", "Could not copy link.");
    }
  }

  const repliesByParent = new Map<string, ApiComment[]>();
  for (const comment of comments) {
    if (!comment.parent_comment_id) continue;
    const list = repliesByParent.get(comment.parent_comment_id) ?? [];
    list.push(comment);
    repliesByParent.set(comment.parent_comment_id, list);
  }
  const rootComments = comments.filter(
    (c) =>
      !c.parent_comment_id ||
      !comments.some((parent) => parent.id === c.parent_comment_id),
  );

  function renderCommentNode(comment: ApiComment, nested = false) {
    const commenterName =
      comment.author_display_name || comment.author_username || "Angler";
    const commenterAvatar = getAvatarUrl(comment.author_avatar_media_id ?? null);
    const isCommentAuthor = Boolean(
      currentUserId && comment.author_id && currentUserId === comment.author_id,
    );
    const canDeleteComment = isCommentAuthor || canModerate;
    const isEditing = editingCommentId === comment.id;

    return (
      <div
        key={comment.id}
        className={`flex items-start gap-2.5 ${nested ? "ml-7 sm:ml-9" : ""}`}
      >
        <Avatar className="mt-0.5 h-8 w-8 shrink-0 border border-border">
          {commenterAvatar && (
            <AvatarImage src={commenterAvatar} alt={commenterName} />
          )}
          <AvatarFallback className="bg-card-section text-[10px] font-bold text-primary">
            {communityInitials(commenterName)}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              {comment.author_username ? (
                <Link
                  href={`/users/${encodeURIComponent(comment.author_username)}`}
                  className="truncate text-xs font-semibold text-foreground hover:underline"
                >
                  {commenterName}
                </Link>
              ) : (
                <span className="truncate text-xs font-semibold text-foreground">
                  {commenterName}
                </span>
              )}
              {comment.created_at && (
                <span className="shrink-0 text-xs text-muted-foreground">
                  · {formatRelativeTime(comment.created_at)}
                </span>
              )}
            </div>
          </div>

          {isEditing ? (
            <div className="mt-2 space-y-2">
              <label
                htmlFor={`edit-comment-${comment.id}`}
                className="sr-only"
              >
                Edit comment
              </label>
              <Textarea
                id={`edit-comment-${comment.id}`}
                value={editingCommentText}
                onChange={(e) => setEditingCommentText(e.target.value)}
                rows={2}
                maxLength={1000}
                disabled={savingCommentEdit}
                className="resize-none rounded-lg border-border bg-card text-xs text-foreground"
              />
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  onClick={() => void handleSaveCommentEdit(comment.id)}
                  disabled={
                    savingCommentEdit || editingCommentText.trim().length === 0
                  }
                  className="min-h-11 rounded-lg bg-primary px-3 text-xs text-primary-foreground hover:bg-primary-hover"
                >
                  {savingCommentEdit ? "Saving..." : "Save"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditingCommentId(null);
                    setEditingCommentText("");
                  }}
                  disabled={savingCommentEdit}
                  className="min-h-11 rounded-lg border-border px-3 text-xs text-foreground hover:bg-text-hover"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-foreground/90">
              <RichPostText
                text={comment.content}
                onSelectHashtag={onSelectHashtag}
              />
            </p>
          )}

          {!isEditing && (
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {!nested && (
                <button
                  type="button"
                  onClick={() => setReplyTo(comment)}
                  className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-semibold text-link hover:bg-text-hover"
                >
                  Reply
                </button>
              )}
              {isCommentAuthor && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCommentId(comment.id);
                    setEditingCommentText(comment.content);
                  }}
                  className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-medium text-muted-foreground hover:bg-text-hover hover:text-foreground"
                >
                  Edit
                </button>
              )}
              {canDeleteComment && (
                <button
                  type="button"
                  disabled={deletingCommentId === comment.id}
                  onClick={() => void handleDeleteComment(comment.id)}
                  className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-medium text-destructive hover:bg-destructive/10"
                >
                  {deletingCommentId === comment.id ? "Deleting..." : "Delete"}
                </button>
              )}
              {!isCommentAuthor && onReport && (
                <button
                  type="button"
                  onClick={() =>
                    onReport({
                      type: "COMMENT",
                      id: comment.id,
                      label: `Comment by ${commenterName}`,
                    })
                  }
                  className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-medium text-muted-foreground hover:bg-text-hover hover:text-foreground"
                >
                  Report
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  const normalizedAuthorRole = (authorRole ?? "").toUpperCase();
  const showAuthorRole =
    normalizedAuthorRole === "OWNER" ||
    normalizedAuthorRole === "ADMIN" ||
    normalizedAuthorRole === "MODERATOR";

  return (
    <>
      <article
        id={`post-${post.id}`}
        className="rounded-2xl border border-border bg-card p-4 sm:p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/users/${encodeURIComponent(post.author_username)}`}
            className="flex min-h-11 min-w-0 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Avatar className="h-10 w-10 shrink-0 border border-border">
              {authorAvatar && (
                <AvatarImage src={authorAvatar} alt={authorName} />
              )}
              <AvatarFallback className="bg-card-section text-xs font-bold text-primary">
                {communityInitials(authorName)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="truncate text-sm font-bold text-foreground">
                  {authorName}
                </p>
                {showAuthorRole && <RoleBadge role={normalizedAuthorRole} />}
              </div>
              <p className="truncate text-xs text-muted-foreground">
                @{post.author_username} · {formatRelativeTime(post.created_at)}
                {isEdited ? " · edited" : ""}
              </p>
            </div>
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Post options"
                  className="h-11 w-11 shrink-0 rounded-xl text-muted-foreground hover:bg-text-hover hover:text-foreground"
                />
              }
            >
              <MoreHorizontal size={18} aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-48 rounded-xl border border-border bg-popover text-popover-foreground"
            >
              <DropdownMenuItem
                onClick={() => void handleSharePost()}
                className="min-h-11 cursor-pointer gap-2 text-xs font-medium text-foreground"
              >
                <Link2 size={15} aria-hidden="true" />
                <span>Copy post link</span>
              </DropdownMenuItem>

              {isAuthor && (
                <DropdownMenuItem
                  onClick={() => setEditOpen(true)}
                  className="min-h-11 cursor-pointer gap-2 text-xs font-medium text-foreground"
                >
                  <Pencil size={15} aria-hidden="true" />
                  <span>Edit caption</span>
                </DropdownMenuItem>
              )}

              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setDeleteConfirmOpen(true)}
                    className="min-h-11 cursor-pointer gap-2 text-xs font-semibold text-destructive"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    <span>Delete post</span>
                  </DropdownMenuItem>
                </>
              )}

              {!isAuthor && onReport && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() =>
                      onReport({
                        type: "POST",
                        id: post.id,
                        label: `Post by @${post.author_username}`,
                      })
                    }
                    className="min-h-11 cursor-pointer gap-2 text-xs font-medium text-destructive"
                  >
                    <Flag size={15} aria-hidden="true" />
                    <span>Report post</span>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {post.content && (
          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-foreground">
            <RichPostText
              text={post.content}
              onSelectHashtag={onSelectHashtag}
            />
          </p>
        )}

        {locationLabel && (
          <div className="mt-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground">
              <MapPin
                size={12}
                className="shrink-0 text-link"
                aria-hidden="true"
              />
              {locationLabel}
            </span>
          </div>
        )}

        {post.external_link_url && (
          <a
            href={post.external_link_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex min-h-11 items-center justify-between gap-2 rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs font-semibold text-link hover:bg-text-hover"
          >
            <span className="truncate">
              {post.external_link_title || post.external_link_url}
            </span>
            <ExternalLink size={14} className="shrink-0" aria-hidden="true" />
          </a>
        )}

        {photos.length > 0 && (
          <div
            className={`mt-3 grid gap-2 ${
              photos.length > 1 ? "grid-cols-2" : "grid-cols-1"
            }`}
          >
            {photos.map((media, idx) => {
              const thumbSrc = resolveMediaUrl(
                media.thumbnail_url || media.display_url,
              );
              if (!thumbSrc) return null;
              const isLastWithOverflow = idx === 3 && extraPhotoCount > 0;

              return (
                <button
                  key={media.id}
                  type="button"
                  onClick={() => setLightboxMedia(media)}
                  aria-label={`Open photo ${idx + 1} by ${authorName}`}
                  className="group relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Image
                    src={thumbSrc}
                    alt={`Photo ${idx + 1} shared by ${authorName}`}
                    fill
                    sizes="(max-width: 768px) 92vw, 560px"
                    className="object-cover transition-opacity group-hover:opacity-95"
                    unoptimized
                  />
                  {isLastWithOverflow && (
                    <span className="absolute inset-0 flex items-center justify-center bg-slate-900/65 text-base font-bold text-white">
                      +{extraPhotoCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-border pt-2.5">
          <Button
            type="button"
            variant="ghost"
            onClick={() => void handleToggleLike()}
            disabled={liking}
            aria-pressed={liked}
            className={`min-h-11 gap-1.5 rounded-xl px-3 text-xs font-semibold ${
              liked
                ? "bg-destructive/15 text-destructive hover:bg-destructive/20"
                : "text-muted-foreground hover:bg-text-hover hover:text-foreground"
            }`}
          >
            {liking ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <Heart
                size={16}
                fill={liked ? "currentColor" : "none"}
                aria-hidden="true"
              />
            )}
            <span>{likeCount.toLocaleString()}</span>
            <span className="sr-only">{liked ? "Unlike" : "Like"}</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={handleToggleComments}
            aria-expanded={commentsExpanded}
            className={`min-h-11 gap-1.5 rounded-xl px-3 text-xs font-semibold ${
              commentsExpanded
                ? "bg-card-section text-primary"
                : "text-muted-foreground hover:bg-text-hover hover:text-foreground"
            }`}
          >
            <MessageCircle size={16} aria-hidden="true" />
            <span>{commentCount.toLocaleString()}</span>
            <span>{commentCount === 1 ? "Comment" : "Comments"}</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() => void handleSharePost()}
            className="min-h-11 gap-1.5 rounded-xl px-3 text-xs font-semibold text-muted-foreground hover:bg-text-hover hover:text-foreground"
          >
            <Share2 size={16} aria-hidden="true" />
            <span>Share</span>
          </Button>
        </div>

        {feedback && (
          <p
            role={feedback.kind === "error" ? "alert" : "status"}
            className={`mt-2 rounded-lg px-3 py-1.5 text-xs font-medium ${
              feedback.kind === "error"
                ? "bg-destructive/15 text-destructive"
                : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
            }`}
          >
            {feedback.text}
          </p>
        )}

        {commentsExpanded && (
          <div className="mt-3 space-y-3 border-t border-border pt-3">
            {commentsLoading && comments.length === 0 ? (
              <p
                role="status"
                className="py-2 text-xs font-medium text-muted-foreground"
              >
                Loading comments...
              </p>
            ) : commentsError ? (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                <span>{commentsError}</span>
                <button
                  type="button"
                  onClick={() => void fetchComments(null, false)}
                  className="min-h-11 rounded-lg px-2 font-semibold underline"
                >
                  Retry
                </button>
              </div>
            ) : rootComments.length === 0 ? (
              <p className="py-1 text-xs text-muted-foreground">
                No comments yet. Write a reply below to start the thread.
              </p>
            ) : (
              <div className="space-y-2.5">
                {rootComments.map((comment) => (
                  <div key={comment.id} className="space-y-2">
                    {renderCommentNode(comment, false)}
                    {(repliesByParent.get(comment.id) ?? []).map((reply) =>
                      renderCommentNode(reply, true),
                    )}
                  </div>
                ))}

                {hasMoreComments && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={commentsLoading}
                    onClick={() => void fetchComments(commentsCursor, true)}
                    className="min-h-11 w-full rounded-xl border-border text-xs font-semibold text-foreground hover:bg-text-hover"
                  >
                    {commentsLoading ? "Loading..." : "Load more comments"}
                  </Button>
                )}
              </div>
            )}

            <form onSubmit={handleCreateComment} className="space-y-2 pt-1">
              {replyTo && (
                <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground">
                  <span>
                    Replying to{" "}
                    <strong className="font-semibold text-foreground">
                      {replyTo.author_display_name || replyTo.author_username}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    aria-label="Cancel reply"
                    className="flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:bg-text-hover hover:text-foreground"
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                </div>
              )}

              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor={`comment-input-${post.id}`}
                    className="mb-1 block text-xs font-medium text-muted-foreground"
                  >
                    {replyTo ? "Write a reply" : "Add a comment"}
                  </label>
                  <Textarea
                    id={`comment-input-${post.id}`}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder={
                      currentUserId
                        ? "Share your thoughts..."
                        : "Log in to join the discussion..."
                    }
                    rows={2}
                    maxLength={1000}
                    disabled={submittingComment}
                    className="resize-none rounded-xl border-border bg-background text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={submittingComment || commentText.trim().length === 0}
                  className="min-h-11 shrink-0 gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                >
                  {submittingComment ? (
                    <Loader2
                      size={14}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Send size={14} aria-hidden="true" />
                  )}
                  Send
                </Button>
              </div>
            </form>
          </div>
        )}
      </article>

      {isAuthor && (
        <EditPostDialog
          post={post as unknown as ApiPost}
          open={editOpen}
          onOpenChange={setEditOpen}
          onUpdated={(updated) => onPostUpdated?.(updated)}
        />
      )}

      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="rounded-2xl border border-border bg-card text-foreground sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">
              Delete this post?
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              This post will be removed from the community timeline. This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteConfirmOpen(false)}
              disabled={deletingPost}
              className="min-h-11 rounded-xl border-border text-xs text-foreground hover:bg-text-hover"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleConfirmDeletePost()}
              disabled={deletingPost}
              className="min-h-11 gap-1.5 rounded-xl bg-destructive text-xs font-semibold text-white hover:bg-destructive/90"
            >
              {deletingPost && (
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              )}
              Delete post
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(lightboxMedia)}
        onOpenChange={(open) => {
          if (!open) setLightboxMedia(null);
        }}
      >
        <DialogContent className="max-w-3xl overflow-hidden rounded-2xl border border-border bg-slate-950 p-2 text-white">
          <DialogHeader className="px-3 pt-2">
            <DialogTitle className="text-sm font-semibold text-white">
              Photo by {authorName}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-300">
              Press Escape or Close to return to the discussion.
            </DialogDescription>
          </DialogHeader>
          {lightboxMedia && (
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-black">
              <Image
                src={
                  resolveMediaUrl(
                    lightboxMedia.display_url || lightboxMedia.thumbnail_url,
                  ) ?? ""
                }
                alt={`Full size photo by ${authorName}`}
                fill
                sizes="(max-width: 1024px) 95vw, 900px"
                className="object-contain"
                unoptimized
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
