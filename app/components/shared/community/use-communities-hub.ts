"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { api } from "@/lib/api";
import { useJoinedCommunities } from "@/app/components/shared/community/use-joined-communities";
import {
  extractCommunityErrorMessage,
  isCommunityMember,
  isCommunityOwner,
  joinCommunity,
  leaveCommunity,
  listCommunities,
  markCommunityJoined,
  markCommunityLeft,
  notifyCommunityMembershipChanged,
  withMembershipFlag,
  type ApiCommunity,
} from "@/lib/api/communities";
import {
  extractSearchErrorMessage,
  unifiedSearch,
  type SearchCommunity,
  type SearchEvent,
  type SearchHashtag,
} from "@/lib/api/search";

export type CommunityHubTab = "discover" | "joined";
export type CommunityVisibilityFilter = "ALL" | "PUBLIC" | "PRIVATE";
export type CommunitySortOption = "popular" | "newest" | "name";

const INITIAL_BATCH = 12;
const BATCH_STEP = 12;

function searchItemToCommunity(item: SearchCommunity): ApiCommunity {
  return {
    id: item.id,
    name: item.name,
    slug: item.slug,
    description: item.description ?? null,
    visibility: "PUBLIC",
    avatar_media_id: item.avatar_media_id ?? null,
    member_count: item.member_count ?? 0,
  };
}

