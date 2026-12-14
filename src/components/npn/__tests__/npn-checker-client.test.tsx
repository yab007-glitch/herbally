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

import { NpnCheckerClient } from "../npn-checker-client";

describe("NpnCheckerClient partial failure UI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
  });

  it("displays a partial-record warning and explicit risks-unavailable alert when Health Canada risks fail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          npn: "80000001",
          lnhpdId: 123,
          locale: "en",
          productName: "Flax Oil",
          companyName: "Test Co",
          dosageForm: "Capsule",
          submissionType: null,
          licenceDate: null,
          revisedDate: null,
          status: { active: true, label: "Active" },
          ingredients: [],
          purposes: [],
          risks: [],
          doses: [],
          sourceUrl:
            "https://health-products.canada.ca/lnhpd-bdpsnh/info?licence=80000001",
          partial: true,
          unavailableSections: ["risks"],
          sectionStatus: {
            ingredients: "ok",
            purposes: "ok",
            risks: "unavailable",
            doses: "ok",
          },
          herbMatchingUnavailable: false,
        }),
      })
    );

    render(<NpnCheckerClient />);
    fireEvent.change(screen.getByLabelText("inputLabel"), {
      target: { value: "80000001" },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "searchButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });

    const alerts = screen.getAllByRole("alert");
    expect(alerts.length).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByText(/Official Health Canada cautions and risk statements/i)
    ).toBeInTheDocument();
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

function makeNpnPayload(
  npn: string,
  productName: string,
  matchedHerbName?: string
) {
  return {
    npn,
    lnhpdId: Number(npn),
    locale: "en" as const,
    productName,
    companyName: "Test Co",
    dosageForm: "Capsule",
    submissionType: null,
    licenceDate: null,
    revisedDate: null,
    status: { active: true, label: "Active" },
    ingredients: matchedHerbName
      ? [
          {
            name: matchedHerbName,
            cleanedName: matchedHerbName,
            quantity: 500,
            unit: "mg",
            potencyAmount: null,
            potencyConstituent: null,
            potencyUnit: null,
            dhe: null,
            dheUnit: null,
            extractType: null,
            sourceMaterial: null,
            matchedHerb: {
              slug: matchedHerbName.toLowerCase(),
              name: matchedHerbName,
              scientificName: "Testus plantus",
              interactionCount: 1,
            },
          },
        ]
      : [],
    purposes: [],
    risks: [],
    doses: [],
    sourceUrl: `https://health-products.canada.ca/lnhpd-bdpsnh/info?licence=${npn}`,
    partial: false,
    unavailableSections: [],
    sectionStatus: {
      ingredients: "ok" as const,
      purposes: "ok" as const,
      risks: "ok" as const,
      doses: "ok" as const,
    },
    herbMatchingUnavailable: false,
  };
}

describe("NpnCheckerClient stale-state and race-condition protection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
  });

  it("clears prior product data when a second lookup fails (network throw)", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => makeNpnPayload("80000001", "First Flax Product"),
      })
      .mockRejectedValueOnce(new Error("Network error"));
    vi.stubGlobal("fetch", fetchMock);

    render(<NpnCheckerClient />);
    fireEvent.change(screen.getByLabelText("inputLabel"), {
      target: { value: "80000001" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "searchButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText("First Flax Product")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("inputLabel"), {
      target: { value: "80010538" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "searchButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.queryByText("First Flax Product")).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("ignores older out-of-order NPN lookup responses", async () => {
    const req1 = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    const req2 = deferred<{ ok: boolean; json: () => Promise<unknown> }>();
    const fetchMock = vi
      .fn()
      .mockReturnValueOnce(req1.promise)
      .mockReturnValueOnce(req2.promise);
    vi.stubGlobal("fetch", fetchMock);

    render(<NpnCheckerClient />);

    // Start lookup 1 via sample button
    fireEvent.click(screen.getByRole("button", { name: /80000001/ }));
    // Start lookup 2 via sample button before lookup 1 resolves
    fireEvent.click(screen.getByRole("button", { name: /80010538/ }));

    // Lookup 2 resolves first
    await act(async () => {
      req2.resolve({
        ok: true,
        json: async () => makeNpnPayload("80010538", "Newer Greens Product"),
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText("Newer Greens Product")).toBeInTheDocument();

    // Lookup 1 resolves late -> must NOT overwrite Newer Greens Product
    await act(async () => {
      req1.resolve({
        ok: true,
        json: async () => makeNpnPayload("80000001", "Older Flax Product"),
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText("Newer Greens Product")).toBeInTheDocument();
    expect(screen.queryByText("Older Flax Product")).not.toBeInTheDocument();
  });

  it("clears stale medication matches immediately on medication edit and ignores late in-flight med checks", async () => {
    const medDeferred = deferred<{
      ok: boolean;
      json: () => Promise<unknown>;
    }>();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () =>
          makeNpnPayload("80000001", "Flax Product", "Flaxseed"),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          matches: [
            {
              herbName: "Flaxseed",
              herbSlug: "flaxseed",
              drugName: "Warfarin",
              severity: "moderate",
              description: "Old warfarin match.",
              pairUrl: "/interactions/flaxseed/warfarin",
            },
          ],
          unrecorded: [],
        }),
      })
      .mockReturnValueOnce(medDeferred.promise);
    vi.stubGlobal("fetch", fetchMock);

    render(<NpnCheckerClient />);
    fireEvent.click(screen.getByRole("button", { name: /80000001/ }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    const medInput = screen.getByPlaceholderText("medCheckPlaceholder");
    fireEvent.change(medInput, { target: { value: "warfarin" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkMedButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText("Old warfarin match.")).toBeInTheDocument();

    // Editing medication clears stale match immediately
    fireEvent.change(medInput, { target: { value: "aspirin" } });
    expect(screen.queryByText("Old warfarin match.")).not.toBeInTheDocument();

    // Start second med check, then edit medInput while pending
    fireEvent.click(screen.getByRole("button", { name: "checkMedButton" }));
    fireEvent.change(medInput, { target: { value: "ibuprofen" } });

    await act(async () => {
      medDeferred.resolve({
        ok: true,
        json: async () => ({
          matches: [
            {
              herbName: "Flaxseed",
              herbSlug: "flaxseed",
              drugName: "Aspirin",
              severity: "moderate",
              description: "Stale aspirin match.",
              pairUrl: "/interactions/flaxseed/aspirin",
            },
          ],
          unrecorded: [],
        }),
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.queryByText("Stale aspirin match.")).not.toBeInTheDocument();
  });

  it("warns when a bottle has >10 matched botanicals and surfaces withheld holds + stackAlerts without showing no-matches reassurance", async () => {
    const twelveHerbs = Array.from({ length: 12 }, (_, idx) => ({
      name: `Herb${idx + 1}`,
      cleanedName: `Herb${idx + 1}`,
      quantity: 100,
      unit: "mg",
      potencyAmount: null,
      potencyConstituent: null,
      potencyUnit: null,
      dhe: null,
      dheUnit: null,
      extractType: null,
      sourceMaterial: null,
      matchedHerb: {
        slug: `herb-${idx + 1}`,
        name: `Herb${idx + 1}`,
        scientificName: `Botanical ${idx + 1}`,
        interactionCount: 1,
      },
    }));
    const payload12 = {
      ...makeNpnPayload("80010538", "Multi Herb Greens"),
      ingredients: twelveHerbs,
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => payload12,
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          matches: [],
          withheld: [
            {
              herbInput: "Herb1",
              herbSlug: "herb-1",
              herbName: "Herb1",
              drugInput: "warfarin",
              status: "withheld",
              reason: "retracted_hold",
            },
          ],
          stackAlerts: [
            {
              code: "bleeding_overlap",
              severity: "severe",
              herbs: ["Herb1", "Herb2"],
              title: "Cumulative bleeding overlap",
              message: "Multiple herbs may increase bleeding tendency.",
            },
          ],
          unrecorded: [],
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<NpnCheckerClient />);
    fireEvent.click(screen.getByRole("button", { name: /80010538/ }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      screen.getByText(
        /Unchecked botanicals in this bottle \(Herb11, Herb12\)/i
      )
    ).toBeInTheDocument();

    const medInput = screen.getByLabelText("medCheckPlaceholder");
    fireEvent.change(medInput, { target: { value: "warfarin" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkMedButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByText("Cumulative bleeding overlap")).toBeInTheDocument();
    expect(
      screen.getByText(/Interaction summary withheld/i)
    ).toBeInTheDocument();
    expect(screen.queryByText("medCheckNoMatches")).not.toBeInTheDocument();
  });

  it("autofills session medications, toggles My Garden saving, and syncs bottle herbs to Stack Checker", async () => {
    window.localStorage.clear();
    window.sessionStorage.setItem(
      "herbally-my-stack-v1",
      JSON.stringify({ herbs: [], drugs: ["Warfarin", "Sertraline"] })
    );

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          npn: "80000001",
          lnhpdId: 123,
          locale: "en",
          productName: "Botanical Blend",
          companyName: "Test Co",
          dosageForm: "Capsule",
          submissionType: null,
          licenceDate: null,
          revisedDate: null,
          status: { active: true, label: "Active" },
          ingredients: [
            {
              name: "Curcuma longa",
              cleanedName: "Turmeric",
              quantity: 500,
              unit: "mg",
              potencyAmount: null,
              potencyConstituent: null,
              potencyUnit: null,
              dhe: null,
              dheUnit: null,
              extractType: null,
              sourceMaterial: null,
              matchedHerb: {
                slug: "turmeric",
                name: "Turmeric",
                scientificName: "Curcuma longa",
                interactionCount: 6,
              },
            },
          ],
          purposes: [],
          risks: [],
          doses: [],
          sourceUrl:
            "https://health-products.canada.ca/lnhpd-bdpsnh/info?licence=80000001",
        }),
      })
    );

    render(<NpnCheckerClient />);
    fireEvent.click(screen.getByRole("button", { name: /80000001/ }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    const useSessionBtn = screen.getByRole("button", {
      name: /Use session meds \(Warfarin, Sertraline\)/i,
    });
    fireEvent.click(useSessionBtn);
    expect(screen.getByLabelText("medCheckPlaceholder")).toHaveValue(
      "Warfarin, Sertraline"
    );

    const saveBtn = screen.getByRole("button", { name: /^Save$/i });
    fireEvent.click(saveBtn);
    expect(screen.getByRole("button", { name: /In Garden/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    fireEvent.click(
      screen.getByRole("link", { name: /Open all in Full Stack Checker/i })
    );
    const synced = JSON.parse(
      window.sessionStorage.getItem("herbally-my-stack-v1") || "{}"
    );
    expect(synced.herbs).toContain("Turmeric");
    expect(synced.drugs).toEqual(["Warfarin", "Sertraline"]);
  });

  it("renders toxicological quarantine alert for quarantinedHerbs and unscanned-ingredient banner when truncated", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ...makeNpnPayload("80010538", "Toxic Blend", "Processed Aconite"),
          totalUniqueBotanicals: 21,
          resolvedBotanicalsCount: 20,
          herbMatchingTruncated: true,
          unscannedIngredients: ["Yarrow"],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          matches: [],
          quarantinedHerbs: [
            {
              herbInput: "Processed Aconite",
              herbSlug: "aconite-processed",
              herbName: "Processed Aconite",
              reason: "Contains lethal aconitine cardiotoxin.",
              parts: "root",
              emergencyContacts: {
                usPoisonControl: "1-800-222-1222",
                canadaPoisonControl: "1-844-764-7669",
                emergency: "911",
              },
            },
          ],
          unrecorded: [],
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<NpnCheckerClient />);
    fireEvent.click(screen.getByRole("button", { name: /80010538/ }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      screen.getByText(
        /Unscanned ingredients were not automatically checked: Yarrow/i
      )
    ).toBeInTheDocument();

    const medInput = screen.getByLabelText("medCheckPlaceholder");
    fireEvent.change(medInput, { target: { value: "warfarin" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkMedButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      screen.getByText(/Toxicological quarantine — do not consume/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/1-800-463-5060/)).toBeInTheDocument();
    expect(screen.queryByText("medCheckNoMatches")).not.toBeInTheDocument();
  });

  it("aligns dangerous-first 10-herb check order with uncheckedExtraHerbs, renders doses + unavailable notice, and supports medication combobox", async () => {
    const safeNames = Array.from(
      { length: 10 },
      (_, idx) => `SafeHerb${idx + 1}`
    );
    const ingredients = [
      ...safeNames.map((name) => ({
        name,
        cleanedName: name,
        quantity: 100,
        unit: "mg",
        potencyAmount: null,
        potencyConstituent: null,
        potencyUnit: null,
        dhe: null,
        dheUnit: null,
        extractType: null,
        sourceMaterial: null,
        matchedHerb: {
          slug: name.toLowerCase(),
          name,
          scientificName: name,
          interactionCount: 0,
          isDangerous: false,
        },
      })),
      {
        name: "Aconitum napellus",
        cleanedName: "Aconitum",
        quantity: 5,
        unit: "mg",
        potencyAmount: null,
        potencyConstituent: null,
        potencyUnit: null,
        dhe: null,
        dheUnit: null,
        extractType: null,
        sourceMaterial: null,
        matchedHerb: {
          slug: "aconite-processed",
          name: "Processed Aconite",
          scientificName: "Aconitum napellus",
          interactionCount: 0,
          isDangerous: true,
        },
      },
    ];

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          npn: "80099991",
          lnhpdId: 991,
          locale: "en",
          productName: "Complex Blend",
          companyName: "Lab",
          dosageForm: "Capsule",
          submissionType: null,
          licenceDate: null,
          revisedDate: null,
          status: { active: true, label: "Active" },
          ingredients,
          purposes: [],
          risks: [],
          doses: [
            {
              population: "Adults 18+",
              quantity: 1,
              unit: "capsule",
              frequency: 2,
              frequencyUnit: "times daily",
            },
          ],
          sourceUrl:
            "https://health-products.canada.ca/lnhpd-bdpsnh/info?licence=80099991",
          partial: false,
          unavailableSections: [],
          sectionStatus: {
            ingredients: "ok",
            purposes: "ok",
            risks: "ok",
            doses: "ok",
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          matches: [],
          unrecorded: [],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          npn: "80099992",
          lnhpdId: 992,
          locale: "en",
          productName: "No Doses Blend",
          companyName: "Lab",
          dosageForm: "Capsule",
          submissionType: null,
          licenceDate: null,
          revisedDate: null,
          status: { active: true, label: "Active" },
          ingredients: [],
          purposes: [],
          risks: [],
          doses: [],
          sourceUrl:
            "https://health-products.canada.ca/lnhpd-bdpsnh/info?licence=80099992",
          partial: true,
          unavailableSections: ["doses"],
          sectionStatus: {
            ingredients: "ok",
            purposes: "ok",
            risks: "ok",
            doses: "unavailable",
          },
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<NpnCheckerClient />);
    fireEvent.click(screen.getByRole("button", { name: /80010538/ }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    // Rendered adult dose + overflow banner drops SafeHerb10, NOT Processed Aconite
    expect(
      screen.getByText(/Adults 18\+ · 1 capsule · 2 times daily/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Unchecked botanicals in this bottle \(SafeHerb10\)/i)
    ).toBeInTheDocument();

    const medInput = screen.getByLabelText("medCheckPlaceholder");
    expect(medInput).toHaveAttribute("role", "combobox");
    fireEvent.focus(medInput);
    fireEvent.change(medInput, { target: { value: "Eliquis" } });
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.keyDown(medInput, { key: "ArrowDown" });
    fireEvent.keyDown(medInput, { key: "Enter" });
    expect(medInput).toHaveValue("Apixaban");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "checkMedButton" }));
      await Promise.resolve();
      await Promise.resolve();
    });
    const postBody = JSON.parse(
      String((fetchMock.mock.calls[1]?.[1] as RequestInit | undefined)?.body)
    ) as { herbs: string[]; drugs: string[] };
    expect(postBody.herbs[0]).toBe("Processed Aconite");
    expect(postBody.herbs).not.toContain("SafeHerb10");
    expect(postBody.drugs).toEqual(["Apixaban"]);

    // Verify doses unavailable alert renders cleanly
    fireEvent.click(screen.getByRole("button", { name: /80035032/ }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(
      screen.getByText(
        /Health Canada labelled dosage directions could not be loaded/i
      )
    ).toBeInTheDocument();
  });
});
