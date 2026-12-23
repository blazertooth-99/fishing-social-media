"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  Award,
  CalendarDays,
  Fish,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Scale,
  Trash2,
  UserPlus,
  Wrench,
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
  addGearItem,
  addTripMember,
  createTrip,
  deleteCatch,
  deleteGearItem,
  deleteTrip,
  getFishingHistory,
  getTripDetail,
  listFishSpecies,
  listMyCatches,
  listMyGear,
  recordCatch,
  removeTripMember,
  updateCatch,
  updateGearItem,
  type ApiCatch,
  type ApiFishSpecies,
  type ApiFishingHistory,
  type ApiGearItem,
  type ApiTripDetail,
  type GearType,
  type TripPrivacy,
} from "@/lib/api/fishing";
import { extractApiErrorMessage } from "@/lib/api/posts";
import { resolveMediaId, uploadMedia, getAvatarUrl } from "@/lib/api/media";
import {
  formatCatchLength,
  formatCatchWeight,
  usePreferences,
} from "@/lib/preferences";

export type LogbookTab = "catches" | "gear" | "stats";

interface FishingLogbookTabsProps {
  activeTab: LogbookTab;
  onNotify?: (message: string) => void;
}

const GEAR_TYPES: GearType[] = [
  "ROD",
  "REEL",
  "LINE",
  "LURE",
  "HOOK",
  "TACKLE_BOX",
  "OTHER",
];

