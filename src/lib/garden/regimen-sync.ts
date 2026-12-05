"use client";

import type { GardenHerb } from "./local-garden";

export const STACK_SESSION_KEY = "herbally-my-stack-v1";
export const SESSION_STACK_EVENT = "herbally:session-stack-change";
export const MAX_REGIMEN_ITEMS = 10;

export interface SessionStackPayload {
  herbs: string[];
  drugs: string[];
}

const EMPTY_SESSION_STACK: SessionStackPayload = { herbs: [], drugs: [] };
let cachedSessionRaw = "__init__";
let cachedSessionPayload: SessionStackPayload = EMPTY_SESSION_STACK;

export function getEmptySessionStack(): SessionStackPayload {
  return EMPTY_SESSION_STACK;
}

export function subscribeSessionStack(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === STACK_SESSION_KEY || e.key === null) listener();
  };
  const onLocalChange = () => listener();
  window.addEventListener("storage", onStorage);
  window.addEventListener(SESSION_STACK_EVENT, onLocalChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(SESSION_STACK_EVENT, onLocalChange);
  };
}

export function getStableSessionStackSnapshot(): SessionStackPayload {
  if (typeof window === "undefined") return EMPTY_SESSION_STACK;
  let raw = "";
  try {
    raw = window.sessionStorage.getItem(STACK_SESSION_KEY) ?? "";
  } catch {
    raw = "";
  }
  if (raw === cachedSessionRaw) return cachedSessionPayload;
  cachedSessionRaw = raw;
  cachedSessionPayload = readSessionStack();
  return cachedSessionPayload;
}

export function normalizeRegimenTerm(raw: string): string {
  return raw.replace(/[<>]/g, "").trim().slice(0, 120);
}

export function dedupeRegimenTerms(
  terms: ReadonlyArray<string>,
  maxItems = MAX_REGIMEN_ITEMS
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of terms) {
    if (typeof item !== "string") continue;
    const clean = normalizeRegimenTerm(item);
    if (clean.length < 2) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

/**
 * Reads personal herb/medication screening state from sessionStorage ONLY.
 * Scrubs any legacy localStorage copy so sensitive medication lists never
 * persist across browser sessions on a shared device.
 */
export function readSessionStack(): SessionStackPayload {
  if (typeof window === "undefined") {
    return { herbs: [], drugs: [] };
  }
  try {
    const sessionRaw = window.sessionStorage.getItem(STACK_SESSION_KEY);
    const legacyRaw = window.localStorage.getItem(STACK_SESSION_KEY);
    if (legacyRaw !== null) {
      window.localStorage.removeItem(STACK_SESSION_KEY);
    }
    const raw = sessionRaw ?? legacyRaw;
    if (!raw) return { herbs: [], drugs: [] };
    if (!sessionRaw && legacyRaw) {
      window.sessionStorage.setItem(STACK_SESSION_KEY, legacyRaw);
    }
    const parsed = JSON.parse(raw) as { herbs?: unknown; drugs?: unknown };
    const herbs = Array.isArray(parsed.herbs)
      ? dedupeRegimenTerms(
          parsed.herbs.filter((x): x is string => typeof x === "string")
        )
      : [];
    const drugs = Array.isArray(parsed.drugs)
      ? dedupeRegimenTerms(
          parsed.drugs.filter((x): x is string => typeof x === "string")
        )
      : [];
    return { herbs, drugs };
  } catch {
    return { herbs: [], drugs: [] };
  }
}

/**
 * Writes the active herb/medication regimen to sessionStorage ONLY and ensures
 * localStorage remains clear of medication data.
 */
export function writeSessionStack(
  herbs: ReadonlyArray<string>,
  drugs: ReadonlyArray<string>
): SessionStackPayload {
  const normalized: SessionStackPayload = {
    herbs: dedupeRegimenTerms(herbs),
    drugs: dedupeRegimenTerms(drugs),
  };
  if (typeof window === "undefined") return normalized;
  try {
    window.localStorage.removeItem(STACK_SESSION_KEY);
    if (normalized.herbs.length === 0 && normalized.drugs.length === 0) {
      window.sessionStorage.removeItem(STACK_SESSION_KEY);
    } else {
      window.sessionStorage.setItem(
        STACK_SESSION_KEY,
        JSON.stringify(normalized)
      );
    }
    window.dispatchEvent(new CustomEvent(SESSION_STACK_EVENT));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
  return normalized;
}

export function buildGardenStackPayload(
  gardenHerbs: ReadonlyArray<Pick<GardenHerb, "name" | "slug">>,
  drugs: ReadonlyArray<string>
): SessionStackPayload {
  return {
    herbs: dedupeRegimenTerms(
      gardenHerbs.filter((h) => h.slug).map((h) => h.name)
    ),
    drugs: dedupeRegimenTerms(drugs),
  };
}