export function useCommunitiesHub() {
  const [communities, setCommunities] = useState<ApiCommunity[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [serverHasMore, setServerHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<CommunityHubTab>("discover");
  const [visibilityFilter, setVisibilityFilter] =
    useState<CommunityVisibilityFilter>("ALL");
  const [sortBy, setSortBy] = useState<CommunitySortOption>("popular");
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);

  const [search, setSearch] = useState("");
  const [remoteCommunities, setRemoteCommunities] = useState<ApiCommunity[]>([]);
  const [remoteEvents, setRemoteEvents] = useState<SearchEvent[]>([]);
  const [remoteHashtags, setRemoteHashtags] = useState<SearchHashtag[]>([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [remoteSearchError, setRemoteSearchError] = useState<string | null>(null);

  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{
    kind: "error" | "ok";
    text: string;
  } | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [activeHashtag, setActiveHashtag] = useState<string | null>(null);

  const joinedState = useJoinedCommunities({ limit: 20, maxPages: 5 });

  useEffect(() => {
    let cancelled = false;
    api
      .getSession()
      .then((session) => {
        if (!cancelled) setCurrentUserId(session?.data?.user_id ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listCommunities({ limit: 50 });
      setCommunities(res.items);
      setNextCursor(res.nextCursor);
      setServerHasMore(res.hasMore);
      setVisibleCount(INITIAL_BATCH);
    } catch (err) {
      setError(
        extractCommunityErrorMessage(err, "Failed to load communities."),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    listCommunities({ limit: 50 })
      .then((res) => {
        if (cancelled) return;
        setCommunities(res.items);
        setNextCursor(res.nextCursor);
        setServerHasMore(res.hasMore);
        setVisibleCount(INITIAL_BATCH);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          extractCommunityErrorMessage(err, "Failed to load communities."),
        );
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed.length < 2) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await unifiedSearch(trimmed, { limit: 20 });
        if (cancelled) return;
        setRemoteCommunities(res.communities.map(searchItemToCommunity));
        setRemoteEvents(res.events);
        setRemoteHashtags(res.hashtags);
      } catch (err) {
        if (cancelled) return;
        setRemoteCommunities([]);
        setRemoteEvents([]);
        setRemoteHashtags([]);
        setRemoteSearchError(
          extractSearchErrorMessage(err, "Could not run server search."),
        );
      } finally {
        if (!cancelled) setSearchingRemote(false);
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [search]);

  const joinedMap = useMemo(() => {
    const map = new Map<string, ApiCommunity>();
    for (const item of joinedState.communities) {
      map.set(item.id, item);
    }
    return map;
  }, [joinedState.communities]);

  const mergedSource = useMemo(() => {
    const base =
      activeTab === "joined" ? joinedState.communities : communities;
    const byId = new Map<string, ApiCommunity>();

    for (const item of base) {
      const joinedEntry = joinedMap.get(item.id);
      byId.set(
        item.id,
        joinedEntry
          ? {
              ...item,
              is_member: true,
              my_role: item.my_role ?? joinedEntry.my_role ?? "MEMBER",
            }
          : item,
      );
    }

    if (activeTab === "discover" && search.trim().length >= 2) {
      for (const remote of remoteCommunities) {
        if (!byId.has(remote.id)) {
          const joinedEntry = joinedMap.get(remote.id);
          byId.set(
            remote.id,
            joinedEntry
              ? {
                  ...remote,
                  ...joinedEntry,
                  is_member: true,
                }
              : remote,
          );
        }
      }
    }

    return [...byId.values()];
  }, [
    activeTab,
    communities,
    joinedState.communities,
    joinedMap,
    remoteCommunities,
    search,
  ]);

  const filteredCommunities = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = mergedSource.filter((item) => {
      if (
        visibilityFilter !== "ALL" &&
        String(item.visibility || "PUBLIC").toUpperCase() !== visibilityFilter
      ) {
        return false;
      }
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        (item.description ?? "").toLowerCase().includes(query) ||
        item.slug.toLowerCase().includes(query)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "name") {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === "newest") {
        const aTime = a.created_at ? Date.parse(a.created_at) || 0 : 0;
        const bTime = b.created_at ? Date.parse(b.created_at) || 0 : 0;
        if (bTime !== aTime) return bTime - aTime;
      }
      const memberDiff = (b.member_count ?? 0) - (a.member_count ?? 0);
      if (memberDiff !== 0) return memberDiff;
      return a.name.localeCompare(b.name);
    });
  }, [mergedSource, search, visibilityFilter, sortBy]);

  const visibleCommunities = useMemo(
    () => filteredCommunities.slice(0, visibleCount),
    [filteredCommunities, visibleCount],
  );

  const hasMoreToShow =
    visibleCount < filteredCommunities.length ||
    (activeTab === "discover" && serverHasMore);

  async function handleLoadMore() {
    if (visibleCount < filteredCommunities.length) {
      setVisibleCount((prev) => prev + BATCH_STEP);
      return;
    }
    if (!serverHasMore || !nextCursor || loadingMore) return;

    setLoadingMore(true);
    try {
      const res = await listCommunities({ limit: 50, cursor: nextCursor });
      setCommunities((prev) => {
        const existing = new Set(prev.map((c) => c.id));
        return [...prev, ...res.items.filter((c) => !existing.has(c.id))];
      });
      setNextCursor(res.nextCursor);
      setServerHasMore(res.hasMore);
      setVisibleCount((prev) => prev + BATCH_STEP);
    } catch (err) {
      setActionNotice({
        kind: "error",
        text: extractCommunityErrorMessage(
          err,
          "Could not load more communities.",
        ),
      });
    } finally {
      setLoadingMore(false);
    }
  }

  function handleCommunityCreated(created: ApiCommunity) {
    const owned = withMembershipFlag(created, "OWNER");
    markCommunityJoined(owned);
    setCommunities((prev) =>
      prev.some((c) => c.id === owned.id)
        ? prev.map((c) => (c.id === owned.id ? owned : c))
        : [owned, ...prev],
    );
    notifyCommunityMembershipChanged();
    setActionNotice({
      kind: "ok",
      text: `Created "${owned.name}".`,
    });
  }

  async function handleJoin(community: ApiCommunity) {
    if (mutatingId || isCommunityMember(community, currentUserId)) return;
    setMutatingId(community.id);
    setActionNotice(null);

    try {
      await joinCommunity(community.slug || community.id);
      markCommunityJoined(community);
      setCommunities((prev) =>
        prev.map((c) =>
          c.id === community.id
            ? withMembershipFlag(
                { ...c, member_count: (c.member_count ?? 0) + 1 },
                "MEMBER",
              )
            : c,
        ),
      );
      notifyCommunityMembershipChanged();
    } catch (err) {
      const status = (err as { status?: number })?.status;
      const code = (
        (err as { data?: { error?: { code?: string } } })?.data?.error?.code ??
        ""
      ).toUpperCase();

      if (status === 409 || code === "RESOURCE_CONFLICT") {
        markCommunityJoined(community);
        setCommunities((prev) =>
          prev.map((c) =>
            c.id === community.id ? withMembershipFlag(c, "MEMBER") : c,
          ),
        );
        notifyCommunityMembershipChanged();
      } else if (status === 401) {
        setActionNotice({
          kind: "error",
          text: "Please log in to join communities.",
        });
      } else {
        setActionNotice({
          kind: "error",
          text: extractCommunityErrorMessage(
            err,
            `Could not join ${community.name}.`,
          ),
        });
      }
    } finally {
      setMutatingId(null);
    }
  }

  async function handleLeave(community: ApiCommunity) {
    if (mutatingId || isCommunityOwner(community, currentUserId)) return;
    setMutatingId(community.id);
    setActionNotice(null);

    try {
      await leaveCommunity(community.slug || community.id);
      markCommunityLeft(community.slug || community.id);
      setCommunities((prev) =>
        prev.map((c) =>
          c.id === community.id
            ? {
                ...c,
                is_member: false,
                my_role: null,
                member_count: Math.max(0, (c.member_count ?? 1) - 1),
              }
            : c,
        ),
      );
      notifyCommunityMembershipChanged();
    } catch (err) {
      setActionNotice({
        kind: "error",
        text: extractCommunityErrorMessage(
          err,
          `Could not leave ${community.name}.`,
        ),
      });
    } finally {
      setMutatingId(null);
    }
  }

  function updateSearch(val: string) {
    setSearch(val);
    setVisibleCount(INITIAL_BATCH);
    setRemoteSearchError(null);
    if (val.trim().length < 2) {
      setRemoteCommunities([]);
      setRemoteEvents([]);
      setRemoteHashtags([]);
      setSearchingRemote(false);
    } else {
      setSearchingRemote(true);
    }
  }

  function resetFilters() {
    updateSearch("");
    setVisibilityFilter("ALL");
    setSortBy("popular");
    setVisibleCount(INITIAL_BATCH);
  }

  return {
    currentUserId,
    communities,
    filteredCommunities,
    visibleCommunities,
    hasMoreToShow,
    loading,
    loadingMore,
    error,
    joined: joinedState.communities,
    joinedLoading: joinedState.isLoading,
    joinedError: joinedState.error,
    isLoggedOut: joinedState.isLoggedOut,
    reloadJoined: joinedState.reload,
    activeTab,
    setActiveTab: (next: CommunityHubTab) => {
      setActiveTab(next);
      setVisibleCount(INITIAL_BATCH);
    },
    visibilityFilter,
    setVisibilityFilter: (next: CommunityVisibilityFilter) => {
      setVisibilityFilter(next);
      setVisibleCount(INITIAL_BATCH);
    },
    sortBy,
    setSortBy,
    search,
    setSearch: updateSearch,
    searchingRemote,
    remoteSearchError,
    remoteEvents,
    remoteHashtags,
    mutatingId,
    actionNotice,
    clearActionNotice: () => setActionNotice(null),
    createOpen,
    setCreateOpen,
    activeHashtag,
    setActiveHashtag,
    handleLoadMore,
    handleCommunityCreated,
    handleJoin,
    handleLeave,
    reload: loadInitial,
    resetFilters,
  };
}

export type CommunitiesHubState = ReturnType<typeof useCommunitiesHub>;
