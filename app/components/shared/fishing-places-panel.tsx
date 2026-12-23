"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ExternalLink,
  Loader2,
  MapPin,
  MessageSquarePlus,
  Phone,
  Plus,
  RefreshCw,
  Star,
  Store,
} from "lucide-react";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
  createFishingPlace,
  queryPlacesBounds,
  resolvePlaceCoordinates,
  submitPlaceReview,
  type ApiFishingPlace,
} from "@/lib/api/fishing-places";
import { extractApiErrorMessage } from "@/lib/api/posts";

export function FishingPlacesPanel() {
  const [places, setPlaces] = useState<ApiFishingPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create Place dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [lat, setLat] = useState("-6.2088");
  const [lng, setLng] = useState("106.8456");
  const [phone, setPhone] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [facilitiesText, setFacilitiesText] = useState("PARKING, RESTROOMS");
  const [savingPlace, setSavingPlace] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);

  // Review dialog
  const [reviewPlace, setReviewPlace] = useState<ApiFishingPlace | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewContent, setReviewContent] = useState("");
  const [savingReview, setSavingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const loadPlaces = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      // Wide default bbox covering Indonesia & global fallback
      const items = await queryPlacesBounds({
        bbox: [-180, -85, 180, 85],
        limit: 20,
      });
      setPlaces(items);
    } catch (err) {
      setError(
        extractApiErrorMessage(err, "Failed to load commercial fishing places"),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void loadPlaces();
    });
  }, [loadPlaces]);

  async function handleCreatePlace(e: React.FormEvent) {
    e.preventDefault();
    if (savingPlace) return;
    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (!name.trim() || !Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      setPlaceError("Name and valid lat/lng coordinates are required.");
      return;
    }
    try {
      setSavingPlace(true);
      setPlaceError(null);
      const facilities = facilitiesText
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);
      const created = await createFishingPlace({
        name: name.trim(),
        lat: latNum,
        lng: lngNum,
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(address.trim() ? { address: address.trim() } : {}),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        ...(whatsappUrl.trim() ? { whatsapp_url: whatsappUrl.trim() } : {}),
        ...(facilities.length > 0 ? { facilities } : {}),
      });
      setPlaces((prev) => [created, ...prev]);
      setCreateOpen(false);
      setName("");
      setAddress("");
      setDescription("");
    } catch (err) {
      setPlaceError(extractApiErrorMessage(err, "Failed to create venue"));
    } finally {
      setSavingPlace(false);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewPlace || savingReview) return;
    try {
      setSavingReview(true);
      setReviewError(null);
      await submitPlaceReview(reviewPlace.id, {
        rating,
        content: reviewContent,
      });
      setReviewPlace(null);
      setReviewContent("");
      setRating(5);
      void loadPlaces();
    } catch (err) {
      setReviewError(extractApiErrorMessage(err, "Failed to submit review"));
    } finally {
      setSavingReview(false);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">
            Commercial Fishing Places
          </h2>
          <p className="text-xs text-muted-foreground">
            Pay-to-fish ponds, facilities, and angler reviews
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={() => {
            setPlaceError(null);
            setCreateOpen(true);
          }}
          className="min-h-10 gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          <Plus size={14} />
          Add venue
        </Button>
      </div>

      {loading && places.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-border bg-muted"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive">
          <p>{error}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadPlaces()}
            className="mt-2 gap-1.5"
          >
            <RefreshCw size={13} />
            Retry
          </Button>
        </div>
      ) : places.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
          <Store size={26} className="mx-auto text-muted-foreground" />
          <p className="mt-2 text-sm font-semibold text-foreground">
            No commercial venues yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Add a pay-to-fish pond or tackle venue to share with local anglers.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {places.map((place) => {
            const coords = resolvePlaceCoordinates(place);
            return (
            <article
              key={place.id}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-foreground">
                    {place.name}
                  </h3>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-card-section px-2.5 py-0.5 text-xs font-semibold text-primary">
                    <Star size={11} className="fill-amber-400 text-amber-400" />
                    {place.average_rating != null
                      ? place.average_rating.toFixed(1)
                      : "New"}
                  </span>
                </div>

                {place.address && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin size={12} className="shrink-0" />
                    <span className="truncate">{place.address}</span>
                  </p>
                )}

                {coords.lat !== null && coords.lng !== null && (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                  </p>
                )}

                {place.facilities && place.facilities.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {place.facilities.slice(0, 4).map((f) => (
                      <Badge
                        key={f}
                        variant="secondary"
                        className="rounded-full bg-muted text-[10px] text-muted-foreground"
                      >
                        {f}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                {place.whatsapp_url && (
                  <a
                    href={place.whatsapp_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-card-section px-3.5 py-2 text-xs font-semibold text-link hover:bg-text-hover"
                  >
                    <Phone size={12} />
                    WhatsApp
                    <ExternalLink size={11} />
                  </a>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setReviewError(null);
                    setReviewPlace(place);
                  }}
                  className="ml-auto min-h-11 gap-1.5 rounded-full px-4 text-xs"
                >
                  <MessageSquarePlus size={13} />
                  Review
                </Button>
              </div>
            </article>
            );
          })}
        </div>
      )}

      {/* CREATE PLACE DIALOG */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Commercial Fishing Venue</DialogTitle>
            <DialogDescription>
              Share pay-to-fish ponds with facilities and contact links.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreatePlace} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="place-name">Venue name</Label>
              <Input
                id="place-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sunrise Trout Pond"
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="place-address">Address</Label>
              <Input
                id="place-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Jl. Danau No. 12"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="place-lat">Latitude</Label>
                <Input
                  id="place-lat"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="place-lng">Longitude</Label>
                <Input
                  id="place-lng"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="place-phone">Phone</Label>
                <Input
                  id="place-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+62812..."
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="place-wa">WhatsApp URL</Label>
                <Input
                  id="place-wa"
                  value={whatsappUrl}
                  onChange={(e) => setWhatsappUrl(e.target.value)}
                  placeholder="https://wa.me/62812..."
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="place-facilities">
                Facilities (comma-separated)
              </Label>
              <Input
                id="place-facilities"
                value={facilitiesText}
                onChange={(e) => setFacilitiesText(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="place-desc">Description</Label>
              <Textarea
                id="place-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {placeError && (
              <p className="text-xs font-medium text-destructive">
                {placeError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingPlace}
                className="bg-primary text-primary-foreground hover:bg-primary-hover"
              >
                {savingPlace ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  "Create venue"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* PLACE REVIEW DIALOG */}
      <Dialog
        open={Boolean(reviewPlace)}
        onOpenChange={(open) => !open && setReviewPlace(null)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Review {reviewPlace?.name}</DialogTitle>
            <DialogDescription>
              Rate this fishing venue from 1 to 5 stars.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitReview} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="place-rating">Rating (1-5)</Label>
              <select
                id="place-rating"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
              >
                {[5, 4, 3, 2, 1].map((v) => (
                  <option key={v} value={v}>
                    {v} Star{v > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="place-review-text">Review</Label>
              <Textarea
                id="place-review-text"
                rows={3}
                value={reviewContent}
                onChange={(e) => setReviewContent(e.target.value)}
                placeholder="Clean ponds, friendly staff..."
              />
            </div>

            {reviewError && (
              <p className="text-xs font-medium text-destructive">
                {reviewError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReviewPlace(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingReview}
                className="bg-primary text-primary-foreground hover:bg-primary-hover"
              >
                {savingReview ? "Submitting..." : "Submit review"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
