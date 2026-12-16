import { describe, expect, it } from "vitest";
import { buildQrSvgModel, renderQrSvgString } from "../qr-svg";

describe("qr-svg", () => {
  it("builds a deterministic ISO 18004 QR matrix and SVG path offline", () => {
    const first = buildQrSvgModel(
      "https://herbally.app/herb-drug-interactions"
    );
    const second = buildQrSvgModel(
      "https://herbally.app/herb-drug-interactions"
    );

    expect(first.version).toBeGreaterThanOrEqual(1);
    expect(first.size).toBeGreaterThanOrEqual(21);
    expect(first.path).toBe(second.path);
    expect(first.path.startsWith("M")).toBe(true);
    expect(first.data).toHaveLength(first.size);
  });

  it("rejects blank payloads", () => {
    expect(() => buildQrSvgModel("   ")).toThrow(/empty/i);
  });

  it("renders a crisp high-contrast SVG string with quiet zone", () => {
    const svg = renderQrSvgString(
      "https://herbally.app/fr/herb-drug-interactions#s=v1:test",
      { sizePx: 96, ariaLabel: "Ouvrir le bilan HerbAlly" }
    );

    expect(svg).toContain('fill="#ffffff"');
    expect(svg).toContain('fill="#000000"');
    expect(svg).toContain('shape-rendering="crispEdges"');
    expect(svg).toContain('aria-label="Ouvrir le bilan HerbAlly"');
  });
});
