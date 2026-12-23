"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
  ChevronRight,
  Fish,
  MapPin,
  Search,
  Star,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

import MobileHeader from "@/app/components/mobile/mobile-header";
import MobileBottomNav from "@/app/components/mobile/mobile-bottom-nav";
import {
  ApiFishingSpot,
  formatSpotDistance,
  formatSpotRating,
} from "@/lib/api/fishing-spots";
import { useFishingSpots } from "@/app/components/shared/use-fishing-spots";
import CreateFishingSpotDialog from "@/app/components/shared/create-fishing-spot-dialog";
import { FishingPlacesPanel } from "@/app/components/shared/fishing-places-panel";
import { prefersReducedMotion } from "@/lib/gsap";

const filters = [
  "Nearby",
  "Popular",
  "Freshwater",
  "Saltwater",
  "Brackish",
] as const;

type Filter = (typeof filters)[number];

export default function MobileFishingSpot() {
  const containerRef = useRef<HTMLDivElement>(null);

  const [viewMode, setViewMode] = useState<"spots" | "places">("spots");
  const [activeFilter, setActiveFilter] = useState<Filter>("Nearby");
  const { spots, query, setQuery, isLoading, error, reload, prependSpot } =
    useFishingSpots({ limit: 20 });

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: {
          ease: "power2.out",
          force3D: true,
        },
      });

      tl.from(".spot-header", {
        y: -8,
        opacity: 0,
        duration: 0.3,
        clearProps: "transform,opacity",
      }).from(
        ".spot-search",
        {
          y: 8,
          opacity: 0,
          duration: 0.3,
          clearProps: "transform,opacity",
        },
        "-=0.15",
      );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const visibleSpots = useMemo(() => {
    const items = [...spots];
    switch (activeFilter) {
      case "Popular":
        return items.sort(
          (a, b) => (b.average_rating ?? -1) - (a.average_rating ?? -1),
        );
      case "Freshwater":
      case "Saltwater":
      case "Brackish":
        return items.filter(
          (spot) => spot.water_type === activeFilter.toUpperCase(),
        );
      case "Nearby":
      default:
        return items.sort(
          (a, b) =>
            (a.distance_meters ?? Number.MAX_SAFE_INTEGER) -
            (b.distance_meters ?? Number.MAX_SAFE_INTEGER),
        );
    }
  }, [spots, activeFilter]);

  return (
    <main
      ref={containerRef}
      className="min-h-dvh overflow-x-hidden bg-background pb-24 text-foreground"
    >
      <MobileHeader />

      {/* HEADER */}
      <header className="spot-header border-b border-border bg-card px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-link">Explore</p>
            <h1 className="mt-0.5 text-xl font-bold tracking-tight text-foreground">
              Fishing Spots
            </h1>
          </div>

          <CreateFishingSpotDialog
            onCreated={prependSpot}
            triggerClassName="min-h-10 rounded-full bg-primary px-4 text-xs text-primary-foreground hover:bg-primary-hover"
          />
        </div>

        {/* VIEW MODE SWITCH */}
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl border border-border bg-muted p-1">
          <button
            type="button"
            onClick={() => setViewMode("spots")}
            className={`min-h-9 rounded-lg text-xs font-semibold transition-colors ${
              viewMode === "spots"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground"
            }`}
          >
            Natural Spots
          </button>
          <button
            type="button"
            onClick={() => setViewMode("places")}
            className={`min-h-9 rounded-lg text-xs font-semibold transition-colors ${
              viewMode === "places"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground"
            }`}
          >
            Commercial Venues
          </button>
        </div>

        {/* SEARCH */}
        {viewMode === "spots" && (
          <>
            <div className="spot-search relative mt-3">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              />

              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search fishing spot..."
                className="h-11 rounded-xl border-border bg-background pl-10 text-sm text-foreground shadow-none focus-visible:border-link"
              />
            </div>

            {/* FILTERS */}
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              {filters.map((filter) => {
                const active = activeFilter === filter;

                return (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setActiveFilter(filter)}
                    className={`min-h-9 shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "border border-border bg-background text-muted-foreground hover:bg-text-hover hover:text-foreground"
                    }`}
                  >
                    {filter}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </header>

      {/* CONTENT */}
      <section className="mx-auto max-w-xl px-4 pt-4">
        {viewMode === "places" ? (
          <FishingPlacesPanel />
        ) : (
        <>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Recommended for you
            </h2>
            <p className="text-xs text-muted-foreground">
              {isLoading ? "Loading..." : `${visibleSpots.length} spots`}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive">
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
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse overflow-hidden rounded-2xl border border-border bg-card"
              >
                <div className="aspect-[16/9] bg-muted" />
                <div className="space-y-2 p-4">
                  <div className="h-4 w-2/3 rounded bg-muted" />
                  <div className="h-3 w-1/2 rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {visibleSpots.map((spot) => (
                <FishingSpotCard key={spot.id} spot={spot} />
              ))}
            </div>

            {visibleSpots.length === 0 && (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-card-section text-icon">
                  <Fish size={22} />
                </div>

                <h3 className="mt-3 text-sm font-semibold text-foreground">
                  No fishing spot found
                </h3>

                <p className="mt-1 max-w-[250px] text-xs leading-5 text-muted-foreground">
                  Try another search keyword, water-type filter, or add a new
                  spot.
                </p>
              </div>
            )}
          </>
        )}
        </>
        )}
      </section>

      <MobileBottomNav />
    </main>
  );
}

function FishingSpotCard({ spot }: { spot: ApiFishingSpot }) {
  return (
    <article className="spot-card overflow-hidden rounded-2xl border border-border bg-card">
      <div className="relative flex aspect-[16/9] flex-col justify-between overflow-hidden bg-primary p-4 text-primary-foreground">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1 rounded-full bg-card px-2.5 py-1 text-xs font-semibold text-foreground">
            <Star size={12} className="fill-amber-400 text-amber-400" />
            {formatSpotRating(spot.average_rating, spot.review_count)}
          </div>
          <Badge className="rounded-full border-0 bg-black/30 text-white">
            {spot.privacy}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5 text-sm font-semibold">
          <MapPin size={15} />
          {spot.privacy === "PRIVATE" ||
          typeof spot.lat !== "number" ||
          typeof spot.lng !== "number"
            ? "Private location"
            : `${spot.lat.toFixed(4)}, ${spot.lng.toFixed(4)}`}
        </div>

        <div className="absolute bottom-3 right-3 rounded-full bg-black/30 px-2.5 py-1 text-xs font-medium">
          {formatSpotDistance(spot.distance_meters)}
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-foreground">
              {spot.name}
            </h3>

            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin size={12} />
              <span>
                {spot.privacy === "PRIVATE" ||
                typeof spot.lat !== "number" ||
                typeof spot.lng !== "number"
                  ? "Private location"
                  : `${spot.lat.toFixed(4)}, ${spot.lng.toFixed(4)}`}
              </span>
            </div>
          </div>

          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-card-section text-link">
            <ChevronRight size={17} />
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="shrink-0 rounded-full bg-card-section px-2.5 py-1 text-[11px] font-medium text-primary">
            {spot.water_type}
          </span>
          <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            {typeof spot.review_count === "number"
              ? `${spot.review_count} review${spot.review_count === 1 ? "" : "s"}`
              : "No reviews yet"}
          </span>
          <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            {formatSpotDistance(spot.distance_meters)} away
          </span>
        </div>
      </div>
    </article>
  );
}
