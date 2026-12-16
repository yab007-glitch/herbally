import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import type { ReactNode } from "react";

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string) => key,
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

import { writeSessionStack } from "@/lib/garden/regimen-sync";
import { StackChecker } from "../stack-checker";

const KEY = "herbally-my-stack-v1";

describe("StackChecker storage hardening", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("migrates legacy localStorage stack to sessionStorage and scrubs localStorage", () => {
    window.localStorage.setItem(
      KEY,
      JSON.stringify({ herbs: ["Ginger"], drugs: ["Warfarin"] })
    );

    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });

    expect(window.localStorage.getItem(KEY)).toBeNull();
    expect(window.sessionStorage.getItem(KEY)).toBe(
      JSON.stringify({ herbs: ["Ginger"], drugs: ["Warfarin"] })
    );
    expect(screen.getByText("Ginger")).toBeInTheDocument();
    expect(screen.getByText("Warfarin")).toBeInTheDocument();
  });

  it("persists stack updates in sessionStorage and clears both storages on clearAll", () => {
    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });

    fireEvent.click(screen.getByRole("button", { name: "loadSample" }));

    expect(window.localStorage.getItem(KEY)).toBeNull();
    expect(window.sessionStorage.getItem(KEY)).toContain("warfarin");

    fireEvent.click(screen.getByRole("button", { name: "clearAll" }));

    expect(window.sessionStorage.getItem(KEY)).toBeNull();
    expect(window.localStorage.getItem(KEY)).toBeNull();
  });
});

describe("StackChecker edit-after-result invalidation", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function renderAndRunSample() {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          checkedAt: "2026-11-24T12:00:00.000Z",
          locale: "en",
          herbs: [
            {
              input: "St. John's Wort",
              found: true,
              slug: "st-johns-wort",
              name: "St. John's Wort",
              scientificName: "Hypericum perforatum",
              pairCount: 1,
            },
          ],
          drugs: ["warfarin"],
          summary: {
            totalCombinations: 1,
            matchedCount: 1,
            unrecordedCount: 0,
            highestSeverity: "severe",
            unresolvedHerbs: [],
          },
          matches: [
            {
              herbInput: "St. John's Wort",
              herbSlug: "st-johns-wort",
              herbName: "St. John's Wort",
              drugInput: "warfarin",
              drugName: "Warfarin (Coumadin)",
              drugSlug: "warfarin",
              severity: "severe",
              description: "Reduces warfarin efficacy.",
              mechanism: null,
              evidenceLevel: "well-documented",
              source: "NIH",
              sourceUrl: null,
              pairUrl: "/interactions/st-johns-wort/warfarin",
            },
          ],
          unrecorded: [],
          stackAlerts: [],
        }),
      })
    );

    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });

    fireEvent.click(screen.getByRole("button", { name: "loadSample" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByText("Reduces warfarin efficacy.")).toBeInTheDocument();
  }

  it("invalidates stale results and wallet card when removing an herb or medication", async () => {
    await renderAndRunSample();

    // Open More export & print options disclosure, then open wallet card
    fireEvent.click(screen.getByText(/More export & print options/i));
    fireEvent.click(
      screen.getByRole("button", { name: /Foldable Wallet Card/i })
    );
    expect(screen.getByText(/Flagged pairs:/i)).toBeInTheDocument();

    // Remove Garlic -> stale result and wallet card must disappear immediately
    fireEvent.click(screen.getByRole("button", { name: "remove Garlic" }));
    expect(
      screen.queryByText("Reduces warfarin efficacy.")
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/Flagged pairs:/i)).not.toBeInTheDocument();
  });

  it("invalidates stale results when adding a term, typing draft, or loading sample", async () => {
    await renderAndRunSample();

    fireEvent.change(screen.getByPlaceholderText("herbPlaceholder"), {
      target: { value: "Turmeric" },
    });
    expect(
      screen.queryByText("Reduces warfarin efficacy.")
    ).not.toBeInTheDocument();

    // Re-check
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText("Reduces warfarin efficacy.")).toBeInTheDocument();

    // Removing a drug invalidates again
    fireEvent.click(screen.getByRole("button", { name: "remove warfarin" }));
    expect(
      screen.queryByText("Reduces warfarin efficacy.")
    ).not.toBeInTheDocument();
  });
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makeStackResponse(drug: string, description: string) {
  return {
    checkedAt: "2026-11-24T12:00:00.000Z",
    locale: "en" as const,
    herbs: [
      {
        input: "St. John's Wort",
        found: true,
        slug: "st-johns-wort",
        name: "St. John's Wort",
        scientificName: "Hypericum perforatum",
        pairCount: 1,
      },
    ],
    drugs: [drug],
    summary: {
      totalCombinations: 1,
      matchedCount: 1,
      unrecordedCount: 0,
      highestSeverity: "severe" as const,
      unresolvedHerbs: [],
    },
    matches: [
      {
        herbInput: "St. John's Wort",
        herbSlug: "st-johns-wort",
        herbName: "St. John's Wort",
        drugInput: drug,
        drugName: drug,
        drugSlug: drug.toLowerCase(),
        severity: "severe" as const,
        description,
        mechanism: null,
        evidenceLevel: "well-documented",
        source: "NIH",
        sourceUrl: null,
        pairUrl: `/interactions/st-johns-wort/${drug.toLowerCase()}`,
      },
    ],
    unrecorded: [],
    stackAlerts: [],
  };
}

