import herbMergeRedirects from "../../../data/herb-merge-redirects.json";
import herbSlugRenames from "../../../data/herb-slug-renames.json";
import { HERB_COMMON_NAME_ALIASES } from "./herb-slug-aliases";

const HERB_PREFIX_RE = /^\/herbs\//;

function stripHerbPrefix(path: string): string {
  return path.replace(HERB_PREFIX_RE, "").trim().toLowerCase();
}

function buildCanonicalSlugMap(): ReadonlyMap<string, string> {
  const map = new Map<string, string>();

  for (const [alias, target] of HERB_COMMON_NAME_ALIASES) {
    const from = alias.trim().toLowerCase();
    const to = target.trim().toLowerCase();
    if (from && to && from !== to) {
      map.set(from, to);
    }
  }

  for (const entry of herbMergeRedirects) {
    const from = stripHerbPrefix(entry.from);
    const to = stripHerbPrefix(entry.to);
    if (from && to && from !== to) {
      map.set(from, to);
    }
  }

  if (herbSlugRenames.activation === "active") {
    for (const entry of herbSlugRenames.renames) {
      const from = stripHerbPrefix(entry.from);
      const to = stripHerbPrefix(entry.to);
      if (from && to && from !== to) {
        map.set(from, to);
      }
    }
  }

  return map;
}

const CANONICAL_SLUG_MAP = buildCanonicalSlugMap();
const MAX_REDIRECT_HOPS = 5;

/**
 * Resolve any aliased, merged, or renamed herb slug to its canonical live slug
 * (following transitive hops with cycle protection). Returns the trimmed
 * lowercase slug unchanged when no redirect rule applies.
 */
export function canonicalizeHerbSlug(rawSlug: string): string {
  let decoded = rawSlug;
  try {
    decoded = decodeURIComponent(rawSlug);
  } catch {
    // Preserve raw input on malformed percent encoding
  }
  let current = decoded.trim().toLowerCase();
  if (!current) return "";

  const visited = new Set<string>();
  for (let hop = 0; hop < MAX_REDIRECT_HOPS; hop += 1) {
    const next = CANONICAL_SLUG_MAP.get(current);
    if (!next || next === current || visited.has(next)) break;
    visited.add(current);
    current = next;
  }
  return current;
}
