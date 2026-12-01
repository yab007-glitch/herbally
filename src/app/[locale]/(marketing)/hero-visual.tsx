import Image from "next/image";

/**
 * Decorative hero band: one still frame with a slow Ken Burns drift, CSS only.
 *
 * History: this started as a generated 4 s clip. Measured frame-to-frame it was
 * a near-still (mean luma delta 0.38/255) that weighed 1.4 MB — all of the load
 * cost, none of the motion. The other take did move, but a malformed AI hand
 * slid into frame at ~2.4 s. A single still plus a 28 s CSS pan gives smoother
 * movement than the clip did, ships at a fraction of the weight, costs no video
 * decode on mobile, and cannot grow a bad hand.
 *
 * `aria-hidden` and placed below the LCP headline: this is atmosphere, not
 * content, so it must never delay the text the page is ranked for.
 *
 * Reduced-motion visitors get the plain still. That swap is pure CSS, so it
 * works without JavaScript and without a hydration mismatch.
 */
export function HeroVisual() {
  return (
    <section className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6 sm:pt-10">
      {/* A museum botanical specimen plate inside the editorial grid: warm matte
          border, gentle panoramic crop, nocturnal toning in dark mode, and an
          engraved archival caption below. */}
      <figure className="glass-panel-hero overflow-hidden rounded-3xl p-2 sm:p-3">
        <div
          aria-hidden="true"
          className="relative overflow-hidden rounded-2xl ring-1 ring-inset ring-white/25 dark:ring-white/15"
        >
          <div className="hero-kenburns">
            <Image
              src="/media/herbally-hero-still.webp"
              alt=""
              width={1280}
              height={720}
              sizes="(max-width: 768px) 100vw, 992px"
              className="aspect-[16/9] w-full object-cover object-[center_44%] sm:aspect-[21/9] dark:brightness-[0.82] dark:contrast-[1.06] dark:saturate-[0.95]"
            />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent dark:from-black/35" />
        </div>
        <figcaption className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-muted-foreground">
          <span className="font-serif italic">
            Fig. I — Rosmarinus officinalis, Matricaria chamomilla, Curcuma
            longa &amp; Illicium verum
          </span>
          <span className="font-mono text-[10px] uppercase tracking-wider">
            HerbAlly · Herbarium
          </span>
        </figcaption>
      </figure>
    </section>
  );
}