describe("StackChecker in-flight request generation & ordering", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("ignores an older in-flight check when the user edits, removes, clears, or loads a sample before it resolves", async () => {
    const req1 = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    const fetchMock = vi.fn().mockReturnValueOnce(req1.promise);
    vi.stubGlobal("fetch", fetchMock);

    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });

    fireEvent.click(screen.getByRole("button", { name: "loadSample" }));
    fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
    expect(
      screen.getByRole("button", { name: "checkingButton" })
    ).toBeDisabled();

    // User edits draft while request is in flight -> invalidates and stops loading
    fireEvent.change(screen.getByPlaceholderText("herbPlaceholder"), {
      target: { value: "Turmeric" },
    });
    expect(screen.getByRole("button", { name: "checkButton" })).toBeEnabled();

    // Now the stale request resolves -> must NOT resurrect stale results
    await act(async () => {
      req1.resolve({
        ok: true,
        json: async () =>
          makeStackResponse("warfarin", "Stale warfarin result."),
      });
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      screen.queryByText("Stale warfarin result.")
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "checkButton" })).toBeEnabled();

    // Also test clearAll while in flight
    const req2 = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    fetchMock.mockReturnValueOnce(req2.promise);
    fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
    expect(
      screen.getByRole("button", { name: "checkingButton" })
    ).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "clearAll" }));

    await act(async () => {
      req2.resolve({
        ok: true,
        json: async () =>
          makeStackResponse("warfarin", "Cleared stale result."),
      });
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.queryByText("Cleared stale result.")).not.toBeInTheDocument();
  });

  it("ignores older out-of-order responses both when B finishes before A and when A finishes while B is pending", async () => {
    const reqA = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    const reqB = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    const fetchMock = vi
      .fn()
      .mockReturnValueOnce(reqA.promise)
      .mockReturnValueOnce(reqB.promise);
    vi.stubGlobal("fetch", fetchMock);

    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });

    // Request A
    fireEvent.click(screen.getByRole("button", { name: "loadSample" }));
    fireEvent.click(screen.getByRole("button", { name: "checkButton" }));

    // Edit input -> invalidates A -> start Request B
    fireEvent.change(screen.getByPlaceholderText("drugPlaceholder"), {
      target: { value: "aspirin" },
    });
    fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Case 1: B resolves first, then A resolves later
    await act(async () => {
      reqB.resolve({
        ok: true,
        json: async () => makeStackResponse("aspirin", "Fresh aspirin result."),
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText("Fresh aspirin result.")).toBeInTheDocument();

    await act(async () => {
      reqA.resolve({
        ok: true,
        json: async () =>
          makeStackResponse("warfarin", "Older warfarin result."),
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText("Fresh aspirin result.")).toBeInTheDocument();
    expect(
      screen.queryByText("Older warfarin result.")
    ).not.toBeInTheDocument();

    // Case 2: Request C followed by Request D; C resolves while D is still pending
    const reqC = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    const reqD = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    fetchMock
      .mockReturnValueOnce(reqC.promise)
      .mockReturnValueOnce(reqD.promise);

    fireEvent.change(screen.getByPlaceholderText("drugPlaceholder"), {
      target: { value: "digoxin" },
    });
    fireEvent.click(screen.getByRole("button", { name: "checkButton" }));

    fireEvent.change(screen.getByPlaceholderText("drugPlaceholder"), {
      target: { value: "cyclosporine" },
    });
    fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
    expect(
      screen.getByRole("button", { name: "checkingButton" })
    ).toBeDisabled();

    // C resolves while D is still pending -> C ignored AND loading stays true
    await act(async () => {
      reqC.resolve({
        ok: true,
        json: async () => makeStackResponse("digoxin", "Stale digoxin result."),
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.queryByText("Stale digoxin result.")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "checkingButton" })
    ).toBeDisabled();

    // D resolves -> D renders and loading finishes
    await act(async () => {
      reqD.resolve({
        ok: true,
        json: async () =>
          makeStackResponse("cyclosporine", "Final cyclosporine result."),
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText("Final cyclosporine result.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "checkButton" })).toBeEnabled();
  });

  it("renders a neutral info indicator (not green check) when no interactions match and puts PrintSafetyFooter inside .print-only", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          checkedAt: "2026-11-25T12:00:00.000Z",
          locale: "en",
          herbs: [
            {
              input: "Chamomile",
              found: true,
              slug: "chamomile",
              name: "Chamomile",
              scientificName: "Matricaria chamomilla",
              pairCount: 0,
            },
          ],
          drugs: ["Metformin"],
          summary: {
            totalCombinations: 1,
            matchedCount: 0,
            unrecordedCount: 1,
            conflictCount: 0,
            hasConflicts: false,
            highestSeverity: null,
          },
          herbsWithNoRecords: ["Chamomile"],
          stackAlerts: [],
          matches: [],
          conflicts: [],
          unrecorded: [
            {
              herbInput: "Chamomile",
              herbSlug: "chamomile",
              herbName: "Chamomile",
              drugInput: "Metformin",
            },
          ],
        }),
      })
    );

    const { container } = render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });

    fireEvent.click(screen.getByRole("button", { name: "loadSample" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      container.querySelector('[data-testid="stack-empty-info-icon"]')
    ).toBeInTheDocument();
    expect(
      container.querySelector(".lucide-circle-check-big")
    ).not.toBeInTheDocument();

    const footerAside = screen.getByLabelText("Printed safety notice");
    expect(footerAside.closest(".print-only")).toBeInTheDocument();
    expect(footerAside.textContent).toMatch(/adults aged 18\+/i);

    vi.unstubAllGlobals();
  });

  it("renders publication-status badges, summary banner, and status filter on stack results", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          checkedAt: "2026-11-25T12:00:00.000Z",
          locale: "en",
          herbs: [
            {
              input: "St. John's Wort",
              found: true,
              slug: "st-johns-wort",
              name: "St. John's Wort",
              scientificName: "Hypericum perforatum",
              pairCount: 2,
            },
          ],
          drugs: ["warfarin", "sertraline"],
          summary: {
            totalCombinations: 2,
            matchedCount: 2,
            unrecordedCount: 0,
            conflictCount: 0,
            hasConflicts: false,
            highestSeverity: "contraindicated",
            unresolvedHerbs: [],
          },
          matches: [
            {
              herbInput: "St. John's Wort",
              herbSlug: "st-johns-wort",
              herbName: "St. John's Wort",
              drugInput: "warfarin",
              drugName: "Warfarin",
              drugSlug: "warfarin",
              severity: "severe",
              description: "Published warfarin interaction.",
              mechanism: null,
              evidenceLevel: "well-documented",
              source: "NIH",
              sourceUrl: null,
              pairUrl: "/interactions/st-johns-wort/warfarin",
              publicationStatus: "published",
            },
            {
              herbInput: "St. John's Wort",
              herbSlug: "st-johns-wort",
              herbName: "St. John's Wort",
              drugInput: "sertraline",
              drugName: "Sertraline",
              drugSlug: "sertraline",
              severity: "contraindicated",
              description: "Legacy sertraline interaction.",
              mechanism: null,
              evidenceLevel: "moderate-evidence",
              source: "Legacy",
              sourceUrl: null,
              pairUrl: "/interactions/st-johns-wort/sertraline",
              publicationStatus: "legacy_unreviewed",
            },
          ],
          conflicts: [],
          unrecorded: [],
          stackAlerts: [],
        }),
      })
    );

    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });

    fireEvent.click(screen.getByRole("button", { name: "loadSample" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      screen.getByText("Published · Clinician-reviewed")
    ).toBeInTheDocument();
    expect(screen.getByText("Unreviewed legacy")).toBeInTheDocument();
    expect(screen.getByText(/Mixed publication status:/i)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Clinician-reviewed \(1\)/i })
    );
    expect(
      screen.getByText("Published warfarin interaction.")
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Legacy sertraline interaction.")
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Unreviewed legacy \(1\)/i })
    );
    expect(
      screen.queryByText("Published warfarin interaction.")
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Legacy sertraline interaction.")
    ).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it("distinguishes quarantined_collision from unreviewed legacy filters and renders withheld retracted_hold section", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          checkedAt: "2026-11-25T12:00:00.000Z",
          locale: "en",
          herbs: [
            {
              input: "Sage",
              found: true,
              slug: "sage",
              name: "Sage",
              scientificName: "Salvia officinalis",
              pairCount: 2,
            },
          ],
          drugs: ["anticonvulsants", "warfarin"],
          summary: {
            totalCombinations: 2,
            matchedCount: 0,
            unrecordedCount: 0,
            withheldCount: 1,
            conflictCount: 1,
            hasConflicts: true,
            highestSeverity: null,
            unresolvedHerbs: [],
          },
          matches: [],
          conflicts: [
            {
              herbInput: "Sage",
              herbSlug: "sage",
              herbName: "Sage",
              drugInput: "anticonvulsants",
              drugSlug: "anticonvulsants",
              pairUrl: "/interactions/sage/anticonvulsants",
              records: [
                {
                  herbInput: "Sage",
                  herbSlug: "sage",
                  herbName: "Sage",
                  drugInput: "anticonvulsants",
                  drugName: "Anticonvulsants",
                  drugSlug: "anticonvulsants",
                  severity: "severe",
                  description: "Quarantined collision stack record.",
                  mechanism: null,
                  evidenceLevel: "A",
                  source: "NIH",
                  sourceUrl: null,
                  pairUrl: "/interactions/sage/anticonvulsants",
                  publicationStatus: "quarantined_collision",
                },
                {
                  herbInput: "Sage",
                  herbSlug: "sage",
                  herbName: "Sage",
                  drugInput: "anticonvulsants",
                  drugName: "Anticonvulsants (Phenytoin)",
                  drugSlug: "anticonvulsants",
                  severity: "moderate",
                  description: "Legacy unreviewed stack record.",
                  mechanism: null,
                  evidenceLevel: "B",
                  source: "Legacy",
                  sourceUrl: null,
                  pairUrl: "/interactions/sage/anticonvulsants",
                  publicationStatus: "legacy_unreviewed",
                },
              ],
            },
          ],
          withheld: [
            {
              herbInput: "Sage",
              herbSlug: "sage",
              herbName: "Sage",
              drugInput: "warfarin",
              status: "withheld",
              reason: "retracted_hold",
            },
          ],
          unrecorded: [],
          stackAlerts: [],
        }),
      })
    );

    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });

    fireEvent.click(screen.getByRole("button", { name: "loadSample" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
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
      screen.getByText("Quarantined collision stack record.")
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Legacy unreviewed stack record.")
    ).not.toBeInTheDocument();

    fireEvent.click(unrevBtn);
    expect(
      screen.queryByText("Quarantined collision stack record.")
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Legacy unreviewed stack record.")
    ).toBeInTheDocument();

    expect(
      screen.getByText(/Withheld interaction records \(retracted citation\)/i)
    ).toBeInTheDocument();
    expect(screen.getByText("Sage + warfarin")).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it("handles missing drugInput or drugName in API matches without crashing (HERBALLY-1J)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          checkedAt: "2026-11-28T12:00:00.000Z",
          locale: "en",
          herbs: [
            {
              input: "Turmeric",
              found: true,
              slug: "turmeric",
              name: "Turmeric",
              scientificName: "Curcuma longa",
              pairCount: 1,
            },
          ],
          drugs: ["warfarin"],
          summary: {
            totalCombinations: 1,
            matchedCount: 1,
            unrecordedCount: 0,
            highestSeverity: "severe",
            unresolvedHerbs: [],
          },
          matches: [
            {
              herbInput: "Turmeric",
              herbSlug: "turmeric",
              herbName: "Turmeric",
              drugInput: undefined,
              drugName: "Warfarin",
              drugSlug: "warfarin",
              severity: "severe",
              description: "Additive bleeding risk.",
              mechanism: null,
              evidenceLevel: "moderate-evidence",
              source: "NCCIH",
              sourceUrl: "https://www.nccih.nih.gov/",
              publicationStatus: "legacy_unreviewed",
              pairUrl: "/interactions/turmeric/warfarin",
            },
          ],
          unrecorded: [],
          stackAlerts: [],
        }),
      })
    );

    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });

    fireEvent.click(screen.getByRole("button", { name: "loadSample" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByText(/Warfarin/)).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it("supports ARIA combobox brand-name medication autocomplete and one-click Copy pharmacist summary", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => makeStackResponse("Apixaban", "Bleeding risk."),
      })
    );

    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });

    const drugInput = screen.getByPlaceholderText("drugPlaceholder");
    expect(drugInput).toHaveAttribute("role", "combobox");
    fireEvent.focus(drugInput);
    fireEvent.change(drugInput, { target: { value: "Eliquis" } });

    const listbox = screen.getByRole("listbox", {
      name: "Medication suggestions",
    });
    expect(listbox).toBeInTheDocument();
    const option = screen.getByRole("option", { name: /Apixaban/i });
    expect(option).toHaveTextContent("Eliquis");

    // Keyboard ArrowDown + Enter selects the highlighted canonical drug
    fireEvent.keyDown(drugInput, { key: "ArrowDown" });
    fireEvent.keyDown(drugInput, { key: "Enter" });
    expect(screen.getByText("Apixaban")).toBeInTheDocument();

    // Add herb and run check
    fireEvent.change(screen.getByPlaceholderText("herbPlaceholder"), {
      target: { value: "Turmeric" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });

    const copyBtn = screen.getByRole("button", {
      name: /Copy pharmacist summary/i,
    });
    await act(async () => {
      fireEvent.click(copyBtn);
      await Promise.resolve();
    });

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0]?.[0]).toContain("Apixaban");
    expect(
      screen.getByText("Pharmacist summary copied to clipboard.")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^Copied$/i })
    ).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it("orders stack results as highest concern -> safe next step -> caveats -> pairs -> details, focuses result heading, collapses extra exports, and fixes copy issues", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          checkedAt: "2026-11-30T13:00:00.000Z",
          locale: "en",
          herbs: [
            {
              input: "St. John's Wort",
              found: true,
              slug: "st-johns-wort",
              name: "St. John's Wort",
              scientificName: "Hypericum perforatum",
              pairCount: 1,
            },
            {
              input: "Ginkgo",
              found: true,
              slug: "ginkgo-biloba",
              name: "Ginkgo biloba",
              scientificName: "Ginkgo biloba",
              pairCount: 1,
            },
          ],
          drugs: ["sertraline", "aspirin"],
          summary: {
            totalCombinations: 4,
            matchedCount: 2,
            unrecordedCount: 2,
            highestSeverity: "contraindicated",
            unresolvedHerbs: [],
          },
          matches: [
            {
              herbInput: "St. John's Wort",
              herbSlug: "st-johns-wort",
              herbName: "St. John's Wort",
              drugInput: "sertraline",
              drugName: "Sertraline (Zoloft)",
              drugSlug: "sertraline",
              severity: "contraindicated",
              description: "Serotonin syndrome hazard.",
              mechanism: "Additive serotonin reuptake inhibition.",
              evidenceLevel: "well-documented",
              source:
                "PubMed — Br J Clin Pharmacol 2004: Effect of St John's wort and ginseng on the pharmacokinetics and pharmacodynamics of warfa",
              sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/15089812/",
              pairUrl: "/interactions/st-johns-wort/sertraline",
              publicationStatus: "legacy_unreviewed",
            },
            {
              herbInput: "Ginkgo",
              herbSlug: "ginkgo-biloba",
              herbName: "Ginkgo biloba",
              drugInput: "aspirin",
              drugName: "Aspirin",
              drugSlug: "aspirin",
              severity: "moderate",
              description: "Additive bleeding risk.",
              mechanism: "PAF antagonism.",
              evidenceLevel: "moderate-evidence",
              source:
                "PubMed — Drug Des Devel Ther 2021: The Synergistic Effect of Ginkgo biloba Extract 50 and Aspirin Against Platelet Aggregatio",
              sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/34429584/",
              pairUrl: "/interactions/ginkgo-biloba/aspirin",
              publicationStatus: "legacy_unreviewed",
            },
          ],
          conflicts: [],
          withheld: [],
          unrecorded: [
            {
              herbInput: "St. John's Wort",
              herbSlug: "st-johns-wort",
              herbName: "St. John's Wort",
              drugInput: "aspirin",
            },
            {
              herbInput: "Ginkgo",
              herbSlug: "ginkgo-biloba",
              herbName: "Ginkgo biloba",
              drugInput: "sertraline",
            },
          ],
          stackAlerts: [
            {
              code: "bleeding_overlap",
              severity: "severe",
              title: "Cumulative bleeding / antiplatelet load",
              herbs: ["Ginkgo"],
              message: "Additive antiplatelet mechanism.",
            },
          ],
        }),
      })
    );

    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });

    // Editing inputs does not steal focus
    const herbInput = screen.getByPlaceholderText("herbPlaceholder");
    act(() => {
      herbInput.focus();
    });
    fireEvent.change(herbInput, { target: { value: "Ginkgo" } });
    expect(document.activeElement).toBe(herbInput);

    fireEvent.click(screen.getByRole("button", { name: "loadSample" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });

    const heading = screen.getByRole("heading", {
      name: /Highest concern:/i,
    });
    expect(heading).toHaveAttribute("tabindex", "-1");
    expect(document.activeElement).toBe(heading);

    const copyBtn = screen.getByRole("button", {
      name: /Copy pharmacist summary/i,
    });
    const moreExportsSummary = screen.getByText(/More export & print options/i);
    const moreExportsDetails = moreExportsSummary.closest("details");
    expect(moreExportsDetails).not.toBeNull();
    expect(moreExportsDetails).not.toHaveAttribute("open");
    expect(copyBtn.className).toContain("min-h-11");
    expect(moreExportsSummary.className).toContain("min-h-11");

    const unrecordedHeading = screen.getByText(
      /No record does not mean safe\. This is not clinical clearance\./i
    );
    const pairsHeading = screen.getByRole("heading", {
      name: "matchesHeading",
    });
    const footerNote = screen.getByText("clinicalFooterNote");

    // Verify strict order: highest concern -> primary handoff -> more exports -> caveats -> pairs -> footer
    expect(
      heading.compareDocumentPosition(copyBtn) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      copyBtn.compareDocumentPosition(moreExportsSummary) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      moreExportsSummary.compareDocumentPosition(unrecordedHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      unrecordedHeading.compareDocumentPosition(pairsHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      pairsHeading.compareDocumentPosition(footerNote) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    // No duplicated medication text Sertraline (Zoloft) (sertraline)
    expect(screen.getByText("Sertraline (Zoloft)")).toBeInTheDocument();
    expect(screen.queryByText("(sertraline)")).not.toBeInTheDocument();

    // No truncated citations
    expect(
      screen.getByText("PubMed — Drug Des Devel Ther 2021 (PMID 34429584)")
    ).toBeInTheDocument();
    expect(
      screen.getByText("PubMed — Br J Clin Pharmacol 2004 (PMID 15089812)")
    ).toBeInTheDocument();
    expect(screen.queryByText(/Aggregatio/)).not.toBeInTheDocument();
    expect(screen.queryByText(/warfa\b/)).not.toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it("leads unrecorded-only stack result with 'No record does not mean safe. This is not clinical clearance.' and primary Copy action", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          checkedAt: "2026-11-30T13:00:00.000Z",
          locale: "en",
          herbs: [
            {
              input: "Basil",
              found: true,
              slug: "basil",
              name: "Basil",
              scientificName: "Ocimum basilicum",
              pairCount: 0,
            },
          ],
          drugs: ["Acetaminophen"],
          summary: {
            totalCombinations: 1,
            matchedCount: 0,
            unrecordedCount: 1,
            highestSeverity: null,
            unresolvedHerbs: [],
          },
          matches: [],
          conflicts: [],
          withheld: [],
          unrecorded: [
            {
              herbInput: "Basil",
              herbSlug: "basil",
              herbName: "Basil",
              drugInput: "Acetaminophen",
            },
          ],
          stackAlerts: [],
        }),
      })
    );

    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });

    fireEvent.click(screen.getByRole("button", { name: "loadSample" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });

    const heading = screen.getByRole("heading", {
      name: /No record does not mean safe\. This is not clinical clearance\./i,
    });
    expect(heading).toHaveAttribute("tabindex", "-1");
    expect(document.activeElement).toBe(heading);
    expect(
      screen.getByRole("button", { name: /Copy pharmacist summary/i })
    ).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it("never announces Copied when clipboard is undefined or rejects, opens preview fallback, and leads unrecorded-only brief with safety warning before metadata", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          checkedAt: "2026-11-30T13:00:00.000Z",
          locale: "en",
          herbs: [
            {
              input: "Basil",
              found: true,
              slug: "basil",
              name: "Basil",
              scientificName: "Ocimum basilicum",
              pairCount: 0,
            },
          ],
          drugs: ["Acetaminophen"],
          summary: {
            totalCombinations: 1,
            matchedCount: 0,
            unrecordedCount: 1,
            highestSeverity: null,
            unresolvedHerbs: [],
          },
          matches: [],
          conflicts: [],
          withheld: [],
          unrecorded: [
            {
              herbInput: "Basil",
              herbSlug: "basil",
              herbName: "Basil",
              drugInput: "Acetaminophen",
            },
          ],
          stackAlerts: [],
        }),
      })
    );

    // 1. Clipboard undefined -> must NOT announce copied and must open brief preview
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: undefined,
    });

    const { unmount } = render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });
    fireEvent.click(screen.getByRole("button", { name: "loadSample" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /Copy pharmacist summary/i })
      );
      await Promise.resolve();
    });

    expect(screen.queryByRole("button", { name: /^Copied$/i })).toBeNull();
    expect(
      screen.getByText(/Could not copy automatically/i)
    ).toBeInTheDocument();
    const preview = screen.getByLabelText("Consultation brief preview");
    expect(preview).toBeInTheDocument();
    const previewText = preview.querySelector("pre")?.textContent ?? "";
    const titleIdx = previewText.indexOf(
      "HERBALLY — EDUCATIONAL SCREENING SUMMARY"
    );
    const warnIdx = previewText.indexOf(
      "No record does not mean safe. This is not clinical clearance."
    );
    const tsIdx = previewText.indexOf("Generated (UTC):");
    expect(titleIdx).toBeGreaterThanOrEqual(0);
    expect(warnIdx).toBeGreaterThan(titleIdx);
    expect(warnIdx).toBeLessThan(tsIdx);
    unmount();

    // 2. Clipboard writeText rejected -> must NOT announce copied and must open brief preview
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: vi.fn().mockRejectedValue(new Error("Permission denied")),
      },
    });
    const { unmount: unmount2 } = render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });
    fireEvent.click(screen.getByRole("button", { name: "loadSample" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /Copy pharmacist summary/i })
      );
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.queryByRole("button", { name: /^Copied$/i })).toBeNull();
    expect(
      screen.getByLabelText("Consultation brief preview")
    ).toBeInTheDocument();
    unmount2();

    // 3. Clipboard writeText resolved -> announces copied and omits preview
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });
    fireEvent.click(screen.getByRole("button", { name: "loadSample" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /Copy pharmacist summary/i })
      );
      await Promise.resolve();
    });
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("button", { name: /^Copied$/i })
    ).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it("loads non-dangerous Garden herbs for import even when sessionStorage is empty", () => {
    window.localStorage.setItem(
      "herbally-garden",
      JSON.stringify([
        {
          slug: "ginger",
          name: "Ginger",
          scientific_name: "Zingiber officinale",
          savedAt: "2026-11-24T00:00:00.000Z",
        },
        {
          slug: "monkshood",
          name: "Monkshood",
          scientific_name: "Aconitum napellus",
          savedAt: "2026-11-24T00:00:00.000Z",
        },
      ])
    );

    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });

    const importBtn = screen.getByRole("button", {
      name: /Import My Garden \(1\)/i,
    });
    fireEvent.click(importBtn);

    expect(screen.getByText("Ginger")).toBeInTheDocument();
    expect(screen.queryByText("Monkshood")).toBeNull();
  });

  it("displays an urgent toxic quarantine banner and matrix notice when stack includes a quarantined botanical", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            checkedAt: "2026-12-05T00:00:00Z",
            locale: "en",
            herbs: [
              {
                input: "aconite",
                found: true,
                slug: "aconite-processed",
                name: "Processed Aconite",
                scientificName: "Aconitum carmichaelii",
                pairCount: 0,
                isDangerous: true,
              },
            ],
            drugs: ["Warfarin"],
            summary: {
              totalCombinations: 1,
              matchedCount: 0,
              unrecordedCount: 0,
              withheldCount: 0,
              quarantinedCount: 1,
              conflictCount: 0,
              hasConflicts: false,
              highestSeverity: null,
              unresolvedHerbs: [],
            },
            matches: [],
            conflicts: [],
            quarantinedHerbs: [
              {
                herbInput: "aconite",
                herbSlug: "aconite-processed",
                herbName: "Processed Aconite",
                reason: "Aconite contains aconitine, a deadly cardiotoxin.",
                parts: "root (all forms)",
                emergencyContacts: {
                  usPoisonControl: "1-800-222-1222",
                  canadaPoisonControl: "1-844-764-7669",
                  emergency: "911",
                },
              },
            ],
            withheld: [],
            unrecorded: [],
            stackAlerts: [],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
    );

    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });
    fireEvent.click(screen.getByRole("button", { name: "loadSample" }));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      screen.getByRole("heading", {
        name: /Quarantined toxic botanical in stack/i,
      })
    ).toBeInTheDocument();
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("1-800-222-1222");
    expect(alert).toHaveTextContent("Processed Aconite");
    expect(screen.queryByText(/No record does not mean safe/i)).toBeNull();

    // Open Foldable Wallet Card and verify quarantined warning renders directly inside it
    fireEvent.click(
      screen.getByRole("button", { name: /Foldable Wallet Card/i })
    );
    expect(
      screen.getByText(/TOXIC QUARANTINE ALERT — DO NOT CONSUME/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Quebec CAPQ 1-800-463-5060/i)).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it("provides debounced ARIA herb combobox while preserving immediate Enter add when no suggestion is highlighted", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: "h-1",
          slug: "st-johns-wort",
          name: "St. John's Wort",
          scientific_name: "Hypericum perforatum",
          isDangerous: false,
        },
      ],
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });

    const herbInput = screen.getByPlaceholderText("herbPlaceholder");
    expect(herbInput).toHaveAttribute("role", "combobox");

    // 1. Immediate Enter without waiting adds typed herb directly without consuming debounce fetch
    fireEvent.focus(herbInput);
    fireEvent.change(herbInput, { target: { value: "Basil" } });
    fireEvent.keyDown(herbInput, { key: "Enter" });
    expect(screen.getByText("Basil")).toBeInTheDocument();

    // 2. Typing >=2 chars and letting 200ms debounce fire opens listbox and supports ArrowDown + Enter
    fireEvent.focus(herbInput);
    fireEvent.change(herbInput, { target: { value: "St. John" } });
    await act(async () => {
      vi.advanceTimersByTime(220);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      screen.getByRole("listbox", { name: "Herb suggestions" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: /St\. John's Wort/i })
    ).toBeInTheDocument();
    fireEvent.keyDown(herbInput, { key: "ArrowDown" });
    fireEvent.keyDown(herbInput, { key: "Enter" });
    expect(screen.getByText("St. John's Wort")).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it("parses plural ?herbs=&drugs= query params, reacts to SESSION_STACK_EVENT, and hides 0-count single-bucket filter pills", async () => {
    window.history.replaceState(
      null,
      "",
      "/herb-drug-interactions?herbs=Turmeric,Ginger&drugs=Warfarin,Aspirin"
    );

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...makeStackResponse("Warfarin", "May increase bleeding risk."),
          matches: [
            {
              herbInput: "Turmeric",
              herbSlug: "turmeric",
              herbName: "Turmeric",
              drugInput: "Warfarin",
              drugName: "Warfarin",
              drugSlug: "warfarin",
              severity: "severe",
              description: "May increase bleeding risk.",
              mechanism: null,
              evidenceLevel: "moderate-evidence",
              source: "Legacy",
              sourceUrl: null,
              pairUrl: "/interactions/turmeric/warfarin",
              publicationStatus: "legacy_unreviewed",
            },
          ],
        }),
      })
    );

    render(<StackChecker />);
    act(() => {
      vi.runAllTimers();
    });

    expect(screen.getByText("Turmeric")).toBeInTheDocument();
    expect(screen.getByText("Ginger")).toBeInTheDocument();
    expect(screen.getByText("Warfarin")).toBeInTheDocument();
    expect(screen.getByText("Aspirin")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByText("May increase bleeding risk.")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Clinician-reviewed \(0\)/i })
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: /Unreviewed legacy \(1\)/i })
    ).toBeNull();

    // Verify same-page SESSION_STACK_EVENT updates StackChecker immediately
    act(() => {
      writeSessionStack(["Valerian"], ["Alprazolam"]);
    });
    expect(screen.getByText("Valerian")).toBeInTheDocument();
    expect(screen.getByText("Alprazolam")).toBeInTheDocument();

    window.history.replaceState(null, "", "/");
    vi.unstubAllGlobals();
  });

  it("hydrates from a client-only #s=v1: fragment, scrubs the address bar hash, auto-runs check, and renders Wallet Card QR + pharmacist share link without writing localStorage", async () => {
    const { encodeStackShareFragment, decodeStackShareFragment } =
      await import("@/lib/interactions/stack-share-hash");
    const fragment = encodeStackShareFragment({
      herbs: ["St. John's Wort"],
      drugs: ["Warfarin"],
    });

    window.history.replaceState(null, "", `/${fragment}`);
    expect(window.location.hash).toBe(fragment);

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ...makeStackResponse("Warfarin", "Strong CYP3A4 induction warning."),
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    render(<StackChecker />);
    await act(async () => {
      vi.runAllTimers();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(window.location.hash).toBe("");
    expect(window.location.search).toBe("");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/interactions/check-stack",
      expect.objectContaining({ method: "POST" })
    );
    expect(
      screen.getByText("Strong CYP3A4 induction warning.")
    ).toBeInTheDocument();
    expect(window.localStorage.getItem(KEY)).toBeNull();
    expect(
      window.localStorage.getItem("herbally-last-checked-dataset-version")
    ).toBe("3.16.0");
    expect(window.localStorage.length).toBe(1);

    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /Copy pharmacist link/i })
      );
      await Promise.resolve();
    });

    expect(writeTextMock).toHaveBeenCalledTimes(1);
    const copiedUrl = String(writeTextMock.mock.calls[0]?.[0] ?? "");
    expect(copiedUrl).toMatch(
      /^https:\/\/herbally\.app\/herb-drug-interactions#s=v1:/
    );
    expect(copiedUrl).not.toContain("?herb");
    const hashPart = copiedUrl.slice(copiedUrl.indexOf("#"));
    expect(decodeStackShareFragment(hashPart)).toEqual({
      herbs: ["St. John's Wort"],
      drugs: ["Warfarin"],
    });

    fireEvent.click(screen.getByText(/More export & print options/i));
    fireEvent.click(
      screen.getByRole("button", { name: /Foldable Wallet Card/i })
    );

    expect(
      screen.getByRole("img", {
        name: /Wallet card QR code to reopen HerbAlly screening/i,
      })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/v3\.16\.0/i).length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText(/0\/655 clinician-signed/i).length
    ).toBeGreaterThanOrEqual(1);

    window.history.replaceState(null, "", "/");
  });
});
