import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

// This suite mocks /api/herbs/search via page.route(); block Service Worker
// interception so fast SW activation never bypasses Playwright route mocks.
test.use({ serviceWorkers: "block" });

const SCREENSHOT_DIR = process.env.UX_SCREENSHOT_DIR || "";

function saveShot(page: Page, name: string) {
  if (!SCREENSHOT_DIR) return Promise.resolve();
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  return page.screenshot({
    path: path.join(SCREENSHOT_DIR, name),
    fullPage: false,
  });
}

async function assertAllMobileResultActionsMeetTouchTarget(page: Page) {
  const activeBox = page.locator("[data-interaction-result-active='true']");
  await expect(activeBox).toBeVisible();
  const measurements = await activeBox.evaluate((root) => {
    const els = Array.from(
      root.querySelectorAll<HTMLElement>("button, a[href], summary")
    );
    return els
      .map((el) => {
        const style = window.getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        const detailsParent = el.closest("details");
        const insideClosedDetails =
          detailsParent !== null &&
          !detailsParent.hasAttribute("open") &&
          el.tagName.toLowerCase() !== "summary";
        return {
          tag: el.tagName.toLowerCase(),
          text: (el.textContent || "").trim().slice(0, 60),
          visible:
            style.display !== "none" &&
            style.visibility !== "hidden" &&
            !insideClosedDetails &&
            rect.width > 0 &&
            rect.height > 0,
          height: rect.height,
        };
      })
      .filter((item) => item.visible);
  });
  expect(measurements.length).toBeGreaterThan(0);
  for (const item of measurements) {
    expect(
      item.height,
      `Expected mobile result action "${item.text}" (${item.tag}) to be >= 44px, got ${item.height}`
    ).toBeGreaterThanOrEqual(43.5);
  }
}

async function assertResultActionsClearOfFixedBottomNav(page: Page) {
  const bottomNav = page.locator("nav[aria-label='Quick navigation']");
  await expect(bottomNav).toBeVisible();
  const activeBox = page.locator("[data-interaction-result-active='true']");
  await expect(activeBox).toBeVisible();

  const actions = activeBox.locator(
    "button:visible, a[href]:visible, summary:visible"
  );
  const count = await actions.count();
  expect(count).toBeGreaterThan(0);

  for (let i = 0; i < count; i++) {
    const el = actions.nth(i);
    await el.scrollIntoViewIfNeeded();
    await page.evaluate(() =>
      window.scrollBy({ top: 120, behavior: "instant" })
    );
    const navRect = await bottomNav.boundingBox();
    const elRect = await el.boundingBox();
    expect(navRect).not.toBeNull();
    expect(elRect).not.toBeNull();
    if (elRect!.y + elRect!.height > navRect!.y) {
      await page.evaluate(() =>
        window.scrollTo({
          top: document.documentElement.scrollHeight,
          behavior: "instant",
        })
      );
      const navAfterBottom = await bottomNav.boundingBox();
      const elAfterBottom = await el.boundingBox();
      expect(elAfterBottom!.y + elAfterBottom!.height).toBeLessThanOrEqual(
        navAfterBottom!.y + 1
      );
    }
  }
}

