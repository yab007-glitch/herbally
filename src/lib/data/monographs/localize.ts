import type { CopyLocale } from "@/lib/i18n/herb-page-copy";
import type { Monograph } from "./types";
import { FR_MONOGRAPH_TRANSLATIONS } from "./fr-translations";

export interface LocalizedMonographResult {
  monograph: Monograph;
  isEnglishFallback: boolean;
}

/**
 * Localizes a static (or DB-backed) clinical monograph for the requested locale.
 *
 * - On `"en"`: returns the original monograph with `isEnglishFallback: false`.
 * - On `"fr"` when `FR_MONOGRAPH_TRANSLATIONS[slug]` exists: overlays native
 *   clinical French `summary`, `mechanism`, `claims`, and `safetyNotes` and
 *   returns `isEnglishFallback: false`.
 * - On `"fr"` when no French translation exists (e.g., an English-only DB
 *   monograph): preserves the original monograph and flags
 *   `isEnglishFallback: true` so panels collapse it behind a `lang="en"` notice.
 */
export function localizeStaticMonograph(
  slug: string,
  monograph: Monograph,
  locale: CopyLocale
): LocalizedMonographResult {
  if (locale !== "fr") {
    return { monograph, isEnglishFallback: false };
  }

  const fr = FR_MONOGRAPH_TRANSLATIONS[slug];
  if (!fr) {
    return { monograph, isEnglishFallback: true };
  }

  return {
    monograph: {
      ...monograph,
      summary: fr.summary,
      mechanism: fr.mechanism,
      claims: fr.claims,
      safetyNotes: fr.safetyNotes,
    },
    isEnglishFallback: false,
  };
}
