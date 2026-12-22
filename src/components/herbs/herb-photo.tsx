"use client";

import { useState } from "react";
import Image from "next/image";
import { Leaf } from "lucide-react";
import { SpecimenLightbox } from "@/components/herbs/specimen-lightbox";
import { HERB_PHOTOS, type HerbPhotoCredit } from "@/lib/herbs/photo-credits";

/**
 * Botanical photograph for a herb page, with the attribution its licence
 * requires.
 *
 * Herbs with no photo URL or static entry return null rather than reserving
 * space. When a configured remote image fails to load and no fallback remains,
 * we preserve the fixed 4:3 card geometry with a subtle botanical placeholder
 * instead of collapsing 336 px of vertical height (preventing CLS).
 *
 * The licence line is not optional. Every image here is CC BY or CC BY-SA,
 * which permits commercial use *on condition* of naming the author and the
 * licence; rendering the photo without it would put the site in breach.
 */
export function HerbPhoto({
  slug,
  name,
  locale = "en",
  className,
  imageUrl,
  credit,
  creditUrl,
  licence,
  licenceUrl,
  publisher,
  priority = false,
}: {
  slug: string;
  name: string;
  locale?: "en" | "fr";
  className?: string;
  /** Image from the herb record (Commons), preferred over the static map. */
  imageUrl?: string | null;
  credit?: string | null;
  creditUrl?: string | null;
  licence?: string | null;
  licenceUrl?: string | null;
  /** Where the photo came from: Wikimedia Commons, iNaturalist, GBIF. */
  publisher?: string | null;
  /** Hint browser to preload and prioritize above-the-fold herb photography. */
  priority?: boolean;
}) {
  const [failedSrcs, setFailedSrcs] = useState<string[]>([]);

  // The record stores "Artist — Licence" and the caption appends the licence, so
  // strip the trailing pair or the line reads "Public domain · Public domain".
  const artist = (credit || "")
    .replace(/\s+—\s+(CC[^—]*|Public domain|GFDL[^—]*)$/i, "")
    // Some stored credits arrived double-escaped ("Forest &amp; Kim Starr"),
    // so the caption literally printed "&amp;". Decode before rendering.
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"')
    .trim();
  const remotePhoto: HerbPhotoCredit | null =
    imageUrl && !failedSrcs.includes(imageUrl)
      ? {
          src: imageUrl,
          licence: licence || "",
          licenceUrl: licenceUrl || null,
          artist: artist || "Wikimedia Commons",
          commonsPage: creditUrl || null,
        }
      : null;
  const fallbackPhoto = HERB_PHOTOS[slug] ?? null;
  const hadCandidatePhoto = Boolean(imageUrl || fallbackPhoto);
  if (!hadCandidatePhoto) return null;

  const photo =
    remotePhoto ??
    (fallbackPhoto && !failedSrcs.includes(fallbackPhoto.src)
      ? fallbackPhoto
      : null);

  if (!photo) {
    return (
      <figure className={className}>
        <div className="herbarium-card mx-auto w-full max-w-md overflow-hidden p-2 sm:p-2.5">
          <div
            role="img"
            aria-label={
              locale === "fr"
                ? `${name} — photographie botanique indisponible`
                : `${name} — botanical photograph unavailable`
            }
            className="relative flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-xl bg-accent/80 text-muted-foreground ring-1 ring-inset ring-black/6 dark:ring-white/10"
          >
            <Leaf className="size-8 text-primary/50" aria-hidden="true" />
            <span className="px-4 text-center text-xs">
              {locale === "fr"
                ? "Photographie botanique temporairement indisponible"
                : "Botanical photograph temporarily unavailable"}
            </span>
          </div>
        </div>
      </figure>
    );
  }

  return (
    <figure className={className}>
      <div className="herbarium-card mx-auto w-full max-w-md overflow-hidden p-2 sm:p-2.5">
        <SpecimenLightbox
          imageUrl={photo.src}
          herbName={name}
          locale={locale}
          buttonClassName="w-full rounded-xl"
        >
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-accent ring-1 ring-inset ring-black/6 dark:ring-white/10">
            <Image
              src={photo.src}
              alt={
                locale === "fr"
                  ? `${name} — photographie botanique`
                  : `${name} — botanical photograph`
              }
              fill
              sizes="(max-width: 480px) calc(100vw - 32px), 448px"
              preload={priority}
              fetchPriority={priority ? "high" : undefined}
              className="object-cover dark:brightness-[0.9] dark:contrast-[1.05]"
              onError={() =>
                setFailedSrcs((prev) =>
                  prev.includes(photo.src) ? prev : [...prev, photo.src]
                )
              }
            />
          </div>
        </SpecimenLightbox>
        <figcaption className="mt-2 px-1 text-[11px] leading-relaxed text-muted-foreground">
          {photo.commonsPage ? (
            <a
              href={photo.commonsPage}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="underline underline-offset-2 hover:text-foreground"
            >
              {photo.artist}
            </a>
          ) : (
            photo.artist
          )}
          {" · "}
          {photo.licenceUrl ? (
            <a
              href={photo.licenceUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="underline underline-offset-2 hover:text-foreground"
            >
              {photo.licence}
            </a>
          ) : (
            photo.licence
          )}
          {" · via "}
          {publisher || "Wikimedia Commons"}
        </figcaption>
      </div>
    </figure>
  );
}