async function mockInteractionApis(
  page: Page,
  onCheckRequest?: (info: { url: string; xLocale: string | null }) => void
) {
  await page.route("**/api/herbs/search**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([
        {
          id: "h-ginkgo",
          name: "Ginkgo biloba",
          slug: "ginkgo-biloba",
          scientific_name: "Ginkgo biloba",
        },
        {
          id: "h-ginseng",
          name: "Panax ginseng",
          slug: "panax-ginseng",
          scientific_name: "Panax ginseng",
        },
      ]),
    });
  });

  await page.route("**/api/interactions/check?**", async (route) => {
    const reqUrl = route.request().url();
    const url = new URL(reqUrl);
    const xLocale = route.request().headers()["x-locale"] ?? null;
    onCheckRequest?.({ url: reqUrl, xLocale });

    const locale =
      xLocale === "fr" || url.searchParams.get("locale") === "fr" ? "fr" : "en";
    const herb = (url.searchParams.get("herb") ?? "").toLowerCase();
    const drug = (url.searchParams.get("drug") ?? "").toLowerCase();

    if (
      locale === "fr" &&
      herb.includes("millepertuis") &&
      drug.includes("sertraline")
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          found: true,
          herb: { slug: "st-johns-wort", name: "Millepertuis" },
          pair: {
            id: "pair-sj-sertraline-fr",
            drugName: "Sertraline",
            severity: "contraindicated",
            description:
              "L'association du millepertuis et de la sertraline entraîne un risque élevé de syndrome sérotoninergique.",
            mechanism:
              "Inhibition cumulative de la recapture de la sérotonine.",
            evidenceLevel: "well-documented",
            source: "Santé Canada — Monographie officielle",
            sourceUrl: null,
            pairUrl: "/fr/interactions/st-johns-wort/sertraline",
            publicationStatus: "legacy_unreviewed",
          },
        }),
      });
      return;
    }

    if (herb.includes("ginkgo") && drug.includes("aspirin")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          found: true,
          herb: { slug: "ginkgo-biloba", name: "Ginkgo biloba" },
          pair: {
            id: "pair-ginkgo-aspirin",
            drugName: "Aspirin",
            severity: "moderate",
            description:
              "Co-administration of ginkgo and aspirin results in dual antiplatelet inhibition, causing documented clinical bleeding episodes.",
            mechanism:
              "Additive platelet antiaggregatory activity combining COX-1 inhibition with PAF antagonism.",
            evidenceLevel: "moderate-evidence",
            source:
              "PubMed — Drug Des Devel Ther 2021: The Synergistic Effect of Ginkgo biloba Extract 50 and Aspirin Against Platelet Aggregatio",
            sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/34429584/",
            pairUrl: "/interactions/ginkgo-biloba/aspirin",
            publicationStatus: "legacy_unreviewed",
          },
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        found: false,
        herb: null,
      }),
    });
  });

  await page.route("**/api/interactions/check-stack", async (route) => {
    const rawBody = route.request().postDataJSON() as {
      herbs?: string[];
      drugs?: string[];
    } | null;
    const isBasilOnly =
      Array.isArray(rawBody?.herbs) &&
      rawBody.herbs.some((h) => h.toLowerCase().includes("basil"));

    if (isBasilOnly) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          checkedAt: "2026-11-30T13:24:28.000Z",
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
          drugs: ["acetaminophen"],
          summary: {
            totalCombinations: 1,
            matchedCount: 0,
            unrecordedCount: 1,
            withheldCount: 0,
            conflictCount: 0,
            hasConflicts: false,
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
              drugInput: "acetaminophen",
            },
          ],
          stackAlerts: [],
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        checkedAt: "2026-11-30T13:24:28.000Z",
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
          {
            input: "Garlic",
            found: true,
            slug: "garlic",
            name: "Garlic",
            scientificName: "Allium sativum",
            pairCount: 0,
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
        drugs: ["warfarin", "sertraline"],
        summary: {
          totalCombinations: 6,
          matchedCount: 3,
          unrecordedCount: 3,
          withheldCount: 0,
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
            drugInput: "sertraline",
            drugName: "Sertraline (Zoloft)",
            drugSlug: "sertraline",
            severity: "contraindicated",
            description:
              "Combining St. John's wort with SSRI antidepressants creates a life-threatening risk of serotonin syndrome.",
            mechanism: "Additive inhibition of serotonin reuptake.",
            evidenceLevel: "well-documented",
            source:
              "PubMed — Acta Biomed 2010: Interaction between ticlopidine or warfarin or cardioaspirin with a highly standardized de",
            sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/22530457/",
            pairUrl: "/interactions/st-johns-wort/sertraline",
            publicationStatus: "legacy_unreviewed",
          },
          {
            herbInput: "St. John's Wort",
            herbSlug: "st-johns-wort",
            herbName: "St. John's Wort",
            drugInput: "warfarin",
            drugName: "Warfarin (Coumadin)",
            drugSlug: "warfarin",
            severity: "severe",
            description:
              "St. John's wort decreases plasma concentrations of warfarin, resulting in subtherapeutic INR.",
            mechanism: "Dual induction of CYP2C9 and CYP3A4.",
            evidenceLevel: "well-documented",
            source:
              "PubMed — Br J Clin Pharmacol 2004: Effect of St John's wort and ginseng on the pharmacokinetics and pharmacodynamics of warfa",
            sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/15089812/",
            pairUrl: "/interactions/st-johns-wort/warfarin",
            publicationStatus: "legacy_unreviewed",
          },
          {
            herbInput: "Ginkgo",
            herbSlug: "ginkgo-biloba",
            herbName: "Ginkgo biloba",
            drugInput: "warfarin",
            drugName: "Warfarin (Coumadin)",
            drugSlug: "warfarin",
            severity: "severe",
            description:
              "Ginkgo biloba combined with warfarin increases bleeding risk.",
            mechanism: "PAF antagonism.",
            evidenceLevel: "well-documented",
            source:
              "PubMed — Drug Des Devel Ther 2021: The Synergistic Effect of Ginkgo biloba Extract 50 and Aspirin Against Platelet Aggregatio",
            sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/34429584/",
            pairUrl: "/interactions/ginkgo-biloba/warfarin",
            publicationStatus: "legacy_unreviewed",
          },
        ],
        conflicts: [],
        withheld: [],
        unrecorded: [
          {
            herbInput: "Garlic",
            herbSlug: "garlic",
            herbName: "Garlic",
            drugInput: "sertraline",
          },
          {
            herbInput: "Garlic",
            herbSlug: "garlic",
            herbName: "Garlic",
            drugInput: "warfarin",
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
            herbs: ["Garlic", "Ginkgo"],
            message:
              "Additive platelet aggregation inhibition alongside oral anticoagulants.",
          },
        ],
      }),
    });
  });
}

