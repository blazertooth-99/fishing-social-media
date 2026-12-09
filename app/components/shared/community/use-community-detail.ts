"use client";

import { useCallback, useEffect, useState } from "react";

import { api } from "@/lib/api";
import {
  extractCommunityErrorMessage,
  getCommunityByIdOrSlug,
  joinCommunity,
  leaveCommunity,
  listCommunityEvents,
  listCommunityMembers,
  listCommunityPosts,
  markCommunityJoined,
  markCommunityLeft,
  notifyCommunityMembershipChanged,
  withMembershipFlag,
  type ApiCommunity,
  type ApiCommunityEvent,
  type ApiCommunityMember,
  type ApiCommunityPost,
} from "@/lib/api/communities";
import type { ApiPost } from "@/lib/api/posts";

export type CommunityDetailTab = "posts" | "events" | "members" | "about";
export type EventStatusFilter = "ALL" | "UPCOMING" | "ENDED";

export function useCommunityDetail(slug: string) {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [community, setCommunity] = useState<ApiCommunity | null>(null);
  const [members, setMembers] = useState<ApiCommunityMember[]>([]);
  const [posts, setPosts] = useState<ApiCommunityPost[]>([]);
  const [postsNextCursor, setPostsNextCursor] = useState<string | null>(null);
  const [postsHasMore, setPostsHasMore] = useState(false);
  const [loadingMorePosts, setLoadingMorePosts] = useState(false);

  const [events, setEvents] = useState<ApiCommunityEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [eventStatusFilter, setEventStatusFilter] =
    useState<EventStatusFilter>("ALL");

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<CommunityDetailTab>("posts");

  const [membershipLoading, setMembershipLoading] = useState(false);
  const [membershipError, setMembershipError] = useState<string | null>(null);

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

  const loadEventsFor = useCallback(
    async (idOrSlug: string, statusFilter: EventStatusFilter) => {
      setEventsLoading(true);
      setEventsError(null);
      try {
        const items = await listCommunityEvents(idOrSlug, {
          status: statusFilter === "ALL" ? null : statusFilter,
          limit: 50,
        });
        setEvents(items);
      } catch (err) {
        setEventsError(
          extractCommunityErrorMessage(err, "Failed to load community events."),
        );
      } finally {
        setEventsLoading(false);
      }
    },
    [],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const detail = await getCommunityByIdOrSlug(slug);
      setCommunity(detail);
      const target = detail.slug || detail.id;

      const [memberList, postPage, eventList] = await Promise.all([
        listCommunityMembers(target, { limit: 100 }).catch(
          () => [] as ApiCommunityMember[],
        ),
        listCommunityPosts(target, { limit: 20 }).catch(() => ({
          items: [] as ApiCommunityPost[],
          nextCursor: null,
          hasMore: false,
        })),
        listCommunityEvents(target, {
          status: eventStatusFilter === "ALL" ? null : eventStatusFilter,
          limit: 50,
        }).catch(() => [] as ApiCommunityEvent[]),
      ]);

      setMembers(memberList);
      setPosts(postPage.items);
      setPostsNextCursor(postPage.nextCursor);
      setPostsHasMore(postPage.hasMore);
      setEvents(eventList);
    } catch (err) {
      const status = (err as { status?: number })?.status;
      if (status === 404) {
        setNotFound(true);
        setCommunity(null);
      } else {
        setError(extractCommunityErrorMessage(err, "Failed to load community."));
      }
    } finally {
      setLoading(false);
    }
  }, [slug, eventStatusFilter]);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      setLoading(true);
      setError(null);
      setNotFound(false);
      try {
        const detail = await getCommunityByIdOrSlug(slug);
        if (cancelled) return;
        setCommunity(detail);
        const target = detail.slug || detail.id;

        const [memberList, postPage, eventList] = await Promise.all([
          listCommunityMembers(target, { limit: 100 }).catch(
            () => [] as ApiCommunityMember[],
          ),
          listCommunityPosts(target, { limit: 20 }).catch(() => ({
            items: [] as ApiCommunityPost[],
            nextCursor: null,
            hasMore: false,
          })),
          listCommunityEvents(target, { limit: 50 }).catch(
            () => [] as ApiCommunityEvent[],
          ),
        ]);
        if (cancelled) return;
        setMembers(memberList);
        setPosts(postPage.items);
        setPostsNextCursor(postPage.nextCursor);
        setPostsHasMore(postPage.hasMore);
        setEvents(eventList);
      } catch (err) {
        if (cancelled) return;
        const status = (err as { status?: number })?.status;
        if (status === 404) {
          setNotFound(true);
          setCommunity(null);
        } else {
          setError(
            extractCommunityErrorMessage(err, "Failed to load community."),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  async function handleChangeEventFilter(next: EventStatusFilter) {
    setEventStatusFilter(next);
    if (!community) return;
    await loadEventsFor(community.slug || community.id, next);
  }

  async function loadMorePosts() {
    if (!community || loadingMorePosts || !postsHasMore || !postsNextCursor) {
      return;
    }
    setLoadingMorePosts(true);
    try {
      const page = await listCommunityPosts(community.slug || community.id, {
        limit: 20,
        cursor: postsNextCursor,
      });
      setPosts((prev) => {
        const existing = new Set(prev.map((p) => p.id));
        return [...prev, ...page.items.filter((p) => !existing.has(p.id))];
      });
      setPostsNextCursor(page.nextCursor);
      setPostsHasMore(page.hasMore);
    } catch {
      // Keep already loaded posts intact; user can retry Load more.
    } finally {
      setLoadingMorePosts(false);
    }
  }

  async function handleJoin() {
    if (!community || membershipLoading) return;
    setMembershipLoading(true);
    setMembershipError(null);
    try {
      await joinCommunity(community.slug || community.id);
      markCommunityJoined(community);
      setCommunity((prev) =>
        prev
          ? withMembershipFlag(
              { ...prev, member_count: (prev.member_count ?? 0) + 1 },
              "MEMBER",
            )
          : prev,
      );
      notifyCommunityMembershipChanged();
      const fresh = await listCommunityMembers(community.slug || community.id, {
        limit: 100,
      }).catch(() => null);
      if (fresh) setMembers(fresh);
    } catch (err) {
      const status = (err as { status?: number })?.status;
      const body = (err as { data?: unknown })?.data as
        | { error?: { code?: string } }
        | undefined;
      if (status === 409 || body?.error?.code === "RESOURCE_CONFLICT") {
        markCommunityJoined(community);
        setCommunity((prev) =>
          prev ? withMembershipFlag(prev, "MEMBER") : prev,
        );
        notifyCommunityMembershipChanged();
      } else {
        setMembershipError(
          extractCommunityErrorMessage(err, "Failed to join community."),
        );
      }
    } finally {
      setMembershipLoading(false);
    }
  }

  async function handleLeave() {
    if (!community || membershipLoading) return;
    setMembershipLoading(true);
    setMembershipError(null);
    try {
      await leaveCommunity(community.slug || community.id);
      markCommunityLeft(community.slug || community.id);
      setCommunity((prev) =>
        prev
          ? {
              ...prev,
              is_member: false,
              my_role: null,
              member_count: Math.max(0, (prev.member_count ?? 1) - 1),
            }
          : prev,
      );
      notifyCommunityMembershipChanged();
      const fresh = await listCommunityMembers(community.slug || community.id, {
        limit: 100,
      }).catch(() => null);
      if (fresh) setMembers(fresh);
    } catch (err) {
      setMembershipError(
        extractCommunityErrorMessage(err, "Failed to leave community."),
      );
    } finally {
      setMembershipLoading(false);
    }
  }

  function handlePostCreated(created: ApiCommunityPost) {
    setPosts((prev) =>
      prev.some((p) => p.id === created.id) ? prev : [created, ...prev],
    );
    setCommunity((prev) =>
      prev
        ? { ...prev, post_count: (prev.post_count ?? posts.length) + 1 }
        : prev,
    );
  }

  function handlePostUpdated(updated: ApiPost | ApiCommunityPost) {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === updated.id ? ({ ...p, ...updated } as ApiCommunityPost) : p,
      ),
    );
  }

  function handlePostDeleted(postId: string) {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    setCommunity((prev) =>
      prev
        ? {
            ...prev,
            post_count: Math.max(0, (prev.post_count ?? posts.length) - 1),
          }
        : prev,
    );
  }

  function handleEventCreated(created: ApiCommunityEvent) {
    setEvents((prev) =>
      prev.some((ev) => ev.id === created.id) ? prev : [created, ...prev],
    );
    setCommunity((prev) =>
      prev
        ? { ...prev, event_count: (prev.event_count ?? events.length) + 1 }
        : prev,
    );
  }

  return {
    currentUserId,
    community,
    members,
    posts,
    postsHasMore,
    loadingMorePosts,
    loadMorePosts,
    events,
    eventsLoading,
    eventsError,
    eventStatusFilter,
    handleChangeEventFilter,
    reloadEvents: () =>
      community
        ? loadEventsFor(community.slug || community.id, eventStatusFilter)
        : Promise.resolve(),
    loading,
    notFound,
    error,
    tab,
    setTab,
    membershipLoading,
    membershipError,
    handleJoin,
    handleLeave,
    handlePostCreated,
    handlePostUpdated,
    handlePostDeleted,
    handleEventCreated,
    reload: load,
  };
}
