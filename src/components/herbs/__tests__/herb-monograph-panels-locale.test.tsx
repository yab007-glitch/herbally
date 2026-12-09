import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { FrCoreLocaleProvider } from "@/components/i18n/providers/fr-core";
import { FrHerbsMessagesProvider } from "@/components/i18n/providers/fr-herbs";
import { EnCoreLocaleProvider } from "@/components/i18n/providers/en-core";
import { EnHerbsMessagesProvider } from "@/components/i18n/providers/en-herbs";
import { HerbOverviewPanel } from "../herb-overview-panel";
import { HerbSciencePanel } from "../herb-science-panel";
import { HerbSafetyPanel } from "../herb-safety-panel";
import { localizeStaticMonograph, monographs } from "@/lib/data/monographs";
import { herbPageCopy } from "@/lib/i18n/herb-page-copy";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const FR_NOTICE = herbPageCopy("fr").monographEnglishNotice as string;

function renderFr(node: React.ReactNode) {
  return render(
    <FrCoreLocaleProvider>
      <FrHerbsMessagesProvider>{node}</FrHerbsMessagesProvider>
    </FrCoreLocaleProvider>
  );
}

function renderEn(node: React.ReactNode) {
  return render(
    <EnCoreLocaleProvider>
      <EnHerbsMessagesProvider>{node}</EnHerbsMessagesProvider>
    </EnCoreLocaleProvider>
  );
}

describe("Herb monograph panels French localization & English fallback", () => {
  const translatedTurmeric = localizeStaticMonograph(
    "turmeric",
    monographs.turmeric,
    "fr"
  );
  const untranslatedDbMonograph = localizeStaticMonograph(
    "untranslated-db-herb",
    {
      ...monographs.turmeric,
      slug: "untranslated-db-herb",
    },
    "fr"
  );

  describe("HerbOverviewPanel", () => {
    it("renders translated French monograph uncollapsed without lang='en' or notice", () => {
      const { container } = renderFr(
        <HerbOverviewPanel
          herb={{ description: "Description française du curcuma." }}
          monograph={translatedTurmeric.monograph}
          locale="fr"
          isEnglishFallback={translatedTurmeric.isEnglishFallback}
        />
      );

      expect(
        screen.getByText(/Le curcuma \(Curcuma longa\) figure parmi/)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/La curcumine module les voies inflammatoires/)
      ).toBeInTheDocument();
      expect(screen.queryByText(FR_NOTICE)).toBeNull();
      expect(container.querySelector("details")).toBeNull();
      expect(container.querySelector('[lang="en"]')).toBeNull();
    });

    it("renders untranslated English monograph collapsed inside <details> with lang='en' on /fr", () => {
      const { container } = renderFr(
        <HerbOverviewPanel
          herb={{ description: "Description française." }}
          monograph={untranslatedDbMonograph.monograph}
          locale="fr"
          isEnglishFallback={untranslatedDbMonograph.isEnglishFallback}
        />
      );

      expect(screen.getByText(FR_NOTICE)).toBeInTheDocument();
      const details = container.querySelector("details");
      expect(details).not.toBeNull();
      expect(details?.hasAttribute("open")).toBe(false);
      expect(details?.querySelector('[lang="en"]')).not.toBeNull();
    });

    it("renders open English monograph on /en without notice or <details>", () => {
      const { container } = renderEn(
        <HerbOverviewPanel
          herb={{ description: "English turmeric description." }}
          monograph={monographs.turmeric}
          locale="en"
          isEnglishFallback={false}
        />
      );

      expect(
        screen.getByText(/Turmeric \(Curcuma longa\) is one of the most/)
      ).toBeInTheDocument();
      expect(container.querySelector("details")).toBeNull();
    });
  });

  describe("HerbSciencePanel", () => {
    it("renders translated French claims uncollapsed without lang='en' or notice", () => {
      const { container } = renderFr(
        <HerbSciencePanel
          herb={{ active_compounds: ["Curcumine"] }}
          monograph={translatedTurmeric.monograph}
          locale="fr"
          isEnglishFallback={translatedTurmeric.isEnglishFallback}
        />
      );

      expect(
        screen.getByText("Réduction des douleurs liées à l'arthrose")
      ).toBeInTheDocument();
      expect(screen.queryByText(FR_NOTICE)).toBeNull();
      expect(container.querySelector("details")).toBeNull();
      expect(container.querySelector('[lang="en"]')).toBeNull();
    });

    it("renders untranslated English claims collapsed inside <details> with lang='en' on /fr", () => {
      const { container } = renderFr(
        <HerbSciencePanel
          herb={{ active_compounds: ["Curcumin"] }}
          monograph={untranslatedDbMonograph.monograph}
          locale="fr"
          isEnglishFallback={untranslatedDbMonograph.isEnglishFallback}
        />
      );

      expect(screen.getByText(FR_NOTICE)).toBeInTheDocument();
      const details = container.querySelector("details");
      expect(details).not.toBeNull();
      expect(details?.hasAttribute("open")).toBe(false);
      expect(details?.querySelector('[lang="en"]')).not.toBeNull();
    });
  });

  describe("HerbSafetyPanel", () => {
    const baseHerb = {
      slug: "turmeric",
      pregnancy_safe: false,
      nursing_safe: false,
      contraindications: ["Calculs biliaires"],
      side_effects: ["Inconfort digestif"],
    };
    const severityCounts = {
      contraindicated: 0,
      severe: 0,
      moderate: 2,
      mild: 0,
    };

    it("renders translated French safetyNotes uncollapsed without lang='en' or notice", () => {
      const { container } = renderFr(
        <HerbSafetyPanel
          herb={baseHerb}
          safetyNotes={translatedTurmeric.monograph.safetyNotes}
          interactionCount={2}
          severityCounts={severityCounts}
          showInteractions={false}
          locale="fr"
          isEnglishFallback={translatedTurmeric.isEnglishFallback}
        />
      );

      expect(
        screen.getByText("Notes de sécurité de la monographie clinique")
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Troubles gastro-intestinaux fréquents/)
      ).toBeInTheDocument();
      expect(screen.queryByText(FR_NOTICE)).toBeNull();
      expect(container.querySelector("details")).toBeNull();
      expect(container.querySelector('[lang="en"]')).toBeNull();
    });

    it("renders untranslated English safetyNotes collapsed inside <details> with lang='en' on /fr", () => {
      const { container } = renderFr(
        <HerbSafetyPanel
          herb={{ ...baseHerb, slug: "untranslated-db-herb" }}
          safetyNotes={untranslatedDbMonograph.monograph.safetyNotes}
          interactionCount={2}
          severityCounts={severityCounts}
          showInteractions={false}
          locale="fr"
          isEnglishFallback={untranslatedDbMonograph.isEnglishFallback}
        />
      );

      expect(
        screen.getByText("Notes de sécurité de la monographie clinique")
      ).toBeInTheDocument();
      expect(screen.getByText(FR_NOTICE)).toBeInTheDocument();
      const details = container.querySelector("details");
      expect(details).not.toBeNull();
      expect(details?.hasAttribute("open")).toBe(false);
      expect(details?.querySelector('[lang="en"]')).not.toBeNull();
      expect(screen.getByText(/GI upset common at doses/)).toBeInTheDocument();
    });
  });
});
