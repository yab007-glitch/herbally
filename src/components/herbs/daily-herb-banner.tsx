import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { ArrowRight, Sun } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { getDailyHerb } from "@/lib/actions/herbs";

/**
 * Server-rendered "Herb of the Day" banner. The pick is deterministic per UTC
 * day (see getDailyHerb) so every visitor sees the same herb and it rotates
 * daily. This replaces the old client-side localStorage version, which read a
 * value that was never written and therefore never displayed anything.
 */
export async function DailyHerbBanner() {
  const locale = await getLocale();
  const result = await getDailyHerb(locale);
  if (!result.success || !result.data) return null;

  const { slug, name, benefit } = result.data;
  const t = await getTranslations({ locale, namespace: "herbs" });

  return (
    <div className="w-full">
      <Link
        href={`/herbs/${slug}`}
        className="glass-panel-hero glass-card-interactive group flex items-center gap-4 rounded-2xl p-4 sm:p-5"
      >
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/14 text-primary ring-1 ring-primary/25 shadow-[0_0_20px_-4px_var(--glass-glow)]">
          <Sun className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="eyebrow text-primary">{t("herbOfTheDay")}</p>
          <p className="mt-0.5 font-serif text-lg font-medium text-foreground transition-colors group-hover:text-primary">
            {name}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground line-clamp-2">
            {benefit}
          </p>
        </div>
        <ArrowRight
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </Link>
    </div>
  );
}
