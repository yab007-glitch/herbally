import { OPEN_DATA_DATASET_VERSION } from "@/lib/open-data/version";

export const LAST_CHECKED_DATASET_VERSION_KEY =
  "herbally-last-checked-dataset-version";
export const DISMISSED_DATASET_NUDGE_VERSION_KEY =
  "herbally-dismissed-dataset-nudge-version";

const VERSION_PATTERN = /^v?(\d+)\.(\d+)\.(\d+)$/;

function parseVersionTuple(
  raw: string | null
): [number, number, number] | null {
  if (!raw) return null;
  const match = VERSION_PATTERN.exec(raw.trim());
  if (!match) return null;
  return [
    Number.parseInt(match[1], 10),
    Number.parseInt(match[2], 10),
    Number.parseInt(match[3], 10),
  ];
}

function normalizeVersion(raw: string): string | null {
  const tuple = parseVersionTuple(raw);
  return tuple ? `${tuple[0]}.${tuple[1]}.${tuple[2]}` : null;
}

export function compareDatasetVersions(a: string, b: string): number {
  const ta = parseVersionTuple(a);
  const tb = parseVersionTuple(b);
  if (!ta || !tb) return 0;
  for (let i = 0; i < 3; i += 1) {
    if (ta[i] !== tb[i]) return ta[i] > tb[i] ? 1 : -1;
  }
  return 0;
}

export function readLastCheckedDatasetVersion(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return normalizeVersion(
      window.localStorage.getItem(LAST_CHECKED_DATASET_VERSION_KEY) ?? ""
    );
  } catch {
    return null;
  }
}

/**
 * Persist ONLY the bare semantic dataset version (e.g. "3.16.0") in browser
 * localStorage — zero herbs, medications, or PII.
 */
export function recordCheckedDatasetVersion(
  version: string = OPEN_DATA_DATASET_VERSION
): void {
  if (typeof window === "undefined") return;
  const clean = normalizeVersion(version);
  if (!clean) return;
  try {
    window.localStorage.setItem(LAST_CHECKED_DATASET_VERSION_KEY, clean);
  } catch {
    // Ignore storage quota / private browsing errors
  }
}

export function dismissDatasetUpdateNudge(
  version: string = OPEN_DATA_DATASET_VERSION
): void {
  if (typeof window === "undefined") return;
  const clean = normalizeVersion(version);
  if (!clean) return;
  try {
    window.localStorage.setItem(DISMISSED_DATASET_NUDGE_VERSION_KEY, clean);
  } catch {
    // Ignore storage quota / private browsing errors
  }
}

export interface DatasetUpdateNudgeState {
  shouldShow: boolean;
  previousVersion: string | null;
  currentVersion: string;
}

export function getDatasetUpdateNudgeState(
  currentVersion: string = OPEN_DATA_DATASET_VERSION
): DatasetUpdateNudgeState {
  const cleanCurrent =
    normalizeVersion(currentVersion) ?? OPEN_DATA_DATASET_VERSION;
  const previousVersion = readLastCheckedDatasetVersion();
  if (!previousVersion) {
    return {
      shouldShow: false,
      previousVersion: null,
      currentVersion: cleanCurrent,
    };
  }
  let dismissedVersion: string | null = null;
  if (typeof window !== "undefined") {
    try {
      dismissedVersion = normalizeVersion(
        window.localStorage.getItem(DISMISSED_DATASET_NUDGE_VERSION_KEY) ?? ""
      );
    } catch {
      dismissedVersion = null;
    }
  }
  const shouldShow =
    compareDatasetVersions(cleanCurrent, previousVersion) > 0 &&
    dismissedVersion !== cleanCurrent;

  return {
    shouldShow,
    previousVersion,
    currentVersion: cleanCurrent,
  };
}
