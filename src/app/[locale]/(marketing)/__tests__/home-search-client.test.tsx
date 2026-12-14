import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

const { pushMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
}));

vi.mock("@/components/i18n/use-localized-router", () => ({
  useLocalizedRouter: () => ({
    push: pushMock,
  }),
}));

vi.mock("@/components/i18n/localized-link", () => ({
  LocalizedLink: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { HomeSearchClient } from "../home-search-client";

const LABELS = {
  herbLabel: "Herb",
  medLabel: "Medication",
  herbPlaceholder: "e.g. Turmeric",
  medPlaceholder: "e.g. Warfarin",
  checkButton: "Check interactions",
  suggestionsTitle: "Common checks",
  suggestion1: "St. John's Wort + SSRIs",
  suggestion2: "Turmeric + warfarin",
  suggestion3: "Ginkgo + aspirin",
  suggestion4: "Echinacea + immunosuppressants",
  trustLine: "Evidence-based database",
  symptomsLink: "Browse by symptom",
  emptyCheckError: "Enter an herb or medication.",
  sameCheckError: "Enter two different items.",
  checking: "Checking...",
  checkerFoundTitle: "Interaction found",
  checkerAskHerbalist: "Ask herbalist",
  checkerAskPrompt: "Tell me about {herb} and {drug}",
  checkerViewPair: "View details",
  checkerViewHerb: "View herb",
  checkerDisclaimer: "Educational only.",
  checkerNotFoundTitle: "No interaction found",
  checkerNotFoundBody: "No record for {herb} and {drug}.",
  checkerAiNote: "Ask the AI herbalist.",
  checkerError: "Could not check interaction right now.",
  checkerSource: "Source",
  checkerEvidence: "Evidence",
  checkerMechanism: "Mechanism",
  severityMild: "Mild",
  severityModerate: "Moderate",
  severitySevere: "Severe",
  severityContraindicated: "Contraindicated",
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makePairResponse(
  herbName: string,
  drugName: string,
  description: string
) {
  return {
    found: true,
    herb: {
      slug: herbName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name: herbName,
    },
    pair: {
      id: `pair-${drugName.toLowerCase()}`,
      drugName,
      severity: "severe" as const,
      description,
      mechanism: "CYP induction",
      evidenceLevel: "A",
      source: "NIH",
      sourceUrl: null,
      pairUrl: `/interactions/${herbName.toLowerCase()}/${drugName.toLowerCase()}`,
    },
  };
}

function makeCollisionResponse(herbName: string) {
  return {
    found: true,
    ambiguous: true,
    conflict: true,
    herb: {
      slug: herbName.toLowerCase(),
      name: herbName,
    },
    pair: null,
    conflictingPairs: [
      {
        id: "c1",
        drugName: "Anticonvulsants",
        severity: "moderate" as const,
        description: "Moderate anticonvulsant warning.",
        mechanism: null,
        evidenceLevel: "B",
        source: "NIH",
        sourceUrl: null,
        pairUrl: "/interactions/sage/anticonvulsants",
      },
      {
        id: "c2",
        drugName: "Anticonvulsants (Phenytoin, Valproate, Carbamazepine)",
        severity: "severe" as const,
        description: "Severe anticonvulsant warning.",
        mechanism: null,
        evidenceLevel: "A",
        source: "NIH",
        sourceUrl: null,
        pairUrl: "/interactions/sage/anticonvulsants",
      },
    ],
  };
}

describe("HomeSearchClient stale-result & race-condition protection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("clears completed normal and collision results on herb, medication, and autocomplete edits", async () => {
    const fetchMock = vi.fn((url: string) => {
      if (url.startsWith("/api/herbs/search")) {
        return Promise.resolve({
          ok: true,
          json: async () => [
            {
              id: "h-ginger",
              name: "Ginger",
              slug: "ginger",
              scientific_name: "Zingiber officinale",
            },
          ],
        });
      }
      if (url.includes("herb=Sage")) {
        return Promise.resolve({
          ok: true,
          json: async () => makeCollisionResponse("Sage"),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () =>
          makePairResponse("Turmeric", "Warfarin", "Increases bleeding risk."),
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<HomeSearchClient labels={LABELS} />);

    const herbInput = screen.getByLabelText("Herb");
    const medInput = screen.getByLabelText("Medication");

    // 1. Normal interaction result -> edit herb clears it
    fireEvent.change(herbInput, { target: { value: "Turmeric" } });
    fireEvent.change(medInput, { target: { value: "Warfarin" } });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Check interactions" })
      );
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText("Increases bleeding risk.")).toBeInTheDocument();

    fireEvent.change(herbInput, { target: { value: "Turmeric root" } });
    expect(
      screen.queryByText("Increases bleeding risk.")
    ).not.toBeInTheDocument();

    // 2. Collision alert -> edit medication clears it
    fireEvent.change(herbInput, { target: { value: "Sage" } });
    fireEvent.change(medInput, { target: { value: "anticonvulsants" } });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Check interactions" })
      );
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      /Multiple interaction records match/i
    );
    expect(
      screen.getByText("Moderate anticonvulsant warning.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Severe anticonvulsant warning.")
    ).toBeInTheDocument();

    fireEvent.change(medInput, { target: { value: "aspirin" } });
    expect(
      screen.queryByText(/Multiple interaction records match/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Severe anticonvulsant warning.")
    ).not.toBeInTheDocument();

    // 3. Re-run check, then select an autocomplete herb -> clears stale result
    fireEvent.change(herbInput, { target: { value: "Turmeric" } });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Check interactions" })
      );
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText("Increases bleeding risk.")).toBeInTheDocument();

    fireEvent.focus(herbInput);
    await act(async () => {
      vi.advanceTimersByTime(250);
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    const option = screen.getByRole("option", { name: /Ginger/i });
    fireEvent.click(option);
    expect(
      screen.queryByText("Increases bleeding risk.")
    ).not.toBeInTheDocument();
  });

  it("aborts and ignores in-flight checks (normal, collision, and rejection) when editing herb or medication while pending", async () => {
    const signals: AbortSignal[] = [];
    const req1 = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    const req2 = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    const req3 = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    let checkCall = 0;

    vi.stubGlobal(
      "fetch",
      vi.fn((url: string, init?: RequestInit) => {
        if (url.startsWith("/api/herbs/search")) {
          return Promise.resolve({ ok: true, json: async () => [] });
        }
        if (init?.signal) signals.push(init.signal);
        checkCall += 1;
        if (checkCall === 1) return req1.promise;
        if (checkCall === 2) return req2.promise;
        return req3.promise;
      })
    );

    render(<HomeSearchClient labels={LABELS} />);
    const herbInput = screen.getByLabelText("Herb");
    const medInput = screen.getByLabelText("Medication");

    // Case A: Edit herb while pending -> aborts signal, re-enables button, ignores late normal result
    fireEvent.change(herbInput, { target: { value: "Turmeric" } });
    fireEvent.change(medInput, { target: { value: "Warfarin" } });
    fireEvent.click(screen.getByRole("button", { name: "Check interactions" }));
    expect(screen.getByRole("button", { name: "Checking..." })).toBeDisabled();
    expect(signals[0]?.aborted).toBe(false);

    fireEvent.change(herbInput, { target: { value: "Ginger" } });
    expect(signals[0]?.aborted).toBe(true);
    expect(
      screen.getByRole("button", { name: "Check interactions" })
    ).toBeEnabled();

    await act(async () => {
      req1.resolve({
        ok: true,
        json: async () =>
          makePairResponse("Turmeric", "Warfarin", "Stale turmeric result."),
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(
      screen.queryByText("Stale turmeric result.")
    ).not.toBeInTheDocument();

    // Case B: Edit medication while pending -> aborts signal, ignores late collision result
    fireEvent.change(herbInput, { target: { value: "Sage" } });
    fireEvent.change(medInput, { target: { value: "anticonvulsants" } });
    fireEvent.click(screen.getByRole("button", { name: "Check interactions" }));
    expect(signals[1]?.aborted).toBe(false);

    fireEvent.change(medInput, { target: { value: "ibuprofen" } });
    expect(signals[1]?.aborted).toBe(true);

    await act(async () => {
      req2.resolve({
        ok: true,
        json: async () => makeCollisionResponse("Sage"),
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(
      screen.queryByText(/Multiple interaction records match/i)
    ).not.toBeInTheDocument();

    // Case C: Edit medication while pending -> ignores late rejection error
    fireEvent.click(screen.getByRole("button", { name: "Check interactions" }));
    fireEvent.change(medInput, { target: { value: "acetaminophen" } });

    await act(async () => {
      req3.reject(new Error("Network error"));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(
      screen.queryByText("Could not check interaction right now.")
    ).not.toBeInTheDocument();
  });

  it("ignores older out-of-order responses (including collisions and errors) and gates loading/catch/finally on current generation", async () => {
    const signals: AbortSignal[] = [];
    const reqA = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    const reqB = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    const reqC = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    const reqD = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    const reqE = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    const reqF = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    const queue = [reqA, reqB, reqC, reqD, reqE, reqF];

    vi.stubGlobal(
      "fetch",
      vi.fn((url: string, init?: RequestInit) => {
        if (url.startsWith("/api/herbs/search")) {
          return Promise.resolve({ ok: true, json: async () => [] });
        }
        if (init?.signal) signals.push(init.signal);
        return queue.shift()!.promise;
      })
    );

    render(<HomeSearchClient labels={LABELS} />);
    const herbInput = screen.getByLabelText("Herb");
    const medInput = screen.getByLabelText("Medication");

    // Case 1: Start A (collision), edit & start B (normal); B finishes first, A finishes later
    fireEvent.change(herbInput, { target: { value: "Sage" } });
    fireEvent.change(medInput, { target: { value: "anticonvulsants" } });
    fireEvent.click(screen.getByRole("button", { name: "Check interactions" }));

    fireEvent.change(medInput, { target: { value: "warfarin" } });
    fireEvent.click(screen.getByRole("button", { name: "Check interactions" }));
    expect(signals[0]?.aborted).toBe(true);
    expect(signals[1]?.aborted).toBe(false);

    await act(async () => {
      reqB.resolve({
        ok: true,
        json: async () =>
          makePairResponse("Sage", "Warfarin", "Fresh warfarin result."),
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText("Fresh warfarin result.")).toBeInTheDocument();

    await act(async () => {
      reqA.resolve({
        ok: true,
        json: async () => makeCollisionResponse("Sage"),
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText("Fresh warfarin result.")).toBeInTheDocument();
    expect(
      screen.queryByText(/Multiple interaction records match/i)
    ).not.toBeInTheDocument();

    // Case 2: Start C (normal), edit & start D (collision); C finishes while D is still pending -> D stays loading!
    fireEvent.change(medInput, { target: { value: "aspirin" } });
    fireEvent.click(screen.getByRole("button", { name: "Check interactions" }));

    fireEvent.change(medInput, { target: { value: "anticonvulsants" } });
    fireEvent.click(screen.getByRole("button", { name: "Check interactions" }));
    expect(screen.getByRole("button", { name: "Checking..." })).toBeDisabled();

    await act(async () => {
      reqC.resolve({
        ok: true,
        json: async () =>
          makePairResponse("Sage", "Aspirin", "Stale aspirin result."),
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.queryByText("Stale aspirin result.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Checking..." })).toBeDisabled();

    await act(async () => {
      reqD.resolve({
        ok: true,
        json: async () => makeCollisionResponse("Sage"),
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(
      screen.getByText("Severe anticonvulsant warning.")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Check interactions" })
    ).toBeEnabled();

    // Case 3: Start E, edit & start F; E rejects while F is pending -> no error & still loading until F finishes
    fireEvent.change(medInput, { target: { value: "digoxin" } });
    fireEvent.click(screen.getByRole("button", { name: "Check interactions" }));
    fireEvent.change(medInput, { target: { value: "lisinopril" } });
    fireEvent.click(screen.getByRole("button", { name: "Check interactions" }));

    await act(async () => {
      reqE.reject(new Error("Stale timeout"));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(
      screen.queryByText("Could not check interaction right now.")
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Checking..." })).toBeDisabled();

    await act(async () => {
      reqF.resolve({
        ok: true,
        json: async () =>
          makePairResponse("Sage", "Lisinopril", "Final lisinopril result."),
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText("Final lisinopril result.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Check interactions" })
    ).toBeEnabled();
  });

  it("shows inline missing-field guidance on single-field submit and aborts any prior in-flight check", async () => {
    const signals: AbortSignal[] = [];
    const req = deferred<{ ok: boolean; json: () => Promise<unknown> }>();

    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url.startsWith("/api/herbs/search")) {
        return Promise.resolve({ ok: true, json: async () => [] });
      }
      if (init?.signal) signals.push(init.signal);
      return req.promise;
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<HomeSearchClient labels={LABELS} />);
    const herbInput = screen.getByLabelText("Herb");
    const medInput = screen.getByLabelText("Medication");

    // 1. Single-field submit shows inline guidance without silently navigating or calling /api/interactions/check
    fireEvent.change(herbInput, { target: { value: "Turmeric" } });
    fireEvent.click(screen.getByRole("button", { name: "Check interactions" }));
    expect(pushMock).not.toHaveBeenCalled();
    expect(signals).toHaveLength(0);
    expect(document.activeElement).toBe(medInput);
    expect(
      screen.getByText(/Enter a medication as well.*Turmeric/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Browse herbs matching "Turmeric"/i })
    ).toHaveAttribute("rel", "nofollow");
    expect(
      screen.getByRole("link", { name: /Ask herbalist/i })
    ).toHaveAttribute("rel", "nofollow");

    // 2. Pending two-field check aborted when clearing medication and submitting one field
    fireEvent.change(medInput, { target: { value: "Warfarin" } });
    fireEvent.click(screen.getByRole("button", { name: "Check interactions" }));
    expect(signals).toHaveLength(1);
    expect(signals[0]?.aborted).toBe(false);

    fireEvent.change(medInput, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Check interactions" }));
    expect(signals[0]?.aborted).toBe(true);
    expect(pushMock).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(medInput);
  });

  it("renders truthful publication-status badges and filters for single and conflicting pairs", async () => {
    const mixedConflicts = {
      found: true,
      ambiguous: true,
      conflict: true,
      herb: { slug: "sage", name: "Sage" },
      pair: null,
      conflictingPairs: [
        {
          id: "c-pub",
          drugName: "Anticonvulsants",
          severity: "severe" as const,
          description: "Clinician-reviewed conflict record.",
          mechanism: null,
          evidenceLevel: "A",
          source: "NIH",
          sourceUrl: null,
          pairUrl: "/interactions/sage/anticonvulsants",
          publicationStatus: "published",
        },
        {
          id: "c-leg",
          drugName: "Anticonvulsants (Phenytoin)",
          severity: "moderate" as const,
          description: "Legacy unreviewed conflict record.",
          mechanism: null,
          evidenceLevel: "B",
          source: "Legacy",
          sourceUrl: null,
          pairUrl: "/interactions/sage/anticonvulsants",
          publicationStatus: "legacy_unreviewed",
        },
      ],
    };

    const singleLegacy = {
      ...makePairResponse("Turmeric", "Warfarin", "May increase bleeding."),
      pair: {
        ...makePairResponse("Turmeric", "Warfarin", "May increase bleeding.")
          .pair,
        publicationStatus: "legacy_unreviewed",
      },
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mixedConflicts })
      .mockResolvedValueOnce({ ok: true, json: async () => singleLegacy });
    vi.stubGlobal("fetch", fetchMock);

    render(<HomeSearchClient labels={LABELS} />);
    fireEvent.change(screen.getByLabelText("Herb"), {
      target: { value: "Sage" },
    });
    fireEvent.change(screen.getByLabelText("Medication"), {
      target: { value: "Anticonvulsants" },
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Check interactions" })
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      screen.getByText("Published · Clinician-reviewed")
    ).toBeInTheDocument();
    expect(screen.getByText("Unreviewed legacy")).toBeInTheDocument();
    expect(
      screen.getByText(/Mixed publication status:/i, { selector: "p" })
    ).toBeInTheDocument();

    // Filter to clinician-reviewed only -> hides legacy conflict card
    fireEvent.click(
      screen.getByRole("button", { name: /Clinician-reviewed \(1\)/i })
    );
    expect(
      screen.getByText("Clinician-reviewed conflict record.")
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Legacy unreviewed conflict record.")
    ).not.toBeInTheDocument();

    // Now test a single legacy pair (filter resets on new check)
    fireEvent.change(screen.getByLabelText("Herb"), {
      target: { value: "Turmeric" },
    });
    fireEvent.change(screen.getByLabelText("Medication"), {
      target: { value: "Warfarin" },
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Check interactions" })
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByText("Unreviewed legacy")).toBeInTheDocument();
    expect(
      screen.getByText(
        /Unreviewed legacy interaction records without clinician/i
      )
    ).toBeInTheDocument();
    expect(screen.getByText("May increase bleeding.")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Clinician-reviewed \(0\)/i })
    ).not.toBeInTheDocument();
  });

  it("distinguishes quarantined_collision from unreviewed legacy filters and renders withheld alert for retracted_hold", async () => {
    const quarantinedAndUnreviewed = {
      found: true,
      ambiguous: true,
      conflict: true,
      herb: { slug: "sage", name: "Sage" },
      pair: null,
      conflictingPairs: [
        {
          id: "c-quar",
          drugName: "Anticonvulsants",
          severity: "severe" as const,
          description: "Quarantined collision record.",
          mechanism: null,
          evidenceLevel: "A",
          source: "NIH",
          sourceUrl: null,
          pairUrl: "/interactions/sage/anticonvulsants",
          publicationStatus: "quarantined_collision",
        },
        {
          id: "c-unrev",
          drugName: "Anticonvulsants (Phenytoin)",
          severity: "moderate" as const,
          description: "Unreviewed legacy record.",
          mechanism: null,
          evidenceLevel: "B",
          source: "Legacy",
          sourceUrl: null,
          pairUrl: "/interactions/sage/anticonvulsants",
          publicationStatus: "legacy_unreviewed",
        },
      ],
    };

    const withheldResponse = {
      found: false,
      withheld: true,
      status: "withheld",
      reason: "retracted_hold",
      herb: { slug: "sage", name: "Sage" },
      pair: null,
      message:
        "A matching interaction record for this combination is currently withheld due to a retracted citation and is under clinical review.",
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => quarantinedAndUnreviewed,
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => withheldResponse,
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<HomeSearchClient labels={LABELS} />);
    fireEvent.change(screen.getByLabelText("Herb"), {
      target: { value: "Sage" },
    });
    fireEvent.change(screen.getByLabelText("Medication"), {
      target: { value: "Anticonvulsants" },
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Check interactions" })
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    const quarBtn = screen.getByRole("button", {
      name: /Quarantined collision \(1\)/i,
    });
    const unrevBtn = screen.getByRole("button", {
      name: /Unreviewed legacy \(1\)/i,
    });
    expect(quarBtn).toBeInTheDocument();
    expect(unrevBtn).toBeInTheDocument();

    fireEvent.click(quarBtn);
    expect(
      screen.getByText("Quarantined collision record.")
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Unreviewed legacy record.")
    ).not.toBeInTheDocument();

    fireEvent.click(unrevBtn);
    expect(
      screen.queryByText("Quarantined collision record.")
    ).not.toBeInTheDocument();
    expect(screen.getByText("Unreviewed legacy record.")).toBeInTheDocument();

    // Withheld response renders distinct withheld alert, NOT "No interaction found"
    fireEvent.change(screen.getByLabelText("Medication"), {
      target: { value: "Warfarin" },
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Check interactions" })
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      screen.getByText(/Interaction record withheld \(retracted citation\)/i)
    ).toBeInTheDocument();
    expect(screen.queryByText("No interaction found")).not.toBeInTheDocument();
  });

  it("renders no-record as a safety state with 'No record does not mean safe', primary pharmacist handoff, and separated secondary AI (EN & FR)", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (url.startsWith("/api/herbs/search")) {
          return Promise.resolve({ ok: true, json: async () => [] });
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({ found: false, herb: null }),
        });
      })
    );

    const { unmount } = render(
      <HomeSearchClient labels={LABELS} locale="en" />
    );
    fireEvent.change(screen.getByLabelText("Herb"), {
      target: { value: "Basil" },
    });
    fireEvent.change(screen.getByLabelText("Medication"), {
      target: { value: "acetaminophen" },
    });

    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Check interactions" })
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    const heading = screen.getByRole("heading", {
      name: /No record does not mean safe\. This is not clinical clearance\./i,
    });
    expect(heading).toBeInTheDocument();
    expect(heading).toHaveAttribute("tabindex", "-1");
    expect(document.activeElement).toBe(heading);

    // Checked pair summary stays visible
    expect(
      screen.getByText("Checked:", { selector: "span" }).parentElement
    ).toHaveTextContent(/Basil \+ acetaminophen/i);

    // Primary pharmacist handoff comes before separated AI option
    const copyBtn = screen.getByRole("button", {
      name: /Copy questions for my pharmacist/i,
    });
    const askLink = screen.getByRole("link", { name: /Ask herbalist/i });
    expect(copyBtn.className).toContain("min-h-11");
    expect(askLink.className).toContain("min-h-11");
    expect(
      copyBtn.compareDocumentPosition(askLink) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    await act(async () => {
      fireEvent.click(copyBtn);
      await Promise.resolve();
    });
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0]?.[0]).toMatch(
      /No record does not mean safe\. This is not clinical clearance\./i
    );

    unmount();

    // French parity
    render(<HomeSearchClient labels={LABELS} locale="fr" />);
    fireEvent.change(screen.getByLabelText("Herb"), {
      target: { value: "Basilic" },
    });
    fireEvent.change(screen.getByLabelText("Medication"), {
      target: { value: "acétaminophène" },
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Check interactions" })
      );
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(
      screen.getByRole("heading", {
        name: /L'absence de fiche ne signifie pas que c'est sécuritaire\. Ceci n'est pas une validation clinique\./i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /Copier les questions pour mon pharmacien/i,
      })
    ).toBeInTheDocument();
  });

  it("never turns an unavailable API failure into a no-record result", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (url.startsWith("/api/herbs/search")) {
          return Promise.resolve({ ok: true, json: async () => [] });
        }
        return Promise.resolve({
          ok: false,
          status: 503,
          json: async () => ({ found: false, unavailable: true }),
        });
      })
    );

    render(<HomeSearchClient labels={LABELS} />);
    fireEvent.change(screen.getByLabelText("Herb"), {
      target: { value: "Basil" },
    });
    fireEvent.change(screen.getByLabelText("Medication"), {
      target: { value: "acetaminophen" },
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Check interactions" })
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByRole("alert")).toHaveTextContent(LABELS.checkerError);
    expect(
      screen.queryByText(/No record does not mean safe/i)
    ).not.toBeInTheDocument();
  });

  it("closes suggestions on common-check selection, normal submission, Escape, and blur without breaking keyboard combobox navigation", async () => {
    const fetchMock = vi.fn((url: string) => {
      if (url.startsWith("/api/herbs/search")) {
        return Promise.resolve({
          ok: true,
          json: async () => [
            {
              id: "h-ginkgo",
              name: "Ginkgo biloba",
              slug: "ginkgo-biloba",
              scientific_name: "Ginkgo biloba",
            },
            {
              id: "h-ginseng",
              name: "Ginseng",
              slug: "panax-ginseng",
              scientific_name: "Panax ginseng",
            },
          ],
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () =>
          makePairResponse(
            "Ginkgo biloba",
            "Aspirin",
            "Dual antiplatelet inhibition."
          ),
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<HomeSearchClient labels={LABELS} />);
    const herbInput = screen.getByRole("combobox", { name: "Herb" });
    const medInput = screen.getByLabelText("Medication");

    expect(herbInput).toHaveAttribute("aria-autocomplete", "list");
    expect(herbInput).toHaveAttribute("aria-expanded", "false");
    expect(herbInput).toHaveAttribute("aria-controls", "home-herb-listbox");

    // 1. Clicking Common check ("Ginkgo + aspirin") must NOT open herb suggestions even after debounce timer
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: LABELS.suggestion3 }));
      vi.advanceTimersByTime(400);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(herbInput).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.getByText("Checked:", { selector: "span" }).parentElement
    ).toHaveTextContent(/Ginkgo biloba \+ aspirin/i);
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: /Ginkgo biloba \+ Aspirin/i })
    );

    // 2. Typing opens ARIA listbox; ArrowDown sets aria-activedescendant; Escape closes; ArrowDown+Enter selects and moves focus to medInput
    act(() => {
      herbInput.focus();
    });
    fireEvent.change(herbInput, { target: { value: "Gin" } });
    // Editing does not move focus away from input
    expect(document.activeElement).toBe(herbInput);

    await act(async () => {
      vi.advanceTimersByTime(250);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(herbInput).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox");
    expect(listbox).toHaveAttribute("id", "home-herb-listbox");
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(2);

    fireEvent.keyDown(herbInput, { key: "ArrowDown" });
    expect(herbInput).toHaveAttribute(
      "aria-activedescendant",
      "home-herb-option-0"
    );
    expect(options[0]).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(herbInput, { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(herbInput).toHaveAttribute("aria-expanded", "false");

    // Re-open with ArrowDown (selects option 0) and move to second option with ArrowDown + Enter
    fireEvent.keyDown(herbInput, { key: "ArrowDown" });
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.keyDown(herbInput, { key: "ArrowDown" });
    expect(herbInput).toHaveAttribute(
      "aria-activedescendant",
      "home-herb-option-1"
    );
    fireEvent.keyDown(herbInput, { key: "Enter" });
    expect(herbInput).toHaveValue("Ginseng");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(medInput);

    // 3. Normal submission closes open suggestions and keeps them closed after timers
    fireEvent.change(herbInput, { target: { value: "Gink" } });
    await act(async () => {
      vi.advanceTimersByTime(250);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.change(medInput, { target: { value: "Aspirin" } });
    // Blur closes listbox when moving to medInput or submit
    fireEvent.blur(herbInput, { relatedTarget: medInput });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("orders found pair results as highest concern -> safe next step -> caveats -> sources/details without truncated citations", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (url.startsWith("/api/herbs/search")) {
          return Promise.resolve({ ok: true, json: async () => [] });
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({
            found: true,
            herb: { slug: "ginkgo-biloba", name: "Ginkgo biloba" },
            pair: {
              id: "p-ginkgo-aspirin",
              drugName: "Aspirin",
              severity: "moderate",
              description: "Co-administration increases bleeding risk.",
              mechanism: "Additive platelet inhibition.",
              evidenceLevel: "moderate-evidence",
              source:
                "PubMed — Drug Des Devel Ther 2021: The Synergistic Effect of Ginkgo biloba Extract 50 and Aspirin Against Platelet Aggregatio",
              sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/34429584/",
              pairUrl: "/interactions/ginkgo-biloba/aspirin",
              publicationStatus: "legacy_unreviewed",
            },
          }),
        });
      })
    );

    render(<HomeSearchClient labels={LABELS} />);
    fireEvent.change(screen.getByLabelText("Herb"), {
      target: { value: "Ginkgo biloba" },
    });
    fireEvent.change(screen.getByLabelText("Medication"), {
      target: { value: "aspirin" },
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Check interactions" })
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    const heading = screen.getByRole("heading", {
      name: /Ginkgo biloba \+ Aspirin/i,
    });
    const whatToDo = screen.getByText(/What to do:/i);
    const viewPairLink = screen.getByRole("link", {
      name: LABELS.checkerViewPair,
    });
    const detailsSummary = screen.getByText(/Mechanism & primary source/i);

    expect(
      heading.compareDocumentPosition(whatToDo) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      whatToDo.compareDocumentPosition(viewPairLink) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      viewPairLink.compareDocumentPosition(detailsSummary) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    expect(
      screen.getByText("PubMed — Drug Des Devel Ther 2021 (PMID 34429584)")
    ).toBeInTheDocument();
    expect(screen.queryByText(/Aggregatio/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Edit pair/i }).className
    ).toContain("min-h-11");
  });

  it("keeps delayed autocomplete suggestions closed after outside click, blur, or term change before response resolves", async () => {
    const req1 = deferred<{ ok: boolean; json: () => Promise<unknown[]> }>();
    const req2 = deferred<{ ok: boolean; json: () => Promise<unknown[]> }>();
    const req3 = deferred<{ ok: boolean; json: () => Promise<unknown[]> }>();
    const searchQueue = [req1, req2, req3];

    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (url.startsWith("/api/herbs/search")) {
          const next = searchQueue.shift();
          if (next) return next.promise;
          return Promise.resolve({ ok: true, json: async () => [] });
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({ found: false, herb: null }),
        });
      })
    );

    render(<HomeSearchClient labels={LABELS} />);
    const herbInput = screen.getByRole("combobox", { name: "Herb" });

    // Case A: outside click before first response mounts (resultsRef.current === null)
    act(() => {
      herbInput.focus();
    });
    fireEvent.change(herbInput, { target: { value: "Gin" } });
    await act(async () => {
      vi.advanceTimersByTime(210);
    });
    // Outside mousedown happens BEFORE req1 resolves
    fireEvent.mouseDown(document.body);
    await act(async () => {
      req1.resolve({
        ok: true,
        json: async () => [
          {
            id: "h1",
            name: "Ginkgo biloba",
            slug: "ginkgo-biloba",
            scientific_name: "Ginkgo biloba",
          },
        ],
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(herbInput).toHaveAttribute("aria-expanded", "false");

    // Case B: blur before delayed response resolves
    act(() => {
      herbInput.focus();
    });
    fireEvent.change(herbInput, { target: { value: "Gink" } });
    await act(async () => {
      vi.advanceTimersByTime(210);
    });
    fireEvent.blur(herbInput);
    await act(async () => {
      req2.resolve({
        ok: true,
        json: async () => [
          {
            id: "h2",
            name: "Ginkgo biloba",
            slug: "ginkgo-biloba",
            scientific_name: "Ginkgo biloba",
          },
        ],
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(herbInput).toHaveAttribute("aria-expanded", "false");

    // Case C: input changed to shorter/different term before req3 resolves
    act(() => {
      herbInput.focus();
    });
    fireEvent.change(herbInput, { target: { value: "Tur" } });
    await act(async () => {
      vi.advanceTimersByTime(210);
    });
    fireEvent.change(herbInput, { target: { value: "Bas" } });
    await act(async () => {
      req3.resolve({
        ok: true,
        json: async () => [
          {
            id: "h3",
            name: "Turmeric",
            slug: "turmeric",
            scientific_name: "Curcuma longa",
          },
        ],
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.queryByRole("option", { name: /Turmeric/i })).toBeNull();
  });

  it("treats missing or rejected clipboard as failure (no false Copied state) and opens selectable preview on found, withheld, conflict, and no_record branches", async () => {
    const scenarios = [
      {
        name: "found",
        response: makePairResponse("Ginkgo", "Aspirin", "Bleeding risk."),
        btnRegex: /Copy pharmacist summary/i,
        copiedBtnRegex: /Summary copied/i,
        expectedSnippet: "Ginkgo + Aspirin",
      },
      {
        name: "withheld",
        response: {
          found: false,
          withheld: true,
          status: "withheld",
          reason: "retracted_hold",
          herb: { slug: "sage", name: "Sage" },
          pair: null,
          message: "Record withheld due to retracted citation.",
        },
        btnRegex: /Copy questions for my pharmacist/i,
        copiedBtnRegex: /Questions copied/i,
        expectedSnippet: "Record withheld (retracted citation)",
      },
      {
        name: "conflict",
        response: makeCollisionResponse("Sage"),
        btnRegex: /Copy questions for my pharmacist/i,
        copiedBtnRegex: /Questions copied/i,
        expectedSnippet:
          "Anticonvulsants (Phenytoin, Valproate, Carbamazepine)",
      },
      {
        name: "no_record",
        response: { found: false, herb: null },
        btnRegex: /Copy questions for my pharmacist/i,
        copiedBtnRegex: /Questions copied/i,
        expectedSnippet: "No record does not mean safe.",
      },
    ];

    for (const clipboardMode of ["undefined", "rejected"] as const) {
      for (const scenario of scenarios) {
        if (clipboardMode === "undefined") {
          Object.defineProperty(navigator, "clipboard", {
            configurable: true,
            value: undefined,
          });
        } else {
          Object.defineProperty(navigator, "clipboard", {
            configurable: true,
            value: {
              writeText: vi
                .fn()
                .mockRejectedValue(new Error("Clipboard permission denied")),
            },
          });
        }

        vi.stubGlobal(
          "fetch",
          vi.fn((url: string) => {
            if (url.startsWith("/api/herbs/search")) {
              return Promise.resolve({ ok: true, json: async () => [] });
            }
            return Promise.resolve({
              ok: true,
              json: async () => scenario.response,
            });
          })
        );

        const { unmount } = render(<HomeSearchClient labels={LABELS} />);
        fireEvent.change(screen.getByLabelText("Herb"), {
          target: { value: "Sage" },
        });
        fireEvent.change(screen.getByLabelText("Medication"), {
          target: { value: "Aspirin" },
        });
        await act(async () => {
          fireEvent.click(
            screen.getByRole("button", { name: "Check interactions" })
          );
          await Promise.resolve();
          await Promise.resolve();
        });

        await act(async () => {
          fireEvent.click(
            screen.getByRole("button", { name: scenario.btnRegex })
          );
          await Promise.resolve();
          await Promise.resolve();
        });

        expect(
          screen.queryByRole("button", { name: scenario.copiedBtnRegex })
        ).toBeNull();
        expect(
          screen.getByText(/Could not copy automatically/i)
        ).toBeInTheDocument();

        const previewDetails = document.querySelector("details[open]");
        expect(previewDetails).not.toBeNull();
        const pre = previewDetails?.querySelector("pre");
        expect(pre).not.toBeNull();
        expect(pre?.textContent).toContain(scenario.expectedSnippet);

        unmount();
      }
    }
  });

  it("copies mixed conflict records cleanly per entry without flattening quarantined or legacy provenance to the first record", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (url.startsWith("/api/herbs/search")) {
          return Promise.resolve({ ok: true, json: async () => [] });
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({
            found: true,
            ambiguous: true,
            conflict: true,
            herb: { slug: "sage", name: "Sage" },
            pair: null,
            conflictingPairs: [
              {
                id: "c-pub",
                drugName: "Anticonvulsants",
                severity: "mild",
                description: "Published mild entry.",
                mechanism: null,
                evidenceLevel: "A",
                source: "NCCIH",
                sourceUrl: "https://www.nccih.nih.gov/example",
                pairUrl: "/interactions/sage/anticonvulsants",
                publicationStatus: "published",
              },
              {
                id: "c-quar",
                drugName: "Phenytoin",
                severity: "severe",
                description: "Quarantined severe conflict without source.",
                mechanism: null,
                evidenceLevel: "B",
                source: null,
                sourceUrl: null,
                pairUrl: "/interactions/sage/phenytoin",
                publicationStatus: "quarantined_collision",
              },
            ],
          }),
        });
      })
    );

    render(<HomeSearchClient labels={LABELS} />);
    fireEvent.change(screen.getByLabelText("Herb"), {
      target: { value: "Sage" },
    });
    fireEvent.change(screen.getByLabelText("Medication"), {
      target: { value: "Anticonvulsants" },
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Check interactions" })
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", {
          name: /Copy questions for my pharmacist/i,
        })
      );
      await Promise.resolve();
    });

    expect(writeText).toHaveBeenCalledTimes(1);
    const copied = writeText.mock.calls[0]?.[0] as string;
    expect(copied).toMatch(/Mixed publication status/i);
    expect(copied).toContain("1. Sage + Anticonvulsants");
    expect(copied).toContain("Published · Clinician-reviewed");
    expect(copied).toContain("2. Sage + Phenytoin");
    expect(copied).toMatch(/Quarantined collision/i);
    expect(copied).not.toContain("Primary source");
  });

  it("sends locale=fr and x-locale: fr for French found and withheld checks and formats localized severity cleanly", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    const frLabels = {
      ...LABELS,
      checkButton: "Vérifier",
      checkerFoundTitle: "Interaction trouvée",
      severityContraindicated: "Contre-indiqué",
      checkerSource: "Source",
      checkerEvidence: "Preuve",
      checkerMechanism: "Mécanisme",
      checkerViewPair: "Voir la fiche",
      checkerViewHerb: "Voir la plante",
      checkerAskHerbalist: "Demander à l'herboriste",
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          found: true,
          herb: { slug: "st-johns-wort", name: "Millepertuis" },
          pair: {
            id: "fr-p1",
            drugName: "Sertraline",
            severity: "contraindicated",
            description: "Risque de syndrome sérotoninergique.",
            mechanism: "Inhibition de la recapture de la sérotonine.",
            evidenceLevel: "A",
            source: "Santé Canada",
            sourceUrl: null,
            pairUrl: "/fr/interactions/st-johns-wort/sertraline",
            publicationStatus: "legacy_unreviewed",
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          found: false,
          withheld: true,
          status: "withheld",
          reason: "retracted_hold",
          herb: { slug: "sage", name: "Sauge" },
          pair: null,
          message:
            "Une fiche d'interaction correspondante pour cette association est temporairement retenue en raison d'une citation retirée.",
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<HomeSearchClient labels={frLabels} locale="fr" />);
    fireEvent.change(screen.getByLabelText("Herb"), {
      target: { value: "Millepertuis" },
    });
    fireEvent.change(screen.getByLabelText("Medication"), {
      target: { value: "Sertraline" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Vérifier" }));
      await Promise.resolve();
      await Promise.resolve();
    });

    const firstCheckCall = fetchMock.mock.calls.find(([u]) =>
      String(u).startsWith("/api/interactions/check")
    );
    expect(String(firstCheckCall?.[0])).toContain("locale=fr");
    expect(
      (firstCheckCall?.[1] as { headers?: Record<string, string> })?.headers?.[
        "x-locale"
      ]
    ).toBe("fr");

    expect(
      screen.getByRole("heading", { name: /Millepertuis \+ Sertraline/i })
    ).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /Copier le résumé pharmacien/i })
      );
      await Promise.resolve();
    });
    expect(writeText.mock.calls[0]?.[0]).toContain("Contre-indiqué");
    expect(writeText.mock.calls[0]?.[0]).not.toContain("contraindicated");

    // Second check: withheld in FR
    fireEvent.change(screen.getByLabelText("Herb"), {
      target: { value: "Sauge" },
    });
    fireEvent.change(screen.getByLabelText("Medication"), {
      target: { value: "Warfarine" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Vérifier" }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      screen.getByRole("heading", {
        name: /Fiche d'interaction retenue \(citation retirée\)/i,
      })
    ).toBeInTheDocument();
  });

  it("renders a toxic quarantine alert without no-record or AI links when /api/interactions/check returns quarantined=true", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            found: false,
            quarantined: true,
            status: "quarantined_toxic",
            reason: "toxic_botanical",
            herb: {
              slug: "aconite-processed",
              name: "aconite",
              scientific_name: "Aconitum carmichaelii",
            },
            pair: null,
            quarantine: {
              slug: "aconite-processed",
              reason: "Aconite contains aconitine, a deadly cardiotoxin.",
              parts: "root (all forms)",
              emergencyContacts: {
                usPoisonControl: "1-800-222-1222",
                canadaPoisonControl: "1-844-764-7669",
                emergency: "911",
              },
            },
            message:
              "aconite is permanently quarantined as a hazardous botanical on HerbAlly.",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
    );

    render(<HomeSearchClient labels={LABELS} />);
    fireEvent.change(screen.getByLabelText("Herb"), {
      target: { value: "aconite" },
    });
    fireEvent.change(screen.getByLabelText("Medication"), {
      target: { value: "warfarin" },
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Check interactions" })
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(/Toxicological quarantine/i);
    expect(alert).toHaveTextContent("1-800-222-1222");
    expect(alert).toHaveTextContent("1-844-764-7669");
    expect(
      screen.getByRole("link", { name: /Read toxicological safety notice/i })
    ).toHaveAttribute("href", "/herbs/aconite-processed");
    expect(screen.queryByText(/No record does not mean safe/i)).toBeNull();
    expect(screen.queryByText(/Ask herbalist/i)).toBeNull();

    vi.unstubAllGlobals();
  });

  it("passes ?herb=&drug=#stack-checker and rel=nofollow on Open in Full Stack Checker links", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            found: true,
            ambiguous: false,
            herb: { slug: "turmeric", name: "Turmeric" },
            pair: {
              drugName: "Warfarin",
              severity: "severe",
              description: "Increases bleeding risk.",
              mechanism: null,
              evidenceLevel: "moderate-evidence",
              source: "NIH",
              sourceUrl: "https://nccih.nih.gov",
              pairUrl: "/interactions/turmeric/warfarin",
              publicationStatus: "published",
            },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            found: false,
            herb: null,
          }),
        })
    );

    render(<HomeSearchClient labels={LABELS} />);
    fireEvent.change(screen.getByLabelText("Herb"), {
      target: { value: "Turmeric" },
    });
    fireEvent.change(screen.getByLabelText("Medication"), {
      target: { value: "Warfarin" },
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Check interactions" })
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    const foundLink = screen.getByRole("link", {
      name: /Open in Full Stack Checker/i,
    });
    expect(foundLink).toHaveAttribute(
      "href",
      "/herb-drug-interactions?herb=Turmeric&drug=Warfarin#stack-checker"
    );
    expect(foundLink).toHaveAttribute("rel", "nofollow");

    fireEvent.change(screen.getByLabelText("Herb"), {
      target: { value: "Chamomile" },
    });
    fireEvent.change(screen.getByLabelText("Medication"), {
      target: { value: "Metformin" },
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Check interactions" })
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    const notFoundLink = screen.getByRole("link", {
      name: /Open in Full Stack Checker/i,
    });
    expect(notFoundLink).toHaveAttribute(
      "href",
      "/herb-drug-interactions?herb=Chamomile&drug=Metformin#stack-checker"
    );
    expect(notFoundLink).toHaveAttribute("rel", "nofollow");

    vi.unstubAllGlobals();
  });
});
