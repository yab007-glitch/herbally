import { describe, it, expect, vi, beforeEach } from "vitest";

const getHerbBySlugMock = vi.fn();
let currentLocale = "en";
const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
const permanentRedirectMock = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock("next/cache", () => ({
  unstable_cache: (fn: (...args: unknown[]) => unknown) => fn,
}));

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
  permanentRedirect: (url: string) => permanentRedirectMock(url),
}));

vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

vi.mock("@/lib/i18n/page-locale", () => ({
  getLocale: async () => currentLocale,
}));

vi.mock("@/lib/actions/herbs", () => ({
  getHerbBySlug: (...args: unknown[]) => getHerbBySlugMock(...args),
}));

vi.mock("@/lib/herbs/herb-page-data", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/herbs/herb-page-data")>();
  return {
    ...actual,
    loadHerbPageBundle: async () => null,
  };
});

import HerbDetailPage, {
  generateMetadata as generateHerbMetadata,
} from "@/app/[locale]/(herb-detail)/herbs/[slug]/page";
import ComparePage, {
  generateMetadata as generateCompareMetadata,
} from "@/app/[locale]/(main)/compare/[slug1]/vs/[slug2]/page";
import { HerbDataUnavailableError } from "@/lib/herbs/resolve-herb";

describe("HERBALLY-1R / HERBALLY-1Q metadata timeout degradation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentLocale = "en";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://api.herbally.app";
    getHerbBySlugMock.mockResolvedValue({
      success: false,
      error: "Failed to fetch herb",
      reason: "unavailable",
    });
  });

  it("degrades herbs/[slug] generateMetadata to noindex on HerbDataUnavailableError (EN & FR) while HerbDetailPage still throws", async () => {
    const enMeta = await generateHerbMetadata({
      params: Promise.resolve({ slug: "turmeric" }),
    });
    expect(enMeta).toEqual({
      title: { absolute: "Herb Profile | HerbAlly" },
      robots: { index: false, follow: false },
    });
    expect(notFoundMock).not.toHaveBeenCalled();

    currentLocale = "fr";
    const frMeta = await generateHerbMetadata({
      params: Promise.resolve({ slug: "turmeric" }),
    });
    expect(frMeta).toEqual({
      title: { absolute: "Fiche plante | HerbAlly" },
      robots: { index: false, follow: false },
    });
    expect(notFoundMock).not.toHaveBeenCalled();

    await expect(
      HerbDetailPage({
        params: Promise.resolve({ slug: "turmeric" }),
      })
    ).rejects.toBeInstanceOf(HerbDataUnavailableError);
    expect(notFoundMock).not.toHaveBeenCalled();
  });

  it("degrades compare/[slug1]/vs/[slug2] generateMetadata to noindex on HerbDataUnavailableError (EN & FR) while ComparePage still throws", async () => {
    const enMeta = await generateCompareMetadata({
      params: Promise.resolve({ slug1: "turmeric", slug2: "ginger" }),
    });
    expect(enMeta).toEqual({
      title: { absolute: "Herb Comparison | HerbAlly" },
      robots: { index: false, follow: false },
    });
    expect(notFoundMock).not.toHaveBeenCalled();

    currentLocale = "fr";
    const frMeta = await generateCompareMetadata({
      params: Promise.resolve({ slug1: "turmeric", slug2: "ginger" }),
    });
    expect(frMeta).toEqual({
      title: { absolute: "Comparaison de plantes | HerbAlly" },
      robots: { index: false, follow: false },
    });
    expect(notFoundMock).not.toHaveBeenCalled();

    await expect(
      ComparePage({
        params: Promise.resolve({ slug1: "turmeric", slug2: "ginger" }),
      })
    ).rejects.toBeInstanceOf(HerbDataUnavailableError);
    expect(notFoundMock).not.toHaveBeenCalled();
  });
});
