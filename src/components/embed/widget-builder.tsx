"use client";

import { useState } from "react";
import { Check, Copy, Shield } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function WidgetBuilder() {
  const t = useTranslations("widgetsPage");
  const initialLocale = useLocale() === "fr" ? "fr" : "en";

  const [widgetLocale, setWidgetLocale] = useState<"en" | "fr">(initialLocale);
  const [maxWidth, setMaxWidth] = useState<"480" | "640" | "100%">("480");
  const [themeMode, setThemeMode] = useState<"auto" | "light" | "dark">("auto");
  const [embedFormat, setEmbedFormat] = useState<"iframe" | "js">("iframe");
  const [copied, setCopied] = useState(false);
  const [copiedCsp, setCopiedCsp] = useState(false);

  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? "https://herbally.app"
  ).replace(/\/$/, "");
  const baseIframePath =
    widgetLocale === "fr" ? "/fr/embed/checker" : "/embed/checker";
  const iframePath =
    themeMode === "auto"
      ? baseIframePath
      : `${baseIframePath}?theme=${themeMode}`;
  const widthCss = maxWidth === "100%" ? "100%" : `${maxWidth}px`;
  const titleAttr =
    widgetLocale === "fr"
      ? "Vérificateur d'interactions plante-médicament par HerbAlly"
      : "Herb-drug interaction checker by HerbAlly";

  const iframeSnippet = `<iframe src="${appUrl}${iframePath}" width="100%" height="460" style="border:0;border-radius:16px;max-width:${widthCss}" loading="lazy" title="${titleAttr}"></iframe>\n<p style="font-size:12px;margin-top:6px"><a href="${appUrl}${widgetLocale === "fr" ? "/fr" : ""}/herb-drug-interactions" rel="noopener">${t("attributionLabel")}</a></p>`;

  const jsLoaderSnippet = `<herbally-checker locale="${widgetLocale}" max-width="${widthCss}" theme="${themeMode}"></herbally-checker>\n<script src="${appUrl}/embed.js" defer></script>\n<p style="font-size:12px;margin-top:6px"><a href="${appUrl}${widgetLocale === "fr" ? "/fr" : ""}/herb-drug-interactions" rel="noopener">${t("attributionLabel")}</a></p>`;

  const snippet = embedFormat === "iframe" ? iframeSnippet : jsLoaderSnippet;
  const cspHeaderSnippet =
    embedFormat === "iframe"
      ? `Content-Security-Policy: frame-src 'self' ${appUrl};`
      : `Content-Security-Policy: frame-src 'self' ${appUrl}; script-src 'self' ${appUrl};`;

  async function copyText(
    text: string,
    setFlag: (val: boolean) => void
  ): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setFlag(true);
    setTimeout(() => setFlag(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="glass-panel-hero flex flex-wrap items-center gap-4 rounded-2xl p-5 sm:p-6">
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-muted-foreground">
            {t("languageLabel")}
          </span>
          <div className="flex gap-2">
            {(["en", "fr"] as const).map((loc) => (
              <Button
                key={loc}
                type="button"
                size="sm"
                variant={widgetLocale === loc ? "default" : "outline"}
                onClick={() => setWidgetLocale(loc)}
              >
                {loc === "en" ? "English" : "Français"}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-muted-foreground">
            {t("widthLabel")}
          </span>
          <div className="flex gap-2">
            {(
              [
                { value: "480", label: "480 px" },
                { value: "640", label: "640 px" },
                { value: "100%", label: "100%" },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.value}
                type="button"
                size="sm"
                variant={maxWidth === opt.value ? "default" : "outline"}
                onClick={() => setMaxWidth(opt.value)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-muted-foreground">
            {widgetLocale === "fr" ? "Thème" : "Theme"}
          </span>
          <div className="flex gap-2">
            {(
              [
                {
                  value: "auto",
                  label: widgetLocale === "fr" ? "Auto" : "Auto",
                },
                {
                  value: "light",
                  label: widgetLocale === "fr" ? "Clair" : "Light",
                },
                {
                  value: "dark",
                  label: widgetLocale === "fr" ? "Sombre" : "Dark",
                },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.value}
                type="button"
                size="sm"
                variant={themeMode === opt.value ? "default" : "outline"}
                onClick={() => setThemeMode(opt.value)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-muted-foreground">
            {widgetLocale === "fr"
              ? "Format (hauteur auto)"
              : "Format (auto-height)"}
          </span>
          <div className="flex gap-2">
            {(
              [
                { value: "iframe", label: "HTML <iframe>" },
                {
                  value: "js",
                  label: widgetLocale === "fr" ? "Chargeur JS" : "JS Loader",
                },
              ] as const
            ).map((fmt) => (
              <Button
                key={fmt.value}
                type="button"
                size="sm"
                variant={embedFormat === fmt.value ? "default" : "outline"}
                onClick={() => setEmbedFormat(fmt.value)}
              >
                {fmt.label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-foreground">
            {t("codeHeading")}
          </h2>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void copyText(snippet, setCopied)}
          >
            {copied ? (
              <Check className="mr-1.5 size-4 text-green-600" />
            ) : (
              <Copy className="mr-1.5 size-4" />
            )}
            {copied ? t("copied") : t("copyCode")}
          </Button>
        </div>
        <pre
          tabIndex={0}
          className="mt-3 overflow-x-auto rounded-xl border border-border bg-background p-3 text-xs text-muted-foreground"
        >
          <code>{snippet}</code>
        </pre>

        <div className="mt-4 border-t border-border/70 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Shield className="size-3.5 text-primary" aria-hidden="true" />
              <span>
                {widgetLocale === "fr"
                  ? "En-tête CSP TI (universités / cliniques) :"
                  : "Hospital / Library CMS CSP directive:"}
              </span>
            </p>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs"
              onClick={() => void copyText(cspHeaderSnippet, setCopiedCsp)}
            >
              {copiedCsp ? (
                <Check className="mr-1 size-3.5 text-green-600" />
              ) : (
                <Copy className="mr-1 size-3.5" />
              )}
              {copiedCsp ? t("copied") : "Copy CSP"}
            </Button>
          </div>
          <pre
            tabIndex={0}
            className="mt-1.5 overflow-x-auto rounded-lg border border-border bg-background px-3 py-2 text-[11px] text-muted-foreground"
          >
            <code>{cspHeaderSnippet}</code>
          </pre>
        </div>
      </div>

      <div className="herbarium-card p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              {t("previewHeading")}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {widgetLocale === "fr"
                ? "Aperçu encadré dans un thème clair autonome pour les sites partenaires"
                : "Self-contained light embed surface for partner sites"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
              <Shield className="size-3" aria-hidden="true" />
              {widgetLocale === "fr"
                ? "Zéro pub · Loi 25 · Sans pistage"
                : "Zero Ads · Law 25 · No Tracking"}
            </span>
            <div
              role="group"
              aria-label={
                widgetLocale === "fr"
                  ? "Basculer la langue de l'aperçu"
                  : "Switch preview language"
              }
              className="inline-flex items-center rounded-lg border border-border bg-background p-0.5"
            >
              {(["en", "fr"] as const).map((loc) => (
                <button
                  key={`preview-${loc}`}
                  type="button"
                  aria-pressed={widgetLocale === loc}
                  onClick={() => setWidgetLocale(loc)}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold uppercase transition-colors ${
                    widgetLocale === loc
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex justify-center">
          <iframe
            key={iframePath}
            src={iframePath}
            title={titleAttr}
            className="h-[440px] w-full rounded-2xl border border-border bg-background"
            style={{ maxWidth: widthCss }}
          />
        </div>
      </div>
    </div>
  );
}
