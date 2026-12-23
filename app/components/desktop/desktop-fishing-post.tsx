"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Bookmark, MapPin, MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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

import EditPostDialog from "@/app/components/shared/post/edit-post-dialog";
import CommunityTag from "@/app/components/shared/post/community-tag";
import PostActions from "@/app/components/shared/post/post-actions";

import {
  deletePost,
  extractApiErrorMessage,
  formatRelativeTime,
  resolveMediaUrl,
  type ApiPost,
} from "@/lib/api/posts";
import { getAvatarUrl } from "@/lib/api/media";

interface DesktopFishingPostProps {
  post: ApiPost;
  currentUserId?: string | null;
  onPostUpdated?: (post: ApiPost) => void;
  onPostDeleted?: (postId: string) => void;
  focusComments?: boolean;
  requestedCommentId?: string | null;
  highlightRecentComment?: boolean;
  allowAutoOpen?: boolean;
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function DesktopFishingPost({
  post,
  currentUserId,
  onPostUpdated,
  onPostDeleted,
  focusComments = false,
  requestedCommentId = null,
  highlightRecentComment = false,
  allowAutoOpen = false,
}: DesktopFishingPostProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isOwner = Boolean(currentUserId) && currentUserId === post.author_id;
  const authorName = post.author_display_name || post.author_username;
  const avatarUrl = getAvatarUrl(post.author_avatar_media_id);
  const cover = post.media?.[0]
    ? resolveMediaUrl(post.media[0].display_url || post.media[0].thumbnail_url)
    : null;
  const locationLabel = !post.location
    ? null
    : post.location.privacy === "PRIVATE"
      ? "Private location"
      : (post.location.name ?? "Shared location");

  async function handleConfirmDelete() {
    if (deleting) return;
    try {
      setDeleting(true);
      setDeleteError(null);
      await deletePost(post.id);
      setDeleteOpen(false);
      onPostDeleted?.(post.id);
    } catch (err) {
      setDeleteError(extractApiErrorMessage(err, "Failed to delete post"));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Card className="feed-card overflow-hidden rounded-2xl border border-border bg-card shadow-none transition-colors hover:border-link/40">
      {/* HEADER */}
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={`/users/${encodeURIComponent(post.author_username)}`}
            aria-label={`View ${authorName}'s profile`}
          >
            <Avatar className="h-10 w-10 border border-border">
              {avatarUrl && <AvatarImage src={avatarUrl} alt={authorName} />}
              <AvatarFallback className="bg-card-section text-xs font-bold text-secondary-foreground">
                {initials(authorName)}
              </AvatarFallback>
            </Avatar>
          </Link>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Link
                href={`/users/${encodeURIComponent(post.author_username)}`}
                className="truncate text-sm font-semibold text-foreground hover:underline"
              >
                {post.author_display_name}
              </Link>

              <span className="shrink-0 text-xs text-muted-foreground">
                {formatRelativeTime(post.created_at)}
              </span>
            </div>

            <p className="truncate text-xs text-muted-foreground">
              @{post.author_username}
            </p>

            {post.community_id && (
              <div className="mt-1">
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
                  variant="ghost"
                  size="icon"
                  aria-label="Post options"
                  className="h-9 w-9 rounded-full text-muted-foreground hover:bg-text-hover hover:text-foreground"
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
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-text-hover hover:text-foreground"
          >
            <MoreHorizontal size={18} />
          </Link>
        )}
      </div>

      {/* CONTENT */}
      <Link
        href={`/post/${encodeURIComponent(post.id)}`}
        className="block px-5 pb-3 transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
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
      </Link>

      {/* IMAGE */}
      {cover && (
        <Link
          href={`/post/${encodeURIComponent(post.id)}`}
          className="block px-5 pb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-muted">
            <Image
              src={cover}
              alt={`Catch by ${post.author_display_name}`}
              fill
              loading="eager"
              sizes="(max-width: 1280px) 60vw, 640px"
              className="object-cover transition-transform duration-200 hover:scale-[1.01]"
              unoptimized
            />
          </div>
        </Link>
      )}

      {/* ACTION */}
      <div className="px-5 py-3">
        <div className="flex items-center justify-between">
          <PostActions
            post={post}
            currentUserId={currentUserId}
            onPostUpdated={onPostUpdated}
            openComments={focusComments}
            requestedCommentId={requestedCommentId}
            highlightRecentComment={highlightRecentComment}
            allowAutoOpen={allowAutoOpen}
          />

          <Button
            variant="ghost"
            size="icon"
            aria-label="Save post"
            className="h-9 w-9 rounded-full text-muted-foreground hover:bg-text-hover hover:text-foreground"
          >
            <Bookmark size={17} />
          </Button>
        </div>
      </div>

      {isOwner && (
        <>
          <EditPostDialog
            post={post}
            open={editOpen}
            onOpenChange={setEditOpen}
            onUpdated={onPostUpdated}
          />

          <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>Delete post?</DialogTitle>
                <DialogDescription>
                  This removes your post and cannot be undone.
                </DialogDescription>
              </DialogHeader>
              {deleteError && (
                <p className="text-xs font-medium text-destructive">
                  {deleteError}
                </p>
              )}
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDeleteOpen(false)}
                  disabled={deleting}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                >
                  {deleting ? "Deleting..." : "Delete"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}
    </Card>
  );
}
