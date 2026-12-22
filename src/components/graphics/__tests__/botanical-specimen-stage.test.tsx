import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    width,
    height,
    className,
    priority,
    loading,
  }: {
    src: string;
    alt: string;
    width?: number;
    height?: number;
    className?: string;
    priority?: boolean;
    loading?: string;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={className}
      data-priority={priority ? "true" : "false"}
      loading={loading as "eager" | "lazy" | undefined}
    />
  ),
}));

import { BotanicalSpecimenStage } from "../botanical-specimen-stage";

describe("BotanicalSpecimenStage", () => {
  it("renders descriptive alt text, fixed intrinsic dimensions, GPU motion classes, and caption", () => {
    const html = renderToStaticMarkup(
      <BotanicalSpecimenStage
        src="/media/herbally-hero-still.webp"
        alt="Botanical studio still life showing rosemary, chamomile blossoms, sliced turmeric root, and star anise"
        caption="Fig. I — Rosmarinus officinalis, Matricaria chamomilla, Curcuma longa & Illicium verum"
        width={1280}
        height={720}
        sizes="(max-width: 768px) 100vw, 992px"
        priority
      />
    );

    expect(html).toContain('src="/media/herbally-hero-still.webp"');
    expect(html).toContain(
      'alt="Botanical studio still life showing rosemary, chamomile blossoms, sliced turmeric root, and star anise"'
    );
    expect(html).toContain('width="1280"');
    expect(html).toContain('height="720"');
    expect(html).toContain('data-priority="true"');
    expect(html).toContain("botanical-breathe");
    expect(html).toContain("botanical-caustics");
    expect(html).toContain("botanical-sunbeam");
    expect(html).toContain("specimen-depth-card");
    expect(html).toContain("specimen-sheen");
    expect(html).toContain("Fig. I");
  });

  it("supports the herbarium archival variant and disables GPU motion under prefers-reduced-motion", () => {
    const html = renderToStaticMarkup(
      <BotanicalSpecimenStage
        src="/media/hero-pregnancy-botanicals.webp"
        alt="Archival plate showing ginger rhizome, chamomile, and raspberry leaves"
        caption="Fig. V — Matricaria chamomilla, Zingiber officinale & Rubus idaeus"
        variant="herbarium"
        width={1080}
        height={468}
        sizes="(max-width: 768px) 100vw, 960px"
      />
    );

    expect(html).toContain("herbarium-card");
    expect(html).toContain('loading="lazy"');

    const css = readFileSync(
      resolve(process.cwd(), "src/app/globals.css"),
      "utf8"
    );
    const reduceBlock = css.split("@media (prefers-reduced-motion: reduce)")[1];
    expect(reduceBlock).toBeTruthy();
    expect(reduceBlock).toContain(".botanical-breathe");
    expect(reduceBlock).toContain(".botanical-caustics");
    expect(reduceBlock).toContain(".botanical-sunbeam");
    expect(reduceBlock).toContain(".specimen-depth-card");
  });
});
