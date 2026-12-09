"use client";

import { useRef } from "react";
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
  Users,
  X,
} from "lucide-react";

import DesktopSidebar from "../desktop-sidebar";
import DesktopCommunityRightSidebar from "./desktop-community-right-sidebar";
import CommunityListCard from "@/app/components/mobile/community/mobile-community-card";
import { CommunityAvatarBadge } from "@/app/components/shared/community/community-detail-widgets";
import type {
  CommunitiesHubState,
  CommunitySortOption,
  CommunityVisibilityFilter,
} from "@/app/components/shared/community/use-communities-hub";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface DesktopCommunityProps {
  hub: CommunitiesHubState;
}

export default function DesktopCommunity({ hub }: DesktopCommunityProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  function focusSearch() {
    const input = searchInputRef.current;
    if (!input) return;
    input.scrollIntoView({ behavior: "smooth", block: "center" });
    input.focus({ preventScroll: true });
  }

  const hasSearchQuery = hub.search.trim().length > 0;
  const hasActiveFilter =
    hasSearchQuery || hub.visibilityFilter !== "ALL" || hub.sortBy !== "popular";

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto grid max-w-[1380px] grid-cols-[220px_minmax(0,1fr)] gap-6 px-4 py-6 lg:px-8 xl:grid-cols-[240px_minmax(0,1fr)_310px] xl:gap-8">
        <aside className="rounded-2xl border border-slate-200 bg-white">
          <DesktopSidebar />
        </aside>

        <main className="min-w-0">
          <div className="mx-auto max-w-3xl space-y-5">
            <header className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Communities
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Join regional angler groups, share water conditions, and
                    coordinate fishing events.
                  </p>
                </div>

                <Button
                  type="button"
                  onClick={() => hub.setCreateOpen(true)}
                  className="min-h-11 shrink-0 gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-[#1a526d]"
                >
                  <Plus size={16} aria-hidden="true" />
                  Create community
                </Button>
              </div>

              <div className="mt-4">
                <label htmlFor="desktop-community-search" className="sr-only">
                  Search communities and fishing events
                </label>
                <div className="relative">
                  <Search
                    size={17}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600"
                  />
                  <Input
                    ref={searchInputRef}
                    id="desktop-community-search"
                    value={hub.search}
                    onChange={(e) => hub.setSearch(e.target.value)}
                    placeholder="Search communities, #hashtags, or tournaments..."
                    className="min-h-11 rounded-xl border-[#6E8296] bg-slate-50/60 pl-10 pr-11 text-sm text-slate-900 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#123C50]"
                  />
                  {hasSearchQuery && (
                    <button
                      type="button"
                      onClick={() => hub.setSearch("")}
                      aria-label="Clear search"
                      className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-200/60"
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <div
                  role="tablist"
                  aria-label="Community views"
                  className="inline-flex rounded-xl bg-slate-100 p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={hub.activeTab === "discover"}
                    onClick={() => hub.setActiveTab("discover")}
                    className={`min-h-11 rounded-lg px-4 text-xs font-semibold transition-colors ${
                      hub.activeTab === "discover"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-700 hover:text-slate-900"
                    }`}
                  >
                    Discover ({hub.communities.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={hub.activeTab === "joined"}
                    onClick={() => hub.setActiveTab("joined")}
                    className={`min-h-11 rounded-lg px-4 text-xs font-semibold transition-colors ${
                      hub.activeTab === "joined"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-700 hover:text-slate-900"
                    }`}
                  >
                    Joined ({hub.joined.length})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="desktop-visibility-filter"
                    className="sr-only"
                  >
                    Filter by visibility
                  </label>
                  <select
                    id="desktop-visibility-filter"
                    value={hub.visibilityFilter}
                    onChange={(e) =>
                      hub.setVisibilityFilter(
                        e.target.value as CommunityVisibilityFilter,
                      )
                    }
                    className="min-h-11 rounded-xl border border-[#6E8296] bg-white px-3 text-xs font-semibold text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#123C50]"
                  >
                    <option value="ALL">All visibility</option>
                    <option value="PUBLIC">Public only</option>
                    <option value="PRIVATE">Private only</option>
                  </select>

                  <label htmlFor="desktop-community-sort" className="sr-only">
                    Sort communities
                  </label>
                  <select
                    id="desktop-community-sort"
                    value={hub.sortBy}
                    onChange={(e) =>
                      hub.setSortBy(e.target.value as CommunitySortOption)
                    }
                    className="min-h-11 rounded-xl border border-[#6E8296] bg-white px-3 text-xs font-semibold text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#123C50]"
                  >
                    <option value="popular">Sort: Most members</option>
                    <option value="newest">Sort: Newest</option>
                    <option value="name">Sort: Name (A-Z)</option>
                  </select>
                </div>
              </div>
            </header>

            {hub.joined.length > 0 && (
              <section
                aria-label="Joined communities strip"
                className="rounded-2xl border border-slate-200 bg-white p-4 xl:hidden"
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                    Your groups
                  </h2>
                  <span className="text-xs text-slate-600">
                    {hub.joined.length} joined
                  </span>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {hub.joined.slice(0, 8).map((c) => (
                    <Link
                      key={c.id}
                      href={`/community/${encodeURIComponent(c.slug || c.id)}`}
                      className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100"
                    >
                      <CommunityAvatarBadge community={c} size={28} />
                      <span className="max-w-[140px] truncate">{c.name}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {hub.actionNotice && (
              <div
                role={hub.actionNotice.kind === "error" ? "alert" : "status"}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
                  hub.actionNotice.kind === "error"
                    ? "border-red-200 bg-red-50 text-red-800"
                    : "border-emerald-200 bg-emerald-50 text-emerald-800"
                }`}
              >
                <span>{hub.actionNotice.text}</span>
                <div className="flex items-center gap-2">
                  {hub.actionNotice.text.toLowerCase().includes("log in") && (
                    <Link
                      href="/login"
                      className="inline-flex min-h-11 items-center rounded-lg px-2 font-bold underline"
                    >
                      Go to login
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={hub.clearActionNotice}
                    aria-label="Dismiss message"
                    className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-black/5"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {hasSearchQuery &&
              (hub.remoteHashtags.length > 0 || hub.remoteEvents.length > 0) && (
                <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                  {hub.remoteHashtags.length > 0 && (
                    <div>
                      <h2 className="text-xs font-bold text-slate-800">
                        Matching hashtags
                      </h2>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {hub.remoteHashtags.map((item) => (
                          <button
                            key={item.tag}
                            type="button"
                            onClick={() => hub.setActiveHashtag(item.tag)}
                            className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-[#6E8296] bg-slate-50 px-3 text-xs font-semibold text-[#123C50] hover:bg-[#E5F9FF]"
                          >
                            <Hash size={13} aria-hidden="true" />
                            {item.tag}
                            <span className="text-slate-600">
                              ({item.post_count})
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {hub.remoteEvents.length > 0 && (
                    <div>
                      <h2 className="text-xs font-bold text-slate-800">
                        Matching events ({hub.remoteEvents.length})
                      </h2>
                      <div className="mt-2 space-y-2">
                        {hub.remoteEvents.slice(0, 3).map((ev) => (
                          <div
                            key={ev.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {ev.title}
                              </p>
                              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                                <span className="inline-flex items-center gap-1">
                                  <CalendarDays size={12} aria-hidden="true" />
                                  {new Date(ev.starts_at).toLocaleDateString()}
                                </span>
                                {ev.location_name && (
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin size={12} aria-hidden="true" />
                                    {ev.location_name}
                                  </span>
                                )}
                                <span className="font-semibold text-slate-700">
                                  {ev.status}
                                </span>
                              </p>
                            </div>

                            {ev.community_id ? (
                              <Link
                                href={`/community/${encodeURIComponent(ev.community_id)}`}
                                className="inline-flex min-h-11 items-center rounded-xl border border-[#6E8296] bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                              >
                                View group
                              </Link>
                            ) : ev.external_registration_url ? (
                              <a
                                href={ev.external_registration_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-primary px-3 text-xs font-semibold text-white hover:bg-[#1a526d]"
                              >
                                Details
                                <ExternalLink size={13} aria-hidden="true" />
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
              <div className="space-y-3" role="status" aria-live="polite">
                <p className="text-xs font-medium text-slate-600">
                  Loading communities...
                </p>
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="h-12 w-12 rounded-xl bg-slate-200" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-1/3 rounded bg-slate-200" />
                        <div className="h-3 w-1/2 rounded bg-slate-200" />
                        <div className="h-3 w-4/5 rounded bg-slate-200" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : hub.error && hub.activeTab === "discover" ? (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-white p-8 text-center"
              >
                <p className="text-sm font-bold text-slate-900">
                  Could not load communities
                </p>
                <p className="mt-1 text-xs text-slate-600">{hub.error}</p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void hub.reload()}
                  className="mt-4 min-h-11 gap-2 rounded-xl border-[#6E8296] text-xs font-semibold text-slate-800"
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  Retry
                </Button>
              </div>
            ) : hub.filteredCommunities.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <Users size={22} aria-hidden="true" />
                </div>
                <h2 className="mt-3 text-sm font-bold text-slate-900">
                  {hub.activeTab === "joined"
                    ? hub.isLoggedOut
                      ? "Log in to view your communities"
                      : "You have not joined any matching communities"
                    : hasActiveFilter
                      ? "No communities match your filters"
                      : "No communities created yet"}
                </h2>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-600">
                  {hub.activeTab === "joined"
                    ? hub.isLoggedOut
                      ? "Sign in with your account to see groups you belong to."
                      : "Switch to Discover to join an existing group, or start a new one."
                    : hasActiveFilter
                      ? "Clear the search keyword or reset visibility filters to see all available groups."
                      : "Create the first fishing community for your region or target species."}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {hub.activeTab === "joined" && hub.isLoggedOut ? (
                    <Link
                      href="/login"
                      className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-[#1a526d]"
                    >
                      Log in
                    </Link>
                  ) : hasActiveFilter ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={hub.resetFilters}
                      className="min-h-11 rounded-xl border-[#6E8296] text-xs font-semibold text-slate-800"
                    >
                      Reset filters
                    </Button>
                  ) : null}

                  {hub.activeTab === "joined" && !hub.isLoggedOut ? (
                    <Button
                      type="button"
                      onClick={() => hub.setActiveTab("discover")}
                      className="min-h-11 rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-[#1a526d]"
                    >
                      Browse Discover
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={() => hub.setCreateOpen(true)}
                      className="min-h-11 gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-[#1a526d]"
                    >
                      <Plus size={15} aria-hidden="true" />
                      Create community
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1 text-xs text-slate-600">
                  <span>
                    Showing {hub.visibleCommunities.length} of{" "}
                    {hub.filteredCommunities.length}{" "}
                    {hub.filteredCommunities.length === 1
                      ? "community"
                      : "communities"}
                    {hub.searchingRemote ? " · Searching server..." : ""}
                  </span>
                  {hub.remoteSearchError && (
                    <span className="text-red-700">
                      {hub.remoteSearchError}
                    </span>
                  )}
                </div>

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
                  <div className="pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={hub.loadingMore}
                      onClick={() => void hub.handleLoadMore()}
                      className="min-h-11 w-full gap-2 rounded-xl border-[#6E8296] bg-white text-xs font-semibold text-slate-800 hover:bg-slate-100"
                    >
                      {hub.loadingMore && (
                        <Loader2
                          size={15}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      )}
                      {hub.loadingMore
                        ? "Loading more communities..."
                        : "Load more communities"}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>

        <aside className="hidden min-w-0 xl:block">
          <DesktopCommunityRightSidebar
            joined={hub.joined}
            joinedLoading={hub.joinedLoading}
            joinedError={hub.joinedError}
            isLoggedOut={hub.isLoggedOut}
            onReloadJoined={() => void hub.reloadJoined()}
            onCreateCommunity={() => hub.setCreateOpen(true)}
            onFocusSearch={focusSearch}
          />
        </aside>
      </div>
    </div>
  );
}
