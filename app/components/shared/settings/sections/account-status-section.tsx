"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";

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

import { api, notifySessionCleared } from "@/lib/api";
import { getFishingHistory, type ApiFishingHistory } from "@/lib/api/fishing";
import {
  checkUsernameAvailability,
  deleteMyAccount,
  getMyProfile,
  updateMyProfile,
  type UserProfile,
} from "@/lib/api/profile";
import { invalidateSessionCache } from "@/lib/api/session";

export function AccountStatusSection() {
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [history, setHistory] = useState<ApiFishingHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Quick Edit Profile state
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Username Availability Checker
  const [checkUsername, setCheckUsername] = useState("");
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [usernameResult, setUsernameResult] = useState<{
    username: string;
    available: boolean;
  } | null>(null);
  const [usernameCheckError, setUsernameCheckError] = useState<string | null>(
    null,
  );

  // Delete Account Dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

  const loadAccountData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [sessionRes, profileRes, historyRes] = await Promise.all([
        api.getSession().catch(() => null),
        getMyProfile(),
        getFishingHistory().catch(() => null),
      ]);
      setEmail(sessionRes?.data?.email ?? null);
      setProfile(profileRes);
      setDisplayName(profileRes.display_name ?? "");
      setBio(profileRes.bio ?? "");
      setHistory(historyRes);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load account status",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void loadAccountData();
    });
  }, [loadAccountData]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!displayName.trim() || savingProfile) {
      setProfileError("Display name is required.");
      return;
    }
    try {
      setSavingProfile(true);
      setProfileError(null);
      const updated = await updateMyProfile({
        display_name: displayName.trim(),
        bio: bio.trim(),
        avatar_media_id: profile?.avatar_media_id ?? null,
      });
      setProfile(updated);
      showToast("Profile updated");
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Failed to update profile",
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleCheckUsername(e: React.FormEvent) {
    e.preventDefault();
    const clean = checkUsername.trim().replace(/^@/, "");
    if (!clean || checkingUsername) return;
    try {
      setCheckingUsername(true);
      setUsernameCheckError(null);
      const res = await checkUsernameAvailability(clean);
      setUsernameResult(res);
    } catch (err) {
      setUsernameCheckError(
        err instanceof Error ? err.message : "Could not check username",
      );
    } finally {
      setCheckingUsername(false);
    }
  }

  async function handleDeleteAccount() {
    if (deletingAccount) return;
    try {
      setDeletingAccount(true);
      setDeleteError(null);
      await deleteMyAccount();
      api.setSessionToken(null);
      invalidateSessionCache();
      notifySessionCleared();
      setDeleteDialogOpen(false);
      router.replace("/login");
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete account",
      );
    } finally {
      setDeletingAccount(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-2xl border border-border bg-muted" />
        <div className="h-44 animate-pulse rounded-2xl border border-border bg-muted" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-5 text-sm text-destructive">
        <p className="font-semibold">Unable to load account details</p>
        <p className="mt-1 text-xs">{error}</p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void loadAccountData()}
          className="mt-3 gap-1.5"
        >
          <RefreshCw size={13} />
          Try again
        </Button>
      </div>
    );
  }

  const canConfirmDelete =
    deleteConfirmText.trim() === "DELETE" ||
    deleteConfirmText.trim() === profile.username;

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

      {/* VERIFIED ACCOUNT OVERVIEW */}
      <div className="rounded-2xl border border-border bg-card-section p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ShieldCheck size={24} />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-card px-2.5 py-0.5 text-xs font-semibold text-icon">
                <CheckCircle2 size={13} />
                Active Session
              </div>
              <h2 className="mt-2 text-lg font-bold text-foreground">
                {profile.display_name} (@{profile.username})
              </h2>
              {email && (
                <p className="text-xs text-muted-foreground">{email}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center sm:flex sm:gap-4">
            <div className="rounded-xl border border-border bg-card px-4 py-2">
              <p className="text-xs text-muted-foreground">Followers</p>
              <p className="text-base font-bold text-foreground">
                {profile.followers_count}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card px-4 py-2">
              <p className="text-xs text-muted-foreground">Following</p>
              <p className="text-base font-bold text-foreground">
                {profile.following_count}
              </p>
            </div>
            {history && (
              <div className="col-span-2 rounded-xl border border-border bg-card px-4 py-2 sm:col-span-1">
                <p className="text-xs text-muted-foreground">Logged Catches</p>
                <p className="text-base font-bold text-foreground">
                  {history.total_catches}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* QUICK PROFILE UPDATE (PATCH /users/me) */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <h3 className="text-sm font-bold text-foreground">
          Profile Information
        </h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Updates are saved directly via PATCH /api/v1/users/me.
        </p>

        <form onSubmit={handleSaveProfile} className="mt-4 space-y-3">
          <div className="space-y-1">
            <Label htmlFor="settings-display-name">Display name</Label>
            <Input
              id="settings-display-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="h-10 rounded-xl border-border bg-background"
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="settings-bio">Bio</Label>
            <Textarea
              id="settings-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell fellow anglers what you fish for..."
              className="rounded-xl border-border bg-background"
            />
          </div>

          {profileError && (
            <p className="text-xs font-medium text-destructive">
              {profileError}
            </p>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={savingProfile}
              className="min-h-10 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              {savingProfile ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                "Save profile"
              )}
            </Button>
          </div>
        </form>
      </div>

      {/* USERNAME AVAILABILITY CHECK (GET /users/check-username) */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <h3 className="text-sm font-bold text-foreground">
          Username Availability Check
        </h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Check if a handle is available on Fishman.
        </p>

        <form onSubmit={handleCheckUsername} className="mt-3 flex gap-2">
          <Input
            value={checkUsername}
            onChange={(e) => setCheckUsername(e.target.value)}
            placeholder="striker_bob"
            aria-label="Check username availability"
            className="h-10 rounded-xl border-border bg-background text-sm"
          />
          <Button
            type="submit"
            variant="outline"
            disabled={checkingUsername || !checkUsername.trim()}
            className="min-h-10 shrink-0 rounded-xl"
          >
            {checkingUsername ? "Checking..." : "Check"}
          </Button>
        </form>

        {usernameResult && (
          <p
            className={`mt-2 text-xs font-semibold ${
              usernameResult.available ? "text-icon" : "text-destructive"
            }`}
          >
            @{usernameResult.username} is{" "}
            {usernameResult.available ? "available" : "already taken"}.
          </p>
        )}
        {usernameCheckError && (
          <p className="mt-2 text-xs font-medium text-destructive">
            {usernameCheckError}
          </p>
        )}
      </div>

      {/* DANGER ZONE: DELETE ACCOUNT (DELETE /users/me) */}
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-destructive">
              <AlertTriangle size={16} />
              Delete Account
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Permanently deletes your authentication sessions and anonymizes
              your profile. This action cannot be undone.
            </p>
          </div>
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              setDeleteConfirmText("");
              setDeleteError(null);
              setDeleteDialogOpen(true);
            }}
            className="min-h-10 shrink-0 gap-1.5 rounded-full px-4 text-xs font-semibold"
          >
            <Trash2 size={14} />
            Delete account
          </Button>
        </div>
      </div>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive">
              Delete Fishman account?
            </DialogTitle>
            <DialogDescription>
              Type <strong>DELETE</strong> or your username{" "}
              <strong>{profile.username}</strong> to permanently delete your
              account.
            </DialogDescription>
          </DialogHeader>

          <Input
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder="Type DELETE to confirm"
            aria-label="Confirm account deletion"
          />

          {deleteError && (
            <p className="text-xs font-medium text-destructive">{deleteError}</p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deletingAccount}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={!canConfirmDelete || deletingAccount}
              onClick={() => void handleDeleteAccount()}
            >
              {deletingAccount ? "Deleting..." : "Permanently delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
