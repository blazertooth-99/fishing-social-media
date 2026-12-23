"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import {
  buildCreateCommunityPayload,
  createCommunity,
  extractCommunityErrorMessages,
  getCommunityByIdOrSlug,
  isValidCommunitySlug,
  markCommunityJoined,
  notifyCommunityMembershipChanged,
  slugifyCommunityName,
  withMembershipFlag,
  type ApiCommunity,
  type CommunityVisibility,
} from "@/lib/api/communities";
import { resolveMediaId, uploadMedia } from "@/lib/api/media";

interface CreateCommunityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCommunityCreated?: (community: ApiCommunity) => void;
}

const MAX_AVATAR_BYTES = 15 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

function initials(name: string): string {
  const clean = name.trim();
  if (!clean) return "FC";
  return clean
    .split(/[\s_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function CreateCommunityDialog({
  open,
  onOpenChange,
  onCommunityCreated,
}: CreateCommunityDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<CommunityVisibility>("PUBLIC");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const autoSlug = slugifyCommunityName(name);

  function handleNameChange(value: string) {
    setName(value);
    if (!slugTouched) setSlug(slugifyCommunityName(value));
  }

  function clearAvatar() {
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(null);
    setAvatarPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handlePickAvatar(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setErrors([]);

    if (!ALLOWED_MIME.has(file.type)) {
      setErrors(["Avatar must be a JPEG, PNG, or WebP image."]);
      event.target.value = "";
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setErrors(["Avatar image must not exceed 15 MB."]);
      event.target.value = "";
      return;
    }

    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    event.target.value = "";
  }

  function resetForm() {
    setName("");
    setSlug("");
    setSlugTouched(false);
    setDescription("");
    setVisibility("PUBLIC");
    clearAvatar();
    setStatusNote(null);
    setErrors([]);
  }

  function handleOpenChange(next: boolean) {
    if (!submitting) {
      if (!next) {
        setErrors([]);
        setStatusNote(null);
      }
      onOpenChange(next);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);
    setStatusNote(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 3) {
      setErrors(["Community name must be at least 3 characters."]);
      return;
    }
    if (trimmedName.length > 100) {
      setErrors(["Community name must not exceed 100 characters."]);
      return;
    }

    const effectiveSlug =
      slug.trim().toLowerCase() || slugifyCommunityName(trimmedName);
    if (!isValidCommunitySlug(effectiveSlug)) {
      setErrors([
        "Slug must be 3 to 80 characters using lowercase letters, numbers, and hyphens.",
      ]);
      return;
    }
    if (description.trim().length > 1000) {
      setErrors(["Description must not exceed 1000 characters."]);
      return;
    }

    setSubmitting(true);
    try {
      let avatarMediaId: string | null = null;
      if (avatarFile) {
        setStatusNote("Uploading community avatar...");
        try {
          const uploaded = await uploadMedia(avatarFile);
          avatarMediaId = resolveMediaId(uploaded);
          if (!avatarMediaId) {
            setErrors(["Avatar upload succeeded without a valid media ID."]);
            return;
          }
        } catch (err) {
          setErrors(
            extractCommunityErrorMessages(err, "Failed to upload avatar image."),
          );
          return;
        }
      }

      setStatusNote("Creating community...");
      const payload = buildCreateCommunityPayload({
        name: trimmedName,
        slug: effectiveSlug,
        description,
        visibility,
        avatarMediaId,
      });

      let created: ApiCommunity;
      try {
        created = await createCommunity(payload);
      } catch (err) {
        setErrors(
          extractCommunityErrorMessages(err, "Failed to create community."),
        );
        return;
      }

      let fresh: ApiCommunity = created;
      try {
        fresh = await getCommunityByIdOrSlug(created.slug || created.id);
      } catch {
        // Keep create response if immediate detail lookup fails.
      }

      fresh = withMembershipFlag(fresh, "OWNER");
      markCommunityJoined(fresh);

      resetForm();
      onOpenChange(false);
      onCommunityCreated?.(fresh);
      notifyCommunityMembershipChanged();
    } finally {
      setStatusNote(null);
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl border border-border bg-card text-foreground sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-foreground">
            Create community
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Set up a space for anglers who fish the same waters, techniques, or
            target species.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-4 rounded-xl border border-border bg-background p-3">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-card-section text-base font-bold text-primary">
              {avatarPreview ? (
                <Image
                  src={avatarPreview}
                  alt="Selected community avatar preview"
                  width={64}
                  height={64}
                  className="h-full w-full object-cover"
                  unoptimized
                />
              ) : (
                <span aria-hidden="true">{initials(name)}</span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-foreground">
                Community photo (optional)
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                JPEG, PNG, or WebP up to 15 MB.
              </p>
              <input
                ref={fileInputRef}
                id="community-avatar-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={handlePickAvatar}
                disabled={submitting}
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={submitting}
                  className="min-h-11 gap-1.5 rounded-xl border-border px-3 text-xs font-semibold text-foreground hover:bg-text-hover"
                >
                  <ImagePlus size={15} aria-hidden="true" />
                  {avatarPreview ? "Change photo" : "Upload photo"}
                </Button>
                {avatarPreview && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={clearAvatar}
                    disabled={submitting}
                    className="min-h-11 gap-1.5 rounded-xl px-3 text-xs font-semibold text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="community-name"
              className="block text-xs font-semibold text-foreground"
            >
              Community name *
            </label>
            <Input
              id="community-name"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Jakarta Saltwater Anglers"
              maxLength={100}
              required
              disabled={submitting}
              className="min-h-11 rounded-xl border-border bg-background text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="community-slug"
              className="block text-xs font-semibold text-foreground"
            >
              URL handle
            </label>
            <Input
              id="community-slug"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"));
              }}
              placeholder={autoSlug || "jakarta-saltwater-anglers"}
              maxLength={80}
              disabled={submitting}
              className="min-h-11 rounded-xl border-border bg-background font-mono text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
            <p className="text-xs text-muted-foreground">
              Lowercase letters, numbers, and hyphens. Generated from the name
              automatically.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="community-description"
                className="block text-xs font-semibold text-foreground"
              >
                Description
              </label>
              <span className="text-xs text-muted-foreground">
                {description.trim().length}/1000
              </span>
            </div>
            <Textarea
              id="community-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Share target species, fishing regions, or group guidelines..."
              maxLength={1000}
              rows={3}
              disabled={submitting}
              className="resize-none rounded-xl border-border bg-background text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="community-visibility"
              className="block text-xs font-semibold text-foreground"
            >
              Visibility
            </label>
            <select
              id="community-visibility"
              value={visibility}
              onChange={(e) =>
                setVisibility(e.target.value as CommunityVisibility)
              }
              disabled={submitting}
              className="min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="PUBLIC">
                Public: anyone can discover and join
              </option>
              <option value="PRIVATE">
                Private: restricted membership
              </option>
            </select>
          </div>

          {statusNote && (
            <p
              role="status"
              className="rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2 text-xs font-medium text-cyan-800"
            >
              {statusNote}
            </p>
          )}

          {errors.length > 0 && (
            <div
              role="alert"
              className="space-y-1 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
            >
              {errors.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          )}

          <DialogFooter className="gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={submitting}
              className="min-h-11 rounded-xl border-border text-foreground hover:bg-text-hover"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || name.trim().length < 3}
              className="min-h-11 gap-2 rounded-xl bg-primary px-5 text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
            >
              {submitting ? (
                <>
                  Creating
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                </>
              ) : (
                "Create community"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
