"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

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
  createCommunityEvent,
  extractCommunityErrorMessages,
  type ApiCommunityEvent,
} from "@/lib/api/communities";

interface CreateCommunityEventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  communityIdOrSlug: string;
  communityName: string;
  onEventCreated?: (event: ApiCommunityEvent) => void;
}

function toIsoUtc(localDateTime: string): string | null {
  const trimmed = localDateTime.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

export default function CreateCommunityEventDialog({
  open,
  onOpenChange,
  communityIdOrSlug,
  communityName,
  onEventCreated,
}: CreateCommunityEventDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [locationName, setLocationName] = useState("");
  const [registrationUrl, setRegistrationUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  function resetForm() {
    setTitle("");
    setDescription("");
    setStartsAt("");
    setEndsAt("");
    setLocationName("");
    setRegistrationUrl("");
    setErrors([]);
  }

  function handleOpenChange(next: boolean) {
    if (!submitting) {
      if (!next) setErrors([]);
      onOpenChange(next);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);

    const cleanTitle = title.trim();
    if (cleanTitle.length < 3) {
      setErrors(["Event title must be at least 3 characters."]);
      return;
    }
    if (cleanTitle.length > 160) {
      setErrors(["Event title must not exceed 160 characters."]);
      return;
    }

    const startIso = toIsoUtc(startsAt);
    if (!startIso) {
      setErrors(["Please select a valid start date and time."]);
      return;
    }

    let endIso: string | null = null;
    if (endsAt.trim()) {
      endIso = toIsoUtc(endsAt);
      if (!endIso) {
        setErrors(["Please select a valid end date and time."]);
        return;
      }
      if (Date.parse(endIso) < Date.parse(startIso)) {
        setErrors(["End time must be after the start time."]);
        return;
      }
    }

    const cleanUrl = registrationUrl.trim();
    if (cleanUrl) {
      try {
        const parsedUrl = new URL(cleanUrl);
        if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
          setErrors(["Registration URL must start with https:// or http://."]);
          return;
        }
      } catch {
        setErrors(["Please enter a valid registration URL (e.g. https://example.com/register)."]);
        return;
      }
    }

    setSubmitting(true);
    try {
      const created = await createCommunityEvent(communityIdOrSlug, {
        title: cleanTitle,
        description: description.trim() || null,
        starts_at: startIso,
        ends_at: endIso,
        location_name: locationName.trim() || null,
        external_registration_url: cleanUrl || null,
      });

      resetForm();
      onOpenChange(false);
      onEventCreated?.(created);
    } catch (err) {
      setErrors(extractCommunityErrorMessages(err, "Failed to create event."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl border border-border bg-card text-foreground sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-foreground">
            Schedule community event
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Announce a fishing trip, meetup, or tournament for {communityName}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="event-title"
              className="block text-xs font-semibold text-foreground"
            >
              Event title *
            </label>
            <Input
              id="event-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Weekend Casting Meetup"
              maxLength={160}
              required
              disabled={submitting}
              className="min-h-11 rounded-xl border-border bg-background text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="event-starts-at"
                className="block text-xs font-semibold text-foreground"
              >
                Starts at *
              </label>
              <Input
                id="event-starts-at"
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                required
                disabled={submitting}
                className="min-h-11 rounded-xl border-border bg-background text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="event-ends-at"
                className="block text-xs font-semibold text-foreground"
              >
                Ends at (optional)
              </label>
              <Input
                id="event-ends-at"
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                disabled={submitting}
                className="min-h-11 rounded-xl border-border bg-background text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="event-location"
              className="block text-xs font-semibold text-foreground"
            >
              Location name (optional)
            </label>
            <Input
              id="event-location"
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              placeholder="e.g. Dermaga Muara Baru"
              maxLength={255}
              disabled={submitting}
              className="min-h-11 rounded-xl border-border bg-background text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="event-registration-url"
              className="block text-xs font-semibold text-foreground"
            >
              External registration link (optional)
            </label>
            <Input
              id="event-registration-url"
              type="url"
              value={registrationUrl}
              onChange={(e) => setRegistrationUrl(e.target.value)}
              placeholder="https://events.example.com/register"
              disabled={submitting}
              className="min-h-11 rounded-xl border-border bg-background text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="event-description"
                className="block text-xs font-semibold text-foreground"
              >
                Details (optional)
              </label>
              <span className="text-xs text-muted-foreground">
                {description.trim().length}/1000
              </span>
            </div>
            <Textarea
              id="event-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include schedule, tackle rules, or contact info..."
              maxLength={1000}
              rows={3}
              disabled={submitting}
              className="resize-none rounded-xl border-border bg-background text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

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
              disabled={submitting || title.trim().length < 3 || !startsAt}
              className="min-h-11 gap-2 rounded-xl bg-primary px-5 text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
            >
              {submitting ? (
                <>
                  Publishing
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                </>
              ) : (
                "Publish event"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
