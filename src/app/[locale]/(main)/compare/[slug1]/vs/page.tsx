import { redirect } from "next/navigation";
import { getLocale } from "@/lib/i18n/page-locale";
import { addLocalePrefix } from "@/lib/i18n/routing";
import { canonicalizeHerbSlug } from "@/lib/herbs/canonical-slug";

type Props = { params: Promise<{ slug1: string }> };

export default async function CompareIncompleteVsRedirectPage({
  params,
}: Props) {
  const { slug1: rawSlug } = await params;
  const locale = await getLocale();
  const canon1 = canonicalizeHerbSlug(rawSlug);

  if (canon1) {
    redirect(
      addLocalePrefix(`/compare?herb=${encodeURIComponent(canon1)}`, locale)
    );
  }
  redirect(addLocalePrefix("/compare", locale));
}