test.describe("Live UX Critique Regression Suite (Desktop 1200x700 & Mobile 390x844)", () => {
  test("desktop 1200x700: ARIA combobox, active chat closure, common-check autocomplete closure, no-record safety handoff, and IA", async ({
    page,
  }) => {
    await mockInteractionApis(page);
    await page.setViewportSize({ width: 1200, height: 700 });
    await page.goto("/", { waitUntil: "load" });

    // Open desktop chat drawer first so we verify desktop-to-mobile resize and active-result suppression
    await page.getByRole("button", { name: "Open chat" }).click();
    const chatDialog = page.getByRole("dialog", { name: /Virtual Herbalist/i });
    await expect(chatDialog).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(
      page.locator("[role='dialog'][aria-label='Virtual Herbalist']")
    ).toHaveCount(0);
    await page.setViewportSize({ width: 1200, height: 700 });
    await expect(chatDialog).toHaveCount(0);

    // Re-open chat drawer before triggering interaction result
    await page.getByRole("button", { name: "Open chat" }).click();
    await expect(chatDialog).toBeVisible();

    // 1. Verify ARIA combobox/listbox keyboard navigation on #home-herb
    const herbInput = page.locator("#home-herb");
    const medInput = page.locator("#home-med");
    await expect(herbInput).toHaveAttribute("role", "combobox");
    await expect(herbInput).toHaveAttribute("aria-autocomplete", "list");
    await expect(herbInput).toHaveAttribute("aria-expanded", "false");
    await expect(herbInput).toHaveAttribute(
      "aria-controls",
      "home-herb-listbox"
    );

    await herbInput.click();
    await herbInput.fill("Gin");
    const listbox = page.locator("#home-herb-listbox");
    await expect(listbox).toBeVisible();
    await expect(herbInput).toHaveAttribute("aria-expanded", "true");

    await page.keyboard.press("ArrowDown");
    await expect(herbInput).toHaveAttribute(
      "aria-activedescendant",
      "home-herb-option-0"
    );

    await page.keyboard.press("Escape");
    await expect(listbox).toBeHidden();
    await expect(herbInput).toHaveAttribute("aria-expanded", "false");

    await page.keyboard.press("ArrowDown");
    await expect(listbox).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(listbox).toBeHidden();
    await expect(herbInput).toHaveValue("Ginkgo biloba");
    await expect(medInput).toBeFocused();

    // Submit while chatDialog is STILL open -> closes chat drawer & hides launcher
    await medInput.fill("aspirin");
    await medInput.press("Enter");
    await expect(chatDialog).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Open chat" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Close chat" })).toBeHidden();
    const ginkgoHeading = page.getByRole("heading", {
      name: /Ginkgo biloba \+ Aspirin/i,
    });
    await expect(ginkgoHeading).toBeVisible();
    await expect(ginkgoHeading).toBeFocused();

    // 2. Common check (Ginkgo + aspirin) keeps suggestions closed and focuses result heading
    await page.getByRole("button", { name: /Ginkgo \+ aspirin/i }).click();
    await page.waitForTimeout(350);
    await expect(listbox).toBeHidden();
    await expect(chatDialog).toHaveCount(0);

    await expect(ginkgoHeading).toBeVisible();
    await expect(ginkgoHeading).toHaveAttribute("tabindex", "-1");
    await expect(ginkgoHeading).toBeFocused();
    await expect(
      page.getByText("Checked: Ginkgo biloba + aspirin", { exact: true })
    ).toBeVisible();

    // Expand Mechanism & primary source -> clean PMID label, no truncated Aggregatio
    await page.getByText(/Mechanism & primary source/i).click();
    await expect(
      page.getByRole("link", {
        name: "PubMed — Drug Des Devel Ther 2021 (PMID 34429584)",
      })
    ).toBeVisible();
    await expect(page.locator("body")).not.toContainText("Aggregatio");
    await saveShot(page, "desktop-common-check-result.png");

    // 3. No-record safety state (Basil + acetaminophen)
    await herbInput.fill("Basil");
    await medInput.fill("acetaminophen");
    await page.getByRole("button", { name: /^Check interaction$/i }).click();

    const noRecordHeading = page.getByRole("heading", {
      name: /No record does not mean safe\. This is not clinical clearance\./i,
    });
    await expect(noRecordHeading).toBeVisible();
    await expect(noRecordHeading).toBeFocused();
    const copyQuestionsBtn = page.getByRole("button", {
      name: /Copy questions for my pharmacist/i,
    });
    await expect(copyQuestionsBtn).toBeVisible();
    const askAiLink = page.getByRole("link", {
      name: /Ask the Virtual Herbalist/i,
    });
    await expect(askAiLink).toBeVisible();
    const copyBox = await copyQuestionsBtn.boundingBox();
    const aiBox = await askAiLink.boundingBox();
    expect(copyBox!.y).toBeLessThan(aiBox!.y);
    await saveShot(page, "desktop-no-record-safety.png");

    // 4. Footer IA & canonical calculator name
    const footer = page.locator("footer");
    await expect(footer).not.toContainText("Advisory Board (0/3)");
    await expect(footer.getByText("For clinicians")).toBeVisible();
    await expect(footer.getByText("For developers")).toBeVisible();
    await expect(
      footer.getByRole("link", { name: "Adult Dose Reference" })
    ).toHaveAttribute("href", "/calculator");
  });

  test("desktop 1200x700 & mobile 390x844: stack ordering, disclosures, print media (mixed & unrecorded), all mobile target heights, and non-overlapping mobile nav/chat", async ({
    page,
  }) => {
    await mockInteractionApis(page);

    // A. Desktop stack check on /herb-drug-interactions
    await page.setViewportSize({ width: 1200, height: 700 });
    await page.goto("/herb-drug-interactions", { waitUntil: "load" });

    const stackSection = page.locator("#stack-checker");
    await stackSection
      .getByRole("button", { name: /Load sample stack/i })
      .click();
    await stackSection
      .getByRole("button", { name: /Check my full stack/i })
      .click();

    const stackHeading = stackSection.getByRole("heading", {
      name: /Highest concern:/i,
    });
    await expect(stackHeading).toBeVisible();
    await expect(stackHeading).toHaveAttribute("tabindex", "-1");
    await expect(stackHeading).toBeFocused();

    const copySummaryBtn = stackSection.getByRole("button", {
      name: /Copy pharmacist summary/i,
    });
    await expect(copySummaryBtn).toBeVisible();

    // Extra exports are collapsed inside disclosure, NOT above summary
    const moreExportsSummary = stackSection.getByText(
      /More export & print options/i
    );
    await expect(moreExportsSummary).toBeVisible();
    await expect(
      stackSection.getByRole("button", { name: /Foldable Wallet Card/i })
    ).toBeHidden();

    // Ordering: heading -> 5-metric strip -> Copy pharmacist summary -> individual pairs
    const summaryStrip = stackSection.locator("dl").first();
    const pairsHeading = stackSection.getByRole("heading", {
      name: /Recorded interactions/i,
    });
    const headingBox = await stackHeading.boundingBox();
    const stripBox = await summaryStrip.boundingBox();
    const copyBtnBox = await copySummaryBtn.boundingBox();
    const pairsBox = await pairsHeading.boundingBox();
    expect(headingBox!.y).toBeLessThan(stripBox!.y);
    expect(stripBox!.y).toBeLessThan(copyBtnBox!.y);
    expect(copyBtnBox!.y).toBeLessThan(pairsBox!.y);

    // Minor copy & consistency checks
    await expect(stackSection).not.toContainText("interaction(s)");
    await expect(stackSection).not.toContainText("combination(s)");
    await expect(stackSection).toContainText("Sertraline (Zoloft)");
    await expect(stackSection).not.toContainText("(sertraline)");
    await expect(stackSection).not.toContainText("Aggregatio");
    await expect(stackSection).not.toContainText(/\bwarfa\b/);
    await expect(stackSection).toContainText(
      "PubMed — Drug Des Devel Ther 2021 (PMID 34429584)"
    );
    await expect(stackSection).toContainText(
      "PubMed — Br J Clin Pharmacol 2004 (PMID 15089812)"
    );
    await expect(stackSection).toContainText(
      "PubMed — Acta Biomed 2010 (PMID 22530457)"
    );
    await expect(stackSection).toContainText("Garlic + sertraline");
    await expect(stackSection).toContainText("Garlic + warfarin");
    await expect(stackSection).toContainText("Ginkgo biloba + sertraline");

    // Clinician & developer blocks on /herb-drug-interactions are segregated in collapsed disclosures
    const techDetails = page.locator("details#stack-capabilities");
    await expect(techDetails).toBeVisible();
    expect(await techDetails.getAttribute("open")).toBeNull();
    await saveShot(page, "desktop-stack-results.png");

    // Print-media verification for mixed stack
    await page.setViewportSize({ width: 720, height: 960 });
    await page.emulateMedia({ media: "print" });
    const mixedPrint = await page.evaluate(() => {
      const header = document.querySelector<HTMLElement>(
        "#stack-checker .print-only"
      );
      const noPrintBox = document.querySelector<HTMLElement>(
        "#stack-checker .no-print"
      );
      return {
        headerDisplay: header ? getComputedStyle(header).display : "missing",
        noPrintDisplay: noPrintBox
          ? getComputedStyle(noPrintBox).display
          : "missing",
        overflow:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      };
    });
    expect(mixedPrint.headerDisplay).toBe("block");
    expect(mixedPrint.noPrintDisplay).toBe("none");
    expect(mixedPrint.overflow).toBeLessThanOrEqual(2);
    await expect(copySummaryBtn).toBeHidden();
    await expect(
      stackSection.getByText(/No record does not mean safe/i)
    ).toBeVisible();

    // Switch back to screen and run unrecorded-only stack -> print-media verification
    await page.emulateMedia({ media: "screen" });
    await page.setViewportSize({ width: 1200, height: 700 });
    await stackSection.getByRole("button", { name: /^Clear all$/i }).click();
    await stackSection.locator("#stack-herb-input").fill("Basil");
    await stackSection.locator("#stack-herb-input").press("Enter");
    await stackSection.locator("#stack-drug-input").fill("acetaminophen");
    await stackSection.locator("#stack-drug-input").press("Enter");
    await stackSection
      .getByRole("button", { name: /Check my full stack/i })
      .click();
    await expect(
      stackSection.getByRole("heading", {
        name: /No record does not mean safe\. This is not clinical clearance\./i,
      })
    ).toBeVisible();

    await page.setViewportSize({ width: 720, height: 960 });
    await page.emulateMedia({ media: "print" });
    const unrecordedPrint = await page.evaluate(() => {
      const header = document.querySelector<HTMLElement>(
        "#stack-checker .print-only"
      );
      const noPrintBox = document.querySelector<HTMLElement>(
        "#stack-checker .no-print"
      );
      return {
        headerDisplay: header ? getComputedStyle(header).display : "missing",
        noPrintDisplay: noPrintBox
          ? getComputedStyle(noPrintBox).display
          : "missing",
        overflow:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      };
    });
    expect(unrecordedPrint.headerDisplay).toBe("block");
    expect(unrecordedPrint.noPrintDisplay).toBe("none");
    expect(unrecordedPrint.overflow).toBeLessThanOrEqual(2);
    await expect(copySummaryBtn).toBeHidden();
    await expect(stackSection).toContainText("Basil + acetaminophen");
    await page.emulateMedia({ media: "screen" });

    // B. Mobile 390x844 checks: no chat teaser/drawer overlap, bottom nav clearance, ALL result action heights >= 44px, canonical accessible name, deduplicated mobile menu
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "load" });
    await expect(
      page
        .locator("nav[aria-label='Quick navigation']")
        .getByRole("link", { name: "Health Canada NPN Decoder" })
    ).toHaveAttribute("href", "/npn-checker");

    await page.getByRole("button", { name: /Ginkgo \+ aspirin/i }).click();
    await expect(
      page.getByRole("heading", { name: /Ginkgo biloba \+ Aspirin/i })
    ).toBeVisible();

    // Scroll past 260px and confirm transient chat prompt never appears over mobile results
    await page.evaluate(() => window.scrollTo(0, 320));
    await page.waitForTimeout(800);
    await expect(page.getByText(/Need a hand\?/i)).toBeHidden();
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.getByRole("button", { name: "Open chat" })).toBeHidden();

    // Measure EVERY visible mobile result action height (>= 44px) and fixed bottom nav clearance
    await assertAllMobileResultActionsMeetTouchTarget(page);
    await assertResultActionsClearOfFixedBottomNav(page);

    const homeOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );
    expect(homeOverflow).toBeLessThanOrEqual(2);
    await saveShot(page, "mobile-common-check-result.png");

    // Open mobile menu sheet: no repeated Explore / Interactions links, canonical Adult Dose Reference
    await page.getByRole("button", { name: /Menu/i }).click();
    const mobileNav = page.getByRole("navigation", { name: /Mobile menu/i });
    await expect(mobileNav).toBeVisible();
    await expect(mobileNav.getByRole("link", { name: "Explore" })).toHaveCount(
      1
    );
    await expect(
      mobileNav.getByRole("link", { name: "Interactions" })
    ).toHaveCount(1);
    await expect(
      mobileNav.getByRole("link", { name: "Adult Dose Reference" })
    ).toBeVisible();
    await expect(mobileNav.getByText(/For clinicians/i)).toBeVisible();
    await expect(mobileNav.getByText(/For developers/i)).toBeVisible();
    await saveShot(page, "mobile-nav-sheet.png");

    // Check mobile stack result target sizes, bottom-nav clearance, and zero horizontal overflow
    await page.goto("/herb-drug-interactions", { waitUntil: "load" });
    await page
      .locator("#stack-checker")
      .getByRole("button", { name: /Load sample stack/i })
      .click();
    await page
      .locator("#stack-checker")
      .getByRole("button", { name: /Check my full stack/i })
      .click();
    await assertAllMobileResultActionsMeetTouchTarget(page);
    await assertResultActionsClearOfFixedBottomNav(page);
    const stackOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );
    expect(stackOverflow).toBeLessThanOrEqual(2);
    await saveShot(page, "mobile-stack-results.png");
  });

  test("French /fr homepage check sends locale=fr + x-locale: fr and renders localized severity", async ({
    page,
  }) => {
    const checkRequests: Array<{ url: string; xLocale: string | null }> = [];
    await mockInteractionApis(page, (info) => checkRequests.push(info));
    await page.setViewportSize({ width: 1200, height: 700 });
    await page.goto("/fr", { waitUntil: "load" });

    await page.locator("#home-herb").fill("Millepertuis");
    await page.locator("#home-med").fill("Sertraline");
    await page.locator("form button[type='submit']").first().click();

    await expect(
      page.getByRole("heading", { name: /Millepertuis \+ Sertraline/i })
    ).toBeVisible();
    await expect(
      page.locator("[data-interaction-result-active='true']")
    ).toContainText("Contre-indiqué");
    await expect(
      page.locator("[data-interaction-result-active='true']")
    ).not.toContainText("contraindicated");

    expect(checkRequests.length).toBeGreaterThanOrEqual(1);
    expect(checkRequests[0].url).toContain("locale=fr");
    expect(checkRequests[0].xLocale).toBe("fr");
  });
});
