"use client";

import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { MapPin, Navigation, Star, TrendingUp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  ApiFishingSpot,
  formatSpotDistance,
  formatSpotRating,
} from "@/lib/api/fishing-spots";
import { prefersReducedMotion } from "@/lib/gsap";

interface DesktopFishingSpotsSidebarProps {
  spots?: ApiFishingSpot[];
}

export default function DesktopFishingSpotsSidebar({
  spots = [],
}: DesktopFishingSpotsSidebarProps) {
  const sidebarRef = useRef<HTMLDivElement>(null);

  const popularSpots = useMemo(
    () =>
      [...spots]
        .sort((a, b) => (b.average_rating ?? -1) - (a.average_rating ?? -1))
        .slice(0, 4),
    [spots],
  );

  const nearMeSpots = useMemo(
    () =>
      [...spots]
        .sort((a, b) => {
          const distanceA = a.distance_meters ?? Number.MAX_SAFE_INTEGER;
          const distanceB = b.distance_meters ?? Number.MAX_SAFE_INTEGER;
          return distanceA - distanceB;
        })
        .slice(0, 4),
    [spots],
  );

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(".spot-sidebar-section", {
        opacity: 0,
        y: 10,
        duration: 0.35,
        stagger: 0.08,
        ease: "power2.out",
        force3D: true,
        clearProps: "transform,opacity",
      });
    }, sidebarRef);

    return () => ctx.revert();
  }, []);

  return (
    <aside ref={sidebarRef} className="sticky top-6 h-fit space-y-4">
      {/* POPULAR SPOTS */}
      <section className="spot-sidebar-section rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-card-section text-icon">
            <TrendingUp size={17} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-foreground">Popular Spots</h2>
            <p className="text-xs text-muted-foreground">Top rated spots</p>
          </div>
        </div>

        <div className="mt-4 space-y-1">
          {popularSpots.length === 0 && (
            <p className="rounded-xl bg-muted p-3 text-xs text-muted-foreground">
              No spots loaded yet.
            </p>
          )}
          {popularSpots.map((spot, index) => (
            <div
              key={spot.id}
              className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-text-hover"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-card-section text-xs font-bold text-primary">
                {index + 1}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {spot.name}
                </p>

                <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin size={11} />
                  <span className="truncate">
                    {spot.privacy === "PRIVATE" ||
                    typeof spot.lat !== "number" ||
                    typeof spot.lng !== "number"
                      ? `Private · ${spot.water_type}`
                      : `${spot.lat.toFixed(3)}, ${spot.lng.toFixed(3)} · ${spot.water_type}`}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1 text-xs font-medium text-foreground">
                <Star size={12} className="fill-amber-400 text-amber-400" />
                {formatSpotRating(spot.average_rating, spot.review_count)}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* NEAR ME */}
      <section className="spot-sidebar-section rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-card-section text-icon">
            <Navigation size={17} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-foreground">Near You</h2>
            <p className="text-xs text-muted-foreground">
              Closest coordinates
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {nearMeSpots.length === 0 && (
            <p className="rounded-xl bg-muted p-3 text-xs text-muted-foreground">
              No nearby spots loaded yet.
            </p>
          )}
          {nearMeSpots.map((spot) => (
            <div
              key={spot.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background p-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {spot.name}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatSpotDistance(spot.distance_meters)}
                </p>
              </div>
              <Badge
                variant="secondary"
                className="shrink-0 rounded-full bg-card-section text-[11px] text-primary"
              >
                {spot.water_type}
              </Badge>
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}
