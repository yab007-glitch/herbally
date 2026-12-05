"use client";

import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";

export interface GardenHerb {
  id: string;
  slug: string;
  name: string;
  scientific_name: string;
  image_url?: string | null;
  savedAt: string;
  note?: string;
}

const GARDEN_KEY = "herbally-garden";
const NOTES_KEY = "herbally-garden-notes";
// Slugs the user intentionally removed. mergeServerGarden consults this so a
// herb that still exists server-side (e.g. the DELETE sync failed, or it was
// added on another device) doesn't silently reappear on next load. Capped to
// the most recent REMOVED_TOMBSTONE_MAX entries.
const TOMBSTONE_KEY = "herbally-garden-removed";
const REMOVED_TOMBSTONE_MAX = 100;
// L20 (audit 2026-06-22): slugs confirmed present on the server (after a
// successful POST sync). mergeServerGarden uses this to make the SERVER
// authoritative for removals across devices — if a slug is synced but absent
// from the server response, another device removed it and we drop it locally
// too. Without this, the tombstone was per-device only: a removal on device A
// never propagated to device B, which kept showing the herb until manually
// removed there as well.
const SYNCED_KEY = "herbally-garden-synced";
const SYNCED_MAX = 200;

// ---------------------------------------------------------------------------
// Change notification
// ---------------------------------------------------------------------------
// Garden membership is an external store (localStorage). Components read it
// through `useSyncExternalStore(..., isInGarden, ...)` rather than a mount
// effect that calls setState: a synchronous setState inside an effect body
// triggers a cascading render and is rejected by react-hooks/set-state-in-effect.
// Subscribing also keeps every card in sync when one of them is toggled, and
// across tabs.
type GardenListener = () => void;
const gardenListeners = new Set<GardenListener>();

function emitGardenChange(): void {
  for (const listener of gardenListeners) listener();
}

/**
 * Subscribe to garden membership changes. Fires for same-tab writes (via
 * emitGardenChange) and for writes made in another tab (the `storage` event
 * only reaches the tabs that did not perform the write).
 */
