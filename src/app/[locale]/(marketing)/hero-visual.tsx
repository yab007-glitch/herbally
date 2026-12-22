import { BotanicalSpecimenStage } from "@/components/graphics/botanical-specimen-stage";

/**
 * Photorealistic botanical composition below the fold. Uses an optimized 76 KB WebP
 * inside a subtle frosted specimen stage with slow GPU-only breathing & caustic light
 * drift (`prefers-reduced-motion` disables animation and keeps a crisp frame).
 */
export function HeroVisual({ locale = "en" }: { locale?: "en" | "fr" }) {
  const fr = locale === "fr";
  return (
    <section className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6 sm:pt-10">
      <BotanicalSpecimenStage
        src="/media/herbally-hero-still.webp"
        alt={
          fr
            ? "Nature morte botanique photoréaliste montrant des brins de romarin, des fleurs de camomille allemande, des tranches de curcuma frais et de la badiane sur papier coton"
            : "Photorealistic botanical composition on textured cotton rag paper showing fresh rosemary sprigs, chamomile blossoms, sliced turmeric rhizome, and star anise pods"
        }
        caption="Fig. I — Rosmarinus officinalis, Matricaria chamomilla, Curcuma longa & Illicium verum"
        width={1280}
        height={720}
        sizes="(max-width: 768px) 100vw, 992px"
        aspectClassName="aspect-[16/9] sm:aspect-[21/9]"
        objectPositionClassName="object-[center_48%]"
        loading="lazy"
      />
    </section>
  );
}