export function FishingLogbookTabs({
  activeTab,
  onNotify,
}: FishingLogbookTabsProps) {
  const { unitSystem } = usePreferences();

  // Catches
  const [catches, setCatches] = useState<ApiCatch[]>([]);
  const [catchesLoading, setCatchesLoading] = useState(false);
  const [catchesError, setCatchesError] = useState<string | null>(null);
  const [catchesCursor, setCatchesCursor] = useState<string | null>(null);
  const [catchesHasMore, setCatchesHasMore] = useState(false);
  const [catchesLoaded, setCatchesLoaded] = useState(false);

  // Species & Gear
  const [speciesList, setSpeciesList] = useState<ApiFishSpecies[]>([]);
  const [gearList, setGearList] = useState<ApiGearItem[]>([]);
  const [gearLoading, setGearLoading] = useState(false);
  const [gearError, setGearError] = useState<string | null>(null);
  const [gearLoaded, setGearLoaded] = useState(false);

  // History / Stats
  const [history, setHistory] = useState<ApiFishingHistory | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  // Catch Modal
  const [catchDialogOpen, setCatchDialogOpen] = useState(false);
  const [editingCatch, setEditingCatch] = useState<ApiCatch | null>(null);
  const [catchSpeciesId, setCatchSpeciesId] = useState("");
  const [catchGearId, setCatchGearId] = useState("");
  const [catchWeight, setCatchWeight] = useState("");
  const [catchLength, setCatchLength] = useState("");
  const [catchBait, setCatchBait] = useState("");
  const [catchNotes, setCatchNotes] = useState("");
  const [catchPhoto, setCatchPhoto] = useState<File | null>(null);
  const [savingCatch, setSavingCatch] = useState(false);
  const [catchFormError, setCatchFormError] = useState<string | null>(null);

  // Gear Modal
  const [gearDialogOpen, setGearDialogOpen] = useState(false);
  const [editingGear, setEditingGear] = useState<ApiGearItem | null>(null);
  const [gearType, setGearType] = useState<GearType>("REEL");
  const [gearBrand, setGearBrand] = useState("");
  const [gearModel, setGearModel] = useState("");
  const [gearSpecKey, setGearSpecKey] = useState("");
  const [gearSpecValue, setGearSpecValue] = useState("");
  const [gearUrl, setGearUrl] = useState("");
  const [savingGear, setSavingGear] = useState(false);
  const [gearFormError, setGearFormError] = useState<string | null>(null);

  // Trips state (stored locally by IDs created in session + lookup by ID)
  const [trips, setTrips] = useState<ApiTripDetail[]>([]);
  const [tripDialogOpen, setTripDialogOpen] = useState(false);
  const [tripTitle, setTripTitle] = useState("");
  const [tripWeatherNotes, setTripWeatherNotes] = useState("");
  const [tripWaterTemp, setTripWaterTemp] = useState("");
  const [tripPrivacy, setTripPrivacy] = useState<TripPrivacy>("PUBLIC");
  const [savingTrip, setSavingTrip] = useState(false);
  const [tripFormError, setTripFormError] = useState<string | null>(null);
  const [tripLookupId, setTripLookupId] = useState("");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [newMemberIdByTrip, setNewMemberIdByTrip] = useState<
    Record<string, string>
  >({});

  const loadCatches = useCallback(
    async (cursor?: string | null, append = false) => {
      try {
        setCatchesLoading(true);
        setCatchesError(null);
        const res = await listMyCatches({ limit: 20, cursor });
        setCatches((prev) => (append ? [...prev, ...res.items] : res.items));
        setCatchesCursor(res.pagination?.next_cursor ?? null);
        setCatchesHasMore(
          res.pagination?.has_more === true &&
            Boolean(res.pagination?.next_cursor),
        );
        setCatchesLoaded(true);
      } catch (err) {
        setCatchesError(extractApiErrorMessage(err, "Failed to load catches"));
      } finally {
        setCatchesLoading(false);
      }
    },
    [],
  );

  const loadGear = useCallback(async () => {
    try {
      setGearLoading(true);
      setGearError(null);
      const items = await listMyGear();
      setGearList(items);
      setGearLoaded(true);
    } catch (err) {
      setGearError(extractApiErrorMessage(err, "Failed to load gear library"));
    } finally {
      setGearLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      setHistoryLoading(true);
      setHistoryError(null);
      const data = await getFishingHistory();
      setHistory(data);
      setHistoryLoaded(true);
    } catch (err) {
      setHistoryError(
        extractApiErrorMessage(err, "Failed to load fishing statistics"),
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      if (activeTab === "catches") {
        if (!catchesLoaded) void loadCatches(null, false);
        if (speciesList.length === 0) {
          void listFishSpecies().then(setSpeciesList).catch(() => {});
        }
        if (!gearLoaded) void loadGear();
      } else if (activeTab === "gear") {
        if (!gearLoaded) void loadGear();
      } else if (activeTab === "stats") {
        if (!historyLoaded) void loadHistory();
      }
    });
  }, [
    activeTab,
    catchesLoaded,
    gearLoaded,
    historyLoaded,
    speciesList.length,
    loadCatches,
    loadGear,
    loadHistory,
  ]);

  function openNewCatchDialog() {
    setEditingCatch(null);
    setCatchSpeciesId("");
    setCatchGearId("");
    setCatchWeight("");
    setCatchLength("");
    setCatchBait("");
    setCatchNotes("");
    setCatchPhoto(null);
    setCatchFormError(null);
    setCatchDialogOpen(true);
  }

  function openEditCatchDialog(item: ApiCatch) {
    setEditingCatch(item);
    setCatchSpeciesId(item.species_id ?? "");
    setCatchGearId(item.gear_id ?? "");
    setCatchWeight(item.weight_kg != null ? String(item.weight_kg) : "");
    setCatchLength(item.length_cm != null ? String(item.length_cm) : "");
    setCatchBait(item.bait_or_lure ?? "");
    setCatchNotes(item.notes ?? "");
    setCatchPhoto(null);
    setCatchFormError(null);
    setCatchDialogOpen(true);
  }

  async function handleSaveCatch(e: React.FormEvent) {
    e.preventDefault();
    if (savingCatch) return;
    try {
      setSavingCatch(true);
      setCatchFormError(null);

      let mediaId = editingCatch?.media_id ?? undefined;
      if (catchPhoto) {
        const uploaded = await uploadMedia(catchPhoto);
        mediaId = resolveMediaId(uploaded) ?? undefined;
      }

      const parsedWeight = catchWeight.trim() ? Number(catchWeight) : undefined;
      const parsedLength = catchLength.trim() ? Number(catchLength) : undefined;
      if (
        (parsedWeight !== undefined &&
          (!Number.isFinite(parsedWeight) || parsedWeight <= 0)) ||
        (parsedLength !== undefined &&
          (!Number.isFinite(parsedLength) || parsedLength <= 0))
      ) {
        setCatchFormError("Weight and length must be positive numbers.");
        return;
      }

      const payload = {
        ...(catchSpeciesId ? { species_id: catchSpeciesId } : {}),
        ...(catchGearId ? { gear_id: catchGearId } : {}),
        ...(mediaId ? { media_id: mediaId } : {}),
        ...(parsedWeight !== undefined ? { weight_kg: parsedWeight } : {}),
        ...(parsedLength !== undefined ? { length_cm: parsedLength } : {}),
        ...(catchBait.trim() ? { bait_or_lure: catchBait.trim() } : {}),
        ...(catchNotes.trim() ? { notes: catchNotes.trim() } : {}),
        caught_at: editingCatch?.caught_at ?? new Date().toISOString(),
      };

      if (editingCatch) {
        const updated = await updateCatch(editingCatch.id, payload);
        setCatches((prev) =>
          prev.map((c) => (c.id === updated.id ? updated : c)),
        );
        onNotify?.("Catch updated");
      } else {
        const created = await recordCatch(payload);
        setCatches((prev) => [created, ...prev]);
        setHistoryLoaded(false);
        onNotify?.("Catch recorded");
      }
      setCatchDialogOpen(false);
    } catch (err) {
      setCatchFormError(extractApiErrorMessage(err, "Failed to save catch"));
    } finally {
      setSavingCatch(false);
    }
  }

  async function handleDeleteCatch(id: string) {
    try {
      await deleteCatch(id);
      setCatches((prev) => prev.filter((c) => c.id !== id));
      setHistoryLoaded(false);
      onNotify?.("Catch deleted");
    } catch (err) {
      setCatchesError(extractApiErrorMessage(err, "Failed to delete catch"));
    }
  }

  function openNewGearDialog() {
    setEditingGear(null);
    setGearType("REEL");
    setGearBrand("");
    setGearModel("");
    setGearSpecKey("");
    setGearSpecValue("");
    setGearUrl("");
    setGearFormError(null);
    setGearDialogOpen(true);
  }

  function openEditGearDialog(item: ApiGearItem) {
    setEditingGear(item);
    setGearType(item.gear_type);
    setGearBrand(item.brand);
    setGearModel(item.model_name);
    const firstSpec = item.specifications
      ? Object.entries(item.specifications)[0]
      : undefined;
    setGearSpecKey(firstSpec ? firstSpec[0] : "");
    setGearSpecValue(firstSpec ? String(firstSpec[1]) : "");
    setGearUrl(item.external_product_url ?? "");
    setGearFormError(null);
    setGearDialogOpen(true);
  }

  async function handleSaveGear(e: React.FormEvent) {
    e.preventDefault();
    if (savingGear) return;
    if (!gearBrand.trim() || !gearModel.trim()) {
      setGearFormError("Brand and model name are required.");
      return;
    }
    try {
      setSavingGear(true);
      setGearFormError(null);
      const specs =
        gearSpecKey.trim() && gearSpecValue.trim()
          ? { [gearSpecKey.trim()]: gearSpecValue.trim() }
          : undefined;

      const payload = {
        gear_type: gearType,
        brand: gearBrand.trim(),
        model_name: gearModel.trim(),
        ...(specs ? { specifications: specs } : {}),
        ...(gearUrl.trim() ? { external_product_url: gearUrl.trim() } : {}),
      };

      if (editingGear) {
        const updated = await updateGearItem(editingGear.id, payload);
        setGearList((prev) =>
          prev.map((g) => (g.id === updated.id ? updated : g)),
        );
        onNotify?.("Gear updated");
      } else {
        const created = await addGearItem(payload);
        setGearList((prev) => [created, ...prev]);
        onNotify?.("Gear added to tackle box");
      }
      setGearDialogOpen(false);
    } catch (err) {
      setGearFormError(extractApiErrorMessage(err, "Failed to save gear"));
    } finally {
      setSavingGear(false);
    }
  }

  async function handleDeleteGear(id: string) {
    try {
      await deleteGearItem(id);
      setGearList((prev) => prev.filter((g) => g.id !== id));
      onNotify?.("Gear deleted");
    } catch (err) {
      setGearError(extractApiErrorMessage(err, "Failed to delete gear"));
    }
  }

  async function handleCreateTrip(e: React.FormEvent) {
    e.preventDefault();
    if (savingTrip) return;
    if (!tripTitle.trim()) {
      setTripFormError("Trip title is required.");
      return;
    }
    try {
      setSavingTrip(true);
      setTripFormError(null);
      const tempNum = tripWaterTemp.trim() ? Number(tripWaterTemp) : undefined;
      const created = await createTrip({
        title: tripTitle.trim(),
        started_at: new Date().toISOString(),
        privacy: tripPrivacy,
        ...(tripWeatherNotes.trim()
          ? { weather_notes: tripWeatherNotes.trim() }
          : {}),
        ...(tempNum !== undefined && Number.isFinite(tempNum)
          ? { water_temp_c: tempNum }
          : {}),
      });
      setTrips((prev) => [created, ...prev]);
      setHistoryLoaded(false);
      setTripTitle("");
      setTripWeatherNotes("");
      setTripWaterTemp("");
      setTripDialogOpen(false);
      onNotify?.("Fishing trip created");
    } catch (err) {
      setTripFormError(extractApiErrorMessage(err, "Failed to create trip"));
    } finally {
      setSavingTrip(false);
    }
  }

  async function handleLookupTrip(e: React.FormEvent) {
    e.preventDefault();
    const id = tripLookupId.trim();
    if (!id) return;
    try {
      setLookupError(null);
      const detail = await getTripDetail(id);
      setTrips((prev) =>
        prev.some((t) => t.id === detail.id)
          ? prev.map((t) => (t.id === detail.id ? detail : t))
          : [detail, ...prev],
      );
      setTripLookupId("");
    } catch (err) {
      setLookupError(extractApiErrorMessage(err, "Trip not found"));
    }
  }

  async function handleDeleteTrip(id: string) {
    try {
      await deleteTrip(id);
      setTrips((prev) => prev.filter((t) => t.id !== id));
      setHistoryLoaded(false);
      onNotify?.("Trip deleted");
    } catch (err) {
      setLookupError(extractApiErrorMessage(err, "Failed to delete trip"));
    }
  }

  async function handleAddTripMember(tripId: string) {
    const userId = (newMemberIdByTrip[tripId] ?? "").trim();
    if (!userId) return;
    try {
      const added = await addTripMember(tripId, userId);
      setTrips((prev) =>
        prev.map((t) =>
          t.id === tripId
            ? { ...t, members: [...(t.members ?? []), added] }
            : t,
        ),
      );
      setNewMemberIdByTrip((prev) => ({ ...prev, [tripId]: "" }));
      onNotify?.("Trip member added");
    } catch (err) {
      setLookupError(extractApiErrorMessage(err, "Failed to add member"));
    }
  }

  async function handleRemoveTripMember(tripId: string, userId: string) {
    try {
      await removeTripMember(tripId, userId);
      setTrips((prev) =>
        prev.map((t) =>
          t.id === tripId
            ? {
                ...t,
                members: (t.members ?? []).filter((m) => m.user_id !== userId),
              }
            : t,
        ),
      );
      onNotify?.("Trip member removed");
    } catch (err) {
      setLookupError(extractApiErrorMessage(err, "Failed to remove member"));
    }
  }

  return (
    <div className="space-y-4">
      {activeTab === "catches" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Catch Logbook
              </h2>
              <p className="text-xs text-muted-foreground">
                Record biological catches with species, weight, length, and
                tackle
              </p>
            </div>

            <Button
              type="button"
              size="sm"
              onClick={openNewCatchDialog}
              className="min-h-10 gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              <Plus size={14} />
              Record catch
            </Button>
          </div>

          {catchesLoading && catches.length === 0 ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-24 animate-pulse rounded-2xl border border-border bg-muted"
                />
              ))}
            </div>
          ) : catchesError ? (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive">
              <p>{catchesError}</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void loadCatches(null, false)}
                className="mt-2 gap-1.5"
              >
                <RefreshCw size={13} />
                Retry
              </Button>
            </div>
          ) : catches.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
              <Fish size={26} className="mx-auto text-muted-foreground" />
              <p className="mt-2 text-sm font-semibold text-foreground">
                No catches logged yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Record your first fish catch to build your personal logbook.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {catches.map((item) => {
                const thumbUrl = getAvatarUrl(item.media_id ?? null);
                return (
                  <article
                    key={item.id}
                    className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      {thumbUrl ? (
                        <Image
                          src={thumbUrl}
                          alt={item.species_common_name || "Catch"}
                          width={56}
                          height={56}
                          unoptimized
                          className="h-14 w-14 shrink-0 rounded-xl border border-border object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-card-section text-icon">
                          <Fish size={22} />
                        </div>
                      )}

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-bold text-foreground">
                            {item.species_common_name || "Logged Catch"}
                          </p>
                          {item.bait_or_lure && (
                            <Badge
                              variant="secondary"
                              className="rounded-full bg-card-section text-[11px] text-primary"
                            >
                              {item.bait_or_lure}
                            </Badge>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Scale size={12} />
                            {formatCatchWeight(item.weight_kg, unitSystem)}
                          </span>
                          <span>
                            {formatCatchLength(item.length_cm, unitSystem)}
                          </span>
                          {item.gear_name && <span>{item.gear_name}</span>}
                        </div>

                        {item.notes && (
                          <p className="line-clamp-2 text-xs text-muted-foreground">
                            {item.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditCatchDialog(item)}
                        aria-label="Edit catch"
                        className="h-10 w-10 rounded-full text-muted-foreground hover:bg-text-hover hover:text-foreground"
                      >
                        <Pencil size={15} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => void handleDeleteCatch(item.id)}
                        aria-label="Delete catch"
                        className="h-10 w-10 rounded-full text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 size={15} />
                      </Button>
                    </div>
                  </article>
                );
              })}

              {catchesHasMore && (
                <div className="text-center">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={catchesLoading}
                    onClick={() => void loadCatches(catchesCursor, true)}
                    className="rounded-full"
                  >
                    {catchesLoading ? "Loading..." : "Load more catches"}
                  </Button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {activeTab === "gear" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Tackle &amp; Gear Library
              </h2>
              <p className="text-xs text-muted-foreground">
                Manage your rods, reels, lines, and lures
              </p>
            </div>

            <Button
              type="button"
              size="sm"
              onClick={openNewGearDialog}
              className="min-h-10 gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              <Plus size={14} />
              Add gear
            </Button>
          </div>

          {gearLoading && gearList.length === 0 ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-20 animate-pulse rounded-2xl border border-border bg-muted"
                />
              ))}
            </div>
          ) : gearError ? (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive">
              <p>{gearError}</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void loadGear()}
                className="mt-2 gap-1.5"
              >
                <RefreshCw size={13} />
                Retry
              </Button>
            </div>
          ) : gearList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
              <Wrench size={26} className="mx-auto text-muted-foreground" />
              <p className="mt-2 text-sm font-semibold text-foreground">
                No gear added yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add your tackle setup so you can link it to catches.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {gearList.map((gear) => (
                <article
                  key={gear.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="secondary"
                        className="rounded-full bg-card-section text-[11px] font-semibold text-primary"
                      >
                        {gear.gear_type}
                      </Badge>
                      <p className="truncate text-sm font-bold text-foreground">
                        {gear.brand} {gear.model_name}
                      </p>
                    </div>

                    {gear.specifications &&
                      Object.keys(gear.specifications).length > 0 && (
                        <p className="text-xs text-muted-foreground">
                          {Object.entries(gear.specifications)
                            .map(([k, v]) => `${k}: ${String(v)}`)
                            .join(" · ")}
                        </p>
                      )}

                    {gear.external_product_url && (
                      <a
                        href={gear.external_product_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block text-xs font-medium text-link hover:underline"
                      >
                        Product link
                      </a>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditGearDialog(gear)}
                      aria-label="Edit gear"
                      className="h-10 w-10 rounded-full text-muted-foreground hover:bg-text-hover hover:text-foreground"
                    >
                      <Pencil size={15} />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => void handleDeleteGear(gear.id)}
                      aria-label="Delete gear"
                      className="h-10 w-10 rounded-full text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === "stats" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Fishing History &amp; Trips
              </h2>
              <p className="text-xs text-muted-foreground">
                Verified statistics and trip sessions
              </p>
            </div>

            <Button
              type="button"
              size="sm"
              onClick={() => {
                setTripFormError(null);
                setTripDialogOpen(true);
              }}
              className="min-h-10 gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              <CalendarDays size={14} />
              New trip
            </Button>
          </div>

          {historyLoading && !history ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-20 animate-pulse rounded-2xl border border-border bg-muted"
                />
              ))}
            </div>
          ) : historyError ? (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive">
              <p>{historyError}</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void loadHistory()}
                className="mt-2 gap-1.5"
              >
                <RefreshCw size={13} />
                Retry
              </Button>
            </div>
          ) : history ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">Total Trips</p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {history.total_trips}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">Total Catches</p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {history.total_catches}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">Species Caught</p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {history.species_count}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">Heaviest Catch</p>
                <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-foreground">
                  <Award size={16} className="text-icon" />
                  {formatCatchWeight(history.largest_catch_weight_kg, unitSystem)}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">Longest Catch</p>
                <p className="mt-1 text-lg font-bold text-foreground">
                  {formatCatchLength(history.largest_catch_length_cm, unitSystem)}
                </p>
              </div>
            </div>
          ) : null}

          {/* Trip Lookup by ID */}
          <form
            onSubmit={handleLookupTrip}
            className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 sm:flex-row"
          >
            <Input
              value={tripLookupId}
              onChange={(e) => setTripLookupId(e.target.value)}
              placeholder="Load trip by UUID..."
              aria-label="Trip UUID"
              className="h-10 rounded-xl border-border bg-background text-sm"
            />
            <Button
              type="submit"
              variant="outline"
              className="min-h-10 shrink-0 rounded-xl"
            >
              Load trip
            </Button>
          </form>

          {lookupError && (
            <p className="text-xs font-medium text-destructive">{lookupError}</p>
          )}

          {trips.length > 0 && (
            <div className="space-y-3">
              {trips.map((trip) => (
                <article
                  key={trip.id}
                  className="space-y-3 rounded-2xl border border-border bg-card p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-foreground">
                        {trip.title}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {new Date(trip.started_at).toLocaleDateString()} ·{" "}
                        {trip.privacy}
                        {trip.water_temp_c != null
                          ? ` · ${trip.water_temp_c}°C`
                          : ""}
                      </p>
                      {trip.weather_notes && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {trip.weather_notes}
                        </p>
                      )}
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => void handleDeleteTrip(trip.id)}
                      aria-label="Delete trip"
                      className="h-9 w-9 rounded-full text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>

                  {/* Trip Members */}
                  <div className="border-t border-border pt-3">
                    <p className="mb-2 text-xs font-semibold text-foreground">
                      Trip Members ({trip.members?.length ?? 0})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(trip.members ?? []).map((member) => (
                        <span
                          key={member.user_id}
                          className="inline-flex items-center gap-1.5 rounded-full bg-card-section px-3 py-1 text-xs text-primary"
                        >
                          {member.display_name ||
                            member.username ||
                            member.user_id.slice(0, 8)}
                          <button
                            type="button"
                            aria-label="Remove trip member"
                            onClick={() =>
                              void handleRemoveTripMember(
                                trip.id,
                                member.user_id,
                              )
                            }
                            className="text-destructive hover:opacity-80"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>

                    <div className="mt-2 flex gap-2">
                      <Input
                        value={newMemberIdByTrip[trip.id] ?? ""}
                        onChange={(e) =>
                          setNewMemberIdByTrip((prev) => ({
                            ...prev,
                            [trip.id]: e.target.value,
                          }))
                        }
                        placeholder="Add member by user UUID..."
                        className="h-9 rounded-xl border-border bg-background text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void handleAddTripMember(trip.id)}
                        className="h-9 shrink-0 gap-1 rounded-xl text-xs"
                      >
                        <UserPlus size={13} />
                        Add
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CATCH DIALOG */}
      <Dialog open={catchDialogOpen} onOpenChange={setCatchDialogOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingCatch ? "Edit Catch" : "Record Catch"}
            </DialogTitle>
            <DialogDescription>
              Log species, weight, length, and gear used.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveCatch} className="space-y-3">
            {speciesList.length > 0 && (
              <div className="space-y-1">
                <Label htmlFor="catch-species">Fish species</Label>
                <select
                  id="catch-species"
                  value={catchSpeciesId}
                  onChange={(e) => setCatchSpeciesId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                >
                  <option value="">Select species (optional)</option>
                  {speciesList.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.common_name}
                      {sp.scientific_name ? ` (${sp.scientific_name})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {gearList.length > 0 && (
              <div className="space-y-1">
                <Label htmlFor="catch-gear">Gear used</Label>
                <select
                  id="catch-gear"
                  value={catchGearId}
                  onChange={(e) => setCatchGearId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                >
                  <option value="">Select gear (optional)</option>
                  {gearList.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.brand} {g.model_name} ({g.gear_type})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="catch-weight">Weight (kg)</Label>
                <Input
                  id="catch-weight"
                  type="number"
                  step="0.01"
                  min="0"
                  value={catchWeight}
                  onChange={(e) => setCatchWeight(e.target.value)}
                  placeholder="2.40"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="catch-length">Length (cm)</Label>
                <Input
                  id="catch-length"
                  type="number"
                  step="0.1"
                  min="0"
                  value={catchLength}
                  onChange={(e) => setCatchLength(e.target.value)}
                  placeholder="48.5"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="catch-bait">Bait or lure</Label>
              <Input
                id="catch-bait"
                value={catchBait}
                onChange={(e) => setCatchBait(e.target.value)}
                placeholder="Topwater frog"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="catch-photo">Catch photo (optional)</Label>
              <Input
                id="catch-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setCatchPhoto(e.target.files?.[0] ?? null)}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="catch-notes">Notes</Label>
              <Textarea
                id="catch-notes"
                rows={3}
                value={catchNotes}
                onChange={(e) => setCatchNotes(e.target.value)}
                placeholder="Water conditions, strike notes..."
              />
            </div>

            {catchFormError && (
              <p className="text-xs font-medium text-destructive">
                {catchFormError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCatchDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingCatch}
                className="bg-primary text-primary-foreground hover:bg-primary-hover"
              >
                {savingCatch ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : editingCatch ? (
                  "Save changes"
                ) : (
                  "Record catch"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* GEAR DIALOG */}
      <Dialog open={gearDialogOpen} onOpenChange={setGearDialogOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingGear ? "Edit Gear" : "Add Tackle Gear"}
            </DialogTitle>
            <DialogDescription>
              Store your fishing equipment details in your personal library.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveGear} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="gear-type">Gear type</Label>
              <select
                id="gear-type"
                value={gearType}
                onChange={(e) => setGearType(e.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
              >
                {GEAR_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="gear-brand">Brand</Label>
                <Input
                  id="gear-brand"
                  value={gearBrand}
                  onChange={(e) => setGearBrand(e.target.value)}
                  placeholder="Shimano"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="gear-model">Model name</Label>
                <Input
                  id="gear-model"
                  value={gearModel}
                  onChange={(e) => setGearModel(e.target.value)}
                  placeholder="Curado DC 150HG"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="gear-spec-key">Spec key</Label>
                <Input
                  id="gear-spec-key"
                  value={gearSpecKey}
                  onChange={(e) => setGearSpecKey(e.target.value)}
                  placeholder="gear_ratio"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="gear-spec-val">Spec value</Label>
                <Input
                  id="gear-spec-val"
                  value={gearSpecValue}
                  onChange={(e) => setGearSpecValue(e.target.value)}
                  placeholder="7.4:1"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="gear-url">Product URL (optional)</Label>
              <Input
                id="gear-url"
                type="url"
                value={gearUrl}
                onChange={(e) => setGearUrl(e.target.value)}
                placeholder="https://fish.shimano.com/..."
              />
            </div>

            {gearFormError && (
              <p className="text-xs font-medium text-destructive">
                {gearFormError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setGearDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingGear}
                className="bg-primary text-primary-foreground hover:bg-primary-hover"
              >
                {savingGear ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : editingGear ? (
                  "Save gear"
                ) : (
                  "Add gear"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* TRIP DIALOG */}
      <Dialog open={tripDialogOpen} onOpenChange={setTripDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Fishing Trip</DialogTitle>
            <DialogDescription>
              Log a new trip session and invite fellow anglers.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateTrip} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="trip-title">Trip title</Label>
              <Input
                id="trip-title"
                value={tripTitle}
                onChange={(e) => setTripTitle(e.target.value)}
                placeholder="Weekend Delta Bass Run"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="trip-privacy">Privacy</Label>
                <select
                  id="trip-privacy"
                  value={tripPrivacy}
                  onChange={(e) =>
                    setTripPrivacy(e.target.value as TripPrivacy)
                  }
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                >
                  <option value="PUBLIC">PUBLIC</option>
                  <option value="FOLLOWERS_ONLY">FOLLOWERS_ONLY</option>
                  <option value="PRIVATE">PRIVATE</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="trip-temp">Water temp (°C)</Label>
                <Input
                  id="trip-temp"
                  type="number"
                  step="0.1"
                  value={tripWaterTemp}
                  onChange={(e) => setTripWaterTemp(e.target.value)}
                  placeholder="24.5"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="trip-notes">Weather notes</Label>
              <Textarea
                id="trip-notes"
                rows={3}
                value={tripWeatherNotes}
                onChange={(e) => setTripWeatherNotes(e.target.value)}
                placeholder="Clear skies, light breeze"
              />
            </div>

            {tripFormError && (
              <p className="text-xs font-medium text-destructive">
                {tripFormError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTripDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingTrip}
                className="bg-primary text-primary-foreground hover:bg-primary-hover"
              >
                {savingTrip ? "Creating..." : "Create trip"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
