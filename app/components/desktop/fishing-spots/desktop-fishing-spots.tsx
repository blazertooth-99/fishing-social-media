"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { MapPin, Search, Star, Waves } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { formatSpotDistance, formatSpotRating } from "@/lib/api/fishing-spots";
import { useFishingSpots } from "@/app/components/shared/use-fishing-spots";
import CreateFishingSpotDialog from "@/app/components/shared/create-fishing-spot-dialog";
import { FishingPlacesPanel } from "@/app/components/shared/fishing-places-panel";
import { prefersReducedMotion } from "@/lib/gsap";

import DesktopSidebar from "../desktop-sidebar";
import DesktopFishingSpotsSidebar from "./desktop-fishing-spots-right-sidebar";

export default function DesktopFishingSpots() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewMode, setViewMode] = useState<"spots" | "places">("spots");
  const { spots, query, setQuery, isLoading, error, reload, prependSpot } =
    useFishingSpots({ limit: 20 });

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(".spot-header", {
        opacity: 0,
        y: 12,
        duration: 0.35,
        ease: "power2.out",
        force3D: true,
        clearProps: "transform,opacity",
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (spots.length === 0 || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(".spot-card", {
        opacity: 0,
        y: 12,
        duration: 0.32,
        stagger: 0.04,
        ease: "power2.out",
        force3D: true,
        clearProps: "transform,opacity",
      });
    }, containerRef);

    return () => ctx.revert();
  }, [spots.length]);

  return (
    <main
      ref={containerRef}
      className="min-h-screen bg-background text-foreground"
    >
      <div className="mx-auto grid max-w-[1380px] grid-cols-[220px_minmax(0,1fr)] gap-6 px-4 py-6 lg:px-8 xl:grid-cols-[240px_minmax(0,1fr)_310px] xl:gap-8">
        <aside className="rounded-2xl border border-border bg-navigation">
          <DesktopSidebar />
        </aside>

        <section className="min-w-0">
          <div className="mx-auto max-w-3xl">
            <header className="spot-header mb-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-link">
                Find your next spot
              </p>

              <div className="mt-1 flex flex-wrap items-start justify-between gap-4">
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  Fishing Spots
                </h1>
                <CreateFishingSpotDialog onCreated={prependSpot} />
              </div>

              <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
                Discover natural fishing spots and commercial pay-to-fish
                venues.
              </p>

              <div className="mt-4 inline-flex rounded-xl border border-border bg-muted p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("spots")}
                  className={`min-h-9 rounded-lg px-4 text-xs font-semibold transition-colors ${
                    viewMode === "spots"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Natural Spots
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("places")}
                  className={`min-h-9 rounded-lg px-4 text-xs font-semibold transition-colors ${
                    viewMode === "places"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Commercial Venues
                </button>
              </div>

              {viewMode === "spots" && (
                <div className="relative mt-4">
                  <Search
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                    size={17}
                  />

                  <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search fishing spots..."
                    className="h-11 rounded-xl border border-border bg-card pl-10 text-foreground shadow-none focus-visible:border-link focus-visible:ring-link/20"
                  />
                </div>
              )}
            </header>

            {viewMode === "places" ? (
              <FishingPlacesPanel />
            ) : (
            <section>
              <div className="mb-4">
                <h2 className="text-lg font-bold text-foreground">
                  Recommended near you
                </h2>

                <p className="mt-0.5 text-xs text-muted-foreground">
                  {isLoading
                    ? "Loading spots..."
                    : `${spots.length} spot${spots.length === 1 ? "" : "s"} available`}
                </p>
              </div>

              {error && (
                <div className="mb-5 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                  <p className="font-semibold">Failed to load spots</p>
                  <p className="mt-1">{error}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => void reload()}
                  >
                    Try again
                  </Button>
                </div>
              )}

              {isLoading ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div
                      key={index}
                      className="animate-pulse overflow-hidden rounded-2xl border border-border bg-card"
                    >
                      <div className="aspect-[16/10] bg-muted" />
                      <div className="space-y-2 p-5">
                        <div className="h-4 w-2/3 rounded bg-muted" />
                        <div className="h-3 w-1/2 rounded bg-muted" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : spots.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
                  <p className="font-semibold text-foreground">
                    No fishing spots found
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Try another keyword or add the first spot.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {spots.map((spot) => (
                    <article
                      key={spot.id}
                      className="spot-card group overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-link/40"
                    >
                      <div className="relative flex aspect-[16/10] flex-col justify-between overflow-hidden bg-primary p-4 text-primary-foreground">
                        <div className="flex items-start justify-between gap-2">
                          <Badge className="rounded-full border-0 bg-card text-foreground">
                            {spot.water_type}
                          </Badge>
                          <Badge
                            variant="secondary"
                            className="rounded-full bg-black/30 text-white"
                          >
                            {spot.privacy}
                          </Badge>
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 text-base font-bold">
                            <MapPin size={16} />
                            <span>
                              {spot.privacy === "PRIVATE" ||
                              typeof spot.lat !== "number" ||
                              typeof spot.lng !== "number"
                                ? "Private location"
                                : `${spot.lat.toFixed(4)}, ${spot.lng.toFixed(4)}`}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-white/80">
                            {formatSpotDistance(spot.distance_meters)} away
                            {typeof spot.review_count === "number"
                              ? ` · ${spot.review_count} review${spot.review_count === 1 ? "" : "s"}`
                              : ""}
                          </p>
                        </div>
                      </div>

                      <div className="p-4">
                        <h3 className="truncate font-bold text-foreground">
                          {spot.name}
                        </h3>

                        <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin size={13} />
                          <span>
                            {spot.privacy === "PRIVATE" ||
                            typeof spot.lat !== "number" ||
                            typeof spot.lng !== "number"
                              ? "Private location"
                              : `${spot.lat.toFixed(4)}, ${spot.lng.toFixed(4)}`}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center gap-4 text-xs">
                          <span className="flex items-center gap-1 font-medium text-foreground">
                            <Star
                              size={14}
                              className="fill-amber-400 text-amber-400"
                            />
                            {formatSpotRating(
                              spot.average_rating,
                              spot.review_count,
                            )}
                          </span>

                          <span className="flex items-center gap-1 text-muted-foreground">
                            <Waves size={14} />
                            {spot.water_type}
                          </span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
            )}
          </div>
        </section>

        <div className="hidden xl:block">
          <DesktopFishingSpotsSidebar spots={spots} />
        </div>
      </div>
    </main>
  );
}
