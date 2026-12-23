"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  ExternalLink,
  Hash,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";

import MobileBottomNav from "@/app/components/mobile/mobile-bottom-nav";
import CommunityListCard from "@/app/components/mobile/community/mobile-community-card";
import { CommunityAvatarBadge } from "@/app/components/shared/community/community-detail-widgets";
import type {
  CommunitiesHubState,
  CommunitySortOption,
  CommunityVisibilityFilter,
} from "@/app/components/shared/community/use-communities-hub";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface MobileCommunityProps {
  hub: CommunitiesHubState;
}

export default function MobileCommunity({ hub }: MobileCommunityProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const hasSearchQuery = hub.search.trim().length > 0;
  const nonDefaultFilter =
    hub.visibilityFilter !== "ALL" || hub.sortBy !== "popular";
  const hasActiveFilter = hasSearchQuery || nonDefaultFilter;

  return (
    <div className="min-h-dvh overflow-x-hidden bg-background pb-28 text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-navigation/95 px-4 py-2.5 backdrop-blur-md">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-foreground">
              Communities
            </h1>
          </div>

          <Button
            type="button"
            onClick={() => hub.setCreateOpen(true)}
            className="min-h-11 shrink-0 gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            <Plus size={15} aria-hidden="true" />
            Create
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-3 px-3.5 pt-3.5">
        <section className="rounded-2xl border border-border bg-card p-3">
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <label htmlFor="mobile-community-search" className="sr-only">
                Search communities and events
              </label>
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="mobile-community-search"
                value={hub.search}
                onChange={(e) => hub.setSearch(e.target.value)}
                placeholder="Search groups, #tags, events..."
                className="min-h-11 rounded-xl border-border bg-background pl-9 pr-10 text-sm text-foreground focus-visible:border-link focus-visible:ring-2 focus-visible:ring-ring"
              />
              {hasSearchQuery && (
                <button
                  type="button"
                  onClick={() => hub.setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => setFiltersOpen((prev) => !prev)}
              aria-expanded={filtersOpen}
              aria-label="Toggle visibility and sort filters"
              className={`min-h-11 shrink-0 gap-1.5 rounded-xl px-3 text-xs font-semibold ${
                filtersOpen || nonDefaultFilter
                  ? "border-link bg-card-section text-link"
                  : "border-border bg-background text-foreground"
              }`}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              Filter
            </Button>
          </div>

          {filtersOpen && (
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
              <div>
                <label
                  htmlFor="mobile-visibility-filter"
                  className="mb-1 block text-xs font-semibold text-foreground"
                >
                  Visibility
                </label>
                <select
                  id="mobile-visibility-filter"
                  value={hub.visibilityFilter}
                  onChange={(e) =>
                    hub.setVisibilityFilter(
                      e.target.value as CommunityVisibilityFilter,
                    )
                  }
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-2.5 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="ALL">All</option>
                  <option value="PUBLIC">Public</option>
                  <option value="PRIVATE">Private</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="mobile-community-sort"
                  className="mb-1 block text-xs font-semibold text-foreground"
                >
                  Sort by
                </label>
                <select
                  id="mobile-community-sort"
                  value={hub.sortBy}
                  onChange={(e) =>
                    hub.setSortBy(e.target.value as CommunitySortOption)
                  }
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-2.5 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="popular">Most members</option>
                  <option value="newest">Newest</option>
                  <option value="name">Name (A-Z)</option>
                </select>
              </div>
            </div>
          )}

          <div
            role="tablist"
            aria-label="Community views"
            className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={hub.activeTab === "discover"}
              onClick={() => hub.setActiveTab("discover")}
              className={`min-h-11 rounded-lg px-3 text-xs font-semibold transition-colors ${
                hub.activeTab === "discover"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground"
              }`}
            >
              Discover ({hub.communities.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={hub.activeTab === "joined"}
              onClick={() => hub.setActiveTab("joined")}
              className={`min-h-11 rounded-lg px-3 text-xs font-semibold transition-colors ${
                hub.activeTab === "joined"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground"
              }`}
            >
              Joined ({hub.joined.length})
            </button>
          </div>
        </section>

        {hub.joined.length > 0 &&
          hub.activeTab === "discover" &&
          !hasSearchQuery && (
            <section
              aria-label="Your joined groups"
              className="rounded-2xl border border-border bg-card p-3"
            >
              <div className="mb-2 flex items-center justify-between px-0.5">
                <h2 className="text-xs font-bold text-foreground">
                  Your groups
                </h2>
                <button
                  type="button"
                  onClick={() => hub.setActiveTab("joined")}
                  className="min-h-11 rounded-lg px-2 text-xs font-semibold text-link hover:underline"
                >
                  View all ({hub.joined.length})
                </button>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {hub.joined.slice(0, 10).map((c) => (
                  <Link
                    key={c.id}
                    href={`/community/${encodeURIComponent(c.slug || c.id)}`}
                    className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-text-hover"
                  >
                    <CommunityAvatarBadge community={c} size={26} />
                    <span className="max-w-[120px] truncate">{c.name}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

        {hub.actionNotice && (
          <div
            role={hub.actionNotice.kind === "error" ? "alert" : "status"}
            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
              hub.actionNotice.kind === "error"
                ? "border-destructive/30 bg-destructive/10 text-destructive"
                : "border-icon/30 bg-card-section text-foreground"
            }`}
          >
            <span className="min-w-0 flex-1">{hub.actionNotice.text}</span>
            {hub.actionNotice.text.toLowerCase().includes("log in") && (
              <Link
                href="/login"
                className="inline-flex min-h-11 shrink-0 items-center px-2 font-bold underline"
              >
                Log in
              </Link>
            )}
            <button
              type="button"
              onClick={hub.clearActionNotice}
              aria-label="Dismiss notice"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        )}

        {hasSearchQuery &&
          (hub.remoteHashtags.length > 0 || hub.remoteEvents.length > 0) && (
            <section className="space-y-3 rounded-2xl border border-border bg-card p-3.5">
              {hub.remoteHashtags.length > 0 && (
                <div>
                  <h2 className="text-xs font-bold text-foreground">
                    Hashtags
                  </h2>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {hub.remoteHashtags.map((item) => (
                      <button
                        key={item.tag}
                        type="button"
                        onClick={() => hub.setActiveHashtag(item.tag)}
                        className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-link hover:bg-card-section"
                      >
                        <Hash size={12} aria-hidden="true" />
                        {item.tag} ({item.post_count})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {hub.remoteEvents.length > 0 && (
                <div>
                  <h2 className="text-xs font-bold text-foreground">
                    Events ({hub.remoteEvents.length})
                  </h2>
                  <div className="mt-1.5 space-y-2">
                    {hub.remoteEvents.slice(0, 3).map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-xl border border-border bg-background p-3"
                      >
                        <p className="text-xs font-bold text-foreground">
                          {ev.title}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays size={11} aria-hidden="true" />
                            {new Date(ev.starts_at).toLocaleDateString()}
                          </span>
                          {ev.location_name && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin size={11} aria-hidden="true" />
                              {ev.location_name}
                            </span>
                          )}
                        </p>
                        {ev.community_id ? (
                          <Link
                            href={`/community/${encodeURIComponent(ev.community_id)}`}
                            className="mt-2 inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground"
                          >
                            View group
                          </Link>
                        ) : ev.external_registration_url ? (
                          <a
                            href={ev.external_registration_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex min-h-11 items-center gap-1 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground"
                          >
                            Event details
                            <ExternalLink size={12} aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

        {hub.loading && hub.activeTab === "discover" ? (
          <div className="space-y-2.5" role="status" aria-live="polite">
            <p className="px-1 text-xs font-medium text-muted-foreground">
              Loading communities...
            </p>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="animate-pulse rounded-2xl border border-border bg-card p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="h-12 w-12 rounded-xl bg-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-1/2 rounded bg-muted" />
                    <div className="h-3 w-full rounded bg-muted" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : hub.error && hub.activeTab === "discover" ? (
          <div
            role="alert"
            className="rounded-2xl border border-destructive/30 bg-card p-6 text-center"
          >
            <p className="text-sm font-bold text-foreground">
              Could not load communities
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{hub.error}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void hub.reload()}
              className="mt-3 min-h-11 gap-2 rounded-xl border-border text-xs font-semibold text-foreground"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : hub.filteredCommunities.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Users size={22} aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-sm font-bold text-foreground">
              {hub.activeTab === "joined"
                ? hub.isLoggedOut
                  ? "Log in to see your groups"
                  : "No joined groups found"
                : hasActiveFilter
                  ? "No groups match your search"
                  : "No communities yet"}
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {hub.activeTab === "joined"
                ? hub.isLoggedOut
                  ? "Sign in to sync your community memberships."
                  : "Explore Discover to join fishing groups near you."
                : hasActiveFilter
                  ? "Try clearing filters or start a new community."
                  : "Be the first angler to start a community."}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {hub.activeTab === "joined" && hub.isLoggedOut ? (
                <Link
                  href="/login"
                  className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground"
                >
                  Log in
                </Link>
              ) : hasActiveFilter ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={hub.resetFilters}
                  className="min-h-11 rounded-xl border-border text-xs font-semibold text-foreground"
                >
                  Reset filters
                </Button>
              ) : null}

              <Button
                type="button"
                onClick={() =>
                  hub.activeTab === "joined" && !hub.isLoggedOut
                    ? hub.setActiveTab("discover")
                    : hub.setCreateOpen(true)
                }
                className="min-h-11 gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                {hub.activeTab === "joined" && !hub.isLoggedOut ? (
                  "Browse Discover"
                ) : (
                  <>
                    <Plus size={14} aria-hidden="true" />
                    Create community
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <p className="px-1 text-xs text-muted-foreground">
              Showing {hub.visibleCommunities.length} of{" "}
              {hub.filteredCommunities.length}{" "}
              {hub.filteredCommunities.length === 1 ? "group" : "groups"}
              {hub.searchingRemote ? " · Searching..." : ""}
            </p>

            {hub.visibleCommunities.map((community) => (
              <CommunityListCard
                key={community.id}
                community={community}
                currentUserId={hub.currentUserId}
                mutating={hub.mutatingId === community.id}
                onJoin={(c) => void hub.handleJoin(c)}
                onLeave={(c) => void hub.handleLeave(c)}
              />
            ))}

            {hub.hasMoreToShow && (
              <Button
                type="button"
                variant="outline"
                disabled={hub.loadingMore}
                onClick={() => void hub.handleLoadMore()}
                className="min-h-11 w-full gap-2 rounded-xl border-border bg-card text-xs font-semibold text-foreground"
              >
                {hub.loadingMore && (
                  <Loader2
                    size={14}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                )}
                {hub.loadingMore ? "Loading..." : "Load more"}
              </Button>
            )}
          </div>
        )}
      </main>

      <MobileBottomNav />
    </div>
  );
}
