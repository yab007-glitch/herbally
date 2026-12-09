import { permanentRedirect, redirect } from "next/navigation";
import { getLocale } from "@/lib/i18n/page-locale";
import { addLocalePrefix } from "@/lib/i18n/routing";
import { canonicalizeHerbSlug } from "@/lib/herbs/canonical-slug";
import { findPopularComparison } from "@/lib/data/popular-comparisons";

type Props = { params: Promise<{ slug1: string }> };

const COMPARE_VS_SLUG_RE = /^(.+)-vs-(.+)$/i;

export default async function CompareSingleSlugRedirectPage({ params }: Props) {
  const { slug1: rawSlug } = await params;
  const locale = await getLocale();

  let decoded = rawSlug;
  try {
    decoded = decodeURIComponent(rawSlug);
  } catch {
    // Keep raw segment if malformed percent encoding
  }
  const trimmed = decoded.trim();
  const vsMatch = trimmed.match(COMPARE_VS_SLUG_RE);

  if (vsMatch) {
    const canon1 = canonicalizeHerbSlug(vsMatch[1]);
    const canon2 = canonicalizeHerbSlug(vsMatch[2]);
    if (canon1 && canon2 && canon1 !== canon2) {
      const popularMatch = findPopularComparison(canon1, canon2);
      const target =
        popularMatch.status === "reversed"
          ? `/compare/${popularMatch.pair.slug1}/vs/${popularMatch.pair.slug2}`
          : `/compare/${canon1}/vs/${canon2}`;
      permanentRedirect(addLocalePrefix(target, locale));
    }
    if (canon1) {
      redirect(
        addLocalePrefix(`/compare?herb=${encodeURIComponent(canon1)}`, locale)
      );
    }
    redirect(addLocalePrefix("/compare", locale));
  }

  const canon1 = canonicalizeHerbSlug(trimmed);
  if (canon1) {
    redirect(
      addLocalePrefix(`/compare?herb=${encodeURIComponent(canon1)}`, locale)
    );
  }
  redirect(addLocalePrefix("/compare", locale));
}
