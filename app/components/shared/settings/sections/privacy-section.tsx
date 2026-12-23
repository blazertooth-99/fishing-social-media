"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  ChevronRight,
  Globe,
  HeartOff,
  Loader2,
  LockKeyhole,
  MapPin,
  RefreshCw,
  UserPlus,
  UserX,
} from "lucide-react";

import { SettingsToggle } from "../components/settings-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

import { getAvatarUrl } from "@/lib/api/media";
import {
  blockUser,
  extractSocialErrorMessage,
  listBlockedUsers,
  unblockUser,
  type ApiFollowUser,
} from "@/lib/api/social";
import { updatePreferences, usePreferences } from "@/lib/preferences";

export function PrivacySection() {
  const {
    defaultPostPrivacy,
    defaultLocationPrivacy,
    hideLikeCounts,
  } = usePreferences();

  // Blocked users from GET /api/v1/users/blocks
  const [isBlockedModalOpen, setIsBlockedModalOpen] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState<ApiFollowUser[]>([]);
  const [blockedLoading, setBlockedLoading] = useState(true);
  const [blockedError, setBlockedError] = useState<string | null>(null);
  const [blockUsernameInput, setBlockUsernameInput] = useState("");
  const [blockingPending, setBlockingPending] = useState(false);
  const [unblockingUsername, setUnblockingUsername] = useState<string | null>(
    null,
  );
  const [blockActionError, setBlockActionError] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = React.useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const loadBlocked = useCallback(async () => {
    try {
      setBlockedLoading(true);
      setBlockedError(null);
      const list = await listBlockedUsers({ limit: 50 });
      setBlockedUsers(list);
    } catch (err) {
      setBlockedError(
        extractSocialErrorMessage(err, "Failed to load blocked users"),
      );
    } finally {
      setBlockedLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void loadBlocked();
    });
  }, [loadBlocked]);

  async function handleBlockUser(e: React.FormEvent) {
    e.preventDefault();
    const target = blockUsernameInput.trim().replace(/^@/, "");
    if (!target || blockingPending) return;
    try {
      setBlockingPending(true);
      setBlockActionError(null);
      await blockUser(target);
      setBlockUsernameInput("");
      await loadBlocked();
      showToast(`Blocked @${target}`);
    } catch (err) {
      setBlockActionError(
        extractSocialErrorMessage(err, "Could not block user"),
      );
    } finally {
      setBlockingPending(false);
    }
  }

  async function handleUnblock(username: string) {
    if (unblockingUsername) return;
    try {
      setUnblockingUsername(username);
      setBlockActionError(null);
      await unblockUser(username);
      setBlockedUsers((prev) => prev.filter((u) => u.username !== username));
      showToast(`Unblocked @${username}`);
    } catch (err) {
      setBlockActionError(
        extractSocialErrorMessage(err, "Could not unblock user"),
      );
    } finally {
      setUnblockingUsername(null);
    }
  }

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl border border-border bg-primary px-4 py-3 text-sm text-primary-foreground shadow-lg"
        >
          <Check size={16} className="text-[#9EEAFF]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* DEFAULT POST & LOCATION PRIVACY */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card divide-y divide-border">
        <div className="p-5">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card-section text-icon">
              <Globe size={19} strokeWidth={1.8} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">
                Default Post Privacy
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Applied automatically when you open the post composer.
              </p>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(
                  [
                    { id: "PUBLIC", label: "Public" },
                    { id: "FOLLOWERS_ONLY", label: "Followers only" },
                    { id: "PRIVATE", label: "Private" },
                  ] as const
                ).map((opt) => {
                  const active = defaultPostPrivacy === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        updatePreferences({ defaultPostPrivacy: opt.id });
                        showToast(`Default post privacy: ${opt.label}`);
                      }}
                      className={`min-h-10 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-foreground hover:bg-text-hover"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card-section text-icon">
              <MapPin size={19} strokeWidth={1.8} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">
                Default Catch Location Privacy
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Protect secret fishing spots. Approximate shifts coordinates to
                a 2 km grid.
              </p>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(
                  [
                    { id: "APPROXIMATE", label: "Approximate (2 km)" },
                    { id: "EXACT", label: "Exact GPS" },
                    { id: "PRIVATE", label: "Private" },
                  ] as const
                ).map((opt) => {
                  const active = defaultLocationPrivacy === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        updatePreferences({ defaultLocationPrivacy: opt.id });
                        showToast(`Default location privacy: ${opt.label}`);
                      }}
                      className={`min-h-10 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-foreground hover:bg-text-hover"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* BLOCKED PROFILES */}
        <button
          type="button"
          onClick={() => setIsBlockedModalOpen(true)}
          className="flex min-h-14 w-full items-center justify-between p-5 text-left transition-colors hover:bg-text-hover"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <UserX size={19} strokeWidth={1.8} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Blocked Accounts
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {blockedLoading
                  ? "Loading blocked list..."
                  : blockedUsers.length > 0
                    ? `${blockedUsers.length} account${blockedUsers.length === 1 ? "" : "s"} blocked`
                    : "No blocked accounts"}
              </p>
            </div>
          </div>
          <ChevronRight size={18} className="text-muted-foreground" />
        </button>
      </div>

      {/* FEED DISPLAY */}
      <h3 className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Feed &amp; Interactions
      </h3>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card-section text-icon">
              <HeartOff size={19} strokeWidth={1.8} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Hide Like Counts
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Hide numerical like counts on feed posts while keeping like
                actions active.
              </p>
            </div>
          </div>
          <SettingsToggle
            checked={hideLikeCounts}
            onCheckedChange={(val) => {
              updatePreferences({ hideLikeCounts: val });
              showToast(val ? "Like counts hidden" : "Like counts visible");
            }}
            ariaLabel="Toggle hide like counts"
          />
        </div>
      </div>

      {/* BLOCKED ACCOUNTS DIALOG */}
      <Dialog open={isBlockedModalOpen} onOpenChange={setIsBlockedModalOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LockKeyhole size={18} className="text-destructive" />
              Blocked Accounts
            </DialogTitle>
            <DialogDescription>
              Blocked users cannot view your profile or interact with your
              posts.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleBlockUser} className="flex gap-2">
            <Input
              value={blockUsernameInput}
              onChange={(e) => setBlockUsernameInput(e.target.value)}
              placeholder="Username to block (e.g. spam_angler)"
              aria-label="Username to block"
              className="h-10 rounded-xl border-border bg-background text-sm"
            />
            <Button
              type="submit"
              disabled={blockingPending || !blockUsernameInput.trim()}
              className="min-h-10 shrink-0 gap-1.5 rounded-xl bg-primary text-xs text-primary-foreground hover:bg-primary-hover"
            >
              {blockingPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <UserPlus size={14} />
              )}
              Block
            </Button>
          </form>

          {blockActionError && (
            <p className="text-xs font-medium text-destructive">
              {blockActionError}
            </p>
          )}

          <div className="max-h-64 space-y-2 overflow-y-auto">
            {blockedLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-14 animate-pulse rounded-xl bg-muted"
                  />
                ))}
              </div>
            ) : blockedError ? (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                <p>{blockedError}</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void loadBlocked()}
                  className="mt-2 gap-1.5"
                >
                  <RefreshCw size={12} />
                  Retry
                </Button>
              </div>
            ) : blockedUsers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                You have not blocked any accounts.
              </div>
            ) : (
              blockedUsers.map((u) => {
                const avatar = getAvatarUrl(u.avatar_media_id);
                return (
                  <div
                    key={u.user_id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar className="h-9 w-9 shrink-0">
                        {avatar && (
                          <AvatarImage src={avatar} alt={u.display_name} />
                        )}
                        <AvatarFallback className="bg-card-section text-xs font-bold text-primary">
                          {(u.display_name || u.username)
                            .slice(0, 2)
                            .toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-foreground">
                          {u.display_name}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          @{u.username}
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={unblockingUsername === u.username}
                      onClick={() => void handleUnblock(u.username)}
                      className="min-h-9 shrink-0 rounded-full border-destructive/30 text-xs font-semibold text-destructive hover:bg-destructive/10"
                    >
                      {unblockingUsername === u.username
                        ? "Unblocking..."
                        : "Unblock"}
                    </Button>
                  </div>
                );
              })
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsBlockedModalOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
