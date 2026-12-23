"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, LocateFixed, MapPin, Send, X } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { useViewerProfile } from "@/app/components/shared/profile/use-viewer-profile";
import {
  createCommunityPost,
  extractCommunityErrorMessages,
  type ApiCommunityPost,
} from "@/lib/api/communities";
import { resolveMediaId, uploadMedia } from "@/lib/api/media";
import { parseCoordinate, type LocationPrivacy } from "@/lib/api/posts";

interface CommunityPostComposerProps {
  communityIdOrSlug: string;
  communityName: string;
  onPostCreated: (post: ApiCommunityPost) => void;
}

interface PendingPhoto {
  file: File;
  previewUrl: string;
}

const MAX_PHOTOS = 10;
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

function initials(name: string): string {
  return (
    name
      .split(/[\s_-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "AN"
  );
}

export default function CommunityPostComposer({
  communityIdOrSlug,
  communityName,
  onPostCreated,
}: CommunityPostComposerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { displayName, avatarUrl } = useViewerProfile();

  const [content, setContent] = useState("");
  const [photos, setPhotos] = useState<PendingPhoto[]>([]);
  const [showLocation, setShowLocation] = useState(false);
  const [locationName, setLocationName] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [locationPrivacy, setLocationPrivacy] =
    useState<LocationPrivacy>("APPROXIMATE");
  const [locating, setLocating] = useState(false);
  const [posting, setPosting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  function handlePickFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    setErrors([]);

    const next = [...photos];
    const warnings: string[] = [];

    for (const file of files) {
      if (next.length >= MAX_PHOTOS) {
        warnings.push(`Maximum ${MAX_PHOTOS} photos per post.`);
        break;
      }
      if (!ALLOWED_MIME.has(file.type)) {
        warnings.push(`"${file.name}" skipped: use JPEG, PNG, or WebP.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        warnings.push(`"${file.name}" exceeds 15 MB and was skipped.`);
        continue;
      }
      next.push({ file, previewUrl: URL.createObjectURL(file) });
    }

    setPhotos(next);
    if (warnings.length > 0) setErrors(warnings);
    event.target.value = "";
  }

  function removePhoto(index: number) {
    setPhotos((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, idx) => idx !== index);
    });
  }

  function handleUseCurrentGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setErrors(["Geolocation is not available in this browser."]);
      return;
    }
    setLocating(true);
    setErrors([]);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(5));
        setLongitude(pos.coords.longitude.toFixed(5));
        setShowLocation(true);
        setLocating(false);
      },
      () => {
        setErrors([
          "Could not read GPS coordinates. Enter latitude and longitude manually or check browser permissions.",
        ]);
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  }

  function clearLocation() {
    setShowLocation(false);
    setLocationName("");
    setLatitude("");
    setLongitude("");
    setLocationPrivacy("APPROXIMATE");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (posting) return;
    setErrors([]);
    setStatusNote(null);

    const trimmedContent = content.trim();
    if (!trimmedContent) {
      setErrors(["Write a message before posting."]);
      return;
    }
    if (trimmedContent.length > 1000) {
      setErrors(["Post must not exceed 1000 characters."]);
      return;
    }

    let parsedLat: number | undefined;
    let parsedLng: number | undefined;
    const hasLocationInput =
      showLocation &&
      (latitude.trim() !== "" ||
        longitude.trim() !== "" ||
        locationName.trim() !== "");

    if (hasLocationInput) {
      const latRes = parseCoordinate(latitude, "latitude");
      if (!latRes.ok) {
        setErrors([latRes.error]);
        return;
      }
      const lngRes = parseCoordinate(longitude, "longitude");
      if (!lngRes.ok) {
        setErrors([lngRes.error]);
        return;
      }
      if (locationName.trim().length > 255) {
        setErrors(["Location name must not exceed 255 characters."]);
        return;
      }
      parsedLat = latRes.value;
      parsedLng = lngRes.value;
    }

    setPosting(true);
    try {
      const mediaIds: string[] = [];
      for (let i = 0; i < photos.length; i++) {
        setStatusNote(`Uploading photo ${i + 1} of ${photos.length}...`);
        try {
          const uploaded = await uploadMedia(photos[i].file);
          const id = resolveMediaId(uploaded);
          if (!id) {
            setErrors([`Photo ${i + 1} returned no media ID.`]);
            return;
          }
          mediaIds.push(id);
        } catch (err) {
          setErrors(
            extractCommunityErrorMessages(
              err,
              `Failed to upload photo ${i + 1}.`,
            ),
          );
          return;
        }
      }

      setStatusNote("Publishing post...");
      const created = await createCommunityPost(communityIdOrSlug, {
        content: trimmedContent,
        ...(mediaIds.length > 0 ? { media_ids: mediaIds } : {}),
        ...(parsedLat !== undefined && parsedLng !== undefined
          ? {
              latitude: parsedLat,
              longitude: parsedLng,
              location_name: locationName.trim() || undefined,
              location_privacy: locationPrivacy,
            }
          : {}),
      });

      photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      setPhotos([]);
      setContent("");
      clearLocation();
      onPostCreated(created);
    } catch (err) {
      setErrors(
        extractCommunityErrorMessages(err, "Failed to publish community post."),
      );
    } finally {
      setStatusNote(null);
      setPosting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-border bg-card p-4"
    >
      <div className="flex items-start gap-3">
        <Avatar className="mt-0.5 h-10 w-10 shrink-0 border border-border">
          {avatarUrl && <AvatarImage src={avatarUrl} alt={displayName} />}
          <AvatarFallback className="bg-card-section text-xs font-bold text-primary">
            {initials(displayName)}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <label
            htmlFor="community-post-content"
            className="mb-1.5 block text-xs font-semibold text-foreground"
          >
            Post in {communityName}
          </label>
          <Textarea
            id="community-post-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Ask a question, share a catch report, or tag @username and #hashtags..."
            maxLength={1000}
            rows={3}
            disabled={posting}
            className="resize-none rounded-xl border-border bg-background text-sm text-foreground focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={handlePickFiles}
        disabled={posting}
      />

      {photos.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {photos.map((photo, index) => (
            <div
              key={`${photo.previewUrl}-${index}`}
              className="relative aspect-square overflow-hidden rounded-xl border border-border bg-muted"
            >
              <Image
                src={photo.previewUrl}
                alt={`Selected photo ${index + 1}`}
                fill
                sizes="120px"
                className="object-cover"
                unoptimized
              />
              <button
                type="button"
                onClick={() => removePhoto(index)}
                disabled={posting}
                aria-label={`Remove photo ${index + 1}`}
                className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-slate-900"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      {showLocation && (
        <div className="mt-3 space-y-3 rounded-xl border border-border bg-background p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">
              Optional spot location
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleUseCurrentGps}
                disabled={posting || locating}
                className="min-h-11 gap-1.5 rounded-xl border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-text-hover"
              >
                {locating ? (
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                ) : (
                  <LocateFixed size={14} aria-hidden="true" />
                )}
                Use GPS
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={clearLocation}
                disabled={posting}
                className="min-h-11 rounded-xl px-2.5 text-xs font-semibold text-muted-foreground hover:bg-text-hover hover:text-foreground"
              >
                Remove
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="comm-post-loc-name"
                className="mb-1 block text-xs font-medium text-muted-foreground"
              >
                Spot label
              </label>
              <Input
                id="comm-post-loc-name"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="e.g. Waduk Jatiluhur"
                maxLength={255}
                disabled={posting}
                className="min-h-11 rounded-xl border-border bg-card text-sm text-foreground"
              />
            </div>

            <div>
              <label
                htmlFor="comm-post-loc-privacy"
                className="mb-1 block text-xs font-medium text-muted-foreground"
              >
                Location privacy
              </label>
              <select
                id="comm-post-loc-privacy"
                value={locationPrivacy}
                onChange={(e) =>
                  setLocationPrivacy(e.target.value as LocationPrivacy)
                }
                disabled={posting}
                className="min-h-11 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="APPROXIMATE">Approximate (2 km grid)</option>
                <option value="EXACT">Exact coordinates</option>
                <option value="PRIVATE">Private (hidden)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="comm-post-lat"
                className="mb-1 block text-xs font-medium text-muted-foreground"
              >
                Latitude
              </label>
              <Input
                id="comm-post-lat"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="-6.2088"
                inputMode="decimal"
                disabled={posting}
                className="min-h-11 rounded-xl border-border bg-card text-sm text-foreground"
              />
            </div>

            <div>
              <label
                htmlFor="comm-post-lng"
                className="mb-1 block text-xs font-medium text-muted-foreground"
              >
                Longitude
              </label>
              <Input
                id="comm-post-lng"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="106.8456"
                inputMode="decimal"
                disabled={posting}
                className="min-h-11 rounded-xl border-border bg-card text-sm text-foreground"
              />
            </div>
          </div>
        </div>
      )}

      {statusNote && (
        <p
          role="status"
          className="mt-3 rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2 text-xs font-medium text-cyan-800"
        >
          {statusNote}
        </p>
      )}

      {errors.length > 0 && (
        <div
          role="alert"
          className="mt-3 space-y-1 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
        >
          {errors.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => fileRef.current?.click()}
            disabled={posting || photos.length >= MAX_PHOTOS}
            className="min-h-11 gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold text-foreground hover:bg-text-hover"
          >
            <ImagePlus size={16} aria-hidden="true" />
            Photo{photos.length > 0 ? ` (${photos.length})` : ""}
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() => setShowLocation((prev) => !prev)}
            disabled={posting}
            aria-expanded={showLocation}
            className={`min-h-11 gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
              showLocation
                ? "border-link bg-card-section text-primary"
                : "border-border text-foreground hover:bg-text-hover"
            }`}
          >
            <MapPin size={16} aria-hidden="true" />
            Location
          </Button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            {content.trim().length}/1000
          </span>
          <Button
            type="submit"
            disabled={posting || content.trim().length === 0}
            className="min-h-11 gap-2 rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
          >
            {posting ? (
              <>
                Posting
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              </>
            ) : (
              <>
                Post
                <Send size={15} aria-hidden="true" />
              </>
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}