export function subscribeGarden(listener: GardenListener): () => void {
  gardenListeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      gardenListeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    // key === null means the whole store was cleared.
    if (event.key === null || event.key === GARDEN_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    gardenListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getGarden(): GardenHerb[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(GARDEN_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as GardenHerb[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getRemovedSlugs(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(TOMBSTONE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as string[];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function addRemovedSlug(slug: string): void {
  if (typeof window === "undefined") return;
  try {
    const list = [...getRemovedSlugs()];
    if (!list.includes(slug)) list.push(slug);
    // Keep only the most recent entries to bound storage.
    const trimmed = list.slice(-REMOVED_TOMBSTONE_MAX);
    localStorage.setItem(TOMBSTONE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore
  }
}

function clearRemovedSlug(slug: string): void {
  if (typeof window === "undefined") return;
  try {
    const set = getRemovedSlugs();
    if (!set.has(slug)) return;
    set.delete(slug);
    localStorage.setItem(TOMBSTONE_KEY, JSON.stringify([...set]));
  } catch {
    // ignore
  }
}

function getSyncedSlugs(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(SYNCED_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as string[];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function markSynced(slug: string): void {
  if (typeof window === "undefined") return;
  try {
    const set = getSyncedSlugs();
    set.add(slug);
    // Bound storage; drop oldest beyond the cap.
    const list = [...set].slice(-SYNCED_MAX);
    localStorage.setItem(SYNCED_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

function clearSyncedSlugs(slugs: Iterable<string>): void {
  if (typeof window === "undefined") return;
  try {
    const set = getSyncedSlugs();
    let changed = false;
    for (const s of slugs) {
      if (set.has(s)) {
        set.delete(s);
        changed = true;
      }
    }
    if (changed) localStorage.setItem(SYNCED_KEY, JSON.stringify([...set]));
  } catch {
    // ignore
  }
}

export function setGarden(herbs: GardenHerb[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GARDEN_KEY, JSON.stringify(herbs));
    emitGardenChange();
  } catch {
    // Storage full or unavailable
  }
}

export function addToGarden(herb: Omit<GardenHerb, "savedAt">): GardenHerb[] {
  if (typeof window === "undefined") return [];
  const garden = getGarden();
  if (isDangerousHerb(herb.slug)) return garden;
  if (garden.some((h) => h.slug === herb.slug)) return garden;
  const updated = [{ ...herb, savedAt: new Date().toISOString() }, ...garden];
  try {
    localStorage.setItem(GARDEN_KEY, JSON.stringify(updated));
    emitGardenChange();
    // Re-adding clears any prior removal tombstone for this slug.
    clearRemovedSlug(herb.slug);
  } catch {
    // Restricted WebViews / storage quota exceeded.
  }

  // Sync to server in background
  syncHerbToServer(herb).catch(() => {
    // Silently fail — localStorage is the source of truth
  });

  return updated;
}

export function removeFromGarden(slug: string): GardenHerb[] {
  if (typeof window === "undefined") return [];
  const garden = getGarden().filter((h) => h.slug !== slug);
  try {
    localStorage.setItem(GARDEN_KEY, JSON.stringify(garden));
    emitGardenChange();
    // Record the removal so mergeServerGarden won't resurrect this slug.
    addRemovedSlug(slug);
  } catch {
    // Restricted WebViews / storage quota exceeded.
  }

  // Sync removal to server in background
  removeHerbFromServer(slug).catch(() => {
    // Silently fail
  });

  return garden;
}

// `useSyncExternalStore` calls the snapshot getter on every render and treats
// each call as a potential change, so it must be cheap and return a stable
// value. Parsing the garden JSON per call would be neither: cache the slug set
// against the raw stored string.
let cachedRaw: string | null = null;
let cachedSlugs = new Set<string>();
let cachePrimed = false;

function gardenSlugSet(): Set<string> {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(GARDEN_KEY);
  } catch {
    raw = null;
  }
  if (cachePrimed && raw === cachedRaw) return cachedSlugs;
  cachedRaw = raw;
  cachePrimed = true;
  cachedSlugs = new Set(getGarden().map((h) => h.slug));
  return cachedSlugs;
}

const EMPTY_SLUG_SET = new Set<string>();

export function getEmptyGardenSlugs(): Set<string> {
  return EMPTY_SLUG_SET;
}

export function getGardenSlugsSnapshot(): Set<string> {
  if (typeof window === "undefined") return EMPTY_SLUG_SET;
  return gardenSlugSet();
}

export function isInGarden(slug: string): boolean {
  if (typeof window === "undefined") return false;
  return gardenSlugSet().has(slug);
}

export function getGardenNote(slug: string): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (!raw) return "";
    const notes = JSON.parse(raw) as Record<string, string>;
    return notes[slug] || "";
  } catch {
    return "";
  }
}

export function setGardenNote(slug: string, note: string): void {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    const notes = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    if (!note.trim()) {
      delete notes[slug];
    } else {
      notes[slug] = note;
    }
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  } catch {
    // ignore
  }
}

// ---------------------------------------------------------------------------
// Server sync helpers — called in the background, never block the UI
// ---------------------------------------------------------------------------

/**
 * Sync a single herb addition to the server.
 * Uses the existing /api/garden POST endpoint. The server derives the guest
 * identity from the HttpOnly `herbally-guest-id` cookie (sent automatically on
 * same-origin requests) — the client never sends a guestId, which it cannot
 * read anyway (HttpOnly).
 */
async function syncHerbToServer(
  herb: Omit<GardenHerb, "savedAt">
): Promise<void> {
  try {
    const res = await fetch("/api/garden", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        herbs: [
          {
            slug: herb.slug,
            name: herb.name,
            scientific_name: herb.scientific_name,
            image_url: herb.image_url,
            note: herb.note,
          },
        ],
      }),
    });
    if (!res.ok) return;

    const data = (await res.json().catch(() => null)) as {
      saved?: number;
      savedSlugs?: string[];
      errors?: string[];
    } | null;
    if (!data) return;

    const failed =
      Array.isArray(data.errors) && data.errors.includes(herb.slug);
    if (failed) return;

    // Require explicit acknowledgment: either `savedSlugs` includes this slug,
    // or a positive `saved` count without this slug in `errors`. Never mark
    // synced on `{}` or `{ saved: 0 }`.
    const explicitlyAcked = Array.isArray(data.savedSlugs)
      ? data.savedSlugs.includes(herb.slug)
      : typeof data.saved === "number" && data.saved > 0;

    if (explicitlyAcked) {
      markSynced(herb.slug);
    }
  } catch {
    // Silently fail — localStorage is the source of truth
  }
}

/**
 * Sync a herb removal to the server.
 */
async function removeHerbFromServer(slug: string): Promise<void> {
  try {
    const res = await fetch(`/api/garden?slug=${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
    if (!res.ok) return;
    const data = (await res.json().catch(() => null)) as {
      removed?: boolean;
    } | null;
    if (data?.removed === true) {
      clearSyncedSlugs([slug]);
    }
  } catch {
    // Silently fail — tombstone remains in TOMBSTONE_KEY
  }
}

/**
 * Defensive normalizer for server rows. The API contract is `GardenHerb`
 * (camelCase), but older/stale payloads may still carry raw DB columns
 * (`herb_slug`, `herb_name`, `created_at`). Normalize so a shape drift can
 * never again produce "counted in stats, invisible in the grid" rows.
 */
function normalizeServerHerb(
  row: GardenHerb & {
    herb_slug?: string;
    herb_name?: string;
    created_at?: string;
  }
): GardenHerb {
  const slug = row.slug || row.herb_slug || "";
  return {
    id: row.id || slug,
    slug,
    name: row.name || row.herb_name || slug,
    scientific_name: row.scientific_name || "",
    image_url: row.image_url ?? null,
    savedAt: row.savedAt || row.created_at || new Date().toISOString(),
    note: row.note,
  };
}

function isValidServerHerbShape(row: unknown): row is GardenHerb & {
  herb_slug?: string;
  herb_name?: string;
  created_at?: string;
} {
  if (!row || typeof row !== "object" || Array.isArray(row)) return false;
  const r = row as Record<string, unknown>;
  const slug =
    typeof r.slug === "string"
      ? r.slug.trim()
      : typeof r.herb_slug === "string"
        ? r.herb_slug.trim()
        : "";
  return slug.length > 0;
}

/**
 * Merge server-side garden into localStorage on page load.
 * Call this once on the garden page to pull server data down.
 * Server data is additive — never removes items that only exist locally.
 */
export async function mergeServerGarden(): Promise<GardenHerb[]> {
  if (typeof window === "undefined") return getGarden();

  try {
    const response = await fetch("/api/garden");
    if (!response.ok) return getGarden();

    const data: unknown = await response.json();
    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data) ||
      !Array.isArray((data as { herbs?: unknown }).herbs)
    ) {
      return getGarden();
    }

    const rawHerbs = (data as { herbs: unknown[] }).herbs;
    if (!rawHerbs.every(isValidServerHerbShape)) {
      return getGarden();
    }

    const serverHerbs: GardenHerb[] = rawHerbs.map(normalizeServerHerb);
    const serverSlugs = new Set(serverHerbs.map((h) => h.slug));

    const local = getGarden();
    // Don't resurrect herbs the user intentionally removed — see tombstone.
    const removedSlugs = getRemovedSlugs();

    // L20: server-authoritative removals. A slug that we previously confirmed
    // on the server but is now absent server-side was removed on another
    // device — drop it locally so the per-device tombstone is no longer the
    // only signal. Local-only herbs (never synced) are preserved (offline adds).
    const synced = getSyncedSlugs();
    const removedRemotely = local.filter(
      (h) => synced.has(h.slug) && !serverSlugs.has(h.slug)
    );
    let reconciled = local;
    if (removedRemotely.length > 0) {
      const removedSlugsSet = new Set(removedRemotely.map((h) => h.slug));
      reconciled = local.filter((h) => !removedSlugsSet.has(h.slug));
      clearSyncedSlugs(removedSlugsSet);
    }

    // Add server herbs not present locally (and not tombstoned).
    const reconciledSlugs = new Set(reconciled.map((h) => h.slug));
    const newHerbs = serverHerbs.filter(
      (h) => !reconciledSlugs.has(h.slug) && !removedSlugs.has(h.slug)
    );
    // Newly arrived server herbs are by definition synced.
    for (const h of newHerbs) markSynced(h.slug);

    if (removedRemotely.length > 0 || newHerbs.length > 0) {
      const merged = [...reconciled, ...newHerbs];
      localStorage.setItem(GARDEN_KEY, JSON.stringify(merged));
      emitGardenChange();
      return merged;
    }

    return local;
  } catch {
    return getGarden();
  }
}
