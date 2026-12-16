import { beforeEach, describe, expect, it } from "vitest";
import {
  DISMISSED_DATASET_NUDGE_VERSION_KEY,
  LAST_CHECKED_DATASET_VERSION_KEY,
  compareDatasetVersions,
  dismissDatasetUpdateNudge,
  getDatasetUpdateNudgeState,
  readLastCheckedDatasetVersion,
  recordCheckedDatasetVersion,
} from "../dataset-update-nudge";

describe("dataset-update-nudge (zero-PII local version check)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("stays hidden when no prior dataset check version is recorded", () => {
    expect(readLastCheckedDatasetVersion()).toBeNull();
    expect(getDatasetUpdateNudgeState("3.16.0")).toEqual({
      shouldShow: false,
      previousVersion: null,
      currentVersion: "3.16.0",
    });
  });

  it("stores only bare semantic version strings (zero herbs, drugs, or PII)", () => {
    recordCheckedDatasetVersion("v3.16.0");
    expect(window.localStorage.getItem(LAST_CHECKED_DATASET_VERSION_KEY)).toBe(
      "3.16.0"
    );
    expect(getDatasetUpdateNudgeState("3.16.0").shouldShow).toBe(false);
  });

  it("surfaces update nudge when current dataset version advances and hides after dismissal or re-check", () => {
    recordCheckedDatasetVersion("3.16.0");
    expect(getDatasetUpdateNudgeState("3.17.0")).toEqual({
      shouldShow: true,
      previousVersion: "3.16.0",
      currentVersion: "3.17.0",
    });

    dismissDatasetUpdateNudge("3.17.0");
    expect(
      window.localStorage.getItem(DISMISSED_DATASET_NUDGE_VERSION_KEY)
    ).toBe("3.17.0");
    expect(getDatasetUpdateNudgeState("3.17.0").shouldShow).toBe(false);

    recordCheckedDatasetVersion("3.17.0");
    expect(getDatasetUpdateNudgeState("3.18.0").shouldShow).toBe(true);
  });

  it("handles semver comparisons and rejects invalid values cleanly", () => {
    expect(compareDatasetVersions("3.17.0", "3.16.9")).toBe(1);
    expect(compareDatasetVersions("3.16.0", "3.16.0")).toBe(0);
    expect(compareDatasetVersions("3.15.0", "3.16.0")).toBe(-1);

    window.localStorage.setItem(
      LAST_CHECKED_DATASET_VERSION_KEY,
      "malformed-payload-should-ignore"
    );
    expect(readLastCheckedDatasetVersion()).toBeNull();
    expect(getDatasetUpdateNudgeState("3.16.0").shouldShow).toBe(false);
  });
});
